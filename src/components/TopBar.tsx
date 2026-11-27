import { useEffect, useState } from 'react';
import { useUi } from '../state/UiContext';
import { ChevLeft, ChevRight, Menu, Moon, Search, Spark, Sun, X } from './Icons';

export function TopBar() {
  const {
    route,
    go,
    replace,
    back,
    forward,
    canBack,
    canForward,
    registerSearchInput,
    railOpen,
    setRailOpen,
    themePref,
    theme,
    cycleTheme,
  } = useUi();
  const [text, setText] = useState(route.kind === 'search' ? route.q : '');

  // Keep the field in sync when navigation changes the active query.
  useEffect(() => {
    if (route.kind === 'search') setText(route.q);
  }, [route]);

  const submit = (value: string) => {
    setText(value);
    if (route.kind === 'search') replace({ kind: 'search', q: value });
    else go({ kind: 'search', q: value });
  };

  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-btn mobile-only"
        aria-label="Menu"
        onClick={() => setRailOpen(!railOpen)}
      >
        <Menu size={18} />
      </button>

      <div className="nav-arrows">
        <button type="button" className="icon-btn" aria-label="Back" disabled={!canBack} onClick={back}>
          <ChevLeft size={17} />
        </button>
        <button type="button" className="icon-btn" aria-label="Forward" disabled={!canForward} onClick={forward}>
          <ChevRight size={17} />
        </button>
      </div>

      <div className="search">
        <Search size={15} />
        <input
          ref={registerSearchInput}
          type="search"
          value={text}
          placeholder="Search tracks, artists, playlists"
          aria-label="Search"
          onChange={(e) => submit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
        {text ? (
          <button type="button" className="icon-btn clear" aria-label="Clear search" onClick={() => submit('')}>
            <X size={14} />
          </button>
        ) : (
          <span
            className="kbd"
            style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)' }}
            aria-hidden
          >
            /
          </span>
        )}
      </div>

      <button
        type="button"
        className="icon-btn theme-btn"
        onClick={cycleTheme}
        aria-label={`Theme: ${themePref}. Switch.`}
        title={
          themePref === 'system'
            ? `Following your system (${theme}) — click for dark`
            : themePref === 'dark'
              ? 'Dark — click for light'
              : 'Light — click to follow your system'
        }
      >
        {themePref === 'system' ? <Spark size={17} /> : themePref === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
      </button>
    </header>
  );
}
