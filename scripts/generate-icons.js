'use strict';
// Regenerates the bundled default icon (assets/icons/icon.svg + icon.png) from the default theme.
//   npx electron scripts/generate-icons.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { DEFAULTS } = require('../src/theme');
const { buildIconSvg } = require('../src/icon');

const OUT = path.join(__dirname, '..', 'assets', 'icons');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const svg = buildIconSvg(DEFAULTS);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'icon.svg'), svg);
  const win = new BrowserWindow({ show: false, width: 256, height: 256, transparent: true, frame: false, webPreferences: { sandbox: true } });
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
    '<html><body style="margin:0;background:transparent"><img style="width:256px;height:256px;display:block" src="data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') + '"></body></html>'));
  await new Promise((r) => setTimeout(r, 300));
  fs.writeFileSync(path.join(OUT, 'icon.png'), (await win.webContents.capturePage()).toPNG());
  console.log('wrote', OUT);
  app.quit();
});
