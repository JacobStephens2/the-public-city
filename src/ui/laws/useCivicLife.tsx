import { type ReactNode, useMemo, useState } from 'react';
import { getEraDef } from '../../sim/eras';
import type { Incident } from '../../sim/incidents/types';
import type { LawReading } from '../../sim/laws/types';
import type { AutonomousCivicEvent, DistrictId, EraId, GameState } from '../../sim/types';
import { logGameEvent } from '../../telemetry/client';
import { shortDistrictName } from '../actionFeedback';
import { FamilyCard, FamilyNote, FamilyRecord, householdIn } from '../households/FamilyRecord';
import { IncidentModal } from '../IncidentModal';
import type { SfxId } from '../useSfx';
import { CityStrip } from './CityStrip';
import { enactLaw, pendingIncident, resolveIncident } from './engine';
import { LawColumn } from './LawColumn';
import { LawDesk } from './LawDesk';
import { StatuteBook } from './StatuteBook';
import { familyNews, lawNews, mapPins, type News } from './words';
import './laws.css';

interface CivicLifeOptions {
  state: GameState;
  /** Years that passed in the last advance. News is what happened within them. */
  yearsElapsed?: number;
  /** Something else has the screen, so an Incident waits its turn. */
  paused: boolean;
  play: (id: SfxId) => void;
  plate: (era: EraId, district: DistrictId) => ReactNode;
  onCommit: (next: GameState, undoable: boolean) => void;
  onAdvance: () => void;
  onDistrict: (id: DistrictId) => void;
  onOpenSource: (id: string) => void;
  onLeaveBriefing: () => void;
  /** The story of the Era, offered once a first Law is signed. */
  onHistory: () => void;
}

export interface CivicLife {
  /** One of the law, family or Incident screens is open. */
  busy: boolean;
  strip: ReactNode;
  dialogs: ReactNode;
  briefing: ReactNode;
  /** The front of the city paper in the Simple view. */
  laws: ReactNode;
  families: ReactNode;
  openBook: () => void;
  pins: AutonomousCivicEvent[];
  family: (id: DistrictId) => ReactNode;
  /** Puts a clean sheet in front of the player, or puts everything away. */
  startNewCity: (writeFirst: boolean) => void;
}

type Screen = { at: 'desk' } | { at: 'book'; lawId: string | null } | { at: 'family'; id: string } | null;

/** Laws, Households and Incidents as one thing App can place: a strip, some dialogs and the news. */
export function useCivicLife({ state, yearsElapsed, paused, play, plate, onCommit, onAdvance, onDistrict, onOpenSource, onLeaveBriefing, onHistory }: CivicLifeOptions): CivicLife {
  const [draft, setDraft] = useState('');
  const [screen, setScreen] = useState<Screen>(null);
  const [told, setTold] = useState<{ incident: Incident; districtId: DistrictId; year: number } | null>(null);

  const waiting = useMemo(() => pendingIncident(state), [state]);
  const where = state.incidents?.pending;
  const incident = told ?? (waiting && where && !paused && !screen ? { incident: waiting, districtId: where.districtId, year: where.year } : null);

  const since = state.year - (yearsElapsed ?? getEraDef(state.eraId).yearsPerTurn);
  const { laws, families } = useMemo(() => ({ laws: lawNews(state.laws, since), families: familyNews(state.households, since) }), [state.laws, state.households, since]);
  const pins = useMemo(() => mapPins(laws), [laws]);
  const news = [...laws.slice(0, 3), ...families.slice(0, 2)];

  const go = (next: Screen) => { play('ui-open'); setScreen(next); };
  const write = (text?: string) => { if (text) setDraft(text); go({ at: 'desk' }); };
  const follow = (n: News) => { onLeaveBriefing(); go(n.householdId ? { at: 'family', id: n.householdId } : { at: 'book', lawId: n.lawId ?? null }); };
  const log = (actionSummary: string, next: GameState) => logGameEvent({ type: 'steward_action', year: next.year, turn: next.turn, politicalCapital: next.politicalCapital, treasury: next.treasury, actionSummary });

  const sign = (text: string, reading: LawReading): boolean => {
    const next = enactLaw(state, text, reading);
    if (next === state) return false;
    onCommit(next, true);
    log(`law:${reading.clauses.map((c) => c.instrument).join('+')}`, next);
    return true;
  };
  const toDistrict = (id: DistrictId) => { setScreen(null); onDistrict(id); };

  return {
    busy: Boolean(screen || incident),
    pins,
    startNewCity: (writeFirst) => { setDraft(''); setTold(null); setScreen(writeFirst ? { at: 'desk' } : null); },
    strip: <CityStrip state={state} news={news} onWrite={() => write()} onBook={() => go({ at: 'book', lawId: null })} onNews={follow} onAdvance={onAdvance} />,
    openBook: () => go({ at: 'book', lawId: null }),
    laws: <LawColumn state={state} news={laws.slice(0, 3)} onWrite={() => write()} onBook={(lawId) => go({ at: 'book', lawId })} onNews={follow} />,
    families: <FamilyNote state={state} news={families[0]} onOpen={(id) => go({ at: 'family', id })} />,
    briefing: news.length > 0 && (
      <section className="briefing-news" aria-label="News of your laws">
        {news.map((n) => (
          <button key={n.id} type="button" data-good={n.good} onClick={() => follow(n)}><b>{n.stamp}</b><span className="font-atlas">{n.text}</span></button>
        ))}
      </section>
    ),
    family: (id) => <FamilyCard state={state} household={householdIn(state, id)} onOpen={(h) => go({ at: 'family', id: h })} />,
    dialogs: (
      <>
        <LawDesk open={screen?.at === 'desk'} state={state} text={draft} onText={setDraft} play={play} onSign={sign}
          onClose={() => setScreen(null)} onOpenBook={() => setScreen({ at: 'book', lawId: state.laws?.at(-1)?.id ?? null })}
          onHistory={state.turn === 0 && state.laws?.length === 1 ? () => { setScreen(null); onHistory(); } : undefined} />
        <StatuteBook open={screen?.at === 'book'} state={state} lawId={screen?.at === 'book' ? screen.lawId : null}
          onLaw={(lawId) => setScreen({ at: 'book', lawId })} onClose={() => setScreen(null)} onWrite={() => setScreen({ at: 'desk' })} onDistrict={toDistrict}
          onChange={(next, what) => { onCommit(next, true); play('policy-decree'); log(`law-${what}`, next); }} />
        <FamilyRecord state={state} householdId={screen?.at === 'family' ? screen.id : null} onHousehold={(id) => setScreen({ at: 'family', id })}
          onClose={() => setScreen(null)} onLaw={(lawId) => setScreen({ at: 'book', lawId })} />
        <IncidentModal incident={incident?.incident ?? null} year={incident?.year ?? state.year}
          place={incident ? shortDistrictName(state.districts[incident.districtId].name) : ''}
          plate={incident && plate(state.eraId, incident.districtId)} onOpenSource={onOpenSource}
          onChoose={(i) => { setTold(incident); onCommit(resolveIncident(state, i), false); play('policy-decree'); }}
          onWriteLaw={(text) => { setTold(null); write(text); }}
          onDone={() => {
            if (incident && incident.incident.choices.length === 0) onCommit(resolveIncident(state, 0), false);
            setTold(null);
          }} />
      </>
    ),
  };
}
