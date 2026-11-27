/**
 * Audius API client.
 *
 * Audius is an open, artist-uploaded music network. Full-length tracks are
 * streamable without an account or API key — the artists have licensed them
 * for exactly this. We identify ourselves with `app_name` as the docs ask.
 *
 * Docs: https://docs.audius.org/api/
 */

const APP_NAME = 'Airwave';
const FALLBACK_HOST = 'https://api.audius.co';
const DISCOVERY = 'https://api.audius.co';

export interface Artwork {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  artistHandle: string;
  artistVerified: boolean;
  duration: number; // seconds
  genre: string | null;
  mood: string | null;
  artwork: Artwork | null;
  playCount: number;
  favoriteCount: number;
  repostCount: number;
  streamable: boolean;
  permalink: string | null;
  description: string | null;
  releaseDate: string | null;
}

export interface Collection {
  id: string;
  name: string;
  owner: string;
  ownerHandle: string;
  artwork: Artwork | null;
  trackCount: number;
  isAlbum: boolean;
  favoriteCount: number;
  description: string | null;
}

export interface Artist {
  id: string;
  name: string;
  handle: string;
  verified: boolean;
  followers: number;
  trackCount: number;
  avatar: Artwork | null;
  bio: string | null;
}

/* ------------------------------- host pool ------------------------------- */

let hostPromise: Promise<string[]> | null = null;
let hostIndex = 0;

async function hosts(): Promise<string[]> {
  if (!hostPromise) {
    hostPromise = (async () => {
      try {
        const res = await fetch(DISCOVERY, { signal: AbortSignal.timeout(8000) });
        const json = await res.json();
        const list: string[] = Array.isArray(json?.data) ? json.data : [];
        const clean = list.filter((h) => typeof h === 'string' && h.startsWith('http'));
        return clean.length ? clean : [FALLBACK_HOST];
      } catch {
        return [FALLBACK_HOST];
      }
    })();
  }
  return hostPromise;
}

/** GET an Audius endpoint, failing over across discovery nodes. */
async function api<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const pool = await hosts();
  const search = new URLSearchParams({ app_name: APP_NAME });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
  }

  let lastError: unknown = new Error('No Audius host reachable');
  for (let attempt = 0; attempt < Math.min(pool.length, 4); attempt++) {
    const host = pool[(hostIndex + attempt) % pool.length];
    try {
      const res = await fetch(`${host}/v1${path}?${search}`, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const json = await res.json();
      hostIndex = (hostIndex + attempt) % pool.length; // stick to what works
      return json.data as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/* ------------------------------ normalizers ------------------------------ */

/* eslint-disable @typescript-eslint/no-explicit-any */

export function normalizeTrack(raw: any): Track {
  return {
    id: raw.id,
    title: raw.title ?? 'Untitled',
    artist: raw.user?.name || raw.user?.handle || 'Unknown artist',
    artistHandle: raw.user?.handle ?? '',
    artistVerified: Boolean(raw.user?.is_verified),
    duration: Number(raw.duration) || 0,
    genre: raw.genre || null,
    mood: raw.mood || null,
    artwork: raw.artwork ?? null,
    playCount: Number(raw.play_count) || 0,
    favoriteCount: Number(raw.favorite_count) || 0,
    repostCount: Number(raw.repost_count) || 0,
    streamable: raw.is_streamable !== false && !raw.is_delete,
    permalink: raw.permalink ?? null,
    description: raw.description ?? null,
    releaseDate: raw.release_date ?? null,
  };
}

function normalizeCollection(raw: any): Collection {
  return {
    id: raw.id,
    name: raw.playlist_name ?? 'Untitled',
    owner: raw.user?.name || raw.user?.handle || 'Unknown',
    ownerHandle: raw.user?.handle ?? '',
    artwork: raw.artwork ?? null,
    trackCount: Number(raw.track_count) || 0,
    isAlbum: Boolean(raw.is_album),
    favoriteCount: Number(raw.favorite_count) || 0,
    description: raw.description ?? null,
  };
}

function normalizeArtist(raw: any): Artist {
  return {
    id: raw.id,
    name: raw.name || raw.handle,
    handle: raw.handle ?? '',
    verified: Boolean(raw.is_verified),
    followers: Number(raw.follower_count) || 0,
    trackCount: Number(raw.track_count) || 0,
    avatar: raw.profile_picture ?? null,
    bio: raw.bio ?? null,
  };
}

const playable = (t: Track) => t.streamable && t.duration > 0;

/* -------------------------------- queries -------------------------------- */

export async function trending(opts: { genre?: string; time?: 'week' | 'month' | 'year' | 'allTime'; limit?: number } = {}) {
  const data = await api<any[]>('/tracks/trending', {
    genre: opts.genre,
    time: opts.time ?? 'week',
    limit: opts.limit ?? 40,
  });
  return data.map(normalizeTrack).filter(playable);
}

export async function underground(limit = 30) {
  const data = await api<any[]>('/tracks/trending/underground', { limit });
  return data.map(normalizeTrack).filter(playable);
}

export async function searchTracks(query: string, limit = 40) {
  if (!query.trim()) return [];
  const data = await api<any[]>('/tracks/search', { query, limit });
  return data.map(normalizeTrack).filter(playable);
}

export async function searchCollections(query: string, limit = 16) {
  if (!query.trim()) return [];
  const data = await api<any[]>('/playlists/search', { query, limit });
  return data.map(normalizeCollection).filter((c) => c.trackCount > 0);
}

export async function searchArtists(query: string, limit = 12) {
  if (!query.trim()) return [];
  const data = await api<any[]>('/users/search', { query, limit });
  return data.map(normalizeArtist).filter((a) => a.trackCount > 0);
}

export async function trendingCollections(limit = 16) {
  const data = await api<any[]>('/playlists/trending', { limit, time: 'week' });
  return data.map(normalizeCollection).filter((c) => c.trackCount > 0);
}

export async function collectionTracks(id: string) {
  const data = await api<any[]>(`/playlists/${id}/tracks`);
  return data.map(normalizeTrack).filter(playable);
}

export async function collection(id: string) {
  const data = await api<any[]>(`/playlists/${id}`);
  return data[0] ? normalizeCollection(data[0]) : null;
}

export async function artist(handle: string) {
  const data = await api<any>(`/users/handle/${encodeURIComponent(handle)}`);
  return data ? normalizeArtist(data) : null;
}

export async function artistTracks(handle: string, limit = 50) {
  const data = await api<any[]>(`/users/handle/${encodeURIComponent(handle)}/tracks`, {
    limit,
    sort: 'plays',
  });
  return data.map(normalizeTrack).filter(playable);
}

/**
 * Tracks to continue with after the queue runs dry.
 * `/related` is sparse on many discovery nodes, so fall back to the artist's
 * other work, then to this week's chart for the track's genre.
 */
export async function relatedTracks(seed: Track, limit = 20): Promise<Track[]> {
  const out: Track[] = [];
  const seen = new Set<string>([seed.id]);
  const take = (list: Track[]) => {
    for (const t of list) {
      if (out.length >= limit) return;
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      out.push(t);
    }
  };

  try {
    const data = await api<any[]>(`/tracks/${seed.id}/related`, { limit });
    take(data.map(normalizeTrack).filter(playable));
  } catch {
    /* node doesn't support it — keep going */
  }

  if (out.length < limit && seed.artistHandle) {
    try {
      take(await artistTracks(seed.artistHandle, 20));
    } catch {
      /* ignore */
    }
  }

  if (out.length < limit) {
    try {
      take(await trending({ genre: seed.genre ?? undefined, limit: 40 }));
    } catch {
      /* ignore */
    }
  }

  return out.slice(0, limit);
}

/* -------------------------------- streaming ------------------------------- */

/**
 * Direct stream URL. Audius 302s this to a signed CDN object that serves
 * `audio/mpeg` with `Accept-Ranges: bytes` and `Access-Control-Allow-Origin: *`,
 * so an <audio> element can seek it and Web Audio can analyse it.
 */
export function streamUrl(trackId: string, host = FALLBACK_HOST) {
  return `${host}/v1/tracks/${trackId}/stream?app_name=${APP_NAME}`;
}

export const GENRES = [
  'Electronic',
  'Hip-Hop/Rap',
  'House',
  'Lo-Fi',
  'Techno',
  'Drum & Bass',
  'Ambient',
  'R&B/Soul',
  'Rock',
  'Jazz',
  'Pop',
  'Alternative',
  'Experimental',
  'Dancehall',
  'Trap',
  'Hyperpop',
  'Funk',
  'Classical',
] as const;

export function art(a: Artwork | null, size: '150x150' | '480x480' | '1000x1000' = '480x480') {
  if (!a) return null;
  return a[size] ?? a['480x480'] ?? a['150x150'] ?? a['1000x1000'] ?? null;
}
