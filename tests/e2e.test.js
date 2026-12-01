'use strict';
// Runs the built-in Electron self-tests (WebRTC loopback, permission policy, navigation blocking).
// Skipped unless WG_E2E=1 and an Electron binary is available (ELECTRON_BIN, or node_modules after `npm install`).
// Needs a display; on a headless machine wrap it: xvfb-run -a npm run test:e2e
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const electron = process.env.ELECTRON_BIN || path.join(ROOT, 'node_modules', 'electron', 'dist', 'electron');
const enabled = process.env.WG_E2E === '1' && fs.existsSync(electron);

function selftest(mode) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wg-e2e-'));
  const r = spawnSync(electron, ['--ozone-platform=' + (process.env.WG_E2E_OZONE || 'x11'), '--disable-gpu', ROOT], {
    encoding: 'utf8', timeout: 90000,
    env: {
      ...process.env, WHATSAPP_GLASS_SELFTEST: mode, WHATSAPP_GLASS_NO_ICON: '1',
      WHATSAPP_GLASS_DATA: path.join(tmp, 'data'), WHATSAPP_GLASS_CONFIG: path.join(tmp, 'cfg'),
      WHATSAPP_GLASS_UNREAD: path.join(tmp, 'unread'), XDG_DATA_HOME: path.join(tmp, 'xdg'),
    },
  });
  return (r.stdout || '').split('\n').filter((l) => l.startsWith('WGRESULT ')).map((l) => JSON.parse(l.slice(9)));
}

test('WebRTC loopback, permission policy and navigation blocking', { skip: !enabled, timeout: 120000 }, () => {
  const res = selftest('webrtc');
  const by = (t) => res.find((x) => x.test === t);
  assert.equal(by('webrtc').ok, true);
  assert.equal(by('webrtc').state.a, 'connected');
  assert.ok(by('webrtc').inbound.video.framesDecoded > 0);
  const foreign = by('foreign-origin-permissions');
  assert.match(foreign.getUserMedia, /^denied/);
  assert.match(foreign.geolocation, /^denied/);
  assert.equal(by('external-navigation').blocked, true);
});
