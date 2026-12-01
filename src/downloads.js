'use strict';
// Download handling: files go to the system Downloads folder with a safe, non-clobbering name.
const fs = require('fs');
const path = require('path');

/** Strip path components and control characters; never return an empty name. */
function sanitizeFilename(name) {
  const base = path.basename(String(name || '')).replace(/[\x00-\x1f]/g, '_');
  return base || 'download';
}

/** "name.ext", then "name (1).ext", "name (2).ext", ... until a free path is found. */
function uniqueDestination(dir, filename, exists = fs.existsSync) {
  const base = sanitizeFilename(filename);
  const { name, ext } = path.parse(base);
  let dest = path.join(dir, base);
  for (let i = 1; exists(dest); i++) dest = path.join(dir, `${name} (${i})${ext}`);
  return dest;
}

function attachDownloads(ses, { app, shell, notify }) {
  ses.on('will-download', (_e, item) => {
    const dest = uniqueDestination(app.getPath('downloads'), item.getFilename());
    item.setSavePath(dest);
    item.once('done', (_ev, state) => {
      if (state === 'completed') notify('Download complete', path.basename(dest), () => shell.showItemInFolder(dest));
      else notify('Download failed', path.basename(dest));
    });
  });
}

module.exports = { sanitizeFilename, uniqueDestination, attachDownloads };
