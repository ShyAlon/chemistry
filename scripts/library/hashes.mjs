// Fingerprints: names plus SHA-256 only, in the shape of ingest/<course>/sources.manifest.json.
// The files stay where they are; only this small JSON is written, outside the repo.
import path from 'node:path';

const BLOCKED = /cartoon[\s_-]*guide/i;   // same rule as the importer

export function manifestsFromScan(files, courses, ids) {
  const out = {};
  for (const id of ids) {
    const own = files.filter(f => f.course === id && !f.duplicateOf && !BLOCKED.test(f.rel));
    const names = new Map(), warnings = [];
    const sources = [];
    for (const f of own.sort((a, b) => a.rel.localeCompare(b.rel))) {
      const name = path.basename(f.rel);
      if (names.has(name)) { warnings.push(`${f.rel}: same file name as ${names.get(name)} but different content, only the first is listed`); continue; }
      names.set(name, f.rel);
      sources.push({file: name, sha256: f.sha256});
    }
    for (const f of files.filter(x => x.course === id && x.duplicateOf)) warnings.push(`${f.rel}: same content as ${f.duplicateOf}, not listed twice`);
    if (!sources.length) continue;
    out[id] = {manifest: {course: id, version: 1, note: 'Pinned hashes of the privately supplied source files. The files are never committed.', sources}, warnings};
  }
  return out;
}
