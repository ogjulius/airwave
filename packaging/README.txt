Airwave — installed app
=======================

What's on this machine
----------------------
  ~/.local/share/airwave/web/        the built app (static files)
  ~/.local/share/airwave/serve.mjs   zero-dependency static server
  ~/.local/share/airwave/profile/    dedicated Firefox profile (its own library)
  ~/.local/bin/airwave               launcher
  ~/.config/systemd/user/airwave.service   background server, starts at login
  ~/.local/share/applications/airwave.desktop   app-menu entry
  ~/.local/share/icons/hicolor/*/apps/airwave.*  icons

The server listens on 127.0.0.1:7577 only — nothing is exposed to your network.

Using it
--------
  Launch from your app menu ("Airwave"), or run:  airwave
  airwave --browser   open in your normal browser instead
  airwave --status    server state + URL
  airwave --stop      stop the background server (restarts on next launch)
  airwave --update    rebuild from ~/airwave and republish

Where your library lives
------------------------
Likes, playlists, queue, history and theme are in the browser's localStorage,
scoped to http://127.0.0.1:7577. The app window uses its own Firefox profile,
so its library is separate from the same URL opened in your normal browser.
Use the sidebar Export / Import buttons to move a library between them, or to
back it up — clearing site data wipes it otherwise.

Updating after code changes
---------------------------
  cd ~/airwave && git pull   # or edit
  airwave --update

Uninstall
---------
  ~/.local/share/airwave/uninstall.sh
Removes the service, launcher, desktop entry, icons and app files. It asks
before deleting the Firefox profile (that's where your library lives).

Notes
-----
- The app window hides Firefox's tab bar and toolbar (userChrome.css in the
  profile). Ctrl+R reloads, Ctrl+Shift+I opens devtools.
- Hyprland: the window sets app_id/class "airwave" where supported, so you can
  target it with e.g.  windowrulev2 = float, class:^(airwave)$
- Fonts load from Google Fonts; offline, the app falls back to system fonts and
  the catalog (Audius) is unreachable, since the music is streamed, not stored.
