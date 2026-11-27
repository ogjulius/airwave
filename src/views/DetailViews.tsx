import { useState } from 'react';
import * as A from '../lib/audius';
import { useAsync } from '../lib/useAsync';
import { formatCount, totalDuration } from '../lib/format';
import { backupFilename, buildPlaylistBackup, downloadJson } from '../lib/backup';
import { useLibrary } from '../state/LibraryContext';
import { usePlayer } from '../state/PlayerContext';
import { useUi } from '../state/UiContext';
import { TrackList, TrackListSkeleton } from '../components/TrackList';
import { Download, Heart, Note, Play, Plus, Shuffle, Trash, Verified } from '../components/Icons';
import { Empty, ErrorNote } from './shared';

/* --------------------------- generic detail header -------------------------- */

function DetailHeader({
  kind,
  title,
  image,
  round,
  facts,
  description,
}: {
  kind: string;
  title: string;
  image: string | null;
  round?: boolean;
  facts: (string | null)[];
  description?: string | null;
}) {
  return (
    <div className="detail">
      {image ? (
        <img className={`detail-art${round ? ' round' : ''}`} src={image} alt="" />
      ) : (
        <div className={`detail-art${round ? ' round' : ''}`} style={{ display: 'grid', placeItems: 'center' }}>
          <Note size={40} style={{ color: 'var(--text-faint)' }} />
        </div>
      )}
      <div className="detail-meta">
        <div className="kind">{kind}</div>
        <h1>{title}</h1>
        <div className="detail-facts">
          {facts
            .filter(Boolean)
            .map((f, i) => (
              <span key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {i > 0 && <span className="dot">·</span>}
                <span className="num">{f}</span>
              </span>
            ))}
        </div>
        {description && <p className="detail-desc">{description}</p>}
      </div>
    </div>
  );
}

function PlayActions({
  tracks,
  source,
  extra,
}: {
  tracks: A.Track[];
  source: string;
  extra?: React.ReactNode;
}) {
  const { play, enqueue, toggleShuffle, shuffle } = usePlayer();
  const { openAddTo, notify } = useUi();
  if (!tracks.length) return extra ? <div className="actions-row">{extra}</div> : null;

  return (
    <div className="actions-row">
      <button type="button" className="btn btn-primary" onClick={() => play(tracks, 0, source)}>
        <Play size={13} /> Play
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          if (!shuffle) toggleShuffle();
          play(tracks, Math.floor(Math.random() * tracks.length), source);
        }}
      >
        <Shuffle size={14} /> Shuffle
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          enqueue(tracks, 'end');
          notify(`Queued ${tracks.length} track${tracks.length === 1 ? '' : 's'}`);
        }}
      >
        <Plus size={14} /> Queue
      </button>
      <button type="button" className="btn btn-ghost" onClick={() => openAddTo(tracks)}>
        <Note size={14} /> Save to playlist
      </button>
      {extra}
    </div>
  );
}

/* --------------------------------- liked ---------------------------------- */

export function LikedView() {
  const { liked } = useLibrary();
  const { focusSearch } = useUi();

  return (
    <div className="page">
      <DetailHeader
        kind="Your collection"
        title="Liked"
        image={liked[0] ? A.art(liked[0].artwork, '480x480') : null}
        facts={[
          `${liked.length} track${liked.length === 1 ? '' : 's'}`,
          liked.length ? totalDuration(liked) : null,
        ]}
      />
      <PlayActions tracks={liked} source="Liked" />
      {liked.length ? (
        <TrackList tracks={liked} source="Liked" />
      ) : (
        <Empty title="Nothing liked yet">
          Hit the heart on any track and it lands here. Liked tracks are stored in this browser only — no account,
          nothing uploaded.{' '}
          <button type="button" onClick={focusSearch} style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
            Find something to like
          </button>
          .
        </Empty>
      )}
    </div>
  );
}

/* -------------------------------- recent ---------------------------------- */

export function RecentView() {
  const { recent, clearRecent } = useLibrary();

  return (
    <div className="page">
      <DetailHeader
        kind="History"
        title="Recently played"
        image={recent[0] ? A.art(recent[0].artwork, '480x480') : null}
        facts={[`${recent.length} track${recent.length === 1 ? '' : 's'}`, 'Newest first']}
      />
      <PlayActions
        tracks={recent}
        source="Recently played"
        extra={
          recent.length ? (
            <button type="button" className="btn btn-ghost danger" onClick={clearRecent}>
              <Trash size={14} /> Clear
            </button>
          ) : undefined
        }
      />
      {recent.length ? (
        <TrackList tracks={recent} source="Recently played" />
      ) : (
        <Empty title="No history yet">Tracks show up here as you play them.</Empty>
      )}
    </div>
  );
}

/* ---------------------------- local playlist ------------------------------ */

export function PlaylistView({ id }: { id: string }) {
  const { playlists, renamePlaylist, deletePlaylist, removeFromPlaylist } = useLibrary();
  const { go, notify, focusSearch } = useUi();
  const [editing, setEditing] = useState(false);
  const playlist = playlists.find((p) => p.id === id);

  if (!playlist) {
    return (
      <div className="page">
        <Empty title="Playlist not found">It may have been deleted. Pick another from the sidebar.</Empty>
      </div>
    );
  }

  const { tracks } = playlist;

  return (
    <div className="page">
      <div className="detail">
        {tracks[0] && A.art(tracks[0].artwork) ? (
          <img className="detail-art" src={A.art(tracks[0].artwork)!} alt="" />
        ) : (
          <div className="detail-art" style={{ display: 'grid', placeItems: 'center' }}>
            <Note size={40} style={{ color: 'var(--text-faint)' }} />
          </div>
        )}
        <div className="detail-meta">
          <div className="kind">Playlist · in this browser</div>
          {editing ? (
            <input
              type="text"
              autoFocus
              defaultValue={playlist.name}
              onBlur={(e) => {
                renamePlaylist(id, e.target.value);
                setEditing(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              style={{
                marginTop: 6,
                width: '100%',
                maxWidth: 520,
                background: 'var(--bg-raise)',
                border: '1px solid var(--accent-line)',
                borderRadius: 'var(--r-md)',
                padding: '6px 12px',
                fontFamily: 'var(--font-display)',
                fontSize: 36,
                outline: 'none',
              }}
            />
          ) : (
            <h1>
              <button type="button" onClick={() => setEditing(true)} title="Rename">
                {playlist.name}
              </button>
            </h1>
          )}
          <div className="detail-facts">
            <span className="num">
              {tracks.length} track{tracks.length === 1 ? '' : 's'}
            </span>
            {tracks.length > 0 && (
              <>
                <span className="dot">·</span>
                <span className="num">{totalDuration(tracks)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <PlayActions
        tracks={tracks}
        source={playlist.name}
        extra={
          <>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!tracks.length}
            onClick={() => {
              downloadJson(backupFilename(playlist.name), buildPlaylistBackup(playlist));
              notify(`Exported ${playlist.name}`);
            }}
          >
            <Download size={14} /> Export
          </button>
          <button
            type="button"
            className="btn btn-ghost danger"
            onClick={() => {
              deletePlaylist(id);
              notify(`Deleted ${playlist.name}`);
              go({ kind: 'home' });
            }}
          >
            <Trash size={14} /> Delete
          </button>
          </>
        }
      />

      {tracks.length ? (
        <TrackList
          tracks={tracks}
          source={playlist.name}
          onRemove={(t) => {
            removeFromPlaylist(id, t.id);
            notify('Removed from playlist');
          }}
        />
      ) : (
        <Empty title="Empty playlist">
          Use the <Plus size={13} /> button on any track, or "Save to playlist" on an album.{' '}
          <button type="button" onClick={focusSearch} style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
            Go find some music
          </button>
          .
        </Empty>
      )}
    </div>
  );
}

/* ------------------------- remote Audius collection ----------------------- */

export function CollectionView({ id }: { id: string }) {
  const meta = useAsync(() => A.collection(id), [id]);
  const tracks = useAsync(() => A.collectionTracks(id), [id]);
  const c = meta.data;

  if (meta.error) return <div className="page"><ErrorNote message={meta.error} /></div>;

  return (
    <div className="page">
      <DetailHeader
        kind={c?.isAlbum ? 'Album' : 'Playlist'}
        title={c?.name ?? 'Loading…'}
        image={A.art(c?.artwork ?? null, '1000x1000')}
        description={c?.description ?? null}
        facts={[
          c ? `by ${c.owner}` : null,
          tracks.data ? `${tracks.data.length} tracks` : null,
          tracks.data?.length ? totalDuration(tracks.data) : null,
          c?.favoriteCount ? `${formatCount(c.favoriteCount)} favorites` : null,
        ]}
      />
      <PlayActions tracks={tracks.data ?? []} source={c?.name ?? 'Playlist'} />
      {tracks.loading && !tracks.data ? (
        <TrackListSkeleton rows={8} />
      ) : tracks.error ? (
        <ErrorNote message={tracks.error} />
      ) : tracks.data?.length ? (
        <TrackList tracks={tracks.data} source={c?.name ?? 'Playlist'} />
      ) : (
        <Empty title="Nothing streamable here">
          Every track in this collection is unavailable or gated by its artist.
        </Empty>
      )}
    </div>
  );
}

/* --------------------------------- artist --------------------------------- */

export function ArtistView({ handle }: { handle: string }) {
  const meta = useAsync(() => A.artist(handle), [handle]);
  const tracks = useAsync(() => A.artistTracks(handle, 50), [handle]);
  const a = meta.data;

  if (meta.error) return <div className="page"><ErrorNote message={meta.error} /></div>;

  return (
    <div className="page">
      <div className="detail">
        {A.art(a?.avatar ?? null) ? (
          <img className="detail-art round" src={A.art(a!.avatar, '1000x1000')!} alt="" />
        ) : (
          <div className="detail-art round" style={{ display: 'grid', placeItems: 'center' }}>
            <Note size={40} style={{ color: 'var(--text-faint)' }} />
          </div>
        )}
        <div className="detail-meta">
          <div className="kind">Artist</div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {a?.name ?? `@${handle}`}
            {a?.verified && <Verified size={20} style={{ color: 'var(--accent)' }} />}
          </h1>
          <div className="detail-facts">
            <span>@{handle}</span>
            {a && (
              <>
                <span className="dot">·</span>
                <span className="num">{formatCount(a.followers)} followers</span>
                <span className="dot">·</span>
                <span className="num">{a.trackCount} tracks</span>
              </>
            )}
          </div>
          {a?.bio && <p className="detail-desc">{a.bio}</p>}
        </div>
      </div>

      <PlayActions tracks={tracks.data ?? []} source={a?.name ?? handle} />

      {tracks.loading && !tracks.data ? (
        <TrackListSkeleton rows={8} />
      ) : tracks.error ? (
        <ErrorNote message={tracks.error} />
      ) : tracks.data?.length ? (
        <TrackList tracks={tracks.data} source={a?.name ?? handle} showGenre />
      ) : (
        <Empty title="No streamable tracks">This artist hasn't published anything playable here.</Empty>
      )}
    </div>
  );
}

/* --------------------------------- about ---------------------------------- */

export function AboutView() {
  const { go } = useUi();
  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <div className="page-head">
        <div className="eyebrow">How this works</div>
        <h1 className="display">Free because the music is actually free.</h1>
      </div>

      <div style={{ display: 'grid', gap: 26, marginTop: 10, color: 'var(--text-dim)', fontSize: 14.5 }}>
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 22, margin: '0 0 6px', color: 'var(--text)' }}>
            Where the catalog comes from
          </h2>
          <p style={{ margin: 0, textWrap: 'pretty' }}>
            Airwave streams from <strong>Audius</strong>, an open music network where artists upload their own
            recordings and publish them for open playback. Its API needs no key and no account, which is why this
            app costs nothing to run and nothing to use. You get full tracks, not 30-second previews.
          </p>
        </section>

        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 22, margin: '0 0 6px', color: 'var(--text)' }}>
            What it is not
          </h2>
          <p style={{ margin: 0, textWrap: 'pretty' }}>
            It is not a way to get a paid service's catalog for free. Major-label music is licensed per-stream, and
            the paywalls around it exist for that reason — so a search for a chart hit will usually come up empty
            here, or return a remix an artist uploaded themselves. That is the honest tradeoff: a real, legal, free
            catalog of mostly independent music instead of a broken workaround.
          </p>
        </section>

        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 22, margin: '0 0 6px', color: 'var(--text)' }}>
            Where your library lives
          </h2>
          <p style={{ margin: 0, textWrap: 'pretty' }}>
            Likes, playlists, queue and history are kept in this browser's <code>localStorage</code>. No server, no
            sign-up, nothing leaves your machine. Clearing site data clears your library — so there's an
            <b> Export</b> button at the bottom of the sidebar that writes the whole thing to a JSON file, and an
            <b> Import</b> that merges one back in. Import never replaces what's already here.
          </p>
        </section>

        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 22, margin: '0 0 6px', color: 'var(--text)' }}>
            Keyboard
          </h2>
          <ul style={{ display: 'grid', gap: 7, margin: 0 }}>
            {[
              ['Space', 'Play / pause'],
              ['← / →', 'Seek 5 seconds'],
              ['Shift + ← / →', 'Previous / next track'],
              ['↑ / ↓', 'Volume'],
              ['S', 'Shuffle'],
              ['R', 'Repeat'],
              ['Q', 'Toggle queue'],
              ['T', 'Theme: system / dark / light'],
              ['Alt + ↑ / ↓', 'Reorder the focused queue row'],
              ['/', 'Focus search'],
            ].map(([k, v]) => (
              <li key={k} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="kbd" style={{ minWidth: 92, padding: '0 8px' }}>{k}</span>
                {v}
              </li>
            ))}
          </ul>
        </section>

        <button type="button" className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={() => go({ kind: 'home' })}>
          <Heart size={14} /> Start listening
        </button>
      </div>
    </div>
  );
}
