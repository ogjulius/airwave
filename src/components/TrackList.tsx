import { memo } from 'react';
import { art, type Track } from '../lib/audius';
import { formatCount, formatTime } from '../lib/format';
import { useLibrary } from '../state/LibraryContext';
import { usePlayer } from '../state/PlayerContext';
import { useUi } from '../state/UiContext';
import { Heart, Pause, Play, Plus, Trash, Verified } from './Icons';

interface RowProps {
  track: Track;
  index: number;
  active: boolean;
  onPlay: () => void;
  onRemove?: () => void;
  showGenre?: boolean;
}

const TrackRow = memo(function TrackRow({ track, index, active, onPlay, onRemove, showGenre = true }: RowProps) {
  const { playing, toggle } = usePlayer();
  const { isLiked, toggleLike } = useLibrary();
  const { go, openAddTo, notify } = useUi();

  const liked = isLiked(track.id);
  const cover = art(track.artwork, '150x150');
  const isPlayingThis = active && playing;

  return (
    <li>
      <div
        className={`track-row${active ? ' active' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={`Play ${track.title} by ${track.artist}`}
        onClick={() => (active ? toggle() : onPlay())}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            active ? toggle() : onPlay();
          }
        }}
      >
        <span className="t-idx">
          {active ? (
            <span className={`eq${playing ? '' : ' paused'}`} aria-hidden>
              <i />
              <i />
              <i />
            </span>
          ) : (
            <>
              <span className="t-idx-n num">{index + 1}</span>
              <span className="t-idx-play">
                {isPlayingThis ? <Pause size={13} /> : <Play size={12} />}
              </span>
            </>
          )}
        </span>

        <span className="t-main">
          {cover ? (
            <img className="t-art" src={cover} alt="" loading="lazy" decoding="async" />
          ) : (
            <span className="t-art" />
          )}
          <span className="t-text">
            <span className="t-title">{track.title}</span>
            <span className="t-artist">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (track.artistHandle) go({ kind: 'artist', handle: track.artistHandle });
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                {track.artist}
                {track.artistVerified && <Verified size={11} style={{ color: 'var(--accent)' }} />}
              </button>
            </span>
          </span>
        </span>

        {showGenre && (
          <span className="t-cell hide-md hide-sm">{track.genre ?? '—'}</span>
        )}

        <span className="t-cell r num hide-md hide-sm">{formatCount(track.playCount)}</span>
        <span className="t-cell r num hide-sm">{formatTime(track.duration)}</span>

        <span className="t-actions">
          <button
            type="button"
            className={`icon-btn heart${liked ? ' on' : ''}`}
            aria-label={liked ? 'Remove from Liked' : 'Add to Liked'}
            aria-pressed={liked}
            onClick={(e) => {
              e.stopPropagation();
              const nowLiked = toggleLike(track);
              notify(nowLiked ? 'Added to Liked' : 'Removed from Liked');
            }}
          >
            <Heart size={15} filled={liked} />
          </button>
          {onRemove ? (
            <button
              type="button"
              className="icon-btn"
              aria-label="Remove from this playlist"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
            >
              <Trash size={15} />
            </button>
          ) : (
            <button
              type="button"
              className="icon-btn"
              aria-label="Add to playlist"
              onClick={(e) => {
                e.stopPropagation();
                openAddTo([track]);
              }}
            >
              <Plus size={16} />
            </button>
          )}
        </span>
      </div>
    </li>
  );
});

interface ListProps {
  tracks: Track[];
  /** Label shown in the player as the playback source. */
  source: string;
  onRemove?: (track: Track) => void;
  showHeader?: boolean;
  showGenre?: boolean;
}

export function TrackList({ tracks, source, onRemove, showHeader = true, showGenre = true }: ListProps) {
  const { play, current } = usePlayer();

  if (!tracks.length) return null;

  return (
    <div className="tracklist">
      {showHeader && (
        <div className="track-head">
          <span className="r">#</span>
          <span>Track</span>
          {showGenre && <span className="hide-md hide-sm">Genre</span>}
          <span className="r hide-md hide-sm">Plays</span>
          <span className="r hide-sm">Time</span>
          <span />
        </div>
      )}
      <ul>
        {tracks.map((t, i) => (
          <TrackRow
            key={`${t.id}-${i}`}
            track={t}
            index={i}
            active={current?.id === t.id}
            showGenre={showGenre}
            onPlay={() => play(tracks, i, source)}
            onRemove={onRemove ? () => onRemove(t) : undefined}
          />
        ))}
      </ul>
    </div>
  );
}

export function TrackListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading tracks">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton sk-row" />
      ))}
    </div>
  );
}
