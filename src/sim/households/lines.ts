import type { DistrictId } from '../types';
import type { Dice } from './dice';
import { hash } from './dice';
import { tradeKind } from './trades';
import type { Memory, Person } from './types';

/**
 * Lines are written one to a row:
 *
 *   + c.renter 1850-1920 g The rent man stopped at our step and wrote nothing down.
 *
 * Point of view (+ gained, - lost, = watched), who can say it (tags joined by dots, or *),
 * when (years, or *), the feeling (first letter; `s` is grieving), then the words.
 */
export type View = 'gained' | 'lost' | 'watched';

export type Tag =
  | 'c' | 'y' | 'a' | 'o' // child, young, grown, old
  | 'w' | 'm'
  | 'renter' | 'owner' | 'boss' | 'artisan' | 'hand' | 'poor'
  | 'out' | 'barred' | 'black' | 'bound' | 'slave' | 'lenape' | 'newc' | 'faith' | 'parent'
  | 'mill' | 'dock' | 'house' | 'farm' | 'build' | 'shop' | 'desk' | 'care' | 'iron' | 'cart' | 'food' | 'teach'
  | 'votes' | 'novote' | 'tongue' | 'pair' | 'single' | 'mum' | 'dad' | 'irish' | 'dadvotes' | 'big' | 'small'; // small: under nine. big: nine or older. // living with a wife or husband, or not; mother or father still living

export interface Line {
  view: View;
  tags: Tag[];
  from: number;
  to: number;
  feeling: Memory['feeling'];
  text: string;
  /** Youngest age at which the words make sense, read from phrases like "thirty years". */
  said?: number;
  /** Two characters that stand for this line in `Household.said`. */
  mark: string;
}

const VIEWS: Record<string, View> = { '+': 'gained', '-': 'lost', '=': 'watched' };
const FEELINGS: Record<string, Memory['feeling']> = {
  p: 'proud', g: 'glad', w: 'worn', a: 'angry', s: 'grieving', h: 'hopeful',
};
const MARKS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/**
 * When a thing named in a line existed in Philadelphia. A line with no years of its own takes the
 * tightest span of what it mentions, so nobody waits for a bus in 1700 or whips a horse in 2020.
 */
const THINGS: [RegExp, number, number][] = [
  [/\bpolice(man|men)?\b/i, 1845, 9999], [/\bbus(es)?\b/i, 1908, 9999], [/\btram\b/i, 1892, 1957], [/\bnickel\b/i, 1866, 9999],
  [/\btele(phone|vision)\b/i, 1885, 9999], [/\brang it\b/i, 1905, 9999], [/photograph/i, 1845, 9999], [/\btruck\b/i, 1912, 9999], [/\bparking\b/i, 1920, 9999],
  [/\bdriver\b/i, 1831, 9999], [/\bcar\b/i, 1858, 9999], [/\benvelopes?\b/i, 1845, 9999], [/\bdollars?\b/i, 1793, 9999], [/\bcents?\b/i, 1793, 9999],
  [/\bpounds\b|\bshillings?\b/i, 1682, 1800], [/\bmatches\b/i, 1830, 9999], [/\btoilet\b/i, 1860, 9999], [/\bpool\b/i, 1890, 9999],
  [/\bscrubber\b/i, 1950, 9999], [/\bbathtub\b/i, 1920, 1934], [/first base|second to third/i, 1865, 9999], [/white coat/i, 1890, 9999],
  [/cap on, and the day/i, 1910, 9999], [/\bpills\b/i, 1850, 9999], [/\bsewers?\b/i, 1800, 9999], [/\bthe works\b|\bstacks\b/i, 1800, 1990],
  [/\bwhistle\b/i, 1830, 1985], [/coachman|\bcoach\b/i, 1690, 1915], [/\bhorses?\b/i, 1682, 1938], [/\bwagon\b/i, 1682, 1940], [/\bcarts?\b/i, 1682, 1945],
  [/\bcarter\b/i, 1682, 1925], [/constable/i, 1682, 1900], [/two buckets/i, 1682, 1915], [/lamplighter/i, 1755, 1930], [/lamp oil|save the oil/i, 1750, 1900],
  [/\bcoal\b|\bsoot\b/i, 1800, 1958], [/debtors/i, 1682, 1845], [/leeches/i, 1760, 1935], [/\btavern\b/i, 1682, 1910], [/alderman|ward boss/i, 1840, 1955],
  [/\bMayor\b/i, 1701, 9999], [/City Hall/i, 1710, 9999], [/newspaper/i, 1719, 9999], [/museum/i, 1786, 9999], [/theater/i, 1766, 9999], [/hospital/i, 1755, 9999],
  [/dispensary/i, 1786, 1950], [/librar(y|ian)/i, 1760, 9999], [/\brecess\b/i, 1850, 9999], [/\bpram|baby carriage/i, 1880, 1990], [/calendars/i, 1880, 9999],
  [/handcuffs/i, 1970, 9999], [/\bharness now\b/i, 1970, 9999], [/thermometer/i, 1890, 9999], [/her pills|girl of a doctor|she said yes, that is just/i, 1880, 9999],
  [/buying a stamp/i, 1850, 9999], [/stapler/i, 1930, 9999], [/lockers?/i, 1880, 9999], [/\bbicycle\b/i, 1890, 9999], [/\bdentist\b/i, 1950, 9999], [/trombone/i, 1850, 9999], [/\bcornet\b/i, 1840, 1960],
  [/social worker/i, 1910, 9999], [/\bmachines?\b/i, 1800, 9999], [/\bglazier\b/i, 1682, 1950], [/\bparrot\b/i, 1700, 9999], [/coffee house/i, 1702, 1790],
  [/\bpiano\b/i, 1800, 9999], [/\bpineapple\b/i, 1740, 9999], [/milkman/i, 1850, 1965], [/New York/i, 1720, 9999], [/seen kings go/i, 1700, 1860], [/iron the shirt|good coal/i, 1800, 1955],
  [/\bspinning|ragged school/i, 1682, 1900], [/\bbroomsticks|muskets/i, 1682, 1865], [/\bwatchman\b|\bthe watch go by/i, 1700, 1860], [/\blaundromat\b/i, 1950, 9999],
  [/\bcivil notice|invoice/i, 1780, 9999], [/committee/i, 1765, 9999], [/\bunion\b/i, 1794, 9999], [/tumbril|\bdung\b/i, 1682, 1910], [/bear baiting|the bear was/i, 1682, 1820],
  [/\blantern\b/i, 1682, 1910], [/\bpawn\b/i, 1800, 1970], [/cough drop/i, 1880, 9999], [/handcart/i, 1905, 9999], [/\blight on\b/i, 1682, 9999], [/seaside/i, 1860, 9999],
  [/smallest, so they put me by the wall/i, 1998, 9999], [/thirty dollars/i, 1935, 9999], [/four hundred copies/i, 1840, 9999], [/ninth day/i, 1800, 1978], [/on a stool so I could reach/i, 1790, 1940],
  [/\bwomen? driving the wagon/i, 1682, 1915], [/\bworkhouse\b/i, 1682, 1950], [/\bstocking\b/i, 1682, 1960], [/gate squeaks/i, 1970, 9999], [/slates\b/i, 1682, 1960],
  [/the coffee, then the paper/i, 1840, 1950], [/\bhod\b/i, 1682, 1955], [/hen house/i, 1682, 1950], [/quarter, and I am a number/i, 1850, 9999], [/three buses|two buses/i, 1908, 9999],
];

export const markOf = (text: string) => {
  const h = hash(text);
  return MARKS[h & 63] + MARKS[(h >>> 6) & 63];
};

const typeset = (s: string) =>
  s.replace(/"([^"]*)"/g, '‘$1’').replace(/'/g, '’');

/** "I had smelled every glass of milk for thirty years" is not for a man of twenty-two. */
function ageNeeded(words: string): number | undefined {
  const m = /\b(eleven|twelve|sixteen|nineteen|twenty|twenty-six|thirty|thirty-one|forty|fifty)(-\w+)? years?\b/i.exec(words);
  if (!m || /younger|years old|thirty years ago/i.test(words)) return undefined;
  const n = { eleven: 11, twelve: 12, sixteen: 16, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50 }[m[1].toLowerCase()] ?? 20;
  return n + 14;
}

export function parseLines(block: string): Line[] {
  return block.trim().split('\n').map((raw) => {
    const row = raw.trim();
    const m = /^([+\-=]) (\S+) (\*|\d{0,4}-\d{0,4}) ([pgwash]) (.+)$/.exec(row);
    if (!m) throw new Error(`Unreadable household line: ${row}`);
    const [, view, tags, years, feeling, words] = m;
    const [from, to] = years === '*' ? ['', ''] : years.split('-');
    const text = typeset(words);
    let first = from ? Number(from) : 0;
    let last = to ? Number(to) : 9999;
    if (years === '*') {
      for (const [thing, start, end] of THINGS) {
        if (!thing.test(words)) continue;
        first = Math.max(first, start);
        last = Math.min(last, end);
      }
    }
    return {
      view: VIEWS[view],
      tags: tags === '*' ? [] : (tags.split('.') as Tag[]),
      from: first,
      to: last,
      feeling: FEELINGS[feeling],
      text,
      said: ageNeeded(words),
      mark: markOf(text),
    };
  });
}

export function alreadySaid(said: string, mark: string): boolean {
  for (let i = 0; i < said.length; i += 2) if (said[i] === mark[0] && said[i + 1] === mark[1]) return true;
  return false;
}

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function inWords(n: number): string {
  if (n < 0 || n > 999) return String(n);
  if (n < 20) return SMALL[n];
  if (n < 100) return n % 10 ? `${TENS[Math.floor(n / 10)]}-${SMALL[n % 10]}` : TENS[n / 10];
  const rest = n % 100;
  return `${SMALL[Math.floor(n / 100)]} hundred${rest ? ` and ${inWords(rest)}` : ''}`;
}

/** Streets and corners each District's people would name, by the year they came into use. */
const STREETS: Record<DistrictId, [from: number, name: string][]> = {
  'old-city': [[1682, 'Front Street'], [1682, 'Second Street'], [1706, 'Elfreth’s Alley'], [1700, 'Dock Street'], [1760, 'Third Street'], [1790, 'Race Street']],
  'center-square': [[1682, 'the Center Square'], [1760, 'Seventh Street'], [1800, 'Lombard Street'], [1820, 'Juniper Street'], [1860, 'Race Street'], [1870, 'South Street']],
  southwark: [[1682, 'the river road'], [1740, 'Shippen Street'], [1760, 'Catharine Street'], [1760, 'Christian Street'], [1800, 'Queen Street'], [1885, 'Ninth Street']],
  moyamensing: [[1682, 'the lane to the swamp'], [1770, 'Shippen Street'], [1810, 'Fitzwater Street'], [1810, 'Carpenter Street'], [1860, 'Point Breeze Avenue'], [1860, 'Federal Street']],
  'northern-liberties': [[1682, 'the road past Pegg’s Run'], [1740, 'Second Street'], [1760, 'Germantown Road'], [1790, 'Green Street'], [1800, 'Poplar Street'], [1880, 'Marshall Street']],
  kensington: [[1682, 'the path by the elm'], [1735, 'Queen Street'], [1735, 'Hanover Street'], [1820, 'Front Street'], [1840, 'Frankford Avenue'], [1870, 'Allegheny Avenue']],
  'spring-garden': [[1682, 'the Schuylkill path'], [1770, 'Vine Street'], [1800, 'Callowhill Street'], [1815, 'Ridge Road'], [1840, 'Mount Vernon Street'], [1850, 'Fairmount Avenue']],
  germantown: [[1683, 'the Great Road'], [1700, 'the Great Road'], [1760, 'School House Lane'], [1800, 'Main Street'], [1850, 'Chelten Avenue'], [1900, 'Germantown Avenue']],
  frankford: [[1682, 'the creek road'], [1696, 'the King’s Highway'], [1800, 'Main Street'], [1830, 'Foulkrod Street'], [1850, 'Orthodox Street'], [1920, 'Frankford Avenue']],
  manayunk: [[1682, 'the ridge path'], [1760, 'the Ridge Road'], [1825, 'the canal bank'], [1830, 'Main Street'], [1845, 'Cresson Street'], [1870, 'Ridge Avenue']],
  'west-philly': [[1682, 'the ferry road'], [1795, 'the Lancaster road'], [1810, 'Market Street'], [1855, 'Woodland Avenue'], [1875, 'Baltimore Avenue'], [1905, 'Fifty-second Street']],
  passyunk: [[1682, 'the meadow bank'], [1760, 'the Passyunk road'], [1800, 'the Neck road'], [1860, 'Passyunk Avenue'], [1880, 'Snyder Avenue'], [1900, 'South Broad Street']],
};

export function streetOf(district: DistrictId, year: number, d: Dice): string {
  return d.pick(STREETS[district].filter(([from]) => from <= year))[1];
}

/** Everything a line may lean on: who is speaking, and which of their people are alive to be named. */
export interface Speaker {
  person: Person;
  year: number;
  district: DistrictId;
  tags: ReadonlySet<Tag>;
  kin: Kin;
  /** Extra words for the slots, such as the {name} of someone just lost. */
  slots?: Record<string, string>;
}

export interface Kin {
  mother?: Person;
  father?: Person;
  wife?: Person;
  husband?: Person;
  brother?: Person;
  sister?: Person;
  son?: Person;
  daughter?: Person;
  grandmother?: Person;
  grandfather?: Person;
}

export const firstName = (p: Person) => p.name.split(' ')[0];
export const ageIn = (p: Person, year: number) => year - p.born;

/** A line may not speak of a wife, child or parent this person does not have. */
function kinFits(text: string, s: Speaker): boolean {
  const child = ageIn(s.person, s.year) < 14;
  const says = (word: string) => new RegExp(`\\bmy (little |own |oldest |youngest |old )?${word}\\b`, 'i').test(text);
  if (says('wife') && !s.kin.wife) return false;
  if (says('husband') && !s.kin.husband) return false;
  if ((says('son') || says('boy')) && !s.kin.son) return false;
  if ((says('daughter') || says('girl')) && !s.kin.daughter) return false;
  if (/\b(my|our) (children|kids|little ones)\b|that I have children/i.test(text) && !s.kin.son && !s.kin.daughter) return false;
  // Past thirty, people speak of their parents whether or not the parents are still living.
  if (ageIn(s.person, s.year) < 30) {
    if (says('mother') && !s.kin.mother) return false;
    if (says('father') && !s.kin.father) return false;
    if (child && says('grandmother') && !s.kin.grandmother) return false;
    if (child && says('grandfather') && !s.kin.grandfather) return false;
  }
  if (child && says('brother') && !s.kin.brother) return false;
  if (child && says('sister') && !s.kin.sister) return false;
  return true;
}

export function fits(line: Line, s: Speaker): boolean {
  // Most lines take pay, a vote or a front door for granted. People held in bondage had none of these.
  if (s.tags.has('slave') && !line.tags.includes('slave') && !s.slots?.anyone) return false;
  if (s.year < line.from || s.year > line.to) return false;
  const child = ageIn(s.person, s.year) < 14;
  if (child !== line.tags.includes('c')) return false;
  // A slot nobody can fill would be read aloud as a blank.
  for (const [, slot] of line.text.matchAll(/\{(\w+)\}/g)) {
    if (slot === 'work' && !tradeKind(s.person.work)) return false;
    if (!s.slots?.[slot] && !['age', 'street', 'work'].includes(slot)) return false;
  }
  if (!line.tags.every((t) => t === 'c' || s.tags.has(t))) return false;
  if (line.said !== undefined && line.said > ageIn(s.person, s.year)) return false;
  return kinFits(line.text, s);
}

export function fill(text: string, s: Speaker, d: Dice): string {
  const done = text.replace(/\{(\w+)\}/g, (_, slot: string) => {
    if (s.slots?.[slot]) return s.slots[slot];
    if (slot === 'age') return inWords(ageIn(s.person, s.year));
    if (slot === 'street') return streetOf(s.district, s.year, d);
    if (slot === 'work') return s.person.work.replace(/^(enslaved|bound|learning to be an?) /, '');
    return slot;
  }).replace(/\b([Aa]) (?=(omnibus|oyster|iron|inn|attorney|accountant|elevator|auto|office|insurance|arsenal)\b)/g, '$1n ');
  return done.replace(/(^|[.?!] )([a-z])/g, (_, gap: string, letter: string) => gap + letter.toUpperCase());
}

/** Prefers lines written for exactly this kind of person over ones anyone could say. */
export function choose(lines: readonly Line[], s: Speaker, said: string, d: Dice): Line | undefined {
  const open = lines.filter((l) => fits(l, s) && !alreadySaid(said, l.mark));
  return d.weighted(open, (l) => 1 + l.tags.length * 1.2 + (l.from > 1682 || l.to < 2050 ? 0.8 : 0));
}
