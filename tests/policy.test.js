'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isTrustedOrigin, isPermissionAllowed, isPermissionCheckAllowed, isExternalUrlAllowed, ALLOWED_PERMISSIONS } = require('../src/policy');
const { classifyNotification } = require('../src/notification-rules');
const { sanitizeFilename, uniqueDestination } = require('../src/downloads');
const { parseUnreadFromTitle } = require('../src/unread');
const { resolvePaths } = require('../src/config');

const WA = 'https://web.whatsapp.com/';

test('only the exact WhatsApp Web origin is trusted', () => {
  assert.ok(isTrustedOrigin(WA));
  assert.ok(isTrustedOrigin(WA + 'path?q=1'));
  for (const u of ['http://web.whatsapp.com/', 'https://web.whatsapp.com.evil.example/', 'https://evil.example/web.whatsapp.com', 'https://whatsapp.com/', 'about:blank', 'not a url', '']) assert.ok(!isTrustedOrigin(u), u);
});

test('permission requests: allowed set, WhatsApp origin only, top frame must match for sub-frames', () => {
  assert.ok(isPermissionAllowed('media', WA));
  assert.ok(isPermissionAllowed('notifications', WA, WA));
  assert.ok(!isPermissionAllowed('media', 'https://evil.example/'));
  assert.ok(!isPermissionAllowed('media', WA, 'https://evil.example/'));
  for (const p of ['geolocation', 'clipboard-read', 'midi', 'usb', 'openExternal', 'idle-detection']) assert.ok(!isPermissionAllowed(p, WA), p);
  assert.ok(ALLOWED_PERMISSIONS.has('display-capture'));
});

test('permission checks need a trusted origin and trusted details URL', () => {
  assert.ok(isPermissionCheckAllowed('media', 'https://web.whatsapp.com', WA));
  assert.ok(isPermissionCheckAllowed('media', 'https://web.whatsapp.com', undefined));
  assert.ok(!isPermissionCheckAllowed('media', 'https://web.whatsapp.com', 'https://evil.example/'));
  assert.ok(!isPermissionCheckAllowed('media', 'https://evil.example', undefined));
});

test('external URLs: https, tel and mailto only', () => {
  for (const u of ['https://example.org/', 'tel:+000', 'mailto:someone@example.org']) assert.ok(isExternalUrlAllowed(u), u);
  for (const u of ['http://example.org/', 'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', 'ssh://host', 'garbage']) assert.ok(!isExternalUrlAllowed(u), u);
});

test('notification classification: calls vs messages, grouping key', () => {
  assert.equal(classifyNotification({ title: 'Carol', body: 'Incoming voice call', tag: 'call-carol' }).isCall, true);
  assert.equal(classifyNotification({ title: 'Carol', body: 'Llamada de voz entrante', tag: '' }).isCall, true);
  assert.equal(classifyNotification({ title: 'Alice', body: 'hi, are you coming?', tag: 'chat-alice' }).isCall, false);
  assert.equal(classifyNotification({ title: 'Alice', body: 'x', tag: 'chat-alice' }).key, 'chat-alice');
  assert.equal(classifyNotification({ title: 'Alice', body: 'x' }).key, 'alice');
  assert.equal(classifyNotification({}).title, 'WhatsApp');
});

test('unread count is parsed from the page title', () => {
  assert.equal(parseUnreadFromTitle('(3) WhatsApp'), 3);
  assert.equal(parseUnreadFromTitle('WhatsApp'), 0);
  assert.equal(parseUnreadFromTitle(''), 0);
  assert.equal(parseUnreadFromTitle('(x) WhatsApp'), 0);
});

test('download names are sanitised and never overwrite', () => {
  assert.equal(sanitizeFilename('../../etc/passwd'), 'passwd');
  assert.equal(sanitizeFilename('a\u0001b.txt'), 'a_b.txt');
  assert.equal(sanitizeFilename(''), 'download');
  const taken = new Set(['/d/note.txt', '/d/note (1).txt']);
  assert.equal(uniqueDestination('/d', 'note.txt', (p) => taken.has(p)), '/d/note (2).txt');
  assert.equal(uniqueDestination('/d', 'fresh.txt', (p) => taken.has(p)), '/d/fresh.txt');
});

test('paths honour XDG variables and overrides', () => {
  const p = resolvePaths({ XDG_DATA_HOME: '/x/data', XDG_CONFIG_HOME: '/x/cfg', XDG_RUNTIME_DIR: '/run/u' }, '/home/u');
  assert.equal(p.dataDir, '/x/data/whatsapp-glass/data');
  assert.equal(p.configDir, '/x/cfg/whatsapp-glass');
  assert.equal(p.unreadFile, '/run/u/whatsapp-glass.unread');
  const d = resolvePaths({}, '/home/u');
  assert.equal(d.dataDir, '/home/u/.local/share/whatsapp-glass/data');
  assert.equal(d.unreadFile, null);
  assert.equal(resolvePaths({ WHATSAPP_GLASS_DATA: '/t' }, '/home/u').dataDir, '/t');
});
