import { art } from '../lib/audius';
import { formatTime } from '../lib/format';
import { useLibrary } from '../state/LibraryContext';
import { usePlayer } from '../state/PlayerContext';
import { useUi } from '../state/UiContext';
import {
  Heart,
  Note,
  Pause,
  Play,
  Queue,
  Radio,
  Repeat,
  RepeatOne,
  Shuffle,
  SkipBack,
  SkipFwd,
  Volume,
} from './Icons';
import { Visualizer } from './Visualizer';

export function PlayerBar() {
  const {
    current,
    playing,
    buffering,
    position,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    autoplay,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    setAutoplay,
  } = usePlayer();
  const { isLiked, toggleLike } = useLibrary();
  const { go, queueOpen, setQueueOpen, notify } = useUi();

  const cover = art(current?.artwork ?? null, '150x150');
  const liked = current ? isLiked(current.id) : false;
  const pct = duration > 0 ? (position / duration) * 100 : 0;
  const volPct = (muted ? 0 : volume) * 100;
  const volLevel = muted || volume === 0 ? 0 : volume < 0.5 ? 1 : 2;

  return (
    <div className="player">
      <div className="np">
        <div className="np-art">
          {cover ? (
            <img src={cover} alt="" />
          ) : (
            <span style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--text-faint)' }}>
              <Note size={19} />
            </span>
          )}
        </div>
        <div className="np-text">
          {current ? (
            <>
              <div className="np-title">{current.title}</div>
              <div className="np-artist">
                <button
                  type="button"
                  onClick={() => current.artistHandle && go({ kind: 'artist', handle: current.artistHandle })}
                >
                  {current.artist}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="np-title" style={{ color: 'var(--text-dim)' }}>
                Nothing playing
              </div>
              <div className="np-artist">Pick a track to start</div>
            </>
          )}
        </div>
        {current && (
          <button
            type="button"
            className={`icon-btn heart${liked ? ' on' : ''}`}
            aria-label={liked ? 'Remove from Liked' : 'Add to Liked'}
            aria-pressed={liked}
            onClick={() => notify(toggleLike(current) ? 'Added to Liked' : 'Removed from Liked')}
          >
            <Heart size={16} filled={liked} />
          </button>
        )}
      </div>

      <div className="transport">
        <div className="transport-btns">
          <button
            type="button"
            className={`icon-btn${shuffle ? ' on' : ''}`}
            aria-label="Shuffle"
            aria-pressed={shuffle}
            onClick={toggleShuffle}
          >
            <Shuffle size={15} />
          </button>
          <button type="button" className="icon-btn" aria-label="Previous track" onClick={prev} disabled={!current}>
            <SkipBack size={17} />
          </button>
          <button
            type="button"
            className="play-btn"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={toggle}
            disabled={!current}
          >
            {playing ? <Pause size={15} /> : <Play size={14} />}
          </button>
          <button type="button" className="icon-btn" aria-label="Next track" onClick={next} disabled={!current}>
            <SkipFwd size={17} />
          </button>
          <button
            type="button"
            className={`icon-btn${repeat !== 'off' ? ' on' : ''}`}
            aria-label={`Repeat: ${repeat}`}
            onClick={cycleRepeat}
          >
            {repeat === 'one' ? <RepeatOne size={15} /> : <Repeat size={15} />}
          </button>
        </div>

        <div className="scrubber">
          <span className="time num">{formatTime(position)}</span>
          <input
            className="range"
            type="range"
            min={0}
            max={Math.max(duration, 1)}
            step={0.5}
            value={Math.min(position, duration || 0)}
            style={{ ['--pct' as string]: `${pct}%` }}
            aria-label="Seek"
            disabled={!current}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <span className="time r num">{buffering && !playing ? '···' : formatTime(duration)}</span>
        </div>
      </div>

      <div className="player-right">
        <Visualizer />
        <button
          type="button"
          className={`icon-btn${autoplay ? ' on' : ''}`}
          aria-label="Autoplay similar tracks when the queue ends"
          aria-pressed={autoplay}
          title="Autoplay similar tracks when the queue runs out"
          onClick={() => {
            setAutoplay(!autoplay);
            notify(autoplay ? 'Autoplay off' : 'Autoplay on — queue keeps going');
          }}
        >
          <Radio size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn${queueOpen ? ' on' : ''}`}
          aria-label="Queue"
          aria-pressed={queueOpen}
          onClick={() => setQueueOpen(!queueOpen)}
        >
          <Queue size={17} />
        </button>
        <div className="vol">
          <button type="button" className="icon-btn" aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute}>
            <Volume size={16} level={volLevel} />
          </button>
          <input
            className="range"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            style={{ ['--pct' as string]: `${volPct}%` }}
            aria-label="Volume"
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}
