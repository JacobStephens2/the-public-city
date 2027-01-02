/** Splits text into the word pieces the reader was taught with (BERT, lower case). */
export type Tokenizer = (text: string, limit: number) => number[];

const isPunctuation = (c: string) => /[\p{P}$+<=>^`|~]/u.test(c);
const isIdeograph = (c: string) => /\p{Script=Han}/u.test(c);

/** `vocab` lists the pieces in order; "##" marks one that continues a word. */
export function createTokenizer(vocab: readonly string[]): Tokenizer {
  const ids = new Map(vocab.map((piece, id) => [piece, id]));
  const id = (piece: string) => ids.get(piece) ?? 0;
  const unknown = id('[UNK]');

  const pieces = (word: string): number[] => {
    const chars = [...word];
    if (chars.length > 100) return [unknown];
    const out: number[] = [];
    for (let from = 0; from < chars.length; ) {
      let to = chars.length;
      let found: number | undefined;
      for (; to > from; to--) {
        found = ids.get((from > 0 ? '##' : '') + chars.slice(from, to).join(''));
        if (found !== undefined) break;
      }
      if (found === undefined) return [unknown];
      out.push(found);
      from = to;
    }
    return out;
  };

  return (text, limit) => {
    const plain = text.replace(/[\t\n\r\p{Zs}]/gu, ' ').replace(/[\p{C}\uFFFD]/gu, '').toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '');
    let spaced = '';
    for (const c of plain) spaced += isPunctuation(c) || isIdeograph(c) ? ` ${c} ` : c;
    const body = spaced.split(' ').filter(Boolean).flatMap(pieces).slice(0, limit - 2);
    return [id('[CLS]'), ...body, id('[SEP]')];
  };
}
