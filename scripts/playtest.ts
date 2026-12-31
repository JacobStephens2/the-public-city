// One Era at a time, from its own opening. Whole campaigns are in scripts/campaign.ts.
// Run with npx vite-node scripts/playtest.ts. No browser, network or saved games.
import { advanceTurn, createInitialState, resolveInflectionChoice } from '../src/sim/engine';
import { ERA_ORDER } from '../src/sim/eras';
import { earnedSeals, petitionMedal } from '../src/sim/petitions';
import type { EraId } from '../src/sim/types';
import { followPetitions, petitionPlans, type PetitionPlan } from './strategies';

function campaign(era: EraId, plan: PetitionPlan, run: number) {
  let city = createInitialState(run ? 1000 + run : undefined, era);
  for (let step = 0; step < 100; step++) {
    if (city.failure || city.eraComplete) return city;
    const decision = city.pendingInflection;
    if (decision) {
      const choice = decision.options[run % decision.options.length];
      city = resolveInflectionChoice(city, choice.id);
    } else city = advanceTurn(followPetitions(city, plan));
  }
  throw new Error(`Stalled in ${era} with ${plan}, run ${run}`);
}

const runs = Number(process.argv[2] ?? 40);
const rows = [];
for (const era of ERA_ORDER) {
  for (const plan of petitionPlans) {
    let lostMandate = 0,
      otherLosses = 0,
      bronzeOrBetter = 0,
      seals = 0,
      floor = 0;
    const losses: number[] = [];
    for (let i = 0; i < runs; i++) {
      const city = campaign(era, plan, i);
      if (city.failure) {
        if (city.failure.id === 'legitimacy-collapse') lostMandate++;
        else otherLosses++;
        losses.push(city.turn);
      }
      if (petitionMedal(city)) bronzeOrBetter++;
      seals += earnedSeals(city).size;
      floor += city.portrait.equityFloor;
    }
    rows.push({
      era,
      plan,
      runs,
      lostMandate,
      otherLosses,
      lossTurns: losses.length
        ? Math.min(...losses) + ' to ' + Math.max(...losses)
        : '',
      bronzeOrBetter,
      avgSeals: (seals / runs).toFixed(1),
      avgFloor: (floor / runs).toFixed(1),
    });
  }
}
console.table(rows);
