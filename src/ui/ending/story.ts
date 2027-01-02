import { residents, peopleLabel } from '../../sim/campaign';
import type { Household } from '../../sim/households/types';
import type { Law } from '../../sim/laws/types';
import type { GameState } from '../../sim/types';
import { fullName, isAlive, obedienceWords, STATUS_WORDS } from '../laws/words';

/** What the last pages say, drawn from the save. No new facts, only the choosing. */

export interface LawLine { id: string; text: string; year: number; until: number; fate: string; stands: boolean }

/** The Laws worth printing: those still kept first, then the longest-lived. */
export function lawLines(state: GameState, most: number, standingOnly = false): { lines: LawLine[]; more: number } {
  const lived = (l: Law) => (l.status === 'standing' ? state.year : l.events.find((e) => e.kind === l.status)?.year ?? l.year) - l.year;
  const all = (state.laws ?? []).filter((l) => !standingOnly || l.status === 'standing').sort((a, b) => Number(b.status === 'standing') - Number(a.status === 'standing') || lived(b) - lived(a));
  const chosen = all.slice(0, most).sort((a, b) => a.year - b.year);
  return {
    more: all.length - chosen.length,
    lines: chosen.map((l) => ({
      id: l.id, text: l.text, year: l.year, until: l.year + lived(l), stands: l.status === 'standing',
      fate: l.status !== 'standing' ? `${STATUS_WORDS[l.status]} after ${lived(l)} years` : `${lived(l) ? `In force for ${lived(l)} years. ` : ''}${obedienceWords(l.compliance)}`,
    })),
  };
}

export interface FamilyLine { id: string; name: string; since: number; place: string; now: string; memory?: { text: string; year: number } }

/** The families still in the city, longest here first, with the last thing one of them said. */
export function familyLines(state: GameState, most: number): { lines: FamilyLine[]; gone: number } {
  const all = state.households ?? [];
  const here = all.filter((h) => !h.left && h.people.some((p) => isAlive(p, state.year))).sort((a, b) => a.arrived - b.arrived);
  const line = (h: Household): FamilyLine => {
    const living = h.people.filter((p) => isAlive(p, state.year));
    const head = living.find((p) => p.head) ?? living[0];
    const memory = living.flatMap((p) => p.memories).sort((a, b) => b.year - a.year)[0];
    return { id: h.id, name: h.surname, since: h.arrived, place: h.districtId, now: `${fullName(head, h)}, ${head.work}`, memory };
  };
  return { lines: here.slice(0, most).map(line), gone: all.length - here.length };
}

/** The turning points of a stretch of years, most telling first chosen, then put back in order. */
export function turningPoints(state: GameState, from: number, most: number): { year: number; text: string }[] {
  return [...(state.campaign?.moments ?? [])]
    .filter((m) => m.year >= from && m.kind !== 'crossing' && m.weight >= 2)
    .sort((a, b) => b.weight - a.weight || b.year - a.year)
    .slice(0, most)
    .sort((a, b) => a.year - b.year)
    .map((m) => ({ year: m.year, text: m.text.replace(` in ${m.year}`, '') }));
}

/** The city's size at the start and at the end of each Era played. */
export function growth(state: GameState): { year: number; people: string; size: number }[] {
  const c = state.campaign;
  if (!c) return [];
  const now = residents(state);
  const points = [...c.chapters.map((x) => ({ year: x.endYear, size: x.residents })), { year: state.year, size: now }];
  if (c.startYear === 1682) points.unshift({ year: 1682, size: 2500 });
  if (c.peak.year > points[0].year && c.peak.residents > now * 1.1 && !points.some((p) => Math.abs(p.year - c.peak.year) < 14))
    points.push({ year: c.peak.year, size: c.peak.residents });
  return points.sort((a, b) => a.year - b.year).map((p) => ({ ...p, people: peopleLabel(p.size) }));
}
