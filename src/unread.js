'use strict';
// Publishes the unread-message count to a small file (for status bars and scripts) and to the window title.
const fs = require('fs');

function createUnreadTracker({ file, log }) {
  let count = 0;
  const write = (n) => {
    if (!file) return;
    try { fs.writeFileSync(file + '.tmp', n + '\n'); fs.renameSync(file + '.tmp', file); } catch (_) { /* best effort */ }
  };
  return {
    get count() { return count; },
    file,
    write,
    set(n) { if (n !== count) { count = n; write(n); log('unread', n); } },
    clear() { try { if (file) fs.rmSync(file, { force: true }); } catch (_) { /* ignore */ } },
  };
}

/** "(3) WhatsApp" -> 3; anything else -> 0. */
function parseUnreadFromTitle(title) {
  const m = /^\((\d+)\)/.exec(title || '');
  return m ? parseInt(m[1], 10) : 0;
}

module.exports = { createUnreadTracker, parseUnreadFromTitle };
