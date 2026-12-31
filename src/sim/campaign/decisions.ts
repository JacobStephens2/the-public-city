import type { GameState, InflectionOption, InflectionPoint } from '../types';
import { editRecord, remember } from './record';

/** Finishes the sentence "You ...". These are the player's choices, not history's. */
const YOU: Record<string, string> = {
  'honor-shackamaxon': 'kept faith with the Lenape at Shackamaxon',
  'enforce-purchase': 'took the Lenape land by a trick and a fast walk',
  'charter-border-commissions': 'drew hard borders around the Lenape towns',
  'charter-mutual-inclusion': 'opened the trades to Black Philadelphians and chartered their mutual-aid society',
  'separate-toleration': 'let Black Philadelphians gather but kept them out of the guilds',
  'restrictive-ordinances': 'shut Black workers out of the trades',
  'biopolitical-sanitation-alliance': 'answered yellow fever with clean water and neighbors paid to nurse the sick',
  'disciplinary-cordon': 'answered yellow fever with armed guards at the docks',
  'laissez-faire-flight': 'left the fever to charity while those who could afford it fled',
  'civic-mediation-charter': 'brought both sides to one table after the riots of 1844',
  'militia-crackdown': 'sent the militia into the streets in 1844',
  'ward-patronage-truce': 'bought peace in 1844 by handing each side its own turf',
  'rational-legal-consolidation': 'joined the towns into one city with fair rules for hiring',
  'contractor-machine-consolidation': 'joined the towns by cutting the contractors in',
  'confederated-districts': 'let the towns around the city go on ruling themselves',
  'enforce-integrated-streetcars': 'opened every streetcar to every rider',
  'compromise-late-cars': 'let the streetcars go on separating riders',
  'municipal-franchise-oversight': 'made the streetcar companies serve the public',
  'special-prosecution-reform': 'guarded the polls and cleaned up the ward police',
  'disciplinary-militia-patrols': 'met the election riot with curfews and soldiers',
  'let-courts-drop-indictments': 'let the men who killed at the polls walk free',
  'merit-trades-and-housing': 'took on the machine with fair hiring and better homes',
  'vare-public-works-compact': 'gave the paving contracts to the machine',
  'municipal-league-austerity': 'audited the machine but offered nobody work',
  'arbitration-union-halls': 'sat mill owners and strikers down together in 1910',
  'police-cordon-open-shop': 'broke the strike of 1910 with mounted police',
  'cancel-parade-biopolitical-clinics': 'called off the parade in 1918 and opened clinics instead',
  'march-parade-delayed-response': 'let the parade march in 1918 while influenza spread',
  'municipal-cooperative-credit': 'lent repair money to the blocks the banks had redlined',
  'endorse-redline-suburbs': 'let the banks draw red lines around whole neighborhoods',
  'uphold-integrated-operators': 'stood by the first Black trolley operators in 1944',
  'defer-promotions-settlement': 'put off the Black trolley operators to end the strike',
  'adopt-alexander-charter': 'signed a charter with civil rights at its heart',
  'merit-without-chr': 'signed a tidy charter and left civil rights out of it',
  'fund-oic-unified-jobs': 'paid for job training in the neighborhoods that needed it',
  'pidc-downtown-only': 'spent the renewal money downtown',
  'cancel-crosstown-neighborhood-rehab': 'stopped the Crosstown Expressway and repaired homes in its path',
  'build-expressway-trench': 'cut an expressway through South Street',
  'oversight-and-restitution': 'rehoused the families of Osage Avenue and put police under citizen review',
  'closed-ranks-containment': 'closed ranks after the fire on Osage Avenue',
  'negotiate-pilot-schools': 'got the universities to help pay for the schools',
  'unconditional-tax-exemption': 'asked the universities for nothing',
  'loop-and-abatement-rebalance': 'helped longtime owners keep homes they could no longer afford to be taxed on',
  'keep-full-abatement-market': 'kept the tax break for new houses and let old owners fend for themselves',
  'transit-canopy-green-compact': 'saved the trains and planted shade on the hottest blocks',
  'doomsday-service-cuts': 'cut the trains and buses to balance the books',
  'charter-2050-commons': 'put land in the hands of the neighbors who live on it',
  'market-skyline-growth': 'sold the skyline to the highest bidder',
};

const HARMFUL = new Set([
  'enforce-purchase', 'charter-border-commissions', 'separate-toleration', 'restrictive-ordinances',
  'disciplinary-cordon', 'laissez-faire-flight', 'militia-crackdown', 'ward-patronage-truce',
  'contractor-machine-consolidation', 'compromise-late-cars', 'disciplinary-militia-patrols',
  'let-courts-drop-indictments', 'vare-public-works-compact', 'police-cordon-open-shop',
  'march-parade-delayed-response', 'endorse-redline-suburbs', 'defer-promotions-settlement',
  'merit-without-chr', 'pidc-downtown-only', 'build-expressway-trench', 'closed-ranks-containment',
  'unconditional-tax-exemption', 'keep-full-abatement-market', 'doomsday-service-cuts',
  'market-skyline-growth',
]);

/** True if the choice left some neighbors worse off so that others need not be bothered. */
export const harmful = (optionId: string): boolean => HARMFUL.has(optionId);

/** "You kept faith with the Lenape at Shackamaxon." */
export function decisionSentence(optionId: string): string | undefined {
  return YOU[optionId] && `You ${YOU[optionId]}.`;
}

export function noteDecision(
  state: GameState,
  point: InflectionPoint,
  option: InflectionOption,
): void {
  const record = editRecord(state);
  record.decisions.push({ id: point.id, optionId: option.id, year: point.year });
  remember(record, {
    year: point.year,
    kind: 'decision',
    weight: 5,
    text: decisionSentence(option.id) ?? `You chose: ${option.label}.`,
  });
}
