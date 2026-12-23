import type { MouseEvent } from 'react';

export interface NextButtonProps {
  onNext: () => void;
}

export function NextButton({ onNext }: NextButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onNext();
    event.currentTarget.blur();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-emerald-500 px-8 py-4 text-2xl font-extrabold text-white shadow-lg shadow-emerald-600/25 transition hover:scale-105 hover:bg-emerald-600 active:scale-95 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:px-10 sm:py-5 sm:text-3xl"
    >
      <span>Next</span>
      <span aria-hidden="true" className="transition group-hover:translate-x-1">
        →
      </span>
      <span className="ml-1 hidden rounded-lg bg-white/25 px-2.5 py-0.5 text-sm font-bold tracking-wide text-white sm:inline">
        Space
      </span>
    </button>
  );
}
