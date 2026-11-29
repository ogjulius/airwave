import { describe, expect, it } from 'vitest';
import { formatCount, formatTime, totalDuration } from './format';

describe('formatTime', () => {
  it('renders sub-hour durations as m:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(9)).toBe('0:09');
    expect(formatTime(60)).toBe('1:00');
    expect(formatTime(90)).toBe('1:30');
    expect(formatTime(599)).toBe('9:59');
    expect(formatTime(3599)).toBe('59:59');
  });

  it('renders hour-long durations as h:mm:ss', () => {
    expect(formatTime(3600)).toBe('1:00:00');
    expect(formatTime(3661)).toBe('1:01:01');
    expect(formatTime(7322)).toBe('2:02:02');
  });

  it('truncates fractional seconds rather than rounding up', () => {
    expect(formatTime(59.9)).toBe('0:59');
    expect(formatTime(119.999)).toBe('1:59');
  });

  it('returns a placeholder for values that cannot be a position', () => {
    expect(formatTime(-1)).toBe('--:--');
    expect(formatTime(NaN)).toBe('--:--');
    expect(formatTime(Infinity)).toBe('--:--');
  });
});

describe('formatCount', () => {
  it('passes through counts below a thousand', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(1)).toBe('1');
    expect(formatCount(999)).toBe('999');
  });

  it('abbreviates thousands, dropping a trailing .0', () => {
    expect(formatCount(1000)).toBe('1K');
    expect(formatCount(1100)).toBe('1.1K');
    expect(formatCount(9949)).toBe('9.9K');
    expect(formatCount(10_000)).toBe('10K');
    expect(formatCount(999_000)).toBe('999K');
  });

  it('abbreviates millions', () => {
    expect(formatCount(1_000_000)).toBe('1M');
    expect(formatCount(1_250_000)).toBe('1.3M');
    expect(formatCount(42_000_000)).toBe('42M');
  });

  it('treats missing counts as zero', () => {
    expect(formatCount(NaN)).toBe('0');
  });
});

describe('totalDuration', () => {
  it('sums track durations into minutes', () => {
    expect(totalDuration([{ duration: 180 }, { duration: 240 }])).toBe('7 min');
  });

  it('switches to hours past the hour mark', () => {
    expect(totalDuration([{ duration: 3600 }, { duration: 1800 }])).toBe('1 hr 30 min');
  });

  it('handles an empty collection', () => {
    expect(totalDuration([])).toBe('0 min');
  });
});
