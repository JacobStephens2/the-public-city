import type { InstrumentId, LawGroup } from './types';
import { byYear, type Target } from './scope';

/**
 * What each Instrument does, as data. Sizes are for a total law (push 100) that everybody obeys.
 * They are game balance informed by history, not forecasts of real policy (ADR 0005).
 *
 * District levers: `rent` `anomie` `solidarity` `sphere` `trust` `separation` and the four civics settle at a shift of
 * that many points. `quality` moves that many points in all, `homes` and `jobs` that many percent in all.
 * Cohort levers: `burden` `wage` `access` settle at a shift in points; `material` `health` `belong` `dignity` `voice`
 * add to that part of Flourishing; `people` moves percent in all; `exclusion` and `vote` close that percent of the
 * remaining gap every two years.
 * City levers: `budget` is a share of the taxes of those covered, every turn; `patronage` and `inertia` close a percent of
 * the gap; `standing` is Legitimacy a turn; `capital` is Political Capital a turn.
 */
export type DistrictLever =
  | 'rent' | 'anomie' | 'solidarity' | 'sphere' | 'trust' | 'separation'
  | 'safety' | 'sanitation' | 'learning' | 'ownership' | 'quality' | 'homes' | 'jobs' | 'budget';
export type CohortLever =
  | 'burden' | 'wage' | 'access' | 'material' | 'health' | 'belong' | 'dignity' | 'voice' | 'people' | 'exclusion' | 'vote';
export type CityLever = 'patronage' | 'inertia' | 'standing' | 'capital';
export type Lever = DistrictLever | CohortLever | CityLever;

export interface Effect {
  lever: Lever;
  /** Size when the push is +100. */
  plus: number;
  /** Size when the push is -100. */
  minus: number;
  target?: Target;
  /** Years to arrive in full. */
  over: number;
  /** Years before anything shows. */
  after: number;
  /** Years over which it wears off again, once full. */
  fades?: number;
  /** 2 means a mild rule barely does this and a total one does it fully. */
  bend?: number;
}

export interface Quarrel {
  target: Target;
  /** What they feel about the rule beyond their own pocket, -100..100, at full push each way. */
  plus: number;
  minus: number;
  plusWhy: string;
  minusWhy: string;
}

export interface Mechanism {
  effects: Effect[];
  quarrels: Quarrel[];
  /** 0..1 or more: how much this kind of rule can do in a given year. */
  era: (year: number, sign: 1 | -1) => number;
  /** 0..40: how easy it is to break quietly. */
  dodge: number;
  /** 0..1: how readily judges strike it down when it goes far, each way. */
  courts: [plus: number, minus: number];
  /** Naming these people does not narrow the rule. They are who it is always about, or who must obey it. */
  audience: LawGroup[];
}

interface Timing { over?: number; after?: number; fades?: number; bend?: number }
const e = (lever: Lever, plus: number, minus: number, target?: Target, t: Timing = {}): Effect =>
  ({ lever, plus, minus, target, over: t.over ?? 4, after: t.after ?? 0, fades: t.fades, bend: t.bend });
const q = (target: Target, plus: number, minus: number, plusWhy: string, minusWhy: string): Quarrel =>
  ({ target, plus, minus, plusWhy, minusWhy });

const slow = { over: 20 };
const later = { after: 6, over: 12 };
const long = { after: 4, over: 28 };
const early = { over: 2, fades: 12 };

const always = () => 1;
const curve = (...points: [number, number][]) => (year: number) => byYear(points, year);

const make = (
  effects: Effect[], quarrels: Quarrel[],
  rest: Partial<Pick<Mechanism, 'era' | 'dodge' | 'courts' | 'audience'>> = {},
): Mechanism => ({ effects, quarrels, era: always, dodge: 8, courts: [0.2, 0.2], audience: [], ...rest });

export const MECHANISMS: Record<InstrumentId, Mechanism> = {
  // ---------------------------------------------------------------- homes and land
  'rent-limits': make([
    e('burden', -20, 13, 'tenants', { over: 3 }), e('belong', 7, -5, 'tenants', { over: 6 }), e('wage', -6, 5, 'rich'),
    e('quality', -16, 4, undefined, { after: 3, over: 20 }), e('homes', -13, 6, undefined, { after: 2, over: 24 }),
    e('people', -4, 0, 'newcomers', { after: 4, over: 20 }), e('anomie', -3, 5), e('budget', -4, 2, undefined, later),
  ], [q('rich', -45, 30, 'Their rents stop rising', 'They can charge what they like')],
  { dodge: 14, courts: [0.4, 0.05], audience: ['landlords'] }),

  'tenant-security': make([
    e('belong', 9, -12, 'tenants'), e('anomie', -7, 10), e('burden', -4, 4, 'tenants'), e('health', 4, -6, 'tenants'),
    e('dignity', 4, -8, 'tenants'), e('solidarity', 5, -7), e('homes', -5, 5, undefined, { after: 3, over: 20 }),
    e('quality', -4, 5, undefined, slow), e('wage', -3, 3, 'rich'), e('people', 1, -9, 'poor', { over: 12 }),
    e('jobs', -1, 3, undefined, slow), e('budget', -3, 2),
  ], [q('rich', -30, 25, 'It is slow and dear to put a tenant out', 'They can clear a house in a week')],
  { dodge: 10, courts: [0.2, 0.3], audience: ['landlords'] }),

  'home-building': make([
    e('homes', 34, -16, undefined, { over: 14 }), e('rent', -13, 13, undefined, { after: 1, over: 12 }),
    e('burden', -5, 6, 'tenants', { after: 1, over: 12 }), e('jobs', 7, -5, undefined, { over: 8 }), e('quality', 6, -2, undefined, { over: 16 }),
    e('health', 3, -3, 'tenants', later), e('people', 7, -9, undefined, long), e('solidarity', -4, 3, undefined, { over: 6 }),
    e('separation', -3, 7, undefined, slow), e('wage', -1, 3, 'rich', later), e('budget', -12, 2, undefined, { over: 1 }),
  ], [
    q('rich', -8, 15, 'More houses make theirs worth less', 'Their own houses grow scarce and dear'),
    q('working', 8, -15, 'There is building work and room to live', 'Building work dries up'),
  ], { dodge: 6, courts: [0.1, 0.15] }),

  'home-ownership': make([
    e('ownership', 28, -30, undefined, { over: 14 }), e('solidarity', 6, -7, undefined, later), e('burden', -5, 8, 'working', { over: 10 }),
    e('quality', 7, -6, undefined, slow), e('homes', 6, -3, undefined, slow), e('belong', 4, -9, 'working'), e('anomie', -3, 8),
    e('material', 2, -5, 'working'), e('wage', -2, 7, 'rich'), e('jobs', -2, 2, undefined, long), e('budget', -9, 4),
  ], [q('rich', -20, 30, 'Land they were holding goes to others', 'Land comes to them cheap')],
  { courts: [0.15, 0.6], audience: ['landlords'] }),

  'housing-standards': make([
    e('quality', 20, -18, undefined, { over: 14 }), e('health', 8, -9, 'tenants', { over: 8 }), e('safety', 5, -6),
    e('sanitation', 5, -6), e('burden', 6, -4, 'tenants', { after: 1, over: 6 }), e('homes', -7, 9, undefined, { after: 1, over: 16 }),
    e('wage', -3, 3, 'rich'), e('people', -2, 2, 'poor', slow), e('budget', -4, 2),
  ], [q('rich', -22, 18, 'They must pay for the repairs', 'Nobody makes them fix a thing')],
  { dodge: 14, audience: ['landlords', 'poor'], courts: [0.15, 0.15] }),

  'land-tax': make([
    e('budget', 24, -18, undefined, { over: 2 }), e('homes', 10, -4, undefined, { after: 3, over: 20 }), e('rent', -7, 7, undefined, { after: 2, over: 12 }),
    e('wage', -9, 6, 'rich'), e('ownership', 5, -8, undefined, slow), e('people', -7, 3, 'rich', { after: 4, over: 20 }),
    e('separation', -3, 3, undefined, slow), e('learning', 2, -3, undefined, later),
  ], [q('rich', -45, 30, 'The tax falls on their land', 'Their land is spared')],
  { dodge: 12, audience: ['landlords', 'merchants'] }),

  // ---------------------------------------------------------------- money and trade
  'general-tax': make([
    e('budget', 34, -30, undefined, { over: 1 }), e('wage', -5, 4), e('material', -5, 4, 'all', { over: 2 }), e('jobs', -8, 6, undefined, { after: 2, over: 20 }),
    e('people', -5, 4, undefined, long), e('sanitation', 2, -8, undefined, later), e('learning', 2, -7, undefined, later),
    e('safety', 1, -5, undefined, later), e('quality', 0, -4, undefined, long),
  ], [q('all', -22, 22, 'They pay more tax', 'They keep more of what they earn')], { dodge: 22 }),

  'open-trade': make([
    e('jobs', 15, -16, undefined, { over: 12 }), e('wage', 7, -7, 'rich'), e('wage', 1, -2, 'working'), e('wage', -3, 3, 'artisans', { over: 8 }),
    e('material', 4, -6), e('people', 7, -8, undefined, long), e('rent', 5, -4, undefined, { over: 14 }), e('sanitation', -3, 1),
    e('anomie', 2, 3), e('patronage', 0, 3), e('budget', -5, 5, undefined, { over: 2 }),
  ], [
    q('rich', 20, -30, 'More ships, more customers', 'Trade is closed to them'),
    q('artisans', -14, 12, 'Cheaper goods undercut their work', 'Rivals are kept out'),
  ], { dodge: 18, courts: [0.05, 0.25] }),

  'price-limits': make([
    e('material', 11, -7, 'working', { over: 2 }), e('health', 3, -4, 'poor', { over: 2 }),
    // Sellers hold back once the posted price falls behind. The queue is the second price.
    e('material', -9, 2, 'working', { after: 3, over: 8, bend: 1.6 }), e('material', -3, 1, 'insiders', { after: 3, over: 6 }),
    e('jobs', -7, 4, undefined, { after: 2, over: 14 }), e('wage', -5, 5, 'rich'), e('anomie', 4, 3, undefined, { after: 2, over: 6 }), e('budget', -3, 1),
  ], [
    q('rich', -35, 25, 'They must sell at the posted price', 'They can ask any price'),
    q('poor', 12, -18, 'Bread costs what the sign says', 'Bread costs whatever it costs'),
  ], { dodge: 28, courts: [0.3, 0.05], audience: ['merchants'] }),

  'debt-relief': make([
    e('material', 9, -8, 'working'), e('dignity', 6, -11, 'poor'), e('anomie', -4, 5), e('belong', 2, -6, 'poor'), e('health', 1, -4, 'poor'),
    e('wage', -7, 5, 'rich'), e('jobs', -7, 4, undefined, { after: 2, over: 12 }), e('ownership', -4, 2, undefined, later), e('exclusion', -2, 3, 'poor'),
    e('people', 2, -3, 'poor', slow), e('budget', -2, -4),
  ], [q('rich', -38, 28, 'Money they lent does not come back', 'Debtors must pay them or go to jail')],
  { courts: [0.35, 0.2], audience: ['merchants'], dodge: 10 }),

  'poor-relief': make([
    e('material', 13, -12, 'poor', { over: 2 }), e('health', 7, -10, 'poor'), e('dignity', 5, -13, 'poor'), e('belong', 3, -8, 'poor'), e('anomie', -7, 8),
    e('safety', 3, -6, undefined, { after: 1, over: 8 }), e('wage', 1, -3, 'working', later), e('jobs', -3, 1, undefined, { after: 3, over: 16 }),
    e('people', 5, -5, 'poor', long), e('budget', -20, 11, undefined, { over: 2 }),
  ], [
    q('rich', -22, 16, 'They pay for other people\'s keep', 'The poor rate falls'),
    q('artisans', -6, 6, 'They pay toward it and seldom use it', 'They pay a little less'),
  ], { audience: ['poor', 'laborers'], dodge: 6, courts: [0.05, 0.2] }),

  // ---------------------------------------------------------------- work
  'fair-pay': make([
    e('wage', 13, -14, 'working', { over: 3 }), e('jobs', -8, 5, undefined, { after: 2, over: 12 }), e('wage', -5, 6, 'rich'), e('material', 1, -4, 'working'),
    e('anomie', -3, 7), e('belong', 2, -3, 'working'), e('safety', 1, -3, undefined, later), e('people', 3, -6, 'working', long), e('budget', -3, -2),
  ], [q('rich', -34, 28, 'Their wage bill goes up', 'Hands come cheap')],
  { audience: ['laborers', 'merchants', 'poor'], dodge: 16, courts: [0.25, 0.25] }),

  'shorter-hours': make([
    e('health', 10, -12, 'working'), e('belong', 10, -11, 'working'), e('solidarity', 5, -6), e('wage', -3, 2, 'working', { over: 2 }), e('jobs', 3, 3, undefined, { after: 2, over: 10 }),
    e('wage', -5, 5, 'rich'), e('learning', 3, -4, undefined, later), e('dignity', 2, -7, 'working'), e('anomie', -2, 6), e('safety', 1, -3), e('budget', -3, 1),
  ], [q('rich', -28, 24, 'They pay the same for less work', 'More hours for the same wage')],
  { audience: ['laborers', 'merchants', 'poor'], dodge: 16, courts: [0.25, 0.3] }),

  'child-labor-ban': make([
    e('learning', 14, -16, undefined, { over: 12 }), e('health', 7, -10, 'working'), e('material', -5, 4, 'poor', { over: 2, fades: 18 }),
    e('wage', 6, -7, 'working', { after: 10, over: 14 }), e('wage', -4, 4, 'rich'), e('dignity', 3, -6, 'working'), e('jobs', -2, 3), e('budget', -4, 1),
  ], [
    q('rich', -20, 16, 'They lose small, cheap hands', 'Small hands cost little'),
    q('poor', -10, 4, 'They lose the money the children brought home', 'The children bring home a few coins'),
    q('artisans', 8, -8, 'Children no longer undercut grown workers', 'Children take grown workers\' places'),
  ], {
    audience: ['children', 'merchants'], dodge: 20, courts: [0.25, 0.4],
    era: (y, s) => byYear(s < 0 ? [[1682, 0.6], [1820, 1]] : [[1682, 0.6], [1820, 1], [1938, 1], [1955, 0.2]], y),
  }),

  unions: make([
    e('wage', 9, -8, 'working'), e('wage', 4, -3, 'artisans'), e('wage', -8, 7, 'rich'), e('voice', 9, -13, 'working'), e('solidarity', 9, -9),
    e('health', 3, -5, 'working'), e('belong', 3, -5, 'working'), e('jobs', -6, 5, undefined, { after: 6, over: 18 }), e('exclusion', 1.5, 0.5, 'shutOut', { after: 4, over: 8 }),
    e('anomie', 5, 2, undefined, early), e('anomie', -2, 5, undefined, later), e('safety', 0, -4), e('budget', -2, -3),
  ], [
    q('rich', -42, 38, 'They must bargain with their own workers', 'No more strikes to fear'),
    q('working', 16, -28, 'They can stand together', 'Standing together is a crime'),
  ], { audience: ['laborers', 'artisans', 'merchants'], dodge: 12, courts: [0.3, 0.3], era: curve([1682, 0.45], [1790, 0.6], [1830, 1]) }),

  'safe-work': make([
    e('health', 13, -14, 'working', { over: 6 }), e('material', 3, -4, 'working', { after: 1, over: 8 }), e('safety', 3, -4), e('wage', -5, 4, 'rich'), e('jobs', -3, 4, undefined, { over: 10 }),
    e('dignity', 3, -6, 'working'), e('anomie', -1, 4), e('budget', -4, 1),
  ], [q('rich', -20, 18, 'They pay when someone is hurt', 'An injury costs them nothing')],
  { audience: ['laborers', 'merchants'], dodge: 14, era: curve([1682, 0.45], [1800, 0.6], [1860, 1]) }),

  training: make([
    e('wage', 9, -8, 'poor', { after: 1, over: 12 }), e('wage', 8, -9, 'shutOut', { after: 1, over: 12 }), e('wage', -3, 4, 'artisans', later),
    e('jobs', 8, -9, undefined, { over: 14 }), e('exclusion', -3.5, 5, 'shutOut'), e('access', 7, -8, 'shutOut'), e('learning', 6, -7, undefined, { over: 10 }),
    e('anomie', -2, 5), e('dignity', 3, -6, 'shutOut'), e('budget', -11, 2, undefined, { over: 2 }),
  ], [q('artisans', -20, 22, 'More hands come into their trades', 'Their trades stay in the family')], { dodge: 8 }),

  // ---------------------------------------------------------------- health
  doctors: make([
    e('health', 19, -16, undefined, { over: 5 }), e('health', 5, -6, 'poor', { over: 5 }), e('people', 8, -8, undefined, long), e('dignity', 3, -4, 'poor'),
    e('anomie', -3, 5), e('jobs', 2, -2), e('material', 3, -3, 'poor'), e('budget', -20, 5, undefined, { over: 2 }),
  ], [
    q('rich', -12, 6, 'They pay for everyone\'s doctor', 'They can still pay their own doctor'),
    q('working', 8, -20, 'The doctor comes even when they cannot pay', 'There is no doctor to send for'),
  ], {
    audience: ['poor'], dodge: 6, courts: [0.05, 0.3],
    era: (y, s) => byYear(s < 0 ? [[1682, 0.6], [1900, 1]] : [[1682, 0.5], [1860, 0.6], [1900, 0.85], [1940, 1]], y),
  }),

  'clean-water': make([
    e('sanitation', 30, -26, undefined, { over: 9 }), e('health', 5, -6, undefined, { over: 8 }), e('people', 8, -10, undefined, long), e('jobs', 4, -2, undefined, { over: 6 }),
    e('rent', 3, -5, undefined, later), e('quality', 4, -8, undefined, slow), e('dignity', 0, -4, 'poor'), e('wage', 0, 3, 'rich'), e('budget', -17, 5, undefined, { over: 1 }),
  ], [
    q('rich', -8, 14, 'They pay the water rate', 'They may dump where they please'),
    q('working', 4, -14, 'Clean water at the end of the street', 'The filth is left at their doors'),
  ], { dodge: 10, courts: [0.05, 0.4], audience: ['merchants'] }),

  'clean-air': make([
    e('sanitation', 16, -16, undefined, { over: 10 }), e('health', 8, -9, undefined, { after: 1, over: 12 }), e('health', 2, -4, 'poor', later), e('jobs', -8, 8, undefined, { after: 1, over: 14 }),
    e('wage', -5, 4, 'rich'), e('wage', -1.5, 1.5, 'working'), e('quality', 4, -5, undefined, slow), e('rent', 2, -3, undefined, later), e('people', 3, -4, undefined, long), e('budget', -4, 2),
  ], [
    q('rich', -26, 20, 'Their works must pay to run clean', 'Their works may smoke all day'),
    q('working', -4, -4, 'Some fear for their jobs', 'They breathe the smoke'),
  ], { dodge: 14, audience: ['merchants'], era: curve([1682, 0.4], [1810, 0.5], [1860, 1]), courts: [0.15, 0.3] }),

  quarantine: make([
    e('health', 11, -11, undefined, { over: 2 }), e('people', 6, -8, undefined, long), e('jobs', -7, 2, undefined, { over: 3 }), e('wage', -3, 1, undefined, { over: 1 }),
    e('belong', -5, 2, undefined, { over: 1, fades: 20 }), e('voice', -3, 2, undefined, { over: 1 }), e('exclusion', 1.5, 0, 'newcomers'), e('anomie', -2, 5), e('trust', 0, -4), e('budget', -7, 2, undefined, { over: 1 }),
  ], [
    q('rich', -16, 14, 'Ships and goods must wait', 'Nothing holds up their ships'),
    q('newcomers', -14, 8, 'They are held at the gate', 'Nobody holds them at the gate'),
    q('working', -6, -4, 'A day shut in is a day without pay', 'Fever runs through the crowded houses first'),
  ], { dodge: 18, courts: [0.2, 0.3], era: curve([1682, 1], [1920, 1], [1960, 0.75]) }),

  'safe-food': make([
    e('health', 9, -12, undefined, { over: 5 }), e('sanitation', 6, -7), e('people', 3, -4, undefined, long), e('material', -2, 1.5, 'working'), e('jobs', -2, 1),
    e('wage', -3, 3, 'rich'), e('trust', 3, -4), e('budget', -5, 1),
  ], [q('rich', -12, 10, 'The inspector is in their shop', 'No inspector looks in their barrels')], { dodge: 16, audience: ['merchants'], courts: [0.1, 0.3] }),

  temperance: make([
    e('health', 8, -11, 'working'), e('safety', 5, -7, undefined, { over: 3 }),
    // A mild limit is mostly obeyed. A total ban opens a new trade.
    e('safety', -17, 2, undefined, { after: 3, over: 7, bend: 2.5 }), e('patronage', 6, 0, undefined, { after: 2, over: 5, bend: 2 }), e('anomie', 6, 3, undefined, { after: 2, over: 6, bend: 2 }),
    e('jobs', -5, 5, undefined, { over: 3 }), e('belong', -5, 4, 'working'), e('solidarity', -3, 1), e('material', 2, -3, 'poor'), e('exclusion', 1.5, -1, 'shutOut'),
    // A tax on drink pays; a ban loses the tax.
    e('budget', 9, 9, undefined, { over: 1 }), e('budget', -24, 0, undefined, { over: 1, bend: 1.7 }),
  ], [
    q('working', -28, 18, 'They lose their glass at the end of the day', 'A drink is cheap and legal'),
    q('rich', -8, 4, 'Brewers and tavern owners lose their trade', 'Brewers and tavern owners do well'),
    q('insiders', 14, -10, 'They have seen what drink does to a family', 'They have seen what drink does to a family'),
    q('faiths', -6, 4, 'The rule is aimed at how they gather', 'Nobody minds how they gather'),
  ], { dodge: 34, courts: [0.2, 0.1] }),

  parks: make([
    e('health', 7, -8), e('belong', 8, -7), e('sanitation', 6, -7, undefined, { over: 10 }), e('solidarity', 4, -5), e('sphere', 6, -6), e('safety', 1, -2),
    e('rent', 4, -3, undefined, { after: 4, over: 14 }), e('homes', -4, 8, undefined, { after: 1, over: 14 }), e('jobs', 1, 2), e('budget', -9, 6, undefined, { over: 1 }),
  ], [q('rich', 2, 6, 'Houses by the trees sell for more', 'There is land to build on')], { dodge: 3, courts: [0.05, 0.2], audience: ['children'] }),

  // ---------------------------------------------------------------- rights
  'equal-treatment': make([
    e('exclusion', -14, 16, 'shutOut', { over: 3 }), e('separation', -14, 20, undefined, { after: 1, over: 14 }), e('access', 9, -12, 'shutOut'), e('dignity', 8, -16, 'shutOut', { over: 2 }),
    e('wage', 8, -11, 'shutOut', { after: 2, over: 14 }), e('sphere', 5, -10), e('health', 2, -5, 'shutOut'), e('anomie', 5, 7, undefined, early), e('anomie', -3, 4, undefined, later),
    e('jobs', 5, -6, undefined, { after: 8, over: 18 }), e('people', 3, -10, 'shutOut', long), e('safety', 0, -7), e('wage', -1.5, 1.5, 'artisans', { over: 8 }), e('budget', -4, -4),
  ], [
    q('insiders', -20, 13, 'They lose places that were kept for them', 'The best places are kept for them'),
    q('shutOut', 16, -45, 'Doors that were shut must open', 'They are barred by law'),
  ], { audience: ['excluded', 'faith-minorities'], dodge: 20, courts: [0.15, 1] }),

  voting: make([
    e('vote', 45, 0, undefined, { over: 2 }), e('vote', 0, -42, 'working', { over: 2 }), e('vote', 0, -12, 'shutOut', { over: 2 }), e('voice', 11, -15, 'working'), e('voice', 5, -9, 'shutOut'), e('dignity', 4, -7, 'working'), e('sphere', 6, -8),
    e('sanitation', 6, -7, undefined, { after: 5, over: 14 }), e('learning', 6, -7, undefined, { after: 5, over: 14 }), e('budget', -7, 5, undefined, { after: 5, over: 12 }),
    e('standing', 0.3, -0.5), e('patronage', 1, 4), e('anomie', -2, 6), e('trust', 4, -5), e('exclusion', -1.5, 2.5, 'shutOut'), e('wage', -2, 2, 'rich', later),
  ], [
    q('rich', -32, 24, 'Their votes count for less', 'Their votes count for more'),
    q('working', 14, -40, 'They get a say at last', 'Their say is taken away'),
    q('shutOut', 6, -10, 'They get a say at last', 'Their say is taken away'),
  ], { dodge: 6, courts: [0.1, 0.8] }),

  'womens-rights': make([
    e('dignity', 8, -14), e('voice', 7, -12), e('wage', 4, -5, undefined, { after: 3, over: 16 }), e('material', 3, -4), e('jobs', 8, -8, undefined, { after: 5, over: 24 }), e('learning', 6, -8, undefined, { over: 14 }),
    e('vote', 10, -12, undefined, { over: 6 }), e('health', 4, -7), e('belong', -4, 1, undefined, early), e('people', -3, 1, undefined, { after: 12, over: 30 }), e('anomie', 3, 3, undefined, early), e('standing', 0.1, -0.2), e('budget', -3, -1),
  ], [
    q('all', -6, -22, 'Some husbands and masters lose their hold', 'Half the city loses ground'),
    q('artisans', -8, 6, 'More hands look for their work', 'Fewer hands look for their work'),
  ], { audience: ['women'], dodge: 14, courts: [0.1, 0.8], era: (y, s) => (s < 0 ? 1 : byYear([[1682, 1], [1970, 1], [2000, 0.6]], y)) }),

  newcomers: make([
    e('people', 20, -26, 'newcomers', { over: 20 }), e('people', 5, -4, undefined, { over: 24 }), e('jobs', 14, -15, undefined, { over: 20 }), e('rent', 7, -6, undefined, { over: 10 }), e('anomie', 6, 5, undefined, { over: 4, fades: 20 }),
    e('exclusion', -6, 10, 'newcomers'), e('dignity', 6, -17, 'newcomers', { over: 2 }), e('belong', 4, -9, 'newcomers'), e('health', 0, -5, 'newcomers'), e('wage', -2.5, 1.5, 'working', { over: 6, fades: 24 }), e('wage', 3, -3, 'rich'),
    e('sphere', 4, -7), e('homes', 7, -5, undefined, { after: 6, over: 18 }), e('separation', 2, 5, undefined, slow), e('safety', 0, -3), e('budget', -7, -6),
  ], [
    q('working', -14, 6, 'More people compete for work and rooms', 'Fewer people compete for work and rooms'),
    q('newcomers', 24, -50, 'They are met, not turned back', 'They are told to leave'),
    q('rich', 8, -10, 'More workers and customers', 'They lose workers and customers'),
  ], { audience: ['newcomers'], dodge: 16, courts: [0.1, 0.7] }),

  'free-worship': make([
    e('dignity', 9, -16, 'faiths'), e('belong', 8, -12, 'faiths'), e('exclusion', -5, 9, 'faiths'), e('sphere', 6, -8), e('people', 8, -9, 'faiths', { over: 24 }), e('jobs', 3, -4, undefined, long),
    e('separation', -3, 8, undefined, slow), e('trust', -3, 4), e('anomie', 1, 6), e('safety', 1, -4), e('budget', -1, -4),
  ], [
    q('insiders', -7, 10, 'Their church loses its place', 'Their church comes first'),
    q('faiths', 18, -45, 'They may pray as they like', 'They must hide how they pray'),
  ], { audience: ['faith-minorities'], dodge: 18, courts: [0.05, 0.9] }),

  'free-speech': make([
    e('voice', 12, -18), e('sphere', 13, -18), e('patronage', -4, 6), e('trust', -3, 5, undefined, { over: 3 }), e('trust', 2, -10, undefined, { after: 6, over: 12 }), e('anomie', 3, 0, undefined, early), e('anomie', -2, 7, undefined, { after: 3, over: 10 }),
    e('standing', -0.3, 0.3, undefined, { over: 1, fades: 6 }), e('standing', 0.3, -0.6, undefined, { after: 5, over: 8 }), e('dignity', 3, -6), e('safety', 0, -4), e('belong', 1, -4), e('budget', -1, -5),
  ], [
    q('all', 6, -20, 'They may say what they think', 'They must watch what they say'),
    q('insiders', -4, 6, 'They hear things they would rather not', 'It is quieter'),
  ], { dodge: 18, courts: [0.05, 0.9] }),

  'freedom-from-bondage': make([
    e('exclusion', -13, 18, 'shutOut'), e('dignity', 16, -30, 'shutOut', { over: 2 }), e('wage', 12, -15, 'shutOut', { over: 10 }), e('voice', 6, -14, 'shutOut'), e('health', 5, -12, 'shutOut'), e('belong', 7, -12, 'shutOut'),
    e('wage', -9, 8, 'rich'), e('wage', 2, -6, 'working', { after: 2, over: 10 }), e('jobs', -4, 5, undefined, { over: 3, fades: 14 }), e('jobs', 6, -5, undefined, { after: 8, over: 20 }), e('people', 5, -10, 'shutOut', long),
    e('sphere', 4, -9), e('safety', 1, -8), e('anomie', 2, 9), e('separation', -2, 9, undefined, slow), e('budget', -3, 2),
  ], [
    q('rich', -45, 24, 'They must pay the people who worked for nothing', 'Other people\'s work is theirs for nothing'),
    q('shutOut', 40, -85, 'They are free', 'They or their neighbors could be bought and held'),
    q('working', 4, -26, 'Nobody has to compete with unpaid work', 'Unpaid work drives down their pay'),
  ], {
    audience: ['enslaved', 'merchants', 'excluded'], dodge: 14, courts: [0.2, 1],
    era: (y, s) => (s < 0 ? 1 : byYear([[1682, 1], [1780, 1], [1865, 0.6], [1870, 0]], y)),
  }),

  'lenape-rights': make([
    e('dignity', 18, -32, 'lenape', { over: 2 }), e('exclusion', -14, 22, 'lenape'), e('people', 18, -55, 'lenape', { over: 16 }), e('belong', 10, -20, 'lenape'), e('voice', 12, -18, 'lenape'), e('material', 6, -14, 'lenape'),
    e('homes', -10, 11, undefined, { over: 16 }), e('rent', 5, -2, undefined, { over: 10 }), e('jobs', -3, 4, undefined, { over: 14 }), e('wage', -4, 6, 'rich'), e('safety', 6, -14, undefined, { after: 1, over: 8 }), e('trust', 3, -9), e('anomie', -1, 9), e('budget', -10, 7, undefined, { over: 1, fades: 20 }),
  ], [
    q('rich', -25, 25, 'Land they meant to sell is not theirs', 'There is new land to sell'),
    q('lenape', 30, -80, 'The promise is kept', 'The promise is broken'),
    q('artisans', -6, 8, 'There is less land to settle', 'There is land to settle'),
  ], { audience: ['lenape'], dodge: 20, courts: [0.1, 0.8], era: curve([1682, 1], [1760, 1], [1800, 0.4], [1900, 0.3]) }),

  // ---------------------------------------------------------------- order
  patrols: make([
    e('safety', 14, -13, undefined, { over: 5 }), e('safety', -5, 4, undefined, { after: 6, over: 14 }), e('exclusion', 5, -2.5, 'shutOut'), e('dignity', -11, 7, 'shutOut'), e('dignity', -3, 1, 'working'), e('sphere', -6, 3), e('belong', -4, 2, 'shutOut'), e('trust', -3, -2, undefined, later),
    e('anomie', -4, 6, undefined, { over: 3 }), e('jobs', 1, -3, undefined, later), e('access', -4, 2, 'shutOut'), e('budget', -16, 12, undefined, { over: 1 }),
  ], [
    q('rich', 18, -26, 'Someone watches their doors', 'Nobody watches their doors'),
    q('shutOut', -30, 18, 'They are the ones who get stopped', 'They are stopped less'),
  ], { dodge: 2, courts: [0.4, 0.05], era: curve([1682, 0.55], [1840, 0.7], [1855, 1]) }),

  'harsh-punishment': make([
    e('safety', 5, -4, undefined, { over: 3 }), e('safety', -4, 6, undefined, { after: 8, over: 16 }), e('exclusion', 6, -4, 'shutOut'), e('dignity', -13, 8, 'shutOut'), e('dignity', -3, 3, 'poor'), e('people', -6, 3, 'shutOut', { after: 2, over: 20 }), e('wage', -5, 4, 'shutOut', later),
    e('belong', -4, 3, 'shutOut'), e('anomie', 4, -3, undefined, later), e('voice', -3, 2, 'shutOut'), e('trust', 1, -1), e('budget', -14, 6, undefined, { over: 14 }),
  ], [
    q('insiders', 12, -16, 'They want wrongdoers punished', 'They think it lets wrongdoers off'),
    q('shutOut', -26, 16, 'Their sons fill the cells', 'Fewer of their sons are locked away'),
  ], { dodge: 2, courts: [0.6, 0.02] }),

  'fair-courts': make([
    e('dignity', 8, -14, 'poor'), e('dignity', 6, -10, 'shutOut'), e('voice', 7, -11), e('exclusion', -4, 7, 'shutOut'), e('patronage', -5, 8), e('sphere', 4, -8), e('trust', 5, -10, undefined, later), e('anomie', -2, 7), e('safety', -2, 2, undefined, early), e('safety', 2, -5, undefined, later), e('standing', 0.2, -0.5), e('budget', -6, 3),
  ], [
    q('insiders', -4, 2, 'Some guilty people will talk their way out', 'Verdicts come fast'),
    q('all', 4, -16, 'Nobody can be locked up without a hearing', 'Anyone can be locked up without a hearing'),
  ], { dodge: 6, courts: [0.02, 1] }),

  'weapon-limits': make([
    e('safety', 12, -14, undefined, { over: 10 }), e('health', 3, -6, undefined, { after: 1, over: 10 }), e('health', 2, -4, 'poor'), e('voice', -3, 2), e('anomie', 2, 6, undefined, { over: 4 }), e('trust', 1, -4), e('jobs', -1, 1), e('people', 1, -2, undefined, long), e('belong', 1, -3), e('budget', -4, -2),
  ], [
    q('insiders', -18, 10, 'They will not hand over their guns', 'They may carry what they like'),
    q('poor', 6, -8, 'Fewer shots at night', 'More shots at night'),
  ], { dodge: 24, courts: [0.6, 0.05], era: curve([1682, 0.55], [1900, 0.85], [1960, 1.1]) }),

  curfew: make([
    e('safety', 6, -3, undefined, { over: 1 }), e('belong', -10, 4), e('sphere', -11, 5), e('voice', -6, 3), e('jobs', -8, 4, undefined, { over: 4 }), e('dignity', -10, 4, 'shutOut'), e('exclusion', 4, -2, 'shutOut'), e('solidarity', -5, 3), e('anomie', -3, 1, undefined, { over: 1, fades: 6 }), e('anomie', 5, -1, undefined, { after: 4, over: 8 }), e('wage', -2, 1, 'working'), e('budget', -7, 1),
  ], [
    q('all', -14, 9, 'They must be in when the bell rings', 'They may go where they like'),
    q('shutOut', -20, 10, 'They are the ones asked for a pass', 'Nobody asks them for a pass'),
  ], { dodge: 24, courts: [0.8, 0.02] }),

  defense: make([
    e('safety', 5, -6, undefined, { after: 1, over: 6 }), e('budget', -24, 11, undefined, { over: 1 }), e('jobs', 8, -5, undefined, { over: 4 }), e('people', -7, 2, 'working', { over: 10 }), e('health', -7, 4, 'working'), e('belong', -4, 3, 'working'), e('voice', -5, 3), e('trust', 3, 1, undefined, { over: 2, fades: 10 }), e('wage', 5, -3, 'rich'), e('wage', 2, -1, 'working'), e('anomie', 4, -1, undefined, { after: 2, over: 6 }), e('material', -4, 2, undefined, { after: 1, over: 5 }),
  ], [
    q('working', -18, 10, 'Their sons are the ones sent', 'Their sons stay home'),
    q('rich', 10, -14, 'Their ships and goods are guarded', 'Their ships and goods are not guarded'),
  ], { dodge: 14, courts: [0.1, 0.05] }),

  'moral-codes': make([
    e('trust', 7, -5, undefined, { over: 5 }), e('anomie', -4, 3, undefined, { over: 3, fades: 14 }), e('anomie', 3, 0, undefined, later), e('belong', -8, 6), e('voice', -8, 5), e('dignity', -5, 5), e('dignity', -8, 5, 'shutOut'), e('dignity', -5, 3, 'faiths'), e('exclusion', 4, -2.5, 'shutOut'), e('sphere', -6, 4),
    e('jobs', -5, 4, undefined, { over: 5 }), e('people', -4, 2, 'newcomers', long), e('safety', 2, -1), e('budget', -4, 3),
  ], [
    q('all', -9, 8, 'Somebody else decides how they live', 'How they live is their own business'),
    q('rich', 9, -9, 'It is how they live already', 'They find the streets less decent'),
  ], { dodge: 28, courts: [0.6, 0.02] }),

  // ---------------------------------------------------------------- government
  'clean-government': make([
    e('patronage', -14, 11), e('inertia', -8, 6), e('budget', 12, -14, undefined, { after: 2, over: 8 }), e('budget', -4, 0, undefined, { over: 1, fades: 8 }), e('standing', 0.5, -0.6), e('access', 6, -8), e('sphere', 5, -7), e('trust', 7, -9, undefined, later), e('voice', 4, -7), e('sanitation', 4, -6, undefined, later), e('exclusion', -1.5, 3, 'shutOut', later), e('jobs', -2, 1), e('solidarity', -3, 2, undefined, { over: 4, fades: 20 }), e('wage', -1, 1, 'working', early),
  ], [
    q('working', -4, 2, 'The ward man can no longer find them a job', 'The ward man can find them a job'),
    q('insiders', 5, -14, 'Their taxes buy what they were meant to buy', 'Their taxes vanish into pockets'),
  ], { dodge: 18, courts: [0.05, 0.6] }),

  'ward-power': make([
    e('voice', 12, -13), e('sphere', 8, -8), e('solidarity', 9, -9), e('belong', 5, -5), e('inertia', -6, 7), e('separation', 7, -4, undefined, slow), e('exclusion', 1.8, 0, 'shutOut', { after: 2, over: 6 }), e('sanitation', -4, 5, undefined, later), e('budget', -8, 8, undefined, { over: 2 }), e('trust', 4, -5), e('patronage', 2, 3),
  ], [
    q('rich', -10, 10, 'City Hall can no longer overrule the neighbors', 'One office decides, and they know the way in'),
    q('working', 8, -10, 'Their street decides for itself', 'Nobody asks their street'),
  ], { dodge: 4, courts: [0.15, 0.1] }),

  'steward-power': make([
    e('voice', -17, 11), e('sphere', -13, 8), e('patronage', 8, -7), e('inertia', -8, 6), e('capital', 1, -0.7, undefined, { over: 1 }), e('standing', 0.3, 0.3, undefined, { over: 1, fades: 4 }), e('standing', -0.9, 0.4, undefined, { after: 3, over: 8 }), e('trust', -8, 6, undefined, { after: 3, over: 10 }), e('dignity', -5, 3), e('exclusion', 2.5, -1, 'shutOut'), e('anomie', 5, -2, undefined, { after: 3, over: 10 }), e('budget', -4, -3, undefined, { after: 3, over: 8 }),
  ], [
    q('all', -24, 10, 'Nobody can vote the Steward out', 'They can vote the Steward out'),
    q('rich', -6, 4, 'What was signed today can be torn up tomorrow', 'The rules hold still'),
  ], { dodge: 6, courts: [0.9, 0.05] }),

  // ---------------------------------------------------------------- learning, culture, family
  schools: make([
    e('learning', 28, -28, undefined, { over: 12 }), e('wage', 7, -8, 'working', { after: 8, over: 18 }), e('jobs', 6, -6, undefined, { after: 10, over: 20 }), e('voice', 4, -7, 'working', { after: 2, over: 10 }), e('dignity', 3, -7, 'poor'), e('belong', 3, -5), e('exclusion', -2.5, 3, 'shutOut', { after: 2, over: 8 }), e('safety', 3, -4, undefined, later), e('anomie', -2, 5), e('material', -2, 1, 'poor', { over: 2, fades: 16 }), e('budget', -20, 11, undefined, { over: 2 }),
  ], [
    q('rich', -10, 7, 'They pay for other people\'s children', 'They pay for no school but their own'),
    q('working', 5, -14, 'Their children learn to read and reckon', 'There is no school for their children'),
  ], { audience: ['children', 'poor'], dodge: 10, courts: [0.05, 0.5] }),

  arts: make([
    e('belong', 9, -9), e('sphere', 11, -13), e('learning', 7, -7, undefined, { over: 10 }), e('voice', 4, -7), e('solidarity', 3, -4), e('jobs', 3, -4), e('rent', 3, -1, undefined, { after: 4, over: 14 }), e('dignity', 1, -3), e('trust', -1, 2), e('budget', -8, 3, undefined, { over: 1 }),
  ], [
    q('rich', 3, -6, 'They like a good evening out', 'There is nowhere to go of an evening'),
    q('artisans', -3, 1, 'They would rather have the money', 'They save a little tax'),
  ], { dodge: 8, courts: [0.02, 0.6] }),

  festivals: make([
    e('belong', 10, -10, undefined, { over: 2 }), e('solidarity', 10, -10, undefined, { over: 3 }), e('sphere', 4, -5), e('anomie', -3, 5), e('safety', -2, 1), e('sanitation', -2, 1), e('jobs', -1, -2), e('dignity', 0, -4), e('separation', -2, 1), e('budget', -7, 1, undefined, { over: 1 }),
  ], [
    q('rich', -7, 6, 'A holiday is a lost day of work', 'Nobody misses work for a parade'),
    q('working', 4, -10, 'A day to dance in the street', 'No more dancing in the street'),
  ], { dodge: 18, courts: [0.02, 0.5] }),

  'family-support': make([
    e('health', 7, -9), e('material', 7, -7, 'working'), e('belong', 6, -13), e('dignity', 2, -11), e('people', 9, -13, undefined, long), e('learning', 4, -4, undefined, later), e('anomie', -3, 8), e('jobs', -2, 1, undefined, later), e('solidarity', 2, -6), e('budget', -16, 4, undefined, { over: 1 }),
  ], [
    q('rich', -9, 2, 'They pay for other people\'s children', 'They pay a little less'),
    q('all', 4, -26, 'Someone helps when the baby comes', 'The law comes between parents and children'),
  ], { audience: ['children', 'elders', 'women'], dodge: 10, courts: [0.02, 0.8] }),

  // ---------------------------------------------------------------- movement and shared things
  transit: make([
    e('access', 8, -8), e('burden', -5, 5, 'working'), e('jobs', 9, -8, undefined, { over: 12 }), e('separation', -7, 6, undefined, { after: 1, over: 14 }), e('sphere', 7, -6), e('belong', 3, -4, 'working'), e('rent', 4, -3, undefined, later), e('people', 4, -5, undefined, long), e('sanitation', 2, -2, undefined, later), e('wage', 2, -3, 'poor', { over: 6 }), e('budget', -16, 9, undefined, { over: 1 }),
  ], [q('working', 5, -14, 'A ride to work they can afford', 'A long walk to work')],
  { dodge: 3, courts: [0.05, 0.1], era: curve([1682, 0.3], [1828, 0.4], [1858, 0.8], [1890, 1]) }),

  streets: make([
    e('safety', 8, -8, undefined, { over: 5 }), e('sanitation', 8, -9, undefined, { over: 6 }), e('jobs', 6, -6, undefined, { over: 10 }), e('health', 4, -5), e('belong', 3, -3), e('access', 3, -3), e('rent', 4, -3, undefined, later), e('quality', 3, -5, undefined, slow), e('budget', -12, 7, undefined, { over: 1 }),
  ], [q('rich', 5, -8, 'Carts and customers can reach them', 'Carts sink in front of their shops')], { dodge: 3, courts: [0.02, 0.05] }),

  'motor-traffic': make([
    e('jobs', 8, -6, undefined, { over: 14 }), e('people', -9, 4, undefined, { after: 4, over: 30 }), e('homes', -7, 3, undefined, { over: 14 }), e('solidarity', -10, 5), e('separation', 9, -4, undefined, { after: 1, over: 16 }), e('sanitation', -9, 9, undefined, { over: 8 }), e('health', -7, 8, undefined, { over: 8 }), e('safety', -4, 5), e('sphere', -5, 5), e('belong', -4, 4, 'poor'), e('anomie', 5, 0, undefined, early), e('wage', 4, -3, 'rich'), e('material', 1, -3, 'insiders'), e('quality', -5, 2, undefined, slow), e('budget', -14, 5, undefined, { over: 2 }),
  ], [
    q('insiders', 10, -20, 'They can drive to the door', 'They must leave the car at home'),
    q('poor', -14, 6, 'The road goes through their street', 'Their children can cross the street'),
  ], { dodge: 8, courts: [0.1, 0.1], era: curve([1682, 0], [1898, 0], [1912, 0.5], [1925, 1]) }),

  'common-ownership': make([
    e('burden', -5, 4, 'working'), e('material', 6, -6, 'working'), e('solidarity', 6, -6), e('sanitation', 5, -7, undefined, later), e('access', 4, -4), e('dignity', 2, -3, 'poor'), e('wage', -9, 7, 'rich'), e('jobs', -6, 4, undefined, { after: 4, over: 16 }), e('patronage', 4, -1), e('inertia', 4, -2, undefined, later),
    e('budget', -9, 14, undefined, { over: 1 }), e('budget', 7, -20, undefined, { after: 5, over: 10 }),
  ], [
    q('rich', -36, 30, 'What they owned now belongs to the city', 'They can buy what belonged to the city'),
    q('working', 7, -8, 'It belongs to all of them', 'It used to belong to all of them'),
  ], { dodge: 6, courts: [0.35, 0.1], audience: ['merchants'] }),

  animals: make([
    e('sanitation', 4, -7), e('belong', 4, -4), e('health', 1, -3), e('wage', -2, 0.8, 'artisans'), e('jobs', -2, 1.5), e('safety', 1, -2), e('trust', 1, -2), e('budget', -2, 0.5),
  ], [
    q('artisans', -10, 6, 'Carters and butchers must change their ways', 'Carters and butchers carry on as they like'),
    q('all', 4, -7, 'They like to see a horse treated well', 'They hate to see a dog kicked'),
  ], { dodge: 18, courts: [0.02, 0.05] }),

  symbol: make([
    e('belong', -4, 5, undefined, { over: 2 }), e('sphere', 2, 2), e('solidarity', -1, 4), e('voice', -2, 0), e('standing', -0.25, 0.1, undefined, { over: 1, fades: 10 }), e('jobs', -1, 0), e('budget', -1.5, -1, undefined, { over: 1 }),
  ], [
    q('all', -9, 9, 'One more silly thing to remember', 'It makes them smile'),
    q('rich', -5, 0, 'They look foolish doing it', 'They join in, a little stiffly'),
  ], { dodge: 26, courts: [0.1, 0] }),
};
