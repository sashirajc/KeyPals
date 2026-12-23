import type { LearningItem } from '../data/content';
import type { GamePhase } from '../game/state';
import { formatItemLabel, Illustration } from './Illustration';
import { NextButton } from './NextButton';

export interface StageProps {
  item: LearningItem;
  phase: GamePhase;
  onNext: () => void;
}

export function Stage({ item, phase, onNext }: StageProps) {
  if (phase === 'celebrating') {
    const label = formatItemLabel(item);
    return (
      <main
        aria-live="polite"
        className="flex flex-1 flex-col items-center justify-center gap-5 px-4 pb-10 text-center sm:gap-7"
      >
        <div
          key={`${item.id}-celebrate`}
          className="animate-celebrate-pop flex flex-col items-center gap-4 sm:gap-6"
        >
          <span
            data-testid="celebrate-symbol"
            className={`select-none text-6xl font-black leading-none tracking-tight sm:text-8xl ${item.accentClass}`}
          >
            {item.symbol}
          </span>

          <Illustration item={item} />

          <h1 className="text-4xl font-black tracking-tight text-slate-800 sm:text-6xl">
            {item.kind === 'number' && item.count === 0
              ? `0 ${item.pluralWord ?? item.word}`
              : label}
          </h1>
        </div>

        <NextButton onNext={onNext} />
      </main>
    );
  }

  return (
    <main
      aria-live="polite"
      className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-12 text-center"
    >
      <div
        key={`${item.id}-prompt`}
        className="animate-gentle-float flex flex-col items-center"
      >
        <span
          data-testid="prompt-symbol"
          className={`select-none text-[clamp(9rem,34vw,20rem)] font-black leading-none tracking-tight drop-shadow-sm ${item.accentClass}`}
        >
          {item.symbol}
        </span>
      </div>

      <p className="rounded-full bg-white/75 px-5 py-2 text-lg font-bold text-slate-600 shadow-sm ring-1 ring-black/5 sm:text-xl">
        Find this key on your keyboard
      </p>
    </main>
  );
}
