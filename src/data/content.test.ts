import { describe, expect, it } from 'vitest';
import { ALL_ITEMS, LETTERS, MODE_OPTIONS, NUMBERS } from './content';

describe('content catalog', () => {
  it('contains all 26 uppercase letters A–Z in order', () => {
    expect(LETTERS).toHaveLength(26);
    const symbols = LETTERS.map((item) => item.symbol);
    expect(symbols).toEqual(Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));

    for (const item of LETTERS) {
      expect(item.kind).toBe('letter');
      expect(item.key).toBe(item.symbol.toLowerCase());
      expect(item.word.trim().length).toBeGreaterThan(0);
      expect(item.emoji.trim().length).toBeGreaterThan(0);
    }
  });

  it('contains all 10 digits 0–9 in order with matching counts', () => {
    expect(NUMBERS).toHaveLength(10);
    expect(NUMBERS.map((item) => item.symbol)).toEqual(
      Array.from('0123456789'),
    );

    for (const item of NUMBERS) {
      expect(item.kind).toBe('number');
      expect(item.key).toBe(item.symbol);
      expect(item.count).toBe(Number(item.symbol));
      expect(item.word.trim().length).toBeGreaterThan(0);
      if (item.count! > 0) {
        expect(item.emoji.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('combines into 36 unique items', () => {
    expect(ALL_ITEMS).toHaveLength(36);
    expect(new Set(ALL_ITEMS.map((i) => i.id)).size).toBe(36);
    expect(new Set(ALL_ITEMS.map((i) => i.key)).size).toBe(36);
  });

  it('defines exactly the five approved game modes', () => {
    expect(MODE_OPTIONS.map((m) => m.id)).toEqual([
      'alphabet-seq',
      'alphabet-rand',
      'numbers-seq',
      'numbers-rand',
      'mixed-rand',
    ]);

    for (const option of MODE_OPTIONS) {
      expect(option.label.trim().length).toBeGreaterThan(0);
      expect(option.shortLabel.trim().length).toBeGreaterThan(0);
      expect(option.description.trim().length).toBeGreaterThan(0);
    }
  });
});
