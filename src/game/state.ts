import {
  ALL_ITEMS,
  LETTERS,
  NUMBERS,
  type GameMode,
  type LearningItem,
} from '../data/content';

export const DEFAULT_MODE: GameMode = 'alphabet-seq';
export const WRONG_SOUND_COOLDOWN_MS = 400;

export const STORAGE_KEYS = {
  mode: 'keypals:mode',
  sound: 'keypals:sound',
} as const;

const VALID_MODES: ReadonlySet<string> = new Set<GameMode>([
  'alphabet-seq',
  'alphabet-rand',
  'numbers-seq',
  'numbers-rand',
  'mixed-rand',
]);

export type GamePhase = 'prompt' | 'celebrating';
export type SoundEffect = 'none' | 'success' | 'try-again';

export interface KeyInput {
  key: string;
  code?: string;
  repeat?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}

export interface GameState {
  mode: GameMode;
  phase: GamePhase;
  deck: readonly LearningItem[];
  index: number;
  lastWrongSoundAt: number | null;
  soundEffect: SoundEffect;
  soundEventId: number;
}

export type GameAction =
  | { type: 'KEY_DOWN'; input: KeyInput; now: number }
  | { type: 'NEXT' }
  | { type: 'SET_MODE'; mode: GameMode }
  | { type: 'CLEAR_SOUND' };

export type RandomFn = () => number;

export type ClassifiedKey =
  | { kind: 'ignore' }
  | { kind: 'advance' }
  | { kind: 'char'; value: string };

const NUMPAD_DIGIT_RE = /^Numpad([0-9])$/;
const ASCII_ALNUM_RE = /^[a-z0-9]$/;

export function classifyKey(input: KeyInput): ClassifiedKey {
  if (input.repeat || input.ctrlKey || input.metaKey || input.altKey) {
    return { kind: 'ignore' };
  }

  if (input.key === ' ' || input.key === 'Enter') {
    return { kind: 'advance' };
  }

  if (input.code) {
    const numpadMatch = NUMPAD_DIGIT_RE.exec(input.code);
    if (numpadMatch) {
      return { kind: 'char', value: numpadMatch[1] };
    }
  }

  if (input.key.length === 1) {
    const normalized = input.key.toLowerCase();
    if (ASCII_ALNUM_RE.test(normalized)) {
      return { kind: 'char', value: normalized };
    }
  }

  return { kind: 'ignore' };
}

export function shuffleDeck<T extends { id: string }>(
  items: readonly T[],
  rng: RandomFn = Math.random,
  avoidFirstId?: string,
): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (avoidFirstId && result.length > 1 && result[0].id === avoidFirstId) {
    [result[0], result[1]] = [result[1], result[0]];
  }
  return result;
}

function isRandomMode(mode: GameMode): boolean {
  return (
    mode === 'alphabet-rand' ||
    mode === 'numbers-rand' ||
    mode === 'mixed-rand'
  );
}

export function buildDeck(
  mode: GameMode,
  rng: RandomFn = Math.random,
  avoidFirstId?: string,
): LearningItem[] {
  switch (mode) {
    case 'alphabet-seq':
      return [...LETTERS];
    case 'alphabet-rand':
      return shuffleDeck(LETTERS, rng, avoidFirstId);
    case 'numbers-seq':
      return [...NUMBERS];
    case 'numbers-rand':
      return shuffleDeck(NUMBERS, rng, avoidFirstId);
    case 'mixed-rand':
      return shuffleDeck(ALL_ITEMS, rng, avoidFirstId);
  }
}

export function getCurrentItem(state: GameState): LearningItem {
  return state.deck[state.index] ?? state.deck[0];
}

export function createInitialState(
  mode: GameMode = DEFAULT_MODE,
  rng: RandomFn = Math.random,
): GameState {
  return {
    mode,
    phase: 'prompt',
    deck: buildDeck(mode, rng),
    index: 0,
    lastWrongSoundAt: null,
    soundEffect: 'none',
    soundEventId: 0,
  };
}

function advanceState(state: GameState, rng: RandomFn): GameState {
  const nextIndex = state.index + 1;
  if (nextIndex < state.deck.length) {
    return {
      ...state,
      phase: 'prompt',
      index: nextIndex,
      soundEffect: 'none',
    };
  }

  const lastId = getCurrentItem(state).id;
  const nextDeck = isRandomMode(state.mode)
    ? buildDeck(state.mode, rng, lastId)
    : state.deck;

  return {
    ...state,
    phase: 'prompt',
    deck: nextDeck,
    index: 0,
    soundEffect: 'none',
  };
}

export function gameReducer(
  state: GameState,
  action: GameAction,
  rng: RandomFn = Math.random,
): GameState {
  switch (action.type) {
    case 'CLEAR_SOUND':
      return state.soundEffect === 'none'
        ? state
        : { ...state, soundEffect: 'none' };

    case 'SET_MODE':
      return {
        mode: action.mode,
        phase: 'prompt',
        deck: buildDeck(action.mode, rng),
        index: 0,
        lastWrongSoundAt: null,
        soundEffect: 'none',
        soundEventId: state.soundEventId,
      };

    case 'NEXT':
      if (state.phase !== 'celebrating') {
        return state;
      }
      return advanceState(state, rng);

    case 'KEY_DOWN': {
      const classified = classifyKey(action.input);
      if (classified.kind === 'ignore') {
        return state;
      }

      if (state.phase === 'celebrating') {
        if (classified.kind === 'advance') {
          return advanceState(state, rng);
        }
        return state.soundEffect === 'none'
          ? state
          : { ...state, soundEffect: 'none' };
      }

      if (classified.kind !== 'char') {
        return state;
      }

      const current = getCurrentItem(state);
      if (classified.value === current.key) {
        return {
          ...state,
          phase: 'celebrating',
          soundEffect: 'success',
          soundEventId: state.soundEventId + 1,
        };
      }

      const canPlayBoop =
        state.lastWrongSoundAt === null ||
        action.now - state.lastWrongSoundAt >= WRONG_SOUND_COOLDOWN_MS;

      if (canPlayBoop) {
        return {
          ...state,
          lastWrongSoundAt: action.now,
          soundEffect: 'try-again',
          soundEventId: state.soundEventId + 1,
        };
      }

      return state.soundEffect === 'none'
        ? state
        : { ...state, soundEffect: 'none' };
    }
  }
}

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadSavedMode(
  storage: Pick<Storage, 'getItem'> | null = getDefaultStorage(),
): GameMode {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.mode);
    if (raw && VALID_MODES.has(raw)) {
      return raw as GameMode;
    }
  } catch {
    // Ignore storage read failures.
  }
  return DEFAULT_MODE;
}

export function saveMode(
  mode: GameMode,
  storage: Pick<Storage, 'setItem'> | null = getDefaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEYS.mode, mode);
  } catch {
    // Ignore storage write failures.
  }
}

export function loadSavedSound(
  storage: Pick<Storage, 'getItem'> | null = getDefaultStorage(),
): boolean {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.sound);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore storage read failures.
  }
  return true;
}

export function saveSound(
  enabled: boolean,
  storage: Pick<Storage, 'setItem'> | null = getDefaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEYS.sound, String(enabled));
  } catch {
    // Ignore storage write failures.
  }
}
