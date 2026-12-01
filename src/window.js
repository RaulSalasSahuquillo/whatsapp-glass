'use strict';
// Main window: creation, keyboard shortcuts, hide-instead-of-close, show/hide with Wayland workarounds,
// zoom, background muting, quit confirmation.
const path = require('path');
const { BrowserWindow, Menu, app, dialog, clipboard, session } = require('electron');
const { START_URL, PARTITION } = require('./config');
const { parseUnreadFromTitle } = require('./unread');

const TITLE = 'WhatsApp Glass';

/** Same real Chromium, minus the "Electron/x" and app-name tokens (WhatsApp would treat it as an odd browser). */
function coherentUserAgent() {
  return session.fromPartition(PARTITION).getUserAgent()
    .replace(/\sElectron\/\S+/, '').replace(/\sWhatsApp[^\s]*\/\S+/gi, '').replace(/\swhatsapp-glass\/\S+/gi, '');
}

function createWindowController({ state, settings, flags, log, styling, appIcon, unread, notifications }) {
  const s = settings.values;
  let win = null;
  let retryTimer = null;

  const alive = () => win && !win.isDestroyed();

  function applyMute() {
    if (!alive()) return;
    const inCall = state.activeCalls > 0 || Date.now() < state.incomingCallUntil;
    const attended = win.isVisible() && win.isFocused();
    win.webContents.setAudioMuted(s.muteInBackground && !attended && !inCall);
  }

  function updateUnread(n) {
    unread.set(n);
    if (alive()) win.setTitle(n > 0 ? `(${n}) ${TITLE}` : TITLE);
  }

  function zoom(delta) {
    s.zoom = delta === 0 ? 1 : Math.min(3, Math.max(0.5, Math.round((s.zoom + delta) * 10) / 10));
    if (win) win.webContents.setZoomFactor(s.zoom);
    settings.save();
  }

  function show() {
    if (!alive()) return;
    if (win.isMinimized()) win.restore();
    if (!state.mapped) {
      // Observed on Hyprland/Wayland: show() on a window created hidden (--background) and never shown does not map.
      // The sequence show, pause, hide, pause, show works around it.
      state.mapped = true; win.show();
      setTimeout(() => { if (alive()) win.hide(); }, 1500);
      setTimeout(() => { if (alive()) { win.show(); win.focus(); } }, 2300);
      return;
    }
    win.show(); win.focus();
    // Intermittent on Wayland: after hiding, show() sometimes does not map. If there is no focus after 1.5 s,
    // retry once with hide + pause + show.
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (alive() && win.isVisible() && !win.isFocused()) {
        log('show without focus: retrying'); win.hide();
        setTimeout(() => { if (alive()) { win.show(); win.focus(); } }, 500);
      }
    }, 1500);
  }

  function hide() {
    if (!win) return;
    win.hide();
    if (!s.hideNoticeSeen) {
      s.hideNoticeSeen = true; settings.save();
      notifications.notifyInternal('WhatsApp Glass keeps running in the background',
        'You will still get notifications. To quit completely: Ctrl+Q with the window open, or run "whatsapp-glass --quit".');
    }
  }

  function quit(skipConfirm) {
    if (!skipConfirm && win) {
      const r = dialog.showMessageBoxSync(win, {
        type: 'question', buttons: ['Cancel', 'Quit completely'], defaultId: 0, cancelId: 0, title: 'Quit WhatsApp Glass',
        message: 'Quit completely?',
        detail: 'If you quit, you will stop receiving message and call notifications. To keep receiving them, close the window (Ctrl+W): it hides and keeps running in the background.',
      });
      if (r !== 1) return;
    }
    state.quitting = true;
    unread.clear();
    app.quit();
  }

  function create(visible) {
    const options = {
      width: s.width, height: s.height, minWidth: 420, minHeight: 480,
      frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false,
      show: !!visible, title: TITLE, icon: appIcon.image(),
      webPreferences: {
        partition: PARTITION, preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true,
        allowRunningInsecureContent: false, spellcheck: false, devTools: flags.debug,
      },
    };
    if (Number.isInteger(s.x) && Number.isInteger(s.y) && (s.x || s.y)) { options.x = s.x; options.y = s.y; }
    win = new BrowserWindow(options);
    state.win = win;
    win.removeMenu();
    const wc = win.webContents;

    wc.on('did-finish-load', () => { state.loadFailed = false; });
    wc.on('dom-ready', () => { styling.resetKey(); styling.applyCss(wc, true); styling.applyScript(wc); wc.setZoomFactor(s.zoom); });
    wc.on('did-navigate-in-page', () => { styling.applyCss(wc, false); styling.applyScript(wc); });
    wc.on('did-fail-load', (_e, code, desc, _url, isMainFrame) => {
      if (!isMainFrame || code === -3) return;
      state.loadFailed = true; log('load failed', code, desc);
      setTimeout(() => { if (state.loadFailed && alive()) win.webContents.loadURL(START_URL).catch(() => {}); }, 8000);
    });

    // Unread counter from the title "(3) WhatsApp".
    wc.on('page-title-updated', (e, title) => { e.preventDefault(); updateUnread(parseUnreadFromTitle(title)); });

    // Robustness: if the renderer dies, reload (rate-limited).
    const crashes = [];
    wc.on('render-process-gone', (_e, d) => {
      log('renderer gone:', d.reason);
      if (d.reason === 'clean-exit') return;
      const now = Date.now(); crashes.push(now);
      while (crashes.length && now - crashes[0] > 60000) crashes.shift();
      if (crashes.length > 5) { log('too many crashes in a row, not reloading'); return; }
      setTimeout(() => { if (alive()) win.webContents.loadURL(START_URL).catch(() => {}); }, 1500);
    });
    wc.on('unresponsive', () => log('page unresponsive'));

    // Shortcuts (there is no application menu).
    wc.on('before-input-event', (ev, i) => {
      if (i.type !== 'keyDown') return;
      const ctrl = i.control || i.meta;
      const k = (i.key || '').toLowerCase();
      let handled = true;
      if (ctrl && !i.shift && k === 'q') quit(false);
      else if (ctrl && !i.shift && k === 'w') hide();
      else if (k === 'f5' || (ctrl && !i.shift && k === 'r')) wc.reload();
      else if (k === 'f11') win.setFullScreen(!win.isFullScreen());
      else if (ctrl && (k === '+' || k === '=')) zoom(+0.1);
      else if (ctrl && (k === '-' || k === '_')) zoom(-0.1);
      else if (ctrl && k === '0') zoom(0);
      else if (flags.debug && ctrl && i.shift && k === 'i') wc.toggleDevTools();
      else handled = false;
      if (handled) ev.preventDefault();
    });

    wc.on('context-menu', (_e, p) => {
      const t = [];
      if (p.isEditable) t.push({ role: 'cut', label: 'Cut' }, { role: 'copy', label: 'Copy' }, { role: 'paste', label: 'Paste' }, { role: 'selectAll', label: 'Select all' });
      else if (p.selectionText) t.push({ role: 'copy', label: 'Copy' });
      if (p.linkURL && /^https?:/.test(p.linkURL)) t.push({ label: 'Copy link', click: () => clipboard.writeText(p.linkURL) });
      if (t.length) Menu.buildFromTemplate(t).popup({ window: win });
    });

    // Close = hide (the process keeps running to deliver notifications).
    win.on('close', (e) => { if (!state.quitting) { e.preventDefault(); hide(); } });
    win.on('focus', () => { notifications.retireAll(); applyMute(); });
    win.on('blur', applyMute);
    win.on('show', applyMute);
    win.on('hide', applyMute);
    const saveGeometry = () => {
      if (!alive() || win.isFullScreen()) return;
      s.maximized = win.isMaximized();
      if (!s.maximized) { const b = win.getBounds(); s.width = b.width; s.height = b.height; s.x = b.x; s.y = b.y; }
      settings.save();
    };
    win.on('resize', saveGeometry); win.on('move', saveGeometry);
    if (s.maximized) win.maximize();

    wc.setUserAgent(coherentUserAgent());
    state.mapped = !!visible;
    const target = flags.selftest ? START_URL + '__wg_selftest/' + flags.selftest : START_URL;
    wc.loadURL(target).catch((e) => log('loadURL', e.message));
    return win;
  }

  return { create, show, hide, quit, zoom, applyMute, updateUnread, getWin: () => win };
}

module.exports = { createWindowController, coherentUserAgent, TITLE };
