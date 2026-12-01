'use strict';
// Theme model: a fixed set of colour tokens that become --wg-* CSS variables.
//
// Resolution order (later wins):
//   1. built-in defaults (dark violet glass)
//   2. an optional external palette file ("source": Waybar/GTK `@define-color` syntax, e.g. a Hyprland theme)
//   3. explicit "colors" from theme.json
//
// Every value ends up inside injected CSS, so only plain colours are accepted (see isValidColor).
const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULTS = Object.freeze({
  glass: 'rgba(22, 21, 28, 0.62)',
  elevated: 'rgba(41, 39, 55, 0.72)',
  hairline: 'rgba(255, 255, 255, 0.08)',
  hover: 'rgba(255, 255, 255, 0.08)',
  pressed: 'rgba(255, 255, 255, 0.14)',
  text: '#e9e8f2',
  text2: 'rgba(233, 232, 242, 0.62)',
  text3: 'rgba(233, 232, 242, 0.38)',
  accent: '#a59cd2',
  accent2: '#c99dcb',
  on_accent: '#16151c',
  success: '#94d072',
  danger: '#f57697',
});
const KEYS = Object.freeze(Object.keys(DEFAULTS));

/** Accept only #rgb[a] / #rrggbb[aa] and simple rgb()/rgba(): the value is pasted into CSS. */
function isValidColor(v) {
  if (typeof v !== 'string') return false;
  if (v.startsWith('#')) {
    const h = v.slice(1);
    return [3, 4, 6, 8].includes(h.length) && /^[0-9a-fA-F]+$/.test(h);
  }
  const fn = v.startsWith('rgb(') || v.startsWith('rgba(');
  return fn && v.endsWith(')') && /^[0-9 .,()%rgba/]+$/.test(v);
}

/** Parse `@define-color name value;` lines (Waybar / GTK CSS). Invalid values are skipped. */
function parseDefineColors(text) {
  const out = {};
  for (const line of String(text).split('\n')) {
    const t = line.trim();
    if (!t.startsWith('@define-color')) continue;
    const rest = t.slice('@define-color'.length).trim();
    const m = /^(\S+)\s+([\s\S]*)$/.exec(rest);
    if (!m) continue;
    const value = m[2].trim().replace(/;+$/, '').trim();
    if (isValidColor(value)) out[m[1]] = value;
  }
  return out;
}

function expandHome(p, home = os.homedir()) {
  if (typeof p !== 'string') return null;
  if (p === '~') return home;
  if (p.startsWith('~/')) return path.join(home, p.slice(2));
  return p;
}

function readText(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch (_) { return null; }
}

function realDir(dir) {
  try { return fs.realpathSync(dir); } catch (_) { return null; }
}

/**
 * Load the effective theme.
 * @param {{configDir: string, env?: NodeJS.ProcessEnv, home?: string}} opts
 * @returns {{vars: Record<string,string>, watchDirs: string[], files: string[]}}
 */
function loadTheme({ configDir, env = process.env, home = os.homedir() }) {
  const vars = { ...DEFAULTS };
  const watch = new Set([configDir]);
  const files = [];
  const apply = (map) => { for (const k of KEYS) if (Object.prototype.hasOwnProperty.call(map, k) && isValidColor(map[k])) vars[k] = map[k]; };
  const watchFor = (file) => {
    const dir = path.dirname(file);
    watch.add(dir); watch.add(path.dirname(dir));
    const real = realDir(dir); if (real) watch.add(real);
  };

  const explicit = env.WHATSAPP_GLASS_THEME_FILE ? expandHome(env.WHATSAPP_GLASS_THEME_FILE, home) : null;
  const file = explicit || path.join(configDir, 'theme.json');
  const text = readText(file);
  watchFor(file);
  if (text !== null) {
    files.push(file);
    if (file.endsWith('.css')) {
      apply(parseDefineColors(text));
    } else {
      let json = null;
      try { json = JSON.parse(text); } catch (_) { /* invalid JSON: ignored, defaults stay */ }
      if (json && typeof json === 'object') {
        const source = expandHome(json.source, home);
        if (source) {
          const t = readText(source);
          watchFor(source);
          if (t !== null) { files.push(source); apply(parseDefineColors(t)); }
        }
        if (json.colors && typeof json.colors === 'object') apply(json.colors);
      }
    }
  }
  return { vars, watchDirs: [...watch], files };
}

/** The `:root { --wg-*: ... }` block for the injected stylesheet. */
function rootBlock(vars) {
  let s = ':root{\n';
  for (const k of KEYS) s += `  --wg-${k.replace(/_/g, '-')}: ${vars[k]};\n`;
  return s + '}\n';
}

module.exports = { DEFAULTS, KEYS, isValidColor, parseDefineColors, expandHome, loadTheme, rootBlock };
