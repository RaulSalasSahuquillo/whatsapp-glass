'use strict';
// Restricted navigation: only the WhatsApp origin may load in the app; links go to the desktop browser.
const { app, shell } = require('electron');
const { isTrustedOrigin, isExternalUrlAllowed } = require('./policy');

function openExternal(url, { selftest, log }) {
  if (!isExternalUrlAllowed(url)) { log('link blocked:', safeProtocol(url)); return; }
  const href = new URL(url).href;
  if (selftest) log('openExternal (skipped in self-test):', href); else shell.openExternal(href);
}

function safeProtocol(url) {
  try { return new URL(url).protocol; } catch (_) { return 'invalid'; }
}

function installNavigationGuards({ selftest, log }) {
  app.on('web-contents-created', (_e, wc) => {
    wc.setWindowOpenHandler(({ url }) => { openExternal(url, { selftest, log }); return { action: 'deny' }; });
    const block = (ev, url) => {
      if (isTrustedOrigin(url)) return;
      ev.preventDefault(); log('external navigation blocked:', url); openExternal(url, { selftest, log });
    };
    wc.on('will-navigate', block);
    wc.on('will-redirect', block);
    wc.on('will-attach-webview', (ev) => ev.preventDefault());
  });
}

module.exports = { installNavigationGuards, openExternal };
