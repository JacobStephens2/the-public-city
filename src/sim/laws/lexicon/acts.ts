/**
 * What a law does to its object. `turn` is +1 when the act brings the object about and -1 when it takes it away,
 * so two take-aways make a gain: "ban the ban on beer".
 */
export interface Act {
  turn: 1 | -1;
  /** How far it goes, 0..100. */
  force: number;
  /** Lets an ordinary good or a general noun mean the right thing: see `TopicOptions.by`. */
  tag?: 'ban' | 'tax' | 'give' | 'cheap' | 'build' | 'close' | 'seize' | 'share' | 'cap' | 'require' | 'allow';
  /** Can end its clause and act on what came before: "taverns must close", "rents fall". */
  after?: true;
  /** Punishments: they condemn what they follow ("anyone who begs is whipped"). */
  penalty?: 'hard' | 'soft';
  /** Verb for a title: "Ban on", "New". */
  title?: string;
}

type Row = readonly [turn: 1 | -1, force: number, words: string, rest?: Omit<Act, 'turn' | 'force'>];

export const ACTS: readonly Row[] = [
  [-1, 85, 'ban, forbid, prohibit, outlaw, make ~ illegal, make it illegal, make it a crime, make ~ a crime, criminalize, proscribe, disallow, verboten, unlawful, veto on, bar from, nix, nuke the', { tag: 'ban', title: 'Ban on' }],
  [-1, 85, 'illegal, crime, against the law, not allow, not allow to, not permit, off limits, offense, misdemeanor, felony, criminal offense, taboo, haram', { tag: 'ban', after: true, title: 'Ban on' }],
  [-1, 85, 'has to go, have to go, must go, go away, gotta go, needs to go, need to go away, begone, be gone, turn off, turn ~ off, switch off, pack it in', { tag: 'ban', after: true, title: 'End of' }],
  [-1, 55, 'slow down, slow, quiet down, tone down, calm down', { after: true, title: 'Less' }],
  [-1, 90, 'bury ~ plan, bury the plan, abolish, get rid of, do away with, eliminate, eradicate, scrap, repeal, end, put an end to, no more, stamp out, wipe out, rid ~ of, axe, dismantle, disband, dissolve, erase, bin the, ditch, kill off, phase out, purge', { tag: 'ban', title: 'End of' }],
  [-1, 75, 'nuisance, public nuisance, deemed a nuisance, stop, cease, halt, prevent, quit, cancel, call off, keep ~ from, desist, knock it off, cut it out', { tag: 'ban', after: true, title: 'End of' }],
  [-1, 75, 'taken out, taken off, torn out, torn down, ripped out, remove, take away, take down, tear down, knock down, pull down, bulldoze, demolish, destroy, smash, burn down, burn, rip up, rip out, tear up, throw out, throw away, get ~ out of, clear away, chop down, cut down, dig up, blow up, melt down, level', { tag: 'ban', title: 'No more' }],
  [-1, 75, 'seize, confiscate, impound, expropriate, commandeer, take over', { tag: 'seize', title: 'Seizure of' }],
  [-1, 70, 'refuse, deny, say no to, turn away, reject, exclude, withhold, deprive, strip ~ of, bar, keep out, lock out, shut out, kick out, throw ~ out, drive out, expel, evacuate, run ~ out of, get out, leave town, not welcome, must leave, have to leave, out of ~ city by, out of ~ city, out of town by, break up, bust up, chase out, chase, ostracize, shun, send away, ship ~ away, ship off, boot out, cast out, evict from', { tag: 'ban', after: true, title: 'No' }],
  [-1, 55, 'cut, reduce, lower, cut back, cut down on, decrease, shrink, lessen, slash, trim, curb, less, fewer, scale back, diminish, bring down, drop, drive down, water down, weaken, minimize, get ~ down, defund, dial back, ease, crack down on, clamp down on, fight against, tackle, combat, discourage, half as many', { after: true, title: 'Less' }],
  [-1, 55, 'cap, limit, restrict, ceiling, at most, maximum, no higher than, no more than, not more than, cap at, freeze, regulate, ration of, control, hold down, keep ~ down, rein in, max, up to only, crackdown', { tag: 'cap', after: true, title: 'Limit on' }],
  [-1, 65, 'empty by, close, shut, shut down, close down, board up, padlock, suspend, shutter', { tag: 'close', after: true, title: 'Closing of' }],
  [-1, 65, 'halve, cut in half, cut ~ in half, half as much, slash ~ by half, half, reduce by half', { tag: 'cheap', after: true, title: 'Half the' }],
  [-1, 40, 'tax, tax on, taxes on, levy on, duty on, surcharge on, fee on, fee for, charge for, charge ~ for, license for, license, permit for, permit required', { tag: 'tax', title: 'Tax on' }],
  [-1, 60, 'excuse, spare, stricken, strike from, struck from, lose, avoid, skip, free of, free from, exempt from, exempt, get out of, opt out, away from, opt out of, forgive, waive, lift, relax, loosen, undo, roll back, revoke, rescind, withdraw, overturn, strike down, reverse, dodge, evade, give up, hand over, surrender, neglect, ignore, waste, abandon, fail to, never again, exemption', { after: true, title: 'End of' }],
  [-1, 65, 'too many, too much, too high, too loud, too expensive, too long, excessive, sick of, tired of, fed up with, hate, enough of, had enough of, down with, screw, to hell with, sucks, suck, stupid, gross, bad, terrible, awful, evil, horrible, disgusting, over with, too rich, too powerful, fight', { after: true, title: 'Less' }],
  [-1, 50, 'harder to, make it harder, difficult to, discourage people from', { title: 'Less' }],
  [-1, 65, 'bother, bothered, disturb, molest, persecute, hurt, harm, attack, insult, bully, mistreat, hit, beat up, beat, mock, spit on, silence, muzzle, crush, oppress', { tag: 'ban', title: 'No harm to' }],
  [-1, 60, 'without, without any', { title: 'No' }],
  [-1, 45, 'sell off, get rid', { tag: 'ban' }],
  [-1, 60, 'part from, parted from, part ~ from, separate ~ from, split up, force ~ out, push out, separate from, keep ~ apart, keep apart, keep ~ separate, keep ~ away, stay away, mark ~ as, mark as, brand as, blame, hunt down, round up, detain, intern, put ~ in camp', { tag: 'ban', title: 'No' }],

  [1, 55, 'allow, let, permit, may, legal, legalize, lawful, authorize, permitted, decriminalize, welcome, admit, accept, approve, enable, entitle, unban, free to, able to, right to, have the right to, has the right to, as of right, be allowed', { tag: 'allow', after: true, title: 'Right to' }],
  [1, 65, 'require, mandatory, compulsory, mandate, make sure, ensure, enforce, demand, oblige, compel, force, order, insist, have to, must have, need to have, obligatory, make everyone, make ~ mandatory, uphold, see to it', { tag: 'require', after: true, title: 'Required:' }],
  [1, 70, 'lodge, hand the, hand them, hand him, hand her, give, provide, supply, city pay, city will pay, city shall pay, city must pay, city pay for, guarantee, offer, hand ~ out, distribute, get, receive, grant, issue, send, deliver, donate, share out, fund, pay for, finance, subsidize, invest in, sponsor, bankroll, spend on, spend ~ on, spend more on, put money into, budget for, endow, support, hand out ~ to, hand it out, buy ~ for, set aside, fill', { tag: 'give', title: 'Public' }],
  [1, 75, 'free, for free, for nothing, toll free, free of charge, at no cost, no charge, no cost, costs nothing, gratis, on the house, paid by the city, at public expense', { tag: 'give', after: true, title: 'Free' }],
  [1, 55, 'cheap, cheaper, affordable, inexpensive, low cost, discount, discounted, reduced price, half off, half price, half rate, half the rate, half fare, half ~ rate, for a penny, for a dollar, one penny', { tag: 'cheap', after: true, title: 'Cheap' }],
  [1, 65, 'set, build, construct, open, create, establish, set up, start, launch, lay out, install, plant, erect, make more, put in, put up, add, dig, design, organize, hire, recruit, train more, introduce, bring in, produce, raise up, new, opening', { tag: 'build', after: true, title: 'New' }],
  [1, 60, 'raise, increase, higher, expand, extend, boost, strengthen, more, double down, grow, rise, bigger, larger, longer, enlarge, up the, hike, ramp up, step up, widen, go up, better, improve, upgrade, faster, plenty of, lots of, many more, as many ~ as, as much ~ as, upgrade the, not enough, too few, too little, need more, want more, modernize the, stronger', { after: true, title: 'More' }],
  [1, 75, 'double, triple, quadruple, twice, twice as many, twice as much, three times', { after: true, title: 'Double' }],
  [1, 60, 'protect, defend, keep, save, preserve, respect, honor, encourage, promote, reward, bring back, restore, reopen, revive, return, celebrate, love, encourage people to, protected, safeguard, help, assist, aid, look after, take care of, care for, feed, house the, shelter the, rescue, settle, embrace, incentivize, conserve, prioritize, long live, support for, hooray for, tolerate', { title: 'Protection for' }],
  [1, 60, 'easier to, make it easier, make it easy, simpler, simplify, fast track', { title: 'Easier' }],
  [1, 60, 'share, split, divide, pool', { tag: 'share', title: 'Shared' }],
  [1, 55, 'at least, minimum, no less than, not less than, no fewer than, no lower than, floor of', { tag: 'require', title: 'At least' }],
  [1, 65, 'replace with, swap ~ for, turn ~ into', { title: 'New' }],

  [-1, 80, 'jail, prison, jailed, imprison, arrest, go to jail, goes to prison, go to prison, sent to prison, sent to jail, send ~ to jail, send ~ to prison, put ~ in jail, put ~ in prison, thrown in jail, throw ~ in jail, throw ~ in prison, throw ~ in the dungeon, behind bars, lock up, locked up, lock ~ up, life in prison, years in prison, month in jail, days in jail, whip, whipped, whipping, flog, flogged, lash, stocks, the stocks, pillory, hang, hanged, hung, execute, put to death, death penalty, death, death sentence, sentenced to death, punished with death, punishable by death, behead, shot, be shot, killed, guillotine, off with ~ head, torture, brand, branded, lose ~ hand, lose ~ head, chop off ~ hand, cut off ~ hand, exile, exiled, banish, banished, gallows, hard labor, solitary, crucify, tar and feather, drown, burn at the stake, burned alive, thrown in the river, thrown in the delaware', { penalty: 'hard', title: 'Punishment for' }],
  [-1, 55, 'pay ~ fine, fine, fined, fines for, penalize, penalty, penalties, punish, punished, punishable, prosecute, prosecuted, guilty, guilty of, pay a fine, pays a fine, # fine, ticket, ticketed, big fine, heavy fine, sued, be sued, loses his license, lose ~ license, lose their license, lose ~ badge, lose ~ job, lose ~ furniture, lose ~ property, lose ~ farm, lose ~ post, dismissed, dismiss, sacked, get sacked, be sacked, lose ~ pension, lose ~ seniority, out of business, community service, pay double, pay extra, in trouble, be fired, shame, public shaming, held liable, liable, disgrace, forfeits', { penalty: 'soft', title: 'Fines for' }],
];

/** Turn the sense of what follows. */
export const NEGATIONS = 'no, not, never, nobody, no one, none, neither, nor, nothing, not a single, by no means, no person, no man, no citizen, zero, cannot';
/** "Only nurses may sell drugs" shuts out the rest. */
export const ONLY = 'only, solely, exclusively, just the, none but, nobody but, nobody except, no one but, no one except, reserved for';
/** What follows is carved out of the rule. */
export const EXCEPTIONS = 'notwithstanding, unless, except, except for, excepting, other than, apart from, aside from, but not, excluding, save for, barring, not counting, does not apply to, are exempt, is exempt';
/** What follows is why, or until when, not what. */
export const REASONS = 'so none, so nobody, so no one, so they can not, so that no one, so that nobody, so that none, whereas, in lieu of, for want of, provided that, by how many, by number of, by how much, by the number of, according to, because, since, due to, as punishment, in case, until, till, til, when, whenever, while, after, before, during, so long as, as long as, if, whether, than, like, as if, such as, once, even if, even though, although, though, regardless whether, not even, no matter what, no matter who, no matter how, for the sake of, in memory of, in honor of, in the name of';
/** What follows is the aim: read as something wanted. */
export const AIMS = 'so that, proceeds, the proceeds, so everyone, use ~ money to, use it to, use half for, use half to, half for, half to, and half for, rest for, rest to, use it for, spend it on, go to, goes to, in order to, to pay for, to fund, and use ~ to fund, and use ~ to pay for, use ~ money for, spend ~ money on, to help, to support, to build, to protect, to feed, to improve, to give, to provide, to make sure, to buy, go towards, go toward, for the benefit of, proceeds to, and give, and put ~ into, with the money, the money goes, money goes to, revenue goes to';
/** What follows is where the money comes from. */
export const FUNDING = 'pay for it with, pay for it by, pay for that with, paid with, paid by, paid for by, paid for with, paid for from, paid from, funded by, funded with, funded from, financed by, out of, using ~ from a tax, with a tax on, by a tax on, by taxing, by raising taxes on';
/** The second thing is wanted in place of the first. */
export const SWAPS = 'instead of, rather than, in place of';
export const MUST = 'must, shall, should, ought to, ought, has to, have to, need to, needs to, will, is to, are to, required to, obliged to, forced to, made to, better, got to, supposed to, expected to, be made to, bound to';
export const MAY = 'may, may elect to, elect to, choose to, may choose, can, could, might, allowed to, permitted to, entitled to, free to, able to, get to, has the right to, have the right to, have a right to, has a right to, be allowed to, eligible to, welcome to';

/** Marks people may be sorted by: "because of race, religion or national origin". */
export const GROUNDS = 'race, color, religion, faith, creed, sex, gender, origin, national origin, nationality, disability, orientation, sexual orientation, ancestry, skin, skin color, accent, language, birth, rank, class, income, age, wealth, where they come from, background, looks, race or color';
/** "Whoever breaks it goes to jail" only adds teeth. */
export const BREACHES = 'break it, break this law, break this rule, break the law, break the rule, break these rule, disobey this, violate, violator, violate this law, refuse to comply, do not comply, fail to comply, offender, not obey, ignore this law, second offense, first offense, repeat offender, break this, caught break';

/** Extra push or less of it. */
export const LOUDER = 'all, every, any, total, totally, complete, completely, entirely, absolutely, absolute, forever, always, everywhere, everyone, permanently, at all, whatsoever, period, ever, universal, entire, whole, fully, strictly, strict, severe, steep, heavy, heavily, huge, massive, massively, drastically, immediately, anywhere, under any circumstances, no exceptions, on pain of death, citywide, nobody, no one, extremely, very, big, high';
export const SOFTER = 'some, slightly, a little bit, a bit, somewhat, modest, modestly, mild, gently, gradually, slowly, partly, partially, small, tiny, few, maybe, perhaps, try to, where possible, encourage, encouraged, encourages, voluntary, optional, sometimes, occasionally, one day, trial, pilot program, a few, nudge, ask people to, ask everyone to, moderate, moderately, temporary, temporarily, once a month, once a year, once a week, please, consider';
