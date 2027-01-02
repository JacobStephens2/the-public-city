import type { LawSense } from '../sim/laws/sense';
import { type SenseReader, openReader } from './index';

/** Players keep this file for good, so a new reader needs a new name. */
const FILE = '/assets/reader/laws-1.bin';

/** Empty words only ask the reader to get ready. */
export type Question = { id: number; text: string };
/** No sense means the reader could not be opened. */
export type Answer = { id: number; sense?: LawSense };

let reader: Promise<SenseReader> | undefined;

async function open(): Promise<SenseReader> {
  const res = await fetch(FILE);
  if (!res.ok) throw new Error(`No reader file (${res.status})`);
  return openReader(await res.arrayBuffer());
}

const post = self.postMessage as (answer: Answer) => void;

self.onmessage = async ({ data: { id, text } }: MessageEvent<Question>) => {
  try {
    const read = await (reader ??= open());
    post(text ? { id, sense: read(text) } : { id });
  } catch {
    reader = undefined;
    post({ id });
  }
};
