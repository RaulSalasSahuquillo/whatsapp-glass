# Architecture

WhatsApp Glass is a small Electron application with no runtime dependencies. It does three things: show
`https://web.whatsapp.com` in a transparent window, inject a theme-aware stylesheet and script, and bridge a few desktop
features (notifications, background mode, unread count, downloads, permissions).

## Process model

```text
                 +----------------------------- main process (src/main.js) ------------------------------+
                 |  config -> settings -> unread -> app-icon -> styling -> notifications -> window         |
                 |  permissions.js / navigation.js / downloads.js attach to the session and web contents   |
                 +--------------------------------------+-----------------------------------------------+
                                                         | IPC (wg:notify, wg:close, wg:calls, wg:online, wg:event)
                 +--------------------------------------v-----------------------------------------------+
                 |  renderer: https://web.whatsapp.com   (sandbox, contextIsolation, no Node)              |
                 |   - preload.js: contextBridge `__wgNative` + Notification / RTCPeerConnection shim       |
                 |   - injected CSS (theme variables + glass.css + user.css + window.css)                   |
                 |   - isolated world 999: hide-promos.js                                                   |
                 +----------------------------------------------------------------------------------------+
```

Only one window and one persistent session (`persist:wa`) exist. A single-instance lock makes a second launch forward its
arguments (`--show`, `--quit`, `--background`) to the first.

## Modules

| Module | Responsibility | Electron-free (unit-testable) |
|---|---|---|
| `main.js` | Startup switches, single instance, wiring, lifecycle | no |
| `config.js` | Constants, XDG path resolution, environment flags | yes |
| `settings.js` | Persistent window and behaviour settings (`settings.json`) | yes (fs only) |
| `theme.js` | Colour tokens, validation, `theme.json` / `@define-color` loading, `:root` block | yes |
| `style.js` | Compose the final stylesheet; read bundled assets | yes |
| `styling.js` | Inject CSS/JS into the page, watch theme files, re-inject | no |
| `icon.js` | Build the themed icon SVG | yes |
| `app-icon.js` | Rasterise and export the icon to the icon theme | no |
| `policy.js` | Origin, permission and external-URL decisions | yes |
| `permissions.js` | Session permission handlers, screen-share picker | no |
| `navigation.js` | Block foreign navigation, hand allowed links to the desktop | no |
| `notification-rules.js` | Call detection, grouping key | yes |
| `notifications.js` | IPC endpoints, native notifications | no |
| `downloads.js` | Safe destination names; download notices | yes (helpers) |
| `unread.js` | Unread count file and title parsing | yes |
| `window.js` | Window creation, shortcuts, show/hide, zoom, muting, quit | no |
| `preload.js` | Sandboxed bridge and page shims | no |
| `selftest.js` | Developer self-tests, only with `WHATSAPP_GLASS_SELFTEST` | no |

The rule of thumb: decisions live in pure modules with unit tests; Electron modules are thin glue.

## Styling pipeline

1. `theme.js` resolves the 13 colour tokens: defaults, then an optional imported palette, then explicit `colors`
   ([theming](theming.md)).
2. `style.js` builds: `:root { --wg-*: ... }` + `assets/styles/glass.css` + `/* user.css */` + your `user.css` + `window.css`.
3. `styling.js` injects it with `webContents.insertCSS` on every `dom-ready` and in-page navigation (as author CSS), and
   removes the previous injection on theme changes. Directories of the theme file, its imported source (and their real
   paths when symlinked) and the config directory are watched with a 350 ms debounce.
4. `assets/scripts/hide-promos.js` runs in isolated world 999: it hides banners matched by text and tags the QR card.
5. `app-icon.js` is notified of each recomputed theme and regenerates the icon when it changed.

`glass.css` remaps WhatsApp's own CSS variables to `--wg-*`, forces transparent backgrounds so the compositor's blur
shows through, and restyles the chat list, bubbles, panels, dialogs, loading screens and focus rings. It deliberately uses
only stable selectors.

## Notifications and background mode

The preload script replaces `window.Notification` with a class that forwards title, body, tag and icon (as a small data
URL) to the main process. The main process:

- classifies calls vs messages (`notification-rules.js`), grouping per conversation key (tag, else title);
- skips message notifications while the window is visible **and** focused;
- for calls, extends a 60 s "incoming call" window (keeps audio unmuted), shows the window and raises a critical
  notification;
- sends a `click` event back to the originating page so WhatsApp opens the chat.

`RTCPeerConnection` is wrapped to count live connections; while any exist, background muting is disabled.

Closing the window only hides it (`window.js`); quitting is `Ctrl+Q` (with confirmation) or `--quit`.

## Security boundaries

See [permissions-and-security.md](permissions-and-security.md). In short: one trusted origin (`policy.js`), a short
permission allow-list, blocked foreign navigation, a sandboxed and context-isolated renderer, and an IPC surface that
validates the sender frame's origin.

## Data and files

| Path | Content |
|---|---|
| `$XDG_DATA_HOME/whatsapp-glass/data` (`WHATSAPP_GLASS_DATA`) | Electron profile incl. your WhatsApp session; `settings.json` |
| `$XDG_CONFIG_HOME/whatsapp-glass` (`WHATSAPP_GLASS_CONFIG`) | Optional `theme.json`, `user.css` |
| `$XDG_RUNTIME_DIR/whatsapp-glass.unread` | Unread count, removed on exit |
| `$XDG_DATA_HOME/icons/hicolor/...` | Generated icon (disable with `WHATSAPP_GLASS_NO_ICON`) |

## History

The first prototype was a Rust + WebKitGTK client; WebKitGTK builds without WebRTC cannot place calls, so the project moved
to Electron. For a while Electron called the Rust binary just to obtain the CSS. Version 0.1.0 removed Rust entirely: the theme
parser and CSS composition were ported to JavaScript and checked byte-for-byte against the old output for identical theme
input.
