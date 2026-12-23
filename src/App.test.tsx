import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { STORAGE_KEYS } from './game/state';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows A prompt without revealing Apple initially', () => {
    render(<App />);
    expect(screen.getByTestId('prompt-symbol')).toHaveTextContent('A');
    expect(screen.queryByText('Apple')).not.toBeInTheDocument();
  });

  it('keeps prompt unchanged and reveals nothing on wrong key or Ctrl+A', () => {
    render(<App />);

    fireEvent.keyDown(window, { key: 'z' });
    expect(screen.getByTestId('prompt-symbol')).toHaveTextContent('A');
    expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    expect(screen.queryByText(/wrong|try again|no!/i)).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    expect(screen.getByTestId('prompt-symbol')).toHaveTextContent('A');
    expect(screen.queryByText('Apple')).not.toBeInTheDocument();
  });

  it('celebrates on matching key (case-insensitive), ignores repeat/same key, and advances on Space', () => {
    render(<App />);

    fireEvent.keyDown(window, { key: 'A', shiftKey: true });
    expect(screen.getByText('Apple')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'a' });
    expect(screen.getByText('Apple')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: ' ', repeat: true });
    expect(screen.getByText('Apple')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.getByTestId('prompt-symbol')).toHaveTextContent('B');
    expect(screen.queryByText('Apple')).not.toBeInTheDocument();
  });

  it('switches to Numbers mode, blurs clicked button so Space does not re-click, and handles 0', async () => {
    const user = userEvent.setup();
    render(<App />);

    const numbersBtn = screen.getByRole('button', {
      name: /numbers 0–9 \(in order\)/i,
    });
    await user.click(numbersBtn);

    expect(localStorage.getItem(STORAGE_KEYS.mode)).toBe('numbers-seq');
    expect(document.activeElement).not.toBe(numbersBtn);
    expect(screen.getByTestId('prompt-symbol')).toHaveTextContent('0');

    fireEvent.keyDown(window, { key: '0' });
    expect(screen.getByTestId('empty-tray')).toBeInTheDocument();
    expect(screen.getByText(/zero/i)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.getByTestId('prompt-symbol')).toHaveTextContent('1');
    expect(localStorage.getItem(STORAGE_KEYS.mode)).toBe('numbers-seq');
  });

  it('persists sound toggle and blurs the button after click', async () => {
    const user = userEvent.setup();
    render(<App />);

    const soundBtn = screen.getByRole('button', { name: /sound/i });
    expect(soundBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(soundBtn);
    expect(soundBtn).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem(STORAGE_KEYS.sound)).toBe('false');
    expect(document.activeElement).not.toBe(soundBtn);
  });
});
