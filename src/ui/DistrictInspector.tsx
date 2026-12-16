import type { District, StreetVoice } from '../sim/types';

interface DistrictInspectorProps {
  district: District;
  voices: StreetVoice[];
  onOpenSource: (sourceId: string) => void;
}

function MetricPill({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: number;
  tone?: 'good' | 'warn' | 'neutral';
}) {
  const bg =
    tone === 'good'
      ? 'bg-[#e5efe4] border-[#b7cfb4]'
      : tone === 'warn'
        ? 'bg-[#f6e3dc] border-[#dfb2a3]'
        : 'bg-[#efe8d8] border-[#d6cbb4]';

  return (
    <div className={`rounded border px-2 py-1 text-xs ${bg}`}>
      <div className="text-[10px] uppercase tracking-wide text-[#585046]">
        {label}
      </div>
      <div className="font-semibold text-[#1f1c18]">{Math.round(value)}/100</div>
    </div>
  );
}

export function DistrictInspector({
  district,
  voices,
  onOpenSource,
}: DistrictInspectorProps) {
  const totalPop = district.cohorts.reduce((s, c) => s + c.population, 0);

  return (
    <section
      aria-label="Selected District Inspector"
      className="atlas-card rounded-lg p-3.5 space-y-3"
    >
      <div className="border-b border-[#e2d7c1] pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-atlas text-lg font-bold text-[#1f1c18]">
              {district.name}
            </h2>
            <p className="text-xs text-[#585046] mt-0.5">
              {district.historicalNote}
            </p>
          </div>
          <span className="shrink-0 rounded border border-[#cfc3ab] bg-[#efe7d6] px-2 py-0.5 text-[11px] font-medium capitalize text-[#3a332b]">
            {district.jurisdiction.replace('-', ' ')}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#585046]">
          <span>Population: <strong>{totalPop}</strong></span>
          <span>·</span>
          <span>Jobs: <strong>{district.jobs}</strong></span>
          <span>·</span>
          <span>Housing: <strong>{district.housingCapacity}</strong> (Qual {Math.round(district.housingQuality)})</span>
          <span>·</span>
          <span>
            Mode: <strong className="capitalize">{district.policingMode}</strong>
            {district.policingMode !== district.targetPolicingMode && (
              <em className="text-[#8b4513]"> → shifting to {district.targetPolicingMode}</em>
            )}
          </span>
        </div>
      </div>

      {/* 4-Layer Sociological Metrics */}
      <div className="grid grid-cols-3 gap-1.5">
        <MetricPill
          label="Land Rent"
          value={district.landRent}
          tone={district.landRent >= 65 ? 'warn' : 'neutral'}
        />
        <MetricPill
          label="Solidarity"
          value={district.solidarity}
          tone={district.solidarity >= 65 ? 'good' : 'neutral'}
        />
        <MetricPill
          label="Anomie"
          value={district.anomie}
          tone={district.anomie >= 38 ? 'warn' : 'good'}
        />
        <MetricPill
          label="Plausibility"
          value={district.plausibilityStructure}
          tone={district.plausibilityStructure >= 65 ? 'good' : 'neutral'}
        />
        <MetricPill
          label="Public Sphere"
          value={district.publicSphere}
          tone={district.publicSphere >= 60 ? 'good' : 'neutral'}
        />
        <MetricPill
          label="Segregation"
          value={district.segregationIndex}
          tone={district.segregationIndex >= 50 ? 'warn' : 'neutral'}
        />
      </div>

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
                <span className="rounded bg-[#e6dcc8] px-1.5 py-0.5 text-[11px] font-medium">
                  Pop {c.population} · Flr {c.flourishing.overall}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#585046]">
                {c.origin} · {c.religionWorldview} ·{' '}
                <span className="capitalize">{c.socialClass.replace('-', ' ')}</span>
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-1 text-[11px] tabular-nums">
                <span>Wages: <strong>{Math.round(c.wages)}</strong></span>
                <span>Rent Burden: <strong>{Math.round(c.rentBurden)}</strong></span>
                <span className={c.statusExclusion >= 35 ? 'text-[#8c2f1b]' : ''}>
                  Exclusion: <strong>{Math.round(c.statusExclusion)}</strong>
                </span>
              </div>
              {/* Du Bois Statistical Plate micro-bars */}
              <div className="mt-2 grid grid-cols-5 gap-1.5 text-[10px] text-[#585046]">
                {[
                  { label: 'Mat', val: c.flourishing.materialSecurity, color: '#943724' },
                  { label: 'Hlth', val: c.flourishing.bodilyHealth, color: '#26473a' },
                  { label: 'Bel', val: c.flourishing.socialBelonging, color: '#9b7034' },
                  { label: 'Dig', val: c.flourishing.dignityInclusion, color: '#2d4e61' },
                  { label: 'Voice', val: c.flourishing.civicVoice, color: '#56524b' },
                ].map((bar) => (
                  <div key={bar.label}>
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
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#585046] mb-1.5">
          Civic Institutions ({district.institutions.length})
        </h3>
        {district.institutions.length === 0 ? (
          <p className="text-xs italic text-[#6e6458]">
            No chartered Civic Institutions yet—rapid growth here risks anomie.
          </p>
        ) : (
          <div className="space-y-1">
            {district.institutions.map((inst) => (
              <div
                key={inst.id}
                className="flex items-center justify-between rounded border border-[#e2d7c1] bg-[#f8f3e8] px-2 py-1 text-xs"
              >
                <div>
                  <span className="font-medium text-[#1f1c18]">{inst.name}</span>
                  <span className="ml-1.5 text-[10px] text-[#585046]">
                    (Str {inst.strength} · Incl {inst.inclusivity})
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
            ))}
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
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#585046] mb-0.5">
                <span>{v.cohortLabel}</span>
                <span className="rounded bg-[#e2d7c1] px-1.5 py-0.2 uppercase">
                  {v.source === 'ai' ? 'Gemini AI' : 'Sim'}
                </span>
              </div>
              <p className="italic">{v.quote}</p>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
