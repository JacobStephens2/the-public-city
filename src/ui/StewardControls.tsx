import { useState } from 'react';
import type {
  CivicInstitutionKind,
  District,
  GameState,
  GovernanceMode,
  StewardAction,
  TransitCorridor,
} from '../sim/types';
import { type ActionReceipt, formatSignedDelta } from './actionFeedback';

interface StewardControlsProps {
  state: GameState;
  district: District;
  highlightCharter?: boolean;
  recentAction?: ActionReceipt | null;
  onDismissRecentAction?: () => void;
  onAction: (action: StewardAction) => void;
}

const INSTITUTION_OPTIONS: {
  kind: CivicInstitutionKind;
  label: string;
  cost: number;
}[] = [
  { kind: 'mutual-aid', label: 'Mutual-Aid Society', cost: 24 },
  { kind: 'school', label: 'Civic School', cost: 28 },
  { kind: 'public-health', label: 'Sanitation & Dispensary', cost: 30 },
  { kind: 'press', label: 'Broadside & Reading Room', cost: 22 },
  { kind: 'guild', label: 'Artisans Guild Hall', cost: 26 },
  { kind: 'ward-club', label: 'Ward Political Club', cost: 18 },
];

export function StewardControls({
  state,
  district,
  highlightCharter = false,
  recentAction = null,
  onDismissRecentAction,
  onAction,
}: StewardControlsProps) {
  const [instKind, setInstKind] = useState<CivicInstitutionKind>('mutual-aid');
  const selectedInst = INSTITUTION_OPTIONS.find((o) => o.kind === instKind)!;

  const connectedCorridors: TransitCorridor[] = state.corridors.filter(
    (c) =>
      !c.built &&
      state.year >= c.unlockYear &&
      (c.from === district.id || c.to === district.id),
  );

  const disabled = Boolean(
    state.failure || state.pendingInflection || state.eraComplete,
  );

  return (
    <section
      aria-label="Levers"
      className="rounded-lg border border-[#cfc3ab] bg-[#faf6ed] p-2.5 shadow-sm space-y-2"
    >
      <div className="flex items-center justify-between border-b border-[#e2d7c1] pb-1">
        <h3 className="font-atlas text-xs font-bold uppercase tracking-wide text-[#1f1c18]">
          Levers · {district.name}
        </h3>
        <span
          className="text-[11px] text-[#585046] cursor-help"
          title="Political Capital (PC) limits how many decrees a Steward can enact before advancing turns."
        >
          Political Capital: <strong>{state.politicalCapital}</strong>/{state.maxPoliticalCapital}
        </span>
      </div>

      {recentAction && (
        <div
          key={recentAction.id}
          role="status"
          aria-live="polite"
          className="animate-metric-flash rounded border border-[#9cb9a8] border-l-4 border-l-[#26473a] bg-[#e6f1ea] px-2 py-1.5 text-[11px] text-[#1a3428]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 font-semibold leading-snug">
              <span aria-hidden="true">✓ </span>
              {recentAction.headline}{' '}
              <span className="font-mono-data text-[10px] font-normal text-[#3b5245]">
                ({recentAction.costSummary})
              </span>
            </div>
            {onDismissRecentAction && (
              <button
                type="button"
                onClick={onDismissRecentAction}
                aria-label="Dismiss action receipt"
                className="shrink-0 rounded px-1 text-[11px] leading-none text-[#3b5245] hover:bg-[#d5e7dc] cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
          {(recentAction.metricDeltas.length > 0 ||
            recentAction.otherHighlights.length > 0) && (
            <div className="mt-1 flex flex-wrap gap-1">
              {recentAction.metricDeltas.map((m) => {
                const good = (m.delta > 0) === m.positiveIsGood;
                return (
                  <span
                    key={m.key}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium font-mono-data ${
                      good
                        ? 'bg-[#d5e7dc] text-[#1a3428]'
                        : 'bg-[#f4ddd6] text-[#7a2a19]'
                    }`}
                  >
                    {m.label} {formatSignedDelta(m.delta)}
                  </span>
                );
              })}
              {recentAction.otherHighlights.map((item) => (
                <span
                  key={item}
                  className="rounded bg-[#faf6ed] px-1.5 py-0.5 text-[10px] font-medium text-[#3a332b] border border-[#cad9cf]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Found Civic Institution */}
      <div className="space-y-1.5">
        <label
          htmlFor="inst-select"
          title="Durkheim, Berger & Du Bois: Civic Institutions buffer Anomie and stabilize neighborhood trust."
          className="block text-[11px] font-semibold uppercase tracking-wide text-[#585046] cursor-help"
        >
          Charter Civic Institution
        </label>
        <div className="flex gap-1.5">
          <select
            id="inst-select"
            name="institutionKind"
            value={instKind}
            onChange={(e) =>
              setInstKind(e.target.value as CivicInstitutionKind)
            }
            className="flex-1 rounded border border-[#cfc3ab] bg-[#f4efe4] px-2 py-1 text-xs text-[#1f1c18]"
          >
            {INSTITUTION_OPTIONS.map((o) => (
              <option key={o.kind} value={o.kind}>
                {o.label} (£{o.cost}, 1 PC)
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={
              disabled ||
              state.treasury < selectedInst.cost ||
              state.politicalCapital < 1
            }
            onClick={() =>
              onAction({
                type: 'found-institution',
                districtId: district.id,
                kind: instKind,
              })
            }
            className={`rounded bg-[#2c4c3e] px-2.5 py-1 text-xs font-medium text-[#faf6ed] hover:bg-[#223c31] disabled:opacity-40 cursor-pointer ${
              highlightCharter ? 'ring-2 ring-[#2c4c3e] ring-offset-2 ring-offset-[#faf6ed]' : ''
            }`}
          >
            Charter
          </button>
        </div>
      </div>

      {/* Foucault Governance Mode */}
      <div className="space-y-1">
        <div
          title="Foucault: Sovereign decree, Disciplinary policing, or Biopolitical public health governance (1 Political Capital)."
          className="text-[11px] font-semibold uppercase tracking-wide text-[#585046] cursor-help"
        >
          Governance Mode · 1 Political Capital
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['sovereign', 'disciplinary', 'biopolitical'] as GovernanceMode[]).map(
            (mode) => {
              const active = district.targetPolicingMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  disabled={disabled || active || state.politicalCapital < 1}
                  onClick={() =>
                    onAction({
                      type: 'shift-governance-mode',
                      districtId: district.id,
                      mode,
                    })
                  }
                  className={`rounded border px-2 py-1 text-xs capitalize cursor-pointer ${
                    active
                      ? 'border-[#1f1c18] bg-[#e2d7c1] font-semibold text-[#1f1c18]'
                      : 'border-[#cfc3ab] bg-[#f4efe4] text-[#3a332b] hover:bg-[#ebe3d2]'
                  } disabled:opacity-50`}
                >
                  {mode}
                </button>
              );
            },
          )}
        </div>
      </div>

      {/* District Housing & Exclusion Reforms */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={disabled || state.treasury < 26 || state.politicalCapital < 1}
          onClick={() =>
            onAction({ type: 'invest-housing', districtId: district.id })
          }
          className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2 py-1 text-left text-xs hover:bg-[#ebe3d2] disabled:opacity-40 cursor-pointer"
        >
          <div className="font-semibold text-[#1f1c18] leading-tight">Build Rowhouses</div>
          <div className="text-[10px] text-[#585046]">£26 · 1 PC · eases rent</div>
        </button>

        <button
          type="button"
          title="Tilly & Memmi: Reduces legal and guild barriers restricting minority Cohorts."
          disabled={disabled || state.treasury < 18 || state.politicalCapital < 2}
          onClick={() =>
            onAction({ type: 'curb-exclusion', districtId: district.id })
          }
          className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2 py-1 text-left text-xs hover:bg-[#ebe3d2] disabled:opacity-40 cursor-pointer"
        >
          <div className="font-semibold text-[#1f1c18] leading-tight">Open Guilds / Curb Closure</div>
          <div className="text-[10px] text-[#585046]">£18 · 2 PC · lowers exclusion</div>
        </button>
      </div>

      {/* City-Wide Civil Service Reform */}
      <button
        type="button"
        title="Weber: Shifts municipal authority from personal Faction patronage toward rational-legal civil service."
        disabled={disabled || state.treasury < 30 || state.politicalCapital < 2}
        onClick={() => onAction({ type: 'civil-service-reform' })}
        className="w-full rounded border border-[#cfc3ab] bg-[#efe7d6] px-2.5 py-1 text-left text-xs hover:bg-[#e5dbc5] disabled:opacity-40 cursor-pointer"
      >
        <div className="flex items-center justify-between font-semibold text-[#1f1c18]">
          <span>City-Wide Civil Service Reform</span>
          <span>£30 · 2 PC</span>
        </div>
      </button>

      {/* Transit Corridors touching this District */}
      {connectedCorridors.length > 0 && (
        <div className="space-y-1">
          <div
            title="Simmel & Alonso: Links neighboring Districts for migration, trade, and cross-ward contact."
            className="text-[11px] font-semibold uppercase tracking-wide text-[#585046] cursor-help"
          >
            Open Transit Corridor
          </div>
          {connectedCorridors.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={
                disabled ||
                state.treasury < c.buildCost ||
                state.politicalCapital < 1
              }
              onClick={() =>
                onAction({ type: 'build-corridor', corridorId: c.id })
              }
              className="w-full flex items-center justify-between rounded border border-[#9cb4a6] bg-[#e9f0ec] px-2.5 py-1.5 text-xs hover:bg-[#dce8e1] disabled:opacity-40 cursor-pointer"
            >
              <span className="font-medium text-[#1f1c18]">{c.name}</span>
              <span className="text-[11px] text-[#2c4c3e]">
                £{c.buildCost} · 1 PC
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
