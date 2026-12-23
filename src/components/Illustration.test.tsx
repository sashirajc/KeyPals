import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LETTERS, NUMBERS } from '../data/content';
import { Illustration } from './Illustration';

describe('Illustration', () => {
  it('renders letter emoji with accessible label', () => {
    render(<Illustration item={LETTERS[0]} />);
    expect(screen.getByRole('img', { name: 'Apple' })).toHaveTextContent('🍎');
  });

  it('renders an empty tray for zero with no countable item emojis', () => {
    render(<Illustration item={NUMBERS[0]} />);
    expect(screen.getByTestId('empty-tray')).toBeInTheDocument();
    expect(screen.getByText(/zero/i)).toBeInTheDocument();
    expect(screen.queryAllByTestId('count-item')).toHaveLength(0);
  });

  it('renders the exact count of objects for digits 1–9', () => {
    render(<Illustration item={NUMBERS[4]} />);
    expect(screen.getAllByTestId('count-item')).toHaveLength(4);
    expect(screen.queryByTestId('empty-tray')).not.toBeInTheDocument();
  });
});
