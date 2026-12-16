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
          <span>Housing: <strong>{district.housingCapacity}</strong> (Quality {Math.round(district.housingQuality)}/100)</span>
          <span>·</span>
          <span title="Governance Mode shaped by Foucault's Sovereign, Disciplinary, or Biopolitical frameworks">
            Mode: <strong className="capitalize">{district.policingMode}</strong>
            {district.policingMode !== district.targetPolicingMode && (
              <em className="text-[#8b4513]"> → shifting to {district.targetPolicingMode}</em>
            )}
          </span>
        </div>
      </div>

      {/* 4-Layer Sociological Metrics */}
      <div className="grid grid-cols-3 gap-1.5">
        <div title="Land Rent (0–100): cost of housing & commercial plots driven by demand and growth.">
          <MetricPill
            label="Land Rent"
            value={district.landRent}
            tone={district.landRent >= 65 ? 'warn' : 'neutral'}
          />
        </div>
        <div title="Solidarity (0–100): mutual social cohesion & trust anchored by Civic Institutions.">
          <MetricPill
            label="Solidarity"
            value={district.solidarity}
            tone={district.solidarity >= 65 ? 'good' : 'neutral'}
          />
        </div>
        <div title="Anomie (0–100): breakdown of shared expectations when rapid growth outpaces Civic Institutions (Durkheim).">
          <MetricPill
            label="Anomie"
            value={district.anomie}
            tone={district.anomie >= 38 ? 'warn' : 'good'}
          />
        </div>
        <div title="Plausibility Structure (0–100): institutional backing that makes shared civic life feel steady and legitimate (Berger & Luckmann).">
          <MetricPill
            label="Plausibility"
            value={district.plausibilityStructure}
            tone={district.plausibilityStructure >= 65 ? 'good' : 'neutral'}
          />
        </div>
        <div title="Public Sphere (0–100): open civic assembly, reading rooms, and cross-group deliberation.">
          <MetricPill
            label="Public Sphere"
            value={district.publicSphere}
            tone={district.publicSphere >= 60 ? 'good' : 'neutral'}
          />
        </div>
        <div title="Segregation (0–100): spatial sorting and status isolation across District borders (Schelling).">
          <MetricPill
            label="Segregation"
            value={district.segregationIndex}
            tone={district.segregationIndex >= 50 ? 'warn' : 'neutral'}
          />
        </div>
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
                  className={c.statusExclusion >= 35 ? 'text-[#8c2f1b]' : ''}
                  title="Status Exclusion (0–100): legal, guild, or cultural barriers restricting dignity and opportunity."
                >
                  Exclusion: <strong>{Math.round(c.statusExclusion)}</strong>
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
