import { type RefObject, useEffect, useMemo, useRef } from 'react';
import type { DistrictId } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import type { Lettering, SheetView } from './engrave';
import { Press } from './press';
import type { CitySurvey, FabricCity } from './survey';

/** The atlas SVG's own viewBox. The two drawings share one set of coordinates. */
export const ATLAS_VIEW = { left: 14, top: 0, width: 556, height: 620 } as const;

/** Past this the eye gains nothing and phones pay for it. */
const MOST_PIXELS = 3_200_000;

const wantsStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;

function letteringOf(city: FabricCity): Record<DistrictId, Lettering> {
  return Object.fromEntries(Object.values(city.districts).map((d) => {
    const [first, second = ''] = shortDistrictName(d.name).split(/ (?=& |\()/);
    return [d.id, {
      x: d.labelPos.x, y: d.labelPos.y, lines: second ? 2 : 1,
      halfWidth: Math.max(first.length * 3.8, second.length * 2.9, 30),
    }];
  })) as Record<DistrictId, Lettering>;
}

interface CityFabricProps {
  survey: CitySurvey;
  city: FabricCity;
  /** The Lens colour of each District. */
  wash: Record<DistrictId, string>;
  /** The interactive SVG that lies on top. The drawing takes its exact size and place. */
  over: RefObject<SVGSVGElement | null>;
}

/** The engraved city under the atlas. It takes no clicks and has nothing to read out: the SVG above does both. */
export function CityFabric({ survey, city, wash, over }: CityFabricProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pressRef = useRef<Press | null>(null);
  const names = useMemo(() => letteringOf(city), [city]);
  const latest = useRef({ survey, wash, names });
  latest.current = { survey, wash, names };
  const washKey = Object.values(wash).join();

  const printRef = useRef(() => {});
  printRef.current = () => {
    const canvas = canvasRef.current;
    const svg = over.current;
    const frame = canvas?.parentElement;
    if (!canvas || !svg || !frame || !pressRef.current) return;
    const box = svg.getBoundingClientRect();
    const outer = frame.getBoundingClientRect();
    // The SVG's border is outside its drawing area.
    const edge = (box.width - svg.clientWidth) / 2;
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    if (width < 4 || height < 4) return;
    Object.assign(canvas.style, {
      left: `${box.left - outer.left - frame.clientLeft + edge}px`,
      top: `${box.top - outer.top - frame.clientTop + edge}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
    const fit = Math.min(width / ATLAS_VIEW.width, height / ATLAS_VIEW.height);
    const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (width * height)));
    const { survey: s, wash: w, names: n } = latest.current;
    const view: SheetView = {
      scale: fit * density,
      left: ATLAS_VIEW.left - (width / fit - ATLAS_VIEW.width) / 2,
      top: ATLAS_VIEW.top - (height / fit - ATLAS_VIEW.height) / 2,
      width: Math.round(width * density),
      height: Math.round(height * density),
      // The page sets its own scheme, so read the colour it settled on.
      night: isDark(canvas),
      wash: w,
      names: n,
    };
    pressRef.current.print(s, view);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const svg = over.current;
    if (!canvas || !svg) return;
    const press = new Press(canvas, wantsStill);
    pressRef.current = press;
    const print = () => printRef.current();
    const sizes = new ResizeObserver(print);
    sizes.observe(svg);
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    const meta = new MutationObserver(print);
    meta.observe(document.head, { subtree: true, childList: true, attributes: true, attributeFilter: ['content'] });
    scheme.addEventListener('change', print);
    print();
    return () => {
      press.stop();
      sizes.disconnect();
      meta.disconnect();
      scheme.removeEventListener('change', print);
      pressRef.current = null;
    };
  }, [over]);

  useEffect(() => printRef.current(), [survey, washKey, names]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="city-fabric"
      className="pointer-events-none absolute bg-[var(--map-canvas)] text-[var(--ink-primary)]"
    />
  );
}

function isDark(el: Element): boolean {
  // Ink is light only on the dark sheet.
  const [r = 0, g = 0, b = 0] = (getComputedStyle(el).color.match(/[\d.]+/g) ?? []).map(Number);
  return r + g + b > 380;
}
