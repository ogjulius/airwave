import { useRef } from 'react';
import { backupFilename, downloadJson } from '../lib/backup';
import { useLibrary } from '../state/LibraryContext';
import { useUi } from '../state/UiContext';
import { Compass, Download, Heart, Home, Info, Logo, Note, Plus, Radio, Upload } from './Icons';

export function Sidebar() {
  const { route, go, railOpen, notify } = useUi();
  const { playlists, liked, recent, createPlaylist, exportLibrary, importLibrary } = useLibrary();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const onExport = () => {
    if (!playlists.length && !liked.length) {
      notify('Nothing to export yet');
      return;
    }
    downloadJson(backupFilename('library'), exportLibrary());
    notify('Library exported');
  };

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const s = importLibrary(await file.text());
      const bits = [
        s.playlistsAdded ? `${s.playlistsAdded} playlist${s.playlistsAdded === 1 ? '' : 's'}` : '',
        s.playlistsMerged ? `${s.playlistsMerged} merged` : '',
        s.tracksAdded ? `${s.tracksAdded} track${s.tracksAdded === 1 ? '' : 's'}` : '',
        s.likesAdded ? `${s.likesAdded} like${s.likesAdded === 1 ? '' : 's'}` : '',
      ].filter(Boolean);
      notify(bits.length ? `Imported ${bits.join(', ')}` : 'Already up to date');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'That import failed');
    }
  };

  const is = (kind: string, id?: string) =>
    route.kind === kind && (id === undefined || (route as { id?: string }).id === id);

  return (
    <nav className={`rail${railOpen ? ' open' : ''}`} aria-label="Main">
      <div className="brand">
        <Logo size={21} />
        Airwave
      </div>

      <div className="rail-group">
        <button type="button" className="rail-item" aria-current={is('home')} onClick={() => go({ kind: 'home' })}>
          <Home size={17} /> Home
        </button>
        <button
          type="button"
          className="rail-item"
          aria-current={is('search')}
          onClick={() => go({ kind: 'search', q: '' })}
        >
          <Compass size={17} /> Explore
        </button>
        <button type="button" className="rail-item" aria-current={is('about')} onClick={() => go({ kind: 'about' })}>
          <Info size={17} /> How this works
        </button>
      </div>

      <div className="rail-label">Your library</div>
      <div className="rail-group">
        <button type="button" className="rail-item" aria-current={is('liked')} onClick={() => go({ kind: 'liked' })}>
          <Heart size={17} /> Liked
          <span className="count num">{liked.length || ''}</span>
        </button>
        <button type="button" className="rail-item" aria-current={is('recent')} onClick={() => go({ kind: 'recent' })}>
          <Radio size={17} /> Recently played
          <span className="count num">{recent.length || ''}</span>
        </button>
      </div>

      <div className="rail-label">Playlists</div>
      <button
        type="button"
        className="rail-new"
        onClick={() => {
          const pl = createPlaylist(`Playlist ${playlists.length + 1}`);
          notify(`Created ${pl.name}`);
          go({ kind: 'playlist', id: pl.id });
        }}
      >
        <Plus size={16} /> New playlist
      </button>

      <div className="rail-scroll">
        <div className="rail-group">
          {playlists.map((p) => (
            <button
              key={p.id}
              type="button"
              className="rail-item"
              aria-current={is('playlist', p.id)}
              onClick={() => go({ kind: 'playlist', id: p.id })}
            >
              <Note size={16} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
              <span className="count num">{p.tracks.length || ''}</span>
            </button>
          ))}
          {playlists.length === 0 && (
            <p style={{ padding: '4px 10px', margin: 0, fontSize: 12, color: 'var(--text-faint)' }}>
              Nothing yet. Playlists live in this browser.
            </p>
          )}
        </div>
      </div>

      <div className="rail-backup">
        <button type="button" onClick={onExport} title="Download likes and playlists as a JSON file">
          <Download size={14} /> Export
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} title="Merge a backup file into this library">
          <Upload size={14} /> Import
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            void onPickFile(e.target.files?.[0]);
            e.target.value = ''; // let the same file be picked again
          }}
        />
      </div>

      <div className="rail-foot">
        <b>Free, no account.</b> Catalog streamed from Audius — music its artists published openly.
      </div>
    </nav>
  );
}
