import type { MouseEvent } from 'react';
import { MODE_OPTIONS, type GameMode } from '../data/content';

export interface ParentControlsProps {
  mode: GameMode;
  soundEnabled: boolean;
  onSelectMode: (mode: GameMode) => void;
  onToggleSound: () => void;
}

export function ParentControls({
  mode,
  soundEnabled,
  onSelectMode,
  onToggleSound,
}: ParentControlsProps) {
  function handleModeClick(
    event: MouseEvent<HTMLButtonElement>,
    nextMode: GameMode,
  ) {
    onSelectMode(nextMode);
    event.currentTarget.blur();
  }

  function handleSoundClick(event: MouseEvent<HTMLButtonElement>) {
    onToggleSound();
    event.currentTarget.blur();
  }

  return (
    <header className="relative z-10 flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
      <div className="flex items-center gap-2 select-none">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-lg font-black text-white shadow-sm"
        >
          K
        </span>
        <span className="text-xl font-extrabold tracking-tight text-slate-700">
          KeyPals
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Game mode"
          className="flex flex-wrap items-center gap-1 rounded-2xl bg-white/75 p-1 shadow-sm ring-1 ring-black/5 backdrop-blur-sm"
        >
          {MODE_OPTIONS.map((option) => {
            const active = option.id === mode;
            return (
              <button
                key={option.id}
                type="button"
                aria-label={option.label}
                aria-pressed={active}
                title={option.description}
                onClick={(event) => handleModeClick(event, option.id)}
                className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 sm:px-3 sm:text-sm ${
                  active
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {option.shortLabel}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label={soundEnabled ? 'Sound On' : 'Sound Off'}
          aria-pressed={soundEnabled}
          onClick={handleSoundClick}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold shadow-sm ring-1 ring-black/5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 sm:text-sm ${
            soundEnabled
              ? 'bg-white/85 text-slate-700 hover:bg-white'
              : 'bg-slate-200/80 text-slate-500 hover:bg-slate-200'
          }`}
        >
          <span aria-hidden="true">{soundEnabled ? '🔊' : '🔇'}</span>
          <span className="hidden sm:inline">
            {soundEnabled ? 'On' : 'Off'}
          </span>
        </button>
      </div>
    </header>
  );
}
