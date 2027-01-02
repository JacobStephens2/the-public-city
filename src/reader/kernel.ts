/**
 * `scripts/reader/kernel.wat`, compiled: the one piece of arithmetic that has to be quick.
 * To rebuild it: `npx -p wabt wat2wasm scripts/reader/kernel.wat -o kernel.wasm && base64 -w0 kernel.wasm`.
 */
const CODE = 'AGFzbQEAAAABGANgA39/fwBgB39/f39/f38AYAN/f38BfQMFBAABAgEFAwEAAQcnBQZtZW1vcnkCAAZ1bnBhY2sAAANtdWwAAQVyb3VuZAACA2RvdAADCucKBPMCAgF/BHsDQCABLQAAIQNBECADQQ9xarNB+gAgA0EEdmtBF3S+lP0TIQQgAf0AAAEhBSAF/QwPDw8PDw8PDw8PDw8PDw8P/U79DAgICAgICAgICAgICAgICAj9cSEGIAVBBP1t/QwICAgICAgICAgICAgICAgI/XEhByAGIAf9DQAQARECEgMTBBQFFQYWBxchBSAAIAQgBf2HAf2nAf36Af3mAf0LBAAgACAEIAX9hwH9qAH9+gH95gH9CwQQIAAgBCAF/YgB/acB/foB/eYB/QsEICAAIAQgBf2IAf2oAf36Af3mAf0LBDAgBiAH/Q0IGAkZChoLGwwcDR0OHg8fIQUgACAEIAX9hwH9pwH9+gH95gH9CwRAIAAgBCAF/YcB/agB/foB/eYB/QsEUCAAIAQgBf2IAf2nAf36Af3mAf0LBGAgACAEIAX9iAH9qAH9+gH95gH9CwRwIAFBEWohASAAQYABaiEAIAJBAWsiAg0ACwvQAgIGfwR7A0AgBiACIARBBXYQACACIARBBXZBEWxqIQIgASEKIAAgB0ECdGohDCADIQgDQCAGIQsgBCEJ/QwAAAAAAAAAAAAAAAAAAAAAIQ39DAAAAAAAAAAAAAAAAAAAAAAhDv0MAAAAAAAAAAAAAAAAAAAAACEP/QwAAAAAAAAAAAAAAAAAAAAAIRADQCANIAr9AAQAIAv9AAQA/eYB/eQBIQ0gDiAK/QAEECAL/QAEEP3mAf3kASEOIA8gCv0ABCAgC/0ABCD95gH95AEhDyAQIAr9AAQwIAv9AAQw/eYB/eQBIRAgCkHAAGohCiALQcAAaiELIAlBEGsiCQ0ACyANIA795AEgDyAQ/eQB/eQBIQ0gDCAN/R8AIA39HwGSIA39HwIgDf0fA5KSOAIAIAwgBUECdGohDCAIQQFrIggNAAsgB0EBaiIHIAVIDQALC7YBBAF/AXsBfQF7A0AgBCABIANBAnRq/QAEAP3gAf3pASEEIANBBGoiAyACSA0ACyAE/R8AIAT9HwGXIAT9HwIgBP0fA5eXQwAA+kaVIQUgBUMAAAAAWwRAQwAAgD8hBQsgBf0TIQZBACEDA0AgACADQQF0aiABIANBAnRq/QAEACAG/ecB/Wr9+AEgASADQQJ0av0ABBAgBv3nAf1q/fgB/YUB/QsEACADQQhqIgMgAkgNAAsgBQvlAwIIfwR7IARBBXYhBwNAIAchCiAGIQ0DQCACLQAAIQ4gAv0AAAEhDyAP/QwPDw8PDw8PDw8PDw8PDw8P/U79DAgICAgICAgICAgICAgICAj9cSEQIA9BBP1t/QwICAgICAgICAgICAgICAgI/XEhESAQIBH9DQAQARECEgMTBBQFFQYWBxchDyANIA/9hwH9CwQAIA0gD/2IAf0LBBAgECAR/Q0IGAkZChoLGwwcDR0OHg8fIQ8gDSAP/YcB/QsEICANIA/9iAH9CwQwIA1BECAOQQ9xarNB+gAgDkEEdmtBF3S+lP0T/QsEQCACQRFqIQIgDUHQAGohDSAKQQFrIgoNAAsgASELIAAgCEECdGohDSADIQkDQCAGIQwgByEK/QwAAAAAAAAAAAAAAAAAAAAAIRIDQCASIAz9AARAIAv9AAQAIAz9AAQA/boBIAv9AAQQIAz9AAQQ/boB/a4BIAv9AAQgIAz9AAQg/boBIAv9AAQwIAz9AAQw/boB/a4B/a4B/foB/eYB/eQBIRIgC0HAAGohCyAMQdAAaiEMIApBAWsiCg0ACyANIBL9HwAgEv0fAZIgEv0fAiAS/R8DkpI4AgAgDSAFQQJ0aiENIAlBAWsiCQ0ACyAIQQFqIgggBUgNAAsL';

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
  /** Turns `count` numbers into whole numbers up to 32,000 and gives the size of one step. */
  round(out: number, x: number, count: number): number;
  /** `mul`, with x in whole numbers from `round` and the answer in its steps. Twice as quick. */
  dot(out: number, x: number, weights: number, rows: number, width: number, outputs: number, room: number): void;
}

/** A kernel with at least `bytes` of memory. */
export function createKernel(bytes: number): Kernel {
  const code = Uint8Array.from(atob(CODE), (c) => c.charCodeAt(0));
  const kernel = new WebAssembly.Instance(new WebAssembly.Module(code)).exports as unknown as Kernel;
  kernel.memory.grow(Math.ceil(bytes / 65536));
  return kernel;
}
