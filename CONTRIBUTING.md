# Contributing to WhatsApp Glass

Thanks for your interest. This guide keeps contributions smooth for everyone.

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Contributions are licensed under the
[MIT license](LICENSE).

## Ground rules

- **Never include personal data** in code, tests, fixtures, screenshots, issues or pull requests: no real chats, names,
  phone numbers, e-mail addresses, QR codes, tokens, session files or paths from your own home directory. Use the
  fictional [mock page](docs/mockup/index.html) for anything visual.
- **Stay within the scope.** The app displays the official WhatsApp Web and styles it. Changes that automate messaging, scrape
  content, alter the protocol, bypass restrictions or add telemetry will not be accepted.
- **Security first.** Do not widen the permission allow-list, the navigation rules or the IPC surface without discussing it
  in an issue. Report vulnerabilities privately ([SECURITY.md](SECURITY.md)).
- **No new runtime dependencies** unless there is a strong reason; the project currently ships none.

## Getting started

```sh
git clone https://github.com/RaulSalasSahuquillo/whatsapp-glass.git
cd whatsapp-glass
npm install
npm test && npm run lint && npm run check:links
npm start
```

Read [docs/development.md](docs/development.md) for the layout, the self-test modes and how to debug the stylesheet.

## Workflow

1. Open or find an issue; for anything non-trivial say that you intend to work on it.
2. Fork, then branch from `main`: `git switch -c fix/short-description`.
3. Make focused commits. Imperative, present-tense subject lines ("Fix focus ring in search field"); explain the *why*
   in the body when it is not obvious. Conventional Commits prefixes (`fix:`, `feat:`, `docs:`) are welcome but optional.
4. Add or update tests and documentation. Update [CHANGELOG.md](CHANGELOG.md) under *Unreleased*.
5. Make sure `npm test`, `npm run lint` and `npm run check:links` pass.
6. Open a pull request using the template and describe how you tested it (compositor, Electron version).

## Code style

- JavaScript (CommonJS, `'use strict'`), two-space indentation, single quotes, semicolons, `const`/`let`. See
  [.editorconfig](.editorconfig).
- English everywhere: code, comments, identifiers, log messages, user-visible strings and documentation.
- Keep decision logic in small **pure functions** (`policy.js`, `theme.js`, `style.js`, `icon.js`, `notification-rules.js`, ...)
  and keep the modules that touch Electron thin, so the logic can be unit-tested with `node:test`.
- Shell scripts: `bash`, `set -euo pipefail`, quote variables, no `sudo` inside scripts unless the script says so explicitly.
- CSS: only stable selectors (`data-testid`, roles, ids, ARIA); never WhatsApp's obfuscated class names, except where there is
  no alternative and a comment says why. Every rule must be harmless if it stops matching.

## Tests

| Command | What it covers |
|---|---|
| `npm test` | Unit tests (theme parsing and validation, CSS composition, icon, policy, notification rules, downloads, paths, repository hygiene, Markdown links) |
| `npm run lint` | `node --check` for every `.js`, `bash -n` for every `.sh` |
| `npm run check:links` | Relative links and anchors in Markdown |
| `npm run test:e2e` | Electron self-tests (WebRTC loopback, permissions, navigation); needs a display |

New behaviour needs a test. Bug fixes need a test that fails without the fix where practical.

## Styling changes

WhatsApp Web changes often. When you adjust `assets/styles/glass.css`:

1. Reproduce on the mock page (`WHATSAPP_GLASS_SELFTEST='mockup?scene=chat' npm start`) and, if the mock lacks the element,
   extend the mock with fictional data.
2. Regenerate screenshots when the look changes: `npm run screenshots`, and check them by eye for personal data.
3. Do not add selectors that depend on generated class names.

## Documentation

Docs live in the repository root and in [docs/](docs/). Keep them factual, say what has *not* been verified, and run
`npm run check:links`.

## Releasing (maintainers)

1. Update `CHANGELOG.md` and the version in `package.json`.
2. Run the full test set and `npm run test:e2e`.
3. Tag `vX.Y.Z` and create the GitHub release notes from the changelog.
