import { describe, expect, it } from 'vitest';
import { createTokenizer } from './wordpiece';

describe('createTokenizer', () => {
  const vocab = ['[PAD]', '[UNK]', '[CLS]', '[SEP]', 'rent', 'land', '##lord', '##s', 'cafe', '.', '5', '%', 'no'];
  const split = (text: string, limit = 99) => createTokenizer(vocab)(text, limit).map((id) => vocab[id]);

  it('breaks words into the longest pieces it knows', () => {
    expect(split('No landlords.')).toEqual(['[CLS]', 'no', 'land', '##lord', '##s', '.', '[SEP]']);
  });
  it('ignores accents, capitals and odd spaces, and splits signs off', () => {
    expect(split('CAFÉ\u00a0rent\u200b 5%')).toEqual(['[CLS]', 'cafe', 'rent', '5', '%', '[SEP]']);
  });
  it('marks what it cannot spell and keeps within the limit', () => {
    expect(split('zebra rent')).toEqual(['[CLS]', '[UNK]', 'rent', '[SEP]']);
    expect(split('rent rent rent', 4)).toEqual(['[CLS]', 'rent', 'rent', '[SEP]']);
  });
});
