# Development

## Setup

```sh
git clone https://github.com/RaulSalasSahuquillo/whatsapp-glass.git
cd whatsapp-glass
npm install        # Electron ^34 as the only devDependency
npm start
```

Node 20+ is required. Everything except Electron itself is dependency-free: tests use `node:test`, lint is `node --check`.

To use an existing Electron instead of downloading one, skip `npm install` and run it directly:
`/path/to/electron .`. For scripts that look for Electron, set `ELECTRON_BIN`.

## Commands

| Command | Purpose |
|---|---|
| `npm start` | Run the app |
| `npm test` | Unit tests (`node --test`, discovers `tests/*.test.js`) |
| `npm run lint` | `node --check` on all `.js`, `bash -n` on all `.sh` |
| `npm run check:links` | Verify relative links and anchors in Markdown |
| `npm run test:e2e` | Electron self-tests via `WG_E2E=1 node --test tests/e2e.test.js` (needs a display or `xvfb-run -a`) |
| `npm run screenshots` | Regenerate `docs/screenshots/*.png` from the mock page |
| `npm run icons` | Regenerate `assets/icons/icon.{svg,png}` |

## Safe test profile

Never develop against your real WhatsApp profile. Use throw-away directories:

```sh
export WHATSAPP_GLASS_DATA=/tmp/wg/data WHATSAPP_GLASS_CONFIG=/tmp/wg/cfg \
       WHATSAPP_GLASS_UNREAD=/tmp/wg/unread WHATSAPP_GLASS_NO_ICON=1
```

For a fully isolated desktop session on a headless or live machine:

```sh
XDG_DATA_HOME=/tmp/wg/xdg WHATSAPP_GLASS_DATA=/tmp/wg/data \
  xvfb-run -a dbus-run-session -- npx electron --ozone-platform=x11 --disable-gpu .
```

`dbus-run-session` keeps notifications away from your real notification daemon.

## Self-test modes

`WHATSAPP_GLASS_SELFTEST=<mode>` makes the app serve local pages **as** `https://web.whatsapp.com` (a custom protocol handler;
WhatsApp is not contacted), enables fake camera/microphone devices, prints `WGRESULT {json}` lines and exits.

| Mode | What it does |
|---|---|
| `webrtc` | Loopback call with fake devices (audio and video must decode); a foreign origin on the same session must be denied; external navigation and `window.open` must be blocked |
| `notif` | Hide, send notifications, check grouping, unread count, suppression while visible, call handling |
| `mockup` | Serves [`docs/mockup/index.html`](../docs/mockup/index.html); add `?scene=...&tools=1` to the mode string |
| `smoke` | Loads the **real** WhatsApp Web sign-in page (no login) and reports whether the stylesheet applied; with `WHATSAPP_GLASS_SHOT=/tmp/x.png` it also saves a screenshot. The screenshot shows a real, unscanned QR code: keep it out of the repository |

Example:

```sh
WHATSAPP_GLASS_SELFTEST='mockup?scene=chat&tools=1' npx electron .
```

## The mock page

`docs/mockup/index.html` imitates WhatsApp Web's structure (ids, roles, `data-testid`, CSS variables) with **fictional** people
and messages. It is used for screenshots and manual testing of the stylesheet without an account. Query parameters:

| Parameter | Values |
|---|---|
| `scene` | `chat` (default), `loading`, `emoji` |
| `frame` | `1` draws a synthetic wallpaper and a rounded window around the page (used for screenshots) |
| `wp` | `violet`, `ocean`, `amber` (wallpaper hue) |
| `call` | `1` draws a desktop-style incoming call notification |
| `tools` | `1` shows buttons that exercise notifications, downloads, navigation and microphone permission, and test chat rows that must not be hidden by the promo filter |

The mock reflects WhatsApp's DOM as understood when it was written; update it when WhatsApp's markup changes.

## Screenshots

`npm run screenshots` renders each scene in a hidden window with the real stylesheet and page script injected, using
`scripts/generate-screenshots.js`. Palettes are defined at the top of that script. Headless:

```sh
xvfb-run -a npx electron --ozone-platform=x11 --disable-gpu scripts/generate-screenshots.js
```

Always look at the generated PNGs before committing: they must contain only fictional data.

## Debugging the stylesheet

1. Run with `WHATSAPP_GLASS_DEBUG=1` and open DevTools with `Ctrl+Shift+I`.
2. Prototype in the DevTools, then move rules to `assets/styles/glass.css` (or `user.css` for personal tweaks).
3. Theme and `user.css` changes reload live; `glass.css` changes need a restart.
4. Log lines are prefixed `[wg]`.

## Adding a colour token

1. Add it to `DEFAULTS` in `src/theme.js` (underscores become hyphens in the CSS variable).
2. Use `var(--wg-<name>)` in `assets/styles/glass.css`.
3. Update the table in [theming.md](theming.md), the golden files in `tests/fixtures/golden-root-*.css` and the tests.

## Project conventions

See [../CONTRIBUTING.md](../CONTRIBUTING.md): English everywhere, small pure modules for logic, no personal data, no new runtime
dependencies, tests for new behaviour.
