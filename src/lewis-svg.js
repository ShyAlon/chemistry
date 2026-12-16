// Draws a Lewis structure (from lewis.js) as a small SVG: lone pairs as dot pairs, bonds as 1-3 lines, formal charges circled.
import React from 'react';
const h=React.createElement;
const R=34,PAIR=11;
// Layout: root is the atom with the most bonds. Around every atom, bonds (children) and lone pairs share evenly spaced slots;
// children take the outer slots so chains bend, lone pairs fill the middle. Slot angles are in degrees, y points down.
export function layout(st){
 const n=st.atoms.length;const adj=Array.from({length:n},()=>[]);
 st.bonds.forEach(([a,b,o])=>{adj[a].push({j:b,o});adj[b].push({j:a,o})});
 let root=0;adj.forEach((l,i)=>{if(l.length>adj[root].length)root=i});
 const pos=new Array(n),lps=Array.from({length:n},()=>[]),seen=new Set([root]);
 pos[root]=[0,0];
 const queue=[[root,null]];
 while(queue.length){
  const [i,inDir]=queue.shift();
  const kids=adj[i].filter(k=>!seen.has(k.j));
  const pairs=Math.floor(st.atoms[i].lone/2),dots=st.atoms[i].lone%2;
  const items=kids.length+pairs+dots;
  const angles=[];
  if(inDir==null){for(let k=0;k<items;k++)angles.push(-90+k*360/items)}
  else{const out=inDir;if(items===1)angles.push(out);else for(let k=0;k<items;k++)angles.push(out-120+k*240/(items-1))}
  const order=angles.map((a,k)=>k).sort((x,y)=>Math.abs(angles[x]-(inDir??0))-Math.abs(angles[y]-(inDir??0)));
  // children on the extreme slots (largest offset), lone pairs and the single electron in the middle
  const byOffset=inDir==null?angles.map((a,k)=>k):order.slice().reverse();
  const childSlots=byOffset.slice(0,kids.length),rest=byOffset.slice(kids.length);
  kids.forEach((k,x)=>{const a=angles[childSlots[x]]*Math.PI/180;pos[k.j]=[pos[i][0]+R*Math.cos(a),pos[i][1]+R*Math.sin(a)];seen.add(k.j);queue.push([k.j,angles[childSlots[x]]])});
  rest.forEach((s,x)=>lps[i].push({a:angles[s],dot:x>=pairs&&dots&&x===rest.length-1}));
 }
 return {pos,lps};
}
const rad=d=>d*Math.PI/180;
const BADGE_R=6.5,LABEL_R=9.5,DOT_R=1.9,GAP=3;
const distSeg=(p,[u,v])=>{const dx=v[0]-u[0],dy=v[1]-u[1],L2=dx*dx+dy*dy||1;let t=((p[0]-u[0])*dx+(p[1]-u[1])*dy)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-(u[0]+t*dx),p[1]-(u[1]+t*dy))};
// Geometry of the whole drawing: atom positions, lone-pair dots, bond segments, the ion bracket and the formal-charge badges.
// A badge is drawn only where it keeps GAP units clear of every dot, label, bond, bracket side and other badge and its own atom is
// the nearest label; otherwise it is omitted and listed in `omitted` (the card prints those formal charges as a plain line).
export function plan(st,total=0){
 const {pos,lps}=layout(st);
 const dotPts=[];
 lps.forEach((l,i)=>l.forEach(s=>{const a=rad(s.a),cx=pos[i][0]+PAIR*1.55*Math.cos(a),cy=pos[i][1]+PAIR*1.55*Math.sin(a),px=-Math.sin(a)*3,py=Math.cos(a)*3;
  if(s.dot)dotPts.push({p:[cx,cy],i,a:s.a,single:true});else{dotPts.push({p:[cx+px,cy+py],i,a:s.a},{p:[cx-px,cy-py],i,a:s.a})}}));
 const segs=st.bonds.map(([a,b])=>[pos[a],pos[b]]);
 const xs=[...pos.map(p=>p[0]-LABEL_R),...pos.map(p=>p[0]+LABEL_R),...dotPts.map(d=>d.p[0])],ys=[...pos.map(p=>p[1]-LABEL_R),...pos.map(p=>p[1]+LABEL_R),...dotPts.map(d=>d.p[1])];
 let box={x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
 let bracket=null;
 if(total!==0){
  const pad=10,tick=7;box={x0:box.x0-pad-BADGE_R*2.2,x1:box.x1+pad+BADGE_R*2.2,y0:box.y0-pad-BADGE_R*2.2,y1:box.y1+pad+BADGE_R*2.2};
  bracket={x0:box.x0,x1:box.x1,y0:box.y0,y1:box.y1,tick};
  segs.push([[box.x0,box.y0],[box.x0,box.y1]],[[box.x1,box.y0],[box.x1,box.y1]],[[box.x0,box.y0],[box.x0+tick,box.y0]],[[box.x0,box.y1],[box.x0+tick,box.y1]],[[box.x1,box.y0],[box.x1-tick,box.y0]],[[box.x1,box.y1],[box.x1-tick,box.y1]]);
 }
 const badges=[],omitted=[];
 st.atoms.forEach((t,i)=>{
  if(!t.fc)return;
  const [x,y]=pos[i];let best=null;
  for(const rr of [18,20,22,24,26,28,30,33,36,40]){for(let c=-180;c<180;c+=10){
   const q=[x+rr*Math.cos(rad(c)),y+rr*Math.sin(rad(c))];
   if(bracket&&(q[0]-BADGE_R<box.x0+2||q[0]+BADGE_R>box.x1-2||q[1]-BADGE_R<box.y0+2||q[1]+BADGE_R>box.y1-2))continue;
   const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
   const ok=dotPts.every(k=>d(k.p,q)-DOT_R-BADGE_R>=GAP)
    &&pos.every((pp,k)=>d(pp,q)-LABEL_R-BADGE_R>=(k===i?1:GAP))
    &&segs.every(sg=>distSeg(q,sg)-1-BADGE_R>=GAP-(sg===segs[0]?0:0))
    &&badges.every(b=>d(b.q,q)-2*BADGE_R>=GAP);
   if(!ok)continue;
   const own=d(pos[i],q),other=Math.min(...pos.map((pp,k)=>k===i?1e9:d(pp,q)));
   if(other-own<2)continue;
   best={q,i,rr};break}
   if(best)break}
  if(best)badges.push(best);else omitted.push({i,sym:t.sym,fc:t.fc});
 });
 // bonds start at atom centres, so the "own bond" would always touch: badges are kept off bonds like everything else (checked above)
 return {pos,lps,dotPts,segs,badges,omitted,bracket,box};
}
const sgn=n=>n>0?(n>1?n:'')+'+':(n<-1?-n:'')+'−';
export function LewisSvg({st,label,total=0}){
 const P=plan(st,total);const {pos,lps,badges,bracket,box}=P;
 const els=[];
 st.bonds.forEach(([a,b,o],k)=>{
  const [x1,y1]=pos[a],[x2,y2]=pos[b];const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  const sh=10/L;const sx=x1+dx*sh,sy=y1+dy*sh,ex=x2-dx*sh,ey=y2-dy*sh;
  for(let q=0;q<o;q++){const off=(q-(o-1)/2)*4;els.push(h('line',{key:'b'+k+q,x1:sx+nx*off,y1:sy+ny*off,x2:ex+nx*off,y2:ey+ny*off,stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round'}))}
 });
 st.atoms.forEach((t,i)=>{els.push(h('text',{key:'t'+i,x:pos[i][0],y:pos[i][1]+1,textAnchor:'middle',dominantBaseline:'central',fontSize:17,fontWeight:700,fill:'currentColor'},t.sym))});
 P.dotPts.forEach((d,k)=>els.push(h('circle',{key:'d'+k,cx:d.p[0],cy:d.p[1],r:DOT_R,fill:'var(--accent,#f2b86b)'})));
 badges.forEach(b=>{const [fx,fy]=b.q;
  els.push(h('g',{key:'f'+b.i,'data-atom':b.i},h('circle',{cx:fx,cy:fy,r:BADGE_R,fill:'var(--panel,#0b1624)',stroke:'currentColor',strokeWidth:1}),h('text',{x:fx,y:fy+0.5,textAnchor:'middle',dominantBaseline:'central',fontSize:10,fontWeight:700,fill:'currentColor',style:{direction:'ltr',unicodeBidi:'isolate'}},sgn(st.atoms[b.i].fc))))});
 let vx0=box.x0-10,vx1=box.x1+10,vy0=box.y0-10,vy1=box.y1+10;
 if(bracket){
  const {x0,x1,y0,y1,tick}=bracket;
  els.push(h('path',{key:'br',className:'lewis-bracket',d:`M${x0+tick} ${y0}H${x0}V${y1}H${x0+tick}M${x1-tick} ${y0}H${x1}V${y1}H${x1-tick}`,fill:'none',stroke:'currentColor',strokeWidth:1.6}));
  els.push(h('text',{key:'tot',className:'lewis-total',x:x1+6,y:y0-4,fontSize:16,fontWeight:700,fill:'currentColor',style:{direction:'ltr',unicodeBidi:'isolate'}},sgn(total)));
  vx1=x1+36;vy0=y0-24;
 }
 // Neutral molecules can have formal charges outside the atom/dot box (e.g. CO).
 // Include the entire painted badge plus breathing room before SVG clipping is applied.
 const badgeExtent=BADGE_R+0.5+4;
 for(const {q:[x,y]} of badges){vx0=Math.min(vx0,x-badgeExtent);vx1=Math.max(vx1,x+badgeExtent);vy0=Math.min(vy0,y-badgeExtent);vy1=Math.max(vy1,y+badgeExtent)}
 return h('svg',{className:'lewis-svg',viewBox:`${vx0} ${vy0} ${vx1-vx0} ${vy1-vy0}`,role:'img','aria-label':label,style:{maxWidth:Math.max(140,(vx1-vx0)*1.6)+'px'}},els);
}
