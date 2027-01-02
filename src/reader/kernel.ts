/**
 * `scripts/reader/kernel.wat`, compiled: the one piece of arithmetic that has to be quick.
 * To rebuild it: `npx -p wabt wat2wasm scripts/reader/kernel.wat -o kernel.wasm && base64 -w0 kernel.wasm`.
 */
const CODE = 'AGFzbQEAAAABCgFgBn9/f39/fwADAgEABQMBAAEHEAIGbWVtb3J5AgADbXVsAAAKzAIByQICBX8EewJAA0AgBiADTg0BIAIhCkEAIQcCQANAIAcgBU4NASABIQkgBCEI/QwAAAAAAAAAAAAAAAAAAAAAIQv9DAAAAAAAAAAAAAAAAAAAAAAhDP0MAAAAAAAAAAAAAAAAAAAAACEN/QwAAAAAAAAAAAAAAAAAAAAAIQ4DQCALIAn9AAQAIAr9AAQA/eYB/eQBIQsgDCAJ/QAEECAK/QAEEP3mAf3kASEMIA0gCf0ABCAgCv0ABCD95gH95AEhDSAOIAn9AAQwIAr9AAQw/eYB/eQBIQ4gCUHAAGohCSAKQcAAaiEKIAhBEGsiCEEASg0ACyALIAz95AEgDSAO/eQB/eQBIQsgACAL/R8AIAv9HwGSIAv9HwIgC/0fA5KSOAIAIABBBGohACAHQQFqIQcMAAsLIAEgBEECdGohASAGQQFqIQYMAAsLCw==';

export interface Kernel {
  /** All numbers live here. Views of its buffer go stale when memory grows, so grow first. */
  memory: WebAssembly.Memory;
  /** out[row][o] = x[row] · w[o]. Byte offsets; `width` is a multiple of 16. */
  mul(out: number, x: number, w: number, rows: number, width: number, outputs: number): void;
}

export function createKernel(bytes: number): Kernel {
  const code = Uint8Array.from(atob(CODE), (c) => c.charCodeAt(0));
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(code));
  const kernel = exports as unknown as Kernel;
  kernel.memory.grow(Math.ceil(bytes / 65536));
  return kernel;
}
