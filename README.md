# Airwave

A free music player with a real, playable catalog — no account, no subscription, no ads, no API key.

> ### ⚠️ Heads up: this is early, and it isn't polished yet
>
> I'm putting Airwave up now rather than sitting on it, so what you're looking at is an honest work in
> progress. Expect rough edges: the UI isn't finished, some flows are clumsy, there are no tests yet, and
> the lint output still has warnings I haven't gone through. If you try it and something feels bad or
> breaks, that's fair — it probably does.
>
> I'm not leaving it here. I'm going to keep working on this until it's the greatest free-to-use music
> project out there — genuinely free, genuinely good, no paywall bolted on later. Issues, ideas and
> criticism are all welcome while I get it there.

## What it is

Airwave streams from **[Audius](https://audius.co)**, an open music network where artists upload their own
recordings and publish them for open playback. Its public API needs no key and no login, which is why this app is
free to run *and* free to use. You get **full-length tracks**, not 30-second previews.

Everything else — library, search, queue, playlists, player — is built from scratch here. No backend, no
accounts, no telemetry. React + TypeScript + Vite, ~88 KB of gzipped JS, and the whole thing deploys as static
files.

## Features

- **Full playback** — play/pause, seek, previous/next, shuffle, repeat off/all/one, volume, mute
- **Browse** — weekly charts across 18 genres, underground picks, trending community playlists
- **Search** — tracks, artists and playlists, debounced, with artist and collection detail pages
- **Queue** — up-next list, jump to any entry, drag to reorder (or `Alt` + `↑`/`↓`), remove, clear
- **Playlists** — create, rename, delete, add/remove tracks; plus a Liked collection and play history
- **Light and dark themes** — follows your system by default, or pin either one
- **Backup** — export your likes and playlists to a JSON file and import them back, or into another browser
- **Autoplay radio** — when the queue runs dry it extends itself from related tracks → the artist's catalog →
  that genre's chart, so the music never just stops
- **Live visualizer** — a real spectrum off the Web Audio analyser, not a canned animation
- **OS integration** — Media Session metadata, so media keys and the system now-playing widget work
- **Keyboard driven** — see the shortcut table below
- **Resilient** — rotates across Audius discovery nodes on failure, and skips tracks that won't stream
- **Persistent** — queue, volume, playlists, likes, history and theme are kept in `localStorage`

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` / `→` | Seek 5 seconds |
| `Shift` + `←` / `→` | Previous / next track |
| `↑` / `↓` | Volume |
| `S` | Shuffle |
| `R` | Repeat mode |
| `Q` | Toggle queue |
| `T` | Theme: system / dark / light |
| `Alt` + `↑` / `↓` | Reorder the focused queue row |
| `/` | Focus search |

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
```

Build and preview a production bundle:

```bash
npm run build
npm run preview
```

## Install it as a desktop app (Linux)

`install.sh` sets Airwave up as a local app: a tiny zero-dependency static server as a **systemd user
service** on `127.0.0.1:7577`, an app-menu entry with icons, and a dedicated Firefox window with the browser
chrome hidden, so it behaves like an app rather than a tab.

```bash
./install.sh

airwave             # launch the app window
airwave --browser   # open in your normal browser instead
airwave --status    # server state + URL
airwave --update    # rebuild from source and republish
~/.local/share/airwave/uninstall.sh
```

Everything lands under `$HOME` — no root, and nothing is exposed to your network. There's a web manifest too,
so Chromium-based browsers can "Install app" straight from the page.

## Deploy free

The build output is static — `dist/` can go anywhere:

```bash
npm run build
npx vercel deploy --prod dist      # or: netlify deploy --prod --dir dist
```

Cloudflare Pages, GitHub Pages and Netlify all work on their free tiers. There is no backend and no secret to
configure.

## Project layout

```
src/
  lib/
    audius.ts        Audius API client: discovery-node failover, normalizers, stream URLs
    backup.ts        library export/import: envelope, validation, untrusted-input revival
    format.ts        duration / play-count formatting
    storage.ts       namespaced localStorage helpers
    useAsync.ts      fetch-on-deps hook + debounce
  state/
    PlayerContext    audio element, queue/order/shuffle, Web Audio graph, Media Session
    LibraryContext   likes, playlists, history, backup merge
    UiContext        routing stack, panels, toasts, modals, theme
  components/        Sidebar, TopBar, TrackList, Cards, PlayerBar, QueuePanel, Visualizer, Icons
  views/             Home, Search/Explore, Liked, Recent, Playlist, Collection, Artist, About
packaging/           static server, systemd unit, desktop entry, Firefox app profile
```

## Honest limitations

- **This is not a way to get a paid service's catalog for free.** Major-label music is licensed per-stream, and
  the paywalls around it exist for that reason. Searching for a chart hit will usually return nothing here, or an
  edit/remix an artist uploaded themselves. The tradeoff is deliberate: a real, legal, free catalog of mostly
  independent music beats a workaround that breaks the moment it is noticed.
- Your library lives in this browser only. Clearing site data clears it — use Export first.
- Audius discovery nodes are community-run; occasional slow or failing nodes are normal, which is why the client
  fails over between them.
- No tests yet, and no CI. Verification so far has been manual browser testing.

## Contributing

Early days, so the best help right now is telling me what's broken or what feels wrong — open an issue. PRs are
welcome too; keep them small and I'll get to them.

## License

MIT.
