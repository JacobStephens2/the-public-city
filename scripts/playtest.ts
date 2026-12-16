// Run with npx vite-node scripts/playtest.ts. No browser, network or saved games.
import {
  advanceTurn,
  applyStewardAction,
  createInitialState,
  resolveInflectionChoice,
} from '../src/sim/engine';
import { ERA_ORDER } from '../src/sim/eras';
import {
  earnedSeals,
  petitionFloor,
  petitionMedal,
  petitionOffers,
  pledgePetition,
  urgentPetition,
} from '../src/sim/petitions';
import type { EraId, GameState } from '../src/sim/types';
import { suggestedResponses } from '../src/ui/petitionPresentation';

const plans = [
  'pass',
  'opening only',
  'stop at Bronze',
  'Old City only',
  'urgent only',
  'Atlas relief',
  'every third turn',
  'cheapest',
  'largest gain',
  'bold',
  'keep reserves',
] as const;
type Plan = (typeof plans)[number];

function govern(city: GameState, plan: Plan): GameState {
  const urgent = urgentPetition(city);
  if (
    plan === 'pass' ||
    (plan === 'opening only' && city.turn > 0) ||
    (plan === 'stop at Bronze' && petitionMedal(city)) ||
    (plan === 'every third turn' && city.turn % 3 !== 0) ||
    ((plan === 'urgent only' || plan === 'Atlas relief') && !urgent)
  )
    return city;

  if (plan === 'Old City only') {
    return city.turn % 2 === 0
      ? applyStewardAction(city, {
          type: 'invest-housing',
          districtId: 'old-city',
        })
      : city;
  }

  const [regular, bold] = petitionOffers(city);
  const offer =
    city.petitions?.active ??
    (plan === 'bold' && city.turn && bold ? bold : regular);
  if (!offer) return city;
  const { districtId, measure, target } = offer;
  const initial = city;
  while (true) {
    const now = petitionFloor(city.districts[districtId], measure);
    if (now >= target) return city;
    const best = suggestedResponses(city, offer)
      .filter((r) => !r.unavailable && r.value > now)
      .sort((a, b) =>
        plan === 'cheapest' ? a.cost - b.cost : b.value - a.value,
      )[0];
    if (
      !best ||
      (plan === 'keep reserves' && !urgent && city.treasury - best.cost < 40)
    )
      return city;
    if (city === initial && plan !== 'Atlas relief')
      city = pledgePetition(city, districtId);
    city = applyStewardAction(city, best.action);
    if (plan === 'cheapest' || plan === 'every third turn') return city;
  }
}

function campaign(era: EraId, plan: Plan, run: number) {
  let city = createInitialState(run ? 1000 + run : undefined, era);
  for (let step = 0; step < 100; step++) {
    if (city.failure || city.eraComplete) return city;
    const decision = city.pendingInflection;
    if (decision) {
      const choice = decision.options[run % decision.options.length];
      city = resolveInflectionChoice(city, choice.id);
    } else city = advanceTurn(govern(city, plan));
  }
  throw new Error(`Stalled in ${era} with ${plan}, run ${run}`);
}

const runs = 40;
const rows = [];
for (const era of ERA_ORDER) {
  for (const plan of plans) {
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
        ? Math.min(...losses) + '–' + Math.max(...losses)
        : '',
      bronzeOrBetter,
      avgSeals: (seals / runs).toFixed(1),
      avgFloor: (floor / runs).toFixed(1),
    });
  }
}
console.table(rows);
