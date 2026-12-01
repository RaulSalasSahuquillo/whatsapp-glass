'use strict';
// Rasterises the themed icon and exports it to the user's icon theme so launchers and notifications use it.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { BrowserWindow, nativeImage } = require('electron');
const { APP_ID } = require('./config');
const { buildIconSvg } = require('./icon');

function createAppIcon({ iconRoot, log, noExport, getWindow }) {
  const svgPath = path.join(iconRoot, 'scalable', 'apps', APP_ID + '.svg');
  const pngPath = path.join(iconRoot, '256x256', 'apps', APP_ID + '.png');
  const bundled = [path.join(__dirname, '..', 'assets', 'icons', 'icon.png')].find((p) => fs.existsSync(p));
  let themed = null;
  let signature = '';

  const writeAtomic = (file, data) => {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + '.tmp' + process.pid;
      fs.writeFileSync(tmp, data);
      fs.renameSync(tmp, file);
    } catch (e) { log('icon', file, e.message); }
  };

  return {
    /** Current icon: themed if generated, else the bundled PNG. */
    image: () => themed || (bundled ? nativeImage.createFromPath(bundled) : undefined),

    /** Regenerate from the theme variables; no-op when nothing changed. */
    async update(vars) {
      if (!vars || noExport) return;
      try {
        const svg = buildIconSvg(vars);
        if (svg === signature) return;
        signature = svg;
        writeAtomic(svgPath, svg);
        const w = new BrowserWindow({ show: false, width: 256, height: 256, transparent: true, frame: false, webPreferences: { sandbox: true } });
        await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
          '<html><body style="margin:0;background:transparent"><img style="width:256px;height:256px;display:block" src="data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') + '"></body></html>'));
        await new Promise((r) => setTimeout(r, 150));
        const img = await w.webContents.capturePage();
        w.destroy();
        if (!img.isEmpty()) {
          themed = img;
          writeAtomic(pngPath, img.toPNG());
          const win = getWindow();
          if (win && !win.isDestroyed()) { try { win.setIcon(img); } catch (_) { /* ignore */ } }
        }
        try { spawn('gtk-update-icon-cache', ['-q', '-t', iconRoot], { stdio: 'ignore' }).on('error', () => {}); } catch (_) { /* optional tool */ }
        log('icon updated');
      } catch (e) { log('icon', e.message); }
    },
  };
}

module.exports = { createAppIcon };
