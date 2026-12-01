'use strict';
// Renders the README screenshots from docs/mockup/index.html (fictional data) with the REAL stylesheet and page
// script injected exactly as the app does it. No WhatsApp account, network access or personal data involved.
//
//   npx electron scripts/generate-screenshots.js [--out docs/screenshots]
//   (headless: xvfb-run -a npx electron --ozone-platform=x11 --disable-gpu scripts/generate-screenshots.js)
const { app, BrowserWindow, session } = require('electron');
const fs = require('fs');
const path = require('path');
const { loadTheme } = require('../src/theme');
const { composeCss, readAsset, loadHideScript } = require('../src/style');
const { buildIconSvg } = require('../src/icon');

const ROOT = path.join(__dirname, '..');
const argOut = process.argv.indexOf('--out');
const OUT = path.resolve(argOut > 0 ? process.argv[argOut + 1] : path.join(ROOT, 'docs', 'screenshots'));
const MOCKUP = fs.readFileSync(path.join(ROOT, 'docs', 'mockup', 'index.html'), 'utf8');
const SIZE = { width: 1280, height: 800 };

// Palettes are plain theme.json colour maps (see docs/theming.md).
const PALETTES = {
  violet: {},
  ocean: {
    glass: 'rgba(8, 26, 32, 0.62)', elevated: 'rgba(16, 48, 58, 0.72)', text: '#e4f3f1',
    text2: 'rgba(228, 243, 241, 0.62)', text3: 'rgba(228, 243, 241, 0.38)',
    accent: '#3ec9b0', accent2: '#6fd3ff', on_accent: '#06201c',
  },
  amber: {
    glass: 'rgba(30, 20, 18, 0.62)', elevated: 'rgba(58, 38, 32, 0.72)', text: '#f6ece6',
    text2: 'rgba(246, 236, 230, 0.62)', text3: 'rgba(246, 236, 230, 0.38)',
    accent: '#f0a35e', accent2: '#ef7f9b', on_accent: '#2a170b',
  },
};

const SHOTS = [
  { file: 'chat-violet.png', query: 'scene=chat&frame=1&wp=violet', palette: 'violet' },
  { file: 'chat-ocean.png', query: 'scene=chat&frame=1&wp=ocean', palette: 'ocean' },
  { file: 'loading.png', query: 'scene=loading&frame=1&wp=amber', palette: 'amber' },
  { file: 'emoji-picker.png', query: 'scene=emoji&frame=1&wp=violet', palette: 'violet' },
  { file: 'incoming-call.png', query: 'scene=chat&frame=1&wp=ocean&call=1', palette: 'ocean' },
];

function themeVars(name) {
  const base = loadTheme({ configDir: path.join(ROOT, '.no-such-dir'), env: {} }).vars;
  return { ...base, ...PALETTES[name] };
}

let iconsPage = '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function renderShot(shot, win) {
  await win.loadURL('https://web.whatsapp.com/__shot/mockup?' + shot.query);
  const css = composeCss({ vars: themeVars(shot.palette), baseCss: readAsset('styles/glass.css') }) + '\n' + readAsset('styles/window.css');
  await win.webContents.insertCSS(css);
  // In the framed mock the rounded corners belong to the inner window frame, not to <body>.
  // Hidden windows do not advance CSS animations: jump straight to their end state.
  await win.webContents.insertCSS('body{border-radius:0 !important} *,*::before,*::after{animation-duration:0s !important;animation-delay:0s !important;transition:none !important}');
  await win.webContents.executeJavaScriptInIsolatedWorld(999, [{ code: loadHideScript() }]);
  await sleep(900);
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, shot.file), img.toPNG());
  console.log('wrote', path.join(OUT, shot.file));
}

async function renderIcons(win, setPage) {
  const tiles = Object.keys(PALETTES).map((name) => {
    const svg = buildIconSvg(themeVars(name)).replace(/id="(\w+)"/g, `id="$1-${name}"`).replace(/url\(#(\w+)\)/g, `url(#$1-${name})`);
    return `<figure>${svg}<figcaption>${name}</figcaption></figure>`;
  }).join('');
  const html = `<!doctype html><meta charset=utf-8><style>
    html,body{margin:0;height:100%;font:14px Inter,system-ui,sans-serif;color:#eee}
    body{display:flex;align-items:center;justify-content:center;gap:56px;
      background:radial-gradient(60% 90% at 15% 10%,hsl(262 70% 40%),transparent 60%),radial-gradient(60% 80% at 90% 90%,hsl(190 70% 36%),transparent 60%),#12101c}
    figure{margin:0;text-align:center}svg{width:168px;height:168px;display:block;margin:0 auto 14px}
    figcaption{opacity:.8;letter-spacing:.04em}</style>${tiles}`;
  setPage(html);
  win.setContentSize(960, 360);
  await win.loadURL('https://web.whatsapp.com/__shot/icons');
  await sleep(500);
  fs.writeFileSync(path.join(OUT, 'icons.png'), (await win.webContents.capturePage()).toPNG());
  console.log('wrote', path.join(OUT, 'icons.png'));
}

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ses = session.fromPartition('screenshots-' + process.pid); // in-memory, isolated from any real profile
  ses.protocol.handle('https', (req) => {
    const u = new URL(req.url);
    const headers = { 'content-type': 'text/html; charset=utf-8' };
    if (u.origin === 'https://web.whatsapp.com' && u.pathname === '/__shot/mockup') return new Response(MOCKUP, { headers });
    if (u.origin === 'https://web.whatsapp.com' && u.pathname === '/__shot/icons') return new Response(iconsPage, { headers });
    return new Response('blocked', { status: 404 });
  });
  const win = new BrowserWindow({
    ...SIZE, show: false, frame: false, backgroundColor: '#000000',
    webPreferences: { session: ses, sandbox: true, contextIsolation: true },
  });
  for (const shot of SHOTS) await renderShot(shot, win);
  await renderIcons(win, (html) => { iconsPage = html; });
  win.destroy();
  app.quit();
}).catch((e) => { console.error(e); app.exit(1); });
