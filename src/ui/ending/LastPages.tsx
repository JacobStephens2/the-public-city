import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { legacyOf, peopleLabel, residentsLabel } from '../../sim/campaign';
import { getEraDef } from '../../sim/eras';
import type { GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import { getEraPresentation } from '../eraPresentation';
import { CityPlate } from './CityPlate';
import { drawPostcard, savePicture } from './postcard';
import { familyLines, growth, lawLines, turningPoints } from './story';
import './ending.css';

function Folio({ open, kind, onLeave, children }: { open: boolean; kind: string; onLeave: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    ref.current?.scrollTo(0, 0);
    ref.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [open]);
  return (
    <dialog ref={ref} className="civic-dialog last-page" data-kind={kind} aria-labelledby="last-page-title" onClose={() => { if (open) onLeave(); }}>
      {open && children}
    </dialog>
  );
}

function Laws({ state, most, title, standing, onBook }: { state: GameState; most: number; title: string; standing?: boolean; onBook: () => void }) {
  const { lines, more } = lawLines(state, most, standing);
  if (!lines.length) return null;
  return (
    <section className="last-laws" aria-label={title}>
      <h3 className="law-kicker">{title}</h3>
      <ol>
        {lines.map((l) => (
          <li key={l.id} data-gone={l.stands ? undefined : true}>
            <span className="tabular-nums">{l.year}</span>
            <p><q className="font-atlas">{l.text}</q><small>{l.fate}.</small></p>
          </li>
        ))}
      </ol>
      {more > 0 && <button type="button" className="law-link" onClick={onBook}>And {more} more in the statute book</button>}
    </section>
  );
}

function Families({ state, most }: { state: GameState; most: number }) {
  const { lines, gone } = familyLines(state, most);
  if (!lines.length) return null;
  return (
    <section className="last-families" aria-label="The families that lasted">
      <h3 className="law-kicker">The families that lasted</h3>
      <ul>
        {lines.map((f) => (
          <li key={f.id}>
            <b className="font-atlas">The {f.name} family</b> <span>of {shortDistrictName(state.districts[f.place as keyof typeof state.districts].name)}, since <span className="tabular-nums">{f.since}</span>. {f.now}.</span>
            {f.memory && <q className="font-atlas">{f.memory.text}</q>}
          </li>
        ))}
      </ul>
      {gone > 0 && <p className="last-quiet">{gone === 1 ? 'One family you followed is gone.' : `${gone} families you followed are gone.`}</p>}
    </section>
  );
}

/** The city's size through the years, as a line anyone can read. */
function Growth({ state }: { state: GameState }) {
  const points = growth(state);
  if (points.length < 2) return null;
  const W = 900, H = 96, top = Math.max(...points.map((p) => p.size));
  const y0 = points[0].year, y1 = points[points.length - 1].year;
  const X = (y: number) => 50 + ((y - y0) / (y1 - y0)) * (W - 100);
  const Y = (n: number) => H - 6 - (n / top) * (H - 12);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.year).toFixed(1)} ${Y(p.size).toFixed(1)}`).join('');
  return (
    <section className="last-growth" aria-label="How the city grew">
      <h3 className="law-kicker">How the city grew</h3>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={`${line}L${X(y1)} ${H}L${X(y0)} ${H}Z`} fill="var(--philly-pine)" fillOpacity={0.14} />
        <path d={line} fill="none" stroke="var(--philly-pine)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <ol>{points.map((p) => <li key={p.year} style={{ left: `${(X(p.year) / W) * 100}%` }}><b className="tabular-nums">{p.people}</b><span className="tabular-nums">{p.year}</span></li>)}</ol>
    </section>
  );
}

function Verdict({ state, onAgain, onBook, onLook }: { state: GameState; onAgain: () => void; onBook: () => void; onLook: () => void }) {
  const legacy = useMemo(() => legacyOf(state), [state]);
  const page = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState('');
  const start = state.campaign?.startYear ?? 1682;
  const picture = async () => {
    const plate = page.current?.querySelector<HTMLElement>('.city-plate > div');
    const card = plate && (await drawPostcard(state, legacy, plate).catch(() => null));
    if (card) savePicture(card, `the-public-city-${legacy.id}-${state.year}.png`);
    setSaved(card ? 'Saved as a picture.' : 'The picture could not be made here. A screenshot works too.');
  };
  const best = legacy.paths.slice(0, legacy.win ? 1 : 2);
  return (
    <div ref={page} data-win={legacy.win || undefined}>
      <article className="verdict">
        <CityPlate state={state} caption={`Philadelphia in ${state.year}, as you left it`} />
        <div className="verdict-words">
          <p className="law-letterhead"><span>{legacy.win ? 'A city to be proud of' : 'The verdict'}</span><span className="tabular-nums">{start} to {state.year}</span></p>
          <h2 id="last-page-title" tabIndex={-1} className="font-atlas">{legacy.title}</h2>
          <p className="verdict-motto font-atlas">{legacy.motto}</p>
          <p className="verdict-story font-atlas">{legacy.sentences.join(' ')}</p>
          <div className="verdict-lists">
            <Laws state={state} most={state.households?.length ? 3 : 5} title="In your own words" onBook={onBook} />
            <Families state={state} most={3} />
          </div>
          <div className="last-buttons">
            <button type="button" className="law-go" onClick={onAgain}>Build another city</button>
            <button type="button" className="law-plain" onClick={picture}>Save as a picture</button>
            <button type="button" className="law-plain" onClick={onLook}>Walk the city</button>
          </div>
          <p role="status" className="last-quiet">{saved}</p>
        </div>
      </article>
      <div className="verdict-more">
        <Growth state={state} />
        <section aria-label="Turning points">
          <h3 className="law-kicker">Turning points</h3>
          <ol className="last-points">{turningPoints(state, 0, 8).map((m) => <li key={`${m.year}-${m.text}`}><b className="tabular-nums">{m.year}</b><p>{m.text}</p></li>)}</ol>
        </section>
        <section className="last-paths" aria-label="What a great city needed">
          <h3 className="law-kicker">{legacy.win ? 'Why it earned the name' : 'What it was close to'}</h3>
          {best.map((p) => (
            <div key={p.id}>
              <h4 className="font-atlas">{p.title}</h4>
              <ul>{p.tests.map((t) => (
                <li key={t.label} data-met={t.met}>
                  <span aria-hidden="true">{t.met ? '✓' : '·'}</span>
                  <p>{t.label}: {Math.floor(t.value)}{t.met ? '' : `, and it needed ${Math.ceil(t.needed)}`}<span className="sr-only">{t.met ? ', enough' : ', not enough'}</span></p>
                </li>
              ))}</ul>
            </div>
          ))}
          <p className="font-atlas last-lesson">{legacy.lesson}</p>
        </section>
      </div>
    </div>
  );
}

function EraPage({ state, onNext, onStory, onBook, onLook }: { state: GameState; onNext: () => void; onStory: () => void; onBook: () => void; onLook: () => void }) {
  const era = getEraDef(state.eraId);
  const now = getEraPresentation(state.eraId);
  const next = getEraPresentation(era.nextEraId!);
  const started = state.campaign?.chapters.at(-1);
  const legacy = useMemo(() => legacyOf(state), [state]);
  const points = turningPoints(state, now.startYear, 4);
  const from = started ? peopleLabel(started.residents) : now.id === 'era1' ? '2,500' : null;
  return (
    <article className="era-page" style={{ '--era-plate': `url(${next.backdropSrc})` } as CSSProperties}>
      <div className="era-words">
        <p className="law-letterhead"><span>The end of an Era</span><span className="tabular-nums">{now.startYear} to {state.year}</span></p>
        <h2 id="last-page-title" tabIndex={-1} className="font-atlas">{now.title}</h2>
        <p className="era-grew font-atlas">{from ? `${from} people lived here in ${now.startYear}. Now there are ${residentsLabel(state)}.` : `${residentsLabel(state)} people live here now.`}</p>
        {points.length > 0 && <ol className="last-points">{points.map((m) => <li key={`${m.year}-${m.text}`}><b className="tabular-nums">{m.year}</b><p>{m.text}</p></li>)}</ol>}
        <Laws state={state} most={3} standing title="Your laws cross with you" onBook={onBook} />
        <Families state={state} most={2} />
        <p className="last-quiet">If the story stopped today, they would call it <b>{legacy.title}</b>.</p>
      </div>
      <div className="era-next">
        <div>
          <p>Next</p>
          <h3 className="font-atlas">{next.title}</h3>
          <p className="tabular-nums">{next.startYear} to {next.endYear}</p>
          <p className="font-atlas era-tag">{next.subtitle}</p>
          <button type="button" className="law-go" data-testid="next-era" onClick={onNext}>Go on into {next.startYear} →</button>
          <div className="era-other">
            <button type="button" onClick={onStory}>Watch its story first</button>
            <button type="button" onClick={onLook}>Stay a while</button>
          </div>
        </div>
      </div>
    </article>
  );
}
function LossPage({ state, ways, onBack, onAgain, onBook, onLook }: {
  state: GameState; ways: GameState[]; onBack: (to: GameState) => void; onAgain: () => void; onBook: () => void; onLook: () => void;
}) {
  const legacy = useMemo(() => legacyOf(state), [state]);
  const [led, why, ...rest] = legacy.sentences;
  const opening = getEraDef(state.eraId).startYear;
  return (
    <article className="loss-page">
      <p className="law-letterhead"><span>{legacy.title}</span><span className="tabular-nums">{state.year}</span></p>
      <h2 id="last-page-title" tabIndex={-1} className="font-atlas">{legacy.motto}</h2>
      <p className="loss-why font-atlas">{led} {why}</p>
      <div className="loss-lesson">
        <p className="font-atlas">{legacy.lesson}</p>
      </div>
      <div className="last-buttons">
        {ways.map((way, i) => (
          <button key={way.year} type="button" className={i ? 'law-plain' : 'law-go'} onClick={() => onBack(way)}>
            {way.year === opening ? `Begin again in ${way.year}` : i ? `Or to ${way.year}` : `Go back to ${way.year} and try again`}
          </button>
        ))}
        <button type="button" className={ways.length ? 'law-plain' : 'law-go'} onClick={onAgain}>Build another city</button>
      </div>
      <details className="loss-more">
        <summary className="law-link">What the city will remember</summary>
        <p className="font-atlas">{rest.join(' ')}</p>
        <Laws state={state} most={3} title="In your own words" onBook={onBook} />
        <button type="button" className="law-link" onClick={onLook}>Look around the city</button>
      </details>
    </article>
  );
}

export interface LastPagesProps {
  state: GameState;
  open: boolean;
  /** Years a fallen Steward may go back to, latest first. */
  ways: GameState[];
  onLook: () => void;
  onNextEra: (withStory: boolean) => void;
  onBack: (to: GameState) => void;
  onAgain: () => void;
  onBook: () => void;
}

/** Whether the city has come to a page that must be turned. */
export const atAnEnd = (state: GameState): boolean => Boolean(state.failure || state.eraComplete);

/** The page the city has come to: a loss, the end of an Era, or the verdict of 2050. */
export function LastPages({ state, open, ways, onLook, onNextEra, onBack, onAgain, onBook }: LastPagesProps) {
  const kind = state.failure ? 'loss' : getEraDef(state.eraId).nextEraId ? 'era' : 'verdict';
  return (
    <Folio open={open && atAnEnd(state)} kind={kind} onLeave={onLook}>
      {kind === 'loss' ? <LossPage state={state} ways={ways} onBack={onBack} onAgain={onAgain} onBook={onBook} onLook={onLook} />
        : kind === 'era' ? <EraPage state={state} onNext={() => onNextEra(false)} onStory={() => onNextEra(true)} onBook={onBook} onLook={onLook} />
          : <Verdict state={state} onAgain={onAgain} onBook={onBook} onLook={onLook} />}
    </Folio>
  );
}
