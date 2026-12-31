import type { InstrumentId } from './types';

/** What each direction of a rule means, in words a player would use. Readers and the UI both use these. */
export interface InstrumentMeaning {
  id: InstrumentId;
  name: string;
  /** push > 0 */
  more: string;
  /** push < 0 */
  less: string;
}

const m = (id: InstrumentId, name: string, more: string, less: string): InstrumentMeaning => ({ id, name, more, less });

export const INSTRUMENTS: readonly InstrumentMeaning[] = [
  m('rent-limits', 'Rent limits', 'cap or freeze rents', 'free landlords to charge what they like'),
  m('tenant-security', 'Security for tenants', 'make eviction harder, protect leases', 'make eviction easier, clear people out'),
  m('home-building', 'Homes built', 'build homes, or make building easier', 'limit building, height or density, or pull homes down'),
  m('home-ownership', 'Ownership', 'help ordinary people own homes and land', 'gather ownership in few hands, or seize homes'),
  m('housing-standards', 'Housing standards', 'require repairs, space, fire safety', 'lift the building and repair rules'),
  m('land-tax', 'Tax on land', 'tax land, empty lots or great estates', 'exempt land and estates from tax'),
  m('general-tax', 'Taxes', 'raise taxes on people, pay or trade', 'cut or abolish taxes'),
  m('open-trade', 'Trade and business', 'open the port, free or subsidise business', 'tariffs, monopolies, limits or bans on trades'),
  m('price-limits', 'Price limits', 'cap the price of bread, fuel and other needs', 'let sellers charge anything'),
  m('debt-relief', 'Debt', 'forgive or ease debts, limit interest', 'punish debtors, free lenders'),
  m('poor-relief', 'Help for the poor', 'give money, food or care to those in need', 'cut relief, or send the poor to workhouses'),
  m('fair-pay', 'Pay', 'set a wage floor or raise pay', 'cap or cut pay'),
  m('shorter-hours', 'Hours of work', 'shorter days, days off, holidays', 'longer hours, compulsory work'),
  m('child-labor-ban', 'Child labor', 'keep children out of work', 'let or make children work'),
  m('unions', 'Unions', 'protect unions and strikes', 'ban or break unions'),
  m('safe-work', 'Safety at work', 'make owners answer for injuries', 'lift safety rules'),
  m('training', 'Training and jobs', 'open apprenticeships, make jobs', 'close trades to outsiders, cut jobs'),
  m('doctors', 'Doctors', 'free or public medicine', 'close or restrict medicine'),
  m('clean-water', 'Clean water and streets', 'waterworks, sewers, street cleaning', 'allow dumping and filth'),
  m('clean-air', 'Clean air and climate', 'limit smoke, noise and pollution', 'let works pollute freely'),
  m('quarantine', 'Contagion', 'quarantine, vaccination, isolation', 'forbid quarantine or vaccination'),
  m('safe-food', 'Safe food', 'inspect and clean up food and milk', 'let anything be sold'),
  m('temperance', 'Drink and drugs', 'ban, tax or limit drink, drugs or tobacco', 'make them legal, cheap or free'),
  m('parks', 'Parks and trees', 'parks, trees, gardens, playgrounds', 'build over or close green places'),
  m('equal-treatment', 'Equal treatment', 'forbid shutting people out by race, origin or class', 'separate, bar or mark people out'),
  m('voting', 'The vote', 'let more people vote', 'let fewer people vote'),
  m('womens-rights', "Women's rights", 'give women equal standing', 'restrict women'),
  m('newcomers', 'Newcomers', 'welcome and settle newcomers', 'bar, tax or expel newcomers'),
  m('free-worship', 'Worship', 'protect every faith and none', 'favor one faith, ban or burden others'),
  m('free-speech', 'Speech and press', 'protect speech, press and assembly', 'censor, ban meetings, jail critics'),
  m('freedom-from-bondage', 'Bondage', 'free the enslaved and indentured, forbid bondage', 'permit, extend or enforce bondage'),
  m('lenape-rights', 'Lenape rights', 'honor treaties, return or protect Lenape land', 'take Lenape land, break treaties'),
  m('patrols', 'Patrols', 'more police, searches, watchmen, cameras', 'fewer or no police'),
  m('harsh-punishment', 'Punishment', 'harsher sentences and prisons', 'milder, restorative, fewer prisons'),
  m('fair-courts', 'Courts', 'juries, lawyers, review of police and officials', 'trial without defense, unchecked officials'),
  m('weapon-limits', 'Weapons', 'limit guns and weapons', 'arm the people'),
  m('curfew', 'Curfew', 'limit where or when people may go', 'lift such limits'),
  m('defense', 'Defense and war', 'militia, forts, drafts, war', 'disarm, refuse war'),
  m('moral-codes', 'Moral codes', 'enforce dress, Sunday, dancing, marriage or manners', 'lift such rules'),
  m('clean-government', 'Honest government', 'merit hiring, audits, open books, no bribes', 'jobs for friends, sold offices, secrecy'),
  m('ward-power', 'Neighborhood power', 'let neighborhoods run their own affairs', 'gather power in City Hall'),
  m('steward-power', "The Steward's power", 'rule by decree, no elections, no limits', 'term limits, recall, checks on the Steward'),
  m('schools', 'Schools', 'open, free or better schools', 'close, charge for or restrict schools'),
  m('arts', 'Arts and libraries', 'libraries, theatres, music, museums', 'close or ban them'),
  m('festivals', 'Festivals', 'feasts, games, shared celebrations', 'forbid celebrations'),
  m('family-support', 'Families', 'support for parents, births and elders', 'limit births, break up or burden families'),
  m('transit', 'Transit', 'more, cheaper or free ferries, streetcars, trains', 'cut or charge more for them'),
  m('streets', 'Streets', 'paving, lamps, walking and cycling', 'let streets go'),
  m('motor-traffic', 'Motor traffic', 'highways, parking, cars first', 'limit or ban cars and trucks'),
  m('common-ownership', 'Shared ownership', 'public utilities, co-ops, commons', 'sell public things to private owners'),
  m('animals', 'Animals', 'protect animals', 'remove or use animals freely'),
  m('symbol', 'Custom', 'a bothersome custom or odd duty', 'a harmless or cheerful custom'),
];

export const INSTRUMENT_BY_ID = Object.fromEntries(INSTRUMENTS.map((i) => [i.id, i])) as Record<InstrumentId, InstrumentMeaning>;
