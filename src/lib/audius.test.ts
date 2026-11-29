import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { art, normalizeTrack, streamUrl } from './audius';

/* ------------------------------- normalizers ------------------------------ */

describe('normalizeTrack', () => {
  it('maps a full Audius payload onto the Track shape', () => {
    const t = normalizeTrack({
      id: 'abc123',
      title: 'Nightdrive',
      duration: 214,
      genre: 'House',
      mood: 'Energizing',
      play_count: 5120,
      favorite_count: 44,
      repost_count: 7,
      permalink: '/artist/nightdrive',
      description: 'demo',
      release_date: '2026-01-02',
      artwork: { '480x480': 'https://cdn/480.jpg' },
      user: { name: 'Nightdrive', handle: 'nightdrive', is_verified: true },
    });

    expect(t).toMatchObject({
      id: 'abc123',
      title: 'Nightdrive',
      artist: 'Nightdrive',
      artistHandle: 'nightdrive',
      artistVerified: true,
      duration: 214,
      genre: 'House',
      playCount: 5120,
      favoriteCount: 44,
      repostCount: 7,
      streamable: true,
      permalink: '/artist/nightdrive',
      releaseDate: '2026-01-02',
    });
  });

  it('falls back to the handle when the artist has no display name', () => {
    expect(normalizeTrack({ id: '1', user: { handle: 'ghost' } }).artist).toBe('ghost');
  });

  it('falls back to a placeholder when there is no user at all', () => {
    const t = normalizeTrack({ id: '1' });
    expect(t.artist).toBe('Unknown artist');
    expect(t.artistHandle).toBe('');
    expect(t.artistVerified).toBe(false);
  });

  it('titles untitled uploads rather than rendering undefined', () => {
    expect(normalizeTrack({ id: '1' }).title).toBe('Untitled');
  });

  it('coerces missing or junk numerics to zero', () => {
    const t = normalizeTrack({ id: '1', duration: 'abc', play_count: null });
    expect(t.duration).toBe(0);
    expect(t.playCount).toBe(0);
    expect(t.favoriteCount).toBe(0);
  });

  it('normalises empty-string metadata to null', () => {
    const t = normalizeTrack({ id: '1', genre: '', mood: '' });
    expect(t.genre).toBeNull();
    expect(t.mood).toBeNull();
  });

  it('treats a track as streamable unless explicitly told otherwise', () => {
    expect(normalizeTrack({ id: '1' }).streamable).toBe(true);
    expect(normalizeTrack({ id: '1', is_streamable: false }).streamable).toBe(false);
    expect(normalizeTrack({ id: '1', is_delete: true }).streamable).toBe(false);
  });
});

/* --------------------------------- artwork -------------------------------- */

describe('art', () => {
  const full = { '150x150': 's.jpg', '480x480': 'm.jpg', '1000x1000': 'l.jpg' };

  it('returns the requested size when present', () => {
    expect(art(full, '150x150')).toBe('s.jpg');
    expect(art(full, '1000x1000')).toBe('l.jpg');
  });

  it('defaults to the medium size', () => {
    expect(art(full)).toBe('m.jpg');
  });

  it('degrades through the remaining sizes when the request is unavailable', () => {
    expect(art({ '150x150': 's.jpg' }, '1000x1000')).toBe('s.jpg');
    expect(art({ '1000x1000': 'l.jpg' }, '480x480')).toBe('l.jpg');
  });

  it('returns null for a track with no artwork', () => {
    expect(art(null)).toBeNull();
    expect(art({}, '480x480')).toBeNull();
  });
});

/* -------------------------------- streaming ------------------------------- */

describe('streamUrl', () => {
  it('builds an identified stream endpoint', () => {
    const url = new URL(streamUrl('abc123'));
    expect(url.pathname).toBe('/v1/tracks/abc123/stream');
    expect(url.searchParams.get('app_name')).toBe('Airwave');
  });

  it('honours an explicit host', () => {
    expect(streamUrl('abc123', 'https://node.example')).toContain('https://node.example/v1/');
  });
});

/* ------------------------- queries over the network ----------------------- */

describe('search queries', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('short-circuits blank queries without touching the network', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { searchArtists, searchCollections, searchTracks } = await import('./audius');

    expect(await searchTracks('')).toEqual([]);
    expect(await searchTracks('   ')).toEqual([]);
    expect(await searchCollections('')).toEqual([]);
    expect(await searchArtists('  ')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('drops unplayable results from a track listing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (!input.includes('/v1')) {
          return { ok: true, json: async () => ({ data: ['https://node.example'] }) };
        }
        return {
          ok: true,
          json: async () => ({
            data: [
              { id: 'ok', title: 'Playable', duration: 120, user: { handle: 'a' } },
              { id: 'zero', title: 'Zero length', duration: 0, user: { handle: 'a' } },
              { id: 'gone', title: 'Deleted', duration: 120, is_delete: true, user: { handle: 'a' } },
              { id: 'blocked', title: 'Not streamable', duration: 120, is_streamable: false, user: { handle: 'a' } },
            ],
          }),
        };
      }),
    );

    const { trending } = await import('./audius');
    const tracks = await trending();
    expect(tracks.map((t) => t.id)).toEqual(['ok']);
  });

  it('sends app_name and the caller parameters', async () => {
    const fetchMock = vi.fn(async (input: string) => {
      if (!input.includes('/v1')) {
        return { ok: true, json: async () => ({ data: ['https://node.example'] }) };
      }
      return { ok: true, json: async () => ({ data: [] }) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { trending } = await import('./audius');
    await trending({ genre: 'Techno', limit: 5 });

    const called = new URL(fetchMock.mock.calls.at(-1)![0] as string);
    expect(called.pathname).toBe('/v1/tracks/trending');
    expect(called.searchParams.get('app_name')).toBe('Airwave');
    expect(called.searchParams.get('genre')).toBe('Techno');
    expect(called.searchParams.get('limit')).toBe('5');
    expect(called.searchParams.get('time')).toBe('week');
  });

  it('fails over to the next discovery node when one errors', async () => {
    const seen: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (!input.includes('/v1')) {
          return { ok: true, json: async () => ({ data: ['https://dead.example', 'https://live.example'] }) };
        }
        seen.push(new URL(input).origin);
        if (input.startsWith('https://dead.example')) {
          return { ok: false, status: 502, statusText: 'Bad Gateway' };
        }
        return { ok: true, json: async () => ({ data: [{ id: 'ok', duration: 10, user: { handle: 'a' } }] }) };
      }),
    );

    const { trending } = await import('./audius');
    const tracks = await trending();

    expect(seen).toEqual(['https://dead.example', 'https://live.example']);
    expect(tracks.map((t) => t.id)).toEqual(['ok']);
  });

  it('surfaces an error when no discovery node answers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (!input.includes('/v1')) {
          return { ok: true, json: async () => ({ data: ['https://a.example', 'https://b.example'] }) };
        }
        throw new Error('network down');
      }),
    );

    const { trending } = await import('./audius');
    await expect(trending()).rejects.toThrow('network down');
  });

  it('falls back to the default host when discovery itself fails', async () => {
    const hits: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (!input.includes('/v1')) throw new Error('discovery unreachable');
        hits.push(new URL(input).origin);
        return { ok: true, json: async () => ({ data: [] }) };
      }),
    );

    const { trending } = await import('./audius');
    await trending();
    expect(hits).toEqual(['https://api.audius.co']);
  });
});
