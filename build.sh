#!/usr/bin/env bash
# Build WhatsApp Glass into a self-contained Linux application (Electron runtime + app code).
#
#   ./build.sh                       lint, test and build into dist/
#   ./build.sh --install             ...and install the result for the current user (no sudo)
#   ./build.sh --skip-tests          skip lint and unit tests
#   ./build.sh --electron-zip FILE   use this official electron-vX.Y.Z-linux-x64.zip
#   ./build.sh --electron-dir DIR    use an unpacked Electron distribution (e.g. node_modules/electron/dist)
#   ./build.sh --verify              verify the Electron zip against the official SHASUMS256.txt (needs network)
#   ./build.sh --clean               remove dist/ first
#
# Output:
#   dist/whatsapp-glass-<version>-linux-x64/            runnable app: ./whatsapp-glass, install.sh, icons, docs
#   dist/whatsapp-glass-<version>-linux-x64.tar.gz      the same, packed
#   dist/whatsapp-glass-<version>-linux-x64.tar.gz.sha256
#
# The Electron runtime is looked up (nothing is downloaded unless you run `npm install` yourself) in this order:
#   --electron-dir, --electron-zip, $ELECTRON_ZIP, ./node_modules/electron/dist,
#   an electron-v<major>.*-linux-x64.zip in the npm/electron cache (~/.cache/electron, matching package.json's major).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

DO_INSTALL=0; SKIP_TESTS=0; VERIFY=0; CLEAN=0; ZIP="${ELECTRON_ZIP:-}"; EDIR=""
while [ $# -gt 0 ]; do
    case "$1" in
        --install) DO_INSTALL=1 ;;
        --skip-tests) SKIP_TESTS=1 ;;
        --verify) VERIFY=1 ;;
        --clean) CLEAN=1 ;;
        --electron-zip) ZIP="${2:?--electron-zip needs a file}"; shift ;;
        --electron-dir) EDIR="${2:?--electron-dir needs a directory}"; shift ;;
        -h|--help) sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        *) echo "Unknown option: $1 (try --help)" >&2; exit 2 ;;
    esac
    shift
done

say() { printf '\033[1m==> %s\033[0m\n' "$*"; }
die() { echo "error: $*" >&2; exit 1; }
for tool in node tar sha256sum; do command -v "$tool" >/dev/null || die "'$tool' is required"; done

VERSION="$(node -p "require('./package.json').version")"
MAJOR="$(node -p "(require('./package.json').devDependencies.electron.match(/\d+/)||['0'])[0]")"
NAME="whatsapp-glass-$VERSION-linux-x64"
OUT="$ROOT/dist/$NAME"

# 1) Quality gate
if [ "$SKIP_TESTS" -eq 0 ]; then
    say "Lint and unit tests"
    node scripts/lint.js
    node --test
fi

# 2) Electron runtime
STAGE="$(mktemp -d)"; trap 'command rm -rf "$STAGE"' EXIT
RUNTIME="$STAGE/runtime"; mkdir -p "$RUNTIME"

find_zip() {
    [ -n "$ZIP" ] && { echo "$ZIP"; return; }
    local c
    c="$(ls -1 "${XDG_CACHE_HOME:-$HOME/.cache}"/electron/*/electron-v"$MAJOR".*-linux-x64.zip 2>/dev/null | sort -V | tail -1 || true)"
    echo "$c"
}

say "Electron runtime"
if [ -n "$EDIR" ]; then
    [ -x "$EDIR/electron" ] || die "$EDIR/electron not found or not executable"
    cp -a "$EDIR/." "$RUNTIME/"
elif [ -z "$ZIP" ] && [ -x "$ROOT/node_modules/electron/dist/electron" ]; then
    cp -a "$ROOT/node_modules/electron/dist/." "$RUNTIME/"
else
    ZIPF="$(find_zip)"
    [ -n "$ZIPF" ] && [ -f "$ZIPF" ] || die "no Electron runtime found. Run 'npm install', or pass --electron-zip /path/to/electron-v$MAJOR.x.y-linux-x64.zip (from https://github.com/electron/electron/releases)"
    command -v unzip >/dev/null || die "'unzip' is required to unpack the Electron zip"
    echo "using $ZIPF"
    if [ "$VERIFY" -eq 1 ]; then
        V="$(basename "$ZIPF" | sed -E 's/^electron-(v[0-9.]+)-.*/\1/')"
        WANT="$(curl -fsSL --max-time 20 "https://github.com/electron/electron/releases/download/$V/SHASUMS256.txt" | grep "electron-$V-linux-x64.zip" | awk '{print $1}')" || die "could not fetch SHASUMS256.txt for $V"
        HAVE="$(sha256sum "$ZIPF" | awk '{print $1}')"
        [ -n "$WANT" ] && [ "$WANT" = "$HAVE" ] || die "SHA-256 mismatch for $ZIPF (expected $WANT, got $HAVE)"
        echo "checksum OK ($HAVE)"
    else
        echo "note: checksum not verified (use --verify, needs network)"
    fi
    unzip -q "$ZIPF" -d "$RUNTIME"
fi
[ -x "$RUNTIME/electron" ] || die "the Electron runtime has no 'electron' binary"

# 3) Assemble the application directory
say "Assembling $NAME"
[ "$CLEAN" -eq 1 ] && command rm -rf "$ROOT/dist"
command rm -rf "$OUT"; mkdir -p "$OUT"
cp -a "$RUNTIME/." "$OUT/"
mv "$OUT/electron" "$OUT/whatsapp-glass"
command rm -f "$OUT/resources/default_app.asar"
mkdir -p "$OUT/resources/app"
cp -a src assets "$OUT/resources/app/"
node -e '
const p = require("./package.json");
for (const k of ["devDependencies", "scripts", "private"]) delete p[k];
process.stdout.write(JSON.stringify(p, null, 2) + "\n");
' > "$OUT/resources/app/package.json"
cp LICENSE README.md THIRD_PARTY_NOTICES.md "$OUT/"
mkdir -p "$OUT/share"
cp assets/icons/icon.svg assets/icons/icon.png "$OUT/share/"
cp contrib/apparmor/whatsapp-glass.example "$OUT/share/apparmor-profile.example" 2>/dev/null || true

# 4) install.sh / uninstall inside the package (works from the unpacked tarball too)
cat > "$OUT/install.sh" <<'INSTALL'
#!/usr/bin/env bash
# Install this build for the current user (no sudo):  ./install.sh   |   ./install.sh --uninstall
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA="${XDG_DATA_HOME:-$HOME/.local/share}"
DEST="$DATA/whatsapp-glass-app"
BIN="$HOME/.local/bin/whatsapp-glass"
DESK="$DATA/applications/whatsapp-glass.desktop"
ICONS="$DATA/icons/hicolor"
if [ "${1:-}" = "--uninstall" ]; then
    command rm -rf "$DEST"; command rm -f "$BIN" "$DESK" "$ICONS/scalable/apps/whatsapp-glass.svg" "$ICONS/256x256/apps/whatsapp-glass.png"
    echo "Uninstalled. Your WhatsApp session data was kept."; exit 0
fi
mkdir -p "$DEST.new" "$HOME/.local/bin" "$DATA/applications" "$ICONS/scalable/apps" "$ICONS/256x256/apps"
command rm -rf "$DEST.new"; mkdir -p "$DEST.new"
cp -a "$HERE/." "$DEST.new/"
command rm -rf "$DEST"; mv "$DEST.new" "$DEST"
ln -sf "$DEST/whatsapp-glass" "$BIN"
install -m644 "$HERE/share/icon.svg" "$ICONS/scalable/apps/whatsapp-glass.svg"
install -m644 "$HERE/share/icon.png" "$ICONS/256x256/apps/whatsapp-glass.png"
cat > "$DESK" <<ENTRY
[Desktop Entry]
Type=Application
Name=WhatsApp Glass
GenericName=Messaging
Comment=Unofficial glass-style desktop wrapper for the official WhatsApp Web
Exec=$DEST/whatsapp-glass %U
Icon=whatsapp-glass
Terminal=false
Categories=Network;InstantMessaging;
Keywords=whatsapp;chat;messages;
StartupWMClass=whatsapp-glass
ENTRY
update-desktop-database "$DATA/applications" 2>/dev/null || true
gtk-update-icon-cache -q -t "$ICONS" 2>/dev/null || true
echo "Installed to $DEST (launcher: $BIN)."
echo "Autostart in the background on login: add  exec-once = $BIN --background  to your compositor config."
INSTALL
chmod 755 "$OUT/install.sh" "$OUT/whatsapp-glass"

# 5) Smoke test: the built binary must start with an isolated profile and quit cleanly
say "Smoke test"
SMOKE="$STAGE/smoke"; mkdir -p "$SMOKE"
ELECTRON_RUN_AS_NODE=1 "$OUT/whatsapp-glass" -e "process.exit(0)" >/dev/null 2>&1 || die "the built binary does not run"
if [ -n "${WAYLAND_DISPLAY:-}${DISPLAY:-}" ]; then
    SBX=""; unshare -Ur true 2>/dev/null || SBX="--no-sandbox" # smoke test only: isolated profile, no login
    WHATSAPP_GLASS_DATA="$SMOKE/data" WHATSAPP_GLASS_UNREAD="$SMOKE/unread" \
        "$OUT/whatsapp-glass" $SBX --background >"$SMOKE/log" 2>&1 &
    PID=$!
    sleep 8
    if kill -0 "$PID" 2>/dev/null; then
        echo "starts and stays alive in the background (pid $PID)"
        kill "$PID" 2>/dev/null || true; wait "$PID" 2>/dev/null || true
    else
        echo "warning: the app exited early during the smoke test (see below)"; tail -5 "$SMOKE/log" || true
        if grep -q -i 'sandbox' "$SMOKE/log" 2>/dev/null; then
            echo "hint: the Chromium sandbox needs unprivileged user namespaces; see docs/install-hyprland.md (AppArmor profile)."
        fi
    fi
else
    echo "no display available: skipped the start-up check (the binary itself runs)"
fi

# 6) Archive + checksum
say "Packing"
( cd "$ROOT/dist" && tar --owner=0 --group=0 --sort=name -czf "$NAME.tar.gz" "$NAME" && sha256sum "$NAME.tar.gz" > "$NAME.tar.gz.sha256" )
du -sh "$OUT" "$ROOT/dist/$NAME.tar.gz" | sed 's/^/  /'

say "Done"
echo "Run it:      $OUT/whatsapp-glass"
echo "Install it:  $OUT/install.sh        (or: ./build.sh --install)"
echo "Share it:    $ROOT/dist/$NAME.tar.gz"
[ "$DO_INSTALL" -eq 1 ] && { say "Installing"; "$OUT/install.sh"; }
exit 0
