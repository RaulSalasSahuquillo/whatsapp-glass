'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRgb, mix, buildIconSvg } = require('../src/icon');
const { DEFAULTS } = require('../src/theme');

test('parseRgb handles hex, rgb() and garbage', () => {
  assert.deepEqual(parseRgb('#a59cd2'), [165, 156, 210]);
  assert.deepEqual(parseRgb('rgba(22, 21, 28, 0.62)'), [22, 21, 28]);
  assert.equal(parseRgb('nope'), null);
});

test('mix interpolates channel-wise', () => {
  assert.deepEqual(mix([0, 0, 0], [255, 255, 255], 0.5), [128, 128, 128]);
});

test('icon SVG is well-formed and follows the theme accent', () => {
  const a = buildIconSvg(DEFAULTS);
  const b = buildIconSvg({ ...DEFAULTS, accent: '#00aa88', accent2: '#0088cc' });
  assert.ok(a.startsWith('<svg') && a.trimEnd().endsWith('</svg>'));
  assert.notEqual(a, b);
  assert.equal(buildIconSvg(DEFAULTS), a, 'deterministic');
});

test('icon falls back to default colours on unparseable values', () => {
  assert.equal(buildIconSvg({}), buildIconSvg({ accent: '#a59cd2', accent2: '#a59cd2', glass: 'rgba(22, 21, 28, 0.62)' }));
});
