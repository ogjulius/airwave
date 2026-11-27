# Airwave

A free music player with a real, playable catalog — no account, no subscription, no ads, no API key.

## What it is

Airwave streams from **[Audius](https://audius.co)**, an open music network where artists upload their own
recordings and publish them for open playback. Its public API needs no key and no login, which is why this app is
free to run *and* free to use. You get **full-length tracks**, not 30-second previews.

Everything else — library, search, queue, playlists, player — is built from scratch here.

## Features

- **Full playback** — play/pause, seek, previous/next, shuffle, repeat off/all/one, volume, mute
- **Browse** — weekly charts across 18 genres, underground picks, trending community playlists
- **Search** — tracks, artists and playlists, debounced, with artist and collection detail pages
- **Queue** — up-next list, jump to any entry, remove, clear, live now-playing indicator
- **Playlists** — create, rename, delete, add/remove tracks; plus a Liked collection and play history
- **Autoplay radio** — when the queue runs dry it extends itself from related tracks → the artist's catalog →
  that genre's chart, so the music never just stops
- **Live visualizer** — a real spectrum off the Web Audio analyser, not a canned animation
- **OS integration** — Media Session metadata, so media keys and the system now-playing widget work
- **Keyboard driven** — see the shortcut table below
- **Resilient** — rotates across Audius discovery nodes on failure, and skips tracks that won't stream
- **Persistent** — queue, volume, playlists, likes and history are kept in `localStorage`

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
    format.ts        duration / play-count formatting
    storage.ts       namespaced localStorage helpers
    useAsync.ts      fetch-on-deps hook + debounce
  state/
    PlayerContext    audio element, queue/order/shuffle, Web Audio graph, Media Session
    LibraryContext   likes, playlists, history
    UiContext        routing stack, panels, toasts, modals
  components/        Sidebar, TopBar, TrackList, Cards, PlayerBar, QueuePanel, Visualizer, Icons
  views/             Home, Search/Explore, Liked, Recent, Playlist, Collection, Artist, About
```

## Honest limitations

- **This is not a way to get a paid service's catalog for free.** Major-label music is licensed per-stream, and
  the paywalls around it exist for that reason. Searching for a chart hit will usually return nothing here, or an
  edit/remix an artist uploaded themselves. The tradeoff is deliberate: a real, legal, free catalog of mostly
  independent music beats a workaround that breaks the moment it is noticed.
- Your library lives in this browser only. Clearing site data clears it.
- Audius discovery nodes are community-run; occasional slow or failing nodes are normal, which is why the client
  fails over between them.

## License

MIT.
