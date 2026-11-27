import { useState } from 'react';
import { useLibrary } from '../state/LibraryContext';
import { useUi } from '../state/UiContext';
import { Note, Plus } from './Icons';

/** Modal: drop the pending track(s) into a new or existing playlist. */
export function AddToPlaylist() {
  const { pendingAdd, closeAddTo, notify } = useUi();
  const { playlists, addToPlaylist, createPlaylist } = useLibrary();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  if (!pendingAdd) return null;

  const count = pendingAdd.length;
  const label = count === 1 ? `"${pendingAdd[0].title}"` : `${count} tracks`;

  const finish = (playlistName: string, added: number) => {
    notify(added ? `Added ${added === 1 ? '1 track' : `${added} tracks`} to ${playlistName}` : 'Already in that playlist');
    closeAddTo();
  };

  return (
    <div
      className="scrim"
      role="dialog"
      aria-modal="true"
      aria-label="Add to playlist"
      onClick={(e) => e.target === e.currentTarget && closeAddTo()}
      onKeyDown={(e) => e.key === 'Escape' && closeAddTo()}
    >
      <div className="modal">
        {creating || playlists.length === 0 ? (
          <>
            <h2>New playlist</h2>
            <p>{label} will be added once it exists.</p>
            <input
              type="text"
              autoFocus
              placeholder="Playlist name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const pl = createPlaylist(name || 'New playlist', pendingAdd);
                  finish(pl.name, pendingAdd.length);
                }
              }}
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={closeAddTo}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const pl = createPlaylist(name || 'New playlist', pendingAdd);
                  finish(pl.name, pendingAdd.length);
                }}
              >
                Create &amp; add
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>Add to playlist</h2>
            <p>Adding {label}.</p>
            <div className="modal-list">
              <button type="button" onClick={() => setCreating(true)}>
                <span style={{ color: 'var(--accent)', display: 'grid', placeItems: 'center' }}>
                  <Plus size={16} />
                </span>
                New playlist
              </button>
              {playlists.map((p) => (
                <button key={p.id} type="button" onClick={() => finish(p.name, addToPlaylist(p.id, pendingAdd))}>
                  <span style={{ color: 'var(--text-faint)', display: 'grid', placeItems: 'center' }}>
                    <Note size={15} />
                  </span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                  <span className="sub num">{p.tracks.length}</span>
                </button>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={closeAddTo}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
