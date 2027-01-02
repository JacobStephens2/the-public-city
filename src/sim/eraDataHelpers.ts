import { computeCohortFlourishing } from './flourishing';
import type { Cohort, District, DistrictId } from './types';

export const DISTRICT_GEOMETRY: Record<
  DistrictId,
  { svgPath: string; labelPos: { x: number; y: number }; distanceFromCore: number }
> = {
  manayunk: {
    svgPath: 'M 88 55 L 185 45 L 195 142 L 96 155 Z',
    labelPos: { x: 140, y: 102 },
    distanceFromCore: 4.5,
  },
  germantown: {
    svgPath: 'M 192 38 L 336 32 L 340 156 L 200 150 Z',
    labelPos: { x: 266, y: 95 },
    distanceFromCore: 3.8,
  },
  frankford: {
    svgPath: 'M 344 38 L 510 56 L 486 168 L 346 160 Z',
    labelPos: { x: 422, y: 108 },
    distanceFromCore: 3.9,
  },
  kensington: {
    svgPath: 'M 348 166 L 484 174 L 468 278 L 348 272 Z',
    labelPos: { x: 414, y: 224 },
    distanceFromCore: 1.8,
  },
  'spring-garden': {
    svgPath: 'M 218 225 L 342 225 L 342 350 L 214 350 Z',
    labelPos: { x: 278, y: 290 },
    distanceFromCore: 1.6,
  },
  'northern-liberties': {
    svgPath: 'M 346 276 L 466 282 L 456 354 L 346 354 Z',
    labelPos: { x: 404, y: 318 },
    distanceFromCore: 1.1,
  },
  'center-square': {
    svgPath: 'M 214 356 L 342 356 L 342 436 L 218 436 Z',
    labelPos: { x: 278, y: 398 },
    distanceFromCore: 0.7,
  },
  'old-city': {
    svgPath: 'M 346 356 L 456 356 L 446 436 L 346 436 Z',
    labelPos: { x: 398, y: 398 },
    distanceFromCore: 0.2,
  },
  southwark: {
    svgPath: 'M 336 440 L 444 440 L 424 514 L 336 514 Z',
    labelPos: { x: 386, y: 478 },
    distanceFromCore: 1.0,
  },
  moyamensing: {
    svgPath: 'M 222 440 L 332 440 L 332 514 L 226 514 Z',
    labelPos: { x: 277, y: 478 },
    distanceFromCore: 1.4,
  },
  passyunk: {
    svgPath: 'M 216 518 L 410 518 L 372 586 L 236 584 Z',
    labelPos: { x: 308, y: 552 },
    distanceFromCore: 2.8,
  },
  'west-philly': {
    svgPath: 'M 52 292 L 182 292 L 194 494 L 62 490 Z',
    labelPos: { x: 124, y: 392 },
    distanceFromCore: 2.6,
  },
};

export function makeCohort(partial: Omit<Cohort, 'flourishing'>): Cohort {
  return {
    ...partial,
    flourishing: {
      materialSecurity: 50,
      bodilyHealth: 50,
      socialBelonging: 50,
      dignityInclusion: 50,
      civicVoice: 50,
      overall: 50,
    },
  };
}

export function buildDistrict(
  id: DistrictId,
  data: Omit<District, 'id' | 'svgPath' | 'labelPos' | 'distanceFromCore'>,
): District {
  const geom = DISTRICT_GEOMETRY[id];
  return {
    id,
    svgPath: geom.svgPath,
    labelPos: { ...geom.labelPos },
    distanceFromCore: geom.distanceFromCore,
    ...data,
  };
}

/** Scores each Cohort. `scale` turns a table written for a small city into one of the right size. */
export function finalizeDistricts(
  raw: Record<DistrictId, District>,
  scale = 1,
): Record<DistrictId, District> {
  for (const district of Object.values(raw)) {
    district.jobs = Math.round(district.jobs * scale);
    district.housingCapacity = Math.round(district.housingCapacity * scale);
    for (const c of district.cohorts) c.population = Math.round(c.population * scale);
    district.cohorts = district.cohorts.map((c) => ({
      ...c,
      flourishing: computeCohortFlourishing(c, district),
    }));
  }
  return raw;
}
