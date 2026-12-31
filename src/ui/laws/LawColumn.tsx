import { useEffect, useState } from 'react';
import type { GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import { Pen } from './CityStrip';
import { EXAMPLES } from './examples';
import { obedienceWords, purseWords, type News } from './words';

/** The Steward's Laws as the city paper leads with them: the news first, then every rule in force, in its own words. */
export function LawColumn({ state, news, onWrite, onBook, onNews }: {
  state: GameState; news: News[]; onWrite: () => void; onBook: (lawId: string | null) => void; onNews: (n: News) => void;
}) {
  const laws = state.laws ?? [];
  const standing = laws.filter((l) => l.status === 'standing').reverse();
  const examples = EXAMPLES[state.eraId];
  const [n, setN] = useState(0);
  const inviting = laws.length === 0;
  useEffect(() => {
    if (!inviting || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setN((i) => i + 1), 5200);
    return () => window.clearInterval(id);
  }, [inviting]);
  const [lead, ...rest] = news;
  const told = new Set(news.map((x) => x.lawId));
  const quiet = standing.filter((l) => !told.has(l.id));
  const purse = purseWords(state);
  return (
    <section className="paper-laws" aria-label="Your laws">
      {inviting && (
        <div className="paper-invite">
          <h3 className="font-atlas">What should the law be?</h3>
          <p key={n} className="font-atlas" aria-hidden="true">“{examples[n % examples.length]}”</p>
        </div>
      )}
      {lead && (
        <button type="button" className="paper-lead" data-good={lead.good} onClick={() => onNews(lead)}>
          <b>{lead.stamp}</b>
          <span className="font-atlas">{lead.text}</span>
          {lead.detail && <small>{lead.detail}</small>}
        </button>
      )}
      {rest.length > 0 && (
        <ul className="paper-more">
          {rest.map((x) => <li key={x.id}><button type="button" data-good={x.good} onClick={() => onNews(x)}><b>{x.stamp}</b><span className="font-atlas">{x.text}</span></button></li>)}
        </ul>
      )}
      {quiet.length > 0 && (
        <ul className="paper-standing" aria-label="In force">
          {quiet.slice(0, lead ? 2 : 3).map((l) => (
            <li key={l.id}>
              <button type="button" onClick={() => onBook(l.id)}>
                <q className="font-atlas">{l.text}</q>
                <small>{l.year === state.year ? 'Signed this year. Move the years on to see who keeps it.' : `Your law since ${l.year}. ${obedienceWords(l.compliance)}.`}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {purse && <p className="paper-purse" data-bad={purse.bad || undefined}>{purse.text}</p>}
      <div className="paper-buttons">
        <button type="button" className={inviting ? 'law-go' : 'law-plain'} onClick={onWrite}><Pen />{inviting ? 'Write your first law' : 'Write a law'}</button>
        {laws.length > 0 && <button type="button" className="law-plain" onClick={() => onBook(null)}>Statute book <span className="tabular-nums">({laws.length})</span></button>}
      </div>
    </section>
  );
}

/** What else the city did by itself since the last turn. */
export function Elsewhere({ state, onDistrict }: { state: GameState; onDistrict: (id: keyof GameState['districts']) => void }) {
  const events = state.lastTurnEvents.filter((e) => !e.id.startsWith('law-news-')).slice(0, 2);
  if (!events.length) return null;
  return (
    <section className="paper-else" aria-label="Elsewhere in the city">
      <h3 className="law-kicker">Elsewhere in the city</h3>
      <ul>
        {events.map((e) => (
          <li key={e.id}><button type="button" onClick={() => onDistrict(e.districtId)}><span className="font-atlas">{e.headline.replace(/ & /g, ' and ')}</span>{!e.headline.includes(shortDistrictName(state.districts[e.districtId].name)) && <small> {shortDistrictName(state.districts[e.districtId].name)}</small>}</button></li>
        ))}
      </ul>
    </section>
  );
}
