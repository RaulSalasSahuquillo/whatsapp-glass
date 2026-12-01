# Third-party notices

WhatsApp Glass itself is released under the [MIT license](LICENSE). It builds on the following projects and resources.

## Software

| Component | Role | License | Distributed here? |
|---|---|---|---|
| [Electron](https://www.electronjs.org/) | Application runtime (declared as a `devDependency`, installed by `npm install`) | MIT | No. It is downloaded by npm on your machine; its own `LICENSE` and `LICENSES.chromium.html` ship with it |
| [Chromium](https://www.chromium.org/) and its dependencies | Embedded in Electron | BSD-3-Clause and others (see `LICENSES.chromium.html` inside Electron) | No |
| Node.js | Runs the scripts and tests | MIT | No |

The repository has no runtime `dependencies` and no bundled third-party source code.

## Fonts

[Inter](https://rsms.me/inter/) (SIL Open Font License 1.1) is **referenced** by the stylesheet through the CSS
`font-family` list. It is not included in this repository; if it is not installed on your system, the browser falls back to
the system UI font.

## Icons and artwork

- The application icon, the mock page and all screenshots were created for this project (MIT, same license as the code).
  The screenshots show fictional people and messages.
- The icon and the custom loading logo use a speech-bubble-with-handset glyph drawn after the WhatsApp mark. The WhatsApp name and
  logo are trademarks of WhatsApp LLC / Meta Platforms, Inc. and are **not** licensed under this project's MIT license.
  They appear only to indicate what the software works with. If you fork or redistribute this project under a different name,
  consider replacing the glyph (`src/icon.js`, `assets/styles/glass.css`, `assets/icons/`).

## Trademarks

WhatsApp is a trademark of WhatsApp LLC. Meta is a trademark of Meta Platforms, Inc. Linux is a trademark of Linus Torvalds.
Hyprland, Waybar, Ubuntu, GNOME, KDE and other names mentioned belong to their respective owners. No affiliation or
endorsement is implied.
