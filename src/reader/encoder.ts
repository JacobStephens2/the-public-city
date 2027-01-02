import { createKernel } from './kernel';

/** A tensor in the file: whole numbers from -127 to 127, with one scale for each row. */
interface Packed {
  name: string;
  rows: number;
  cols: number;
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
  tensors: Packed[];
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

const align = (n: number) => Math.ceil(n / 16) * 16;

/** Runs a BERT-shaped network held in `data`. Plain arithmetic: no graphics card, no network, no chance. */
export function createEncoder(shape: Shape, data: ArrayBuffer, offset: number): Encoder {
  const { layers, heads, width, inner, limit, outputs, tensors } = shape;
  const packed = new Map<string, { rows: number; cols: number; cells: Int8Array; scales: Float32Array }>();
  let at = offset;
  for (const { name, rows, cols } of tensors) {
    const scales = new Float32Array(data.slice(at, at + rows * 4));
    packed.set(name, { rows, cols, scales, cells: new Int8Array(data, at + rows * 4, rows * cols) });
    at += rows * 4 + rows * cols;
  }
  const get = (name: string) => {
    const t = packed.get(name);
    if (!t) throw new Error(`The reader file has no "${name}"`);
    return t;
  };
  const flat = (name: string) => {
    const { rows, cols, cells, scales } = get(name);
    return Float32Array.from({ length: rows * cols }, (_, i) => cells[i] * scales[Math.floor(i / cols)]);
  };

  // Everything the kernel multiplies goes in its memory once: weights first, then working room.
  const dense = tensors.filter((t) => t.name.endsWith('.w'));
  const room = { x: limit * Math.max(inner, width * 2), y: limit * Math.max(inner, width * 2) };
  const floats = dense.reduce((n, t) => n + align(t.rows * t.cols), 0) + room.x + room.y + 64;
  const kernel = createKernel(floats * 4);
  const heap = new Float32Array(kernel.memory.buffer);
  const weights = new Map<string, { at: number; cols: number; rows: number; bias: Float32Array }>();
  let free = 16;
  for (const t of dense) {
    heap.set(flat(t.name), free);
    weights.set(t.name.slice(0, -2), { at: free, cols: t.cols, rows: t.rows, bias: flat(`${t.name.slice(0, -2)}.b`) });
    free += align(t.rows * t.cols);
  }
  const inAt = free;
  const outAt = free + room.x;

  const layer = (name: string, x: Float32Array, rows: number): Float32Array => {
    const w = weights.get(name);
    if (!w) throw new Error(`The reader file has no "${name}"`);
    heap.set(x, inAt);
    kernel.mul(outAt * 4, inAt * 4, w.at * 4, rows, w.cols, w.rows);
    const out = heap.slice(outAt, outAt + rows * w.rows);
    for (let i = 0; i < out.length; i++) out[i] += w.bias[i % w.rows];
    return out;
  };
  const norms = new Map<string, { gain: Float32Array; bias: Float32Array }>();
  for (const t of tensors) if (t.name.endsWith('.gain')) norms.set(t.name.slice(0, -5), { gain: flat(t.name), bias: flat(t.name.replace(/gain$/, 'shift')) });
  const normalize = (name: string, x: Float32Array) => {
    const { gain, bias } = norms.get(name) as { gain: Float32Array; bias: Float32Array };
    for (let r = 0; r < x.length; r += width) {
      let mean = 0;
      for (let i = 0; i < width; i++) mean += x[r + i];
      mean /= width;
      let spread = 0;
      for (let i = 0; i < width; i++) spread += (x[r + i] - mean) ** 2;
      const scale = 1 / Math.sqrt(spread / width + 1e-12);
      for (let i = 0; i < width; i++) x[r + i] = (x[r + i] - mean) * scale * gain[i] + bias[i];
    }
    return x;
  };

  const words = get('words');
  const places = flat('places');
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
      for (let i = 0; i < width; i++) x[r * width + i] = words.cells[id * width + i] * words.scales[id] + places[r * width + i];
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
