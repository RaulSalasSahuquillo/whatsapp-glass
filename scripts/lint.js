'use strict';
// Dependency-free lint: syntax-check every JavaScript file with `node --check` and every shell script with `bash -n`.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', '.git']);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

let failed = 0;
for (const f of walk(ROOT)) {
  const rel = path.relative(ROOT, f);
  try {
    if (f.endsWith('.js')) execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    else if (f.endsWith('.sh')) execFileSync('bash', ['-n', f], { stdio: 'pipe' });
    else continue;
    console.log('ok   ' + rel);
  } catch (e) {
    failed++; console.error('FAIL ' + rel + '\n' + String(e.stderr || e.message));
  }
}
process.exit(failed ? 1 : 0);
