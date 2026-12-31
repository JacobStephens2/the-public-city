import { useEffect, useRef } from 'react';
import type { GameState } from '../../sim/types';

const LETTERHEAD: Record<GameState['eraId'], { kicker: string; close: string }> = {
  era1: { kicker: 'By Authority', close: 'To be read aloud on market day' },
  era2: { kicker: 'Public Notice', close: 'Post no bills over this one' },
  era3: { kicker: 'City of Philadelphia', close: 'Keep this notice where it can be read' },
  era4: { kicker: 'Philadelphia', close: 'Please leave this up' },
};

/** The signed Law, printed and nailed up. The poster's type follows the Era. */
export function Broadside({ state, law, onDone, onOpenBook, onHistory }: {
  state: GameState; law: { text: string; title: string; year: number; paid: string }; onDone: () => void; onOpenBook: () => void; onHistory?: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const head = LETTERHEAD[state.eraId];
  return (
    <section className="broadside-wall">
      <article className="broadside" data-era={state.eraId} data-size={law.text.length > 260 ? 'small' : law.text.length > 110 ? 'middle' : 'large'}>
        {['tl', 'tr', 'bl', 'br'].map((c) => <i key={c} className="broadside-nail" data-at={c} aria-hidden="true" />)}
        <p className="broadside-kicker">{head.kicker}</p>
        <p className="broadside-title">{law.title}</p>
        <h2 id="law-desk-title" ref={heading} tabIndex={-1} className="broadside-text">{law.text}</h2>
        <footer>
          <p>Signed by the Steward<br />in the year <b className="tabular-nums">{law.year}</b></p>
          <span className="broadside-seal" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="21" /><circle cx="25" cy="25" r="8" /><circle cx="35" cy="25" r="8" /><circle cx="25" cy="35" r="8" /><circle cx="35" cy="35" r="8" /></svg></span>
        </footer>
        <p className="broadside-close">{head.close}</p>
      </article>
      <div className="broadside-next">
        <p role="status">It is law. {law.paid} Now see who keeps it.</p>
        <div>
          <button type="button" className="law-go" onClick={onDone}>Back to the city</button>
          {onHistory
            ? <button type="button" className="law-plain" onClick={onHistory}>How did this city begin?</button>
            : <button type="button" className="law-plain" onClick={onOpenBook}>Open the statute book</button>}
        </div>
      </div>
    </section>
  );
}
