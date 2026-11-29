import { useEffect } from 'react';
import { PlayerBar } from './components/PlayerBar';
import { QueuePanel } from './components/QueuePanel';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { AddToPlaylist } from './components/AddToPlaylist';
import { LibraryProvider, useLibrary } from './state/LibraryContext';
import { PlayerProvider, usePlayer } from './state/PlayerContext';
import { UiProvider, useUi } from './state/UiContext';
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { AboutView, ArtistView, CollectionView, LikedView, PlaylistView, RecentView } from './views/DetailViews';

export default function App() {
  return (
    <LibraryProvider>
      <PlayerProvider>
        <UiProvider>
          <Shell />
        </UiProvider>
      </PlayerProvider>
    </LibraryProvider>
  );
}

function Shell() {
  const { route, toast, queueOpen, railOpen, setQueueOpen, setRailOpen } = useUi();

  return (
    <div className="shell">
      <Sidebar />
      <div className="stage">
        <TopBar />
        <div className="body-split">
          <main className="scroll" key={routeKey(route)}>
            <Routed />
          </main>
          {queueOpen && <QueuePanel />}
        </div>
      </div>
      <div className="playerbar">
        <PlayerBar />
      </div>

      {(queueOpen || railOpen) && (
        <div
          className="panel-scrim"
          role="presentation"
          onClick={() => {
            setQueueOpen(false);
            setRailOpen(false);
          }}
        />
      )}
      <AddToPlaylist />
      <Effects />
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
      <PlaybackNotice />
    </div>
  );
}

function routeKey(route: ReturnType<typeof useUi>['route']) {
  switch (route.kind) {
    case 'playlist':
    case 'collection':
      return `${route.kind}:${route.id}`;
    case 'artist':
      return `artist:${route.handle}`;
    case 'search':
      return 'search';
    default:
      return route.kind;
  }
}

function Routed() {
  const { route } = useUi();
  switch (route.kind) {
    case 'home':
      return <HomeView />;
    case 'search':
      return <SearchView q={route.q} />;
    case 'liked':
      return <LikedView />;
    case 'recent':
      return <RecentView />;
    case 'playlist':
      return <PlaylistView id={route.id} />;
    case 'collection':
      return <CollectionView id={route.id} />;
    case 'artist':
      return <ArtistView handle={route.handle} />;
    case 'about':
      return <AboutView />;
    default:
      return <HomeView />;
  }
}

/** Surfaces player-level stream failures without wiring them through every view. */
function PlaybackNotice() {
  const { error } = usePlayer();
  if (!error) return null;
  return (
    <div className="toast" role="alert" style={{ borderColor: 'var(--accent-line)' }}>
      {error}
    </div>
  );
}

/** Cross-cutting side effects: history tracking + keyboard shortcuts. */
function Effects() {
  const { current, toggle, next, prev, nudge, setVolume, volume, toggleShuffle, cycleRepeat } = usePlayer();
  const { pushRecent } = useLibrary();
  const { focusSearch, queueOpen, setQueueOpen, cycleTheme } = useUi();

  useEffect(() => {
    if (current) pushRecent(current);
  }, [current, pushRecent]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.isContentEditable ||
          el.getAttribute('role') === 'textbox');

      if (e.key === '/' && !typing) {
        e.preventDefault();
        focusSearch();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          toggle();
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (e.shiftKey) next();
          else nudge(5);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (e.shiftKey) prev();
          else nudge(-5);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(volume + 0.05);
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(volume - 0.05);
          break;
        case 's':
        case 'S':
          toggleShuffle();
          break;
        case 'r':
        case 'R':
          cycleRepeat();
          break;
        case 'q':
        case 'Q':
          setQueueOpen(!queueOpen);
          break;
        case 't':
        case 'T':
          cycleTheme();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    cycleRepeat, cycleTheme, focusSearch, next, nudge, prev, queueOpen, setQueueOpen,
    setVolume, toggle, toggleShuffle, volume,
  ]);

  return null;
}
