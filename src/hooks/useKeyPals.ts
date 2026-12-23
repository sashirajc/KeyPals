import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createSoundPlayer } from '../audio/sound';
import type { GameMode } from '../data/content';
import {
  classifyKey,
  createInitialState,
  gameReducer,
  getCurrentItem,
  loadSavedMode,
  loadSavedSound,
  saveMode,
  saveSound,
  type GameAction,
  type GameState,
} from '../game/state';

function reducer(state: GameState, action: GameAction): GameState {
  return gameReducer(state, action);
}

export function useKeyPals() {
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    () => createInitialState(loadSavedMode()),
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSavedSound(),
  );

  const soundPlayerRef = useRef<ReturnType<typeof createSoundPlayer> | null>(
    null,
  );
  if (!soundPlayerRef.current) {
    soundPlayerRef.current = createSoundPlayer();
  }

  const lastPlayedEventRef = useRef<number>(0);

  useEffect(() => {
    if (
      state.soundEventId === 0 ||
      state.soundEventId === lastPlayedEventRef.current
    ) {
      return;
    }
    lastPlayedEventRef.current = state.soundEventId;
    if (!soundEnabled) {
      return;
    }
    if (state.soundEffect === 'success') {
      soundPlayerRef.current?.playSuccess();
    } else if (state.soundEffect === 'try-again') {
      soundPlayerRef.current?.playTryAgain();
    }
  }, [soundEnabled, state.soundEffect, state.soundEventId]);

  const phaseRef = useRef(state.phase);
  phaseRef.current = state.phase;

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isInteractiveTarget =
        target !== null &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      const classified = classifyKey(event);
      if (classified.kind === 'advance' && isInteractiveTarget) {
        return;
      }

      if (classified.kind === 'advance' && phaseRef.current === 'celebrating') {
        event.preventDefault();
      }

      if (classified.kind !== 'ignore' && soundEnabledRef.current) {
        soundPlayerRef.current?.unlock();
      }

      dispatch({
        type: 'KEY_DOWN',
        input: {
          key: event.key,
          code: event.code,
          repeat: event.repeat,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          altKey: event.altKey,
          shiftKey: event.shiftKey,
        },
        now: Date.now(),
      });
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const setMode = useCallback((mode: GameMode) => {
    saveMode(mode);
    dispatch({ type: 'SET_MODE', mode });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSound(next);
      if (next) {
        soundPlayerRef.current?.unlock();
      }
      return next;
    });
  }, []);

  const next = useCallback(() => {
    dispatch({ type: 'NEXT' });
  }, []);

  return {
    state,
    currentItem: getCurrentItem(state),
    soundEnabled,
    setMode,
    toggleSound,
    next,
  };
}
