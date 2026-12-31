import type { Cohort, GameState } from '../types';
import { FELT, foreseeAsJudged, narrowTo } from './forces';
import { MECHANISMS, type Lever } from './mechanisms';
import { clauseShare, placeDistricts, targetShare } from './scope';
import type { InstrumentId, Law, LawStake } from './types';

const PERSONAL: Partial<Record<Lever, [up: string, down: string]>> = {
  burden: ['Rent takes more of their pay', 'Rent takes less of their pay'],
  wage: ['They earn more', 'They earn less'],
  material: ['They have more to live on', 'They have less to live on'],
  health: ['They are healthier', 'More of them fall ill or get hurt'],
  belong: ['They have more time and company', 'They lose time and company'],
  dignity: ['They are treated with respect', 'They are shamed by it'],
  voice: ['They are heard', 'They lose their say'],
  access: ['Doors open to them', 'Doors close to them'],
  exclusion: ['They are shut out', 'They are let in'],
  vote: ['They can vote', 'They can no longer vote'],
  people: ['More of their own can come and stay', 'Many of them are pushed to leave'],
  jobs: ['There is more work', 'There is less work'],
  homes: ['There is more room to live', 'There is less room to live'],
  quality: ['Their houses are mended', 'Their houses go unmended'],
  safety: ['Their streets are safer', 'Their streets are more dangerous'],
  sanitation: ['Their streets and water are cleaner', 'Their streets and water are dirtier'],
  learning: ['Their children learn more', 'Their children learn less'],
  ownership: ['More of them own their home', 'Fewer of them own their home'],
  anomie: ['Life around them comes loose', 'Life around them settles'],
  solidarity: ['Neighbors help each other', 'Neighbors drift apart'],
  budget: ['The city has more to spend', 'Their taxes pay for it'],
};
const CLASS_WEIGHT = { 'proprietor-merchant': 2.2, 'artisan-yeoman': 1.3, 'wage-laborer': 0.85, 'precarious-poor': 0.6 };

type Taste = Partial<Record<InstrumentId, number>>;
// What each kind of Faction wants from the law, -1..1. A rule pushed the other way turns the sign.
const WEALTH: Taste = {
  'rent-limits': -0.9, 'tenant-security': -0.6, 'home-building': 0.4, 'home-ownership': -0.2, 'housing-standards': -0.4, 'land-tax': -1, 'general-tax': -0.6, 'open-trade': 0.8,
  'price-limits': -0.8, 'debt-relief': -0.8, 'poor-relief': -0.4, 'fair-pay': -0.8, 'shorter-hours': -0.8, 'child-labor-ban': -0.5, unions: -1, 'safe-work': -0.6, training: 0.2, doctors: -0.2,
  'clean-water': 0.2, 'clean-air': -0.7, quarantine: -0.3, 'safe-food': -0.2, parks: 0.2, 'equal-treatment': -0.3, voting: -0.6, newcomers: 0.3, 'freedom-from-bondage': -0.6, 'lenape-rights': -0.5,
  patrols: 0.5, 'harsh-punishment': 0.3, 'fair-courts': 0.1, defense: 0.2, 'clean-government': 0.2, 'ward-power': -0.3, streets: 0.4, 'motor-traffic': 0.4, 'common-ownership': -1, transit: 0.2,
};
const LABOR: Taste = {
  'rent-limits': 0.5, 'tenant-security': 0.5, 'home-ownership': 0.4, 'home-building': 0.4, 'price-limits': 0.4, 'debt-relief': 0.5, 'poor-relief': 0.3, 'fair-pay': 0.9, 'shorter-hours': 0.9, 'child-labor-ban': 0.7,
  unions: 1, 'safe-work': 1, training: -0.2, 'open-trade': -0.4, 'equal-treatment': -0.2, newcomers: -0.5, voting: 0.5, doctors: 0.5, schools: 0.4, 'common-ownership': 0.5, temperance: -0.5, transit: 0.4,
  'freedom-from-bondage': 0.3, 'clean-air': -0.2, 'free-speech': 0.4, festivals: 0.3, 'land-tax': 0.4,
};
const MACHINE: Taste = {
  'clean-government': -1, 'ward-power': 0.6, 'home-building': 0.5, voting: 0.3, newcomers: 0.3, temperance: -0.7, 'steward-power': -0.2, patrols: 0.4, 'equal-treatment': -0.4, streets: 0.5, 'motor-traffic': 0.5,
  transit: 0.4, 'free-speech': -0.3, 'fair-courts': -0.4, 'poor-relief': 0.3, festivals: 0.4, 'moral-codes': -0.3, unions: 0.1, 'common-ownership': 0.4,
};
const REFORM: Taste = {
  'clean-government': 1, schools: 0.8, 'clean-water': 0.8, 'clean-air': 0.7, 'housing-standards': 0.8, doctors: 0.6, parks: 0.7, 'child-labor-ban': 0.8, voting: 0.4, 'steward-power': -0.9, temperance: 0.3, 'equal-treatment': 0.4,
  streets: 0.4, transit: 0.6, 'safe-food': 0.7, 'fair-courts': 0.6, arts: 0.5, 'free-speech': 0.5, 'motor-traffic': -0.4, 'womens-rights': 0.5, quarantine: 0.4, 'weapon-limits': 0.4, animals: 0.3, 'freedom-from-bondage': 0.5, 'land-tax': 0.3,
};
const RIGHTS: Taste = {
  'equal-treatment': 1, voting: 1, 'freedom-from-bondage': 1, 'fair-courts': 0.9, patrols: -0.5, 'harsh-punishment': -0.7, newcomers: 0.7, 'poor-relief': 0.8, 'tenant-security': 0.8, 'rent-limits': 0.6, schools: 0.8, doctors: 0.8,
  'free-speech': 0.8, 'womens-rights': 0.8, 'lenape-rights': 0.9, 'common-ownership': 0.4, training: 0.9, 'home-ownership': 0.6, curfew: -0.9, 'free-worship': 0.7, 'steward-power': -0.8, 'ward-power': 0.5, 'moral-codes': -0.4,
  'fair-pay': 0.7, 'motor-traffic': -0.5, transit: 0.6, unions: 0.4, 'child-labor-ban': 0.5, 'family-support': 0.5,
};
const FACTIONS: Record<string, Taste> = {
  'quaker-proprietary': { ...WEALTH, 'lenape-rights': 0.5, 'freedom-from-bondage': 0.2, defense: -0.8, 'free-worship': 0.6, temperance: 0.3, 'moral-codes': 0.4, arts: -0.2, 'harsh-punishment': -0.4 },
  'anglican-gentry': { ...WEALTH, defense: 0.6, 'free-worship': -0.4, 'moral-codes': 0.2, 'home-ownership': -0.6 },
  'artisan-guilds': LABOR, 'civic-mutual-aid': RIGHTS, 'frontier-labor': { ...LABOR, ...MACHINE, newcomers: 0.6 },
  'contractor-machine': MACHINE, 'industrial-manufacturers': WEALTH, 'craft-trade-unions': LABOR, 'seventh-ward-mutual-aid': RIGHTS, 'civic-reformers': REFORM,
  'charter-reformers': REFORM, 'renewal-planners': { ...WEALTH, 'motor-traffic': 0.9, 'home-building': 0.7, streets: 0.6 }, 'civil-rights-oic': RIGHTS, 'ward-machine-bloc': MACHINE, 'industrial-labor-pac': LABOR,
  'eds-meds-anchors': { ...WEALTH, doctors: 0.3, schools: 0.3, unions: -0.6, newcomers: 0.6, parks: 0.5 }, 'tax-abatement-developers': { ...WEALTH, 'home-building': 1, 'tenant-security': -0.9 },
  'housing-land-trusts': { ...RIGHTS, 'rent-limits': 0.9, 'common-ownership': 0.8 }, 'public-sector-unions': { ...LABOR, 'common-ownership': 0.8, 'general-tax': 0.4, transit: 0.8 }, 'transit-climate-commons': { ...REFORM, transit: 1, 'motor-traffic': -1, 'clean-air': 1, parks: 1 },
};

const SAYS = { want: 'It is what they have been asking for', hate: 'It goes against what they stand for', theirs: 'Their own people gain by it', against: 'Their own people lose by it' };
const curveTo100 = (x: number) => Math.round(100 * Math.tanh(x / 70));
const agree = (stake: number, sharp: number) => 1 / (1 + Math.exp(-stake / sharp + 0.12));

/** Voices nobody has to count still make some noise. */
export const loudness = (c: Cohort) => c.population * CLASS_WEIGHT[c.socialClass] * (0.2 + 0.008 * (c.franchise ?? 60));

export interface Weighing {
  stakes: LawStake[];
  /** 0..100 by who can make themselves heard. */
  support: number;
  /** 0..100: how much organised anger the losers can muster. */
  anger: number;
  /** 0..1: how many people it hurts badly, loud or not. */
  harm: number;
}

/** Who gains and who loses by a Law in the city as it stands. */
export function weigh(state: GameState, law: Law): Weighing {
  const pain = new Map<Cohort, { sum: number; best: Map<string, number> }>();
  const add = (c: Cohort, value: number, why: string) => {
    const p = pain.get(c) ?? { sum: 0, best: new Map() };
    p.sum += value;
    p.best.set(why, (p.best.get(why) ?? 0) + value);
    pain.set(c, p);
  };
  for (const p of foreseeAsJudged(state, law)) {
    if (!p.district) continue;
    const why = PERSONAL[p.lever]?.[p.value > 0 ? 0 : 1] ?? '';
    const value = p.value * FELT[p.lever]! * 4;
    if (p.cohort) add(p.cohort, value, why);
    else for (const c of p.district.cohorts) add(c, p.lever === 'budget' && c.socialClass !== 'proprietor-merchant' ? value * 0.6 : value, why);
  }
  for (const clause of law.reading.clauses) {
    const m = MECHANISMS[clause.instrument];
    if (!m || !clause.push) continue;
    const sign = clause.push > 0 ? 1 : -1;
    const size = Math.min(1, Math.abs(clause.push) / 100) * law.force * Math.min(1, m.era(Math.max(state.year, clause.startsYear ?? 0), sign));
    const places = placeDistricts(state, clause.where);
    const who = narrowTo(clause, m);
    for (const d of Object.values(state.districts)) {
      // A rule for a few streets is still the talk of the others.
      const here = places.has(d.id) ? 1 : 0.12;
      for (const c of d.cohorts) {
        for (const quarrel of m.quarrels) {
          const feeling = sign > 0 ? quarrel.plus : quarrel.minus;
          const named = who && feeling * sign !== 0 ? 0.35 + 0.65 * clauseShare(c, who, state.era, state.year) : 1;
          const value = feeling * targetShare(c, quarrel.target, state.era, sign < 0) * size * here * named;
          if (value) add(c, value, sign > 0 ? quarrel.plusWhy : quarrel.minusWhy);
        }
      }
    }
  }

  const stakes: LawStake[] = [];
  const byFaction = new Map<string, { sum: number; weight: number }>();
  let loud = 0;
  let yes = 0;
  let angry = 0;
  let hurt = 0;
  let everyone = 0;
  for (const d of Object.values(state.districts)) {
    for (const c of d.cohorts) {
      const p = pain.get(c);
      const stake = p ? curveTo100(p.sum) : 0;
      const weight = loudness(c);
      loud += weight;
      everyone += c.population;
      yes += weight * agree(stake, 15);
      angry += weight * Math.max(0, -stake - 6) / 100;
      hurt += c.population * Math.max(0, (-stake - 38) / 62);
      const f = byFaction.get(c.politicalAlignment) ?? { sum: 0, weight: 0 };
      f.sum += stake * weight;
      f.weight += weight;
      byFaction.set(c.politicalAlignment, f);
      if (p && Math.abs(stake) >= 5) {
        const reason = [...p.best].filter(([why]) => why).sort((a, b) => (b[1] - a[1]) * Math.sign(stake))[0]?.[0] ?? '';
        stakes.push({ id: c.id, label: c.label, districtId: d.id, stake, reason });
      }
    }
  }
  let power = 0;
  let factionYes = 0;
  let factionAngry = 0;
  for (const f of state.factions) {
    const taste = FACTIONS[f.id] ?? {};
    const wants = law.reading.clauses.reduce((s, c) => s + (taste[c.instrument] ?? 0) * (c.push / 100) * law.force, 0) * 75;
    const own = byFaction.get(f.id);
    const people = own && own.weight > 0 ? own.sum / own.weight : 0;
    const stake = curveTo100(wants + people * 0.6);
    power += f.power;
    factionYes += f.power * agree(stake, 22);
    factionAngry += f.power * Math.max(0, -stake - 8) / 100;
    if (Math.abs(stake) >= 8) {
      const reason = Math.abs(wants) >= Math.abs(people * 0.6) ? (wants > 0 ? SAYS.want : SAYS.hate) : people > 0 ? SAYS.theirs : SAYS.against;
      stakes.push({ id: f.id, label: f.name, stake, reason });
    }
  }
  const harm = hurt / Math.max(1, everyone);
  const support = 100 * (0.7 * (yes / Math.max(1, loud)) + 0.3 * (factionYes / Math.max(1, power)));
  const anger = Math.min(100, 100 * (0.95 * (angry / Math.max(1, loud)) + 0.55 * (factionAngry / Math.max(1, power)) + 0.9 * harm));
  return { stakes: stakes.sort((a, b) => Math.abs(b.stake) - Math.abs(a.stake)), support: Math.round(support), anger, harm };
}
