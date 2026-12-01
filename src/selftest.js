'use strict';
// Only with WHATSAPP_GLASS_SELFTEST=<mode>: automatic checks against a locally served https://web.whatsapp.com origin
// (WhatsApp is never contacted, except in `smoke` mode which loads the real sign-in page).
// Modes: webrtc (loopback call), notif (notification behaviour), mockup (static mock page), smoke (real sign-in page).
// Prints `WGRESULT {json}` lines and exits.
const { BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const PAGE_WEBRTC = `<!doctype html><meta charset=utf-8><title>selftest</title><body><video id=v autoplay muted></video><script>
(async () => {
  const r = {};
  const sleep = (ms) => new Promise((o) => setTimeout(o, ms));
  try {
    r.rtcPeerConnectionType = typeof RTCPeerConnection;
    r.userAgent = navigator.userAgent;
    r.chromium = (/Chrome\\/([\\d.]+)/.exec(navigator.userAgent) || [])[1];
    r.secureContext = isSecureContext; r.origin = location.origin;
    const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: { width: 640, height: 480 } });
    r.getUserMedia = { audio: s.getAudioTracks().length, video: s.getVideoTracks().length };
    const a = new RTCPeerConnection(), b = new RTCPeerConnection();
    a.onicecandidate = (e) => e.candidate && b.addIceCandidate(e.candidate);
    b.onicecandidate = (e) => e.candidate && a.addIceCandidate(e.candidate);
    const remote = new MediaStream(); b.ontrack = (e) => remote.addTrack(e.track);
    s.getTracks().forEach((t) => a.addTrack(t, s));
    await a.setLocalDescription(await a.createOffer());
    await b.setRemoteDescription(a.localDescription);
    await b.setLocalDescription(await b.createAnswer());
    await a.setRemoteDescription(b.localDescription);
    for (let i = 0; i < 100 && !(a.connectionState === 'connected' && b.connectionState === 'connected'); i++) await sleep(100);
    r.state = { a: a.connectionState, b: b.connectionState, ice: b.iceConnectionState };
    document.getElementById('v').srcObject = remote;
    await sleep(3000);
    const st = await b.getStats(); r.inbound = {};
    st.forEach((x) => {
      if (x.type === 'inbound-rtp') r.inbound[x.kind] = { bytesReceived: x.bytesReceived, packetsReceived: x.packetsReceived, framesDecoded: x.framesDecoded, framesReceived: x.framesReceived, totalSamplesReceived: x.totalSamplesReceived, frameWidth: x.frameWidth, frameHeight: x.frameHeight };
    });
    r.videoElement = { w: document.getElementById('v').videoWidth, h: document.getElementById('v').videoHeight };
    r.notificationPermission = Notification.permission;
    window.__a = a; window.__b = b; window.__s = s;
    r.ok = true;
  } catch (e) { r.error = String(e && e.name) + ': ' + String(e && e.message); }
  console.log('WGRESULT ' + JSON.stringify({ test: 'webrtc', ...r }));
})();
</script>`;

const PAGE_FOREIGN = `<!doctype html><meta charset=utf-8><title>foreign</title><script>
(async () => {
  const r = { origin: location.origin };
  try { await navigator.mediaDevices.getUserMedia({ audio: true, video: true }); r.getUserMedia = 'GRANTED (bad)'; } catch (e) { r.getUserMedia = 'denied: ' + e.name; }
  try { r.notificationsPermission = (await navigator.permissions.query({ name: 'notifications' })).state; } catch (e) { r.notificationsPermission = 'err ' + e.name; }
  try { r.cameraPermission = (await navigator.permissions.query({ name: 'camera' })).state; } catch (e) { r.cameraPermission = 'err ' + e.name; }
  try { r.geolocation = await new Promise((ok) => navigator.geolocation.getCurrentPosition(() => ok('GRANTED (bad)'), (e) => ok('denied: ' + e.code))); } catch (e) { r.geolocation = 'err'; }
  try { await navigator.clipboard.readText(); r.clipboardRead = 'GRANTED (bad)'; } catch (e) { r.clipboardRead = 'denied: ' + e.name; }
  console.log('WGRESULT ' + JSON.stringify({ test: 'foreign-origin-permissions', ...r }));
})();
</script>`;

const PAGE_NOTIF = `<!doctype html><meta charset=utf-8><title>WhatsApp</title><body><script>
const sleep = (ms) => new Promise((o) => setTimeout(o, ms));
window.__phase = async (f) => {
  if (f === 'hidden') {
    new Notification('Alice', { body: 'hi, are you coming?', tag: 'chat-alice' });
    await sleep(400);
    new Notification('Alice', { body: 'second message (replaces the previous one)', tag: 'chat-alice' });
    await sleep(400);
    new Notification('Book club', { body: 'Bob: just arrived', tag: 'chat-book-club' });
    await sleep(400);
    document.title = '(3) WhatsApp';
  } else if (f === 'visible') {
    new Notification('Dave', { body: 'this notification must NOT appear (window in view)', tag: 'chat-dave' });
  } else if (f === 'call') {
    new Notification('Carol', { body: 'Incoming voice call', tag: 'call-carol' });
  } else if (f === 'zero') { document.title = 'WhatsApp'; }
  return 'ok';
};
</script>`;

function readMockup() {
  try { return fs.readFileSync(path.join(__dirname, '..', 'docs', 'mockup', 'index.html'), 'utf8'); } catch (_) { return '<title>mockup missing</title>'; }
}

function prepare({ ses, log }) {
  const mode = (process.env.WHATSAPP_GLASS_SELFTEST || '').split('?')[0];
  if (mode === 'smoke') return; // real network: no interception
  const ORIGIN = 'https://web.whatsapp.com';
  const pages = { webrtc: PAGE_WEBRTC, notif: PAGE_NOTIF, mockup: readMockup() };
  ses.protocol.handle('https', (req) => {
    const u = new URL(req.url);
    const headers = { 'content-type': 'text/html; charset=utf-8' };
    if (u.origin === ORIGIN && u.pathname.startsWith('/__wg_selftest/')) {
      return new Response(pages[u.pathname.split('/')[2]] || '<title>?</title>', { headers });
    }
    if (u.host === 'foreign.example') return new Response(PAGE_FOREIGN, { headers });
    return new Response('blocked in self-test', { status: 404 });
  });
}

function run({ app, win, log, show, hide, state }) {
  const mode = (process.env.WHATSAPP_GLASS_SELFTEST || '').split('?')[0];
  const sleep = (ms) => new Promise((o) => setTimeout(o, ms));
  const out = (o) => console.log('WGRESULT ' + JSON.stringify(o));
  const finish = (c) => setTimeout(() => app.exit(c || 0), 300);
  const relay = (wc) => wc.on('console-message', (e, ...a) => {
    const m = typeof e.message === 'string' ? e.message : a[1];
    if (typeof m === 'string' && m.startsWith('WGRESULT ')) console.log(m);
  });
  relay(win.webContents);
  const loaded = () => new Promise((o) => win.webContents.once('did-finish-load', o));

  if (mode === 'webrtc') {
    // Foreign origin with the same session: every permission must be denied.
    const foreign = new BrowserWindow({ show: false, webPreferences: { partition: 'persist:wa', sandbox: true, contextIsolation: true } });
    relay(foreign.webContents);
    foreign.loadURL('https://foreign.example/');
    // Navigation away from the WhatsApp page must be blocked.
    setTimeout(async () => {
      const before = win.webContents.getURL();
      await win.webContents.executeJavaScript("location.href='https://example.org/x'").catch(() => {});
      await sleep(1500);
      const after = win.webContents.getURL();
      out({ test: 'external-navigation', before, after, blocked: before === after });
      await win.webContents.executeJavaScript("window.open('https://example.org/y'); 1").catch(() => {});
      await sleep(500);
      out({ test: 'window.open', urlAfterOpen: win.webContents.getURL(), windows: BrowserWindow.getAllWindows().length });
    }, 9000);
    setTimeout(() => {
      out({ test: 'main-state', ...state(), rss_MB: Math.round(process.memoryUsage().rss / 1048576) });
      finish(0);
    }, 12500);
  } else if (mode === 'mockup') {
    setTimeout(() => finish(0), 14000);
  } else if (mode === 'smoke') {
    // Real sign-in page: checks that the stylesheet was injected and the window is transparent. No login.
    (async () => {
      await loaded(); await sleep(6000);
      const info = await win.webContents.executeJavaScript(`({
        url: location.href,
        accentVar: getComputedStyle(document.documentElement).getPropertyValue('--wg-accent').trim(),
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        title: document.title
      })`).catch((e) => ({ error: String(e) }));
      out({ test: 'smoke', ...info });
      if (process.env.WHATSAPP_GLASS_SHOT) {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(process.env.WHATSAPP_GLASS_SHOT, img.toPNG());
        out({ test: 'smoke', screenshot: process.env.WHATSAPP_GLASS_SHOT });
      }
      finish(0);
    })();
  } else if (mode === 'notif') {
    (async () => {
      await loaded(); await sleep(1200);
      const ev = (f) => win.webContents.executeJavaScript(`__phase(${JSON.stringify(f)})`);
      hide(); await sleep(500);
      out({ test: 'notif', phase: 'hidden', visible: win.isVisible() });
      await ev('hidden'); await sleep(1500);
      out({ test: 'notif', phase: 'after-hidden', unread: state().unread, title: win.getTitle() });
      show(); await sleep(1200); hide(); await sleep(600); show(); win.focus(); const t0 = Date.now();
      for (let i = 0; i < 40 && !win.isFocused(); i++) {
        // Optional compositor nudge on Hyprland (ignored when hyprctl is not installed).
        if (i === 10) require('child_process').execFile('hyprctl', ['dispatch', 'focuswindow', 'pid:' + process.pid], () => {});
        await sleep(250);
      }
      out({ test: 'notif', waitForFocus_ms: Date.now() - t0 });
      out({ test: 'notif', phase: 'visible', visible: win.isVisible(), focused: win.isFocused() });
      await ev('visible'); await sleep(1000);
      hide(); await sleep(500);
      await ev('call'); await sleep(1500);
      out({ test: 'notif', phase: 'after-call', visible: win.isVisible(), focused: win.isFocused() });
      await ev('zero'); await sleep(600);
      out({ test: 'notif', phase: 'final', unread: state().unread });
      finish(0);
    })();
  }
}

module.exports = { prepare, run };
