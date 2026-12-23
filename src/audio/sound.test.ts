import { describe, expect, it, vi } from 'vitest';
import { createSoundPlayer } from './sound';

function createFakeAudioContext(state: AudioContextState = 'running') {
  const oscillators: Array<{
    type: OscillatorType;
    frequency: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }> = [];

  const gains: Array<{
    gain: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
  }> = [];

  const ctx = {
    state,
    currentTime: 1,
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    createOscillator: vi.fn(() => {
      const osc = {
        type: 'sine' as OscillatorType,
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(osc);
      return osc;
    }),
    createGain: vi.fn(() => {
      const gain = {
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
      gains.push(gain);
      return gain;
    }),
  };

  return {
    ctx: ctx as unknown as AudioContext,
    raw: ctx,
    oscillators,
    gains,
  };
}

describe('createSoundPlayer', () => {
  it('initializes AudioContext lazily on first sound or unlock', () => {
    const fake = createFakeAudioContext();
    const factory = vi.fn(() => fake.ctx);

    const player = createSoundPlayer({ getAudioContext: factory });
    expect(factory).not.toHaveBeenCalled();

    player.unlock();
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('plays an ascending C5-E5-G5 triad on success', () => {
    const fake = createFakeAudioContext();
    const player = createSoundPlayer({ getAudioContext: () => fake.ctx });

    player.playSuccess();

    expect(fake.oscillators).toHaveLength(3);
    const freqs = fake.oscillators.map(
      (osc) => osc.frequency.setValueAtTime.mock.calls[0][0],
    );
    expect(freqs).toEqual([523.25, 659.25, 783.99]);
    for (const osc of fake.oscillators) {
      expect(osc.start).toHaveBeenCalledTimes(1);
      expect(osc.stop).toHaveBeenCalledTimes(1);
    }
  });

  it('plays a soft gentle downward sine boop on try again', () => {
    const fake = createFakeAudioContext();
    const player = createSoundPlayer({ getAudioContext: () => fake.ctx });

    player.playTryAgain();

    expect(fake.oscillators).toHaveLength(1);
    const osc = fake.oscillators[0];
    expect(osc.type).toBe('sine');
    expect(osc.frequency.setValueAtTime.mock.calls[0][0]).toBe(220);
    expect(osc.frequency.exponentialRampToValueAtTime.mock.calls[0][0]).toBe(190);
    expect(osc.start).toHaveBeenCalledTimes(1);
    expect(osc.stop).toHaveBeenCalledTimes(1);

    const peakGain = fake.gains[0].gain.linearRampToValueAtTime.mock.calls[0][0];
    expect(peakGain).toBeLessThanOrEqual(0.12);
  });

  it('resumes a suspended AudioContext', () => {
    const fake = createFakeAudioContext('suspended');
    const player = createSoundPlayer({ getAudioContext: () => fake.ctx });

    player.playSuccess();
    expect(fake.raw.resume).toHaveBeenCalledTimes(1);
  });

  it('fails silently when AudioContext is unavailable or throws', () => {
    const unavailable = createSoundPlayer({ getAudioContext: () => null });
    expect(() => unavailable.unlock()).not.toThrow();
    expect(() => unavailable.playSuccess()).not.toThrow();
    expect(() => unavailable.playTryAgain()).not.toThrow();

    const broken = createSoundPlayer({
      getAudioContext: () => {
        throw new Error('Audio blocked');
      },
    });
    expect(() => broken.playSuccess()).not.toThrow();
    expect(() => broken.playTryAgain()).not.toThrow();
  });
});
