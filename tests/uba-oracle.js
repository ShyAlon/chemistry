// A small Unicode Bidirectional Algorithm (UAX #9) for a right-to-left paragraph whose only
// directional controls are isolates (what src/bidi.js emits). Used by the bidi tests as an oracle
// for how a browser orders a normalized string; it is not used by the app.
const LRI='\u2066',RLI='\u2067',FSI='\u2068',PDI='\u2069';
const BR={'(':')','[':']','{':'}'},CLOSE=new Set(Object.values(BR));
export function charType(c){
 if(c===LRI)return 'LRI';if(c===RLI)return 'RLI';if(c===PDI)return 'PDI';if(c===FSI)return 'FSI';
 if(/[\u0590-\u05ff\u200f]/.test(c))return 'R';
 if(/[\u0600-\u06ff]/.test(c))return 'AL';
 if(/[0-9\u00b2\u00b3\u00b9\u2070\u2074-\u2079\u2080-\u2089]/.test(c))return 'EN';
 if(/[+\-\u2212]/.test(c))return 'ES';
 if(/[#$%\u00a2-\u00a5\u00b0\u00b1\u2030-\u2034\u20a0-\u20cf]/.test(c))return 'ET';
 if(/[,.:/\u00a0]/.test(c))return 'CS';
 if(/\s/.test(c))return 'WS';
 if(/[A-Za-z\u00aa\u00b5\u00ba\u00c0-\u02b8\u0370-\u03ff\u1d00-\u1dbf\u2071\u207f\u2090-\u209c\u200e]/.test(c))return 'L';
 return 'ON';
}
const isNI=t=>['ON','WS','LRI','RLI','FSI','PDI','B','S'].includes(t);
const dirOf=t=>t==='L'?'L':(t==='R'||t==='AL'||t==='EN'||t==='AN')?'R':null;
function resolveSeq(idx,types,chars,e,sos,eos){
 const T=idx.map(i=>types[i]);
 const n=T.length;
 // W2-W3 (AL), W4
 for(let k=0;k<n;k++){if(T[k]==='EN'){let s=sos;for(let j=k-1;j>=0;j--){if(['L','R','AL'].includes(T[j])){s=T[j];break}}if(s==='AL')T[k]='AN'}}
 for(let k=0;k<n;k++)if(T[k]==='AL')T[k]='R';
 for(let k=1;k<n-1;k++){
  if(T[k]==='ES'&&T[k-1]==='EN'&&T[k+1]==='EN')T[k]='EN';
  else if(T[k]==='CS'&&T[k-1]==='EN'&&T[k+1]==='EN')T[k]='EN';
  else if(T[k]==='CS'&&T[k-1]==='AN'&&T[k+1]==='AN')T[k]='AN';
 }
 // W5
 for(let k=0;k<n;k++)if(T[k]==='ET'){let a=k;while(a<n&&T[a]==='ET')a++;const adj=(k>0&&T[k-1]==='EN')||(a<n&&T[a]==='EN');if(adj)for(let j=k;j<a;j++)T[j]='EN';k=a-1}
 // W6
 for(let k=0;k<n;k++)if(['ES','ET','CS'].includes(T[k]))T[k]='ON';
 // W7
 for(let k=0;k<n;k++)if(T[k]==='EN'){let s=sos;for(let j=k-1;j>=0;j--){if(T[j]==='L'||T[j]==='R'){s=T[j];break}}if(s==='L')T[k]='L'}
 const E=e%2?'R':'L',O=E==='R'?'L':'R';
 // N0 bracket pairs (types as resolved by W; EN/AN count as R)
 const pairs=[],stack=[];
 for(let k=0;k<n;k++){const c=chars[idx[k]];if(T[k]!=='ON')continue;
  if(BR[c])stack.push([k,BR[c]]);else if(CLOSE.has(c)){for(let s=stack.length-1;s>=0;s--)if(stack[s][1]===c){pairs.push([stack[s][0],k]);stack.length=s;break}}}
 pairs.sort((a,b)=>a[0]-b[0]);
 for(const [a,b] of pairs){let foundE=false,foundO=false;
  for(let k=a+1;k<b;k++){const d=dirOf(T[k]);if(d===E)foundE=true;else if(d===O)foundO=true}
  let set=null;
  if(foundE)set=E;
  else if(foundO){let ctx=sos==='L'?'L':'R';for(let j=a-1;j>=0;j--){const d=dirOf(T[j]);if(d){ctx=d;break}}set=ctx===O?O:E}
  if(set){T[a]=set;T[b]=set}}
 // N1-N2
 for(let k=0;k<n;k++)if(isNI(T[k])){let a=k;while(a<n&&isNI(T[a]))a++;
  const before=k===0?sos:dirOf(T[k-1])||sos,after=a>=n?eos:dirOf(T[a])||eos;
  const r=before===after?before:E;for(let j=k;j<a;j++)T[j]=r;k=a-1}
 // I1-I2
 return T.map(t=>{if(e%2===0){if(t==='R')return e+1;if(t==='EN'||t==='AN')return e+2;return e}if(t==='L'||t==='EN'||t==='AN')return e+1;return e});
}
// Returns {levels, order}: embedding levels per code unit index and the visual order (indexes, left to right).
export function visualOrder(text,base=1){
 const chars=[...text],types=chars.map(charType);
 // match isolates
 const match=new Map(),st=[];
 chars.forEach((c,i)=>{if(types[i]==='LRI'||types[i]==='RLI'||types[i]==='FSI')st.push(i);else if(types[i]==='PDI'&&st.length){match.set(st.pop(),i)}});
 const levels=new Array(chars.length).fill(base);
 const seqs=[];
 function build(from,to,level){ // sequence over [from,to) at this level; nested isolates become NI members
  const idx=[];let i=from;
  while(i<to){idx.push(i);
   if(match.has(i)){const j=match.get(i);const inner=types[i]==='LRI'?(level%2?level+1:level+2):(level%2?level+2:level+1);build(i+1,j,inner);idx.push(j);i=j+1}
   else i++}
  seqs.push({idx,level,from,to});
 }
 build(0,chars.length,base);
 for(const s of seqs){
  // sos and eos of every sequence here equal its own embedding direction: the paragraph is level 1 and an isolate's inner level has the parity chosen by its initiator.
  const res=resolveSeq(s.idx,types,chars,s.level,s.level%2?'R':'L',s.level%2?'R':'L');
  s.idx.forEach((i,k)=>{levels[i]=res[k]});
 }
 // L1: trailing whitespace and isolate controls to the paragraph level
 for(let i=chars.length-1;i>=0&&['WS','LRI','RLI','PDI','FSI'].includes(types[i]);i--)levels[i]=base;
 // L2
 let order=chars.map((_,i)=>i);const max=Math.max(...levels),min=Math.min(...levels.filter(l=>l%2)) ;
 for(let lv=max;lv>=min;lv--){for(let i=0;i<order.length;){if(levels[order[i]]>=lv){let j=i;while(j<order.length&&levels[order[j]]>=lv)j++;order=[...order.slice(0,i),...order.slice(i,j).reverse(),...order.slice(j)];i=j}else i++}}
 return {chars,types,levels,order,match};
}
