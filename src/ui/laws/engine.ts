/**
 * The one line to switch. `./fake` stands in until the law, household and
 * incident engines land. Then delete fake.ts and replace the line with:
 *
 *   export { proposeLaw, enactLaw, repealLaw, answerLaw, lawFutures, lawRecord } from '../../sim/laws';
 *   export { readLawLive } from '../../llm/lawReader';
 *   export { pendingIncident, resolveIncident } from '../../sim/incidents';
 */
export * from './fake';
