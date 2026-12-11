import fs from 'node:fs';
import path from 'node:path';

const inside = (parent, child) => {
  const rel = path.relative(parent, child);
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel));
};

// Walk the destination one component at a time. Do not traverse links or shared writable
// directories. A trusted-owner sticky ancestor (e.g. /tmp on Linux) protects owned child entries.
export function privateOutputRoot(base, repoRoot, inputRoot, {create = true} = {}) {
  const dst = path.isAbsolute(base) ? base : process.cwd() + path.sep + base;
  const parts = dst.split(path.sep).filter(p => p && p !== '.');
  if (parts.includes('..')) throw new Error('report destination cannot contain parent traversal');
  const target = path.resolve(dst), repo = fs.realpathSync(repoRoot), input = fs.realpathSync(inputRoot);
  if (inside(repo, target)) throw new Error('refusing to write reports inside the repo');
  if (inside(input, target)) throw new Error('report destination must be outside the input folder');
  let cur = path.parse(target).root;
  const uid = process.getuid();
  for (const part of parts) {
    cur = path.join(cur, part);
    let st;
    try { st = fs.lstatSync(cur); }
    catch (err) {
      if (err.code !== 'ENOENT') throw err;
      if (!create) return null;
      fs.mkdirSync(cur, {mode: 0o700});
      st = fs.lstatSync(cur);
    }
    if (!st.isDirectory() || st.isSymbolicLink()) throw new Error('report destination contains a symlink or non-directory: ' + cur);
    const stickyAncestor = cur !== target && (st.mode & 0o1000);
    if ((st.uid !== uid && st.uid !== 0) || ((st.mode & 0o022) && !stickyAncestor) || (cur === target && st.uid !== uid)) {
      throw new Error('report destination is in a shared or unowned directory: ' + cur);
    }
  }
  return target;
}

export function createPrivateReport(base, repoRoot, inputRoot) {
  return fs.mkdtempSync(path.join(privateOutputRoot(base, repoRoot, inputRoot), 'run-'));
}

export function writePrivateFile(file, data) {
  fs.writeFileSync(file, data, {flag: 'wx', mode: 0o600});
}
