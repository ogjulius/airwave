import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { load, save, uid } from './storage';

/** Minimal localStorage stand-in so these tests need no DOM environment. */
function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('save / load', () => {
  it('round-trips JSON-serialisable values', () => {
    save('queue', [{ id: '1' }]);
    expect(load('queue', [])).toEqual([{ id: '1' }]);

    save('volume', 0.42);
    expect(load('volume', 1)).toBe(0.42);

    save('muted', false);
    expect(load('muted', true)).toBe(false);
  });

  it('namespaces keys to avoid collisions with other apps on the origin', () => {
    save('pos', 3);
    expect(localStorage.getItem('airwave:pos')).toBe('3');
    expect(localStorage.getItem('pos')).toBeNull();
  });

  it('returns the fallback for keys that were never written', () => {
    expect(load('nothing-here', 'fallback')).toBe('fallback');
  });

  it('returns the fallback instead of throwing on corrupted JSON', () => {
    localStorage.setItem('airwave:queue', '{not json');
    expect(load('queue', [])).toEqual([]);
  });

  it('distinguishes a stored null from a missing key', () => {
    save('repeat', null);
    expect(load('repeat', 'off')).toBeNull();
  });

  it('swallows write failures so playback survives a full quota', () => {
    vi.stubGlobal('localStorage', {
      ...memoryStorage(),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    expect(() => save('queue', [1, 2, 3])).not.toThrow();
  });
});

describe('uid', () => {
  it('produces a non-empty id', () => {
    expect(uid().length).toBeGreaterThan(0);
  });

  it('does not collide across a tight loop', () => {
    const ids = new Set(Array.from({ length: 2000 }, () => uid()));
    expect(ids.size).toBe(2000);
  });
});
