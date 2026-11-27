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
import type { Track } from '../lib/audius';
import { load, save } from '../lib/storage';

export type Route =
  | { kind: 'home' }
  | { kind: 'search'; q: string }
  | { kind: 'liked' }
  | { kind: 'recent' }
  | { kind: 'playlist'; id: string }
  | { kind: 'collection'; id: string }
  | { kind: 'artist'; handle: string }
  | { kind: 'about' };

export type ThemePref = 'system' | 'dark' | 'light';
export type Theme = 'dark' | 'light';

interface UiValue {
  route: Route;
  go: (r: Route) => void;
  replace: (r: Route) => void;
  back: () => void;
  forward: () => void;
  canBack: boolean;
  canForward: boolean;

  /** What the user picked. */
  themePref: ThemePref;
  /** What's actually on screen once 'system' is resolved. */
  theme: Theme;
  setThemePref: (p: ThemePref) => void;
  /** system -> dark -> light -> system */
  cycleTheme: () => void;

  queueOpen: boolean;
  setQueueOpen: (v: boolean) => void;
  railOpen: boolean;
  setRailOpen: (v: boolean) => void;

  toast: string | null;
  notify: (message: string) => void;

  /** Tracks awaiting an "add to playlist" decision; null = modal closed. */
  pendingAdd: Track[] | null;
  openAddTo: (tracks: Track[]) => void;
  closeAddTo: () => void;

  focusSearch: () => void;
  registerSearchInput: (el: HTMLInputElement | null) => void;
}

const Ctx = createContext<UiValue | null>(null);

export function useUi() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUi must be used inside <UiProvider>');
  return v;
}

const prefersLight = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches;

const resolveTheme = (pref: ThemePref): Theme => (pref === 'system' ? (prefersLight() ? 'light' : 'dark') : pref);

export function UiProvider({ children }: { children: ReactNode }) {
  const [themePref, setThemePrefState] = useState<ThemePref>(() => {
    const stored = load<ThemePref>('theme', 'system');
    return stored === 'dark' || stored === 'light' ? stored : 'system';
  });
  const [theme, setTheme] = useState<Theme>(() => resolveTheme(themePref));
  const [stack, setStack] = useState<Route[]>([{ kind: 'home' }]);
  const [cursor, setCursor] = useState(0);
  const [queueOpen, setQueueOpenRaw] = useState(false);
  const [railOpen, setRailOpenRaw] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingAdd, setPendingAdd] = useState<Track[] | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  /* ---------------------------------- theme --------------------------------- */

  /** Follow the OS while the preference is 'system'. */
  useEffect(() => {
    setTheme(resolveTheme(themePref));
    save('theme', themePref);
    if (themePref !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => setTheme(prefersLight() ? 'light' : 'dark');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themePref]);

  /**
   * One attribute drives every token, and the address-bar color follows it —
   * without this the mobile chrome stays near-black over a paper-white app.
   */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#fbfaf8' : '#121110');
  }, [theme]);

  const setThemePref = useCallback((p: ThemePref) => setThemePrefState(p), []);
  const cycleTheme = useCallback(
    () => setThemePrefState((p) => (p === 'system' ? 'dark' : p === 'dark' ? 'light' : 'system')),
    [],
  );

  /** Below the breakpoint both panels are overlays, so only one may be open. */
  const narrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 920px)').matches;

  const setQueueOpen = useCallback((v: boolean) => {
    setQueueOpenRaw(v);
    if (v && narrow()) setRailOpenRaw(false);
  }, []);

  const setRailOpen = useCallback((v: boolean) => {
    setRailOpenRaw(v);
    if (v && narrow()) setQueueOpenRaw(false);
  }, []);

  const route = stack[cursor] ?? { kind: 'home' };

  const go = useCallback(
    (r: Route) => {
      setStack((s) => [...s.slice(0, cursor + 1), r].slice(-50));
      setCursor((c) => Math.min(c + 1, 49));
      setRailOpen(false);
    },
    [cursor],
  );

  const replace = useCallback(
    (r: Route) => {
      setStack((s) => {
        const copy = s.slice();
        copy[cursor] = r;
        return copy;
      });
    },
    [cursor],
  );

  const back = useCallback(() => setCursor((c) => Math.max(0, c - 1)), []);
  const forward = useCallback(() => setCursor((c) => Math.min(stack.length - 1, c + 1)), [stack.length]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const openAddTo = useCallback((tracks: Track[]) => setPendingAdd(tracks), []);
  const closeAddTo = useCallback(() => setPendingAdd(null), []);

  const focusSearch = useCallback(() => {
    searchRef.current?.focus();
    searchRef.current?.select();
  }, []);

  const registerSearchInput = useCallback((el: HTMLInputElement | null) => {
    searchRef.current = el;
  }, []);

  const value = useMemo<UiValue>(
    () => ({
      route,
      go,
      replace,
      back,
      forward,
      canBack: cursor > 0,
      canForward: cursor < stack.length - 1,
      themePref,
      theme,
      setThemePref,
      cycleTheme,
      queueOpen,
      setQueueOpen,
      railOpen,
      setRailOpen,
      toast,
      notify,
      pendingAdd,
      openAddTo,
      closeAddTo,
      focusSearch,
      registerSearchInput,
    }),
    [
      route, go, replace, back, forward, cursor, stack.length, themePref, theme,
      setThemePref, cycleTheme, queueOpen, railOpen,
      toast, notify, pendingAdd, openAddTo, closeAddTo, focusSearch, registerSearchInput,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
