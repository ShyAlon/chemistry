// One offline page. Only file names, hashes, timestamps and intake states, no source contents.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const LABEL = {
  arrival: {'local-only': 'new in folder', changed: 'changed in folder', 'in-folder': 'in folder', replaced: 'older pinned version', 'not-in-folder': 'not in folder', 'not-scanned': 'not readable yet', 'not-checked': 'folder not checked'},
  mapping: {none: 'not mapped', partial: 'partly mapped', full: 'fully mapped', unknown: 'unknown'},
  review: {none: 'no review', pending: 'review pending', reviewed: 'reviewed', stale: 'review out of date', unknown: 'unknown'},
  live: {live: 'live (build verified)', unknown: 'unknown'}
};
const columns = ['File', 'Order', 'Arrival', 'Pinned', 'Mapping', 'Review', 'Live', 'Lessons', 'Hash'];
const order = r => r.order.n !== null ? `#${esc(r.order.n)} <span class="s">from filename</span>` : r.mtime ? `<time datetime="${esc(r.mtime)}">${esc(r.mtime.replace('T', ' ').replace(/\.\d+Z$/, ' UTC'))}</time> <span class="s">local modification time, not release date</span>` : 'Unknown';
const row = r => {
  const cells = [
    `<strong>${esc(r.name)}</strong>${r.localPath && r.localPath !== r.name ? `<div class="s">${esc(r.localPath)}</div>` : ''}`,
    order(r), esc(LABEL.arrival[r.arrival] || r.arrival), r.pinned ? 'pinned' : 'not pinned',
    `${esc(LABEL.mapping[r.mapping])}${r.note ? `<div class="s">${esc(r.note)}</div>` : ''}`,
    esc(LABEL.review[r.review]), esc(LABEL.live[r.live]), esc(r.topics.join(', ') || 'None linked'), esc((r.sha256 || '').slice(0, 10) || 'Unknown')];
  return `<tr role="row" class="m-${esc(r.mapping)} r-${esc(r.review)} l-${esc(r.live)}">${cells.map((value, i) => `<td role="cell"><span class="mobile-label" aria-hidden="true">${columns[i]}</span><div class="value"${i === 0 ? ' dir="auto"' : ''}>${value}</div></td>`).join('')}</tr>`;
};
const table = (rows, title) => rows?.length ? `<h3>${esc(title)}</h3><table role="table" aria-label="${esc(title)}"><thead role="rowgroup"><tr role="row">${columns.map(c => `<th scope="col" role="columnheader">${c}</th>`).join('')}</tr></thead><tbody role="rowgroup">${rows.map(row).join('')}</tbody></table>` : '';
export function renderStatusHtml(model, {titles = {}, generated = new Date().toISOString()} = {}) {
  const live = model.live || {state: 'unknown'};
  const liveLine = `${live.state === 'live' ? `Worker ${live.deployedVersion} verified.` : 'Live status unknown.'} ${live.reason || ''}`;
  const body = model.courses.map(c => {
    const lessons = (c.attention || []).filter(r => r.order.kind !== 'recitation');
    const recitations = (c.attention || []).filter(r => r.order.kind === 'recitation');
    return `<section><h2>${esc(titles[c.course] || c.course)}</h2>${table(lessons, 'Needs attention: lessons and materials')}${table(recitations, 'Needs attention: recitation sheets')}${lessons.length || recitations.length ? '' : '<h3>Needs attention</h3><p>Nothing new or unprocessed was identified.</p>'}${table(c.lectures, 'All lessons and materials')}${table(c.recitations, 'All recitation sheets')}</section>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Intake status</title><style>
body{font:15px/1.42 system-ui;margin:16px;background:#101820;color:#e8eef2}section{margin-block:26px}table{border-collapse:collapse;width:100%;margin-bottom:20px}th,td{border-bottom:1px solid #2a3a46;padding:7px 8px;text-align:start;vertical-align:top;overflow-wrap:anywhere}th,.s,p{color:#afc0cc}.s{font-size:.88em}.l-live td:nth-child(7) .value{color:#7be3a5}.r-stale td:nth-child(6) .value,.r-pending td:nth-child(6) .value{color:#ffd37a}.m-unknown td:nth-child(5) .value,.l-unknown td:nth-child(7) .value{color:#c6b9ff}.mobile-label{display:none}
@media(max-width:840px){body{margin:12px}table,tbody{display:block}thead{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}tbody tr{display:block;margin:0 0 12px;padding:5px 11px;border:1px solid #344956;border-radius:8px;background:#17232d}td{display:grid;grid-template-columns:minmax(76px,26%) minmax(0,1fr);gap:8px;border:0;padding:3px 0}.mobile-label{display:block;color:#afc0cc}td:first-child{border-bottom:1px solid #344956;padding:6px 0 8px;margin-bottom:5px}}
</style></head><body><h1>Intake status</h1><p>${esc(liveLine)} Generated ${esc(generated)}.</p><p>Numbered files first, highest number first. Unnumbered files fall back to local modification time. This report contains no source text or images.</p>${body}</body></html>`;
}
