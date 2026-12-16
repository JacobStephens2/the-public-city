import { type CSSProperties, useEffect, useRef, useState } from 'react';
import type {
  District,
  DistrictId,
  SociologicalLens,
  StreetVoice,
} from '../sim/types';
import { shortDistrictName } from './actionFeedback';
import { interestTriggerProps } from './LeverPopover';

export interface StreetVoiceTickerItem {
  districtId: DistrictId;
  districtShort: string;
  cohortLabel: string;
  quote: string;
}

export const LENS_POPOVER_DETAILS: Record<
  SociologicalLens,
  { summary: string; bullets: string[]; tip: string }
> = {
  flourishing: {
    summary:
      'Measures composite human flourishing across all five well-being domains weighted by each ward’s Cohorts.',
    bullets: [
      'Weights Material Security, Health, Belonging, Dignity & Civic Voice',
      'Watch the Equity Floor: the worst-off Cohort drags the city floor down',
      'Green ≥56 is healthy; Brick <44 flags an acute human-development deficit',
    ],
    tip: 'Click any brick ward on the map to raise its lowest-scoring Cohort domain.',
  },
  material: {
    summary:
      'Maps urban land-rent gradients, housing quality decay, and wage-to-rent displacement stress.',
    bullets: [
      'Central & riverfront wards command higher ground rents as population grows',
      'Crowded wards lose Housing Quality each turn unless repaired or expanded',
      'Build Rowhouses or adopt Biopolitical boards to relieve crowding & rent',
    ],
    tip: 'High Rent (>65) paired with low wages pushes working households outward along Corridors.',
  },
  cohesion: {
    summary:
      'Contrasts mutual trust and institutional plausibility against rapid-turnover anomie inside each ward.',
    bullets: [
      'Solidarity (Sol ↑): strengthened (+4 to +10) by Mutual-Aid, Schools & Reading Rooms',
      'Anomie (Anm ↓): spikes when fast arrivals outpace mediating civic halls',
      'Plausibility anchors shared civic norms so crises do not fracture trust',
    ],
    tip: 'When Anomie climbs ≥40, Charter civic institutions before rapid migration destabilizes the ward.',
  },
  power: {
    summary:
      'Reveals policing and sanitation governance modes alongside status exclusion closing trades and halls.',
    bullets: [
      'Sov = light watch (0.42×) · Dis = curfew (0.85×, suppresses Anomie, hurts Dignity) · Bio = sanitation (+Quality)',
      'Excl ↓: Peak Cohort Status Exclusion; ≥35 imposes a −8 Dignity penalty',
      'Open Guilds & Trades (−12 Excl) or Civil Service Reform to weaken patronage grip',
    ],
    tip: 'High Faction Institutional Inertia delays switching away from established rules cleanly.',
  },
  sorting: {
    summary:
      'Tracks residential sorting and segregation vs. crosscutting Public Spheres linking neighboring wards.',
    bullets: [
      'Seg ↓ (<35 Integrated, ≥55 Sorted): rises when dominant groups hoard wards',
      'Public Sphere ↑: inclusive institutions & Transit Corridors pull cohorts into contact',
      'Tipping migration shifts minority or rent-stressed Cohorts down Transit Corridors',
    ],
    tip: 'Open new Transit Corridors and inclusive Civic Institutions to turn tipping outward into integration.',
  },
};

export function collectTickerVoices(
  districts: Record<DistrictId, District>,
  streetVoices: Record<DistrictId, StreetVoice[]> | undefined,
): StreetVoiceTickerItem[] {
  if (!streetVoices) return [];
  const list: StreetVoiceTickerItem[] = [];
  for (const d of Object.values(districts)) {
    if (!d.settled) continue;
    const pool = streetVoices[d.id] ?? [];
    for (const v of pool) {
      const cleaned = v.quote.replace(/^"|"$/g, '').trim();
      if (!cleaned) continue;
      list.push({
        districtId: d.id,
        districtShort: shortDistrictName(d.name),
        cohortLabel: v.cohortLabel,
        quote: cleaned,
      });
    }
  }
  return list;
}

function ScrollingTickerQuote({ quote }: { quote: string }) {
  const viewportRef = useRef<HTMLSpanElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);
  const [metrics, setMetrics] = useState<{ overflowPx: number; copyWidth: number }>({
    overflowPx: 0,
    copyWidth: 0,
  });

  useEffect(() => {
    const measure = () => {
      const vp = viewportRef.current;
      const txt = textRef.current;
      if (!vp || !txt) return;
      const copyW = Math.ceil(txt.getBoundingClientRect().width);
      const diff = copyW - vp.clientWidth;
      setMetrics({
        overflowPx: diff > 2 ? diff : 0,
        copyWidth: copyW,
      });
    };
    measure();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro && viewportRef.current) ro.observe(viewportRef.current);
    if (ro && textRef.current) ro.observe(textRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [quote]);

  const overflowing = metrics.overflowPx > 0;
  const loopPx = overflowing ? metrics.copyWidth + 48 : 0;
  const durationSec = Math.max(8, Math.round((loopPx / 38) * 10) / 10);
  const trackStyle = overflowing
    ? ({
        '--murmur-loop-px': `${loopPx}px`,
        animation: `murmur-ticker-marquee ${durationSec}s linear 1.1s infinite`,
      } as CSSProperties)
    : undefined;

  return (
    <span
      ref={viewportRef}
      data-testid="murmur-ticker-viewport"
      data-overflow={overflowing ? 'true' : 'false'}
      style={
        overflowing
          ? {
              maskImage:
                'linear-gradient(to right, black 0%, black 95%, transparent 100%)',
            }
          : undefined
      }
      className="min-w-0 flex-1 overflow-hidden block"
    >
      <span
        key={quote}
        style={trackStyle}
        className="murmur-ticker-track inline-flex items-center whitespace-nowrap font-atlas italic text-[var(--ink-primary)] group-hover:underline group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused]"
      >
        <span ref={textRef} className="inline-block whitespace-nowrap">
          “{quote}”
        </span>
        {overflowing && (
          <span aria-hidden="true" className="inline-flex items-center whitespace-nowrap">
            <span className="inline-block w-12 text-center not-italic text-[var(--ink-muted)]">
              ·
            </span>
            <span>“{quote}”</span>
          </span>
        )}
      </span>
    </span>
  );
}

export function LensBarMurmurTicker({
  samples,
  activeIdx,
  onStepIdx,
  onSelectDistrict,
  autoRotate = false,
}: {
  samples: StreetVoiceTickerItem[];
  activeIdx: number;
  onStepIdx: (delta: number) => void;
  onSelectDistrict: (id: DistrictId) => void;
  autoRotate?: boolean;
}) {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const onStepIdxRef = useRef(onStepIdx);
  onStepIdxRef.current = onStepIdx;

  useEffect(() => {
    if (!autoRotate || samples.length <= 1) return;
    const id = window.setInterval(() => {
      if (!pausedRef.current) {
        onStepIdxRef.current(1);
      }
    }, 14000);
    return () => window.clearInterval(id);
  }, [autoRotate, samples.length]);

  if (samples.length === 0) return null;
  const current = samples[((activeIdx % samples.length) + samples.length) % samples.length];
  const popoverId = 'lens-murmur-popover';

  const handleInspect = () => {
    onSelectDistrict(current.districtId);
    try {
      popoverRef.current?.hidePopover?.();
    } catch {
      // ignore if already closed or unsupported
    }
  };

  const pauseRotation = () => {
    pausedRef.current = true;
  };
  const resumeRotation = () => {
    pausedRef.current = false;
  };

  return (
    <div
      data-testid="lens-bar-murmur-ticker"
      className="min-w-0 flex-1 flex items-center justify-end gap-2 text-[11px]"
    >
      <button
        type="button"
        onClick={handleInspect}
        onMouseEnter={pauseRotation}
        onMouseLeave={resumeRotation}
        onFocus={pauseRotation}
        onBlur={resumeRotation}
        {...interestTriggerProps(popoverId)}
        className="min-w-0 flex-1 max-w-[780px] flex items-center gap-2 rounded-md border border-[var(--paper-rule)] bg-[var(--paper-card)] px-2.5 py-0.5 text-left cursor-pointer group hover:border-[var(--philly-pine)]"
      >
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-[var(--philly-brick)] shrink-0 animate-pulse"
        />
        <span className="shrink-0 font-semibold text-[var(--philly-pine)]">
          {current.districtShort}
        </span>
        <span className="shrink-0 text-[10px] text-[var(--ink-muted)] hidden xl:inline">
          {current.cohortLabel}:
        </span>
        <ScrollingTickerQuote quote={current.quote} />
      </button>
      <div
        ref={popoverRef}
        id={popoverId}
        role="button"
        tabIndex={0}
        {...({ popover: 'hint' } as Record<string, string>)}
        style={{ maxWidth: 'min(420px, 92vw)' }}
        className="lever-popover lever-popover-below text-left text-[11px] leading-snug cursor-pointer"
        onMouseEnter={pauseRotation}
        onMouseLeave={resumeRotation}
        onFocus={pauseRotation}
        onBlur={resumeRotation}
        onClick={handleInspect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleInspect();
          }
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-atlas text-xs font-bold text-[#faf6ed]">
            {current.districtShort}
          </span>
          <span className="rounded border border-[#494034] bg-[#2a241c] px-1.5 py-0.5 text-[10px] text-[#d6c9b2]">
            {current.cohortLabel}
          </span>
        </div>
        <p className="mt-1.5 font-atlas italic text-[12px] leading-snug text-[#f4ecdb] whitespace-normal">
          “{current.quote}”
        </p>
        <p className="mt-1.5 border-t border-[#494034] pt-1 text-[10px] font-medium text-[#d4e7da]">
          Click ticker or card to inspect {current.districtShort} →
        </p>
      </div>
      <div className="shrink-0 flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous street voice"
          onClick={() => onStepIdx(-1)}
          className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--paper-bg)] cursor-pointer"
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="Next street voice"
          onClick={() => onStepIdx(1)}
          className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--paper-bg)] cursor-pointer"
        >
          ›
        </button>
      </div>
    </div>
  );
}
