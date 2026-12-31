import { IRREGULAR, NUMBER_WORDS, RESPELL } from './words';

export interface Token {
  /** Lower case, repaired. */
  word: string;
  stem: string;
  /** Where it sits in the player's text. */
  start: number;
  end: number;
  value?: number;
  money?: boolean;
  /** Written with a capital though not at the start of a sentence: probably a name. */
  name?: boolean;
}

const VOWEL = /[aeiouy]/;

/** Joins word forms: homes, home; banned, ban; schools, school. Used on both the lexicon and the player's words. */
export function stem(word: string): string {
  let w = word.replace(/['’]s$|['’]$/u, '');
  if (Object.hasOwn(IRREGULAR, w)) return IRREGULAR[w] === w ? w : stem(IRREGULAR[w]);
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && /(s|x|ch|sh|z)es$/.test(w) && !/(use|ose|ase|ise|ese)s$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is|as)$/.test(w)) w = w.slice(0, -1);
  if (Object.hasOwn(IRREGULAR, w)) return IRREGULAR[w] === w ? w : stem(IRREGULAR[w]);

  if (w.length > 4 && w.endsWith('ied')) return `${w.slice(0, -3)}y`;
  for (const suffix of ['ing', 'ed']) {
    if (w.length < suffix.length + 3 || !w.endsWith(suffix)) continue;
    const base = w.slice(0, -suffix.length);
    if (!VOWEL.test(base) || base.endsWith('e')) break;
    if (/([bdgmnprt])\1$/.test(base)) return base.slice(0, -1);
    w = /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(base) ? `${base}e` : base;
    break;
  }
  if (w.length >= 6 && w.endsWith('ll')) w = w.slice(0, -1);
  return w.length >= 5 && w.endsWith('e') ? w.slice(0, -1) : w;
}

const WORD = /[$£€]?\d[\d,]*(?:\.\d+)?(?:st|nd|rd|th|pm|am|k|hrs?|yrs?|p|%)?(?![a-z])|[\p{L}\p{N}]+(?:['’][\p{L}]+)*|w\/o?|[.!?;:,\n&+%@—–()]/giu;

/** Old spellings: "lodg'd", "breaketh", "ev'ry". */
const modern = (word: string) =>
  /^(i|he|she|we|they|you|who|it|that|there|how|what)'d$/.test(word) ? word : word.replace(/(\w{2,})'d$/, '$1ed').replace(/^(\w{3,})eth$/, '$1').replace("v'r", 'ver').replace(/^th'/, '');

/** Splits text into words, numbers and stops, with slang and old spellings put right. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  for (const match of text.matchAll(WORD)) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;
    const lower = raw.toLowerCase().replace(/’/gu, "'");
    const digits = lower.match(/^([$£€]?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (digits && !Object.hasOwn(RESPELL, lower)) {
      const value = Number(digits[2].replace(/,/g, '')) * (digits[3] === 'k' ? 1000 : 1);
      const money = digits[1] !== '';
      tokens.push({ word: lower, stem: '#', start, end, value, money });
      const unit = { pm: 'pm', am: 'am', '%': 'percent', hr: 'hour', hrs: 'hour', yr: 'year', yrs: 'year' }[digits[3]];
      if (unit) tokens.push({ word: unit, stem: unit, start: end, end });
      continue;
    }
    const plain = Object.hasOwn(RESPELL, lower) ? RESPELL[lower] : modern(lower);
    if (!plain) continue;
    const before = tokens[tokens.length - 1];
    const name = /^\p{Lu}/u.test(raw) && raw !== raw.toUpperCase() && before !== undefined && !/^[.!?;:\n]$/.test(before.word);
    for (const word of plain.split('_')) {
      const value = Object.hasOwn(NUMBER_WORDS, word) ? NUMBER_WORDS[word] : undefined;
      const last = tokens[tokens.length - 1];
      if (value !== undefined && last?.value !== undefined && !/\d/.test(last.word)) {
        // "twenty five", "three hundred"
        last.value = value >= 100 ? Math.max(1, last.value) * value : last.value + value;
        last.end = end;
        continue;
      }
      tokens.push({ word, stem: value === undefined || word === 'one' || word === 'zero' ? stem(word) : '#', start, end, ...(value === undefined ? {} : { value }), ...(name ? { name } : {}) });
    }
  }
  return tokens;
}

/** Edits between two words, a swap of neighbors counting once. Stops counting past `limit`. */
export function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let older: number[] = [];
  let old = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, older[j - 2] + 1);
      row.push(d);
      best = Math.min(best, d);
    }
    if (best > limit) return limit + 1;
    older = old;
    old = row;
  }
  return old[b.length];
}
