import type { InstrumentId, Law, LawClause, LawGroup, LawPlace } from '../laws/types';
import type { DistrictId, GameState } from '../types';
import { CIVIC } from './bank/civic';
import { HEALTH } from './bank/health';
import { HOMES } from './bank/homes';
import { MONEY } from './bank/money';
import { MOVEMENT } from './bank/movement';
import { ORDER } from './bank/order';
import { RIGHTS } from './bank/rights';
import { WORK } from './bank/work';
import type { Line, Tag, View } from './lines';
import { parseLines } from './lines';

const TEXT: Record<InstrumentId, { more: string; less: string }> = {
  ...HOMES, ...MONEY, ...WORK, ...HEALTH, ...RIGHTS, ...ORDER, ...CIVIC, ...MOVEMENT,
};

/** Parsed once, on first use: most runs only ever touch a few Instruments. */
const parsed = new Map<string, Line[]>();
export function linesFor(instrument: InstrumentId, push: number): Line[] {
  const side = push < 0 ? 'less' : 'more';
  const key = `${instrument}/${side}`;
  let lines = parsed.get(key);
  if (!lines) {
    lines = parseLines(TEXT[instrument][side]);
    parsed.set(key, lines);
  }
  return lines;
}

/**
 * Who gains (+) and who loses (-) when the Instrument pushes up, read left to right: the first tag a
 * person carries decides. `*` is everyone left over. When it pushes down the signs swap, unless a second
 * list is given. Anyone not listed looks on.
 */
const STANCE: Record<InstrumentId, [more: string, less?: string]> = {
  'rent-limits': ['renter+ boss- newc-'],
  'tenant-security': ['renter+ boss-'],
  'home-building': ['build+ renter+ farm- owner-', 'build- renter- boss+ owner+'],
  'home-ownership': ['boss- owner+ barred+ hand+', 'boss+ owner- hand- renter- y-'],
  'housing-standards': ['renter+ boss-'],
  'land-tax': ['boss- farm- owner- renter+ hand+'],
  'general-tax': ['poor+ *-', 'poor- boss+ shop+ hand+ parent-'],
  'open-trade': ['dock+ boss+ shop+ mill- iron- artisan- hand-', 'mill+ dock- shop- boss- artisan+ hand-'],
  'price-limits': ['shop- farm- food- boss- hand+ poor+ o+'],
  'debt-relief': ['boss- shop- poor+ hand+ artisan+ o+'],
  'poor-relief': ['poor+ boss- o+ hand+', 'poor- boss+ o- hand+'],
  'fair-pay': ['shop- boss- poor+ hand+', 'poor- hand- boss+'],
  'shorter-hours': ['slave+ poor+ hand+ boss- shop- o+', 'slave- poor- hand- boss+ y-'],
  'child-labor-ban': ['c+ boss- parent+ o+', 'c- boss+ parent- o-'],
  unions: ['boss- hand+ artisan+ newc-', 'boss+ hand- artisan-'],
  'safe-work': ['boss- shop- iron+ hand+ parent+', 'boss+ iron- hand- parent-'],
  training: ['barred+ y+ c+ hand+ artisan-'],
  doctors: ['boss- care- poor+ hand+ o+ parent+', 'boss+ poor- hand- parent- o- c-'],
  'clean-water': ['iron- food- boss- *+', 'iron+ boss+ *-'],
  'clean-air': ['iron- mill- boss- *+', 'iron+ mill+ boss+ *-'],
  quarantine: ['dock- shop- poor- parent+ o+ *+', 'dock+ shop+ faith+ parent- care- *-'],
  'safe-food': ['food- farm- *+', 'food+ *-'],
  temperance: ['food- w+ parent+ c+ o+ y- m-', 'food+ w- parent- c- o- m+ poor+'],
  parks: ['boss- build- *+', 'build+ boss+ *-'],
  'equal-treatment': ['barred+ out+ boss-', 'barred- boss+ artisan+'],
  voting: ['novote+ boss- c+', 'novote- boss+ votes+ c-'],
  'womens-rights': ['w+ m-'],
  newcomers: ['newc+ hand- renter- o-', 'newc- barred- food- hand+ boss+'],
  'free-worship': ['faith+ boss-', 'faith- boss+ o+'],
  'free-speech': ['boss- *+', 'boss+ *-'],
  'freedom-from-bondage': ['slave+ bound+ black+ boss-', 'slave- bound- black- boss+'],
  'lenape-rights': ['lenape+ farm- boss- owner-', 'lenape- farm+ boss+'],
  patrols: ['barred- poor- shop+ boss+ o+', 'barred+ poor+ shop- o- parent- hand+ c-'],
  'harsh-punishment': ['barred- poor- parent- boss+ o+ y-', 'barred+ poor+ parent+ boss- shop- y+'],
  'fair-courts': ['boss- poor+ barred+ hand+ c+', 'boss+ poor- barred- hand- parent- c-'],
  'weapon-limits': ['farm- shop- parent+ w+ c+ o+ m-', 'farm+ shop+ parent- w- c- o- m+'],
  curfew: ['boss+ o+ barred- y- hand- c- parent-', 'boss- o- barred+ y+ hand+ c+'],
  defense: ['faith- iron+ dock+ boss+ y- parent- c- o-', 'iron- boss- faith+ y+ parent+ o-'],
  'moral-codes': ['boss+ o+ y- food- w- hand- c- m-', 'boss- o- y+ m+ w+ c+'],
  'clean-government': ['desk- cart- boss- *+', 'desk+ cart+ boss+ *-'],
  'ward-power': ['boss- newc- *+', 'boss+ *-'],
  'steward-power': ['boss+ *-', 'boss- desk- *+'],
  schools: ['c+ farm- parent+ teach+ boss- o+', 'c- farm+ parent- teach- boss+ o- y-'],
  arts: ['boss- faith- *+', 'boss+ faith+ *-'],
  festivals: ['boss- food- *+', 'boss+ faith+ *-'],
  'family-support': ['parent+ boss- o+ c+ y-', 'parent- boss+ o- w- c-'],
  transit: ['cart- boss- poor+ hand+ c+ o+ owner-', 'cart+ boss+ poor- hand- c- o- y-'],
  streets: ['boss- owner- *+', 'owner+ *-'],
  'motor-traffic': ['boss+ cart+ y+ renter- parent- c- o-', 'boss- cart- shop- *+'],
  'common-ownership': ['boss- *+', 'boss+ shop+ *-'],
  animals: ['food- cart- farm- *+', 'food+ farm+ *-'],
  symbol: ['shop+ *-', 'boss- *+'],
};

function stance(instrument: InstrumentId, push: number, tags: ReadonlySet<Tag>): View {
  const [more, less] = STANCE[instrument];
  const flip = push < 0 && !less;
  for (const token of (push < 0 && less ? less : more).split(' ')) {
    const tag = token.slice(0, -1);
    if (tag !== '*' && !tags.has(tag as Tag)) continue;
    return (token.endsWith('+') !== flip) ? 'gained' : 'lost';
  }
  return 'watched';
}

const GROUP: Record<LawGroup, (t: ReadonlySet<Tag>) => boolean> = {
  landlords: (t) => t.has('boss') && t.has('owner'),
  merchants: (t) => t.has('boss') || t.has('shop'),
  artisans: (t) => t.has('artisan'),
  laborers: (t) => t.has('hand'),
  poor: (t) => t.has('poor'),
  excluded: (t) => t.has('barred') || t.has('out'),
  newcomers: (t) => t.has('newc'),
  women: (t) => t.has('w'),
  children: (t) => t.has('c') || t.has('parent'),
  elders: (t) => t.has('o'),
  'faith-minorities': (t) => t.has('faith'),
  enslaved: (t) => t.has('slave') || t.has('bound') || t.has('black'),
  lenape: (t) => t.has('lenape'),
};

const RIVER: DistrictId[] = ['old-city', 'southwark', 'kensington', 'northern-liberties', 'frankford', 'manayunk', 'passyunk'];

function reaches(place: LawPlace | undefined, district: DistrictId, city: GameState): boolean {
  if (!place) return true;
  if (Array.isArray(place)) return place.length === 0 || place.includes(district);
  if (place === 'core') return city.districts[district].distanceFromCore <= 1.2;
  if (place === 'outer') return city.districts[district].distanceFromCore >= 2.5;
  if (place === 'river') return RIVER.includes(district);
  const mean = (id: DistrictId) => {
    const cohorts = city.districts[id].cohorts;
    const people = cohorts.reduce((s, c) => s + c.population, 0) || 1;
    return cohorts.reduce((s, c) => s + c.flourishing.overall * c.population, 0) / people;
  };
  const ranked = (Object.keys(city.districts) as DistrictId[]).sort((a, b) => mean(a) - mean(b));
  return ranked.indexOf(district) < 4;
}

/** 0..100: how much of the clause is really happening to a District this year. */
export function bite(law: Law, clause: LawClause, district: DistrictId, year: number, city: GameState): number {
  if (law.status !== 'standing') return 0;
  if (year < (clause.startsYear ?? law.year) || year > (clause.endsYear ?? 9999)) return 0;
  if (!reaches(clause.where, district, city)) return 0;
  return Math.abs(clause.push) * (law.compliance / 100) * law.force;
}

const BURDENS: ReadonlySet<InstrumentId> = new Set([
  'land-tax', 'general-tax', 'temperance', 'patrols', 'harsh-punishment', 'curfew', 'defense', 'moral-codes', 'weapon-limits',
]);

/** How a clause looks from where one person stands. */
export function viewOf(clause: LawClause, tags: ReadonlySet<Tag>): View {
  const aimedAt = !clause.who?.length || clause.who.some((g) => GROUP[g](tags));
  const view = stance(clause.instrument, clause.push, tags);
  if (aimedAt) return view;
  // Help written for others may still cost those who pay for it. A burden laid on others is only watched.
  return view === 'lost' && clause.push > 0 && !BURDENS.has(clause.instrument) ? 'lost' : 'watched';
}

/** The mean of every standing pull on one Instrument here, -100..100. Families' luck leans on it. */
export function pull(instrument: InstrumentId, district: DistrictId, year: number, city: GameState): number {
  let sum = 0;
  for (const law of city.laws ?? []) {
    for (const clause of law.reading.clauses) {
      if (clause.instrument === instrument) sum += Math.sign(clause.push) * bite(law, clause, district, year, city);
    }
  }
  return Math.max(-100, Math.min(100, sum));
}

const CRUEL_WHEN_LESS: ReadonlySet<InstrumentId> = new Set([
  'freedom-from-bondage', 'lenape-rights', 'equal-treatment', 'newcomers', 'womens-rights', 'voting', 'free-worship',
  'family-support', 'poor-relief', 'child-labor-ban', 'doctors', 'fair-courts', 'safe-work', 'tenant-security', 'home-ownership',
]);
const CRUEL_WHEN_MORE: ReadonlySet<InstrumentId> = new Set(['harsh-punishment', 'curfew', 'defense', 'patrols']);

export function isCruel(law: Law): boolean {
  return law.reading.clauses.some((c) => (c.push < 0 ? CRUEL_WHEN_LESS : CRUEL_WHEN_MORE).has(c.instrument));
}

/** The player's own words, tidied, if a person could say them aloud without stumbling. */
export function quotable(law: Law): string | undefined {
  const words = law.text.trim().replace(/\s+/g, ' ');
  if (words.length < 12 || words.length > 72) return undefined;
  if (isCruel(law)) return undefined;
  if (!/^[A-Za-z][A-Za-z0-9 ,;:'’$£%-]*[.!]?$/.test(words)) return undefined;
  if (/\b(lol|idk|plz|pls|gonna|wanna|btw|pm|http|www)\b/i.test(words)) return undefined;
  const upper = words.replace(/[^A-Z]/g, '').length;
  if (upper > 6) return undefined;
  const clean = words.charAt(0).toUpperCase() + words.slice(1).replace(/'/g, '’');
  return /[.!]$/.test(clean) ? clean : `${clean}.`;
}
