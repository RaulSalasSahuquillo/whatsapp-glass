# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-01

Initial public release.

### Added

- Electron application that loads the official WhatsApp Web in a frameless, transparent "glass" window.
- Theme engine with 13 colour tokens, a built-in dark violet palette, `theme.json` configuration, optional import of a
  Waybar/GTK `@define-color` palette (for example a Hyprland theme) and live reload; `user.css` for personal overrides.
- Background mode: closing hides the window, native notifications grouped per conversation, incoming-call detection,
  unread counter in the title and in a file.
- Calls and video calls through Chromium's WebRTC, with PipeWire screen capture and deny-by-default permissions limited to
  the WhatsApp origin.
- Dynamic icon generated from the active theme.
- Hiding of promotional "download the app" banners and a custom loading logo.
- Restricted navigation, sandboxed renderer, context isolation, hardened download handling.
- Local installer (`scripts/install-local.sh`) and AppArmor profile helper (`scripts/apparmor-profile.sh`).
- Dependency-free unit tests (`node --test`), Electron self-tests (WebRTC loopback, notifications), link checker and lint script.
- Mock WhatsApp Web page with fictional data and a screenshot generator.
- Documentation, community files and GitHub templates.

### Changed

- The former hybrid prototype (a Rust/WebKitGTK client that also emitted CSS for Electron) was replaced by a pure Electron
  code base. The CSS composition and theme parsing were ported to JavaScript and verified byte-for-byte against the previous
  output for the same theme input; the only intentional differences are English comments in the stylesheet, the
  `data-wg="qr-card"` attribute name, and the `/* user.css */` marker comment.

[Unreleased]: https://github.com/RaulSalasSahuquillo/whatsapp-glass/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/RaulSalasSahuquillo/whatsapp-glass/releases/tag/v0.1.0
