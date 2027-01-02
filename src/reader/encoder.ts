import { BLOCK, BLOCK_BYTES, createKernel } from './kernel';

/** A table in the file: packed weights (see `kernel.ts`), or plain 32-bit numbers. */
interface Table {
  name: string;
  rows: number;
  cols: number;
  packed: boolean;
}

export interface Shape {
  layers: number;
  heads: number;
  width: number;
  inner: number;
  /** Longest input, in word pieces. */
  limit: number;
  /** Size of each answer the heads give. */
  outputs: Record<string, number>;
  tables: Table[];
}

export type Encoder = (ids: readonly number[]) => Record<string, Float32Array>;

/**
 * The browser may compute Math.exp its own way, and the last digit can differ from one to the next. The same Law must
 * give the same city everywhere, so this one uses only operations the language fixes exactly.
 */
export function exp(x: number): number {
  if (x < -80) return 0;
  const n = Math.round(x * 1.4426950408889634);
  const r = x - n * 0.6931471805599453;
  let term = 1;
  let sum = 1;
  for (let i = 1; i < 14; i++) sum += term *= r / i;
  return sum * 2 ** n;
}

/** x times the chance that a normal draw falls below x. */
function gelu(x: number): number {
  const z = Math.abs(x) * Math.SQRT1_2;
  const t = 1 / (1 + 0.3275911 * z);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-z * z);
  return 0.5 * x * (1 + (x < 0 ? -erf : erf));
}

/** Runs a BERT-shaped network. `data` is its tables, one after another. Plain arithmetic: no graphics card, no network, no chance. */
export function createEncoder(shape: Shape, data: Uint8Array): Encoder {
  const { layers, heads, width, inner, limit, outputs, tables } = shape;
  const widest = Math.max(inner, width * 2, ...Object.values(outputs));

  // Memory: one unpacked row of weights, what goes in, what comes out, then the file as it is.
  const roomAt = 1024;
  const inAt = roomAt + widest * 4;
  const outAt = inAt + limit * widest * 4;
  const fileAt = outAt + limit * widest * 4;
  const kernel = createKernel(fileAt + data.length);
  const { buffer } = kernel.memory;
  new Uint8Array(buffer).set(data, fileAt);
  const at = new Map<string, { at: number; rows: number; cols: number }>();
  const plain = new Map<string, Float32Array>();
  let next = 0;
  for (const { name, rows, cols, packed } of tables) {
    const bytes = packed ? (rows * cols / BLOCK) * BLOCK_BYTES : rows * cols * 4;
    if (packed) at.set(name, { at: fileAt + next, rows, cols });
    else plain.set(name, new Float32Array(data.slice(next, next + bytes).buffer));
    next += bytes;
  }
  const find = <T>(from: Map<string, T>, name: string): T => {
    const found = from.get(name);
    if (!found) throw new Error(`The reader file has no "${name}"`);
    return found;
  };

  const layer = (name: string, x: Float32Array, rows: number): Float32Array => {
    const w = find(at, `${name}.w`);
    const bias = find(plain, `${name}.b`);
    new Float32Array(buffer, inAt, x.length).set(x);
    kernel.mul(outAt, inAt, w.at, rows, w.cols, w.rows, roomAt);
    const out = new Float32Array(buffer, outAt, rows * w.rows).slice();
    for (let i = 0; i < out.length; i++) out[i] += bias[i % w.rows];
    return out;
  };
  const normalize = (name: string, x: Float32Array) => {
    const gain = find(plain, `${name}.gain`);
    const shift = find(plain, `${name}.shift`);
    for (let r = 0; r < x.length; r += width) {
      let mean = 0;
      for (let i = 0; i < width; i++) mean += x[r + i];
      mean /= width;
      let spread = 0;
      for (let i = 0; i < width; i++) spread += (x[r + i] - mean) ** 2;
      const scale = 1 / Math.sqrt(spread / width + 1e-12);
      for (let i = 0; i < width; i++) x[r + i] = (x[r + i] - mean) * scale * gain[i] + shift[i];
    }
    return x;
  };
  const words = find(at, 'words');
  const places = find(plain, 'places');
  const word = (id: number) => {
    const blocks = width / BLOCK;
    kernel.unpack(roomAt, words.at + id * blocks * BLOCK_BYTES, blocks);
    return new Float32Array(buffer, roomAt, width);
  };

  const size = width / heads;
  const norm = 1 / Math.sqrt(size);

  const attend = (q: Float32Array, k: Float32Array, v: Float32Array, n: number) => {
    const out = new Float32Array(n * width);
    const share = new Float64Array(n);
    for (let h = 0; h < heads; h++)
      for (let i = 0; i < n; i++) {
        let top = -Infinity;
        for (let j = 0; j < n; j++) {
          let dot = 0;
          for (let c = h * size; c < (h + 1) * size; c++) dot += q[i * width + c] * k[j * width + c];
          share[j] = dot * norm;
          top = Math.max(top, share[j]);
        }
        let sum = 0;
        for (let j = 0; j < n; j++) sum += share[j] = exp(share[j] - top);
        for (let j = 0; j < n; j++) {
          const p = share[j] / sum;
          for (let c = h * size; c < (h + 1) * size; c++) out[i * width + c] += p * v[j * width + c];
        }
      }
    return out;
  };
  const add = (x: Float32Array, y: Float32Array) => {
    for (let i = 0; i < x.length; i++) x[i] += y[i];
    return x;
  };

  return (given) => {
    const ids = given.slice(0, limit);
    const n = ids.length;
    let x: Float32Array = new Float32Array(n * width);
    ids.forEach((id, r) => {
      const own = word(id);
      for (let i = 0; i < width; i++) x[r * width + i] = own[i] + places[r * width + i];
    });
    normalize('start', x);
    for (let l = 0; l < layers; l++) {
      const seen = attend(layer(`${l}.q`, x, n), layer(`${l}.k`, x, n), layer(`${l}.v`, x, n), n);
      x = normalize(`${l}.after`, add(layer(`${l}.o`, seen, n), x));
      const wide = layer(`${l}.up`, x, n);
      for (let i = 0; i < wide.length; i++) wide[i] = gelu(wide[i]);
      x = normalize(`${l}.end`, add(layer(`${l}.down`, wide, n), x));
    }
    // The first piece stands for the whole sentence; beside it, the average of them all.
    const gist = new Float32Array(width * 2);
    gist.set(x.subarray(0, width));
    for (let i = 0; i < n * width; i++) gist[width + (i % width)] += x[i] / n;
    return Object.fromEntries(Object.keys(outputs).map((name) => [name, layer(name, gist, 1)]));
  };
}
