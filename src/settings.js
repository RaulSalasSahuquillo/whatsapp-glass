'use strict';
// Small JSON settings store (window geometry, zoom, mute-in-background, first-hide notice).
const fs = require('fs');
const path = require('path');

const DEFAULTS = Object.freeze({
  width: 1100, height: 760, x: null, y: null, maximized: false,
  zoom: 1.0, muteInBackground: true, hideNoticeSeen: false,
});

function createSettings(dir) {
  const file = path.join(dir, 'settings.json');
  const values = { ...DEFAULTS };
  try { Object.assign(values, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (_) { /* first run or unreadable: defaults */ }
  let timer = null;
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        fs.writeFileSync(file + '.tmp', JSON.stringify(values), { mode: 0o600 });
        fs.renameSync(file + '.tmp', file);
      } catch (_) { /* best effort */ }
    }, 400);
  };
  return { values, save };
}

module.exports = { DEFAULTS, createSettings };
