# Accessibility statement

WhatsApp Glass restyles the official WhatsApp Web and adds a thin desktop shell around it. This page says plainly what
the project does for accessibility, what it inherits from WhatsApp Web, and what is still missing. It is a statement of
intent and current state, not a conformance claim: the project has **not** been formally audited against WCAG.

## What is done on purpose

- **Visible keyboard focus.** The stylesheet draws a 2 px accent-coloured focus ring with an offset on interactive
  elements (`:focus-visible`), instead of WhatsApp's thinner default.
- **Raised secondary text contrast.** The secondary and tertiary text tokens are lifted to 80 % and 62 % of the main text
  colour (rather than the dimmer defaults of the theme) so that timestamps and previews stay legible on glass.
- **Reduced motion.** Entry and hover animations are only enabled inside `@media (prefers-reduced-motion: no-preference)`.
  With reduce-motion on (for example through your desktop settings, which Chromium reads), they are off. The start-up and
  loading screens never animate.
- **Zoom.** `Ctrl` + `+` / `-` / `0` scales the interface from 50 % to 300 % and the choice is remembered. Chromium's text
  scaling and your system font settings are respected.
- **Keyboard operation of the shell.** Hide, quit, reload, zoom and full screen all have shortcuts (see the
  [README](README.md#usage-and-shortcuts)). Native confirmation dialogs are standard toolkit dialogs.
- **Colours are yours.** All colours come from a theme file you control, so you can build a higher-contrast palette
  ([theming guide](docs/theming.md)), and `user.css` can override anything.
- **No flashing content** is added by this project.

## What is inherited from WhatsApp Web

The chat list, conversation, dialogs, menus, emoji picker, labels and the accessibility tree belong to WhatsApp Web.
Chromium exposes them to assistive technology, but we cannot fix their structure. In particular:

- **Screen readers.** On Linux, Chromium publishes its accessibility tree over AT-SPI when it detects an assistive
  technology such as Orca (you can force it with `--force-renderer-accessibility`). How well WhatsApp Web reads out is
  decided by WhatsApp's markup. The maintainers have **not** tested this app with Orca or other screen readers; reports
  are very welcome.
- **WhatsApp's own keyboard shortcuts** are those of the web client.
- **Language and text direction** follow the WhatsApp account and browser settings.

## Known limitations

- **Frameless window.** There is no title bar or window buttons. Moving, resizing, minimising and maximising depend on
  your compositor's keybindings. This can be hard if you rely on pointer-only window controls.
- **Transparency affects contrast.** With a busy or light wallpaper behind a translucent window, contrast can drop below
  comfortable levels. Use a darker `glass` / `elevated` alpha (closer to 1), or a calmer wallpaper.
- **Reduced focus indication in text fields.** To avoid a double ring, the stylesheet removes the outline from the message
  box, search input and other text fields; there the caret and the field's own fill are the indicators.
- **Custom themes are not checked.** A palette that fails contrast requirements is accepted as-is.
- **Light palettes** are not designed for; the stylesheet assumes a dark palette.
- **Contrast has not been measured** for the default violet palette across all states.
- **Notifications** use your desktop's notification service, so their accessibility depends on it.
- **Colour-only cues.** Some WhatsApp indicators (for example read ticks) are colour-based; the accent mapping keeps them
  distinguishable but does not add a non-colour alternative.

## Preferences you can use today

| Need | What to do |
|---|---|
| Larger interface | `Ctrl` + `+`; or a theme/`user.css` font-size override |
| More contrast | A `theme.json` with higher alpha for `glass` / `elevated`, brighter `text`, stronger `hairline` |
| Less motion | Enable reduce-motion in your desktop environment |
| No sound while unfocused | Default; see `muteInBackground` in the README |
| Different focus colour | `:focus-visible { outline-color: ... !important }` in `user.css` |

## Feedback

If something is hard or impossible to use, please tell us:

- Open an issue titled "Accessibility: ..." with the *Bug report* form. Describe the task, your assistive technology and
  desktop, and what happened. Never include real chat content or personal data.
- If you prefer not to use a public issue, follow the private route in [SECURITY.md](SECURITY.md) and say that it is an
  accessibility report, or write to `raulsalassahuquillo.dev@gmail.com`.

Accessibility fixes in the stylesheet or shell are treated as bugs, not as feature requests, and pull requests are welcome.
