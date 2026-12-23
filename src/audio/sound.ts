export interface SoundPlayer {
  playSuccess(): void;
  playTryAgain(): void;
  unlock(): void;
}

export interface SoundPlayerOptions {
  getAudioContext?: () => AudioContext | null;
}

const SUCCESS_NOTES_HZ = [523.25, 659.25, 783.99] as const;

function defaultGetAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  return new AudioCtx();
}

export function createSoundPlayer(
  options: SoundPlayerOptions = {},
): SoundPlayer {
  const factory = options.getAudioContext ?? defaultGetAudioContext;
  let context: AudioContext | null = null;

  function ensureContext(): AudioContext | null {
    try {
      if (!context) {
        context = factory();
      }
      if (context && context.state === 'suspended') {
        void context.resume();
      }
      return context;
    } catch {
      return null;
    }
  }

  return {
    unlock() {
      ensureContext();
    },

    playSuccess() {
      const ctx = ensureContext();
      if (!ctx) return;

      try {
        const start = ctx.currentTime;
        SUCCESS_NOTES_HZ.forEach((freq, idx) => {
          const noteStart = start + idx * 0.08;
          const noteEnd = noteStart + 0.34;

          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, noteStart);

          gain.gain.setValueAtTime(0.001, noteStart);
          gain.gain.linearRampToValueAtTime(0.14, noteStart + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, noteEnd);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(noteStart);
          osc.stop(noteEnd);
        });
      } catch {
        // Ignore playback failures in restricted browser environments.
      }
    },

    playTryAgain() {
      const ctx = ensureContext();
      if (!ctx) return;

      try {
        const start = ctx.currentTime;
        const end = start + 0.16;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, start);
        osc.frequency.exponentialRampToValueAtTime(190, end);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, end);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(end);
      } catch {
        // Ignore playback failures in restricted browser environments.
      }
    },
  };
}
