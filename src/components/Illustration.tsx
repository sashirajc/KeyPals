import type { LearningItem } from '../data/content';

export interface IllustrationProps {
  item: LearningItem;
}

export function formatItemLabel(item: LearningItem): string {
  if (item.kind === 'letter') {
    return item.word;
  }
  const count = item.count ?? 0;
  if (count === 0) {
    return 'Zero!';
  }
  const noun = count === 1 ? item.word : (item.pluralWord ?? item.word);
  return `${count} ${noun}`;
}

export function Illustration({ item }: IllustrationProps) {
  if (item.kind === 'number') {
    const count = item.count ?? 0;

    if (count === 0) {
      return (
        <div
          data-testid="empty-tray"
          role="img"
          aria-label="Zero — empty basket"
          className="flex h-40 w-64 flex-col items-center justify-center rounded-3xl border-4 border-dashed border-slate-300 bg-white/80 shadow-inner sm:h-48 sm:w-80"
        >
          <span className="text-4xl font-extrabold text-slate-400">Zero!</span>
          <span className="mt-2 text-lg font-semibold text-slate-500">
            0 {item.pluralWord ?? item.word}
          </span>
        </div>
      );
    }

    const label = formatItemLabel(item);
    const items = Array.from({ length: count }, (_, idx) => idx);
    const colsClass =
      count <= 3
        ? 'grid-flow-col auto-cols-max'
        : count === 4
          ? 'grid-cols-2'
          : 'grid-cols-3 sm:grid-cols-5';

    return (
      <div
        role="img"
        aria-label={label}
        className={`grid ${colsClass} place-items-center gap-3 rounded-3xl bg-white/80 px-6 py-5 shadow-sm ring-1 ring-black/5 sm:gap-5 sm:px-8 sm:py-6`}
      >
        {items.map((idx) => (
          <span
            key={idx}
            data-testid="count-item"
            aria-hidden="true"
            className="select-none text-6xl leading-none drop-shadow-sm sm:text-7xl md:text-8xl"
          >
            {item.emoji}
          </span>
        ))}
      </div>
    );
  }

  return (
    <span
      role="img"
      aria-label={item.word}
      className="inline-block select-none text-[clamp(7rem,22vw,13rem)] leading-none drop-shadow-sm"
    >
      {item.emoji}
    </span>
  );
}
