'use strict';
// Checks that relative links and images in every Markdown file point to files (and #anchors) that exist.
// External http(s) links are not fetched. Exit code 1 when something is broken.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', '.git', 'dist']);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (p.endsWith('.md')) out.push(p);
  }
  return out;
}

const slug = (h) => h.trim().toLowerCase().replace(/[`*_~]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');

function anchors(file) {
  const set = new Set();
  let fence = false;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (/^```/.test(line)) fence = !fence;
    const m = !fence && /^#{1,6}\s+(.*)$/.exec(line);
    if (m) set.add(slug(m[1]));
  }
  return set;
}

function check(root = ROOT) {
  const problems = [];
  for (const file of walk(root)) {
    const text = fs.readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
    const re = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let m;
    while ((m = re.exec(text))) {
      const target = m[1];
      if (/^(https?:|mailto:|tel:)/.test(target) || target.startsWith('<')) continue;
      const [rel, hash] = target.split('#');
      const dest = rel ? path.resolve(path.dirname(file), decodeURIComponent(rel)) : file;
      if (!fs.existsSync(dest)) { problems.push(`${path.relative(root, file)}: missing file ${target}`); continue; }
      if (hash && dest.endsWith('.md') && !anchors(dest).has(hash.toLowerCase())) problems.push(`${path.relative(root, file)}: missing anchor ${target}`);
    }
  }
  return problems;
}

if (require.main === module) {
  const problems = check();
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('All relative Markdown links resolve.');
}
module.exports = { check };
