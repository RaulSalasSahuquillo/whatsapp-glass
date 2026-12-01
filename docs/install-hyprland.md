# Installing and integrating on Hyprland (Wayland)

WhatsApp Glass was developed on Hyprland, but nothing here is required: the app also runs without any of these tweaks.
Hyprland's configuration syntax changes between releases, so the snippets below are minimal and you should check the
[Hyprland wiki](https://wiki.hypr.land/) for your version.

## 1. Install

```sh
git clone https://github.com/RaulSalasSahuquillo/whatsapp-glass.git
cd whatsapp-glass
npm install
./scripts/install-local.sh
```

This creates `~/.local/bin/whatsapp-glass`, a desktop entry and an icon. Make sure `~/.local/bin` is on your `PATH`.

If Electron refuses to start with a sandbox error, see
[permissions-and-security.md](permissions-and-security.md#chromium-sandbox-and-apparmor).

## 2. Wayland and Ozone

The app enables native Wayland automatically when `WAYLAND_DISPLAY` is set. The launcher also passes
`--ozone-platform=wayland --enable-features=WaylandWindowDecorations,WebRTCPipeWireCapturer`; the second flag is what lets
screen sharing and cameras go through PipeWire. To force X11 (XWayland): `whatsapp-glass --ozone-platform=x11`.

## 3. Autostart in the background

```ini
# hyprland.conf
exec-once = ~/.local/bin/whatsapp-glass --background
```

`--background` creates the window hidden; you still get notifications. Show it with `whatsapp-glass` (a second launch shows
the running instance) or bind a key:

```ini
bind = SUPER, W, exec, ~/.local/bin/whatsapp-glass --show
```

Quit completely with `whatsapp-glass --quit`.

## 4. Blur and transparency

The window is transparent and frameless; the frosted look comes from Hyprland's blur:

```ini
decoration {
    blur {
        enabled = true
        size = 8
        passes = 2
    }
}
```

Hyprland blurs translucent windows when blur is enabled. If you want per-window control (opacity, blur, rounding), use a
window rule that matches the class `whatsapp-glass`. The rule syntax differs across Hyprland versions, so look up
"window rules" for yours. The app sets its own window class (`whatsapp-glass`) and rounds its corners (18 px) in the page.

Moving and resizing use the usual compositor binds (for example `bindm = SUPER, mouse:272, movewindow`).

## 5. Use your Hyprland / Waybar palette (optional)

If your setup keeps a palette in `@define-color` syntax, for instance a "current theme" directory updated by a theme
switcher, let the app follow it:

`~/.config/whatsapp-glass/theme.json`

```json
{ "source": "~/.config/hypr/themes/current/waybar.css" }
```

The names the app reads are `glass`, `elevated`, `hairline`, `hover`, `pressed`, `text`, `text2`, `text3`, `accent`,
`accent2`, `on_accent`, `success` and `danger` (see [theming.md](theming.md)). When the file changes (including a symlink being
re-pointed), the window and icon update live. If your palette uses other names, copy the values into `colors` instead.

## 6. Unread counter in Waybar

The app writes the unread count to `$XDG_RUNTIME_DIR/whatsapp-glass.unread` and shows it in the window title. A Waybar
custom module can poll the file:

```jsonc
"custom/whatsapp": {
    "exec": "n=$(cat \"$XDG_RUNTIME_DIR/whatsapp-glass.unread\" 2>/dev/null || echo 0); [ \"$n\" -gt 0 ] && echo \"WA $n\"",
    "interval": 5,
    "on-click": "~/.local/bin/whatsapp-glass --show"
}
```

## 7. Notifications

Notifications go through the freedesktop notification service, so mako, dunst, swaync or similar must be running.
Incoming calls use the *critical* urgency; configure your daemon to keep those until dismissed if you like.

## 8. Calls and screen sharing

You need `pipewire`, `wireplumber` and `xdg-desktop-portal` with the Hyprland backend (`xdg-desktop-portal-hyprland`).
Start the portals from your session (most distributions do this through user services). See also
[troubleshooting.md](troubleshooting.md#calls-and-media).

## Known Wayland quirks

- A window created hidden (`--background`) and then shown for the first time may not map with a plain `show()`. The app
  therefore does show, pause, hide, pause, show on the first reveal (about two seconds). Observed on Hyprland only.
- After hiding, `show()` can occasionally fail to take focus; the app retries once after 1.5 s. With "focus follows mouse"
  this can flicker.
- The compositor decides window position, so the saved position is only partly restored.
