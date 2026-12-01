'use strict';
// WhatsApp Glass: the official WhatsApp Web in Electron (Chromium, so calls and video calls work) with a
// transparent "glass" window and a theme-aware stylesheet. This file only wires the modules together.
const fs = require('fs');
const { app, session, Menu, powerMonitor } = require('electron');
const { APP_ID, PARTITION, START_URL, resolvePaths, readFlags } = require('./config');
const { createSettings } = require('./settings');
const { createStyling } = require('./styling');
const { createAppIcon } = require('./app-icon');
const { createUnreadTracker } = require('./unread');
const { createNotifications } = require('./notifications');
const { configureSession } = require('./permissions');
const { attachDownloads } = require('./downloads');
const { installNavigationGuards } = require('./navigation');
const { createWindowController, coherentUserAgent, TITLE } = require('./window');

const flags = readFlags();
const paths = resolvePaths();
const argv = process.argv.slice(1);
const has = (f) => argv.includes(f);
const log = (...a) => { if (flags.debug || flags.selftest) console.log('[wg]', ...a); };

// ---- startup: data directory, Wayland, Chromium switches ----
try { fs.mkdirSync(paths.dataDir, { recursive: true, mode: 0o700 }); fs.chmodSync(paths.dataDir, 0o700); } catch (_) { /* best effort */ }
app.setPath('userData', paths.dataDir);
app.setName(TITLE);
if (app.setDesktopName) app.setDesktopName(APP_ID + '.desktop');

// Prefer native Wayland when a Wayland session is present; otherwise let Chromium choose (X11).
if (!process.argv.some((a) => a.startsWith('--ozone-platform')) && process.env.WAYLAND_DISPLAY) app.commandLine.appendSwitch('ozone-platform', 'wayland');
if (!process.argv.some((a) => a.startsWith('--enable-features'))) {
  app.commandLine.appendSwitch('enable-features', 'WaylandWindowDecorations,WebRTCPipeWireCapturer');
}
app.commandLine.appendSwitch('class', APP_ID);
// Self-test only: fake camera/microphone (the permission is still decided by our session handler).
if (flags.selftest) app.commandLine.appendSwitch('use-fake-device-for-media-stream');

// ---- single instance: a second launch forwards its arguments to the first ----
let exitEarly = false;
if (!app.requestSingleInstanceLock()) { exitEarly = true; app.exit(0); }
if (has('--quit') && !exitEarly) { exitEarly = true; app.exit(0); } // no previous instance to close
if (exitEarly) return;

const state = {
  win: null, quitting: false, activeCalls: 0, incomingCallUntil: 0, loadFailed: false, mapped: false,
};
const settings = createSettings(paths.dataDir);
const unread = createUnreadTracker({ file: paths.unreadFile, log });
let controller = null;
const getWin = () => (controller ? controller.getWin() : null);

const appIcon = createAppIcon({ iconRoot: paths.iconRoot, log, noExport: flags.noIcon, getWindow: getWin });
const styling = createStyling({ configDir: paths.configDir, log, onVars: (vars) => appIcon.update(vars), getWin });
const notifications = createNotifications({
  state, log, iconImage: () => appIcon.image(), getWin,
  showWindow: () => controller.show(), applyMute: () => controller.applyMute(),
});
controller = createWindowController({ state, settings, flags, log, styling, appIcon, unread, notifications });

app.on('second-instance', (_e, args) => {
  if (args.includes('--quit')) { controller.quit(true); return; }
  if (args.includes('--background') && !args.includes('--show')) return;
  controller.show();
});
app.on('window-all-closed', () => { /* keep running in the background */ });
app.on('before-quit', () => { state.quitting = true; unread.clear(); });
installNavigationGuards({ selftest: !!flags.selftest, log });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const ses = session.fromPartition(PARTITION);
  configureSession(ses, { userAgent: coherentUserAgent(), getWindow: getWin, log });
  attachDownloads(ses, { app, shell: require('electron').shell, notify: notifications.notifyInternal });
  notifications.registerIpc();
  if (flags.selftest) require('./selftest').prepare({ ses, log });
  controller.create(!has('--background') || has('--show'));
  unread.write(0);
  styling.watch();
  powerMonitor.on('resume', () => {
    setTimeout(() => { const w = getWin(); if (state.loadFailed && w && !w.isDestroyed()) w.webContents.loadURL(START_URL).catch(() => {}); }, 5000);
  });
  if (flags.selftest) {
    require('./selftest').run({ app, win: getWin(), log, show: controller.show, hide: controller.hide, state: () => ({ activeCalls: state.activeCalls, unread: unread.count, unreadFile: unread.file }) });
  }
});

if (flags.debug) global.__wg = { get win() { return getWin(); }, show: () => controller.show(), hide: () => controller.hide() };
