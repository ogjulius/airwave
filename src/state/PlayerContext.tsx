import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { relatedTracks, streamUrl, art, type Track } from '../lib/audius';
import { load, save } from '../lib/storage';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerValue {
  queue: Track[];
  /** play order: indices into `queue` */
  order: number[];
  pos: number;
  current: Track | null;
  source: string;

  playing: boolean;
  buffering: boolean;
  position: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  autoplay: boolean;
  error: string | null;

  play: (tracks: Track[], startIndex?: number, source?: string) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  jump: (orderPos: number) => void;
  seek: (seconds: number) => void;
  nudge: (deltaSeconds: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setAutoplay: (on: boolean) => void;
  enqueue: (tracks: Track[], where?: 'next' | 'end') => void;
  removeAt: (orderPos: number) => void;
  /** Reorder the play order; `pos` follows the track you're hearing. */
  move: (fromOrderPos: number, toOrderPos: number) => void;
  clearUpNext: () => void;
  getAnalyser: () => AnalyserNode | null;
}

const Ctx = createContext<PlayerValue | null>(null);

export function usePlayer() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlayer must be used inside <PlayerProvider>');
  return v;
}

/** Fisher–Yates over a copy. */
function shuffled(arr: number[]): number[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const failuresRef = useRef(0);
  const autoplayBusy = useRef(false);

  const [queue, setQueue] = useState<Track[]>(() => load<Track[]>('queue', []));
  const [order, setOrder] = useState<number[]>(() => load<number[]>('order', []));
  const [pos, setPos] = useState(() => load<number>('pos', 0));
  const [source, setSource] = useState(() => load<string>('source', ''));

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVol] = useState(() => load<number>('volume', 0.8));
  const [muted, setMuted] = useState(() => load<boolean>('muted', false));
  const [shuffle, setShuffle] = useState(() => load<boolean>('shuffle', false));
  const [repeat, setRepeat] = useState<RepeatMode>(() => load<RepeatMode>('repeat', 'off'));
  const [autoplay, setAutoplayState] = useState(() => load<boolean>('autoplay', true));
  const [error, setError] = useState<string | null>(null);

  const current = order.length && queue[order[pos]] ? queue[order[pos]] : null;

  /* ------------------------------ audio element ----------------------------- */

  /**
   * The <audio> element is built on first use, not during render: constructing
   * it in the render body is a side effect, so a render React throws away
   * (StrictMode, concurrent retries) would leak an orphaned element and, with
   * it, an orphaned Web Audio source node.
   */
  const getAudio = useCallback(() => {
    if (!audioRef.current && typeof window !== 'undefined') {
      const a = new Audio();
      a.preload = 'auto';
      a.crossOrigin = 'anonymous';
      audioRef.current = a;
      if (import.meta.env.DEV) {
        (window as unknown as { __airwaveAudio?: HTMLAudioElement }).__airwaveAudio = a;
      }
    }
    return audioRef.current;
  }, []);

  /** Lazily build the Web Audio graph (needs a user gesture to resume). */
  const ensureGraph = useCallback(() => {
    const a = getAudio();
    if (!a) return;
    if (!ctxRef.current) {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = new AC();
        const src = ctx.createMediaElementSource(a);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        src.connect(analyser);
        analyser.connect(ctx.destination);
        ctxRef.current = ctx;
        analyserRef.current = analyser;
      } catch {
        /* no analyser — plain playback still fine */
      }
    }
    void ctxRef.current?.resume();
  }, [getAudio]);

  const getAnalyser = useCallback(() => analyserRef.current, []);

  /* --------------------------------- events -------------------------------- */

  useEffect(() => {
    const a = getAudio();
    if (!a) return;

    const onTime = () => setPosition(a.currentTime);
    const onDur = () => setDuration(Number.isFinite(a.duration) ? a.duration : 0);
    const onPlay = () => {
      setPlaying(true);
      setError(null);
      failuresRef.current = 0;
    };
    const onPause = () => setPlaying(false);
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => setBuffering(false);
    const onCanPlay = () => setBuffering(false);

    a.addEventListener('timeupdate', onTime);
    a.addEventListener('durationchange', onDur);
    a.addEventListener('loadedmetadata', onDur);
    a.addEventListener('play', onPlay);
    a.addEventListener('playing', onPlaying);
    a.addEventListener('pause', onPause);
    a.addEventListener('waiting', onWaiting);
    a.addEventListener('canplay', onCanPlay);

    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('durationchange', onDur);
      a.removeEventListener('loadedmetadata', onDur);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('playing', onPlaying);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('waiting', onWaiting);
      a.removeEventListener('canplay', onCanPlay);
    };
  }, [getAudio]);

  useEffect(() => {
    const a = getAudio();
    if (a) {
      a.volume = volume;
      a.muted = muted;
    }
  }, [getAudio, volume, muted]);

  /* ----------------------------- load the track ---------------------------- */

  const trackId = current?.id ?? null;

  useEffect(() => {
    const a = getAudio();
    if (!a) return;
    if (!trackId) {
      a.removeAttribute('src');
      a.load();
      setPosition(0);
      setDuration(0);
      return;
    }
    a.src = streamUrl(trackId);
    setPosition(0);
    setDuration(current?.duration ?? 0);
    setBuffering(true);
    a.play().catch(() => {
      // Autoplay blocked until the user interacts — leave it paused, not an error.
      setPlaying(false);
      setBuffering(false);
    });
  }, [getAudio, trackId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------- navigation ------------------------------ */

  const advance = useCallback(
    (dir: 1 | -1, userInitiated: boolean) => {
      setPos((p) => {
        const n = order.length;
        if (!n) return p;
        if (repeat === 'one' && !userInitiated) return p;
        const nextPos = p + dir;
        if (nextPos >= n) return repeat === 'all' ? 0 : p;
        if (nextPos < 0) return repeat === 'all' ? n - 1 : 0;
        return nextPos;
      });
    },
    [order.length, repeat],
  );

  /** Append more listening: Audius' related tracks, artist catalog, then genre chart. */
  const extendWithRadio = useCallback(async () => {
    if (autoplayBusy.current || !current) return false;
    autoplayBusy.current = true;
    try {
      const more = await relatedTracks(current, 15);
      const have = new Set(queue.map((t) => t.id));
      const fresh = more.filter((t) => !have.has(t.id));
      if (!fresh.length) return false;

      // Index the new tracks off the queue length we saw in this render, and
      // keep the two updates side by side — never nest one setState in another's
      // updater, or StrictMode's double-invoke appends them twice.
      const base = queue.length;
      setQueue((q) => (q.length === base ? [...q, ...fresh] : q));
      setOrder((o) => [...o, ...fresh.map((_, i) => base + i)]);
      setSource((s) => s || 'Radio');
      return true;
    } catch {
      return false;
    } finally {
      autoplayBusy.current = false;
    }
  }, [current, queue]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;

    const onEnded = async () => {
      if (repeat === 'one') {
        a.currentTime = 0;
        void a.play();
        return;
      }
      const atEnd = pos >= order.length - 1;
      if (atEnd && repeat === 'off') {
        if (autoplay) {
          const added = await extendWithRadio();
          if (added) {
            setPos((p) => p + 1);
            return;
          }
        }
        setPlaying(false);
        return;
      }
      advance(1, false);
    };

    const onError = () => {
      failuresRef.current += 1;
      if (failuresRef.current > 4) {
        setError('Several tracks in a row failed to load. Check your connection.');
        setPlaying(false);
        return;
      }
      if (pos < order.length - 1) {
        setError(`Couldn't stream "${current?.title ?? 'that track'}" — skipping.`);
        advance(1, false);
      } else {
        setError("Couldn't stream that track.");
        setPlaying(false);
      }
    };

    a.addEventListener('ended', onEnded);
    a.addEventListener('error', onError);
    return () => {
      a.removeEventListener('ended', onEnded);
      a.removeEventListener('error', onError);
    };
  }, [advance, autoplay, current?.title, extendWithRadio, order.length, pos, repeat]);

  /* -------------------------------- controls ------------------------------- */

  const play = useCallback(
    (tracks: Track[], startIndex = 0, src = '') => {
      const list = tracks.filter((t) => t.streamable);
      if (!list.length) {
        setError('Nothing streamable in that selection.');
        return;
      }
      const start = Math.max(0, Math.min(startIndex, list.length - 1));
      const idx = list.map((_, i) => i);
      ensureGraph();
      setQueue(list);
      setSource(src);
      if (shuffle) {
        const rest = shuffled(idx.filter((i) => i !== start));
        setOrder([start, ...rest]);
        setPos(0);
      } else {
        setOrder(idx);
        setPos(start);
      }
      failuresRef.current = 0;
      setError(null);
    },
    [ensureGraph, shuffle],
  );

  const toggle = useCallback(() => {
    const a = audioRef.current;
    if (!a || !current) return;
    ensureGraph();
    if (a.paused) void a.play().catch(() => setError("Couldn't start playback."));
    else a.pause();
  }, [current, ensureGraph]);

  const next = useCallback(() => {
    if (pos >= order.length - 1 && repeat === 'off' && autoplay) void extendWithRadio();
    advance(1, true);
  }, [advance, autoplay, extendWithRadio, order.length, pos, repeat]);

  const prev = useCallback(() => {
    const a = audioRef.current;
    if (a && a.currentTime > 4) {
      a.currentTime = 0;
      return;
    }
    advance(-1, true);
  }, [advance]);

  const jump = useCallback(
    (orderPos: number) => {
      if (orderPos < 0 || orderPos >= order.length) return;
      ensureGraph();
      setPos(orderPos);
    },
    [ensureGraph, order.length],
  );

  const seek = useCallback((seconds: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, seconds);
    setPosition(a.currentTime);
  }, []);

  const nudge = useCallback(
    (delta: number) => {
      const a = audioRef.current;
      if (a) seek(a.currentTime + delta);
    },
    [seek],
  );

  const setVolume = useCallback((v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    setVol(clamped);
    if (clamped > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);

  const toggleShuffle = useCallback(() => {
    setShuffle((on) => {
      const nowOn = !on;
      setOrder((o) => {
        if (!o.length) return o;
        const currentQueueIdx = o[pos];
        if (nowOn) {
          const rest = shuffled(o.filter((i) => i !== currentQueueIdx));
          setPos(0);
          return [currentQueueIdx, ...rest];
        }
        const natural = Array.from({ length: queue.length }, (_, i) => i);
        setPos(currentQueueIdx);
        return natural;
      });
      return nowOn;
    });
  }, [pos, queue.length]);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));
  }, []);

  const setAutoplay = useCallback((on: boolean) => setAutoplayState(on), []);

  const enqueue = useCallback(
    (tracks: Track[], where: 'next' | 'end' = 'end') => {
      const add = tracks.filter((t) => t.streamable);
      if (!add.length) return;
      if (!order.length) {
        play(add, 0, 'Queue');
        return;
      }
      setQueue((q) => {
        const newIdx = add.map((_, i) => q.length + i);
        setOrder((o) => {
          if (where === 'next') {
            const copy = o.slice();
            copy.splice(pos + 1, 0, ...newIdx);
            return copy;
          }
          return [...o, ...newIdx];
        });
        return [...q, ...add];
      });
    },
    [order.length, play, pos],
  );

  const removeAt = useCallback(
    (orderPos: number) => {
      setOrder((o) => {
        if (orderPos < 0 || orderPos >= o.length) return o;
        const copy = o.slice();
        copy.splice(orderPos, 1);
        if (orderPos < pos) setPos((p) => Math.max(0, p - 1));
        return copy;
      });
    },
    [pos],
  );

  /**
   * Move one entry of the play order. `pos` is an index into `order`, so it has
   * to be re-derived rather than left alone: the dragged row can be the one
   * playing, or can cross it in either direction.
   */
  const move = useCallback((from: number, to: number) => {
    setOrder((o) => {
      if (from === to || from < 0 || from >= o.length || to < 0 || to >= o.length) return o;
      const copy = o.slice();
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
    setPos((p) => {
      if (from === to) return p;
      if (from === p) return to;
      let next = p;
      if (from < p) next -= 1; // the hole shifts everything after it down
      if (to <= next) next += 1; // the insert shifts everything from here up
      return next;
    });
  }, []);

  const clearUpNext = useCallback(() => {
    setOrder((o) => o.slice(0, pos + 1));
  }, [pos]);

  /* ------------------------------ persistence ------------------------------ */

  useEffect(() => {
    save('queue', queue.slice(0, 200));
  }, [queue]);
  useEffect(() => {
    save('order', order.slice(0, 200));
  }, [order]);
  useEffect(() => {
    save('pos', pos);
  }, [pos]);
  useEffect(() => {
    save('source', source);
  }, [source]);
  useEffect(() => {
    save('volume', volume);
  }, [volume]);
  useEffect(() => {
    save('muted', muted);
  }, [muted]);
  useEffect(() => {
    save('shuffle', shuffle);
  }, [shuffle]);
  useEffect(() => {
    save('repeat', repeat);
  }, [repeat]);
  useEffect(() => {
    save('autoplay', autoplay);
  }, [autoplay]);

  /* ------------------------- OS media session + title ----------------------- */

  useEffect(() => {
    document.title = current ? `${current.title} — ${current.artist} · Airwave` : 'Airwave — open music';
    if (!('mediaSession' in navigator) || !current) return;
    const cover = art(current.artwork, '1000x1000');
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: source || 'Airwave',
      artwork: cover ? [{ src: cover, sizes: '1000x1000', type: 'image/jpeg' }] : [],
    });
  }, [current, source]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    const handlers: [MediaSessionAction, () => void][] = [
      ['play', toggle],
      ['pause', toggle],
      ['nexttrack', next],
      ['previoustrack', prev],
    ];
    for (const [action, fn] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, fn);
      } catch {
        /* unsupported action */
      }
    }
  }, [next, playing, prev, toggle]);

  /* dismiss transient errors */
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 4200);
    return () => clearTimeout(t);
  }, [error]);

  const value = useMemo<PlayerValue>(
    () => ({
      queue,
      order,
      pos,
      current,
      source,
      playing,
      buffering,
      position,
      duration: duration || current?.duration || 0,
      volume,
      muted,
      shuffle,
      repeat,
      autoplay,
      error,
      play,
      toggle,
      next,
      prev,
      jump,
      seek,
      nudge,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      setAutoplay,
      enqueue,
      removeAt,
      move,
      clearUpNext,
      getAnalyser,
    }),
    [
      queue, order, pos, current, source, playing, buffering, position, duration,
      volume, muted, shuffle, repeat, autoplay, error, play, toggle, next, prev,
      jump, seek, nudge, setVolume, toggleMute, toggleShuffle, cycleRepeat,
      setAutoplay, enqueue, removeAt, move, clearUpNext, getAnalyser,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
