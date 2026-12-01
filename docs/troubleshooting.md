# Troubleshooting

First step for any problem: run the app from a terminal with logging on.

```sh
WHATSAPP_GLASS_DEBUG=1 whatsapp-glass
```

Lines prefixed `[wg]` explain permission decisions, notification routing, blocked navigation and style reloads. Remove
personal data before sharing logs.

## Start-up

**"No usable sandbox" / "The SUID sandbox helper binary was found, but is not configured correctly" / immediate abort.**
Your system restricts unprivileged user namespaces (Ubuntu 23.10+ AppArmor). Install the narrow AppArmor profile:
`sudo ./scripts/apparmor-profile.sh --install`. Do not use `--no-sandbox`. Details in
[permissions-and-security.md](permissions-and-security.md#chromium-sandbox-and-apparmor).

**`Electron not found` when installing.** Run `npm install`, or set `ELECTRON_BIN=/path/to/electron`.

**Nothing happens when I launch it a second time.** By design: a second launch shows the window of the running instance.
If the first instance is stuck, run `whatsapp-glass --quit`, or kill the `electron` process that has the app directory in its
command line.

**The window is not visible after `--background` then `--show`.** The first reveal takes about two seconds (a show/hide/show
workaround for Wayland). If it still does not appear, run `whatsapp-glass --show` once more.

**Black or flickering window.** Try `--disable-gpu` to rule out a graphics-driver issue, and check whether another Chromium
app has the same problem.

## Appearance

**The window is opaque instead of glassy.** Blur must be enabled in the compositor, and the window must be translucent:
check your `glass` and `elevated` alpha values (below 1). Remove `user.css` to rule it out.

**My theme is ignored.** Check the file location (`~/.config/whatsapp-glass/theme.json`, or the path in
`WHATSAPP_GLASS_THEME_FILE`), that it is valid JSON, and that colours use `#rrggbb[aa]` or `rgb()/rgba()`. Invalid colours are
skipped silently. In an imported `@define-color` file the names must be the token names (`accent`, `text`, ...).

**Parts of the UI still look like stock WhatsApp.** WhatsApp changed its markup. Open an issue (without personal data) and,
if you can, DevTools output for the element; or patch it temporarily in `user.css` using `data-testid`, role or ARIA selectors.

**Text is hard to read.** Use a darker, less transparent palette or a calmer wallpaper; see
[../ACCESSIBILITY.md](../ACCESSIBILITY.md).

**Inter font is missing.** It is only referenced; install your distribution's `inter` font package or ignore it.

## Notifications

**No notifications.** Is a notification daemon running on the session bus? (`notify-send test`.) Messages are not announced
while the window is visible and focused: hide it with `Ctrl+W` and try again. Check whether notifications are enabled in
WhatsApp's own settings.

**Notifications have the wrong icon.** The icon is regenerated from your theme and written to
`~/.local/share/icons/hicolor`; some daemons cache icons until restart.

**An incoming call is shown as a normal message.** Calls are recognised from the notification text (English/Spanish). If
your WhatsApp language differs, the call is treated as a message. Open an issue with the (anonymised) notification wording.

**There is no sound for messages.** By design the page audio is muted while the window is unfocused and your notification
daemon provides the sound. Set `"muteInBackground": false` in `settings.json` in the data directory to disable muting
(quit the app first, since it rewrites the file).

## Calls and media

**Microphone or camera does not work.** Look for `permission media granted/DENIED` in the log. Make sure PipeWire and
WirePlumber run (`wpctl status`) and that the device is visible there. Browsers' per-site settings do not apply; the
permission is decided by the app.

**Video call does not start.** WhatsApp Web may require a camera. Try a voice call, or check the camera in another app.

**Screen sharing shows nothing or fails.** You need `xdg-desktop-portal` plus the backend for your compositor (for example
`xdg-desktop-portal-hyprland`), and the `WebRTCPipeWireCapturer` feature (passed by the launcher and enabled by default when
the app picks Wayland). Restart the portals after installing them.

**Echo or no audio in calls.** Check input and output devices in your sound settings; WebRTC uses the default devices.

## Sessions and data

**I have to scan the QR code again.** The session lives in the Electron profile
(`~/.local/share/whatsapp-glass/data` by default). A different `WHATSAPP_GLASS_DATA`, a deleted data directory, or WhatsApp
unlinking the device will require linking again. Note that a different engine or profile means a different session.

**Reset everything.** Quit the app, delete the data directory and (optionally) the config directory.

## Still stuck?

Open an issue with the *Bug report* form (see [../SUPPORT.md](../SUPPORT.md)). Do not include chats, phone numbers or QR codes.
