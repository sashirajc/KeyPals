export type ItemKind = 'letter' | 'number';

export type GameMode =
  | 'alphabet-seq'
  | 'alphabet-rand'
  | 'numbers-seq'
  | 'numbers-rand'
  | 'mixed-rand';

export interface LearningItem {
  id: string;
  symbol: string;
  key: string;
  kind: ItemKind;
  word: string;
  pluralWord?: string;
  emoji: string;
  count?: number;
  bgClass: string;
  accentClass: string;
}

export interface ModeOption {
  id: GameMode;
  label: string;
  shortLabel: string;
  description: string;
}

const THEMES: ReadonlyArray<{ bgClass: string; accentClass: string }> = [
  { bgClass: 'bg-amber-50', accentClass: 'text-amber-600' },
  { bgClass: 'bg-sky-50', accentClass: 'text-sky-600' },
  { bgClass: 'bg-emerald-50', accentClass: 'text-emerald-600' },
  { bgClass: 'bg-rose-50', accentClass: 'text-rose-600' },
  { bgClass: 'bg-violet-50', accentClass: 'text-violet-600' },
  { bgClass: 'bg-orange-50', accentClass: 'text-orange-600' },
];

function themeAt(index: number) {
  return THEMES[index % THEMES.length];
}

const LETTER_ENTRIES: ReadonlyArray<{
  symbol: string;
  word: string;
  emoji: string;
}> = [
  { symbol: 'A', word: 'Apple', emoji: '🍎' },
  { symbol: 'B', word: 'Ball', emoji: '⚽' },
  { symbol: 'C', word: 'Cat', emoji: '🐱' },
  { symbol: 'D', word: 'Dog', emoji: '🐶' },
  { symbol: 'E', word: 'Elephant', emoji: '🐘' },
  { symbol: 'F', word: 'Fish', emoji: '🐟' },
  { symbol: 'G', word: 'Giraffe', emoji: '🦒' },
  { symbol: 'H', word: 'Hat', emoji: '🎩' },
  { symbol: 'I', word: 'Ice Cream', emoji: '🍦' },
  { symbol: 'J', word: 'Juice', emoji: '🧃' },
  { symbol: 'K', word: 'Kite', emoji: '🪁' },
  { symbol: 'L', word: 'Lion', emoji: '🦁' },
  { symbol: 'M', word: 'Moon', emoji: '🌙' },
  { symbol: 'N', word: 'Nest', emoji: '🪺' },
  { symbol: 'O', word: 'Orange', emoji: '🍊' },
  { symbol: 'P', word: 'Penguin', emoji: '🐧' },
  { symbol: 'Q', word: 'Queen', emoji: '👑' },
  { symbol: 'R', word: 'Rainbow', emoji: '🌈' },
  { symbol: 'S', word: 'Sun', emoji: '☀️' },
  { symbol: 'T', word: 'Train', emoji: '🚂' },
  { symbol: 'U', word: 'Umbrella', emoji: '☂️' },
  { symbol: 'V', word: 'Violin', emoji: '🎻' },
  { symbol: 'W', word: 'Whale', emoji: '🐳' },
  { symbol: 'X', word: 'Xylophone', emoji: '🎵' },
  { symbol: 'Y', word: 'Yo-yo', emoji: '🪀' },
  { symbol: 'Z', word: 'Zebra', emoji: '🦓' },
];

const NUMBER_ENTRIES: ReadonlyArray<{
  count: number;
  word: string;
  pluralWord?: string;
  emoji: string;
}> = [
  { count: 0, word: 'Apple', pluralWord: 'Apples', emoji: '' },
  { count: 1, word: 'Star', emoji: '⭐' },
  { count: 2, word: 'Duck', pluralWord: 'Ducks', emoji: '🦆' },
  { count: 3, word: 'Apple', pluralWord: 'Apples', emoji: '🍎' },
  { count: 4, word: 'Car', pluralWord: 'Cars', emoji: '🚗' },
  { count: 5, word: 'Flower', pluralWord: 'Flowers', emoji: '🌸' },
  { count: 6, word: 'Balloon', pluralWord: 'Balloons', emoji: '🎈' },
  { count: 7, word: 'Strawberry', pluralWord: 'Strawberries', emoji: '🍓' },
  { count: 8, word: 'Butterfly', pluralWord: 'Butterflies', emoji: '🦋' },
  { count: 9, word: 'Bee', pluralWord: 'Bees', emoji: '🐝' },
];

export const LETTERS: readonly LearningItem[] = LETTER_ENTRIES.map(
  (entry, index) => ({
    id: `letter-${entry.symbol}`,
    symbol: entry.symbol,
    key: entry.symbol.toLowerCase(),
    kind: 'letter',
    word: entry.word,
    emoji: entry.emoji,
    ...themeAt(index),
  }),
);

export const NUMBERS: readonly LearningItem[] = NUMBER_ENTRIES.map(
  (entry, index) => ({
    id: `number-${entry.count}`,
    symbol: String(entry.count),
    key: String(entry.count),
    kind: 'number',
    word: entry.word,
    pluralWord: entry.pluralWord,
    emoji: entry.emoji,
    count: entry.count,
    ...themeAt(index + 1),
  }),
);

export const ALL_ITEMS: readonly LearningItem[] = [...LETTERS, ...NUMBERS];

export const MODE_OPTIONS: readonly ModeOption[] = [
  {
    id: 'alphabet-seq',
    label: 'Alphabet A–Z (In Order)',
    shortLabel: 'ABC A→Z',
    description: 'Letters A to Z in order',
  },
  {
    id: 'alphabet-rand',
    label: 'Alphabet A–Z (Random)',
    shortLabel: 'ABC Mix',
    description: 'Letters A to Z shuffled',
  },
  {
    id: 'numbers-seq',
    label: 'Numbers 0–9 (In Order)',
    shortLabel: '123 0→9',
    description: 'Numbers 0 to 9 in order',
  },
  {
    id: 'numbers-rand',
    label: 'Numbers 0–9 (Random)',
    shortLabel: '123 Mix',
    description: 'Numbers 0 to 9 shuffled',
  },
  {
    id: 'mixed-rand',
    label: 'Mixed A–Z & 0–9 (Random)',
    shortLabel: 'All Mix',
    description: 'Letters and numbers shuffled together',
  },
];
