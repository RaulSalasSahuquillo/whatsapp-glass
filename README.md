<div align="center">

<img src="assets/icons/icon.svg" alt="WhatsApp Glass icon" width="96" height="96">

# WhatsApp Glass

**The official WhatsApp Web in a transparent "glass" desktop window for Wayland and Hyprland, with calls, a system-aware theme and background notifications.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-34-47848f.svg)](https://www.electronjs.org/)
[![Platform](https://img.shields.io/badge/platform-Linux%20(Wayland%20%7C%20X11)-lightgrey.svg)](#requirements)
[![Telemetry](https://img.shields.io/badge/telemetry-none-brightgreen.svg)](SECURITY.md)
[![Unofficial](https://img.shields.io/badge/status-unofficial-orange.svg)](#legal-notice)

</div>

<p align="center">
  <img src="docs/screenshots/chat-violet.png" alt="WhatsApp Glass showing a chat list and a conversation on a translucent violet window over a synthetic desktop wallpaper" width="860">
</p>

> **Unofficial project.** WhatsApp Glass is not affiliated with, endorsed by or sponsored by WhatsApp LLC or Meta Platforms, Inc.
> It loads the official `https://web.whatsapp.com` page and only changes how it looks. See the [legal notice](#legal-notice).
>
> All screenshots in this repository are rendered from a [mock page](docs/mockup/index.html) with fictional people and
> messages. They are not captures of a real account.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Requirements](#requirements)
- [Installation](#installation)
- [Usage and shortcuts](#usage-and-shortcuts)
- [Configuration and themes](#configuration-and-themes)
- [Dynamic icon](#dynamic-icon)
- [Notifications and background mode](#notifications-and-background-mode)
- [Calls and video calls](#calls-and-video-calls)
- [Privacy and security](#privacy-and-security)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Architecture](#architecture)
- [Development and tests](#development-and-tests)
- [Roadmap](#roadmap)
- [FAQ](#faq)
- [Contributing, support and community](#contributing-support-and-community)
- [Legal notice](#legal-notice)

## Features

- **Glass window.** Frameless and transparent: the chat list and conversation become translucent sheets, so your
  compositor's blur and wallpaper show through.
- **Theme that follows you.** Thirteen colour tokens drive everything. Use the built-in violet palette, write your own
  `theme.json`, or import a Waybar/GTK `@define-color` palette (for example a Hyprland theme) and have the app update live
  when it changes.
- **Real calls.** Electron ships Chromium, so WebRTC works: voice and video calls, microphone, camera and screen sharing
  (through the PipeWire portal on Wayland).
- **Runs in the background.** Closing the window hides it; the process keeps running and raises native desktop notifications,
  grouped per conversation, suppressed while the window is in view. Incoming calls bring the window to the front.
- **Unread counter** in the window title and in a small file, ready for status bars.
- **Dynamic icon.** The launcher and notification icon is regenerated from the active accent colours.
- **Quiet UI.** Hides "download the app" promotional banners, draws its own loading logo, keeps visible keyboard focus and
  honours the system *reduce motion* setting.
- **Locked-down by default.** One trusted origin, sandboxed renderer, context isolation, deny-by-default permissions,
  no telemetry. See [Privacy and security](#privacy-and-security).
- **No runtime dependencies** beyond Electron itself.

## Screenshots

| | |
|---|---|
| ![Chat list and conversation, violet theme](docs/screenshots/chat-violet.png) | ![Chat list and conversation, ocean theme](docs/screenshots/chat-ocean.png) |
| Default violet theme | A custom "ocean" palette (see [theming](docs/theming.md)) |
| ![Emoji picker rendered as a glass panel](docs/screenshots/emoji-picker.png) | ![Incoming call notification](docs/screenshots/incoming-call.png) |
| Emoji picker | Incoming call (desktop notification drawn by the mock page) |
| ![Loading screen with the accent-coloured logo](docs/screenshots/loading.png) | ![Generated icon in three palettes](docs/screenshots/icons.png) |
| Loading screen with the accent logo | The generated icon follows the palette |

The images are produced by `npm run screenshots` from the mock page, with the real stylesheet injected, on a synthetic
gradient instead of a desktop wallpaper. Real blur comes from your compositor, so the actual look depends on its settings.

## How it works

1. Electron opens `https://web.whatsapp.com` in a frameless, transparent window with a dedicated, persistent session
   (`persist:wa`). Your login lives in that Electron profile, exactly as it would in a browser.
2. After each page load the app injects a stylesheet: theme variables (`--wg-*`), the bundled
   [glass stylesheet](assets/styles/glass.css), your optional `user.css`, and a few window tweaks. WhatsApp's own colour
   variables are remapped, and only stable selectors (`data-testid`, roles, ids) are used.
3. A small script runs in an isolated world to hide promotional banners and tag the sign-in card.
4. A sandboxed preload script replaces `window.Notification` with a bridge to the main process, which raises native
   notifications, and counts live `RTCPeerConnection`s so audio is not muted during a call.
5. Navigation is limited to the WhatsApp origin; everything else opens in your default browser or is blocked.

No WhatsApp protocol is implemented or modified. Details: [docs/architecture.md](docs/architecture.md).

## Requirements

| Component | Requirement |
|---|---|
| OS | Linux. Developed on Hyprland (Wayland); other Wayland compositors should work; X11 starts but is untested and has no blur-through |
| Node.js | 20 or newer (only to install Electron and run scripts) |
| Electron | `^34`, installed by `npm install` (or a system `electron` package, or `ELECTRON_BIN`) |
| Compositor | Blur for transparent windows enabled if you want the frosted look |
| Calls | PipeWire + `xdg-desktop-portal` (with your compositor's backend) for screen sharing; a microphone for voice calls and a camera for video calls |
| Notifications | A notification daemon on the session bus (mako, dunst, swaync, GNOME Shell, KDE...) |
| Font (optional) | [Inter](https://rsms.me/inter/) installed on the system; the stylesheet falls back to system fonts |

## Installation

### Run from a checkout (recommended for trying it out)

```sh
git clone https://github.com/RaulSalasSahuquillo/whatsapp-glass.git
cd whatsapp-glass
npm install        # downloads Electron into node_modules
npm start
```

On the first start, link your phone from **Settings > Linked devices** by scanning the QR code, as with any browser.

### Install for your user (launcher + desktop entry)

```sh
npm install
./scripts/install-local.sh
```

This copies the app to `~/.local/share/whatsapp-glass/app`, writes a launcher to `~/.local/bin/whatsapp-glass`, a desktop
entry and an icon. It uses no `sudo`, downloads nothing and does not modify any compositor configuration.
### Build a self-contained app

`./build.sh` lints, runs the tests and produces a runnable, self-contained application (the Electron runtime plus the app
code) in `dist/`: a directory with `./whatsapp-glass` and an `install.sh`, a `.tar.gz` and its SHA-256. Use `./build.sh --install`
to build and install it for your user in one step, and `./build.sh --help` for the options (`--electron-zip`, `--electron-dir`,
`--verify`, `--skip-tests`). It never downloads anything by itself: it uses `node_modules/electron` after `npm install`, or an
official `electron-v<major>.*-linux-x64.zip` you already have.

`./scripts/install-local.sh --uninstall` removes it again and keeps your session data. To use a system Electron, run
`ELECTRON_BIN=/usr/bin/electron ./scripts/install-local.sh`.

### Hyprland and Wayland

The app selects native Wayland (Ozone) automatically when `WAYLAND_DISPLAY` is set and enables the
`WebRTCPipeWireCapturer` feature for screen sharing. A typical Hyprland setup is described in
[docs/install-hyprland.md](docs/install-hyprland.md): autostart, blur, a window rule and a status-bar unread counter.

```ini
# hyprland.conf
exec-once = ~/.local/bin/whatsapp-glass --background
```

### Sandbox note (Ubuntu 23.10+ and derivatives)

Chromium's sandbox needs unprivileged user namespaces. Recent Ubuntu releases restrict them with AppArmor, so an Electron
binary inside your home directory may refuse to start with *"No usable sandbox"*. **Do not use `--no-sandbox`**: this app
renders a remote web app, and the sandbox is its main isolation boundary. Instead, grant `userns` to that one binary:

```sh
./scripts/apparmor-profile.sh                 # prints the profile for the detected Electron binary
sudo ./scripts/apparmor-profile.sh --install  # writes /etc/apparmor.d/whatsapp-glass and loads it
```

The profile is bound to the Electron path, so repeat it after moving or reinstalling Electron.
Background and alternatives: [docs/permissions-and-security.md](docs/permissions-and-security.md#chromium-sandbox-and-apparmor).

## Usage and shortcuts

```text
whatsapp-glass               open (or show the running instance)
whatsapp-glass --background  start hidden, only notifications
whatsapp-glass --show        show the window of a running instance
whatsapp-glass --quit        quit the running instance completely
```

A second launch never starts a second copy: it shows the window of the first one.

| Shortcut | Action |
|---|---|
| `Ctrl+W` | Hide the window (the app keeps running and notifying) |
| `Ctrl+Q` | Quit completely (asks for confirmation) |
| `F5` / `Ctrl+R` | Reload |
| `Ctrl` + `+` / `-` / `0` | Zoom in / out / reset (remembered) |
| `F11` | Toggle full screen |
| `Ctrl+Shift+I` | Developer tools, only with `WHATSAPP_GLASS_DEBUG=1` |

The window has no title bar: move and resize it with your compositor (on Hyprland, `Super` + drag).
Closing the window with the compositor also hides it instead of quitting.

## Configuration and themes

Configuration lives in `$XDG_CONFIG_HOME/whatsapp-glass/` (default `~/.config/whatsapp-glass/`), created by you when needed:

| File | Purpose |
|---|---|
| `theme.json` | Colour palette, and an optional external palette to import |
| `user.css` | Your own CSS, appended after everything else |

Both are watched: save the file and the open window restyles itself.

```json
{
  "colors": {
    "accent": "#3ec9b0",
    "accent2": "#6fd3ff",
    "on_accent": "#06201c",
    "glass": "rgba(8, 26, 32, 0.62)"
  }
}
```

Without any file the built-in dark violet palette is used. Tokens, defaults and the full recipe are in
[docs/theming.md](docs/theming.md).

**Optional Hyprland / Waybar integration.** If your desktop already keeps a palette in `@define-color` syntax (for example
`~/.config/hypr/themes/current/waybar.css`), point `theme.json` at it and it becomes the base palette, updating live:

```json
{ "source": "~/.config/hypr/themes/current/waybar.css" }
```

This is opt-in; nothing outside the app's own config directory is read unless you ask for it.

Environment variables (all optional):

| Variable | Meaning |
|---|---|
| `WHATSAPP_GLASS_DATA` | Electron profile directory (default `$XDG_DATA_HOME/whatsapp-glass/data`); handy to run a second, throw-away profile |
| `WHATSAPP_GLASS_CONFIG` | Config directory (default `$XDG_CONFIG_HOME/whatsapp-glass`) |
| `WHATSAPP_GLASS_THEME_FILE` | Use this file instead of `theme.json`; `.json`, or `.css` with `@define-color` lines |
| `WHATSAPP_GLASS_UNREAD` | Where to write the unread count (default `$XDG_RUNTIME_DIR/whatsapp-glass.unread`) |
| `WHATSAPP_GLASS_NO_ICON` | Set to anything to stop exporting the generated icon to `~/.local/share/icons` |
| `WHATSAPP_GLASS_DEBUG` | `1` enables logging and developer tools |
| `WHATSAPP_GLASS_SELFTEST` | Developer self-tests, see [docs/development.md](docs/development.md) |

## Dynamic icon

On start and whenever the theme changes, the app renders a glass tile coloured from `accent`, `accent2` and `glass`, and
writes it as `~/.local/share/icons/hicolor/scalable/apps/whatsapp-glass.svg` (plus a 256 px PNG). The window and
notifications use it immediately; launchers pick it up after their icon cache refreshes. Set `WHATSAPP_GLASS_NO_ICON=1`
to keep your icon theme untouched. The glyph is a WhatsApp-style speech bubble: see the trademark remark in the
[legal notice](#legal-notice).

## Notifications and background mode

- Closing the window hides it. The first time, a notification explains how to quit completely.
- Message notifications are grouped per conversation (a newer one replaces the older one) and are **not** shown while the
  window is visible and focused. Clicking one shows the window and opens the chat.
- An incoming call is recognised from the text of WhatsApp's own notification (English and Spanish wording), raises a
  critical notification and brings the window forward. If WhatsApp changes that text, a call shows up as a normal message.
- Page audio is muted while the window is unfocused (your notification daemon plays the alert sound), except during a call.
  This can be turned off by setting `"muteInBackground": false` in `settings.json` inside the data directory.
- The unread count is shown as `(3) WhatsApp Glass` in the title and written to `$XDG_RUNTIME_DIR/whatsapp-glass.unread`.
- Downloads go to your Downloads folder with a non-clobbering name and a notification.

## Calls and video calls

Calls run inside Chromium's WebRTC stack, so no extra software is needed beyond the usual desktop plumbing:

- **Permissions.** Microphone, camera and screen capture are granted only to `https://web.whatsapp.com`, never to any other
  origin or frame. Hardware pickers (USB, HID, serial, Bluetooth) are never offered.
- **PipeWire.** Camera and screen capture go through PipeWire. Make sure `pipewire`, `wireplumber` and a matching
  `xdg-desktop-portal-*` backend (for example `xdg-desktop-portal-hyprland`) are running.
- **Camera.** WhatsApp Web asks for a camera when you start or answer a video call; without one, use a voice call.
- **Screen sharing.** The app lists screens and windows itself when more than one source is available; on Wayland your
  portal may show its own picker too.
- **Test coverage.** `npm run test:e2e` runs a WebRTC loopback (fake devices, audio and video both decode). Calls with real
  contacts, and screen sharing with a real person, have not been verified by the maintainers, so reports are welcome.

## Privacy and security

- No telemetry, analytics, crash reporting or update checks. The app talks to WhatsApp's servers (through the web page)
  and nothing else.
- No credentials are stored by this project. The session lives in the Electron profile directory (mode `0700`).
- Renderer sandbox and context isolation are on, `nodeIntegration` is off, `webSecurity` is on.
- Permissions are denied unless the request comes from the WhatsApp origin and is on a short allow-list.
- Navigation to other origins is blocked; only `https:`, `tel:` and `mailto:` links are handed to your desktop.

Threat model, hardening choices and how to report a vulnerability: [SECURITY.md](SECURITY.md) and
[docs/permissions-and-security.md](docs/permissions-and-security.md).

## Known limitations

- **Unofficial and fragile by nature.** WhatsApp Web changes its markup without notice. The stylesheet uses stable selectors
  and is defensive, but a WhatsApp update can break parts of the styling until it is adjusted.
- **No title bar.** Move and resize through the compositor. On Wayland the compositor decides window position, so the saved
  position is only partly honoured.
- **Wayland show/hide quirks.** A window created hidden and never shown may not map with a plain `show()`; the app works
  around it with a short show/hide/show sequence (about two seconds the first time), and retries once if focus does not arrive.
  This was observed on Hyprland; other compositors are untested.
- **Dark-only styling.** The glass stylesheet assumes a dark palette. A light palette is possible but not designed for.
- **Electron is not updated for you.** Chromium security fixes arrive with new Electron versions: run `npm update electron`
  (or update your system package) regularly. Electron supports only recent major versions, so `^34` will need a bump (see
  the [roadmap](#roadmap)).
- **Memory.** Chromium is heavy: roughly 450 MB at the sign-in screen when hidden (one measurement); expect more when signed in.
- **Call detection** depends on WhatsApp's notification wording (see above).
- **X11** is untested, and X11 compositors do not blur behind a transparent window the same way.

## Troubleshooting

Quick answers; the long version is in [docs/troubleshooting.md](docs/troubleshooting.md).

| Symptom | What to check |
|---|---|
| "No usable sandbox" / aborts on start | Ubuntu AppArmor user-namespace restriction: use the [AppArmor profile](#sandbox-note-ubuntu-2310-and-derivatives); do not use `--no-sandbox` |
| Window is opaque, not glassy | Enable blur in your compositor; check that your theme `glass` token has an alpha below 1; check `user.css` |
| Colours do not follow my theme | Validate the JSON; invalid colours are ignored silently (run with `WHATSAPP_GLASS_DEBUG=1`) |
| No notifications | Is a notification daemon running? Is the window hidden or unfocused (notifications are skipped when it is in view)? |
| No microphone/camera/screen share | Is PipeWire running? Is a portal backend installed? Check `WHATSAPP_GLASS_DEBUG=1` output for `permission ... DENIED` |
| Window does not come back after `--show` | Retry once; see the Wayland quirk above; try `whatsapp-glass --quit` and start again |
| Need to relink the phone | Remove the data directory (`~/.local/share/whatsapp-glass/data`) while the app is not running, then start it |

## Architecture

```text
src/
  main.js              wiring and process lifecycle
  window.js            window, shortcuts, show/hide, zoom, muting, quit
  styling.js           stylesheet and script injection, live reload on theme changes
  theme.js             colour tokens, validation, theme.json and @define-color loading
  style.js             stylesheet composition (pure)
  icon.js / app-icon.js  themed icon (SVG, pure) and its export
  notifications.js     native notifications over IPC;  notification-rules.js: call detection (pure)
  permissions.js       session permission handlers, screen-share picker
  policy.js            origin / permission / URL decisions (pure)
  navigation.js        navigation guards, external links
  downloads.js         download destination and notice
  unread.js, settings.js, config.js
  preload.js           sandboxed bridge: Notification shim, call counting
  selftest.js          developer self-tests (WebRTC loopback, notifications, mock page)
assets/styles/glass.css, window.css   the stylesheet
assets/scripts/hide-promos.js         page script (isolated world)
assets/icons/                         default icon
docs/mockup/index.html                fictional WhatsApp Web mock used for screenshots and tests
scripts/                              installer, AppArmor helper, screenshots, icons, lint, link check
tests/                                node:test suites (no dependencies)
```

More in [docs/architecture.md](docs/architecture.md).

## Development and tests

```sh
npm install
npm start              # run
npm test               # unit tests (node:test, no dependencies)
npm run lint           # node --check on every script
npm run check:links    # verify relative links in Markdown
npm run test:e2e       # Electron self-tests; needs a display (xvfb-run -a npm run test:e2e)
npm run screenshots    # regenerate docs/screenshots from the mock page
```

Guide: [docs/development.md](docs/development.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## Roadmap

- Move to a currently supported Electron major and keep it current (Dependabot is configured).
- Verify and document X11 and other Wayland compositors (Sway, KDE, GNOME).
- AppImage / Flatpak packaging with a proper sandbox story.
- Optional tray icon with the unread count.
- Light-palette support in the stylesheet.
- Localised interface strings for the few native dialogs.
- Run the WebRTC self-test in CI with Xvfb.

Ideas and votes belong in [issues](https://github.com/RaulSalasSahuquillo/whatsapp-glass/issues).

## FAQ

**Is this safe? Will my account be banned?**
It only loads the official web client in a different window and restyles it; it does not automate, scrape or alter
WhatsApp's protocol. Nobody can promise how WhatsApp treats third-party wrappers, though; you are responsible for complying
with [WhatsApp's terms](https://www.whatsapp.com/legal/terms-of-service).

**Does it read my messages?**
The stylesheet and the hide script operate on the page's structure and do not read, log or transmit message content. The
notification bridge forwards the title, body and icon of each notification from the page to your own desktop. Nothing
leaves your machine except what WhatsApp Web itself sends.

**Why Electron instead of a lighter web view?**
Distribution web views often ship without WebRTC, so calls do not work. Electron bundles a full Chromium.

**Can I use my own colours, or ignore Hyprland entirely?**
Yes. [Theming](docs/theming.md) works with a plain `theme.json`; the Hyprland/Waybar palette import is optional.

**Does it work on X11, GNOME or KDE?**
It should start, but only Hyprland on Wayland has been exercised. Reports are welcome.

**How do I update?**
`git pull && npm install && ./scripts/install-local.sh`. Update Electron regularly.

**How do I remove my data?**
Quit the app and delete `~/.local/share/whatsapp-glass/data` (the Electron profile, including your session) and, if you
wish, `~/.config/whatsapp-glass`.

## Contributing, support and community

- [CONTRIBUTING.md](CONTRIBUTING.md): workflow, code style, tests.
- [SUPPORT.md](SUPPORT.md): where to ask questions and what to include in a report.
- [SECURITY.md](SECURITY.md): report vulnerabilities privately.
- [ACCESSIBILITY.md](ACCESSIBILITY.md): accessibility statement and how to report barriers.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md): Contributor Covenant 2.1.
- [CHANGELOG.md](CHANGELOG.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Please never paste real chats, phone numbers, contact names, QR codes or screenshots of your conversations into an issue.

## Legal notice

WhatsApp Glass is an independent, community project. It is **not** affiliated with, authorised, maintained, sponsored or
endorsed by WhatsApp LLC, Meta Platforms, Inc. or any of their affiliates. "WhatsApp" and its logo are trademarks of their
respective owners; they are used here only to describe what the software interoperates with.

The software loads the official WhatsApp Web service (`https://web.whatsapp.com`) unmodified and applies local, cosmetic
changes to how it is displayed. It does not implement, reverse-engineer or alter the WhatsApp protocol, does not
automate messaging, and does not circumvent any security or access control. It contains no WhatsApp source code or assets
other than a speech-bubble glyph used for icons (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).

You are responsible for using it in accordance with the
[WhatsApp Terms of Service](https://www.whatsapp.com/legal/terms-of-service) and applicable law. The software is provided
"as is", without warranty of any kind (see [LICENSE](LICENSE)).

## License

[MIT](LICENSE) &copy; 2026 Raúl Salas Sahuquillo.
