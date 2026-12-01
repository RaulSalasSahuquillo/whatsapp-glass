'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { composeCss, buildStylesheet, loadHideScript, readAsset } = require('../src/style');
const { DEFAULTS, rootBlock } = require('../src/theme');

test('composeCss = :root block + base CSS (+ user CSS with a marker)', () => {
  const base = 'a{b:c}\n';
  assert.equal(composeCss({ vars: DEFAULTS, baseCss: base }), rootBlock(DEFAULTS) + base);
  const withUser = composeCss({ vars: DEFAULTS, baseCss: base, userCss: 'x{y:z}' });
  assert.ok(withUser.endsWith('\n/* user.css */\nx{y:z}'));
});

test('empty user.css is still appended (matches the previous emitter)', () => {
  assert.ok(composeCss({ vars: DEFAULTS, baseCss: '', userCss: '' }).includes('/* user.css */'));
});

test('buildStylesheet includes the glass sheet, the window tweaks and user.css', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wg-style-'));
  fs.writeFileSync(path.join(dir, 'user.css'), '#side{outline:1px solid red}');
  const css = buildStylesheet({ vars: DEFAULTS, configDir: dir });
  assert.ok(css.startsWith(':root{'));
  assert.ok(css.includes('WhatsApp Glass'));
  assert.ok(css.includes('#side{outline:1px solid red}'));
  assert.ok(css.trimEnd().endsWith('overflow: hidden; }'));
});

test('bundled assets exist and are English', () => {
  assert.ok(readAsset('styles/glass.css').length > 10000);
  assert.ok(loadHideScript().includes('MutationObserver'));
  assert.ok(!/[\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1]/.test(readAsset('styles/glass.css').replace('no le\u00edd', '')));
});
