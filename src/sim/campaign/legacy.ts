import type { FailureState, GameState } from '../types';
import { decisionSentence, harmful } from './decisions';
import { residents } from './population';
import { averageLife, measureLife, recordOf } from './record';
import type { LifeSums, TrustCause } from './types';

export type EndingId =
  // Commonwealths: the endings that count as a win
  | 'commonwealth' | 'city-of-homes' | 'open-city' | 'caring-city'
  // The city reached 2050 as something less
  | 'two-cities' | 'machine-city' | 'watched-city' | 'emptied-city' | 'quiet-ledger' | 'carried-on'
  // The Steward fell before 2050
  | 'lost-trust' | 'bankrupt' | 'came-apart';

export interface Test {
  label: string;
  value: number;
  needed: number;
  met: boolean;
}

export interface Legacy {
  id: EndingId;
  title: string;
  /** One line under the title. */
  motto: string;
  win: boolean;
  /** False if the Steward fell first, or the campaign is still going. */
  reached2050: boolean;
  /** Four to six plain sentences, each from something that happened or was counted. */
  sentences: string[];
  /** What to try next time. */
  lesson: string;
  /** How close the city came to each commonwealth, best first. `met` is 0..1. */
  paths: { id: EndingId; title: string; tests: Test[]; met: number }[];
}

const TITLES: Record<EndingId, [title: string, motto: string]> = {
  commonwealth: ['The Commonwealth of Neighbors', 'Nobody was left far behind.'],
  'city-of-homes': ['The City of Homes', 'A sound roof, at a price a worker could pay.'],
  'open-city': ['The Open City', 'Every door could be opened from both sides.'],
  'caring-city': ['The City That Took Care', 'When someone fell ill, someone came.'],
  'two-cities': ['Two Cities', 'One did very well. The other watched.'],
  'machine-city': ["The Machine's City", 'You got what you needed if you knew who to ask.'],
  'watched-city': ['The Watched City', 'Quiet streets, and few who trusted them.'],
  'emptied-city': ['The Half-Empty City', 'Good bones, and too many dark windows.'],
  'quiet-ledger': ['The Tidy Ledger', 'The books balanced. The city waited.'],
  'carried-on': ['The City That Carried On', 'Not all that Penn hoped, but still here.'],
  'lost-trust': ['The Steward Sent Home', 'The city stopped listening.'],
  bankrupt: ['The Empty Chest', 'The money ran out before the work did.'],
  'came-apart': ['The City Came Apart', 'Too much changed, and nothing held.'],
};

type Need = [label: string, value: number, needed: number];

/** `life` is the average since the campaign began; `end` is the city now. */
const SHARED = (life: LifeSums, end: LifeSums, atEnd: number): Need[] => [
  ['The worst-off, over all the years', life.floor, 42],
  ['The worst-off at the end', end.floor, atEnd],
  ['Years out of debt', 100 - life.debt, 84],
];

/** `atEnd` is how well the worst-off must live in the city you hand on. */
const PATHS: { id: EndingId; atEnd: number; needs: (life: LifeSums) => Need[] }[] = [
  {
    id: 'commonwealth',
    atEnd: 59,
    needs: (l) => [
      ['A decent life for the worst-off', l.floor, 48.8],
      ['Closeness of rich and poor', 100 - l.gap, 71.5],
      ['Health', l.health, 46],
      ['Belonging', l.belonging, 49.5],
    ],
  },
  { id: 'city-of-homes', atEnd: 54, needs: (l) => [['Sound homes at fair rents', l.housing, 65], ['Belonging', l.belonging, 47]] },
  {
    id: 'open-city',
    atEnd: 58.8,
    needs: (l) => [
      ['Dignity', l.dignity, 94],
      ['Voice', l.voice, 63.9],
      ['Closeness of rich and poor', 100 - l.gap, 63],
    ],
  },
  { id: 'caring-city', atEnd: 54.5, needs: (l) => [['Health', l.health, 56.3], ['Belonging', l.belonging, 50]] },
];

function weigh(state: GameState): Legacy['paths'] {
  const life = averageLife(recordOf(state));
  const end = measureLife(state);
  return PATHS.map(({ id, atEnd, needs }) => {
    const own = needs(life);
    const tests = [...SHARED(life, end, atEnd), ...own].map(([label, value, needed]) => ({
      label,
      value: Math.round(value * 10) / 10,
      needed,
      met: value >= needed,
    }));
    const closeness = own.reduce((s, [, value, needed]) => s + value / needed, 0) / own.length;
    return { id, title: TITLES[id][0], tests, met: tests.filter((t) => t.met).length / tests.length, closeness };
  })
    .sort((a, b) => Number(b.met === 1) - Number(a.met === 1) || b.closeness - a.closeness)
    .map(({ closeness: _, ...path }) => path);
}

const FALL: Record<FailureState['id'], EndingId> = {
  'legitimacy-collapse': 'lost-trust',
  insolvency: 'bankrupt',
  'anomic-breakdown': 'came-apart',
};

function verdict(state: GameState, paths: Legacy['paths']): EndingId {
  if (state.failure) return FALL[state.failure.id];
  if (paths[0].met === 1) return paths[0].id;
  const record = recordOf(state);
  const life = averageLife(record);
  if (life.policed >= 30) return 'watched-city';
  if (life.favors >= 43.5) return 'machine-city';
  if (residents(state) < record.peak.residents * 0.72) return 'emptied-city';
  if (life.gap >= 36 || life.segregation >= 42) return 'two-cities';
  const work = Object.values(record.built).reduce((s, n) => s + n, 0);
  if (work < record.turns * 0.55 && life.debt < 10) return 'quiet-ledger';
  return 'carried-on';
}

function people(n: number): string {
  if (n >= 950_000) return `${(n / 1_000_000).toFixed(1)} million people`;
  const step = n >= 10_000 ? 1000 : 100;
  return `${(Math.round(n / step) * step).toLocaleString('en-US')} people`;
}

const plain = (name: string) => name.replace(/\s*\(.*\)$/, '');
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

const WHY: Partial<Record<TrustCause, string>> = {
  'left-behind': 'Year after year, the people with least had less than the city thought was decent',
  'missed-petition': 'Petitions went unanswered past their day',
  debt: 'The city owed more than it could pay, and people noticed',
  'heavy-hand': 'Too many streets were held by force',
  favors: 'Jobs and favors went to friends of the ward bosses',
};

const LESSON: Partial<Record<TrustCause, string>> = {
  'left-behind': 'Next time, find the group with the lowest score and help its District first.',
  'missed-petition': 'Next time, keep two Political Capital and the price of one project in hand for urgent petitions.',
  debt: 'Next time, check the balance for the next turn before you open another hall. Every hall costs money for as long as it stands.',
  'heavy-hand': 'Next time, use patrols in one or two Districts at most, and open a hall there too.',
  favors: 'Next time, clean up city hiring before the ward bosses grow strong.',
};

function worstCause(state: GameState): TrustCause {
  const lost = Object.entries(recordOf(state).trust) as [TrustCause, number][];
  return lost.sort((a, b) => a[1] - b[1]).find(([c, v]) => v < 0 && WHY[c])?.[0] ?? 'left-behind';
}

const WORK: Record<string, (n: number) => string> = {
  'invest-housing': (n) => `You built or mended rowhouses ${times(n)}`,
  'curb-exclusion': (n) => `You opened closed trades ${times(n)}`,
  'build-corridor': (n) => `You opened ${n} new ${n === 1 ? 'line' : 'lines'} between Districts`,
  'civil-service-reform': (n) => `You cleaned up city hiring ${times(n)}`,
  'shift-governance-mode': (n) => `You changed how a District was governed ${times(n)}`,
  'mutual-aid': (n) => `You founded or renewed mutual-aid societies ${times(n)}`,
  school: (n) => `You founded or renewed schools ${times(n)}`,
  'public-health': (n) => `You founded or renewed clinics and health boards ${times(n)}`,
  press: (n) => `You opened or renewed reading rooms ${times(n)}`,
  guild: (n) => `You founded or renewed workers' halls ${times(n)}`,
  'ward-club': (n) => `You backed ward clubs ${times(n)}`,
  church: (n) => `You helped found or renew congregations ${times(n)}`,
  meetinghouse: (n) => `You founded or renewed meetinghouses ${times(n)}`,
};

function tell(state: GameState, win: boolean): string[] {
  const record = recordOf(state);
  const now = residents(state);
  const years = state.year - record.startYear;
  const out: string[] = [];

  if (state.failure) {
    out.push(
      `You led the city for ${years} years, until ${state.year}, when ${people(now)} lived here.`,
      state.failure.id === 'insolvency'
        ? `By then the city owed ${state.currencySymbol}${Math.abs(state.treasury)} and nobody would lend it more.`
        : state.failure.id === 'legitimacy-collapse'
          ? `${WHY[worstCause(state)]}.`
          : 'People moved in and out so fast that no hall, school or church could hold a street together.',
    );
  } else {
    out.push(`After ${years} years in your care, ${people(now)} call Philadelphia home.`);
    if (now < record.peak.residents * 0.85) {
      out.push(`There were ${people(record.peak.residents)} in ${record.peak.year}, but many have left since.`);
    }
  }

  const work = Object.entries(record.built).sort((a, b) => b[1] - a[1]);
  if (work.length) {
    const total = work.reduce((s, [, n]) => s + n, 0);
    out.push(`${WORK[work[0][0]](work[0][1])}, out of ${total} ${total === 1 ? 'project' : 'projects'} in all.`);
  } else out.push('You left almost everything to run itself.');

  // The choices that fit the ending: the generous ones for a win, the hard ones otherwise.
  const fitting = record.decisions.filter((d) => harmful(d.optionId) !== win);
  const told = fitting.length ? fitting : record.decisions;
  for (const d of told.length > 1 && !state.failure ? [told[0], told[told.length - 1]] : told.slice(-1)) {
    const said = decisionSentence(d.optionId);
    if (said) out.push(`In ${d.year} you ${said.slice(4)}`);
  }

  const { urgentKept, urgentMissed } = record.promises;
  if (urgentKept + urgentMissed > 0) {
    out.push(
      urgentMissed === 0
        ? `Every urgent petition was answered in time, all ${urgentKept} of them.`
        : `Of ${urgentKept + urgentMissed} urgent petitions, ${urgentMissed} went unanswered.`,
    );
  }
  if (record.worst.label) {
    const where = plain(state.districts[record.worst.districtId].name);
    out.push(`Life was hardest in ${where} around ${record.worst.year}, among the ${record.worst.label}.`);
  }
  if (out.length < 4) {
    out.push(`On an ordinary day the city's people scored ${Math.round(averageLife(record).mean)} out of 100 for how well they lived.`);
  }
  return out.slice(0, 6);
}

function lessonFor(state: GameState, paths: Legacy['paths']): string {
  if (state.failure?.id === 'insolvency') return LESSON.debt!;
  if (state.failure?.id === 'legitimacy-collapse') return LESSON[worstCause(state)]!;
  if (state.failure) return 'Next time, open a hall wherever newcomers arrive, before the street frays.';
  if (paths[0].met === 1) return `There are other ways to win. ${paths[1].title} is one.`;
  const missing = paths[0].tests
    .filter((t) => !t.met)
    .map((t) => `${t.label.toLowerCase()} at ${t.needed} (yours was ${Math.floor(t.value)})`);
  return `You came closest to ${paths[0].title}. It still needed ${missing.join(', and ')}.`;
}

/** The verdict on the whole campaign. Before 2050 it says how things would stand if it ended today. */
export function legacyOf(state: GameState): Legacy {
  const paths = weigh(state);
  const id = verdict(state, paths);
  const win = PATHS.some((p) => p.id === id);
  return {
    id,
    title: TITLES[id][0],
    motto: TITLES[id][1],
    win,
    reached2050: !state.failure && state.eraComplete && state.eraId === 'era4',
    sentences: tell(state, win),
    lesson: lessonFor(state, paths),
    paths,
  };
}

export const ENDINGS = Object.keys(TITLES) as EndingId[];
