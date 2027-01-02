/** One campaign, 1682 to 2050: what crosses between Eras, what projects are worth, what the city remembers. */
export type { CampaignRecord, Difficulty, LifeSums, Moment, TrustCause } from './types';
export { DIFFICULTY, closeTurn, expectedFloor, idleChestCost, openTurn, poundsToDollars, purseShare, taxFactor, tradeSwing, upkeepPaid } from './turn';
export { cityCount, openingScale, peopleLabel, residents, residentsAt, residentsLabel } from './population';
export { foundOrRenew, homesBuilt, noteProject, projectFit, projectReturns, worksUpkeep } from './projects';
export { averageLife, measureLife, openRecord } from './record';
export { crossInto } from './crossing';
export { decisionSentence, noteDecision } from './decisions';
export { ENDINGS, legacyOf, type EndingId, type Legacy } from './legacy';
