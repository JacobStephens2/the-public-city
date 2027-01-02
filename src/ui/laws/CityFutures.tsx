import { useEffect, useMemo, useRef, useState } from 'react';
import type { LawFuturePoint, LawFutures } from '../../sim/laws/types';
import type { DistrictId, GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import { curly, differences, fallWords } from './words';

type Look = 'flourishing' | 'rent';
const LOOKS: Record<Look, { label: string; low: string; high: string; good: string; bad: string; upIsGood: boolean; stops: [number, string][] }> = {
  flourishing: { label: 'How people live', low: 'Harder', high: 'Better', good: 'better', bad: 'worse', upIsGood: true,
    stops: [[40, '#c0664c'], [50, '#dfad7d'], [58, '#ebcf9e'], [66, '#cfdcc4'], [76, '#86ad99']] },
  rent: { label: 'Rent', low: 'Lighter', high: 'Heavier', good: 'lighter', bad: 'heavier', upIsGood: false,
    stops: [[26, '#9fc0ab'], [38, '#dce2cb'], [50, '#ebcf9e'], [62, '#dfad7d'], [76, '#c0664c']] },
};

function shade(v: number, stops: [number, string][]): string {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [a, ca] = stops[i - 1];
    const [b, cb] = stops[i];
    if (v <= b) return `color-mix(in srgb, ${cb} ${Math.round(((v - a) / (b - a)) * 100)}%, ${ca})`;
  }
  return stops[stops.length - 1][1];
}

const WEST = 'M 192 15 C 186 85, 204 165, 202 255 C 200 345, 204 435, 212 520 C 216 560, 232 595, 246 618';
const EAST = 'M 548 15 C 522 105, 500 200, 484 295 C 472 370, 464 445, 434 525 C 414 575, 386 602, 360 618';

function CityMap({ state, look, value, other, title, year }: {
  state: GameState; look: Look; value: Record<DistrictId, number>; other?: Record<DistrictId, number>; title: string; year: number;
}) {
  const spec = LOOKS[look];
  const districts = Object.values(state.districts);
  const better = other ? districts.filter((d) => (Math.round(value[d.id]) - Math.round(other[d.id])) * (spec.upIsGood ? 1 : -1) > 0).length : 0;
  const worse = other ? districts.filter((d) => (Math.round(value[d.id]) - Math.round(other[d.id])) * (spec.upIsGood ? 1 : -1) < 0).length : 0;
  const label = `${title}, ${year}. ${spec.label}.${other ? ` ${spec.good} in ${better} Districts, ${spec.bad} in ${worse}.` : ''}`;
  return (
    <svg viewBox="48 6 520 584" role="img" aria-label={label} className="law-map">
      {[WEST, EAST].map((p, i) => <path key={p} d={p} fill="none" stroke="var(--philly-river)" strokeWidth={i ? 22 : 13} strokeLinecap="round" />)}
      {districts.map((d) => {
        const diff = other ? Math.round(value[d.id]) - Math.round(other[d.id]) : 0;
        const good = (diff > 0) === spec.upIsGood;
        const words = shortDistrictName(d.name).split(/ [&(]/)[0].split(' ');
        const lines = words.length > 1 && d.id !== 'old-city' ? [words[0], words.slice(1).join(' ')] : [words.join(' ')];
        // Two long names side by side lean away from each other.
        const x = d.labelPos.x + (d.id === 'moyamensing' ? -11 : d.id === 'southwark' ? 11 : 0);
        const top = d.labelPos.y + 7 - (lines.length - 1) * 10 - (diff ? 10 : 0);
        return (
          <g key={d.id}>
            <path d={d.svgPath} style={{ fill: shade(value[d.id], spec.stops) }} stroke="#6b5d49" strokeWidth={1.5} strokeLinejoin="round" className="law-map-place" />
            <g className="font-atlas" textAnchor="middle" stroke="#fbf6ea" strokeWidth={4.5} strokeLinejoin="round" fill="#1f1c18" style={{ paintOrder: 'stroke' }}>
              {lines.map((l, i) => <text key={l} x={x} y={top + i * 19} fontSize={22} fontWeight={600} letterSpacing={-0.4}>{l}</text>)}
              {diff !== 0 && (
                <text x={x} y={top + lines.length * 19 + 2} fontSize={22} fontWeight={700} letterSpacing={-0.4} fill={good ? '#1f5a43' : '#943724'}>
                  {good ? spec.good : spec.bad} {Math.abs(diff)}
                </text>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

const WHY_KEY = { rent: 'rentBurden', floor: 'equityFloor', life: 'flourishing', apart: 'separation', money: 'treasury', people: 'population', trust: 'legitimacy' } as const;
const upTo = (ps: LawFuturePoint[], year: number) => ps.filter((p) => p.year <= year).at(-1) ?? ps[0];

function Lines({ futures, get, year }: { futures: LawFutures; get: (p: LawFuturePoint) => number; year: number }) {
  const W = 220, H = 46;
  const all = [...futures.withLaw, ...futures.withoutLaw];
  const y0 = all[0].year, y1 = Math.max(...all.map((p) => p.year), y0 + 1);
  let lo = Math.min(...all.map(get)), hi = Math.max(...all.map(get));
  const pad = Math.max((hi - lo) * 0.14, 0.5);
  lo -= pad; hi += pad;
  const X = (y: number) => 5 + ((y - y0) / (y1 - y0)) * (W - 10);
  const Y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const path = (ps: LawFuturePoint[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${X(p.year).toFixed(1)} ${Y(get(p)).toFixed(1)}`).join('');
  const a = upTo(futures.withLaw, year), b = upTo(futures.withoutLaw, year);
  return (
    <svg viewBox={`0 -4 ${W} ${H + 8}`} preserveAspectRatio="none" className="law-lines" aria-hidden="true">
      <path d={path(futures.withoutLaw)} fill="none" stroke="var(--ink-muted)" strokeWidth={1.8} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
      <path d={path(futures.withLaw)} fill="none" stroke="var(--philly-pine)" strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <line x1={X(year)} x2={X(year)} y1={-4} y2={H + 4} stroke="var(--philly-brass)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      {/* A line of no length with round ends stays a round dot however the chart is stretched. */}
      <path d={`M${X(b.year)} ${Y(get(b))}h0`} stroke="var(--ink-muted)" strokeWidth={8} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d={`M${X(b.year)} ${Y(get(b))}h0`} stroke="var(--paper-card)" strokeWidth={4.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d={`M${X(a.year)} ${Y(get(a))}h0`} stroke="var(--philly-pine)" strokeWidth={8} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Two maps and four small charts of one city, with the Law and without it, moving through the years together. */
export function CityFutures({ state, futures, failed }: { state: GameState; futures: LawFutures | null; failed: boolean }) {
  const frames = useMemo(() => futures?.frames ?? [], [futures]);
  const [year, setYear] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<Look | null>(null);
  const played = useRef(false);
  const last = frames.at(-1)?.year ?? state.year;
  const shown = year ?? last;
  const index = Math.max(0, frames.findIndex((f) => f.year >= shown));

  // Once, when the answer is in, let the years roll forward so the maps are seen to part.
  useEffect(() => {
    if (played.current || frames.length < 12) return;
    played.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setYear(frames[0].year);
    setPlaying(true);
  }, [frames]);

  useEffect(() => {
    if (!playing) return;
    if (index >= frames.length - 1) { setPlaying(false); return; }
    const id = window.setTimeout(() => setYear(frames[index + 1].year), Math.max(50, 3200 / frames.length));
    return () => window.clearTimeout(id);
  }, [playing, index, frames]);

  if (!futures || !frames.length) {
    return (
      <section className="law-futures law-futures-wait" aria-label="The city with the law and without it" aria-busy={!failed}>
        <p role="status">{failed ? 'The clerk could not see that far ahead. You can still sign.' : `Playing the city forward to ${state.year + 100}, with your law and without it…`}</p>
      </section>
    );
  }
  const frame = frames[index];
  const end = Object.values(futures.byDistrict);
  const parted = (a: 'rentWith' | 'flourishingWith', b: 'rentWithout' | 'flourishingWithout') => end.reduce((n, d) => n + Math.abs(d[a] - d[b]), 0);
  const look: Look = picked ?? (parted('rentWith', 'rentWithout') > parted('flourishingWith', 'flourishingWithout') * 1.4 ? 'rent' : 'flourishing');
  const pick = (side: 'With' | 'Without') => Object.fromEntries(Object.entries(frame.byDistrict).map(([id, d]) => [id, d[`${look}${side}` as keyof typeof d]])) as Record<DistrictId, number>;
  const withIt = pick('With'), without = pick('Without');
  const spec = LOOKS[look];
  // The same four charts at every year, chosen by where the two cities end up.
  const chosen = differences(futures.withLaw.at(-1)!, futures.withoutLaw.at(-1)!, state).map((d) => d.id);
  const now = differences(upTo(futures.withLaw, shown), upTo(futures.withoutLaw, shown), state, chosen);

  const fall = fallWords(futures);

  return (
    <section className="law-futures" aria-label="The city with the law and without it">
      <header className="law-years">
        <h3 className="font-atlas">Philadelphia in <span className="tabular-nums">{frame.year}</span></h3>
        <button type="button" className="law-play" aria-label={playing ? 'Pause the years' : 'Play the years forward'}
          onClick={() => {
            if (!playing && index >= frames.length - 1) setYear(frames[0].year);
            setPlaying(!playing);
          }}>
          <svg viewBox="0 0 16 16" aria-hidden="true">{playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.5v11l9-5.5z" />}</svg>
        </button>
        <span className="tabular-nums" aria-hidden="true">{frames[0].year}</span>
        <input type="range" min={0} max={frames.length - 1} step={1} value={index} aria-label="Year" aria-valuetext={String(frame.year)} onFocus={() => setPlaying(false)}
          onChange={(e) => { setPlaying(false); setYear(frames[+e.target.value].year); }} />
        <span className="tabular-nums" aria-hidden="true">{last}</span>
      </header>
      <div className="law-maps">
        <figure className="law-map-with">
          <figcaption className="font-atlas">With your law</figcaption>
          <CityMap state={state} look={look} value={withIt} other={without} title="The city with your law" year={frame.year} />
        </figure>
        <figure>
          <figcaption className="font-atlas">Without it</figcaption>
          <CityMap state={state} look={look} value={without} title="The city without it" year={frame.year} />
        </figure>
      </div>
      <div className="law-look">
        <div role="group" aria-label="Color the maps by">
          {(Object.keys(LOOKS) as Look[]).map((k) => <button key={k} type="button" aria-pressed={k === look} onClick={() => setPicked(k)}>{LOOKS[k].label}</button>)}
        </div>
        <p>{spec.low}<span aria-hidden="true" style={{ background: `linear-gradient(90deg, ${spec.stops.map((s) => s[1]).join(',')})` }} />{spec.high}</p>
      </div>
      <ul className="law-differences">
        {now.map((d) => (
          <li key={d.id}>
            <h4 className="font-atlas" data-good={d.good ?? undefined}>{d.title}</h4>
            <Lines futures={futures} get={d.get} year={frame.year} />
            <p>{d.body} {d.good !== null && curly(futures.why?.[WHY_KEY[d.id]] ?? '')}</p>
          </li>
        ))}
      </ul>
      {fall && <p className="law-fall" data-good={fall.good}>{fall.text}</p>}
      <p className="law-lines-key" aria-hidden="true"><i /> with your law <i data-without /> without it</p>
    </section>
  );
}
