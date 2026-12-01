# Permissions and security

The app wraps a remote web application. The trust model is deliberately narrow; this page lists every decision and where
it is implemented. To report a vulnerability, follow [../SECURITY.md](../SECURITY.md).

## Trusted origin

`https://web.whatsapp.com` is the only origin that may load in the window, receive permissions or send IPC messages.
`isTrustedOrigin` (`src/policy.js`) compares the parsed `URL.origin` exactly: `http://`, sub-domains, look-alike hosts such as
`web.whatsapp.com.example` and URLs containing the host in their path are all rejected (unit-tested).

## Permissions

`src/permissions.js` installs three handlers on the session:

| Handler | Behaviour |
|---|---|
| Permission **request** | Granted only if the permission is on the allow-list **and** the requesting frame is the trusted origin **and**, for sub-frames, the top-level page is too |
| Permission **check** | Same test for synchronous checks (`navigator.permissions.query`, etc.) |
| Device permission (USB, HID, serial, Bluetooth) | Always denied |

Allow-list: `media` (camera and microphone), `mediaKeySystem` (DRM), `notifications`, `clipboard-sanitized-write`,
`display-capture`, `fullscreen`, `persistent-storage`. Everything else (geolocation, clipboard read, MIDI, idle detection,
openExternal, ...) is denied.

Screen sharing goes through `setDisplayMediaRequestHandler`: the origin is verified, then the user picks a source in a dialog
(or the Wayland portal picker appears). The self-test `webrtc` mode checks that a foreign origin sharing the same session is
denied camera, microphone, geolocation and clipboard read.

## Navigation

- `setWindowOpenHandler` denies every new window; allowed URLs are opened in the desktop browser.
- `will-navigate` and `will-redirect` block any URL outside the trusted origin and hand allowed ones to the desktop.
- `will-attach-webview` is always prevented.
- Only `https:`, `tel:` and `mailto:` URLs reach `shell.openExternal`. `http:`, `file:`, `javascript:`, `data:` and custom
  schemes are dropped with a log line.

## Renderer hardening

`contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`,
`allowRunningInsecureContent: false`, `spellcheck: false`, DevTools only with `WHATSAPP_GLASS_DEBUG=1`. The user agent is
the genuine Chromium one minus the `Electron/x` and application tokens.

The preload script (`src/preload.js`) runs sandboxed and only on the WhatsApp origin. It exposes a four-function bridge
(`notify`, `close`, `calls`, `subscribe`). The main process re-checks `event.senderFrame.url` on every IPC message and
coerces payload fields (types, lengths, call counts clamped to 0..20, icons only as `data:image/` URLs below 300 kB).

## Injected code

- CSS colours come from files you control, but they are still validated (`isValidColor`): hex or simple `rgb()/rgba()`
  only, so a value like `red; } body { display: none` cannot break out of a declaration.
- `hide-promos.js` runs in an isolated world (id 999) with access to the DOM but not to the page's JavaScript objects.
- `user.css` is injected as written; treat it as code.

## Files

- The data directory is created with mode `0700`; settings are written atomically with mode `0600`.
- Downloads are saved to the Downloads folder using only the base name of the suggested file name, control characters
  replaced, and ` (1)`, ` (2)`... appended instead of overwriting.
- The generated icon is written only below `$XDG_DATA_HOME/icons/hicolor`; set `WHATSAPP_GLASS_NO_ICON=1` to disable.

## Network and telemetry

The app makes no requests of its own. There is no analytics, crash upload, update check or remote configuration. Electron's
and Chromium's built-in services that need Google API keys are not configured. All traffic is the WhatsApp Web page's own.

## Chromium sandbox and AppArmor

Chromium's sandbox uses user namespaces (or a SUID helper). Ubuntu 23.10+ and derivatives restrict unprivileged user
namespaces for unconfined programs with AppArmor (`kernel.apparmor_restrict_unprivileged_userns`). An Electron binary in
your home directory (for example `node_modules/electron/dist/electron`) is then killed at start with messages such as
"No usable sandbox" or "SUID sandbox helper binary was found, but is not configured correctly".

Options, best first:

1. **Grant `userns` to this Electron binary only** with an AppArmor profile (recommended). Generate it with:

   ```sh
   ./scripts/apparmor-profile.sh                  # print
   sudo ./scripts/apparmor-profile.sh --install   # write /etc/apparmor.d/whatsapp-glass and load it
   sudo ./scripts/apparmor-profile.sh --remove    # undo
   ```

   The profile is `flags=(unconfined)` plus `userns,`: it does not confine the app, it only lets that one binary create user
   namespaces. It is bound to the absolute path of Electron, so redo it after moving or reinstalling Electron. An example
   lives in [`contrib/apparmor/whatsapp-glass.example`](../contrib/apparmor/whatsapp-glass.example).
2. **Use a distribution-packaged Electron** that already ships a profile or runs through the SUID helper.
3. **SUID helper**: `sudo chown root node_modules/electron/dist/chrome-sandbox && sudo chmod 4755 ...`. This runs a setuid
   binary from your home directory; prefer option 1.
4. **Never `--no-sandbox`.** It disables the main defence against a compromised renderer. This is unsupported.

The scripts in this repository never call `sudo` themselves; `--install` simply requires that you run it as root.

## Keeping Electron current

Electron bundles Chromium and only supports its latest few major versions. Dependabot is configured for npm, but you must
rebuild or reinstall to benefit. If you use `install-local.sh`, re-run it after `npm update electron`.

## What is not protected

- The session profile is stored unencrypted in your data directory: use disk encryption and screen lock.
- Anyone who can edit your config directory or the app files can change what is injected.
- Messages are protected end-to-end by WhatsApp between devices; this app sees them in the page like any browser would.
- This is not a hardened browser: if you open untrusted links they open in your default browser, not here.
