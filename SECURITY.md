# Security policy

## Supported versions

Only the latest released minor version receives security fixes. While the project is in the `0.x` series, please upgrade
to the newest release before reporting.

| Version | Supported |
|---|---|
| latest `0.x` release | Yes |
| older releases | No |

Security also depends on the Electron/Chromium version you run. Electron only supports its most recent major versions, so
keep it updated (`npm update electron`, or your distribution's package).

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

1. Preferred: use GitHub's private reporting. On the repository page choose **Security > Report a vulnerability**
   (GitHub Security Advisories).
2. Alternatively write to `raulsalassahuquillo.dev@gmail.com` (GitHub's private reporting is preferred).

Please include: affected version, platform and compositor, a description, steps or a proof of concept, and the impact you
expect. Do not include real chat content, phone numbers, tokens or session files.

### What to expect

| Step | Target |
|---|---|
| Acknowledgement of your report | within 5 working days |
| First assessment (accepted, needs info, or out of scope) | within 10 working days |
| Fix or mitigation for confirmed high-severity issues | aim for 30 days, communicated if longer |
| Public advisory and credit (if you wish) | after a fix is released |

These are goals for a volunteer-run project, not guarantees. Please allow reasonable time before public disclosure.

## Scope and threat model

WhatsApp Glass wraps a remote web application inside Electron. The design assumes the remote page is **semi-trusted**:
it is the real WhatsApp Web, but it is code from the internet, and so is anything it embeds or links to.

### In scope

- **Origin confinement.** Only `https://web.whatsapp.com` may load in the app window. Other navigation, redirects and
  `window.open` calls are blocked; only `https:`, `tel:` and `mailto:` URLs are handed to the desktop.
- **Permission handling.** Camera, microphone, screen capture, notifications, sanitised clipboard writes, full screen,
  persistent storage and DRM are allowed only to that origin; everything else is denied, including hardware device pickers.
- **Process isolation.** `contextIsolation` on, `sandbox` on, `nodeIntegration` off, `webSecurity` on, `<webview>` blocked.
  The preload script exposes a minimal, validated IPC surface, and the main process checks the sender's origin on every message.
- **Injected content.** Colours coming from theme files are validated before being inserted into CSS (no `url()`, braces or
  semicolons). The page script runs in an isolated world.
- **Local files.** The profile directory is created with mode `0700`; downloads are sanitised and never overwrite files.
- **No telemetry** and no network access other than the WhatsApp page itself.
- Bugs in the installer, launcher or AppArmor helper scripts that lead to privilege escalation or unintended file changes.

### Out of scope

- Vulnerabilities in WhatsApp's service, apps or protocol: report them to
  [Meta's bug bounty programme](https://www.facebook.com/whitehat).
- Vulnerabilities in Electron, Chromium or Node.js themselves, unless this project's configuration makes them reachable
  (report those upstream; we will bump the dependency).
- An attacker who already controls your user account or the contents of your home directory (they can edit `theme.json`,
  `user.css` or the app itself, and read the session profile).
- Phishing or social engineering through WhatsApp messages.
- Issues that need `--no-sandbox` or a modified Electron binary.
- Denial of service by a user who can already run code as you.
- Third-party themes or `user.css` snippets you chose to install: CSS from untrusted sources can restyle (and mislead) the page.

### Known trade-offs

- The sandbox needs user namespaces; on restricted systems an AppArmor profile is required
  (see [docs/permissions-and-security.md](docs/permissions-and-security.md)). Using `--no-sandbox` is unsupported.
- The Electron profile is not encrypted at rest. Use full-disk encryption and a locked screen.
- The app does not update itself. Update it and Electron yourself.

## Safe-harbour

Good-faith research that follows this policy, avoids privacy violations and data destruction, and does not target other
people's accounts will not be pursued by the maintainers.
