// Minimal iCalendar writer for study blocks. Floating local times (no timezone),
// so the blocks land at the same wall-clock time in whatever calendar imports them.
const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const stamp=(date,time)=>date.replace(/-/g,'')+'T'+time.replace(':','')+'00';
// RFC 5545 line folding at 75 octets, never splitting a UTF-8 character.
export function fold(line){
 const enc=new TextEncoder(),out=[];let cur='',len=0,limit=75;
 for(const ch of line){const n=enc.encode(ch).length;if(len+n>limit){out.push(cur);cur=' ';len=1;limit=75}cur+=ch;len+=n}
 out.push(cur);return out.join('\r\n');
}
// DTSTART and DTEND are floating local times on purpose: the same wall clock on any device, no VTIMEZONE block.
export function buildICS(blocks,{now=new Date(),label='לימוד'}={}){
 const z=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chemistry//Study planner//HE','CALSCALE:GREGORIAN'];
 blocks.forEach((b,i)=>lines.push('BEGIN:VEVENT',`UID:spectra-${b.eventId}-${b.date}-${b.start.replace(':','')}@spectra-chemistry`,'DTSTAMP:'+z,'DTSTART:'+stamp(b.date,b.start),'DTEND:'+stamp(b.date,b.end),'SUMMARY:'+esc(label+': '+b.title),'END:VEVENT'));
 lines.push('END:VCALENDAR');
 return lines.map(fold).join('\r\n')+'\r\n';
}
