# Theming

The whole look is controlled by **13 colour tokens**. They become CSS variables (`--wg-*`) on `:root`, and the bundled
stylesheet derives everything else from them (cards, accents, soft highlights, the icon).

## Tokens

| Token | CSS variable | Default | Used for |
|---|---|---|---|
| `glass` | `--wg-glass` | `rgba(22, 21, 28, 0.62)` | Base window tint; start-up screens; icon shadow tones |
| `elevated` | `--wg-elevated` | `rgba(41, 39, 55, 0.72)` | Cards, bubbles, dialogs, panels |
| `hairline` | `--wg-hairline` | `rgba(255, 255, 255, 0.08)` | 1 px separators and borders |
| `hover` | `--wg-hover` | `rgba(255, 255, 255, 0.08)` | Hover background |
| `pressed` | `--wg-pressed` | `rgba(255, 255, 255, 0.14)` | Pressed background |
| `text` | `--wg-text` | `#e9e8f2` | Primary text |
| `text2` | `--wg-text2` | `rgba(233, 232, 242, 0.62)` | Secondary text (the stylesheet lifts it to 80 % of `text` for legibility) |
| `text3` | `--wg-text3` | `rgba(233, 232, 242, 0.38)` | Tertiary text (lifted to 62 % of `text`) |
| `accent` | `--wg-accent` | `#a59cd2` | Unread badges, sent bubbles, focus ring, links, loading logo, icon |
| `accent2` | `--wg-accent2` | `#c99dcb` | Secondary glow, icon gradient |
| `on_accent` | `--wg-on-accent` | `#16151c` | Text on top of `accent` |
| `success` | `--wg-success` | `#94d072` | Positive states |
| `danger` | `--wg-danger` | `#f57697` | Destructive / error states |

Allowed value formats: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb(...)` and `rgba(...)` (digits, spaces, commas, dots,
percent signs and slashes). Anything else is ignored, because every value ends up inside injected CSS.

## Where configuration comes from

Highest priority last:

1. Built-in defaults.
2. An imported palette (`"source"` in `theme.json`, or a `.css` file given in `WHATSAPP_GLASS_THEME_FILE`).
3. `colors` in `theme.json`.

The file used is `$WHATSAPP_GLASS_THEME_FILE` if set, otherwise `$XDG_CONFIG_HOME/whatsapp-glass/theme.json`
(`~/.config/whatsapp-glass/theme.json`). A missing or broken file simply means defaults.

## Writing your own palette

`~/.config/whatsapp-glass/theme.json`:

```json
{
  "colors": {
    "glass": "rgba(8, 26, 32, 0.62)",
    "elevated": "rgba(16, 48, 58, 0.72)",
    "text": "#e4f3f1",
    "text2": "rgba(228, 243, 241, 0.62)",
    "text3": "rgba(228, 243, 241, 0.38)",
    "accent": "#3ec9b0",
    "accent2": "#6fd3ff",
    "on_accent": "#06201c"
  }
}
```

Only list the tokens you want to change. Save the file: the open window restyles itself within a second, and the icon is
regenerated. Tips:

- Keep `glass` and `elevated` translucent (alpha 0.5 to 0.8) for the frosted look; raise alpha for more contrast.
- Pick `on_accent` so text on `accent` reaches at least 4.5:1 contrast.
- The screenshots in the README use `violet` (default), `ocean` (above) and `amber`; their definitions are in
  [`scripts/generate-screenshots.js`](../scripts/generate-screenshots.js).

## Importing a Waybar / GTK palette (optional, for example Hyprland)

If your desktop keeps colours in CSS `@define-color` syntax, import them instead of duplicating them:

```json
{
  "source": "~/.config/hypr/themes/current/waybar.css",
  "colors": { "accent": "#ff8800" }
}
```

The imported file may contain any number of lines such as

```css
@define-color accent   #a59cd2;
@define-color glass    rgba(22, 21, 28, 0.62);
@define-color on_accent #16151c;
```

Only lines whose name matches a token above and whose value passes the colour check are used; everything else is ignored.
The importer follows symlinks (a "current theme" directory that is re-pointed on theme switch is handled) and watches the
file's directory and its parent, so switching themes updates the app live. `~` is expanded. Nothing is read from outside
the app's config directory unless you set `source` (or `WHATSAPP_GLASS_THEME_FILE`).

You can also point straight at a CSS palette without a JSON wrapper:

```sh
WHATSAPP_GLASS_THEME_FILE=~/.config/hypr/themes/current/waybar.css whatsapp-glass
```

## Your own CSS: `user.css`

`~/.config/whatsapp-glass/user.css` is appended after the stylesheet, so it wins on equal specificity. Examples:

```css
/* bigger chat text */
[data-testid="msg-container"] { font-size: 15.5px !important; }

/* stronger focus ring */
:focus-visible { outline: 3px solid var(--wg-accent) !important; }

/* opaque side panel for better contrast */
#side, [data-testid="drawer-left"] { background: var(--wg-elevated) !important; }
```

Use `WHATSAPP_GLASS_DEBUG=1` and the developer tools (`Ctrl+Shift+I`) to inspect WhatsApp's DOM. Prefer `data-testid`,
roles and ids over generated class names, which change without notice. CSS from untrusted sources can restyle and mislead
the page, so only use snippets you understand.

## Blur

The window is transparent; blur is done by the compositor. In Hyprland, enable `decoration:blur:enabled` and tune
`size` / `passes`; see [install-hyprland.md](install-hyprland.md). The stylesheet intentionally disables CSS
`backdrop-filter` because it misbehaves in transparent windows.

## Light themes

The stylesheet is written for dark palettes (white-ish hairlines, dark shadows). A light palette is possible by overriding
tokens and adding rules in `user.css`, but it is not a supported configuration yet.
