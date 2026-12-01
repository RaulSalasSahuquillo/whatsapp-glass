# Support

WhatsApp Glass is a community project maintained in spare time. This page explains where to get help.

## Before you ask

1. Read the [README](README.md), [troubleshooting](docs/troubleshooting.md) and the [FAQ](README.md#faq).
2. Run the app from a terminal with `WHATSAPP_GLASS_DEBUG=1 whatsapp-glass` and look at the `[wg]` log lines.
3. Search the existing issues.

## Where to go

| I want to... | Go to |
|---|---|
| Report a bug | An issue using the *Bug report* form |
| Suggest a feature | An issue using the *Feature request* form |
| Ask a usage question or share a theme | GitHub Discussions if enabled, otherwise an issue labelled `question` |
| Report a vulnerability | **Not** a public issue: follow [SECURITY.md](SECURITY.md) |
| Report an accessibility barrier | An issue, or see [ACCESSIBILITY.md](ACCESSIBILITY.md) |
| Report behaviour of an account or WhatsApp itself | WhatsApp's own support: this project cannot help with accounts, bans, lost chats or linking problems on the phone side |

## What to include

- WhatsApp Glass version (`package.json`), Electron version (`npx electron --version`), Node version.
- Distribution, compositor and version (for example Hyprland 0.xx), Wayland or X11.
- Steps to reproduce and what you expected.
- The relevant `[wg]` log lines with `WHATSAPP_GLASS_DEBUG=1`.
- Your `theme.json` or `user.css` if the problem looks visual.

## Please do not share

Never post real chat content, contact names, phone numbers, QR codes, session files or screenshots of your conversations.
Crop or reproduce the problem with the [mock page](docs/development.md#the-mock-page) instead.

Maintainers cannot guarantee response times. Pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
