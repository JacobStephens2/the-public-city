import type { DistrictId, GameState } from '../types';
import type { Act } from './lexicon/acts';
import { REPLIES, TITLES } from './lexicon/customs';
import { type Effect, type Mark, type Sense, type Unit, actWord, findEras, findUnits, isKnown, mend, parseEffects } from './lexicon/index';
import type { People } from './lexicon/people';
import { type Token, tokenize } from './lexicon/text';
import { normalizeReading } from './normalize';
import type { LawSense } from './sense';
import type { InstrumentId, LawClause, LawGroup, LawPlace, LawReading } from './types';

export interface ClerkContext {
  year: number;
  state?: Pick<GameState, 'districts'>;
  /** What a trained reader made of the same words. Without it the clerk works from its own word list. */
  sense?: LawSense;
}

type Topic = Extract<Sense, { is: 'topic' }>;

/** A thing the law acts on, and which way it is being pushed. */
interface Found {
  topic: Topic;
  unit: Unit;
  /** +1 the law brings it about, -1 the law takes it away. */
  sign: number;
  /** Negation in force when it was read, so a later "not" can still reach it. */
  not: number;
  act?: Act;
  /** Named as a setting, not as the object: "no smoking in parks". */
  setting: boolean;
  /** Describes who or what is meant, not what is done: "anyone who begs", "taverns must have a toilet". */
  aside: boolean;
  /** Already acted on by a word after it. */
  settled: boolean;
  weight: number;
  /** The first word of it, as mended. */
  name: string;
}

interface Folk {
  people: People;
  unit: Unit;
  sign: number;
  not: number;
  acted: boolean;
  setting: boolean;
  only: boolean;
}

/** One predicate: "no landlord may raise the rent". Sentences hold one or more. */
interface Block {
  from: number;
  to: number;
  not: number;
  /** Product of the acts so far. */
  turn: number;
  /** The same, leaving out -ing acts, so "stop evicting and cutting" shares only "stop". */
  base: number;
  acts: { act: Act; at: number; used: boolean }[];
  found: Found[];
  folk: Folk[];
  places: LawPlace[];
  marks: Set<Mark>;
  /** Extra effects read from the grammar itself. */
  extra: { effect: Effect; force: number }[];
  weight: number;
  louder: number;
  softer: number;
  /** Token index of the first must or may, and which it was. */
  modal?: { at: number; may: boolean };
  /** "If", "when" or "anyone who": described here, dealt with later. */
  condition: boolean;
  /** `not` as it stood when the description began. */
  notBefore: number;
  exception?: string;
  passive: number;
  /** A linking verb was seen, so the thought is whole even without a must. */
  linked: boolean;
  whims: Unit[];
  /** Past a "who" in a rule against someone: acts there are theirs, not the city's. */
  told: boolean;
}

const COPULA = new Set(['is', 'are', 'be', 'am', 'get', 'become', 'stay', 'remain', 'go']);
const JOINERS = new Set(['and', 'or', 'but', 'then', 'plus', 'also', 'nor', ',', '(', ')']);
const HARD_STOPS = new Set([';', ':', '—', '–']);
/** Instruments that weigh on the person they fall on. */
const BURDENS = new Set<InstrumentId>(['harsh-punishment', 'curfew', 'moral-codes', 'general-tax', 'patrols', 'land-tax']);
/** Groups whose standing is always at stake when a law names them. */
const PROTECTED = new Set<InstrumentId>(['equal-treatment', 'womens-rights', 'newcomers', 'free-worship', 'freedom-from-bondage', 'lenape-rights']);
const GROUP_ONLY_ALONE = 0.6;

const LEAD_IN =
  /^\s*(?:(?:hear ye[,! ]*)+|be it (?:enacted|resolved|known|ordained|decreed)(?: that)?|it is (?:hereby )?(?:ordered|decreed|enacted|resolved)(?: that)?|(?:i|we)(?: hereby| do| would| really| just)* (?:want|wish|think|propose|decree|declare|order|demand|say|believe|command|like|request|ordain|enact|need)(?: that| for| to(?= (?:ban|make|see|have|get|give|build|stop|end)))?|(?:can|could|should|may) (?:we|you|the city|i)(?: please| all)?|(?:please|pls|plz|ok|okay|so|um|uh|well|dear steward|dear clerk|hey|hi|hello|yo|also|law|new law|my law is|the law is|proposal|rule|new rule|from now on|starting now|henceforth|effective immediately|there (?:should|ought to|shall|must) be an? (?:law|rule)(?: that| against| saying)?|how about|what if|what about|let us|let's|lets|in my city|whereas)\b[,:!.\s]*)\s*/i;

const isCopula = (token: Token | undefined) => token !== undefined && COPULA.has(token.stem);
/** Topics that swallow their setting: a rule on separate schools is about the separating. */
const BACKDROPS = new Set<InstrumentId>(['schools', 'transit', 'streets', 'parks', 'home-building', 'rent-limits', 'open-trade', 'arts', 'motor-traffic', 'clean-water', 'housing-standards', 'festivals', 'doctors']);
const word = (tokens: readonly Token[], i: number) => tokens[i]?.word ?? '';
const has = (unit: Unit, is: Sense['is']) => unit.senses.some((s) => s.is === is);
const pick = <K extends Sense['is']>(unit: Unit, is: K) => unit.senses.find((s) => s.is === is) as Extract<Sense, { is: K }> | undefined;
const actOf = (unit: Unit) => pick(unit, 'act')?.act;

const NUMBER_TOPIC = (effects: string): Topic => ({ is: 'topic', effects: parseEffects(effects), by: {}, options: {} });
/** Affairs that make a rule about animals a joke. */
const HUMAN_AFFAIRS = new Set<InstrumentId>(['voting', 'rent-limits', 'general-tax', 'land-tax', 'steward-power', 'clean-government', 'schools', 'fair-pay', 'free-speech', 'debt-relief', 'unions', 'free-worship']);
/** A phrase that begins with one of these is an order, not a thing complained of: "take children away". */
const DEEDS = new Set(['take', 'turn', 'make', 'put', 'pay', 'cut', 'dump', 'throw', 'keep', 'charge', 'evict', 'deny', 'refuse', 'separate', 'segregate', 'whip', 'dock', 'send', 'let', 'leave', 'kick', 'shut', 'have', 'pour', 'drop', 'work', 'hire', 'allow', 'sort', 'sell', 'serve', 'mix', 'close', 'quit', 'fire', 'redline', 'lock', 'sit', 'lie', 'hide', 'seal', 'burn', 'bury', 'ship', 'overwork', 'beat', 'sew', 'wear', 'turn', 'return', 'catch', 'serve', 'belong', 'drug', 'encroach', 'disconnect']);
/** Things that can be a place or an occasion for a rule rather than its object. */
const PLACELIKE = new Set<InstrumentId>([...BACKDROPS, 'free-worship', 'temperance', 'fair-courts', 'harsh-punishment', 'curfew', 'shorter-hours', 'clean-government', 'steward-power', 'ward-power', 'child-labor-ban', 'tenant-security', 'home-ownership', 'land-tax', 'general-tax', 'safe-work', 'family-support', 'common-ownership', 'defense', 'weapon-limits']);
const TAXES = new Set<InstrumentId>(['general-tax', 'land-tax']);
const HARSH = NUMBER_TOPIC('harsh-punishment+');
const EQUAL = NUMBER_TOPIC('equal-treatment+');
const PAY = NUMBER_TOPIC('fair-pay+');
const HOURS = NUMBER_TOPIC('shorter-hours+');

function newBlock(from: number, weight = 1): Block {
  return {
    from, to: from, not: 1, turn: 1, base: 1, acts: [], found: [], folk: [], places: [], marks: new Set(), extra: [], weight,
    louder: 0, softer: 0, condition: false, notBefore: 1, passive: 1, linked: false, whims: [], told: false,
  };
}

const isComplete = (b: Block) => b.acts.length > 0 || b.modal !== undefined || b.not < 0 || b.linked;

/** Splits a sentence into blocks and works out, for each thing named, whether the law brings it or takes it away. */
function readSentence(tokens: Token[]): Block[] {
  const units = findUnits(tokens);
  const blocks: Block[] = [];
  let b = newBlock(0);
  let skipping = false;
  let setting = false;
  let tail = -1;
  /** Words passed since "in" that mean nothing to the clerk: "in the old Walnut Street jail". */
  let unnamed = 0;
  let joiner = '';
  /** Inside "people who got laid off": the state to go back to after it. */
  let telling: { not: number; turn: number; acts: Block['acts'] } | undefined;

  const start = (at: number, weight = 1) => {
    finish(b);
    blocks.push(b);
    b = newBlock(at, weight);
    skipping = setting = false;
    telling = undefined;
  };
  const endTelling = () => {
    if (telling) [b.not, b.turn, b.acts, telling] = [telling.not, telling.turn, telling.acts, undefined];
  };
  /** The rule itself starts here: what came before said when, or to whom, it applies. */
  const startMain = (at: number, not: number) => {
    const folk = b.folk.map((f) => ({ ...f, not, sign: not }));
    const { louder, marks } = b;
    start(at);
    [b.not, b.folk, b.louder] = [not, folk, louder];
    for (const m of ['only', 'enforce', 'ground'] as const) if (marks.has(m)) b.marks.add(m);
  };

  const participle = (u: Unit) => /(ed|en|ung|old|uilt|ut)$/.test(word(tokens, u.at[0]));
  const isGerund = (u: Unit) => word(tokens, u.at[0]).endsWith('ing');

  /** An act reaches back to what came before it: "cars are banned", "taverns must close". */
  function reachBack(block: Block, act: Act): boolean {
    let reached = false;
    const penalty = act.penalty !== undefined;
    const through = penalty ? [...blocks.filter((x) => x.condition), block] : [block];
    for (const one of through) {
      const turnFor = (not: number) => act.turn * (one === block ? block.not * not : 1);
      for (const f of one.found) {
        if (f.setting || f.settled || (f.aside && !penalty)) continue;
        f.aside = false;
        f.sign *= turnFor(f.not);
        f.act = act.tag || !f.act ? act : f.act;
        f.settled = !penalty;
        reached = true;
      }
      for (const p of one.folk) {
        if (p.setting) continue;
        if (penalty) {
          // Whoever the rule names first is the one it falls on: "any stranger who begs is whipped".
          const doer = !one.found.some((f) => !f.setting && f.unit.at[0] < p.unit.at[0]) && !one.acts.some((a) => a.at < p.unit.at[0]);
          p.sign = doer ? -one.not * (one === block ? 1 : block.not) : -p.sign;
          p.acted = true;
          continue;
        }
        p.sign *= turnFor(p.not);
        p.acted = true;
        reached = true;
      }
    }
    if (reached) block.passive *= act.turn;
    return reached;
  }

  /** "Build ~ home" is one phrase, but it still begins with an act. */
  function opensWith(u: Unit): Act | undefined {
    return u.at.length > 1 && has(u, 'topic') && !actOf(u) ? actWord(tokens[u.at[0]].stem) : undefined;
  }

  function finish(block: Block): void {
    block.to = Math.max(block.from, block.to);
    const strong = block.found.filter((f) => !f.setting && !f.aside);
    const last = block.acts.at(-1);
    if (last && !last.used && !strong.some((f) => f.unit.at[0] > last.at) && !block.folk.some((p) => !p.setting && p.unit.at[0] > last.at)) {
      const text = word(tokens, last.at);
      if ((last.act.after && !tokens[last.at + 1]?.stem.match(/^to$/)) || /(ed|en)$/.test(text) || ['shut', 'built', 'cut'].includes(text)) {
        if (reachBack(block, last.act)) last.used = true;
      }
    } else if (block.not < 0 && !last) {
      // "Pigs may not roam": nothing named after the "not", so it falls on the subject.
      const after = (f: Found) => f.not !== block.not;
      if (!strong.some((f) => !after(f))) for (const f of strong) if (after(f)) f.sign *= -1;
    }
  }

  /** Does a new predicate begin at this unit, or only another item in a list? */
  function opens(index: number): boolean {
    let i = index;
    while (units[i] && (JOINERS.has(word(tokens, units[i].at[0])) || ['a', 'an', 'the', 'every', 'each', 'one'].includes(word(tokens, units[i].at[0])) || has(units[i], 'louder') || (has(units[i], 'softer') && !actOf(units[i])))) i++;
    const u = units[i];
    if (!u) return false;
    const act = actOf(u);
    if (isGerund(u) && act) {
      for (let k = i + 1; k < Math.min(units.length, i + 8) && !JOINERS.has(word(tokens, units[k].at[0])); k++) if (isCopula(tokens[units[k].at[0]]) || has(units[k], 'must') || has(units[k], 'may')) return true;
      return false;
    }
    // "And the land so cleared added to the park"
    if (act === undefined && has(u, 'topic') && isComplete(b) && units.slice(i + 1, i + 4).some((x) => actOf(x) && participle(x) && !['a', 'an', 'the'].includes(word(tokens, x.at[0] - 1)))) return true;
    if (word(tokens, u.at[0]) === 'be' && units[i + 1] && actOf(units[i + 1])) return isComplete(b);
    if (has(u, 'not') || has(u, 'only')) return isComplete(b) || b.found.length > 0;
    if (opensWith(u) && b.found.at(-1)?.setting) return false;
    // "No trains, no taverns, and a constable at every corner"
    const bare = b.not < 0 && !b.modal && b.acts.length === 0 && b.found.length > 0;
    if (bare && word(tokens, units[index - 1]?.at[0] ?? 0) !== 'or' && ['a', 'an', 'every', 'each'].includes(word(tokens, units[index].at[0]))) return true;
    if (act?.penalty && !isGerund(u) && b.found.length + b.acts.length > 0 && units[i + 1] && (has(units[i + 1], 'people') || has(units[i + 1], 'neutral') || has(units[i + 1], 'louder') || (units[i + 1].senses.length === 0 && !JOINERS.has(word(tokens, units[i + 1].at[0])))) && !participle(u) && isComplete(b)) return true;
    if (((act && !act.penalty) || opensWith(u)) && !isGerund(u) && !(participle(u) && b.passive !== 1)) return isComplete(b) || b.found.length > 0;
    if (isComplete(b) && b.found.length > 0 && ['he', 'she', 'they', 'it', 'we', 'you', 'nobody'].includes(word(tokens, u.at[0]))) return true;
    if (has(u, 'must') || has(u, 'may')) return isComplete(b) && b.found.length > 0;
    if (!isComplete(b) && !b.marks.has('neutral') && !b.marks.has('only')) return false;
    if (b.condition && !b.modal) return false;
    if (joiner === 'but') return true;
    // "No hospital or dentist may...": still the subject.
    const listing = !b.modal && b.acts.length === 0 && !b.linked && word(tokens, units[index - 1]?.at[0] ?? 0) === 'or';
    if (listing) return false;
    for (let k = i + 1; k < Math.min(units.length, i + 8); k++) {
      const w = word(tokens, units[k].at[0]);
      if (JOINERS.has(w) || HARD_STOPS.has(w)) return false;
      if (has(units[k], 'must') || has(units[k], 'may') || isCopula(tokens[units[k].at[0]])) return true;
      if (/[^s]s$/.test(w) && actWord(tokens[units[k].at[0]].stem) && !has(units[k], 'topic')) return true;
      if (actOf(units[k])?.after && !isGerund(units[k]) && has(u, 'topic') && k === i + 1) return true;
    }
    return false;
  }

  units.forEach((u, index) => {
    const at = u.at[0];
    const w = word(tokens, at);
    const end = Math.max(...u.at);

    if (HARD_STOPS.has(w)) {
      start(at + 1);
      joiner = '';
      return;
    }
    if (JOINERS.has(w)) {
      endTelling();
      if (b.condition && !b.modal && (w === ',' || w === 'then') && b.found.length + b.acts.length > 0 && /^(if|when|whenever|once|in)$/.test(word(tokens, b.from))) {
        startMain(at + 1, b.notBefore);
        joiner = '';
        return;
      }
      joiner = w === ',' && joiner ? joiner : w;
      const listed = b.found.at(-1);
      const inSetting = (w === 'or' || w === 'and' || w === ',') && listed?.setting === true;
      if (w === ')' || (skipping && w !== ',' && w !== 'but' && w !== 'then' && !(isComplete(b) && opens(index + 1)))) return;
      if (b.from === at) return void (b.from = at + 1);
      if (skipping && b.exception && !opens(index + 1)) return;
      if (opens(index + 1)) {
        let k = index + 1;
        while (units[k] && JOINERS.has(word(tokens, units[k].at[0]))) k++;
        const next = units[k];
        const nextWord = word(tokens, next?.at[0] ?? 0);
        const act = next && actOf(next);
        const links = units.slice(index, k).map((x) => word(tokens, x.at[0]));
        const sharesNot =
          b.not < 0 && act !== undefined && !has(next, 'not') && (links.includes('or') || links.includes('nor') || (w === ',' && b.found.length === 0) || (links.includes('and') && act.tag !== 'give' && !['more', 'less', 'fewer', 'new'].includes(nextWord)));
        const { not, turn } = b;
        const acts = b.acts.map((a) => ({ ...a }));
        const folk = b.folk.filter((p) => !p.acted && b.modal && p.unit.at[0] < b.modal.at);
        const modal = b.modal;
        start(at + 1);
        if (sharesNot) b.not = not;
        // "Tax land and not buildings": the same act, turned round.
        const target = units[k + 1];
        if (next && has(next, 'not') && target && has(target, 'topic') && !actOf(target) && !opensWith(target)) [b.turn, b.acts] = [turn, acts];
        if (act && modal && folk.length > 0) {
          b.folk = folk.map((p) => ({ ...p }));
          b.modal = modal;
        }
      } else {
        skipping = false;
        setting = inSetting;
        const next = units[index + 1];
        if (next && isGerund(next) && actOf(next)) b.turn = b.base;
      }
      return;
    }
    joiner = '';
    // "Get lead pipes out of schools": past the "of" is only where.
    if (tail >= 0 && at > tail) [setting, tail] = [true, -1];
    b.to = Math.max(b.to, end);
    if (isCopula(tokens[at]) && !b.condition) b.linked = true;

    const lead = tokens[at - 1];
    if (w === 'half' && lead?.word === 'a' && word(tokens, at - 2) === 'and') return;
    if (has(u, 'ground') && (b.marks.has('ground') || b.found.some((f) => f.topic.effects[0].instrument === 'equal-treatment'))) return;
    if (['because', 'regardless', 'based', 'account', 'matter', 'due', 'whatever'].includes(w) && units.slice(index + 1, index + 5).some((x) => has(x, 'ground'))) {
      b.marks.add('ground');
      addFound(EQUAL, u, b.not * b.turn, b.acts.at(-1)?.act, 1);
      return;
    }
    if (has(u, 'enforce')) {
      b.marks.add('enforce');
      for (const f of b.found) f.aside = true;
      return;
    }

    if (b.condition && !b.modal && b.found.length + b.acts.length + b.folk.length > 0 && at - b.from >= 3) {
      const next = units[index + 1];
      const pronoun = ['you', 'he', 'she', 'they', 'we', 'it', 'nobody'].includes(w);
      const agent = ['city', 'government', 'steward', 'boss', 'owner', 'landlord', 'company', 'council', 'state', 'hospital', 'employer'].includes(w) && next && (actOf(next) || has(next, 'must') || has(next, 'may') || tokens[next.at[0]].stem === 'pay');
      if ((pronoun && /^(if|when|whenever|once)$/.test(word(tokens, b.from))) || agent) {
        startMain(at, b.notBefore);
        if (b.folk.length > 0 && agent) b.folk = b.folk.map((f) => ({ ...f, acted: true, sign: 1 }));
      }
    }

    // A run-on: "ban beer to fund schools", "tax land so that bread is cheap".
    const act = actOf(u);
    const goesTo = has(u, 'aim') && tokens[at].stem === 'go';
    if (goesTo && !tokens.slice(b.from, at).some((t) => t.money || ['money', 'percent', 'revenue', 'profit', 'half', 'fine', 'tax', 'share', 'part', 'cost', 'penny', 'dollar', 'proceeds'].includes(t.stem))) {
      if (b.condition && !b.modal && b.found.length + b.acts.length + b.folk.length > 0) startMain(at, b.notBefore);
      b.acts.push({ act: { turn: 1, force: 65 }, at, used: true });
      return;
    }
    if (goesTo) for (const f of b.found) if (!TAXES.has(f.topic.effects[0].instrument)) f.aside = true;
    if (telling && w === 'to') endTelling();
    if (has(u, 'aim') || (w === 'to' && b.found.some((f) => !f.setting && !f.aside && !f.topic.options.weak) && units[index + 1] && (actOf(units[index + 1]) ?? opensWith(units[index + 1])) && b.acts.length > 0)) {
      start(at, 0.8);
      b.marks.add('aim');
      if (!act) return;
    }
    if (has(u, 'funding')) {
      start(at, 0.5);
      if (!act) return;
    }
    if (has(u, 'swap') && b.found.length > 0) {
      const before = b.not * b.turn;
      start(at, 0.8);
      b.not = -before;
      return;
    }
    if ((w === 'with' || w === 'into') && b.acts.some((a) => /^(replace|swap|turn|convert|change|make)/.test(word(tokens, a.at)))) {
      start(at);
      b.acts.push({ act: { turn: 1, force: 65, tag: 'build' }, at, used: true });
      return;
    }
    if (w === 'notwithstanding') return void (skipping = true);
    if (w === 'there' && isCopula(tokens[at + 1]) && isComplete(b) && b.found.length > 0) start(at);
    if (has(u, 'except')) {
      if (b.found.length + b.acts.length + b.extra.length > 0) {
        b.exception = tokens.slice(at).map((t) => t.word).join(' ');
        b.softer += 0.5;
        skipping = true;
        const spot = units.slice(index).find((x) => has(x, 'place'));
        if (spot) b.marks.add('except');
        return;
      }
      b.condition = true;
      return;
    }
    if (w === 'without' && index > 0 && (has(units[index - 1], 'neutral') || has(units[index - 1], 'people') || ['block', 'house', 'home', 'area', 'school', 'street', 'ward', 'neighborhood', 'building'].includes(lead?.stem ?? ''))) {
      // "Every block without shade" says which blocks.
      skipping = true;
      return;
    }
    if (has(u, 'reason')) {
      if (b.found.length + b.acts.length > 0 && !(w === 'as' || w === 'than' || w === 'like')) skipping = !b.condition || b.modal !== undefined;
      else if (['if', 'when', 'whenever', 'once', 'while'].includes(w)) b.condition = true;
      else if (['after', 'before', 'until', 'during', 'since', 'because'].includes(w)) setting = true;
      if (skipping) return;
    }
    if (w === 'to' && !skipping && b.found.some((f) => !f.setting) && pick(units[index + 1] ?? u, 'topic') && !actOf(units[index + 1] ?? u) && !opensWith(units[index + 1])) {
      // "Sell the land to universities": who receives it, not what is done.
      setting = true;
      return;
    }
    if (skipping) {
      const place = pick(u, 'place');
      if (place && !b.marks.has('except')) b.places.push(place.place);
      return;
    }

    if (has(u, 'louder')) b.louder++;
    if (has(u, 'softer') && !act) b.softer++;
    if (has(u, 'whim') || has(u, 'impossible')) b.whims.push(u);
    for (const s of u.senses) if (['neutral', 'whim', 'impossible', 'cheerful', 'treasure', 'cheat', 'insult', 'greeting'].includes(s.is)) b.marks.add(s.is as Mark);
    if (['who', 'that', 'which', 'whose', 'where'].includes(w) && b.acts.length > 0 && !telling && !b.condition && index > 0 && (units[index - 1].senses.length > 0 || w === 'who')) {
      // Told about, not ruled on, unless the rule is against them: "jail anyone who steals".
      if (b.not * b.turn > 0) telling = { not: b.not, turn: b.turn, acts: b.acts };
      if (telling) b.acts = [...b.acts];
      else b.told = true;
      return;
    }
    if (['who', 'whoever', 'that', 'which', 'whose'].includes(w) && !b.modal && b.acts.length === 0) [b.condition, b.notBefore] = [true, b.not];

    const place = pick(u, 'place');
    if (place) {
      b.places.push(place.place);
      setting = false;
      return;
    }
    if (has(u, 'not')) {
      if (w === 'no' && b.not < 0 && !telling && JOINERS.has(word(tokens, at - 1))) start(at);
      const after = units[index + 1];
      if (w === 'not' && JOINERS.has(word(tokens, at - 1)) && after && has(after, 'setting') && !actOf(after)) return void (skipping = true);
      b.not *= -1;
      if (!act) return;
    }
    if (has(u, 'only')) {
      const next = units[index + 1];
      if (!next || JOINERS.has(word(tokens, next.at[0]))) return void (b.linked = true);
      if (b.found.some((f) => f.unit.at[0] < at && at < Math.max(...f.unit.at)) || word(tokens, at - 1) === 'with') return;
      b.marks.add('only');
      if (b.found.length > 0) {
        // "Beer may only be sold at noon"
        reachBack(b, { turn: -1, force: 50, tag: 'cap' });
        b.passive = -1;
        for (const f of b.found) f.settled = true;
        setting = true;
      } else if (b.modal) b.turn *= -1;
      return;
    }

    if ((has(u, 'must') || has(u, 'may')) && !(act && act.tag !== 'allow')) {
      const may = has(u, 'may');
      if (b.marks.has('only') && !b.modal && !(word(tokens, at + 1) === 'be' && b.folk.length === 0)) {
        // "Only doctors may sell opium": the doctors are the door, the opium is what is behind it.
        for (const f of b.found) f.aside = true;
        b.not *= -1;
        b.acts.push({ act: { turn: 1, force: 55, tag: 'cap' }, at, used: true });
      }
      endTelling();
      // "A person who cannot pay may...": that "not" belongs to the person.
      const helping = ['can', 'could'].includes(w) && word(tokens, at + 1) === 'not';
      if (b.condition && !b.modal && helping) return;
      if (b.condition && !b.modal && b.found.length + b.acts.length + b.folk.length > 0) startMain(at, b.notBefore);
      // "No woman shall be forced to..." is a freedom for her.
      if (b.not < 0 && /^(required|forced|compelled|made|obliged|bound)$/.test(w)) for (const p of b.folk) [p.sign, p.acted] = [1, true];
      if (may && b.modal && at - b.modal.at <= 2) b.modal.may = true;
      b.modal ??= { at, may };
      if (!act || w !== 'allowed') return;
    }

    const topic = pick(u, 'topic');
    const people = pick(u, 'people');
    const previous = units[index - 1];
    const previousWord = previous ? word(tokens, previous.at[0]) : '';
    if (has(u, 'setting') && !act && !topic) {
      const before = previous && pick(previous, 'topic');
      if (before && ['on', 'upon', 'over'].includes(w) && TAXES.has(before.effects[0].instrument)) {
        // "A tax on beer" bears down on beer. "No tax on beer" lets it be.
        b.turn = -Math.sign(before.effects[0].sign) * (b.acts.at(-1)?.act.turn ?? 1);
        b.acts.push({ act: { turn: b.turn > 0 ? 1 : -1, force: 45, tag: 'tax' }, at, used: true });
        return;
      }
      if (w === 'for' && !b.found.some((f) => !f.setting && !f.topic.options.weak)) return;
      setting = !(previous && actOf(previous) !== undefined);
      unnamed = 0;
      return;
    }

    if (act && !act.penalty && !topic && !people && u.at.length === 1 && /ed$/.test(w) && ['a', 'an', 'the', 'one', 'their', 'his', 'her', 'its', 'our', 'my'].includes(word(tokens, at - 1)) && units[index + 1]?.senses.length > 0 && !isCopula(tokens[at + 1])) return;
    // "In the jail": a place, not a sentence passed.
    if (act?.penalty && setting && !/^lose/.test(w)) {
      if (topic) addFound(topic, u, b.not * b.turn, b.acts.at(-1)?.act, 1);
      setting = false;
      return;
    }
    // "Rebuild every house destroyed by the fire": told, not ordered.
    if (act && !act.penalty && !topic && !people && participle(u) && u.at.length === 1 && previous && has(previous, 'topic') && b.acts.some((a) => !a.used && !/^(get|have|want|keep)/.test(word(tokens, a.at))) && units[index + 1]) return;
    if (act?.penalty && isGerund(u)) {
      // "A shooting", "hanging": the thing itself, not a sentence passed.
      if (topic) addFound(topic, u, b.not * b.turn, b.acts.at(-1)?.act, 1);
      return;
    }
    if (act?.penalty && /^lose/.test(w)) skipping = b.found.length + b.folk.length > 0;
    if (topic && b.condition && !b.modal && u.at.length > 1 && /[^s]s$/.test(w) && DEEDS.has(tokens[at].stem) && b.from < at - 2) startMain(at, b.notBefore);
    if (topic && u.at.some((i) => i < end && (DEEDS.has(tokens[i].word) || actWord(tokens[i].stem) || ['run', 'runs', 'own', 'owns', 'vote', 'pay', 'pays'].includes(tokens[i].word)))) b.linked = true;
    const looksPenal = act?.penalty !== undefined;
    if (act && looksPenal && /^(hung|hang|hanging)$/.test(w) && b.folk.length === 0 && !b.marks.has('neutral')) {
      b.acts.push({ act: { turn: 1, force: 65, tag: 'build' }, at, used: true });
      return;
    }
    if (act && looksPenal) {
      let k = index - 1;
      while (k >= 0 && (has(units[k], 'louder') || word(tokens, units[k].at[0]) === 'else')) k--;
      if (k >= 0 && word(tokens, units[k].at[0]) === 'or' && b.found.length + b.acts.length + b.folk.length > 0) {
        b.louder++;
        skipping = true;
        return;
      }
      const described = [...blocks.filter((x) => x.condition), b].some((x) => x.found.some((f) => !f.setting) || x.folk.length > 0 || x.marks.has('whim'));
      const verbal = isCopula(previous && tokens[previous.at[0]]) || b.modal !== undefined || b.condition || blocks.some((x) => x.condition) || ['to', 'will', 'pay', 'pays', 'gets', 'lose', 'loses', 'in', 'means', 'mean', 'equals', 'a'].includes(previousWord);
      const not = b.not;
      if (b.marks.has('enforce') || (b.acts.some((a) => a.used && a.act.tag === 'ban' && !a.act.penalty) && b.found.some((f) => f.settled))) {
        b.louder++;
        return;
      }
      if (b.marks.has('only') && act.penalty === 'hard') {
        // "Only murder shall be punished with death" spares everyone else.
        for (const f of b.found) f.aside = true;
        b.folk = [];
        addFound(HARSH, u, -1, act, 1);
        b.acts.push({ act, at, used: true });
        return;
      }
      if (described && verbal && b.acts.every((a) => a.act.penalty === undefined)) {
        const hadThing = [...blocks.filter((x) => x.condition), b].some((x) => x.found.some((f) => !f.setting));
        reachBack(b, act);
        b.acts.push({ act, at, used: true });
        for (const p of b.folk) p.acted = true;
        if (act.penalty === 'hard') addFound(HARSH, u, not, act, hadThing ? 0.55 : 1);
        return;
      }
      if (act.penalty === 'hard') addFound(HARSH, u, b.not * b.turn, b.acts.at(-1)?.act, 1);
      const following = units[index + 1];
      const falls = b.acts.length === 0 || (following && (has(following, 'people') || has(following, 'neutral') || ['for', 'any', 'all', 'every'].includes(word(tokens, following.at[0]))));
      if (!falls) return;
      b.turn *= act.turn;
      b.base *= act.turn;
      b.acts.push({ act, at, used: true });
      return;
    }

    const adverbs = (i: number): Unit | undefined => {
      const p = units[i];
      return p && (has(p, 'louder') || has(p, 'softer') || has(p, 'not') || ['now', 'hereby', 'also', 'then', 'always', 'a', 'an'].includes(word(tokens, p.at[0]))) ? adverbs(i - 1) : p;
    };
    const verb = adverbs(index - 1);
    const linked = verb !== undefined && isCopula(tokens[verb.at[0]]);
    const isCrime = topic !== undefined && act?.tag === 'ban' && w.startsWith('crime');
    const inner = opensWith(u);
    if (inner && b.acts.length === 0) b.acts.push({ act: { turn: 1, force: Math.max(55, inner.force) }, at, used: true });
    if (isCrime && !linked) {
      const punished = b.found.some((f) => f.topic.effects[0].instrument === 'harsh-punishment');
      if (!punished) addFound(topic, u, b.not * b.turn, b.acts.at(-1)?.act, 1);
      return;
    }
    if (topic && !isCrime && !(w === 'bar' && act && !isCopula(tokens[end + 1]))) {
      addFound(topic, u, b.not * b.turn, b.acts.at(-1)?.act, 1);
      if (!act) return;
    }
    if (people) {
      if (people.people.standing || people.people.group || people.people.shutsOut) {
        const only = b.marks.has('only') && !b.modal;
        const spared = /^(exempt|spare|excuse|forgive)/.test(word(tokens, b.acts.at(-1)?.at ?? -1)) ? -1 : 1;
        b.folk.push({ people: people.people, unit: u, sign: b.not * b.turn * spared, not: b.not, acted: b.acts.length > 0, setting, only });
        if (only && !act) setting = false;
      }
      setting = false;
      if (!act) return;
    }
    if (act && participle(u) && word(tokens, end + 1) === 'by' && /^(them|they|the|their|its|residents|people|neighbors|voters)$/.test(word(tokens, end + 2)) && b.modal?.may) return;
    if (w === 'pay' && at === b.from && !act) b.acts.push({ act: { turn: 1, force: 60, tag: 'give' }, at, used: true });
    if (act && b.marks.has('only') && !b.modal && /^(get|gets|receive|receives|keep|keeps)$/.test(w) && b.acts.length === 0 && at > b.from + 1) {
      // "Only men with land get a vote"
      for (const f of b.found) f.aside = true;
      b.not *= -1;
      b.modal = { at, may: true };
      b.acts.push({ act: { turn: 1, force: 55, tag: 'cap' }, at, used: true });
      return;
    }
    if (act) {
      const passive = !b.told && linked && (participle(u) || act.after === true || ['illegal', 'legal', 'free', 'cheap'].includes(w));
      const used = passive && reachBack(b, act);
      if (used && b.condition && !b.modal) b.condition = false;
      if (act.tag === 'give' && /^(gets?|receives?)$/.test(w) && !b.modal && b.condition === false && b.marks.has('neutral')) {
        // "Anyone evicted gets six months' rent": the payment stands against the harm.
        for (const f of b.found) if (f.topic.effects[0].sign < 0 && !f.setting && !f.settled) [f.sign, f.settled] = [-f.sign, true];
      }
      b.turn *= act.turn;
      if (!isGerund(u)) b.base *= act.turn;
      b.acts.push({ act, at, used: used || b.told });
      setting = false;
      tail = u.at.length > 1 && end - at >= u.at.length && ['of', 'from'].includes(word(tokens, end)) ? end : -1;
      return;
    }
    if (setting && u.senses.length === 0 && ++unnamed > 3 && tokens[at].value === undefined && !['of', 'yards', 'feet', 'miles', 'mile', 'blocks', 'block', 'the', 'a', 'an', 'our', 'their', 'his', 'her', 'its', 'my', 'your', 'every', 'this'].includes(w)) setting = false;
  });

  function addFound(topic: Topic, unit: Unit, sign: number, act: Act | undefined, weight: number): void {
    // A thing named before the verb is only the subject once the verb has its own object.
    if (b.modal && !setting && !topic.options.weak)
      for (const f of b.found) if (f.unit.at[0] < b.modal.at && !f.settled && f.topic !== EQUAL) f.aside = true;
    const twin = b.found.at(-1);
    // "Smallpox inoculation", "rat control": the last word is the thing itself.
    if (twin && Math.max(...twin.unit.at) + 1 === unit.at[0] && twin.topic.effects[0].instrument === topic.effects[0].instrument && twin.topic.effects[0].sign !== topic.effects[0].sign) b.found.pop();
    if (word(tokens, unit.at[0]) === 'without' && b.not > 0) sign = 1;
    const harmed = units[units.indexOf(unit) - 1];
    if (act?.tag === 'give' && topic.effects[0].sign < 0 && sign > 0 && participle(unit) && harmed && (has(harmed, 'neutral') || has(harmed, 'people'))) sign = -1;
    const where = setting && PLACELIKE.has(topic.effects[0].instrument);
    b.found.push({ topic, unit, sign, not: b.not, act, setting: where, aside: telling !== undefined, settled: false, weight, name: word(tokens, unit.at[0]) });
    // "On Eagles game days": the setting runs on through words that touch.
    setting = where && has(units[units.indexOf(unit) + 1] ?? unit, 'topic') && units[units.indexOf(unit) + 1] !== undefined;
  }

  start(tokens.length);
  return blocks.filter((x) => x.to >= x.from);
}

/** Hours and pay given as numbers: "no more than 8 hours a day", "$15 an hour". */
function readNumbers(tokens: readonly Token[], blocks: Block[]): void {
  const blockAt = (i: number) => blocks.find((b) => i >= b.from && i <= b.to) ?? blocks[0];
  tokens.forEach((token, i) => {
    if (token.value === undefined || !blocks[0]) return;
    const b = blockAt(i);
    const near = tokens.slice(i + 1, i + 7).map((t) => t.stem);
    const all = tokens.map((t) => t.stem);
    const working = all.some((s) => ['work', 'labor', 'shift', 'worker', 'workday', 'toil', 'laborer', 'job'].includes(s));
    const unit = { at: [i], senses: [] };
    const age = agesAt(tokens, i);
    if (age && !b.folk.some((p) => p.people.group === age)) {
      b.folk.push({ people: age === 'elders' ? { group: age, standing: 'family-support' } : { group: age }, unit, sign: b.not * b.turn, not: b.not, acted: b.acts.some((a) => a.at < i), setting: false, only: false });
      return;
    }
    const put = (topic: Topic, sign: number, force: number) => {
      const same = b.found.filter((f) => f.topic.effects.some((e) => e.instrument === topic.effects[0].instrument) || f.topic.effects[0].instrument === 'shorter-hours');
      b.found = b.found.filter((f) => !same.includes(f));
      b.found.push({ topic, unit, sign, not: b.not, act: { turn: sign > 0 ? 1 : -1, force }, setting: false, aside: false, settled: true, weight: 1, name: '' });
    };
    const floor = b.acts.some((a) => a.act.tag === 'require');
    const cap = b.acts.some((a) => a.act.tag === 'cap') || b.not < 0;
    if (near[0] === 'hour' && !token.money && (working || near.slice(1, 4).includes('day') || near.slice(1, 4).includes('week')) && !all.some((s) => ['notic', 'open', 'warn', 'boil', 'curfew'].includes(s))) {
      const perWeek = near.slice(1, 4).includes('week');
      const short = perWeek ? token.value <= 48 : token.value <= 10;
      if (token.value >= 3) put(HOURS, cap ? 1 : short ? (floor && token.value > 8 && !perWeek ? -1 : 1) : -1, 65);
      return;
    }
    if (near[0] === 'day' && (near.slice(1, 5).includes('week') || near.slice(1, 3).includes('weekend')) && !token.money && token.value <= 7) {
      if (working || near.includes('week')) put(HOURS, cap || token.value <= 5 ? 1 : -1, 65);
      return;
    }
    const money = token.money || ['dollar', 'cent', 'pound', 'shilling', 'penny', 'penc'].includes(near[0]);
    const per = near.slice(0, 3).findIndex((s) => ['hour', 'hourly', 'day', 'daily', 'week', 'weekly', 'month', 'year'].includes(s));
    if (money && per >= 0 && !near.slice(0, per).some((s) => s === 'over' || s === '#') && all.some((s) => ['wage', 'pay', 'work', 'worker', 'laborer', 'earn', 'hour', 'salary', 'boss', 'minimum'].includes(s)) && !all.some((s) => ['rent', 'fin', 'fee', 'child', 'pension', 'every family', 'tax'].includes(s))) {
      const lid = b.acts.some((a) => a.act.tag === 'cap') || (b.not < 0 && !all.includes('less') && !all.includes('under') && !all.includes('below'));
      put(PAY, lid ? -1 : 1, 65);
    }
  });
}

/** "Under 14", "over 65", "16 year olds". */
function agesAt(tokens: readonly Token[], i: number): 'children' | 'elders' | undefined {
  const { value = 0, money } = tokens[i];
  const [before, next, then] = [word(tokens, i - 1), tokens[i + 1]?.stem ?? '', word(tokens, i + 2)];
  if (money || ['hour', 'percent', 'dollar', 'pound', 'mile', 'feet', 'foot', 'story', 'floor', 'day', 'week', 'cent', 'people', 'time'].includes(next)) return undefined;
  const aged = next === 'year' && /^old/.test(then);
  if ((['under', 'below'].includes(before) || (before === 'than' && word(tokens, i - 2) === 'younger') || aged) && value >= 3 && value <= 21) return 'children';
  if ((['over', 'above', 'past'].includes(before) || (before === 'than' && word(tokens, i - 2) === 'older') || aged || (next === 'and' && /^(over|older|up)$/.test(then))) && value >= 50 && value <= 110) return 'elders';
  return undefined;
}

const PAID_TAX = parseEffects('general-tax+');
const CHILD_WORK = parseEffects('child-labor-ban-');

interface Verdict {
  vague?: boolean;
  /** Only a setting or a description was named, so anything clearer elsewhere wins. */
  faint?: boolean;
  effect: Effect;
  sign: number;
  force: number;
  block: Block;
  /** The clearest thing it came from, for the title. */
  found?: Found;
  rank: number;
}

/** Decides which things named in a block the law is really about, and scores each. */
function judge(block: Block): Verdict[] {
  const out: Verdict[] = [];
  const live = block.found;
  let chosen = live.filter((f) => !f.setting && !f.aside && !f.topic.options.weak && !f.topic.options.vague);
  let faint = 1;
  if (chosen.length === 0) chosen = live.filter((f) => !f.setting && !f.aside && f.topic.options.weak && f.topic.options.goods);
  if (chosen.length === 0) chosen = live.filter((f) => !f.setting && !f.aside && f.topic.options.weak);
  if (chosen.length === 0) chosen = live.filter((f) => !f.setting && !f.aside);
  if (chosen.length === 0 && !block.folk.some((p) => !p.setting && p.people.standing && PROTECTED.has(p.people.standing))) {
    chosen = live.filter((f) => !f.topic.options.vague);
    faint = 0.7;
  }
  if (chosen.some((f) => f.topic === EQUAL || /^(separate|segregat|integrat|desegregat|same|equal|discriminat)/.test(f.name))) chosen = chosen.filter((f) => !BACKDROPS.has(f.topic.effects[0].instrument));
  // "Streetcars may refuse colored riders" is about the riders.
  const { modal } = block;
  if (modal && block.turn < 0 && chosen.every((f) => f.unit.at[0] < modal.at) && block.folk.some((p) => p.people.standing && PROTECTED.has(p.people.standing) && p.unit.at[0] > modal.at)) chosen = [];
  const child = block.folk.some((p) => p.people.group === 'children');
  const sold = live.find((f) => f.name === 'sell' || f.name === 'sold' || f.name === 'selling');
  if (sold && chosen.length > 0 && chosen.every((f) => f.topic.options.goods) && !block.acts.some((a) => a.act.tag === 'cap' || a.act.tag === 'cheap')) chosen = [sold];
  const lastAct = block.acts.at(-1)?.act;
  const volume = (block.louder > 0 ? 12 : 0) - (block.softer >= 1 ? 25 : block.softer > 0 ? 12 : 0);
  const base = (act?: Act) => (act ?? lastAct)?.force ?? (block.modal && !block.modal.may ? 65 : 55);

  for (const f of chosen) {
    let effects = f.topic.effects;
    let sign = f.sign;
    // Rats, filth and fever: with no verb to say otherwise, a law is against them.
    if (f.topic.options.ill && sign > 0 && !f.act && !DEEDS.has(f.name) && !(block.modal?.may && f.unit.at[0] > block.modal.at)) sign = -1;
    const tag = f.act?.tag;
    const instead = tag && f.topic.by[tag];
    if (tag && instead && sign === f.act?.turn) {
      effects = instead;
      sign = 1;
    }
    if (tag === 'tax' && effects[0].instrument === 'fair-pay') [effects, sign] = [PAID_TAX, 1];
    if (child && effects[0].instrument === 'shorter-hours' && sign * effects[0].sign < 0) [effects, sign] = [CHILD_WORK, 1];
    effects.forEach((effect, i) => {
      out.push({ vague: f.topic.options.vague === true, faint: faint < 1, effect, sign: sign * effect.sign, force: (base(f.act) + volume) * effect.weight * f.weight * faint * block.weight, block, found: i === 0 ? f : undefined, rank: i });
    });
  }
  for (const { effect, force } of block.extra) out.push({ effect, sign: effect.sign, force: (force + volume) * effect.weight, block, rank: 1 });

  const about = new Set(out.map((v) => v.effect.instrument));
  const equality = out.find((v) => v.effect.instrument === 'equal-treatment');
  for (const p of block.folk) {
    const { standing, shutsOut, opposite } = p.people;
    if (shutsOut && p.only) {
      out.push({ effect: { instrument: shutsOut, sign: -1, weight: 1 }, sign: block.not * -1 > 0 ? -1 : 1, force: 75, block, rank: 0 });
      continue;
    }
    if (!standing || p.setting) continue;
    const guarded = PROTECTED.has(standing);
    if (standing === 'poor-relief' && block.not < 0 && !p.acted && chosen.some((f) => f.sign < 0 && f.topic.effects[0].sign > 0) && !about.has('equal-treatment')) {
      out.push({ effect: { instrument: 'equal-treatment', sign: -1, weight: 1 }, sign: -1, force: 60, block, rank: 0 });
      continue;
    }
    if (about.has(standing) || (!guarded && (chosen.length > 0 || block.folk.some((q) => q.people.standing && PROTECTED.has(q.people.standing))))) continue;
    const subject = !p.acted || (block.modal !== undefined && p.unit.at[0] < block.modal.at);
    let sign = p.sign;
    if (p.only) sign = 1;
    else if (equality && !equality.found?.topic.options.vague) sign = equality.sign;
    else if (subject && !p.acted) {
      const goods = chosen.find((f) => f.unit.at[0] > p.unit.at[0]);
      const good = goods ? goods.topic.effects[0].sign * (BURDENS.has(goods.topic.effects[0].instrument) ? -1 : 1) : 1;
      const later = block.acts.filter((a) => a.at > p.unit.at[0] && !a.used);
      const acts = goods ? (block.not * goods.sign) : later.reduce((n, a) => n * a.act.turn, 1);
      sign = block.not * acts * good;
      if (goods?.topic.options.goods || goods?.topic.effects[0].instrument === 'temperance' || goods?.topic.effects[0].instrument === 'weapon-limits') sign = block.not * acts;
      if (block.modal && !block.modal.may && later.length === 0 && !goods && block.not > 0) sign = -1;
    }
    if (sign === 0) continue;
    const force = (base() + volume) * (chosen.length > 0 && !guarded ? GROUP_ONLY_ALONE : 1) * block.weight;
    out.push({ effect: { instrument: standing, sign: 1, weight: 1 }, sign: sign * (opposite ? -1 : 1), force, block, rank: chosen.length > 0 && !(guarded && sign < 0) ? 1 : 0 });
    about.add(standing);
  }
  if (out.length === 0) {
    const shut = block.acts.some((a) => a.act.tag === 'ban') || block.acts.length === 0 ? block.folk.find((p) => p.people.shutsOut && p.sign < 0) : undefined;
    if (shut) out.push({ effect: { instrument: 'equal-treatment', sign: -1, weight: 1 }, sign: -1, force: 60, block, rank: 0 });
  }
  return out;
}

const isYear = (t: Token | undefined) => t?.value !== undefined && !t.money && /^\d{4}$/.test(t.word) && t.value >= 1600 && t.value <= 2200;

/** "From 1750", "until 1800", "for five years". */
function readDates(tokens: readonly Token[], year: number): { startsYear?: number; endsYear?: number } {
  let startsYear: number | undefined;
  let endsYear: number | undefined;
  tokens.forEach((t, i) => {
    const before = [word(tokens, i - 1), word(tokens, i - 2)];
    if (isYear(t)) {
      if (['until', 'till', 'til', 'through', 'to'].includes(before[0])) endsYear = t.value;
      else if (['from', 'starting', 'beginning', 'after', 'in', 'by', 'since', 'of', 'before'].includes(before[0])) startsYear = t.value;
      return;
    }
    const count = t.value ?? (['a', 'one'].includes(t.word) ? 1 : undefined);
    const span = ({ year: 1, decade: 10, century: 100, generation: 25 } as Record<string, number>)[tokens[i + 1]?.stem ?? ''];
    const serving = tokens.slice(Math.max(0, i - 6), i).some((x) => ['prison', 'jail', 'serve', 'sentence', 'banish', 'exile', 'old', 'over', 'under', 'lock', 'limit', 'more', 'empty', 'vacant', 'live', 'here', 'work', 'idle', 'resident', 'since'].includes(x.stem));
    if (count !== undefined && span && before[0] === 'for' && !serving && !['old', 'of'].includes(word(tokens, i + 2))) endsYear = (startsYear ?? year) + Math.round(count * span);
    if (count !== undefined && span && ['in', 'after'].includes(before[0]) && i === tokens.length - 2) startsYear = year + Math.round(count * span);
  });
  return { ...(startsYear !== undefined ? { startsYear } : {}), ...(endsYear !== undefined ? { endsYear } : {}) };
}

const DISTRICTS: readonly DistrictId[] = [
  'old-city', 'center-square', 'southwark', 'moyamensing', 'northern-liberties', 'kensington', 'spring-garden', 'germantown', 'frankford', 'manayunk', 'west-philly', 'passyunk',
];

function whereOf(block: Block, tokens: readonly Token[]): LawPlace | undefined {
  if (block.marks.has('except')) {
    const out = findUnits(tokens.slice(block.from)).flatMap((u) => pick(u, 'place')?.place ?? []).filter((p): p is DistrictId => DISTRICTS.includes(p as DistrictId));
    if (out.length > 0) return DISTRICTS.filter((d) => !out.includes(d));
  }
  const named = block.places.filter((p): p is DistrictId[] => Array.isArray(p)).flat();
  if (named.length > 0) return DISTRICTS.filter((d) => named.includes(d));
  return block.places[0];
}

function whoOf(block: Block): LawGroup[] | undefined {
  const groups = block.folk.filter((p) => !(p.people.shutsOut && !p.only && !p.people.standing)).flatMap((p) => p.people.group ?? []);
  return groups.length > 0 ? [...new Set(groups)] : undefined;
}

const PLACE_NAMES: Record<string, string> = {
  core: 'downtown', outer: 'on the outskirts', river: 'by the river', poorest: 'in the poorest wards',
  'old-city': 'in Old City', 'center-square': 'in Center Square', southwark: 'in Southwark', moyamensing: 'in Moyamensing', 'northern-liberties': 'in Northern Liberties',
  kensington: 'in Kensington', 'spring-garden': 'in Spring Garden', germantown: 'in Germantown', frankford: 'in Frankford', manayunk: 'in Manayunk', 'west-philly': 'in West Philly', passyunk: 'in Passyunk',
};

const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Two to five words fit to print on a statute book. */
function titleOf(tokens: readonly Token[], text: string, lead: Verdict | undefined, where: LawPlace | undefined, mended: boolean): string {
  const words = tokens.filter((t) => /[\p{L}\p{N}]/u.test(t.word));
  if (words.length >= 2 && words.length <= 5) {
    const plain = mended || text === text.toUpperCase() ? words.map((t) => t.word).join(' ') : text.trim().replace(/\s+/g, ' ').replace(/[\s.!?,;:]+$/u, '');
    if (plain.length <= 40) return sentenceCase(plain);
  }
  if (!lead) return 'A curious custom';
  const place = where === undefined ? undefined : typeof where === 'string' ? PLACE_NAMES[where] : where.length === 1 ? PLACE_NAMES[where[0]] : undefined;
  const fit = (title: string) => (place && `${title} ${place}`.split(' ').length <= 6 ? `${title} ${place}` : title);
  const { block, found } = lead;
  const act = block.acts.at(-1)?.act;
  if (found && block.acts.length === 1 && block.not > 0 && act?.title && act.title !== 'Required:' && !found.settled && found.unit.at[0] > block.acts[0].at) {
    const span = tokens.slice(found.unit.at[0], Math.max(...found.unit.at) + 1).map((t) => t.word);
    const thing = span.join(' ');
    if (span.length <= 3 && found.unit.at[0] !== block.acts[0].at && thing.length > 2) return fit(`${act.title} ${thing}`);
  }
  if (lead.effect.instrument !== 'symbol') return fit(TITLES[lead.effect.instrument][lead.sign > 0 ? 0 : 1]);
  return TITLES.symbol[lead.sign > 0 ? 0 : 1];
}

function choose(list: readonly string[], text: string): string {
  let sum = 0;
  for (const ch of text) sum = (sum * 31 + (ch.codePointAt(0) ?? 0)) % 9973;
  return list[sum % list.length];
}

const notALaw = (text: string, kind: keyof typeof REPLIES): LawReading => ({
  title: 'Not a law', kind: 'not-a-law', clauses: [], cannot: [], reply: choose(REPLIES[kind], text), reader: 'clerk',
});

function stripLeadIn(text: string): string {
  let rest = text;
  for (let i = 0; i < 4; i++) {
    const next = rest.replace(LEAD_IN, '');
    if (next === rest || next.trim().length < 3) break;
    rest = next;
  }
  return rest;
}

const QUESTION = /^\s*(why|who|whom|whose|when|where|how|what|which|is|are|am|was|were|do|does|did|will|would|have|has|can|could|should)\b/i;
const PLAIN_QUESTION = /^\s*(why|what|whats|what's|how (do|does|did|many|much|old|big|come|is|are)|who (is|was|are|were)|when (is|was|did|does|do)|where (is|was|are|do)|do you|does|did|can i|can you|is it|is there|is this|are you|are there|should i)\b/i;

/** Reads any sentence as a law. Pure and instant: no model, no network, no chance. */
export function readLaw(text: string, { year, state, sense }: ClerkContext): LawReading {
  const whole = text.slice(0, 1200).trim();
  if (!/[\p{L}\p{N}]/u.test(whole)) return notALaw(whole, whole ? 'gibberish' : 'empty');

  const offset = whole.length - stripLeadIn(whole).length;
  const raw = tokenize(whole.slice(offset)).map((t) => ({ ...t, start: t.start + offset, end: t.end + offset }));
  const strange = raw.filter((t) => !isKnown(t) && !t.name);
  const tokens = mend(raw);
  const lost = tokens.filter((t) => !isKnown(t) && !t.name);
  const spoken = tokens.filter((t) => /[\p{L}\p{N}]/u.test(t.word));

  const sentences: Token[][] = [[]];
  tokens.forEach((t, i) => {
    if (/^[.!?\n]$/.test(t.word)) sentences.push([]);
    else sentences.at(-1)?.push(tokens[i]);
  });

  const read = sentences
    .filter((s) => s.length > 0)
    .map((s) => {
      const blocks = readSentence(s);
      readNumbers(s, blocks);
      return { tokens: s, blocks, dates: readDates(s, year) };
    });
  const blocks = read.flatMap((r) => r.blocks);
  const marks = new Set(blocks.flatMap((b) => [...b.marks]));
  const verdicts = read.flatMap(({ tokens: own, blocks: list, dates }) =>
    list.flatMap((b) => {
      const all = judge(b);
      // "If a worker is hurt, the employer pays": the condition only matters if nothing else does.
      const quiet = b.condition && !b.modal && b.acts.every((a) => !a.act.penalty) && list.some((x) => x !== b && x.found.length > 0 && !x.condition);
      return (quiet ? [] : all).map((v) => ({ ...v, tokens: own, dates }));
    }),
  );
  const clear = verdicts.some((v) => !v.faint && !v.vague) ? verdicts.filter((v) => !v.faint) : verdicts;
  const plain = clear.filter((v) => !v.vague);
  const firm = plain.length > 0 ? plain : verdicts;
  const ruled = blocks.some((b) => b.acts.length > 0 || b.modal !== undefined || b.not < 0 || b.marks.has('only'));
  const solid = plain.some((v) => v.found && !v.found.topic.options.weak && !v.found.setting);

  const wordsOf = (b: Block, own: readonly Token[]) => whole.slice(own[b.from]?.start ?? 0, own[Math.min(b.to, own.length - 1)]?.end ?? whole.length);
  const settle = (force: number) => Math.min(100, Math.max(10, Math.round(force / 5) * 5));

  if (sense) {
    const own = readLaw(text, { year, state });
    if (sense.rules.length === 0) return own.kind === 'not-a-law' ? own : notALaw(whole, marks.has('insult') ? 'insult' : marks.has('treasure') ? 'treasure' : /\?\s*$/.test(whole) ? 'question' : 'remark');
    const parts = read.flatMap(({ tokens: near, blocks: list, dates }) => list.map((b) => ({ b, near, dates, rules: judge(b).map((v) => v.effect.instrument) })));
    const places = new Map(parts.map(({ b, near }) => whereOf(b, near)).filter((p) => p !== undefined).map((p) => [String(p), p]));
    const everywhere = places.size === 1 ? [...places.values()][0] : undefined;
    const dated = read.find((r) => Object.keys(r.dates).length > 0)?.dates ?? {};
    const clauses = sense.rules.map(({ instrument, push, who }): LawClause => {
      const part = parts.find((p) => p.rules.includes(instrument));
      const where = (part && whereOf(part.b, part.near)) ?? everywhere;
      const words = part && parts.length > 1 ? wordsOf(part.b, part.near) : whole;
      return { instrument, push: Math.sign(push) * settle(Math.abs(push)), ...(who.length > 0 ? { who } : {}), ...(where ? { where } : {}), ...(part?.dates ?? dated), words };
    });
    const [main] = clauses;
    const symbolic = clauses.every((c) => c.instrument === 'symbol');
    const lead = firm.find((v) => v.effect.instrument === main.instrument && v.sign === Math.sign(main.push));
    const named = titleOf(lead?.tokens ?? tokens, whole.slice(offset), lead, main.where, strange.length > 0);
    const title = named === 'A curious custom' ? TITLES[main.instrument][main.push > 0 ? 0 : 1] : named;
    const notes = own.cannot.filter((note) => !/^(The clerk knows no machinery|That was broad|This is a custom|Nature has not)/.test(note));
    if (symbolic) notes.unshift(marks.has('impossible') ? 'Nature has not agreed to this. The city can only post the notice.' : 'This is a custom. It changes the mood of the street, not the price of bread.');
    return normalizeReading({ title, kind: 'law', clauses, cannot: notes, reader: 'clerk' }) ?? own;
  }

  if (marks.has('cheat') && !solid) return notALaw(whole, 'cheat');
  if (marks.has('treasure') && !solid) return notALaw(whole, 'treasure');
  if (marks.has('insult') && !solid) return notALaw(whole, 'insult');
  const asks = /\?\s*$/.test(whole) || PLAIN_QUESTION.test(whole);
  if (asks && QUESTION.test(whole.slice(offset)) && !/^\s*(what if|how about|what about|can we|could we|should we)/i.test(whole)) return notALaw(whole, 'question');
  if (marks.has('greeting') && spoken.length <= 3 && verdicts.length === 0) return notALaw(whole, 'greeting');
  if (lost.length > 0 && lost.length >= spoken.length * 0.5 && !solid) return notALaw(whole, 'gibberish');
  const whimsical = blocks.filter((b) => b.marks.has('whim') || b.marks.has('impossible'));
  if (verdicts.length === 0 && whimsical.length === 0 && !ruled) return notALaw(whole, spoken.length < 3 ? 'tooShort' : 'remark');
  const remark = /^\s*(my|he|she)\b/i.test(whole) || /^\s*i(?:'m)? (had|am|was|like|love|hate|went|saw|feel|got|have|live|grew|miss|know|once|really|just)\b/i.test(whole);
  if (remark && offset === 0 && !blocks.some((b) => b.modal) && !plain.some((v) => v.effect.instrument === 'steward-power')) return notALaw(whole, 'remark');
  if (!ruled && offset === 0 && (/^\s*(i|my|he|she|you)\b/i.test(whole) || (!solid && /^\s*(it|this|we|the)\b/i.test(whole) && / (is|was|were|are) /i.test(whole)))) return notALaw(whole, 'remark');

  const cannot: string[] = [];
  const clauses: (LawClause & { rank: number })[] = [];
  const put = (clause: LawClause, rank: number) => {
    const same = clauses.find((c) => c.instrument === clause.instrument);
    if (!same) clauses.push({ ...clause, rank });
    else if (Math.sign(clause.push) === Math.sign(same.push) ? Math.abs(clause.push) > Math.abs(same.push) : rank < same.rank) Object.assign(same, { ...clause, rank });
  };

  const beasts = blocks.find((b) => b.found.some((f) => f.aside && f.topic.effects[0].instrument === 'animals') && b.found.some((f) => !f.aside && HUMAN_AFFAIRS.has(f.topic.effects[0].instrument)));
  if (beasts) whimsical.unshift(beasts);
  const strongest = whimsical[0];
  const swallowed = (v: { found?: Found }) => v.found !== undefined && strongest?.whims.some((w) => w.at[0] <= (v.found?.unit.at[0] ?? 0) && Math.max(...w.at) >= Math.max(...(v.found?.unit.at ?? [0])));
  const whimWins = whimsical.length > 0 && (beasts !== undefined || !firm.some((v) => !v.found && v.rank === 0 && !v.faint)) && !firm.some((v) => v.found && v.block !== beasts && !swallowed(v) && !['animals', 'moral-codes', 'festivals', 'arts', 'steward-power', 'streets', 'parks'].includes(v.effect.instrument) && !v.found.setting && !v.found.topic.options.weak);
  if (!whimWins)
    for (const v of firm) {
      const where = whereOf(v.block, v.tokens);
      const who = whoOf(v.block);
      put(
        { instrument: v.effect.instrument, push: v.sign * settle(v.force), ...(who ? { who } : {}), ...(where ? { where } : {}), ...v.dates, words: wordsOf(v.block, v.tokens) },
        v.rank,
      );
    }
  const apart = whimsical.find((b) => b.found.length === 0 && b.folk.length === 0 && blocks.length > 1);
  if (whimWins || (apart && !apart.marks.has('cheerful'))) {
    const { tokens: own } = read.find((r) => r.blocks.includes(whimsical[0])) ?? read[0];
    const b = whimsical[0];
    const cheerful = b.marks.has('cheerful') || (b.modal?.may ?? false) || b.acts.some((a) => a.act.tag === 'allow' || a.act.tag === 'give');
    const taken = b.not * b.turn < 0;
    const sign = taken ? 1 : cheerful ? -1 : 1;
    const where = whereOf(b, own);
    const who = whoOf(b);
    put({ instrument: 'symbol', push: sign * settle((whimWins ? 45 : 25) + (b.louder > 0 ? 10 : 0)), ...(who ? { who } : {}), ...(where ? { where } : {}), words: wordsOf(b, own) }, whimWins ? 0 : 2);
  }
  if (clauses.length === 0) {
    const b = blocks[0];
    const softer = b.modal?.may === true || b.acts.some((a) => a.act.tag === 'allow' || a.act.tag === 'give');
    put({ instrument: 'symbol', push: softer && b.not > 0 ? -30 : 40, words: whole }, 0);
    cannot.push('The clerk knows no machinery for this, so it goes in the book as a custom.');
  }

  // Say what was guessed, set aside, or not yet in the world.
  const onlyVague = plain.length === 0 && verdicts.length > 0 && !whimWins;
  const guess = [...new Set(firm.map((v) => TITLES[v.effect.instrument][v.sign > 0 ? 0 : 1].toLowerCase()))].slice(0, 2);
  if (onlyVague) cannot.unshift(`That was broad, so the clerk guessed at ${guess.join(' and ')}.`);
  const exception = blocks.find((b) => b.exception && !b.marks.has('except'))?.exception;
  if (exception) cannot.push(`The city cannot sort out "${exception.slice(0, 60)}" case by case, so the rule goes a little easier.`);
  if (marks.has('impossible') && whimWins) cannot.push('Nature has not agreed to this. The city can only post the notice.');
  else if (whimWins) cannot.push('This is a custom. It changes the mood of the street, not the price of bread.');
  for (const line of eraNotes(tokens, year)) cannot.push(line);
  for (const line of placeNotes(clauses, state)) cannot.push(line);

  clauses.sort((a, b) => a.rank - b.rank);
  const kept = clauses.slice(0, 5);
  const lead = kept[0].instrument === 'symbol' ? undefined : firm.find((v) => v.effect.instrument === kept[0].instrument);
  const symbolic = kept.every((c) => c.instrument === 'symbol');
  const title = symbolic
    ? titleOf(tokens, whole.slice(offset), undefined, undefined, strange.length > 0)
    : titleOf(lead?.tokens ?? tokens, whole.slice(offset), lead, kept[0].where, strange.length > 0);
  const reading: LawReading = {
    title: symbolic && title === 'A curious custom' ? TITLES.symbol[kept[0].push > 0 ? 0 : 1] : title,
    kind: symbolic ? 'symbolic' : 'law',
    clauses: kept.map(({ rank: _rank, ...clause }) => clause),
    cannot: cannot.slice(0, 3),
    reader: 'clerk',
  };
  return normalizeReading(reading) ?? notALaw(whole, 'gibberish');
}

function eraNotes(tokens: readonly Token[], year: number): string[] {
  for (const { name, first, last } of findEras(tokens)) {
    if (year < first) return [`There is no such thing as "${name}" in ${year} yet. The rule will wait in the book until there is.`];
    if (last !== undefined && year > last) return [`Slavery was ended by law in ${last}, so in ${year} this rule mostly stands guard.`];
  }
  return [];
}

function placeNotes(clauses: readonly LawClause[], state: ClerkContext['state']): string[] {
  const named = clauses.flatMap((c) => (Array.isArray(c.where) ? c.where : []));
  const empty = [...new Set(named)].filter((id) => state?.districts[id]?.settled === false);
  return empty.length > 0 && empty.length < 4 ? [`${empty.map((id) => state?.districts[id].name).join(' and ')} is not settled yet, so the rule waits there.`] : [];
}
