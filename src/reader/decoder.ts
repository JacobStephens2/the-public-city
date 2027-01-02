import { exp } from './encoder';
import type { Multiply, Tables } from './tables';

export interface DecoderShape {
  layers: number;
  width: number;
  inner: number;
  /** How many questions each word asks at once, and how many of them share one set of answers. */
  heads: number;
  share: number;
  /** Size of one question. */
  size: number;
  limit: number;
  outputs: string[];
}

/** Scales each run of `width` numbers to an average square of one, then by `gain`. */
function settle(x: Float32Array, width: number, gain: Float32Array): Float32Array {
  const out = new Float32Array(x.length);
  for (let r = 0; r < x.length; r += width) {
    let sum = 0;
    for (let i = 0; i < width; i++) sum += x[r + i] * x[r + i];
    const scale = 1 / Math.sqrt(sum / width + 1e-6);
    for (let i = 0; i < width; i++) out[r + i] = x[r + i] * scale * gain[i];
  }
  return out;
}

/** Runs a Qwen3-shaped network: each word looks only at itself and the words before it. */
export function createDecoder(shape: DecoderShape, tables: Tables, multiply: Multiply) {
  const { layers, width, heads, share, size, outputs } = shape;
  const turns = tables.plain('turns');

  /** Turns each pair of numbers by an angle that grows with the word's place, so order counts. */
  const turn = (x: Float32Array, groups: number, n: number) => {
    const half = size / 2;
    for (let i = 0; i < n; i++)
      for (let g = 0; g < groups; g++)
        for (let c = 0, a = (i * groups + g) * size; c < half; c++, a++) {
          const cos = turns[(i * half + c) * 2];
          const sin = turns[(i * half + c) * 2 + 1];
          const u = x[a];
          const v = x[a + half];
          x[a] = u * cos - v * sin;
          x[a + half] = v * cos + u * sin;
        }
    return x;
  };

  const attend = (q: Float32Array, k: Float32Array, v: Float32Array, n: number) => {
    const sets = heads / share;
    const out = new Float32Array(n * heads * size);
    const part = new Float64Array(n);
    const norm = 1 / Math.sqrt(size);
    for (let h = 0; h < heads; h++) {
      const s = Math.floor(h / share);
      for (let i = 0; i < n; i++) {
        const qa = (i * heads + h) * size;
        let top = -Infinity;
        for (let j = 0; j <= i; j++) {
          const ka = (j * sets + s) * size;
          let dot = 0;
          for (let c = 0; c < size; c++) dot += q[qa + c] * k[ka + c];
          part[j] = dot * norm;
          if (part[j] > top) top = part[j];
        }
        let sum = 0;
        for (let j = 0; j <= i; j++) sum += part[j] = exp(part[j] - top);
        for (let j = 0; j <= i; j++) {
          const p = part[j] / sum;
          const va = (j * sets + s) * size;
          for (let c = 0; c < size; c++) out[qa + c] += p * v[va + c];
        }
      }
    }
    return out;
  };

  return async (ids: readonly number[]): Promise<Record<string, Float32Array>> => {
    const n = ids.length;
    const x = new Float32Array(n * width);
    ids.forEach((id, r) => x.set(tables.row('words', id), r * width));
    const add = (y: Float32Array) => {
      for (let i = 0; i < x.length; i++) x[i] += y[i];
    };
    for (let l = 0; l < layers; l++) {
      const calm = settle(x, width, tables.plain(`${l}.in`));
      const [q, k, v] = await multiply([`${l}.q`, `${l}.k`, `${l}.v`], calm, n);
      const asked = turn(settle(q, size, tables.plain(`${l}.qn`)), heads, n);
      const held = turn(settle(k, size, tables.plain(`${l}.kn`)), heads / share, n);
      add((await multiply([`${l}.o`], attend(asked, held, v, n), n))[0]);
      const [gate, up] = await multiply([`${l}.gate`, `${l}.up`], settle(x, width, tables.plain(`${l}.mid`)), n);
      for (let i = 0; i < up.length; i++) up[i] *= gate[i] / (1 + exp(-gate[i]));
      add((await multiply([`${l}.down`], up, n))[0]);
    }
    // The last word has seen the whole sentence; beside it, the average of them all.
    const end = settle(x, width, tables.plain('end'));
    const gist = new Float32Array(width * 2);
    gist.set(end.subarray((n - 1) * width));
    for (let i = 0; i < end.length; i++) gist[width + (i % width)] += end[i] / n;
    let mean = 0;
    for (const g of gist) mean += g;
    mean /= gist.length;
    let spread = 0;
    for (const g of gist) spread += (g - mean) * (g - mean);
    const scale = 1 / Math.sqrt(spread / gist.length + 1e-5);
    const gain = tables.plain('gist.gain');
    const shift = tables.plain('gist.shift');
    for (let i = 0; i < gist.length; i++) gist[i] = (gist[i] - mean) * scale * gain[i] + shift[i];
    const answers = await multiply(outputs, gist, 1);
    answers.forEach((a, o) => tables.plain(`${outputs[o]}.b`).forEach((b, i) => (a[i] += b)));
    return Object.fromEntries(outputs.map((name, o) => [name, answers[o]]));
  };
}
