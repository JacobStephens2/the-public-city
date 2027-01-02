/**
 * `scripts/reader/kernel.wat`, compiled: the one piece of arithmetic that has to be quick.
 * To rebuild it: `npx -p wabt wat2wasm scripts/reader/kernel.wat -o kernel.wasm && base64 -w0 kernel.wasm`.
 */
const CODE = 'AGFzbQEAAAABEQJgA39/fwBgB39/f39/f38AAwMCAAEFAwEAAQcZAwZtZW1vcnkCAAZ1bnBhY2sAAANtdWwAAQrIBQLzAgIBfwR7A0AgAS0AACEDQRAgA0EPcWqzQfoAIANBBHZrQRd0vpT9EyEEIAH9AAABIQUgBf0MDw8PDw8PDw8PDw8PDw8PD/1O/QwICAgICAgICAgICAgICAgI/XEhBiAFQQT9bf0MCAgICAgICAgICAgICAgICP1xIQcgBiAH/Q0AEAERAhIDEwQUBRUGFgcXIQUgACAEIAX9hwH9pwH9+gH95gH9CwQAIAAgBCAF/YcB/agB/foB/eYB/QsEECAAIAQgBf2IAf2nAf36Af3mAf0LBCAgACAEIAX9iAH9qAH9+gH95gH9CwQwIAYgB/0NCBgJGQoaCxsMHA0dDh4PHyEFIAAgBCAF/YcB/acB/foB/eYB/QsEQCAAIAQgBf2HAf2oAf36Af3mAf0LBFAgACAEIAX9iAH9pwH9+gH95gH9CwRgIAAgBCAF/YgB/agB/foB/eYB/QsEcCABQRFqIQEgAEGAAWohACACQQFrIgINAAsL0AICBn8EewNAIAYgAiAEQQV2EAAgAiAEQQV2QRFsaiECIAEhCiAAIAdBAnRqIQwgAyEIA0AgBiELIAQhCf0MAAAAAAAAAAAAAAAAAAAAACEN/QwAAAAAAAAAAAAAAAAAAAAAIQ79DAAAAAAAAAAAAAAAAAAAAAAhD/0MAAAAAAAAAAAAAAAAAAAAACEQA0AgDSAK/QAEACAL/QAEAP3mAf3kASENIA4gCv0ABBAgC/0ABBD95gH95AEhDiAPIAr9AAQgIAv9AAQg/eYB/eQBIQ8gECAK/QAEMCAL/QAEMP3mAf3kASEQIApBwABqIQogC0HAAGohCyAJQRBrIgkNAAsgDSAO/eQBIA8gEP3kAf3kASENIAwgDf0fACAN/R8BkiAN/R8CIA39HwOSkjgCACAMIAVBAnRqIQwgCEEBayIIDQALIAdBAWoiByAFSA0ACws=';

/** Weights are packed 32 to a block. */
export const BLOCK = 32;
export const BLOCK_BYTES = 17;

/** Every number is a byte offset into `memory`, except counts. */
export interface Kernel {
  memory: WebAssembly.Memory;
  /** Writes `blocks` blocks of packed weights out as plain numbers. */
  unpack(out: number, packed: number, blocks: number): void;
  /** out[row][o] = x[row] · weights[o], for `outputs` rows of weights. `room` holds one of them unpacked. */
  mul(out: number, x: number, weights: number, rows: number, width: number, outputs: number, room: number): void;
}

/** A kernel with at least `bytes` of memory. */
export function createKernel(bytes: number): Kernel {
  const code = Uint8Array.from(atob(CODE), (c) => c.charCodeAt(0));
  const kernel = new WebAssembly.Instance(new WebAssembly.Module(code)).exports as unknown as Kernel;
  kernel.memory.grow(Math.ceil(bytes / 65536));
  return kernel;
}
