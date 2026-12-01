'use strict';
// Compose the stylesheet injected into WhatsApp Web. Pure functions plus small file readers.
const fs = require('fs');
const path = require('path');
const { rootBlock } = require('./theme');

const ASSETS = path.join(__dirname, '..', 'assets');

function readAsset(rel) {
  try { return fs.readFileSync(path.join(ASSETS, rel), 'utf8'); } catch (_) { return ''; }
}

/**
 * Theme variables + base glass stylesheet + optional user stylesheet.
 * @param {{vars: Record<string,string>, baseCss: string, userCss?: string|null}} p
 */
function composeCss({ vars, baseCss, userCss = null }) {
  let css = rootBlock(vars) + baseCss;
  if (userCss !== null) css += '\n/* user.css */\n' + userCss;
  return css;
}

/** Full stylesheet as injected by the app: composed CSS, newline, window-level tweaks. */
function buildStylesheet({ vars, configDir }) {
  let userCss = null;
  try { userCss = fs.readFileSync(path.join(configDir, 'user.css'), 'utf8'); } catch (_) { /* optional */ }
  return composeCss({ vars, baseCss: readAsset('styles/glass.css'), userCss }) + '\n' + readAsset('styles/window.css');
}

const loadHideScript = () => readAsset('scripts/hide-promos.js');

module.exports = { composeCss, buildStylesheet, loadHideScript, readAsset };
