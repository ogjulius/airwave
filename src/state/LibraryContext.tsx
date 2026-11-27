import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Track } from '../lib/audius';
import { buildBackup, parseBackup, type Backup, type ImportSummary } from '../lib/backup';
import { load, save, uid } from '../lib/storage';

export interface Playlist {
  id: string;
  name: string;
  created: number;
  updated: number;
  tracks: Track[];
}

interface LibraryValue {
  liked: Track[];
  playlists: Playlist[];
  recent: Track[];
  isLiked: (id: string) => boolean;
  toggleLike: (track: Track) => boolean;
  createPlaylist: (name: string, tracks?: Track[]) => Playlist;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (id: string, tracks: Track[]) => number;
  removeFromPlaylist: (id: string, trackId: string) => void;
  pushRecent: (track: Track) => void;
  clearRecent: () => void;

  /** Snapshot of likes + playlists, ready to write to a file. */
  exportLibrary: () => Backup;
  /** Merge a backup file's text in. Throws a user-readable Error on bad input. */
  importLibrary: (text: string) => ImportSummary;
}

const Ctx = createContext<LibraryValue | null>(null);

export function useLibrary() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLibrary must be used inside <LibraryProvider>');
  return v;
}

const RECENT_CAP = 60;

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [liked, setLiked] = useState<Track[]>(() => load<Track[]>('liked', []));
  const [playlists, setPlaylists] = useState<Playlist[]>(() => load<Playlist[]>('playlists', []));
  const [recent, setRecent] = useState<Track[]>(() => load<Track[]>('recent', []));

  useEffect(() => save('liked', liked), [liked]);
  useEffect(() => save('playlists', playlists), [playlists]);
  useEffect(() => save('recent', recent), [recent]);

  const likedIds = useMemo(() => new Set(liked.map((t) => t.id)), [liked]);

  const isLiked = useCallback((id: string) => likedIds.has(id), [likedIds]);

  const toggleLike = useCallback(
    (track: Track) => {
      let nowLiked = false;
      setLiked((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        nowLiked = !exists;
        return exists ? prev.filter((t) => t.id !== track.id) : [track, ...prev];
      });
      return nowLiked;
    },
    [],
  );

  const createPlaylist = useCallback((name: string, tracks: Track[] = []) => {
    const pl: Playlist = {
      id: uid(),
      name: name.trim() || 'Untitled playlist',
      created: Date.now(),
      updated: Date.now(),
      tracks,
    };
    setPlaylists((prev) => [pl, ...prev]);
    return pl;
  }, []);

  const renamePlaylist = useCallback((id: string, name: string) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name, updated: Date.now() } : p)),
    );
  }, []);

  const deletePlaylist = useCallback((id: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  }, []);

  /** Returns how many tracks were actually added (duplicates are skipped). */
  const addToPlaylist = useCallback((id: string, tracks: Track[]) => {
    let added = 0;
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const have = new Set(p.tracks.map((t) => t.id));
        const fresh = tracks.filter((t) => !have.has(t.id));
        added = fresh.length;
        if (!fresh.length) return p;
        return { ...p, tracks: [...p.tracks, ...fresh], updated: Date.now() };
      }),
    );
    return added;
  }, []);

  const removeFromPlaylist = useCallback((id: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId), updated: Date.now() } : p,
      ),
    );
  }, []);

  const pushRecent = useCallback((track: Track) => {
    setRecent((prev) => {
      if (prev[0]?.id === track.id) return prev;
      return [track, ...prev.filter((t) => t.id !== track.id)].slice(0, RECENT_CAP);
    });
  }, []);

  const clearRecent = useCallback(() => setRecent([]), []);

  /* --------------------------- backup / restore --------------------------- */

  const exportLibrary = useCallback(() => buildBackup(liked, playlists), [liked, playlists]);

  /**
   * Import is a merge, never a replace — restoring a backup shouldn't throw
   * away what's already here. Playlists match on name (case-insensitive), so
   * re-importing the same file twice is a no-op instead of making duplicates.
   */
  const importLibrary = useCallback(
    (text: string): ImportSummary => {
      const data = parseBackup(text);
      const summary: ImportSummary = { playlistsAdded: 0, playlistsMerged: 0, tracksAdded: 0, likesAdded: 0 };

      // The merge is computed against the current snapshot and only then
      // handed to setState. Counting inside an updater would both report the
      // wrong numbers (updaters run after this function returns) and double
      // them under StrictMode's deliberate double-invoke.
      const likeHave = new Set(liked.map((t) => t.id));
      const freshLikes = data.liked.filter((t) => !likeHave.has(t.id));
      summary.likesAdded = freshLikes.length;

      const byName = new Map(playlists.map((p) => [p.name.trim().toLowerCase(), p.id]));
      const merged = playlists.map((p) => ({ ...p, tracks: p.tracks.slice() }));
      const added: Playlist[] = [];

      for (const incoming of data.playlists) {
        const key = incoming.name.trim().toLowerCase();
        const existingId = byName.get(key);
        const target = existingId ? merged.find((p) => p.id === existingId) : undefined;
        if (target) {
          const have = new Set(target.tracks.map((t) => t.id));
          const fresh = incoming.tracks.filter((t) => !have.has(t.id));
          if (fresh.length) {
            target.tracks.push(...fresh);
            target.updated = Date.now();
            summary.tracksAdded += fresh.length;
            summary.playlistsMerged += 1;
          }
        } else {
          const pl: Playlist = { ...incoming, id: uid() };
          added.push(pl);
          byName.set(key, pl.id);
          summary.playlistsAdded += 1;
          summary.tracksAdded += pl.tracks.length;
        }
      }

      if (freshLikes.length) setLiked([...freshLikes, ...liked]);
      if (added.length || summary.playlistsMerged) setPlaylists([...added, ...merged]);

      return summary;
    },
    [liked, playlists],
  );

  const value = useMemo<LibraryValue>(
    () => ({
      liked,
      playlists,
      recent,
      isLiked,
      toggleLike,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addToPlaylist,
      removeFromPlaylist,
      pushRecent,
      clearRecent,
      exportLibrary,
      importLibrary,
    }),
    [
      liked, playlists, recent, isLiked, toggleLike, createPlaylist, renamePlaylist,
      deletePlaylist, addToPlaylist, removeFromPlaylist, pushRecent, clearRecent,
      exportLibrary, importLibrary,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
