import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Incident } from '../sim/incidents/types';
import { getSourceById } from '../sim/sources';

/** One thing that happened, told once. It waits for an answer, gives the outcome, and offers the paper. */
export function IncidentModal({ incident, place, year, plate, onChoose, onWriteLaw, onOpenSource, onDone }: {
  incident: Incident | null; place: string; year: number; plate?: ReactNode;
  onChoose: (index: number) => void; onWriteLaw: (text: string) => void; onOpenSource: (id: string) => void; onDone: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const after = useRef<HTMLHeadingElement>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (incident && !d.open) { setChosen(null); d.showModal(); }
    if (!incident && d.open) d.close();
  }, [incident]);
  // On the title, not on a choice: an Enter meant for the last turn must not answer this.
  useEffect(() => { if (incident) title.current?.focus({ preventScroll: true }); }, [incident]);
  useEffect(() => { if (chosen !== null) after.current?.focus({ preventScroll: true }); }, [chosen]);
  const choice = incident && chosen !== null ? incident.choices[chosen] : null;
  const suggested = choice?.suggestsLaw ?? incident?.choices.find((c) => c.suggestsLaw)?.suggestsLaw;
  const news = incident && incident.choices.length === 0;
  const sources = incident?.documented ? incident.sourceIds.map((id) => getSourceById(id)).filter((s) => s !== undefined) : [];
  return (
    <dialog ref={ref} closedby="none" className="civic-dialog incident" aria-labelledby="incident-title" aria-describedby="incident-text"
      onCancel={(e) => { e.preventDefault(); if (choice || news) onDone(); }}>
      {incident && (
        <>
          <div className="incident-plate" aria-hidden="true">{plate}</div>
          <div className="incident-body">
            <div className="incident-story">
              <p className="law-letterhead"><span>{place}</span><span className="tabular-nums">{year}</span></p>
              <h2 id="incident-title" ref={title} tabIndex={-1} className="font-atlas">{incident.title}</h2>
              <p id="incident-text" className="font-atlas">{incident.text}</p>
              {sources.length > 0 && <p className="incident-source">This happened. Read more: {sources.map((s) => <button key={s.id} type="button" className="law-link" onClick={() => onOpenSource(s.id)}>{s.title}</button>)}</p>}
            </div>
            <div className="incident-answer">
              {choice ? (
                <>
                  <p className="law-kicker">{choice.label}</p>
                  <h3 ref={after} tabIndex={-1} className="incident-outcome font-atlas">{choice.outcome}</h3>
                  <div className="incident-next">
                    <button type="button" className="law-go" onClick={() => onWriteLaw(suggested ?? '')}>Write a law about this</button>
                    <button type="button" className="law-plain" onClick={onDone}>Carry on</button>
                  </div>
                  {suggested && <p className="incident-suggest">Perhaps: <q className="font-atlas">{suggested}</q></p>}
                </>
              ) : news ? (
                <button type="button" className="law-go" onClick={onDone}>Carry on</button>
              ) : (
                <>
                  <p className="law-kicker">What will you do?</p>
                  {incident.choices.map((c, i) => (
                    <button key={c.label} type="button" className="incident-choice font-atlas" onClick={() => { setChosen(i); onChoose(i); }}>{c.label}</button>
                  ))}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
