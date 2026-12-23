import { ParentControls } from './components/ParentControls';
import { Stage } from './components/Stage';
import { useKeyPals } from './hooks/useKeyPals';

export function App() {
  const { state, currentItem, soundEnabled, setMode, toggleSound, next } =
    useKeyPals();

  return (
    <div
      className={`flex min-h-dvh flex-col transition-colors duration-300 ${currentItem.bgClass}`}
    >
      <ParentControls
        mode={state.mode}
        soundEnabled={soundEnabled}
        onSelectMode={setMode}
        onToggleSound={toggleSound}
      />
      <Stage item={currentItem} phase={state.phase} onNext={next} />
    </div>
  );
}
