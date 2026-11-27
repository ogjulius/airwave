/**
 * Library backup: export/import likes and playlists as a plain JSON file.
 *
 * Everything Airwave stores lives in this browser's localStorage, so a file is
 * the only way to move a library to another browser or keep it after a cache
 * wipe. Tracks are stored by their full metadata, not just an id, so an export
 * still renders (artwork, titles, durations) even if a track later disappears
 * from Audius — only playback would fail at that point.
 */

import type { Track } from './audius';
import type { Playlist } from '../state/LibraryContext';

export const BACKUP_VERSION = 1;

export interface Backup {
  app: 'airwave';
  version: number;
  exported: string;
  liked: Track[];
  playlists: Playlist[];
}

export interface ImportSummary {
  playlistsAdded: number;
  playlistsMerged: number;
  tracksAdded: number;
  likesAdded: number;
}

/* --------------------------------- shape --------------------------------- */

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** Coerce an untrusted object into a Track, or null if it can't be one. */
export function reviveTrack(raw: unknown): Track | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = str(r.id);
  if (!id) return null;

  let artwork: Track['artwork'] = null;
  if (r.artwork && typeof r.artwork === 'object') {
    const a = r.artwork as Record<string, unknown>;
    const pick = (k: string) => (typeof a[k] === 'string' ? (a[k] as string) : undefined);
    artwork = {
      '150x150': pick('150x150'),
      '480x480': pick('480x480'),
      '1000x1000': pick('1000x1000'),
    };
  }

  return {
    id,
    title: str(r.title, 'Untitled'),
    artist: str(r.artist, 'Unknown artist'),
    artistHandle: str(r.artistHandle),
    artistVerified: r.artistVerified === true,
    duration: num(r.duration),
    genre: typeof r.genre === 'string' ? r.genre : null,
    mood: typeof r.mood === 'string' ? r.mood : null,
    artwork,
    playCount: num(r.playCount),
    favoriteCount: num(r.favoriteCount),
    repostCount: num(r.repostCount),
    // Anything in a backup was streamable when it was saved; a dead track
    // surfaces as a skip at playback time, not as an unselectable row.
    streamable: r.streamable !== false,
    permalink: typeof r.permalink === 'string' ? r.permalink : null,
    description: typeof r.description === 'string' ? r.description : null,
    releaseDate: typeof r.releaseDate === 'string' ? r.releaseDate : null,
  };
}

function revivePlaylist(raw: unknown): Playlist | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = str(r.name).trim();
  const tracks = Array.isArray(r.tracks)
    ? (r.tracks.map(reviveTrack).filter(Boolean) as Track[])
    : [];
  if (!name && !tracks.length) return null;
  return {
    id: str(r.id) || `imp-${Math.random().toString(36).slice(2, 10)}`,
    name: name || 'Imported playlist',
    created: num(r.created, Date.now()),
    updated: num(r.updated, Date.now()),
    tracks,
  };
}

/* -------------------------------- building -------------------------------- */

export function buildBackup(liked: Track[], playlists: Playlist[]): Backup {
  return {
    app: 'airwave',
    version: BACKUP_VERSION,
    exported: new Date().toISOString(),
    liked,
    playlists,
  };
}

/** A single playlist exported on its own — same envelope, no likes. */
export function buildPlaylistBackup(playlist: Playlist): Backup {
  return { ...buildBackup([], [playlist]) };
}

/**
 * Parse an untrusted backup file. Throws an Error whose message is safe to show
 * to the user. A file that parses but contains nothing usable is an error too —
 * silently importing zero tracks reads as a bug.
 */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error("That file doesn't look like an Airwave backup.");
  }
  const d = data as Record<string, unknown>;
  if (d.app !== undefined && d.app !== 'airwave') {
    throw new Error(`That backup is from "${String(d.app)}", not Airwave.`);
  }
  if (num(d.version, 1) > BACKUP_VERSION) {
    throw new Error('That backup was made by a newer version of Airwave.');
  }

  const liked = Array.isArray(d.liked) ? (d.liked.map(reviveTrack).filter(Boolean) as Track[]) : [];
  const playlists = Array.isArray(d.playlists)
    ? (d.playlists.map(revivePlaylist).filter(Boolean) as Playlist[])
    : [];

  if (!liked.length && !playlists.length) {
    throw new Error('No playlists or liked tracks in that file.');
  }

  return { app: 'airwave', version: num(d.version, 1), exported: str(d.exported), liked, playlists };
}

/* --------------------------------- files ---------------------------------- */

export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'airwave'
  );
}

/** Save `data` as a download. Revoking on the next frame keeps Safari happy. */
export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function backupFilename(label = 'library'): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `airwave-${slugify(label)}-${stamp}.json`;
}
