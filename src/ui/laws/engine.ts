/** The simulation as the law screens see it. */
export { proposeLaw, enactLaw, repealLaw, answerLaw, lawFutures, lawRecord } from '../../sim/laws';
export { pendingIncident, resolveIncident } from '../../sim/incidents';
export { readLawLive } from '../../llm/lawReader';
export { wakeReader } from '../../reader/client';
