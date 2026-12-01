'use strict';
// Repository hygiene: documentation links, package metadata, script permissions, no leftovers.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { check } = require('../scripts/check-links');

const ROOT = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

test('relative Markdown links and anchors resolve', () => {
  assert.deepEqual(check(), []);
});

test('package.json is complete', () => {
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.main, 'src/main.js');
  assert.ok(pkg.engines.node);
  assert.match(pkg.devDependencies.electron, /^\^34/);
  assert.ok(!pkg.dependencies, 'no runtime dependencies');
  for (const s of ['start', 'test', 'lint', 'screenshots']) assert.ok(pkg.scripts[s], s);
});

test('shell scripts are executable', () => {
  const dir = path.join(ROOT, 'scripts');
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.sh'))) {
    assert.ok(fs.statSync(path.join(dir, f)).mode & 0o100, f + ' must be executable');
  }
});

test('no Rust/WebKit leftovers and no build artefacts', () => {
  for (const p of ['Cargo.toml', 'Cargo.lock', 'target', 'recursos', 'electron']) {
    assert.ok(!fs.existsSync(path.join(ROOT, p)), p + ' must not exist');
  }
});

test('community and legal files exist', () => {
  for (const f of ['README.md', 'LICENSE', 'CODE_OF_CONDUCT.md', 'SECURITY.md', 'ACCESSIBILITY.md', 'CONTRIBUTING.md',
    'CHANGELOG.md', 'SUPPORT.md', 'THIRD_PARTY_NOTICES.md', '.gitignore', '.editorconfig', '.github/workflows/ci.yml',
    '.github/dependabot.yml', '.github/CODEOWNERS', '.github/PULL_REQUEST_TEMPLATE.md']) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  }
});
