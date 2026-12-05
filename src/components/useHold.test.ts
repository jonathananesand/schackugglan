import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHold } from './useHold';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const setup = (durationMs?: number) => {
  const onComplete = vi.fn();
  const hook = renderHook(() => useHold({ onComplete, durationMs }));
  return { onComplete, ...hook };
};

describe('useHold', () => {
  it('is idle until it is started', () => {
    const { result, onComplete } = setup();
    expect(result.current).toMatchObject({ holding: false, secondsLeft: 3 });
    act(() => void vi.advanceTimersByTime(10_000));
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('does not fire for a quick tap, however long we wait afterwards', () => {
    const { result, onComplete } = setup();
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(200));
    act(() => result.current.cancel());
    act(() => void vi.advanceTimersByTime(10_000));
    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.holding).toBe(false);
  });

  it('fires once after three seconds, and not a moment before', () => {
    const { result, onComplete } = setup();
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(2999));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onComplete).toHaveBeenCalledTimes(1);
    act(() => void vi.advanceTimersByTime(10_000));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(result.current.holding).toBe(false);
  });

  it('is cancelled by an early release, and a new hold starts from zero', () => {
    const { result, onComplete } = setup();
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(2500));
    act(() => result.current.cancel());
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(2500));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(500));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('counts down the seconds left while holding', () => {
    const { result } = setup();
    act(() => result.current.start());
    expect(result.current).toMatchObject({ holding: true, secondsLeft: 3 });
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.secondsLeft).toBe(2);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.secondsLeft).toBe(1);
  });

  it('starting twice does not restart or double up', () => {
    const { result, onComplete } = setup();
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(2000));
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(1000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('uses the duration it is given', () => {
    const { result, onComplete } = setup(1000);
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(1000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does nothing after the screen is gone', () => {
    const { result, onComplete, unmount } = setup();
    act(() => result.current.start());
    unmount();
    act(() => void vi.advanceTimersByTime(10_000));
    expect(onComplete).not.toHaveBeenCalled();
  });
});
