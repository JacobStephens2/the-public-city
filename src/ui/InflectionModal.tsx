import { useEffect, useLayoutEffect, useRef } from 'react';
import { formatCurrency } from '../sim/eras';
import { getSourceById } from '../sim/sources';
import { curly } from './laws/words';
import type { CurrencySymbol, InflectionOption, InflectionPoint } from '../sim/types';

interface InflectionModalProps {
  inflection: InflectionPoint | null;
  currencySymbol?: CurrencySymbol;
  onChoose: (optionId: string) => void;
  onOpenSource: (sourceId: string) => void;
}

/** What a choice takes and gives, in one short sentence. */
function priceWords({ treasuryDelta, politicalCapitalDelta }: InflectionOption, symbol: CurrencySymbol): string {
  const amounts: [number, string][] = [
    [treasuryDelta, formatCurrency(Math.abs(treasuryDelta), symbol)],
    [politicalCapitalDelta, `${Math.abs(politicalCapitalDelta)} Political Capital`],
  ];
  const side = (sign: number) => amounts.filter(([n]) => n * sign > 0).map(([, words]) => words).join(' and ');
  const takes = side(-1), gives = side(1);
  if (!takes && !gives) return 'Costs nothing.';
  return [takes && `Costs ${takes}.`, gives && `Brings in ${gives}.`].filter(Boolean).join(' ');
}

/** A real turning point in the city's history. It waits until the Steward has answered. */
export function InflectionModal({
  inflection,
  currencySymbol = '£',
  onChoose,
  onOpenSource,
}: InflectionModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (inflection && !dialog.open) dialog.showModal();
    else if (!inflection && dialog.open) dialog.close();
  }, [inflection]);
  // On the title, not on a choice: an Enter meant for the last turn must not answer this.
  useEffect(() => {
    if (!inflection) return;
    dialogRef.current?.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [inflection]);

  return (
    <dialog
      ref={dialogRef}
      closedby="none"
      aria-labelledby="inflection-title"
      onCancel={(e) => e.preventDefault()}
      className="civic-dialog incident decision"
    >
      {inflection && (
        <div className="incident-body">
          <div className="incident-story">
            <p className="law-letterhead">
              <span>The city must decide</span>
              <span className="tabular-nums">{inflection.year}</span>
            </p>
            <h2 id="inflection-title" ref={title} tabIndex={-1} className="font-atlas">
              {inflection.title.replace(/^\d{4} (· )?/, '')}
            </h2>
            <p className="font-atlas">{curly(inflection.prompt)}</p>
            {/* What each side wanted, in the game's words. Nobody said these lines, so no quotation marks. */}
            <ul className="decision-voices">
              {inflection.standpoints.map((s) => (
                <li key={s.cohortLabel}>
                  <strong>{s.cohortLabel}</strong>
                  <p className="font-atlas">{curly(s.argument)}</p>
                </li>
              ))}
            </ul>
            <p className="incident-source">
              Read more:{' '}
              {inflection.sourceIds.map((id) => {
                const source = getSourceById(id);
                return source && (
                  <button key={id} type="button" className="law-link" onClick={() => onOpenSource(id)}>
                    {source.title}
                  </button>
                );
              })}
            </p>
          </div>
          <div className="incident-answer">
            <p className="law-kicker">What will you do?</p>
            {inflection.options.map((option) => (
              <button key={option.id} type="button" className="incident-choice" onClick={() => onChoose(option.id)}>
                <span className="font-atlas">{option.label}</span>
                <small>{curly(option.summary)}</small>
                <small className="decision-price">{priceWords(option, currencySymbol)}</small>
              </button>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
