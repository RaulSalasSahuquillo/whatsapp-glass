'use strict';
// Injects the composed stylesheet and the page script into WhatsApp Web, and keeps them in sync with the theme.
const fs = require('fs');
const { isTrustedOrigin } = require('./policy');
const { loadTheme } = require('./theme');
const { buildStylesheet, loadHideScript } = require('./style');

function createStyling({ configDir, log, onVars, getWin }) {
  let cssKey = null;
  let css = '';
  let hideScript = '';

  function compute() {
    const theme = loadTheme({ configDir });
    onVars(theme.vars);
    return { css: buildStylesheet({ vars: theme.vars, configDir }), watchDirs: theme.watchDirs };
  }

  async function applyCss(wc, force) {
    if (!wc || wc.isDestroyed() || !isTrustedOrigin(wc.getURL())) return;
    if (!css) css = compute().css;
    if (!css) { log('no CSS available'); return; }
    if (cssKey && !force) return;
    try {
      if (cssKey) { try { await wc.removeInsertedCSS(cssKey); } catch (_) { /* already gone */ } cssKey = null; }
      cssKey = await wc.insertCSS(css);
    } catch (e) { log('insertCSS', e.message); }
  }

  async function applyScript(wc) {
    if (!wc || wc.isDestroyed() || !isTrustedOrigin(wc.getURL())) return;
    if (!hideScript) hideScript = loadHideScript();
    if (!hideScript) return;
    // Isolated world: the page's own scripts cannot see or tamper with it.
    try { await wc.executeJavaScriptInIsolatedWorld(999, [{ code: hideScript }]); } catch (e) { log('hide-promos.js', e.message); }
  }

  /** Re-inject when the theme file, its source or user.css changes. */
  function watch() {
    let timer = null; let watchers = [];
    const arm = (dirs) => {
      for (const w of watchers) { try { w.close(); } catch (_) { /* ignore */ } }
      watchers = [];
      for (const d of dirs) { try { watchers.push(fs.watch(d, { persistent: false }, recalc)); } catch (_) { /* dir missing */ } }
    };
    const recalc = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const next = compute();
        if (next.css && next.css !== css) {
          css = next.css; cssKey = null;
          const win = getWin(); if (win) applyCss(win.webContents, true);
          log('style recomputed');
        }
        arm(next.watchDirs);
      }, 350);
    };
    arm(loadTheme({ configDir }).watchDirs);
  }

  return { applyCss, applyScript, watch, resetKey: () => { cssKey = null; }, current: () => css };
}

module.exports = { createStyling };
