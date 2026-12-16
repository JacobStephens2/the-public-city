import { useId, useRef } from 'react';
import type { District, DistrictId, StreetVoice } from '../sim/types';
import {
  type ActionReceipt,
  type MetricDelta,
  formatSignedDelta,
  shortDistrictName,
} from './actionFeedback';
import {
  LeverPopoverCard,
  type LeverPopoverSpec,
  toggletipTriggerProps,
} from './LeverPopover';

function exclusionBand(value: number): {
  label: string;
  pillClasses: string;
  inlineClasses: string;
} {
  if (value < 20) {
    return {
      label: 'Low',
      pillClasses: 'text-[#1f5c3a] bg-[#e5efe4] border-[#b7cfb4]',
      inlineClasses: 'text-[#1f5c3a]',
    };
  }
  if (value < 35) {
    return {
      label: 'Moderate',
      pillClasses: 'text-[#7a5417] bg-[#f6ecd6] border-[#dec590]',
      inlineClasses: 'text-[#8b5a14]',
    };
  }
  return {
    label: 'High',
    pillClasses: 'text-[#8c2f1b] bg-[#f6e3dc] border-[#dfb2a3]',
    inlineClasses: 'text-[#8c2f1b]',
  };
}

interface DistrictInspectorProps {
  district: District;
  voices: StreetVoice[];
  open?: boolean;
  recentAction?: ActionReceipt | null;
  onOpen?: () => void;
  onClose?: () => void;
  onOpenHistory?: (districtId: DistrictId) => void;
  onOpenSource: (sourceId: string) => void;
}

function MetricPill({
  label,
  value,
  direction,
  tone = 'neutral',
  delta,
  flashKey,
}: {
  label: string;
  value: number;
  direction?: 'higher' | 'lower';
  tone?: 'good' | 'warn' | 'neutral';
  delta?: MetricDelta;
  flashKey?: number;
}) {
  const isChanged = Boolean(delta && delta.delta !== 0);
  const deltaIsGood = delta ? (delta.delta > 0) === delta.positiveIsGood : false;

  const bg = isChanged
    ? deltaIsGood
      ? 'bg-[#dfeee4] border-[#26473a] ring-1 ring-[#26473a]/40 animate-metric-flash'
      : 'bg-[#f6e3dc] border-[#943724] ring-1 ring-[#943724]/40 animate-metric-flash'
    : tone === 'good'
      ? 'bg-[#e5efe4] border-[#b7cfb4]'
      : tone === 'warn'
        ? 'bg-[#f6e3dc] border-[#dfb2a3]'
        : 'bg-[#efe8d8] border-[#d6cbb4]';

  return (
    <div
      key={isChanged ? `${label}-${flashKey ?? 0}` : label}
      className={`rounded border px-2 py-1 text-xs ${bg}`}
    >
      <div className="flex items-center justify-between gap-1 text-[10px] uppercase tracking-wide text-[#585046]">
        <span>{label}</span>
        {direction && (
          <span
            aria-hidden="true"
            className="text-[10px] font-semibold text-[#6e6457]"
          >
            {direction === 'higher' ? '↑' : '↓'}
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-1 font-semibold text-[#1f1c18] tabular-nums">
        <span>{Math.round(value)}/100</span>
        {delta && delta.delta !== 0 && (
          <span
            className={`rounded px-1 text-[10px] font-bold font-mono-data ${
              deltaIsGood
                ? 'bg-[#26473a] text-[#faf6ed]'
                : 'bg-[#943724] text-[#faf6ed]'
            }`}
          >
            {formatSignedDelta(delta.delta)}
          </span>
        )}
      </div>
    </div>
  );
}

export function DistrictInspector({
  district,
  voices,
  open = true,
  recentAction = null,
  onOpen,
  onClose,
  onOpenHistory,
  onOpenSource,
}: DistrictInspectorProps) {
  const uid = useId();
  const institutionsRef = useRef<HTMLDivElement>(null);
  const totalPop = district.cohorts.reduce((s, c) => s + c.population, 0);
  const mostExcludedCohort =
    district.cohorts.length > 0
      ? [...district.cohorts].sort(
          (a, b) => b.statusExclusion - a.statusExclusion,
        )[0]
      : null;
  const peakExclusion = Math.round(mostExcludedCohort?.statusExclusion ?? 0);
  const peakBand = exclusionBand(peakExclusion);
  const activeReceipt =
    recentAction && recentAction.districtId === district.id
      ? recentAction
      : null;
  const deltaByKey = new Map(
    activeReceipt?.metricDeltas.map((d) => [d.key, d]) ?? [],
  );

  const exclusionSpec: LeverPopoverSpec = {
    id: `${uid}-exclusion-info`,
    title: 'Status Exclusion (Lower Is Better)',
    natureBadge: 'Lower Boosts Flourishing',
    natureTone: 'mode',
    costLabel: `${peakExclusion}/100 · ${peakBand.label}`,
    summary: `The Power & Closure map readout "Excl ${peakExclusion}" tracks the highest Cohort Status Exclusion in ${shortDistrictName(district.name)}${
      mostExcludedCohort ? ` (${mostExcludedCohort.label})` : ''
    }.`,
    impacts: [
      'Directly lowers Dignity (−0.85×), Civic Voice, and Wages',
      'Above 38 on a minority Cohort triggers neighborhood flight & Segregation',
      'Lower via Open Guilds & Trades (−12), inclusive Charters (−4), or Civil Service Reform; Disciplinary policing raises it (+4)',
    ],
    statusNote:
      '<20 Low (healthy) · 20–34 Moderate drag · ≥35 High harm to Flourishing.',
  };

  if (!open) {
    return (
      <div
        role="region"
        aria-label="Restore District Inspector"
        className="shrink-0 flex items-center justify-between gap-2 rounded-lg border border-[var(--paper-rule)] bg-[var(--paper-card)] px-2.5 py-1.5 shadow-xs"
      >
        <div className="min-w-0 truncate text-xs font-atlas font-semibold text-[var(--ink-primary)]">
          {shortDistrictName(district.name)}{' '}
          <span className="font-sans font-normal text-[11px] text-[var(--ink-secondary)]">
            · Inspector hidden
          </span>
        </div>
        {onOpen && (
          <button
            type="button"
            onClick={onOpen}
            className="shrink-0 rounded border border-[#2c4c3e] bg-[#e6f1ea] px-2.5 py-0.5 text-[11px] font-semibold text-[#1f3b2e] hover:bg-[#d5e7dc] cursor-pointer"
          >
            Show Inspector
          </button>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Selected District Inspector"
      className="atlas-card rounded-lg p-3.5 space-y-3"
    >
      <div className="border-b border-[#e2d7c1] pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="font-atlas text-lg font-bold text-[#1f1c18]">
                {onOpenHistory ? (
                  <button
                    type="button"
                    onClick={() => onOpenHistory(district.id)}
                    title={`Read historical dossier & primary sources for ${district.name}`}
                    className="text-left underline decoration-dotted decoration-[#8f7e63] underline-offset-4 hover:text-[var(--philly-brick)] hover:decoration-[var(--philly-brick)] cursor-pointer"
                  >
                    {district.name}
                  </button>
                ) : (
                  district.name
                )}
              </h2>
              {onOpenHistory && (
                <button
                  type="button"
                  onClick={() => onOpenHistory(district.id)}
                  aria-label={`Open history of ${district.name}`}
                  className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-1.5 py-0.5 text-[10px] font-semibold text-[#26473a] hover:bg-[#e5dcc9] cursor-pointer"
                >
                  History ↗
                </button>
              )}
            </div>
            <p className="text-xs text-[#585046] mt-0.5">
              {district.historicalNote}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span className="rounded border border-[#cfc3ab] bg-[#efe7d6] px-2 py-0.5 text-[11px] font-medium capitalize text-[#3a332b]">
              {district.jurisdiction.replace('-', ' ')}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Hide District Inspector"
                className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-1.5 py-0.5 text-[10px] text-[#585046] hover:bg-[#e5dcc9] cursor-pointer"
              >
                Hide
              </button>
            )}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#585046]">
          <span>Population: <strong>{totalPop}</strong></span>
          <span>·</span>
          <span>Jobs: <strong>{district.jobs}</strong></span>
          <span>·</span>
          <span>Housing: <strong>{district.housingCapacity}</strong> (Quality {Math.round(district.housingQuality)}/100)</span>
          <span>·</span>
          <span title="Governance Mode shaped by Foucault's Sovereign, Disciplinary, or Biopolitical frameworks">
            Mode: <strong className="capitalize">{district.policingMode}</strong>
            {district.policingMode !== district.targetPolicingMode && (
              <em className="text-[#8b4513]"> → shifting to {district.targetPolicingMode}</em>
            )}
          </span>
          <span>·</span>
          <button
            type="button"
            {...toggletipTriggerProps(exclusionSpec.id)}
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.2 text-[10px] font-medium hover:brightness-95 cursor-help ${peakBand.pillClasses}`}
          >
            Peak Exclusion: <strong>{peakExclusion}</strong> ({peakBand.label}) ↓
          </button>
          <LeverPopoverCard spec={exclusionSpec} placement="left" />
        </div>
      </div>

      {/* 4-Layer Sociological Metrics */}
      <div className="grid grid-cols-3 gap-1.5">
        <div title="Land Rent (0–100 · lower is better): cost of housing & commercial plots driven by demand and growth.">
          <MetricPill
            label="Land Rent"
            value={district.landRent}
            direction="lower"
            tone={district.landRent >= 65 ? 'warn' : 'neutral'}
            delta={deltaByKey.get('landRent')}
            flashKey={activeReceipt?.id}
          />
        </div>
        <div title="Solidarity (0–100 · higher is better): mutual social cohesion & trust anchored by Civic Institutions.">
          <MetricPill
            label="Solidarity"
            value={district.solidarity}
            direction="higher"
            tone={district.solidarity >= 65 ? 'good' : 'neutral'}
            delta={deltaByKey.get('solidarity')}
            flashKey={activeReceipt?.id}
          />
        </div>
        <div title="Anomie (0–100 · lower is better): breakdown of shared expectations when rapid growth outpaces Civic Institutions (Durkheim).">
          <MetricPill
            label="Anomie"
            value={district.anomie}
            direction="lower"
            tone={district.anomie >= 38 ? 'warn' : 'good'}
            delta={deltaByKey.get('anomie')}
            flashKey={activeReceipt?.id}
          />
        </div>
        <div title="Plausibility Structure (0–100 · higher is better): institutional backing that makes shared civic life feel steady and legitimate (Berger & Luckmann).">
          <MetricPill
            label="Plausibility"
            value={district.plausibilityStructure}
            direction="higher"
            tone={district.plausibilityStructure >= 65 ? 'good' : 'neutral'}
            delta={deltaByKey.get('plausibilityStructure')}
            flashKey={activeReceipt?.id}
          />
        </div>
        <div title="Public Sphere (0–100 · higher is better): open civic assembly, reading rooms, and cross-group deliberation.">
          <MetricPill
            label="Public Sphere"
            value={district.publicSphere}
            direction="higher"
            tone={district.publicSphere >= 60 ? 'good' : 'neutral'}
            delta={deltaByKey.get('publicSphere')}
            flashKey={activeReceipt?.id}
          />
        </div>
        <div title="Segregation (0–100 · lower is better): spatial sorting and status isolation across District borders (Schelling).">
          <MetricPill
            label="Segregation"
            value={district.segregationIndex}
            direction="lower"
            tone={district.segregationIndex >= 50 ? 'warn' : 'neutral'}
            delta={deltaByKey.get('segregationIndex')}
            flashKey={activeReceipt?.id}
          />
        </div>
      </div>

      {activeReceipt?.newInstitutionName && (
        <div
          key={`new-inst-banner-${activeReceipt.id}`}
          className="animate-metric-flash flex items-center justify-between gap-2 rounded border border-[#26473a]/50 bg-[#e6f1ea] px-2.5 py-1.5 text-[11px] text-[#1a3428]"
        >
          <span className="truncate font-semibold">
            ✓ Newly Chartered: {activeReceipt.newInstitutionName}
          </span>
          <button
            type="button"
            onClick={() =>
              institutionsRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
              })
            }
            className="shrink-0 font-semibold underline hover:text-[#1d1a16] cursor-pointer"
          >
            View in ledger ↓
          </button>
        </div>
      )}

      {/* Cohorts */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#585046] mb-1.5">
          Cohorts in District
        </h3>
        <div className="space-y-2">
          {district.cohorts.map((c) => (
            <div
              key={c.id}
              className="rounded border border-[#dcd1ba] bg-[#f4efe4] p-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1f1c18]">{c.label}</span>
                <span
                  className="rounded bg-[#e6dcc8] px-1.5 py-0.5 text-[11px] font-medium tabular-nums"
                  title="Resident population in this District and composite Human Flourishing score (0–100)"
                >
                  Pop {c.population} · Flourishing {c.flourishing.overall}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#585046]">
                {c.origin} · {c.religionWorldview} ·{' '}
                <span className="capitalize">{c.socialClass.replace('-', ' ')}</span>
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-1 text-[11px] tabular-nums">
                <span>Wages: <strong>{Math.round(c.wages)}</strong></span>
                <span>Rent Burden: <strong>{Math.round(c.rentBurden)}</strong></span>
                <span
                  className={`cursor-help ${exclusionBand(Math.round(c.statusExclusion)).inlineClasses}`}
                  title="Status Exclusion (0–100 · lower is better): directly reduces Cohort Dignity, Civic Voice, and Wages."
                >
                  Exclusion: <strong>{Math.round(c.statusExclusion)}</strong>{' '}
                  <span className="text-[10px]">
                    ({exclusionBand(Math.round(c.statusExclusion)).label} ↓)
                  </span>
                </span>
              </div>
              {/* Du Bois Statistical Plate capability bars */}
              <div className="mt-2 grid grid-cols-5 gap-1.5 text-[10px] text-[#585046]">
                {[
                  {
                    label: 'Material',
                    tip: 'Material Security (0–100): real wages after rent burden.',
                    val: c.flourishing.materialSecurity,
                    color: '#943724',
                  },
                  {
                    label: 'Health',
                    tip: 'Bodily Health (0–100): housing quality, crowding, and sanitation.',
                    val: c.flourishing.bodilyHealth,
                    color: '#26473a',
                  },
                  {
                    label: 'Belong',
                    tip: 'Social Belonging (0–100): District solidarity and community access.',
                    val: c.flourishing.socialBelonging,
                    color: '#9b7034',
                  },
                  {
                    label: 'Dignity',
                    tip: 'Dignity & Inclusion (0–100): freedom from caste/guild humiliation.',
                    val: c.flourishing.dignityInclusion,
                    color: '#2d4e61',
                  },
                  {
                    label: 'Voice',
                    tip: 'Civic Voice (0–100): participation in local institutions and the Public Sphere.',
                    val: c.flourishing.civicVoice,
                    color: '#56524b',
                  },
                ].map((bar) => (
                  <div key={bar.label} title={bar.tip} className="cursor-help">
                    <div className="flex justify-between tabular-nums">
                      <span>{bar.label}</span>
                      <span className="font-semibold text-[#1d1a16]">
                        {Math.round(bar.val)}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ded4be]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, Math.min(100, bar.val))}%`,
                          backgroundColor: bar.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Civic Institutions */}
      <div ref={institutionsRef}>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#585046] mb-1.5">
          Civic Institutions ({district.institutions.length})
        </h3>
        {district.institutions.length === 0 ? (
          <p className="text-xs italic text-[#6e6458]">
            No chartered Civic Institutions yet—rapid growth here risks anomie.
          </p>
        ) : (
          <div className="space-y-1">
            {district.institutions.map((inst) => {
              const isNew = activeReceipt?.newInstitutionId === inst.id;
              return (
                <div
                  key={inst.id}
                  className={`flex items-center justify-between rounded border px-2 py-1 text-xs ${
                    isNew
                      ? 'animate-metric-flash border-[#26473a] bg-[#e6f1ea]'
                      : 'border-[#e2d7c1] bg-[#f8f3e8]'
                  }`}
                >
                  <div>
                    {isNew && (
                      <span className="mr-1.5 rounded bg-[#26473a] px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#faf6ed]">
                        NEW
                      </span>
                    )}
                    <span className="font-medium text-[#1f1c18]">{inst.name}</span>{' '}
                    <span
                      className="ml-1 text-[11px] text-[#585046]"
                      title="Institution Strength (capacity to buffer Anomie) and Inclusion (openness to minority Cohorts)"
                    >
                      (Strength {inst.strength} · Inclusion {inst.inclusivity})
                    </span>
                  </div>
                  {inst.sourceIds[0] && (
                    <button
                      type="button"
                      onClick={() => onOpenSource(inst.sourceIds[0])}
                      className="text-[10px] underline text-[#3d5a4c] hover:text-[#1f1c18] cursor-pointer"
                    >
                      source
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Street Voices */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#585046] mb-1.5">
          Street Voices
        </h3>
        <div className="space-y-1.5">
          {voices.map((v) => (
            <blockquote
              key={v.id}
              className="rounded border-l-2 border-[#7b6748] bg-[#f1eadc] px-2.5 py-1.5 text-xs text-[#2d2822]"
            >
              <div className="text-[11px] font-semibold text-[#585046] mb-0.5">
                {v.cohortLabel}
              </div>
              <p className="italic">{v.quote}</p>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
