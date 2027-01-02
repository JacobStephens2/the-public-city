import type { LawFutures, LawReading } from '../../sim/laws/types';
import type { GameState } from '../../sim/types';
import { lawFutures, lawRecord } from './engine';

export type LawTask =
  | { kind: 'futures'; state: GameState; text: string; reading: LawReading; years: number }
  | { kind: 'record'; state: GameState; lawId: string };

export type LawAnswer =
  | { kind: 'futures'; futures: LawFutures; done: boolean }
  | { kind: 'record'; lines: string[] }
  | { kind: 'failed' };

const lastYear = (f: LawFutures) => f.withLaw[f.withLaw.length - 1].year;

/** Posts the whole comparison first, then fills in the years between for the maps. */
export function runLawTask(task: LawTask, post: (answer: LawAnswer) => void): void {
  if (task.kind === 'record') {
    post({ kind: 'record', lines: lawRecord(task.state, task.lawId) });
    return;
  }
  const { state, text, reading, years } = task;
  const full = lawFutures(state, text, reading, years);
  if (full.frames?.length) {
    post({ kind: 'futures', futures: full, done: true });
    return;
  }
  const today = Object.fromEntries(Object.entries(full.byDistrict).map(([id, d]) => {
    const now = state.districts[id as keyof typeof state.districts];
    const people = now.cohorts.reduce((n, c) => n + c.population, 0) || 1;
    const mean = (f: (c: (typeof now.cohorts)[number]) => number) => now.cohorts.reduce((n, c) => n + f(c) * c.population, 0) / people;
    const rent = mean((c) => c.rentBurden), life = mean((c) => c.flourishing.overall);
    return [id, now.cohorts.length ? { rentWith: rent, rentWithout: rent, flourishingWith: life, flourishingWithout: life } : d];
  })) as LawFutures['byDistrict'];
  let frames = [{ year: state.year, byDistrict: today }, { year: lastYear(full), byDistrict: full.byDistrict }];
  post({ kind: 'futures', futures: { ...full, frames }, done: false });
  for (const part of [0.1, 0.25, 0.5, 0.75]) {
    const step = lawFutures(state, text, reading, Math.round(years * part));
    const year = lastYear(step);
    if (frames.some((f) => f.year === year)) continue;
    frames = [...frames, { year, byDistrict: step.byDistrict }].sort((a, b) => a.year - b.year);
    post({ kind: 'futures', futures: { ...full, frames }, done: false });
  }
  post({ kind: 'futures', futures: { ...full, frames }, done: true });
}

// Only inside a worker: the page can also import runLawTask when workers are not to be had.
if (typeof document === 'undefined' && typeof self !== 'undefined') {
  self.onmessage = (e: MessageEvent<LawTask>) => {
    try {
      runLawTask(e.data, (answer) => self.postMessage(answer));
    } catch {
      self.postMessage({ kind: 'failed' } satisfies LawAnswer);
    }
  };
}
