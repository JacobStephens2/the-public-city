import type { LawSense } from '../sim/laws/sense';
import type { InstrumentId, LawGroup } from '../sim/laws/types';
import { type Shape, createEncoder, exp } from './encoder';
import { createTokenizer } from './wordpiece';

/** What the file says about itself, before its numbers begin. */
interface Header {
  shape: Shape;
  instruments: InstrumentId[];
  groups: LawGroup[];
  vocab: string[];
}

export type SenseReader = (text: string) => LawSense;

/** How sure the reader must be to name a second rule, or a group of people. */
const SURE_OF_RULE = 0.6;
const SURE_OF_GROUP = 0.5;
const MAX_RULES = 5;

const chance = (x: number) => 1 / (1 + exp(-x));

/**
 * Opens a trained reader. `file` is made by `scripts/reader/export.py`. The same words always give the same answer,
 * on any machine, and nothing leaves it.
 */
export function openReader(file: ArrayBuffer): SenseReader {
  const length = new DataView(file).getUint32(0, true);
  const { shape, instruments, groups, vocab } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, length))) as Header;
  const encode = createEncoder(shape, new Uint8Array(file, 4 + length));
  const tokenize = createTokenizer(vocab);

  return (text) => {
    const { main, any, size, who } = encode(tokenize(text, shape.limit));
    // Two answers for each Instrument, one each way; the last answer of `main` is "not a Law".
    const first = main.indexOf(Math.max(...main));
    if (first === instruments.length * 2) return { rules: [] };
    const more = [...any.keys()].filter((i) => chance(any[i]) >= SURE_OF_RULE).sort((a, b) => any[b] - any[a]);
    const chosen: number[] = [];
    for (const i of [first, ...more]) if (chosen.length < MAX_RULES && !chosen.some((c) => c >> 1 === i >> 1)) chosen.push(i);
    return {
      rules: chosen.map((i) => ({
        instrument: instruments[i >> 1],
        push: Math.round(100 * chance(size[i])) * (i % 2 ? -1 : 1),
        who: groups.filter((_, g) => chance(who[i * groups.length + g]) >= SURE_OF_GROUP),
      })),
    };
  };
}
