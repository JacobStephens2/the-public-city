import { useEffect, useRef } from 'react';
import { formatSignedCurrency } from '../sim/eras';
import { getSourceById } from '../sim/sources';
import type { CurrencySymbol, InflectionPoint } from '../sim/types';

interface InflectionModalProps {
  inflection: InflectionPoint | null;
  currencySymbol?: CurrencySymbol;
  onChoose: (optionId: string) => void;
  onOpenSource: (sourceId: string) => void;
}

export function InflectionModal({
  inflection,
  currencySymbol = '£',
  onChoose,
  onOpenSource,
}: InflectionModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (inflection && !dialog.open) {
      dialog.showModal();
    } else if (!inflection && dialog.open) {
      dialog.close();
    }
  }, [inflection]);

  // Native <dialog closedby="none"> + cancel prevention requires choosing an Inflection option
  return (
    <dialog
      ref={dialogRef}
      closedby="none"
      aria-labelledby="inflection-title"
      onCancel={(e) => e.preventDefault()}
      className="m-auto max-w-2xl w-[92vw] rounded-xl border border-[#8f7e63] bg-[#faf6ed] p-0 text-[#1f1c18] shadow-2xl"
    >
      {inflection && (
        <div className="p-6 space-y-4">
          <div className="border-b border-[#dcd1ba] pb-3">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[#7b5b34]">
              Historical Inflection Point · {inflection.year}
            </div>
            <h1
              id="inflection-title"
              className="font-atlas text-2xl font-bold text-[#1f1c18] mt-1"
            >
              {inflection.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#3a332b]">
              {inflection.prompt}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {inflection.standpoints.map((s) => (
              <div
                key={s.cohortLabel}
                className="rounded-lg border border-[#dcd1ba] bg-[#f2ecdf] p-3 text-xs"
              >
                <div className="font-semibold text-[#1f1c18]">
                  {s.cohortLabel}
                </div>
                <p className="mt-1 italic text-[#4a4238]">{s.argument}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#585046]">
              Steward Judgment (No Formulaic Right Answer)
            </div>
            {inflection.options.map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                autoFocus={idx === 0}
                onClick={() => onChoose(opt.id)}
                className="w-full text-left rounded-lg border border-[#c5b699] bg-[#f4efe4] p-3 hover:border-[#2c4c3e] hover:bg-[#eae3d3] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-atlas font-bold text-sm text-[#1f1c18]">
                    {opt.label}
                  </span>
                  <span className="shrink-0 rounded bg-[#e2d7c1] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#3a332b]">
                    {opt.modeTag} · {formatSignedCurrency(opt.treasuryDelta, currencySymbol)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#3a332b]">{opt.summary}</p>
                <p className="mt-1 text-[11px] text-[#615547]">
                  <em>Sociological tradeoff:</em> {opt.sociologicalTradeoff}
                </p>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#e2d7c1] text-[11px] text-[#585046]">
            <span>Primary Sources:</span>
            {inflection.sourceIds.map((sid) => {
              const src = getSourceById(sid);
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => onOpenSource(sid)}
                  className="rounded border border-[#cfc3ab] bg-[#efe7d6] px-2 py-0.5 hover:bg-[#e3d7be] text-[#2c4c3e] underline cursor-pointer"
                >
                  {src ? `${src.author} (${src.year})` : sid}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </dialog>
  );
}
