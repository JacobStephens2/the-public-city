import { useEffect, useState } from 'react';
import { getEraDef } from '../../sim/eras';
import type { GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import { EXAMPLES } from './examples';
import type { News } from './words';

export const Pen = () => <svg viewBox="0 0 24 24" aria-hidden="true" className="strip-pen"><path d="M21 3C13 3 7 8 5.4 15.6L3.6 21l1.3.4 1.7-4.6c5.9.6 10.6-1.6 12.3-6.3l-3.2.3 4-2.4C20.500 6.700 21 5 21 3zM7 16c1.800-5 5-8.300 9.600-10" /></svg>;

/** One line under the masthead: an invitation until the first Law is signed, then what the city makes of them. */
export function CityStrip({ state, news, onWrite, onBook, onNews, onAdvance }: {
  state: GameState; news: News[]; onWrite: () => void; onBook: () => void; onNews: (n: News) => void; onAdvance: () => void;
}) {
  const laws = state.laws ?? [];
  const over = state.eraComplete || Boolean(state.failure);
  const examples = EXAMPLES[state.eraId];
  const [n, setN] = useState(0);
  const inviting = laws.length === 0 && !over;
  useEffect(() => setN(0), [state.year, state.eraId]);
  useEffect(() => {
    const many = inviting ? examples.length : news.length;
    if (many < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setN((i) => i + 1), inviting ? 5200 : 9000);
    return () => window.clearInterval(id);
  }, [inviting, examples, news.length]);
  const standing = laws.filter((l) => l.status === 'standing');
  const newest = standing.at(-1);
  // A family answering the Law you just signed outranks older news.
  const answer = news.find((x) => x.householdId && x.year === state.year);
  const isNew = newest?.year === state.year;
  const item = (isNew && answer) || (news.length ? news[n % news.length] : null);
  const fresh = !over && !state.pendingInflection && isNew;
  return (
    <section className="city-strip" aria-label="Your laws" data-inviting={inviting || undefined}>
      <div className="strip-inner">
        {inviting && !item ? (
          <p className="strip-invite">
            <b className="font-atlas">What should the law be?</b>
            <q key={n} className="font-atlas" aria-hidden="true">{examples[n % examples.length]}</q>
          </p>
        ) : fresh && !item?.householdId ? (
          <p className="strip-quiet">Nailed up this year: <q className="font-atlas">{newest!.text}</q></p>
        ) : item ? (
          <button type="button" key={item.id} className="strip-news" data-good={item.good} onClick={() => onNews(item)}>
            <b>{item.stamp}</b>
            <span className="font-atlas">{item.text}</span>
            {item.districtId && <small>{shortDistrictName(state.districts[item.districtId].name)}, {item.year}</small>}
          </button>
        ) : (
          <p className="strip-quiet">
            {newest ? <>In force since <span className="tabular-nums">{newest.year}</span>: <q className="font-atlas">{newest.text}</q></> : laws.length ? 'None of your laws is in force.' : 'You signed no laws.'}
          </p>
        )}
        <div className="strip-buttons">
          {laws.length > 0 && <button type="button" className="law-plain" onClick={onBook}>Statute book <span className="tabular-nums">({laws.length})</span></button>}
          {!over && <button type="button" className={fresh ? 'law-plain' : 'law-go'} onClick={onWrite}><Pen />{laws.length ? 'Write a law' : 'Write your first law'}</button>}
          {fresh && <button type="button" className="law-go" onClick={onAdvance}>See who keeps it, {state.year + getEraDef(state.eraId).yearsPerTurn} →</button>}
        </div>
      </div>
    </section>
  );
}
