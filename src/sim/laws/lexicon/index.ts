import type { InstrumentId, LawPlace } from '../types';
import { ACTS, AIMS, type Act, BREACHES, EXCEPTIONS, FUNDING, GROUNDS, LOUDER, MAY, MUST, NEGATIONS, ONLY, REASONS, SOFTER, SWAPS } from './acts';
import { CHEATS, CHEERFUL, GREETINGS, IMPOSSIBLE, INSULTS, TREASURE, WHIMS } from './customs';
import { ERAS, NEUTRAL_PEOPLE, PEOPLE, type People, PLACES, SETTINGS } from './people';
import { type Token, editDistance, stem, tokenize } from './text';
import { TOPICS, type TopicOptions, VAGUE } from './topics';
import { IRREGULAR, PLAIN_WORDS } from './words';

export interface Effect {
  instrument: InstrumentId;
  sign: 1 | -1;
  weight: number;
}

export type Sense =
  | { is: 'topic'; effects: Effect[]; by: Partial<Record<string, Effect[]>>; options: TopicOptions }
  | { is: 'act'; act: Act }
  | { is: 'people'; people: People }
  | { is: 'place'; place: LawPlace }
  | { is: Mark };

export type Mark =
  | 'neutral' | 'ground' | 'enforce' | 'not' | 'only' | 'except' | 'reason' | 'aim' | 'funding' | 'swap' | 'must' | 'may' | 'setting'
  | 'louder' | 'softer' | 'whim' | 'impossible' | 'cheerful' | 'treasure' | 'cheat' | 'insult' | 'greeting';

/** One phrase found in the text, with everything it could mean. `at` lists the tokens it used. */
export interface Unit {
  at: number[];
  senses: Sense[];
}

interface Pattern {
  parts: string[];
  /** Parts that are words, not gaps. */
  size: number;
  gaps: number;
  senses: Sense[];
}

const MAX_GAP = 5;
/** Little words a phrase may skip over for nothing: "sweep the streets" is "sweep street". */
const ARTICLES = new Set(['the', 'a', 'an']);
const SKIP = new Set(['the', 'a', 'an', 'my', 'your', 'our', 'their', 'his', 'her', 'its', 'this', 'that', 'these', 'those', 'any', 'all', 'every', 'each']);
const OWNERS = new Set(['my', 'your', 'our', 'their', 'his', 'her', 'its']);
const STOPS = new Set(['.', '!', '?', ';', ':', '\n', ',', '(', ')', '—', '–', 'and', 'but', 'or']);

export function parseEffects(text: string): Effect[] {
  return text.split(' ').map((part) => {
    const [, instrument, sign, weight] = part.match(/^([a-z-]+)([+-])(?::(\d+))?$/) ?? [];
    if (!instrument) throw new Error(`Bad effect: ${part}`);
    return { instrument: instrument as InstrumentId, sign: sign === '+' ? 1 : -1, weight: Number(weight ?? 100) / 100 };
  });
}

const patterns = new Map<string, Pattern>();
/** First word of each phrase to its phrases, longest first. */
const byFirst = new Map<string, Pattern[]>();
const stems = new Set<string>();
/** First letter and length to the words that share them. */
const spellings = new Map<string, Set<string>>();
/** Words the lexicon can use; a misspelling leans toward these. */
const useful = new Set<string>();

function learnSpelling(word: string, matters: boolean): void {
  stems.add(stem(word));
  if (matters) useful.add(word);
  const key = word[0] + word.length;
  if (!spellings.has(key)) spellings.set(key, new Set());
  spellings.get(key)?.add(word);
}

const splitList = (list: string) => list.split(',').map((phrase) => phrase.trim()).filter(Boolean);

function learn(list: string, sense: Sense): void {
  for (const phrase of splitList(list)) {
    const parts: string[] = [];
    for (const piece of phrase.split(/\s+/)) {
      if (piece === '~' || piece === '#') parts.push(piece);
      else
        for (const token of tokenize(piece)) {
          if (ARTICLES.has(token.word)) continue;
          parts.push(token.stem);
          if (/^\p{L}{2,}$/u.test(token.word)) learnSpelling(token.word, true);
        }
    }
    const key = parts.join(' ');
    let pattern = patterns.get(key);
    if (!pattern) {
      const gaps = parts.filter((p) => p === '~').length;
      pattern = { parts, gaps, size: parts.length - gaps, senses: [] };
      patterns.set(key, pattern);
    }
    if (!pattern.senses.includes(sense)) pattern.senses.push(sense);
  }
}

for (const [effects, phrases, options = {}] of TOPICS) {
  const by = Object.fromEntries(Object.entries(options.by ?? {}).map(([tag, text]) => [tag, parseEffects(text)]));
  if (options.goods) {
    by.cheap = by.cap = parseEffects('price-limits+');
    by.ban = by.close = parseEffects('open-trade-:80');
    by.tax = parseEffects('general-tax+ price-limits-:50');
  }
  learn(phrases, { is: 'topic', effects: parseEffects(effects), by, options });
}
for (const [effects, words] of VAGUE) learn(words, { is: 'topic', effects: parseEffects(effects), by: {}, options: { vague: true } });
for (const [turn, force, words, rest] of ACTS) learn(words, { is: 'act', act: { turn, force, ...rest } });
for (const [people, words] of PEOPLE) learn(words, { is: 'people', people });
for (const [place, words] of PLACES) learn(words, { is: 'place', place });
const eras = ERAS.flatMap(([first, words, last]) =>
  splitList(words).map((phrase) => ({ stems: tokenize(phrase).map((t) => t.stem), first, last })),
);
/** Single words that are acts, so a longer phrase can tell that it begins with one: "build ~ home". */
const actWords = new Map<string, Act>();
for (const [turn, force, words, rest] of ACTS)
  for (const phrase of splitList(words)) if (!/[ ~#]/.test(phrase) && !actWords.has(stem(phrase))) actWords.set(stem(phrase), { turn, force, ...rest });
export const actWord = (stemmed: string) => actWords.get(stemmed);
const MARKS: readonly [Mark, string][] = [
  ['neutral', NEUTRAL_PEOPLE], ['ground', GROUNDS], ['enforce', BREACHES], ['not', NEGATIONS], ['only', ONLY], ['except', EXCEPTIONS], ['reason', REASONS], ['aim', AIMS], ['funding', FUNDING],
  ['swap', SWAPS], ['must', MUST], ['may', MAY], ['setting', SETTINGS], ['louder', LOUDER], ['softer', SOFTER], ['whim', WHIMS], ['impossible', IMPOSSIBLE],
  ['cheerful', CHEERFUL], ['treasure', TREASURE], ['cheat', CHEATS], ['insult', INSULTS], ['greeting', GREETINGS],
];
for (const [is, words] of MARKS) learn(words, { is });
for (const word of [...PLAIN_WORDS, ...Object.keys(IRREGULAR)]) learnSpelling(word, false);

for (const pattern of patterns.values()) {
  const first = pattern.parts[0];
  if (!byFirst.has(first)) byFirst.set(first, []);
  byFirst.get(first)?.push(pattern);
}

const CARRIAGES = new Set(['railway', 'rail', 'train', 'horse', 'street', 'railroad', 'cable', 'dining', 'separat']);

/** Things in the text that belong to another time. */
export function findEras(tokens: readonly Token[]): { name: string; first: number; last?: number }[] {
  return tokens.flatMap((_, i) =>
    eras
      .filter((e) => e.stems.every((s, k) => tokens[i + k]?.stem === s) && !(e.stems[0] === 'car' && CARRIAGES.has(tokens[i - 1]?.stem)))
      .map(({ stems: s, first, last }) => ({ name: tokens.slice(i, i + s.length).map((t) => t.word).join(' '), first, last })),
  );
}

export const isKnown = (token: Token) => token.stem === '#' || !/^\p{L}/u.test(token.word) || token.word.length < 2 || stems.has(token.stem);

const ENDINGS = ['ness', 'ment', 'ship', 'less', 'ful', 'ism', 'ist', 'ish', 'ity', 'ors', 'ers', 'or', 'er', 'ly', 'al', 'y'];

/** The hard letters of a word in order of the alphabet. In a short word a slip rarely changes them: "trian", "bier", "skool". */
const bones = (word: string) =>
  [...new Set(word.replace(/ph/g, 'f').replace(/[ckq]/g, 'k').replace(/z/g, 's').replace(/[aeiouhwy]/g, ''))].sort().join('');

/** The word the player probably meant, or undefined. Never touches a word the clerk already knows. */
function repair(word: string): string | undefined {
  if (word.length < 4) return undefined;
  // "Towne", "keepe", "lott", "wharfe"
  const shorter = word.replace(/e$/, '').replace(/([a-z])\1$/, '$1');
  for (const old of [word.slice(0, -1), shorter]) if (old.length >= 3 && /(e|([a-z])\2)$/.test(word) && stems.has(stem(old))) return old;
  const limit = word.length >= 9 ? 2 : 1;
  let best: string | undefined;
  let bestCost = Infinity;
  const tryFrom = (letters: Iterable<string>, penalty: number) => {
    for (const letter of letters)
      for (let length = Math.max(3, word.length - limit); length <= word.length + limit; length++)
      for (const other of spellings.get(letter + length) ?? []) {
        if (word.length <= 5 && bones(word) !== bones(other)) continue;
        const distance = editDistance(word, other, limit);
        if (distance > limit) continue;
        const cost = distance + penalty + (useful.has(other) ? 0 : 0.3) + (other.length < word.length ? 0.1 : 0);
        if (cost < bestCost) [best, bestCost] = [other, cost];
      }
  };
  tryFrom([word[0]], 0);
  if (!best && word.length >= 5) tryFrom([word[1]], 0.4);
  if (best) return best;
  for (const ending of ENDINGS) {
    const base = word.slice(0, -ending.length);
    if (word.endsWith(ending) && base.length >= 4 && stems.has(stem(base))) return base;
  }
  return undefined;
}

/** Repairs spelling in place of unknown words, and splits run-together ones: "schoolhouse", "freebeer". */
export function mend(tokens: Token[]): Token[] {
  return tokens.flatMap((token) => {
    if (isKnown(token)) return [token];
    if (token.word.length === 3 && token.word.endsWith('e') && stems.has(token.word.slice(0, 2))) return [{ ...token, word: token.word.slice(0, 2), stem: token.word.slice(0, 2) }];
    const better = repair(token.word);
    if (better && !(token.name && token.word.length < 6)) return [{ ...token, word: better, stem: stem(better) }];
    for (let cut = 3; cut <= token.word.length - 3; cut++) {
      const [a, b] = [token.word.slice(0, cut), token.word.slice(cut)];
      if (stems.has(stem(a)) && stems.has(stem(b)) && (useful.has(a) || useful.has(b)))
        return [{ ...token, word: a, stem: stem(a) }, { ...token, word: b, stem: stem(b) }];
    }
    return [token];
  });
}

function match(pattern: Pattern, tokens: readonly Token[], from: number): { at: number[]; loose: number } | undefined {
  const at = [from];
  let loose = 0;
  let i = from + 1;
  for (let p = 1; p < pattern.parts.length; p++) {
    let room = 0;
    if (pattern.parts[p] === '~') {
      room = MAX_GAP;
      p++;
    }
    for (;;) {
      const token = tokens[i];
      if (!token) return undefined;
      // "Their own hours": there "own" only leans on the word before it.
      const leaning = token.word === 'own' && OWNERS.has(tokens[i - 1]?.word) && !OWNERS.has(pattern.parts[p - 1]);
      if (token.stem === pattern.parts[p] && !leaning) break;
      if (SKIP.has(token.word) || leaning) {
        i++;
        continue;
      }
      if (room-- <= 0 || STOPS.has(token.word)) return undefined;
      loose++;
      i++;
    }
    at.push(i++);
  }
  return { at, loose };
}

/** "Cars must go" ends them; "children must go to school" sends them somewhere. */
const goesSomewhere = (pattern: Pattern, tokens: readonly Token[], at: number[]) =>
  pattern.size > 1 && pattern.parts.at(-1) === 'go' && ['to', 'toward', 'towards', 'through', 'home'].includes(tokens[Math.max(...at) + 1]?.word);

/** Finds the phrases in a sentence. Longer and tighter phrases win; each word is used once. */
export function findUnits(tokens: readonly Token[]): Unit[] {
  const found: { at: number[]; loose: number; pattern: Pattern }[] = [];
  tokens.forEach((token, i) => {
    for (const pattern of byFirst.get(token.stem) ?? []) {
      const hit = match(pattern, tokens, i);
      if (hit && !goesSomewhere(pattern, tokens, hit.at)) found.push({ ...hit, pattern });
    }
  });
  found.sort((a, b) => b.pattern.size - a.pattern.size || a.pattern.gaps - b.pattern.gaps || a.loose - b.loose || a.at[0] - b.at[0]);
  const used = new Set<number>();
  const units: Unit[] = [];
  for (const { at, pattern } of found) {
    if (at.some((i) => used.has(i))) continue;
    at.forEach((i) => used.add(i));
    units.push({ at, senses: pattern.senses });
  }
  tokens.forEach((_, i) => {
    if (!used.has(i)) units.push({ at: [i], senses: [] });
  });
  return units.sort((a, b) => a.at[0] - b.at[0]);
}
