import { describe, expect, it } from 'vitest';
import { BLOCK, BLOCK_BYTES, createKernel } from './kernel';
import { createPartTokenizer } from './wordparts';

describe('the quick sum in whole numbers', () => {
  it('gives what the plain sum gives', () => {
    const width = BLOCK * 2;
    const outputs = 3;
    const rows = 2;
    const kernel = createKernel(65536);
    const { buffer } = kernel.memory;
    const [room, x, whole, weights, plain, quick] = [1024, 4096, 8192, 12288, 16384, 20480];
    new Float32Array(buffer, x, width * rows).forEach((_, i, all) => (all[i] = Math.sin(i * 1.7) * 3));
    new Uint8Array(buffer, weights, (width / BLOCK) * BLOCK_BYTES * outputs).forEach((_, i, all) => (all[i] = (i * 97 + 31) & 255));
    kernel.mul(plain, x, weights, rows, width, outputs, room);
    const steps = [0, 1].map((r) => kernel.round(whole + r * width * 2, x + r * width * 4, width));
    kernel.dot(quick, whole, weights, rows, width, outputs, room);
    const expected = new Float32Array(buffer, plain, rows * outputs);
    new Float32Array(buffer, quick, rows * outputs).forEach((v, i) => {
      const step = steps[Math.floor(i / outputs)];
      expect(Math.abs(v * step - expected[i])).toBeLessThan(0.001 * Math.max(1, Math.abs(expected[i])));
    });
  });
});

describe('the part tokenizer', () => {
  it('joins the neighbors that come first in the list, and keeps a space with the word after it', () => {
    const tokenize = createPartTokenizer(['a', 'b', 'c', 'Ġ', 'ab', 'Ġc', 'Ġa', 'Ġab'], [9]);
    expect(tokenize('ab c ab', 20)).toEqual([4, 5, 7, 9]);
    expect(tokenize('ab c ab', 3)).toEqual([4, 5, 9]);
  });
});
