import { useEffect, useState } from 'react';
import type { LawFutures, LawReading } from '../../sim/laws/types';
import type { GameState } from '../../sim/types';
import type { LawAnswer, LawTask } from './futures.worker';

/** Runs one long calculation away from the page. Returns a way to drop it. */
function startLawTask(task: LawTask, onAnswer: (answer: LawAnswer) => void): () => void {
  let live = true;
  const answer = (a: LawAnswer) => { if (live) onAnswer(a); };
  const onPage = () => {
    // No worker here: wait for a paint, then do it on the page.
    window.setTimeout(() => {
      if (!live) return;
      void import('./futures.worker').then(({ runLawTask }) => { if (live) runLawTask(task, answer); }).catch(() => answer({ kind: 'failed' }));
    }, 60);
  };
  let worker: Worker | null = null;
  try {
    worker = new Worker(new URL('./futures.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<LawAnswer>) => answer(e.data);
    worker.onerror = () => { worker?.terminate(); worker = null; if (live) onPage(); };
    worker.postMessage(task);
  } catch {
    onPage();
  }
  return () => { live = false; worker?.terminate(); };
}

/** The city with and without a Law, filled in as it is worked out. */
export function useLawFutures(state: GameState, text: string, reading: LawReading | null, years = 100) {
  const [result, setResult] = useState<{ futures: LawFutures | null; done: boolean; failed: boolean }>({ futures: null, done: false, failed: false });
  useEffect(() => {
    setResult({ futures: null, done: false, failed: false });
    if (!reading) return;
    return startLawTask({ kind: 'futures', state, text, reading, years }, (a) => {
      if (a.kind === 'futures') setResult({ futures: a.futures, done: a.done, failed: false });
      else setResult({ futures: null, done: true, failed: true });
    });
    // The text belongs to its Reading, so a new Reading is the only reason to start again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, reading, years]);
  return result;
}

/** What a standing Law has done, against the city it might have been. Null while it is worked out. */
export function useLawRecord(state: GameState, lawId: string | null): string[] | null {
  const [lines, setLines] = useState<string[] | null>(null);
  useEffect(() => {
    setLines(null);
    if (!lawId) return;
    return startLawTask({ kind: 'record', state, lawId }, (a) => setLines(a.kind === 'record' ? a.lines : []));
  }, [state, lawId]);
  return lines;
}
