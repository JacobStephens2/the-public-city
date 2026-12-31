import { getEraDef } from '../eras';
import { clamp, round1 } from '../rng';
import type { Cohort, District, DistrictId, GameState } from '../types';
import { cityCount, residents } from './population';
import { adoptOldSave, averageLife, editRecord, noLife, remember } from './record';
import { poundsToDollars } from './turn';

const COHORTS_KEPT = 5;
/** People each new group starts with, as a share of its District. */
const ARRIVING = 0.012;

const blend = (now: number, fresh: number, share: number) =>
  round1(now * (1 - share) + fresh * share);

/** Folds one group into another, so nobody is lost when small groups become one. */
function fold(into: Cohort, from: Cohort): void {
  const total = into.population + from.population || 1;
  const w = from.population / total;
  for (const k of ['wages', 'rentBurden', 'statusExclusion', 'institutionalAccess'] as const) {
    into[k] = blend(into[k], from[k], w);
  }
  if (into.franchise !== undefined && from.franchise !== undefined) {
    into.franchise = blend(into.franchise, from.franchise, w);
  }
  into.population = total;
}

/** Keeps a District's largest groups. Returns old Cohort id to the one it joined. */
function gather(d: District): Map<string, string> {
  const joined = new Map<string, string>();
  const byCount = [...d.cohorts].sort(
    (a, b) => b.population - a.population || a.id.localeCompare(b.id),
  );
  while (byCount.length > COHORTS_KEPT) {
    const small = byCount.pop()!;
    const home =
      byCount.find((c) => c.origin === small.origin) ??
      byCount.find((c) => c.socialClass === small.socialClass) ??
      byCount[0];
    fold(home, small);
    joined.set(small.id, home.id);
  }
  d.cohorts = d.cohorts.filter((c) => byCount.includes(c));
  return joined;
}

/**
 * Opens the next Era in the city the player made. `fresh` is that Era's own
 * starting city; only its new people, halls, lines, names and currents are used,
 * and they are added to what already stands.
 */
export function crossInto(prev: GameState, fresh: GameState): GameState {
  if (!prev.campaign) {
    prev = { ...prev };
    adoptOldSave(prev);
  }
  const prevDef = getEraDef(prev.eraId);
  const nextDef = getEraDef(fresh.eraId);
  const allies = prevDef.factionCarryoverMap ?? {};
  const moved = new Map<string, string>();
  const districts = {} as Record<DistrictId, District>;

  for (const id of Object.keys(fresh.districts) as DistrictId[]) {
    const was = prev.districts[id];
    const now = fresh.districts[id];
    const d: District = {
      ...was,
      name: now.name,
      historicalNote: now.historicalNote,
      svgPath: now.svgPath,
      labelPos: { ...now.labelPos },
      distanceFromCore: now.distanceFromCore,
      settled: was.settled || now.settled,
      marSpecialization: blend(was.marSpecialization, now.marSpecialization, 0.35),
      jacobsDiversity: blend(was.jacobsDiversity, now.jacobsDiversity, 0.35),
      cohorts: was.cohorts.map((c) => ({
        ...c,
        politicalAlignment: allies[c.politicalAlignment] ?? c.politicalAlignment,
        culturalVector: { ...c.culturalVector },
        flourishing: { ...c.flourishing },
      })),
      institutions: was.institutions.map((i) => ({ ...i, sourceIds: [...i.sourceIds] })),
    };
    if (was.civics ?? now.civics) d.civics = { ...(was.civics ?? now.civics)! };
    for (const [from, to] of gather(d)) moved.set(from, to);

    const count = d.cohorts.reduce((s, c) => s + c.population, 0);
    for (const c of now.cohorts) {
      if (d.cohorts.some((o) => o.origin === c.origin && o.socialClass === c.socialClass)) continue;
      d.cohorts.push({
        ...c,
        id: `${id}-new-${fresh.eraId}-${c.id}`,
        population: Math.max(45, Math.round(count * ARRIVING)),
        // They walk into the wages, rents and closed doors that are already here.
        wages: blend(c.wages, d.cohorts.reduce((s, o) => s + o.wages, 0) / d.cohorts.length, 0.5),
      });
    }
    for (const i of now.institutions) {
      const same = d.institutions.find((o) => o.kind === i.kind);
      if (same) same.strength = round1(clamp(same.strength + 6, 0, 98));
      else d.institutions.push({ ...i, sourceIds: [...i.sourceIds] });
    }
    districts[id] = d;
  }

  const pair = (c: { from: string; to: string }) => [c.from, c.to].sort().join('|');
  const open = new Set(prev.corridors.filter((c) => c.built).map(pair));
  const planned = new Set(fresh.corridors.map(pair));
  const corridors = [
    // A line the player opened is rebuilt in the new Era's fashion; one never opened still waits.
    ...fresh.corridors.map((c) => ({ ...c, built: open.has(pair(c)) })),
    ...prev.corridors.filter((c) => c.built && !planned.has(pair(c))).map((c) => ({ ...c })),
  ];

  const factions = fresh.factions.map((f) => {
    const was = prev.factions.find((p) => allies[p.id] === f.id);
    if (!was) return { ...f };
    return {
      ...f,
      power: was.power,
      legitimacy: was.legitimacy,
      patronageBias: blend(was.patronageBias, f.patronageBias, 0.2),
      institutionalInertia: blend(was.institutionalInertia, f.institutionalInertia, 0.2),
    };
  });

  const next: GameState = {
    ...prev,
    eraId: fresh.eraId,
    era: fresh.era,
    eraLabel: fresh.eraLabel,
    currencySymbol: fresh.currencySymbol,
    maxPoliticalCapital: fresh.maxPoliticalCapital,
    politicalCapital: clamp(Math.max(3, prev.politicalCapital), 0, fresh.maxPoliticalCapital),
    turn: 0,
    year: fresh.year,
    actionsTakenThisTurn: 0,
    treasury:
      prev.currencySymbol === fresh.currencySymbol ? prev.treasury : poundsToDollars(prev.treasury),
    eraFlags: {
      ...(prev.eraFlags ?? {}),
      [`from_${prevDef.id}`]: true,
      consolidated1854: prev.consolidated1854,
    },
    districts,
    corridors,
    factions,
    activeCurrents: fresh.activeCurrents,
    pendingInflection: null,
    // Seals and medals belong to one Era; the campaign record keeps the promises.
    petitions: undefined,
    lastTurnMigrations: [],
    lastTurnEvents: [],
    failure: null,
    eraComplete: false,
  };
  delete next.petitions;
  if (prev.laws && prev.currencySymbol !== fresh.currencySymbol) {
    // Each Law's account goes on in the new money.
    next.laws = prev.laws.map((l) =>
      l.ledger ? { ...l, ledger: { ...l.ledger, money: poundsToDollars(l.ledger.money) } } : l,
    );
  }
  if (prev.households) {
    next.households = prev.households.map((h) =>
      moved.has(h.cohortId) ? { ...h, cohortId: moved.get(h.cohortId)! } : h,
    );
  }

  const record = editRecord(next);
  const people = Math.round(residents(prev, cityCount(prev)));
  record.chapters.push({
    eraId: prevDef.id,
    endYear: prev.year,
    residents: people,
    averages: averageLife(record.era),
  });
  record.era = { turns: 0, sums: noLife() };
  remember(record, {
    year: next.year,
    kind: 'crossing',
    weight: 1,
    text: `${nextDef.label.split(' · ')[1]?.replace(/ \(.*/, '') ?? nextDef.label} began in the city you had made.`,
  });
  return next;
}
