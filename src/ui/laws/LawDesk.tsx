import { type CSSProperties, useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from 'react';
import type { LawProposal, LawReading, LawStake } from '../../sim/laws/types';
import type { GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import type { SfxId } from '../useSfx';
import { Broadside } from './Broadside';
import { CityFutures } from './CityFutures';
import { proposeLaw, readLawLive, wakeReader } from './engine';
import { DESK_PLATE, EXAMPLES } from './examples';
import { useLawFutures } from './useLawWork';
import { clauseWords, costWords, curly, emptyChestYear, markWords, supportWords } from './words';

const LONGEST = 600;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Writes the examples out one after another, as if someone were at the desk. */
function useGhostExample(state: GameState, running: boolean) {
  const examples = EXAMPLES[state.eraId];
  const [which, setWhich] = useState(0);
  const [shown, setShown] = useState(0);
  const text = examples[which % examples.length];
  useEffect(() => {
    if (!running) return;
    if (calm()) { setShown(text.length); return; }
    const id = shown < text.length
      ? window.setTimeout(() => setShown(shown + 1), shown === 0 ? 500 : 38)
      : window.setTimeout(() => { setShown(0); setWhich(which + 1); }, 4200);
    return () => window.clearTimeout(id);
  }, [running, shown, text, which]);
  return { text, written: text.slice(0, shown), next: () => { setShown(0); setWhich(which + 1); } };
}

function Paper({ state, text, reply, waiting, onText, onRead }: {
  state: GameState; text: string; reply: string; waiting: boolean; onText: (t: string) => void; onRead: (t: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const empty = text.length === 0;
  const first = !state.laws?.length;
  const ghost = useGhostExample(state, empty && !waiting);
  const hintId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el || waiting) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, [waiting]);
  // Browsers without field-sizing still get a sheet that grows with the words.
  useEffect(() => {
    const el = ref.current;
    if (!el || CSS.supports('field-sizing', 'content')) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);
  return (
    <form className="law-sheet law-paper" onSubmit={(e) => { e.preventDefault(); onRead(text); }}>
      <p className="law-letterhead"><span>From the Steward’s desk</span><span className="tabular-nums">{state.year}</span></p>
      <h2 id="law-desk-title" className="law-paper-title" data-first={first || undefined}>{first ? <>This city must live by what you write.<br />What is your first law?</> : 'Write a law'}</h2>
      <div className="law-write" data-size={text.length > 260 ? 'small' : text.length > 110 ? 'middle' : 'large'}>
        {empty && <p aria-hidden="true" className="law-ghost">{ghost.written}<i /></p>}
        <textarea ref={ref} value={text} maxLength={LONGEST} rows={3} readOnly={waiting} spellCheck enterKeyHint="go"
          aria-label="Your law, in your own words" aria-describedby={hintId}
          onChange={(e) => onText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (text.trim()) onRead(text); }
          }} />
      </div>
      {reply && <p role="status" className="law-reply"><b>The clerk:</b> {reply}</p>}
      <div className="law-paper-foot">
        {empty ? (
          <span className="law-borrow">
            <button type="button" className="law-plain" onClick={() => { onText(ghost.text); ref.current?.focus(); }}>Use these words</button>
            <button type="button" className="law-link" onClick={ghost.next}>Show another</button>
          </span>
        ) : <span className="law-borrow">{text.length > LONGEST - 100 && <span className="law-left">{LONGEST - text.length} letters left on this sheet</span>}</span>}
        <button type="submit" className="law-go" disabled={!text.trim() || waiting}>{waiting ? 'The clerk is reading…' : 'Read it to the council'}</button>
      </div>
      <p id={hintId} className="law-hint">Any rule, in plain words. The city will do what it can, argue about it, and live with it.</p>
    </form>
  );
}

function Side({ title, people, state, tone }: { title: string; people: LawStake[]; state: GameState; tone: 'for' | 'against' }) {
  const [all, setAll] = useState(false);
  // A short screen gives its room to the maps.
  const [few] = useState(() => (window.matchMedia('(min-width: 1000px) and (max-height: 820px)').matches ? 2 : 3));
  // Neighbors with an address come before the parties that speak for everyone.
  const order = [...people].sort((a, b) => Number(Boolean(b.districtId)) - Number(Boolean(a.districtId)));
  const shown = all ? order : order.slice(0, few);
  return (
    <div className="law-side" data-tone={tone}>
      <h4 className="font-atlas">{title}</h4>
      {people.length === 0 ? <p className="law-side-none">No one speaks up.</p> : (
        <ul>
          {shown.map((s) => (
            <li key={s.id}>
              <b>{s.label}</b>{s.districtId && <span> of {shortDistrictName(state.districts[s.districtId].name)}</span>}
              <p>{curly(s.reason).replace(/([^.!?”])$/, '$1.')}</p>
            </li>
          ))}
        </ul>
      )}
      {people.length > few && <button type="button" className="law-link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `And ${people.length - few} more`}</button>}
    </div>
  );
}

function Council({ state, text, reading, proposal, onSign, onReword, onTear }: {
  state: GameState; text: string; reading: LawReading; proposal: LawProposal; onSign: () => void; onReword: () => void; onTear: () => void;
}) {
  const { futures, failed } = useLawFutures(state, text, reading);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const costs = costWords(proposal, state);
  const dry = proposal.treasuryPerTurn < 0 ? emptyChestYear(state, proposal.treasuryPerTurn) : null;
  // Number the clauses in the order the player wrote them.
  const place = (words: string) => { const at = text.toLowerCase().indexOf(words.trim().toLowerCase()); return at < 0 ? text.length : at; };
  const clauses = [...reading.clauses].sort((a, b) => place(a.words) - place(b.words));
  return (
    <div className="law-sheet law-council">
      <section className="law-reading" aria-label="The clerk’s reading">
        <div className="law-reading-scroll">
          <p className="law-letterhead"><span>Before the council</span><span className="tabular-nums">{state.year}</span></p>
          <h2 id="law-desk-title" ref={heading} tabIndex={-1} className="law-text" data-size={text.length > 220 ? 'small' : text.length > 60 ? 'middle' : 'large'}>
            {markWords(text, clauses).map((p, i) => p.clause === undefined ? p.text : <mark key={i}>{p.text}<sup aria-hidden="true">{p.clause + 1}</sup></mark>)}
          </h2>
          <h3 className="law-kicker">What the clerk understands</h3>
          <ol className="law-clauses">
            {clauses.map((c, i) => {
              const w = clauseWords(c, state);
              return (
                <li key={i} style={{ '--i': i } as CSSProperties}>
                  <p className="law-own">“{c.words}”</p>
                  <p><b>{w.name}.</b> {w.does}.</p>
                  <p className="law-reach">{w.reach}.</p>
                </li>
              );
            })}
          </ol>
          {proposal.effects.length > 0 && (
            <div className="law-later" style={{ '--i': reading.clauses.length } as CSSProperties}>
              <h3 className="law-kicker">What the city will do</h3>
              <ul className="law-does">{proposal.effects.map((e) => <li key={e}>{curly(e)}</li>)}</ul>
            </div>
          )}
          {reading.cannot.length > 0 && (
            <div className="law-later" style={{ '--i': reading.clauses.length + 1 } as CSSProperties}>
              <h3 className="law-kicker">What it cannot do</h3>
              <ul className="law-cannot">{reading.cannot.map((c) => <li key={c}>{curly(c)}</li>)}</ul>
            </div>
          )}
        </div>
        <div className="law-sign">
          <p className="law-cost"><b>It costs</b> {costs.map((c, i) => <span key={c}>{i > 0 && (i === costs.length - 1 ? ' and ' : ', ')}{c}</span>)}.</p>
          {dry !== null && <p className="law-dry">With this law the city spends more than it earns. The chest would be empty by about {dry}.</p>}
          {proposal.blocked && <p role="status" className="law-blocked">{proposal.blocked}</p>}
          <button type="button" className="law-go" disabled={Boolean(proposal.blocked)} onClick={onSign}>Sign it into law</button>
          <div className="law-sign-other">
            <button type="button" className="law-plain" onClick={onReword}>Reword it</button>
            <button type="button" className="law-plain" onClick={onTear}>Tear it up</button>
          </div>
        </div>
      </section>
      <div className="law-chamber">
        <CityFutures state={state} futures={futures} failed={failed} />
        <section className="law-sides" aria-label="Who is for it and who is against it">
          <div className="law-scale">
            <h3 className="font-atlas">{supportWords(proposal.support)}</h3>
            <div aria-hidden="true"><i style={{ width: `${proposal.support}%` }} /></div>
          </div>
          <Side title="For it" people={proposal.gains} state={state} tone="for" />
          <Side title="Against it" people={proposal.loses} state={state} tone="against" />
        </section>
      </div>
    </div>
  );
}

/** The sheet, the council and the signing, in one dialog. The words stay on the desk until they are signed or torn up. */
export function LawDesk({ open, state, text, onText, onClose, onSign, onOpenBook, onHistory, play }: {
  open: boolean; state: GameState; text: string; onText: (t: string) => void; onClose: () => void;
  onSign: (text: string, reading: LawReading) => boolean; onOpenBook: () => void; onHistory?: () => void; play: (id: SfxId) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const asked = useRef(0);
  const [waiting, setWaiting] = useState(false);
  const [reply, setReply] = useState('');
  const [reading, setReading] = useState<LawReading | null>(null);
  const [signed, setSigned] = useState<{ text: string; title: string; year: number; paid: string } | null>(null);
  const [skip, setSkip] = useState(false);
  const [torn, setTorn] = useState('');
  const proposal = useMemo(() => (reading && !signed ? proposeLaw(state, reading) : null), [state, reading, signed]);

  // Before the paper's own effect, so the pen lands on the sheet and not on the close button.
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open) wakeReader();
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) {
      asked.current++;
      setWaiting(false); setReading(null); setSigned(null); setReply(''); setTorn(''); setSkip(false);
    }
  }, [open]);

  async function read(words: string) {
    const mine = ++asked.current;
    const clean = words.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    onText(clean); setReply(''); setWaiting(true);
    let answer: LawReading | null = null;
    try { answer = await readLawLive(clean, state); } catch { /* handled below */ }
    if (mine !== asked.current) return;
    setWaiting(false);
    if (!answer) setReply('My candle went out. Read it to me once more.');
    else if (answer.kind === 'not-a-law' || !answer.clauses.length) setReply(answer.reply || 'I cannot find a rule in that, Steward. Tell me who must do what.');
    else { play('ui-open'); setSkip(false); setReading(answer); }
  }

  function sign() {
    if (!reading || !proposal) return;
    const { year, politicalCapital } = state;
    if (!onSign(text, reading)) return;
    setSkip(false);
    setSigned({ text, title: reading.title, year, paid: `Signing took ${proposal.politicalCost} of your ${politicalCapital} Political Capital${proposal.legitimacyCost > 0 ? ` and ${Math.round(proposal.legitimacyCost)} Legitimacy, because most people were against it` : ''}.` });
    play('policy-decree');
    window.setTimeout(() => play('build-corridor'), calm() ? 0 : 620);
    onText('');
  }

  function tear() {
    play('switch-lens');
    if (!calm()) { setTorn(text); window.setTimeout(() => setTorn(''), 900); }
    onText(''); setReading(null);
  }

  return (
    <dialog ref={ref} className="law-desk" aria-labelledby="law-desk-title" onClose={() => { if (open) onClose(); }}
      style={{ '--law-plate': `url(${DESK_PLATE[state.eraId]})` } as CSSProperties}>
      {open && (
        <div className="law-room" data-stage={signed ? 'signed' : reading ? 'council' : 'paper'} data-skip={skip || undefined}
          onPointerDownCapture={() => setSkip(true)} onKeyDownCapture={() => setSkip(true)}>
          <button type="button" className="law-close" aria-label="Leave the desk" onClick={onClose}>×</button>
          {signed ? (
            <Broadside state={state} law={signed} onDone={onClose} onOpenBook={onOpenBook} onHistory={onHistory} />
          ) : reading && proposal ? (
            <Council state={state} text={text} reading={reading} proposal={proposal} onSign={sign} onReword={() => setReading(null)} onTear={tear} />
          ) : (
            <Paper state={state} text={text} reply={reply} waiting={waiting} onText={(t) => { onText(t); if (reply) setReply(''); }} onRead={read} />
          )}
          {torn && <div className="law-torn" aria-hidden="true"><p>{torn}</p><p>{torn}</p></div>}
        </div>
      )}
    </dialog>
  );
}
