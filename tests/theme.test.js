'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { DEFAULTS, KEYS, isValidColor, parseDefineColors, expandHome, loadTheme, rootBlock } = require('../src/theme');

const fixture = (n) => path.join(__dirname, 'fixtures', n);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wg-theme-'));

test('isValidColor accepts plain colours only', () => {
  for (const ok of ['#a59cd2', '#abc', '#abcd', '#a59cd2ff', 'rgb(1, 2, 3)', 'rgba(22, 21, 28, 0.62)', 'rgba(0 0 0 / 50%)']) assert.ok(isValidColor(ok), ok);
  for (const bad of ['red', '#12', '#gggggg', 'red; } body { display:none', 'rgba(0,0,0,1); x', 'url(x)', '', null, 42]) assert.ok(!isValidColor(bad), String(bad));
});

test('parseDefineColors reads @define-color lines and drops unsafe values', () => {
  const m = parseDefineColors(fs.readFileSync(fixture('waybar-sample.css'), 'utf8'));
  assert.equal(m.accent, '#3ec9b0');
  assert.equal(m.glass, 'rgba(10, 30, 36, 0.60)');
  assert.equal(m.unrelated, '#123456');
  assert.ok(!('evil' in m));
  assert.ok(!('badhex' in m));
});

test('defaults produce the documented :root block', () => {
  assert.equal(rootBlock(DEFAULTS), fs.readFileSync(fixture('golden-root-default.css'), 'utf8'));
  assert.equal(KEYS.length, 13);
});

test('loadTheme without any file returns defaults', () => {
  const dir = tmp();
  const t = loadTheme({ configDir: dir, env: {}, home: dir });
  assert.deepEqual(t.vars, { ...DEFAULTS });
  assert.deepEqual(t.files, []);
});

test('theme.json colors override defaults; invalid ones are ignored', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'theme.json'), JSON.stringify({ colors: { accent: '#ff8800', text: 'red; }', nonsense: '#000000' } }));
  const { vars } = loadTheme({ configDir: dir, env: {}, home: dir });
  assert.equal(vars.accent, '#ff8800');
  assert.equal(vars.text, DEFAULTS.text);
  assert.ok(!('nonsense' in vars));
});

test('theme.json "source" imports a Waybar-style palette, explicit colors win', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'theme.json'), JSON.stringify({ source: fixture('waybar-sample.css'), colors: { accent2: '#ffffff' } }));
  const { vars, files } = loadTheme({ configDir: dir, env: {}, home: dir });
  assert.equal(vars.accent, '#3ec9b0');
  assert.equal(vars.accent2, '#ffffff');
  assert.equal(files.length, 2);
  assert.equal(rootBlock(vars).replace(/accent2: #ffffff/, 'accent2: #6fd3ff'), fs.readFileSync(fixture('golden-root-sample.css'), 'utf8'));
});

test('WHATSAPP_GLASS_THEME_FILE can point straight at a .css palette', () => {
  const dir = tmp();
  const { vars } = loadTheme({ configDir: dir, env: { WHATSAPP_GLASS_THEME_FILE: fixture('waybar-sample.css') }, home: dir });
  assert.equal(rootBlock(vars), fs.readFileSync(fixture('golden-root-sample.css'), 'utf8'));
});

test('broken theme.json falls back to defaults', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'theme.json'), '{ not json');
  assert.deepEqual(loadTheme({ configDir: dir, env: {}, home: dir }).vars, { ...DEFAULTS });
});

test('expandHome', () => {
  assert.equal(expandHome('~/x/y', '/h'), path.join('/h', 'x/y'));
  assert.equal(expandHome('/abs', '/h'), '/abs');
  assert.equal(expandHome(5, '/h'), null);
});
