import { BLOCK, BLOCK_BYTES, createKernel } from './kernel';

/** A table in the file: packed weights (see `kernel.ts`), or plain 32-bit numbers. */
export interface Table {
  name: string;
  rows: number;
  cols: number;
  packed: boolean;
}

/** x times each named table, for `rows` rows of x. */
export type Multiply = (names: readonly string[], x: Float32Array, rows: number) => Float32Array[] | Promise<Float32Array[]>;

export interface Tables {
  plain(name: string): Float32Array;
  /** One row of a packed table. Gone at the next call. */
  row(name: string, r: number): Float32Array;
  multiply: (...args: Parameters<Multiply>) => Float32Array[];
}

export const bytesOf = ({ rows, cols, packed }: Table) => (packed ? ((rows * cols) / BLOCK) * BLOCK_BYTES : rows * cols * 4);

/**
 * Opens `tables`, which lie one after another in `data`. Beside a packed table `x` there may be `x+`, a second one that
 * holds what packing lost, and `x.a` and `x.b`, two thin ones whose product training added to it.
 */
export function openTables(tables: readonly Table[], data: Uint8Array, limit: number): Tables {
  const packed = tables.filter((t) => t.packed);
  const widest = Math.max(...packed.map((t) => t.cols));
  const most = Math.max(...packed.map((t) => (t.name === 'words' ? 1 : t.rows)));
  // Memory: one unpacked row of weights, what goes in, the same in whole numbers, what comes out, then the file as it is.
  const roomAt = 1024;
  const inAt = roomAt + widest * 4;
  const wholeAt = inAt + limit * widest * 4;
  const outAt = wholeAt + limit * widest * 2;
  const fileAt = outAt + limit * most * 4;
  const kernel = createKernel(fileAt + data.length);
  const { buffer } = kernel.memory;
  new Uint8Array(buffer).set(data, fileAt);

  const where = new Map<string, Table & { at: number }>();
  let next = 0;
  for (const table of tables) {
    where.set(table.name, { ...table, at: next });
    next += bytesOf(table);
  }
  const find = (name: string) => {
    const found = where.get(name);
    if (!found) throw new Error(`The reader file has no "${name}"`);
    return found;
  };
  const plain = new Map(
    tables.filter((t) => !t.packed).map((t) => [t.name, new Float32Array(data.slice(find(t.name).at, find(t.name).at + bytesOf(t)).buffer)]),
  );

  const times = (names: readonly string[], x: Float32Array, rows: number): Float32Array[] => {
    const width = x.length / rows;
    new Float32Array(buffer, inAt, x.length).set(x);
    const steps = Array.from({ length: rows }, (_, r) => kernel.round(wholeAt + r * width * 2, inAt + r * width * 4, width));
    const run = (table: Table & { at: number }, into: Float32Array) => {
      kernel.dot(outAt, wholeAt, fileAt + table.at, rows, width, table.rows, roomAt);
      const out = new Float32Array(buffer, outAt, into.length);
      for (let r = 0, i = 0; r < rows; r++) for (let o = 0; o < table.rows; o++, i++) into[i] += out[i] * steps[r];
      return into;
    };
    const first = (name: string) => {
      const out = run(find(name), new Float32Array(rows * find(name).rows));
      const rest = where.get(`${name}+`);
      return rest ? run(rest, out) : out;
    };
    const answers = names.map(first);
    // What training changed is kept apart, as two thin tables: x goes through the first, then the second.
    const thin = names.map((name) => (where.has(`${name}.a`) ? first(`${name}.a`) : undefined));
    thin.forEach((t, i) => t && times([`${names[i]}.b`], t, rows)[0].forEach((v, o) => (answers[i][o] += v)));
    return answers;
  };

  return {
    plain(name) {
      const found = plain.get(name);
      if (!found) throw new Error(`The reader file has no "${name}"`);
      return found;
    },
    row(name, r) {
      const { at, cols } = find(name);
      const blocks = cols / BLOCK;
      kernel.unpack(roomAt, fileAt + at + r * blocks * BLOCK_BYTES, blocks);
      return new Float32Array(buffer, roomAt, cols);
    },
    multiply: (names, x, rows) => times(names, x, rows),
  };
}
