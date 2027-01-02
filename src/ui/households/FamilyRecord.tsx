import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Household, Memory, Person } from '../../sim/households/types';
import type { GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import { ageWords, fullName, isAlive, type News } from '../laws/words';

const FEELINGS: Record<Memory['feeling'], string> = {
  proud: 'proud', glad: 'glad', worn: 'worn out', angry: 'angry', grieving: 'grieving', hopeful: 'hopeful',
};

export const householdIn = (state: GameState, districtId: string): Household | undefined =>
  state.households?.find((h) => h.districtId === districtId && !h.left) ?? state.households?.find((h) => h.districtId === districtId);

const headOf = (h: Household, year: number): Person | undefined => {
  const living = h.people.filter((p) => isAlive(p, year));
  return living.find((p) => p.head) ?? living[0];
};

const memoriesOf = (h: Household) =>
  h.people.flatMap((p) => p.memories.map((m, i) => ({ ...m, person: p, key: `${p.id}-${i}` }))).sort((a, b) => b.year - a.year);

/** A line to stumble on: who lives here, and the last thing they remember. */
export function FamilyCard({ state, household, onOpen }: { state: GameState; household: Household | undefined; onOpen: (id: string) => void }) {
  if (!household) return null;
  const memory = memoriesOf(household)[0];
  const living = household.people.filter((p) => isAlive(p, state.year)).length;
  return (
    <button type="button" className="family-card" onClick={() => onOpen(household.id)}>
      <span className="family-initial font-atlas" aria-hidden="true">{household.surname.charAt(0)}</span>
      <span className="family-line">
        <b className="font-atlas">The {household.surname} family</b>
        <span>{household.left ? `Left the city in ${household.left.year}` : memory ? <q className="font-atlas">{memory.text}</q> : `${living} live here, since ${household.arrived}`}</span>
      </span>
      <span aria-hidden="true">→</span>
    </button>
  );
}

/** One family a year in the city paper: whoever spoke up, or else each in turn. */
export function FamilyNote({ state, news, onOpen }: { state: GameState; news: News | undefined; onOpen: (id: string) => void }) {
  const here = (state.households ?? []).filter((h) => !h.left);
  const family = here.find((h) => h.id === news?.householdId) ?? here[state.turn % Math.max(1, here.length)];
  if (!family) return null;
  return (
    <section className="paper-family" aria-label="A family">
      <h3 className="law-kicker">{shortDistrictName(state.districts[family.districtId].name)}</h3>
      <FamilyCard state={state} household={family} onOpen={onOpen} />
    </section>
  );
}

function Register({ h, state }: { h: Household; state: GameState }) {
  const living = h.people.filter((p) => isAlive(p, state.year)).sort((a, b) => a.born - b.born);
  const gone = h.people.filter((p) => p.died !== undefined && p.died <= state.year).sort((a, b) => b.died! - a.died!);
  return (
    <>
      <h3 className="law-kicker">{living.length ? 'At the table now' : 'No one is left at the table'}</h3>
      <ul className="family-register">
        {living.map((p) => (
          <li key={p.id}>
            <b className="font-atlas">{fullName(p, h)}</b>
            <span>{p.work}{p.head ? ', head of the family' : ''}</span>
            <span className="tabular-nums">{ageWords(p, state.year)}</span>
          </li>
        ))}
      </ul>
      {gone.length > 0 && (
        <details className="family-gone">
          <summary className="law-link">{gone.length === 1 ? 'One who came before' : `${gone.length} who came before`}</summary>
          <ul className="family-register">
            {gone.map((p) => (
              <li key={p.id}><b className="font-atlas">{fullName(p, h)}</b><span>{p.work}</span><span className="tabular-nums">{p.born} to {p.died}</span></li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/** A family's own record of the city: a Bible page for the births and deaths, and what each of them remembers. */
export function FamilyRecord({ state, householdId, onHousehold, onClose, onLaw }: {
  state: GameState; householdId: string | null; onHousehold: (id: string) => void; onClose: () => void; onLaw: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const all = state.households ?? [];
  const at = all.findIndex((h) => h.id === householdId);
  const h = all[at];
  const open = Boolean(h);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => { page.current?.scrollTo(0, 0); }, [householdId]);
  const place = h && shortDistrictName(state.districts[h.districtId].name);
  const step = (by: number) => onHousehold(all[(at + by + all.length) % all.length].id);
  const memories = h ? memoriesOf(h) : [];
  const head = h && headOf(h, state.year);
  return (
    <dialog ref={ref} className="civic-dialog family-record" aria-labelledby="family-title" onClose={() => { if (open) onClose(); }}>
      {h && (
        <div className="book-spread" data-reading>
          <button type="button" className="law-close" aria-label="Close the family record" onClick={onClose}>×</button>
          <section className="book-left family-page">
            <p className="law-letterhead"><span>{place}</span><span className="tabular-nums">Since {h.arrived}</span></p>
            <p className="family-monogram font-atlas" aria-hidden="true">{h.surname.charAt(0)}</p>
            <h2 id="family-title" className="font-atlas">The {h.surname} family</h2>
            <p className="family-origin">{h.origin}{/[.!?]$/.test(h.origin) ? '' : '.'} {h.left ? '' : h.ownsHome ? 'They own the house they live in.' : 'They rent the house they live in.'}</p>
            {h.left && <p className="book-stamp">Gone, {h.left.year}</p>}
            {h.left && <p className="family-origin">{h.left.reason}</p>}
            <Register h={h} state={state} />
            {all.length > 1 && (
              <nav className="family-turn" aria-label="Other families">
                <button type="button" className="law-plain" onClick={() => step(-1)}>← Last family</button>
                <button type="button" className="law-plain" onClick={() => step(1)}>Next family →</button>
              </nav>
            )}
          </section>
          <section className="book-right" ref={page} aria-label="What they remember">
            <h3 className="law-kicker">What they remember</h3>
            {memories.length === 0 && <p className="book-quiet">{head ? `${fullName(head, h)} has nothing to say about you yet.` : 'Nothing was written down.'}</p>}
            <ol className="family-memories">
              {memories.map((m) => {
                const law = m.lawId ? state.laws?.find((l) => l.id === m.lawId) : undefined;
                return (
                  <li key={m.key} data-feeling={m.feeling}>
                    <blockquote className="font-atlas">{m.text}</blockquote>
                    <p>{fullName(m.person, h)}, {FEELINGS[m.feeling]}, <span className="tabular-nums">{m.year}</span></p>
                    {law && <button type="button" className="family-law" onClick={() => onLaw(law.id)}><span>Because of your law of {law.year}</span><q className="font-atlas">{law.text}</q></button>}
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      )}
    </dialog>
  );
}
