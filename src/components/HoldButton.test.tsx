import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HoldButton } from './HoldButton';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup() {
  const onComplete = vi.fn();
  render(<HoldButton onComplete={onComplete}>Ta bort Astrid</HoldButton>);
  return { onComplete, button: screen.getByRole('button', { name: /Ta bort Astrid/ }) };
}
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('HoldButton', () => {
  it('tells the person to hold, so a tap is not a mystery', () => {
    const { button } = setup();
    expect(button).toHaveAccessibleName('Ta bort Astrid Håll in i 3 sekunder');
    expect(button.className).toMatch(/min-h-14/);
  });

  it('does nothing for a quick tap with a finger or a mouse', () => {
    const { button, onComplete } = setup();
    fireEvent.pointerDown(button);
    wait(150);
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    wait(10_000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('does nothing for a click that was not held, such as one from a script', () => {
    const { button, onComplete } = setup();
    fireEvent.click(button);
    wait(10_000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('fires after three seconds of holding a finger or a mouse button down', () => {
    const { button, onComplete } = setup();
    fireEvent.pointerDown(button);
    wait(2900);
    expect(onComplete).not.toHaveBeenCalled();
    wait(100);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('shows how long is left while holding, and goes back afterwards', () => {
    const { button } = setup();
    fireEvent.pointerDown(button);
    expect(button).toHaveTextContent('Håll kvar … 3');
    wait(1000);
    expect(button).toHaveTextContent('Håll kvar … 2');
    fireEvent.pointerUp(button);
    expect(button).toHaveTextContent('Håll in i 3 sekunder');
  });

  it('is cancelled when the finger slides off or is taken over by a scroll', () => {
    const { button, onComplete } = setup();
    fireEvent.pointerDown(button);
    wait(2000);
    fireEvent.pointerLeave(button);
    wait(5000);
    fireEvent.pointerDown(button);
    wait(2000);
    fireEvent.pointerCancel(button);
    wait(5000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it.each([' ', 'Enter'])('works from the keyboard: holding %j counts', (key) => {
    const { button, onComplete } = setup();
    fireEvent.keyDown(button, { key });
    wait(2900);
    expect(onComplete).not.toHaveBeenCalled();
    wait(100);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it.each([' ', 'Enter'])('a key released early cancels (%j)', (key) => {
    const { button, onComplete } = setup();
    fireEvent.keyDown(button, { key });
    wait(2000);
    fireEvent.keyUp(button, { key });
    wait(5000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('ignores the key repeat, which would otherwise start again and again', () => {
    const { button, onComplete } = setup();
    fireEvent.keyDown(button, { key: ' ' });
    for (let i = 0; i < 5; i += 1) {
      wait(500);
      fireEvent.keyDown(button, { key: ' ', repeat: true });
    }
    expect(onComplete).not.toHaveBeenCalled(); // 2.5 s in: the repeats did not restart the clock
    wait(500);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('is cancelled when focus moves away mid-hold', () => {
    const { button, onComplete } = setup();
    fireEvent.keyDown(button, { key: 'Enter' });
    wait(2000);
    fireEvent.blur(button);
    wait(5000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('keeps going when a mouse hold makes the button lose focus, as Safari does on a press', () => {
    const { button, onComplete } = setup();
    button.focus(); // where the question left it
    fireEvent.pointerDown(button);
    fireEvent.blur(button);
    wait(3000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('is still cancelled by letting go after a mouse hold lost focus', () => {
    const { button, onComplete } = setup();
    fireEvent.pointerDown(button);
    fireEvent.blur(button);
    wait(1000);
    fireEvent.pointerUp(button);
    wait(5000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('other keys do nothing', () => {
    const { button, onComplete } = setup();
    fireEvent.keyDown(button, { key: 'a' });
    wait(5000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('does not show the browser menu on a long press', () => {
    const { button } = setup();
    expect(fireEvent.contextMenu(button)).toBe(false); // preventDefault was called
  });
});
