import { describe, expect, it, vi } from 'vitest';
import {
  buildDeck,
  classifyKey,
  createInitialState,
  DEFAULT_MODE,
  gameReducer,
  getCurrentItem,
  loadSavedMode,
  loadSavedSound,
  saveMode,
  saveSound,
  shuffleDeck,
  STORAGE_KEYS,
  WRONG_SOUND_COOLDOWN_MS,
} from './state';

function makeConstantRng(value: number) {
  return () => value;
}

describe('classifyKey', () => {
  it('classifies letters case-insensitively including Shift+letter', () => {
    expect(classifyKey({ key: 'a' })).toEqual({ kind: 'char', value: 'a' });
    expect(classifyKey({ key: 'A', shiftKey: true })).toEqual({
      kind: 'char',
      value: 'a',
    });
    expect(classifyKey({ key: 'Z', shiftKey: true })).toEqual({
      kind: 'char',
      value: 'z',
    });
  });

  it('classifies top-row digits and numpad keys even when NumLock is off', () => {
    expect(classifyKey({ key: '0' })).toEqual({ kind: 'char', value: '0' });
    expect(classifyKey({ key: '9' })).toEqual({ kind: 'char', value: '9' });
    expect(classifyKey({ key: 'PageDown', code: 'Numpad3' })).toEqual({
      kind: 'char',
      value: '3',
    });
    expect(classifyKey({ key: 'Insert', code: 'Numpad0' })).toEqual({
      kind: 'char',
      value: '0',
    });
  });

  it('classifies Space and Enter as advance', () => {
    expect(classifyKey({ key: ' ' })).toEqual({ kind: 'advance' });
    expect(classifyKey({ key: 'Enter' })).toEqual({ kind: 'advance' });
  });

  it('ignores repeated keys, modifiers, shortcuts, and punctuation', () => {
    expect(classifyKey({ key: 'a', repeat: true })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: 'a', ctrlKey: true })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: 'r', metaKey: true })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: 'x', altKey: true })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: 'Shift' })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: 'CapsLock' })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: 'ArrowUp' })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: '!' })).toEqual({ kind: 'ignore' });
    expect(classifyKey({ key: 'Tab' })).toEqual({ kind: 'ignore' });
  });
});

describe('buildDeck and shuffleDeck', () => {
  it('builds sequential alphabet and number decks', () => {
    const alpha = buildDeck('alphabet-seq');
    expect(alpha.map((i) => i.symbol).join('')).toBe(
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    );

    const nums = buildDeck('numbers-seq');
    expect(nums.map((i) => i.symbol).join('')).toBe('0123456789');
  });

  it('builds shuffled decks with full unique item sets', () => {
    const alpha = buildDeck('alphabet-rand', makeConstantRng(0.42));
    expect(alpha).toHaveLength(26);
    expect(new Set(alpha.map((i) => i.id)).size).toBe(26);

    const nums = buildDeck('numbers-rand', makeConstantRng(0.25));
    expect(nums).toHaveLength(10);
    expect(new Set(nums.map((i) => i.id)).size).toBe(10);

    const mixed = buildDeck('mixed-rand', makeConstantRng(0.7));
    expect(mixed).toHaveLength(36);
    expect(new Set(mixed.map((i) => i.id)).size).toBe(36);
  });

  it('avoids repeating the last card when reshuffling', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    // Always returns 0.99 so Fisher-Yates keeps order [a, b, c] before anti-repeat swap.
    const shuffled = shuffleDeck(items, makeConstantRng(0.99), 'a');
    expect(shuffled[0].id).not.toBe('a');
    expect(new Set(shuffled.map((i) => i.id)).size).toBe(3);
  });
});

describe('gameReducer', () => {
  it('celebrates and triggers success sound on matching key', () => {
    const initial = createInitialState('alphabet-seq');
    expect(getCurrentItem(initial).symbol).toBe('A');

    const next = gameReducer(initial, {
      type: 'KEY_DOWN',
      input: { key: 'A', shiftKey: true },
      now: 1000,
    });

    expect(next.phase).toBe('celebrating');
    expect(next.soundEffect).toBe('success');
    expect(next.soundEventId).toBe(initial.soundEventId + 1);
    expect(getCurrentItem(next).symbol).toBe('A');
  });

  it('plays a throttled try-again sound on wrong alphanumeric keys without extending cooldown', () => {
    const initial = createInitialState('alphabet-seq');

    const wrong1 = gameReducer(initial, {
      type: 'KEY_DOWN',
      input: { key: 'z' },
      now: 1000,
    });
    expect(wrong1.phase).toBe('prompt');
    expect(wrong1.index).toBe(0);
    expect(wrong1.soundEffect).toBe('try-again');
    expect(wrong1.lastWrongSoundAt).toBe(1000);
    expect(wrong1.soundEventId).toBe(1);

    const wrong2 = gameReducer(wrong1, {
      type: 'KEY_DOWN',
      input: { key: 'x' },
      now: 1000 + WRONG_SOUND_COOLDOWN_MS - 150,
    });
    expect(wrong2.soundEffect).toBe('none');
    expect(wrong2.soundEventId).toBe(1);
    expect(wrong2.lastWrongSoundAt).toBe(1000);

    const wrong3 = gameReducer(wrong2, {
      type: 'KEY_DOWN',
      input: { key: 'q' },
      now: 1000 + WRONG_SOUND_COOLDOWN_MS,
    });
    expect(wrong3.soundEffect).toBe('try-again');
    expect(wrong3.soundEventId).toBe(2);
    expect(wrong3.lastWrongSoundAt).toBe(1400);
  });

  it('ignores Space, Enter, modifiers, and repeats in prompt phase', () => {
    const initial = createInitialState('alphabet-seq');
    for (const input of [
      { key: ' ' },
      { key: 'Enter' },
      { key: 'Shift' },
      { key: 'a', repeat: true },
      { key: 'a', ctrlKey: true },
    ]) {
      const next = gameReducer(initial, { type: 'KEY_DOWN', input, now: 500 });
      expect(next).toEqual(initial);
    }
  });

  it('ignores alphanumeric keys (including matching key) during celebration', () => {
    const celebrating = gameReducer(createInitialState('alphabet-seq'), {
      type: 'KEY_DOWN',
      input: { key: 'a' },
      now: 100,
    });

    const sameKey = gameReducer(celebrating, {
      type: 'KEY_DOWN',
      input: { key: 'a' },
      now: 200,
    });
    expect(sameKey.phase).toBe('celebrating');
    expect(sameKey.soundEffect).toBe('none');
    expect(sameKey.soundEventId).toBe(celebrating.soundEventId);

    const otherKey = gameReducer(celebrating, {
      type: 'KEY_DOWN',
      input: { key: 'b' },
      now: 250,
    });
    expect(otherKey.phase).toBe('celebrating');
    expect(otherKey.soundEffect).toBe('none');
  });

  it('advances on Space, Enter, or NEXT while celebrating', () => {
    const celebrating = gameReducer(createInitialState('alphabet-seq'), {
      type: 'KEY_DOWN',
      input: { key: 'a' },
      now: 100,
    });

    const viaSpace = gameReducer(celebrating, {
      type: 'KEY_DOWN',
      input: { key: ' ' },
      now: 300,
    });
    expect(viaSpace.phase).toBe('prompt');
    expect(getCurrentItem(viaSpace).symbol).toBe('B');

    const viaNext = gameReducer(
      gameReducer(viaSpace, { type: 'KEY_DOWN', input: { key: 'b' }, now: 400 }),
      { type: 'NEXT' },
    );
    expect(viaNext.phase).toBe('prompt');
    expect(getCurrentItem(viaNext).symbol).toBe('C');
  });

  it('wraps sequential decks back to start and reshuffles random decks without immediate repeat', () => {
    const numSeq = createInitialState('numbers-seq');
    const lastNumSeq = { ...numSeq, index: 9, phase: 'celebrating' as const };
    const wrappedSeq = gameReducer(lastNumSeq, { type: 'NEXT' });
    expect(wrappedSeq.index).toBe(0);
    expect(getCurrentItem(wrappedSeq).symbol).toBe('0');

    const numRand = createInitialState('numbers-rand', makeConstantRng(0.99));
    const lastId = numRand.deck[numRand.deck.length - 1].id;
    const lastNumRand = {
      ...numRand,
      index: numRand.deck.length - 1,
      phase: 'celebrating' as const,
    };
    const wrappedRand = gameReducer(
      lastNumRand,
      { type: 'NEXT' },
      makeConstantRng(0.99),
    );
    expect(wrappedRand.index).toBe(0);
    expect(getCurrentItem(wrappedRand).id).not.toBe(lastId);
  });

  it('resets deck and phase when mode changes', () => {
    const celebrating = gameReducer(createInitialState('alphabet-seq'), {
      type: 'KEY_DOWN',
      input: { key: 'a' },
      now: 100,
    });

    const switched = gameReducer(celebrating, {
      type: 'SET_MODE',
      mode: 'numbers-seq',
    });
    expect(switched.mode).toBe('numbers-seq');
    expect(switched.phase).toBe('prompt');
    expect(switched.index).toBe(0);
    expect(switched.soundEffect).toBe('none');
    expect(getCurrentItem(switched).symbol).toBe('0');
  });
});

describe('storage helpers', () => {
  it('saves and loads valid mode and sound preference', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    saveMode('mixed-rand', storage);
    saveSound(false, storage);
    expect(loadSavedMode(storage)).toBe('mixed-rand');
    expect(loadSavedSound(storage)).toBe(false);
    expect(map.get(STORAGE_KEYS.mode)).toBe('mixed-rand');
    expect(map.get(STORAGE_KEYS.sound)).toBe('false');
  });

  it('falls back safely on invalid values or throwing storage', () => {
    const invalidStorage = {
      getItem: vi.fn((k: string) => (k === STORAGE_KEYS.mode ? 'mixed-seq' : 'maybe')),
    };
    expect(loadSavedMode(invalidStorage)).toBe(DEFAULT_MODE);
    expect(loadSavedSound(invalidStorage)).toBe(true);

    const throwingStorage = {
      getItem: vi.fn(() => {
        throw new Error('Blocked');
      }),
      setItem: vi.fn(() => {
        throw new Error('Blocked');
      }),
    };
    expect(loadSavedMode(throwingStorage)).toBe(DEFAULT_MODE);
    expect(loadSavedSound(throwingStorage)).toBe(true);
    expect(() => saveMode('numbers-seq', throwingStorage)).not.toThrow();
    expect(() => saveSound(false, throwingStorage)).not.toThrow();
  });
});
