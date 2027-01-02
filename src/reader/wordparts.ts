import type { Tokenizer } from './wordpiece';

/** One printable letter for each byte, as the word list writes them. */
const LETTERS = (() => {
  const plain = (b: number) => (b >= 33 && b <= 126) || (b >= 161 && b <= 172) || b >= 174;
  let next = 256;
  return Array.from({ length: 256 }, (_, b) => String.fromCodePoint(plain(b) ? b : next++));
})();

const WORDS =
  /'(?:[sS]|[tT]|[rR][eE]|[vV][eE]|[mM]|[lL][lL]|[dD])|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+/gu;

/** Splits text the way Qwen models were taught: join the two neighbors whose union comes first in `vocab`, until none is in it. */
export function createPartTokenizer(vocab: readonly string[], after: readonly number[]): Tokenizer {
  const rank = new Map(vocab.map((part, id) => [part, id]));
  const split = (word: string): number[] => {
    const parts = [...new TextEncoder().encode(word)].map((b) => LETTERS[b]);
    for (;;) {
      let best = Infinity;
      let at = -1;
      for (let i = 0; i + 1 < parts.length; i++) {
        const id = rank.get(parts[i] + parts[i + 1]);
        if (id !== undefined && id < best) [best, at] = [id, i];
      }
      if (at < 0) return parts.map((p) => rank.get(p) ?? 0);
      parts.splice(at, 2, parts[at] + parts[at + 1]);
    }
  };
  return (text, limit) => [...(text.normalize('NFC').match(WORDS) ?? []).flatMap(split).slice(0, limit - after.length), ...after];
}
