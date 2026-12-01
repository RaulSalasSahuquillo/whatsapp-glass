'use strict';
// Desktop notifications: the page's Notification API is shimmed (see preload.js) and forwarded here over IPC.
const { Notification, ipcMain, nativeImage } = require('electron');
const { isTrustedOrigin } = require('./policy');
const { START_URL } = require('./config');
const { classifyNotification } = require('./notification-rules');

function createNotifications({ state, log, iconImage, getWin, showWindow, applyMute }) {
  const live = new Map(); // conversation key -> { n, id, wc }
  const unattended = () => { const w = getWin(); return !(w && w.isVisible() && w.isFocused()); };

  function notifyInternal(title, body, onClick) {
    try {
      const n = new Notification({ title, body, icon: iconImage() });
      if (onClick) n.on('click', onClick);
      n.show();
    } catch (_) { /* notifications unavailable */ }
  }

  function retireAll() {
    for (const [k, v] of live) { try { v.n.close(); } catch (_) { /* ignore */ } live.delete(k); }
  }

  function registerIpc() {
    const fromWhatsApp = (e) => e.senderFrame && isTrustedOrigin(e.senderFrame.url);

    ipcMain.on('wg:notify', (e, p) => {
      if (!fromWhatsApp(e) || !p || typeof p !== 'object') return;
      const c = classifyNotification(p);
      const id = Number(p.id) || 0;
      if (c.isCall) {
        state.incomingCallUntil = Date.now() + 60000; applyMute();
        showWindow(); // incoming call: bring the window to the front
      } else if (!unattended()) {
        log('notification skipped (window visible and focused):', c.key);
        return;
      }
      const wc = e.sender;
      const previous = live.get(c.key);
      if (previous) { try { previous.n.close(); } catch (_) { /* ignore */ } }
      let img = iconImage();
      if (typeof p.icon === 'string' && p.icon.startsWith('data:image/')) {
        const t = nativeImage.createFromDataURL(p.icon); if (!t.isEmpty()) img = t;
      }
      const n = new Notification({ title: c.title, body: c.body, icon: img, urgency: c.isCall ? 'critical' : 'normal', timeoutType: c.isCall ? 'never' : 'default' });
      n.on('click', () => { showWindow(); if (!wc.isDestroyed()) wc.send('wg:event', id, 'click'); });
      n.on('close', () => { const v = live.get(c.key); if (v && v.n === n) live.delete(c.key); });
      live.set(c.key, { n, id, wc });
      n.show();
      log('notification sent:', c.key, c.isCall ? '(call)' : '');
    });

    ipcMain.on('wg:close', (e, id) => {
      if (!fromWhatsApp(e)) return;
      for (const [k, v] of live) if (v.id === id) { try { v.n.close(); } catch (_) { /* ignore */ } live.delete(k); }
    });
    ipcMain.on('wg:calls', (e, n) => {
      if (!fromWhatsApp(e)) return;
      state.activeCalls = Math.max(0, Math.min(20, Number(n) || 0));
      log('live WebRTC connections:', state.activeCalls);
      applyMute();
    });
    ipcMain.on('wg:online', (e) => {
      if (!fromWhatsApp(e)) return;
      if (state.loadFailed && getWin()) getWin().webContents.loadURL(START_URL).catch(() => {});
    });
  }

  return { registerIpc, retireAll, notifyInternal };
}

module.exports = { createNotifications };
