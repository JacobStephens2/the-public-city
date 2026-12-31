import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Law, LawEvent } from '../../sim/laws/types';
import type { GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import { answerLaw, repealLaw } from './engine';
import { useLawRecord } from './useLawWork';
import { changeWords, obedienceWords, STATUS_WORDS, supportWords } from './words';

const EVENT_WORDS: Record<LawEvent['kind'], string> = {
  enacted: 'Signed', protest: 'Protest', evasion: 'Dodged', defense: 'Defended', softened: 'Softened', enforced: 'Enforced',
  'struck-down': 'Struck down', repealed: 'Repealed', 'dead-letter': 'Ignored', milestone: 'It holds',
};

function Gauge({ words, value, tone }: { words: string; value: number; tone: 'pine' | 'brass' }) {
  return (
    <div className="book-gauge" data-tone={tone}>
      <p className="font-atlas">{words}</p>
      <div aria-hidden="true"><i style={{ width: `${Math.max(2, value)}%` }} /></div>
    </div>
  );
}

function Answers({ law, state, onChange }: { law: Law; state: GameState; onChange: (next: GameState, what: 'softened' | 'enforced' | 'repealed') => void }) {
  const [sure, setSure] = useState(false);
  useEffect(() => setSure(false), [law.id]);
  // The engine is pure, so asking it is the honest way to know the price.
  const answers = [
    { what: 'softened' as const, label: 'Soften it', about: 'It asks less, and fewer people fight it.', next: answerLaw(state, law.id, 'soften') },
    { what: 'enforced' as const, label: 'Enforce it', about: 'More people keep it. Some resent you for it.', next: answerLaw(state, law.id, 'enforce') },
    { what: 'repealed' as const, label: sure ? 'Yes, repeal it' : 'Repeal it', about: 'It comes off the books. What it changed may last.', next: repealLaw(state, law.id) },
  ];
  return (
    <ul className="book-answers">
      {answers.map(({ what, label, about, next }) => {
        const cost = Math.round(state.politicalCapital - next.politicalCapital);
        const cannot = next === state;
        return (
          <li key={what}>
            <button type="button" className="law-plain" disabled={cannot} data-sure={what === 'repealed' && sure ? true : undefined}
              onClick={() => { if (what === 'repealed' && !sure) setSure(true); else onChange(next, what); }}>{label}</button>
            <p>{cannot ? 'You lack the Political Capital for this now.' : about}{cost > 0 && ` Takes ${cost} Political Capital.`}</p>
          </li>
        );
      })}
    </ul>
  );
}

function Page({ law, state, onChange, onDistrict }: {
  law: Law; state: GameState; onChange: (next: GameState, what: 'softened' | 'enforced' | 'repealed') => void; onDistrict: (id: NonNullable<LawEvent['districtId']>) => void;
}) {
  const record = useLawRecord(state, law.year < state.year ? law.id : null);
  const [changed, setChanged] = useState('');
  const standing = law.status === 'standing';
  const latest = law.events.filter((e) => e.kind !== 'enacted' && e.kind !== 'softened' && e.kind !== 'enforced').at(-1);
  const age = state.year - law.year;
  return (
    <article className="book-law" aria-label={law.reading.title}>
      <p className="law-letterhead"><span>{law.reading.title}</span><span className="tabular-nums">{law.year}</span></p>
      <h3 className="law-text" data-size={law.text.length > 260 ? 'small' : 'middle'} tabIndex={-1}>{law.text}</h3>
      {!standing && <p className="book-stamp">{STATUS_WORDS[law.status]}</p>}
      {standing && (
        <div className="book-gauges">
          <Gauge words={supportWords(law.support)} value={law.support} tone="pine" />
          <Gauge words={obedienceWords(law.compliance)} value={law.compliance} tone="brass" />
        </div>
      )}
      {standing && latest && <p className="book-why"><b>{EVENT_WORDS[latest.kind]}, {latest.year}.</b> {latest.headline}</p>}
      {changed && <p className="book-changed" role="status">{changed}</p>}
      {standing && !state.eraComplete && !state.failure && <Answers law={law} state={state} onChange={(next, what) => { setChanged(changeWords(state, next, law.id, what)); onChange(next, what); }} />}
      <h4 className="law-kicker">What it has done</h4>
      {age <= 0 ? <p className="book-quiet">The ink is still wet. Move the years on to find out.</p>
        : record === null ? <p className="book-quiet" role="status">Looking back over {age} years…</p>
          : record.length === 0 ? <p className="book-quiet">Nothing you could point to yet.</p>
            : <ul className="law-does">{record.map((r) => <li key={r}>{r}</li>)}</ul>}
      <h4 className="law-kicker">Its story so far</h4>
      <ol className="book-story">
        {[...law.events].reverse().map((e, i) => (
          <li key={`${e.year}-${e.kind}-${i}`} data-kind={e.kind}>
            <span className="tabular-nums">{e.year}</span>
            <div>
              <p><b>{EVENT_WORDS[e.kind]}.</b> {e.headline}</p>
              {e.detail && <p className="book-detail">{e.detail}{e.districtId && <> <button type="button" className="law-link" onClick={() => onDistrict(e.districtId!)}>See {shortDistrictName(state.districts[e.districtId].name)}</button></>}</p>}
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

/** Every Law the Steward has signed, open at one of them. */
export function StatuteBook({ open, state, lawId, onLaw, onClose, onWrite, onChange, onDistrict }: {
  open: boolean; state: GameState; lawId: string | null; onLaw: (id: string | null) => void; onClose: () => void; onWrite: () => void;
  onChange: (next: GameState, what: 'softened' | 'enforced' | 'repealed') => void; onDistrict: (id: NonNullable<LawEvent['districtId']>) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const laws = [...(state.laws ?? [])].reverse();
  const law = laws.find((l) => l.id === lawId) ?? laws[0];
  useEffect(() => { page.current?.scrollTo(0, 0); }, [law?.id]);
  const standing = laws.filter((l) => l.status === 'standing').length;
  return (
    <dialog ref={ref} className="civic-dialog statute-book" aria-labelledby="statute-title" onClose={() => { if (open) onClose(); }}>
      {open && (
        <div className="book-spread" data-reading={lawId ? true : undefined}>
          <button type="button" className="law-close" aria-label="Close the statute book" onClick={onClose}>×</button>
          <section className="book-left">
            <h2 id="statute-title" className="font-atlas">The Statute Book</h2>
            <p className="book-count">{laws.length === 0 ? 'Every page is blank.' : standing === 0 ? 'No law of yours is in force.' : standing === 1 ? 'One law of yours is in force.' : `${standing} laws of yours are in force.`}</p>
            {laws.length > 0 && (
              <ol className="book-contents">
                {laws.map((l) => (
                  <li key={l.id}>
                    <button type="button" aria-current={l === law ? 'true' : undefined} data-status={l.status} onClick={() => onLaw(l.id)}>
                      <span className="tabular-nums">{l.year}</span>
                      <span><span className="book-line">{l.text}</span>{l.status !== 'standing' && <small>{STATUS_WORDS[l.status]}</small>}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {!state.eraComplete && !state.failure && <button type="button" className="law-go" onClick={onWrite}>{laws.length ? 'Write another law' : 'Write the first law'}</button>}
          </section>
          <div className="book-right" ref={page}>
            {law ? (
              <>
                <button type="button" className="law-link book-back" onClick={() => onLaw(null)}>← All laws</button>
                <Page key={law.id} law={law} state={state} onChange={onChange} onDistrict={onDistrict} />
              </>
            ) : <p className="book-blank font-atlas">Rents, rivers, schools, whistles.<br />Whatever you write here,<br />people will have to live with.</p>}
          </div>
        </div>
      )}
    </dialog>
  );
}
