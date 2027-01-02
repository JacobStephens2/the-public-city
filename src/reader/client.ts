import type { LawSense } from '../sim/laws/sense';
import type { Answer, Question } from './reader.worker';

/** The first Law may have to wait for the reader to download. After this long the clerk reads alone. */
const PATIENCE_MS = 30_000;

let worker: Worker | undefined;
let asked = 0;
const waiting = new Map<number, (sense?: LawSense) => void>();

function giveUp(): void {
  worker?.terminate();
  worker = undefined;
  for (const settle of waiting.values()) settle();
  waiting.clear();
}

function ask(text: string): Promise<LawSense | undefined> {
  return new Promise((settle) => {
    try {
      if (!worker) {
        worker = new Worker(new URL('./reader.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }: MessageEvent<Answer>) => {
          waiting.get(data.id)?.(data.sense);
          waiting.delete(data.id);
        };
        worker.onerror = giveUp;
      }
      const question: Question = { id: ++asked, text };
      waiting.set(question.id, settle);
      worker.postMessage(question);
    } catch {
      settle(undefined);
    }
  });
}

/** Starts fetching the reader, so it is ready by the time the player has finished writing. */
export function wakeReader(): void {
  if (typeof Worker === 'function') void ask('');
}

/** What the trained reader makes of a Law. Nothing when it cannot run here: the clerk then reads alone. */
export function readSense(text: string): Promise<LawSense | undefined> {
  if (typeof Worker !== 'function') return Promise.resolve(undefined);
  return Promise.race([ask(text), new Promise<undefined>((settle) => setTimeout(settle, PATIENCE_MS))]);
}
