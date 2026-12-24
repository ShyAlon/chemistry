import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,figurePalette as Paint} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Inorganic MO lesson (P15) animated figures, original artwork, kept out of figures.jsx
// so the course figure hash is unchanged. Each one is a stepped figure with the shared
// controls; the finished frame (t = 1) is a complete picture of the idea.
// 1. mo-fill-o2family: electrons fill the O2-family ordering one by one (Aufbau, Pauli, Hund).
// 2. mo-sigma-pi-overlap: how sigma and pi overlap and the phase decide bonding or antibonding.
// 3. mo-s-series: H2, He2, Li2, Be2 valence MO diagrams side by side as one control.

const POS='#71a8f0',NEG='#f09797';

// ---------- 1. filling ----------
const LEVELS=[
 {k:'s2s',name:'σ2s',x:[190],y:220,bond:true},
 {k:'s2sa',name:'σ*2s',x:[190],y:185,bond:false},
 {k:'s2p',name:'σ2p',x:[190],y:150,bond:true},
 {k:'p2p',name:'π2p',x:[140,240],y:115,bond:true},
 {k:'p2pa',name:'π*2p',x:[140,240],y:80,bond:false},
 {k:'s2pa',name:'σ*2p',x:[190],y:45,bond:false},
];
const SEQ=[];
LEVELS.forEach((lv,li)=>{
 if(lv.x.length===1){SEQ.push({li,i:0,s:'u'},{li,i:0,s:'d'})}
 else SEQ.push({li,i:0,s:'u'},{li,i:1,s:'u'},{li,i:0,s:'d'},{li,i:1,s:'d'});
});
const FILL_N=[12,14,16];
const fillCount=(t,N)=>Math.min(N,Math.floor(t*N+1e-9));
const fillStats=(n)=>{
 const occ=LEVELS.map(lv=>lv.x.map(()=>({u:0,d:0})));
 SEQ.slice(0,n).forEach(q=>{occ[q.li][q.i][q.s]=1});
 let b=0,a=0,un=0;
 LEVELS.forEach((lv,li)=>lv.x.forEach((_,i)=>{const o=occ[li][i],c=o.u+o.d;if(lv.bond)b+=c;else a+=c;if(c===1)un++}));
 return {occ,b,a,un};
};
const fillLabel=(N,end)=>{
 const n=Math.floor(end*N+1e-9);if(n<=0)return 'אורביטלים ריקים';
 const q=SEQ[n-1],lv=LEVELS[q.li];
 if(lv.x.length===2)return q.s==='u'&&q.i===1?'מילוי '+lv.name+' לפי הונד: אלקטרון אחד בכל אורביטל':q.s==='d'&&q.i===1?'מילוי '+lv.name+': מלא':'מילוי '+lv.name+' לפי הונד';
 return 'מילוי '+lv.name;
};
function fillFrame(t,{params}){
 const N=FILL_N[params.mol],n=fillCount(t,N),st=fillStats(n);
 const bo=(st.b-st.a)/2;
 const names=['O₂','F₂','Ne₂'];
 const done=n===N;
 return <>
  <Arrow x1={60} y1={238} x2={60} y2={20} palette={Paint} id="mf-e"/>
  <T x={46} y={128} size={15} palette={Paint} anchor="middle" ltr>E</T>
  {LEVELS.map((lv,li)=><g key={lv.k}>
   {lv.x.map((x,i)=><g key={i}>
    <L x1={x} y1={lv.y} x2={x+56} y2={lv.y} stroke={Paint.ink} w={2.2}/>
    {i===0&&<T x={x-10} y={lv.y+5} size={15} palette={Paint} anchor="end" ltr>{lv.name}</T>}
    {st.occ[li][i].u?<T x={x+20} y={lv.y+6} size={17} fill={Paint.electron} ltr>↑</T>:null}
    {st.occ[li][i].d?<T x={x+34} y={lv.y+6} size={17} fill={Paint.electron} ltr>↓</T>:null}
   </g>)}
  </g>)}
  <T x={440} y={72} size={14} palette={Paint} ltr>{names[params.mol]} · {N} e−</T>
  {done?<T x={440} y={104} size={16} fill={Paint.ink} ltr>{'BO = ('+st.b+' − '+st.a+') / 2 = '+(Number.isInteger(bo)?bo:bo.toFixed(1))}</T>:<T x={440} y={104} size={13} palette={Paint}>סדר הקשר מחושב בסוף המילוי</T>}
  <T x={440} y={134} size={15} fill={Paint.electron} ltr>{st.un+' unpaired e−'}</T>
  <T x={440} y={166} size={13} palette={Paint}>{done?(st.un>0?'פאראמגנטית':'דיאמגנטית'):'המילוי בעיצומו'}</T>
  <T x={440} y={196} size={13} palette={Paint}>{'סדר אנרגיות של משפחת החמצן'}</T>
  <T x={440} y={214} size={13} palette={Paint}>{'(σ2p מתחת ל־π2p)'}</T>
 </>;
}
const fillStages=[0,1,2,3,4,5].map(i=>({at:i/6,label:'מילוי'}));
export const moFillSpec={
 id:'mo-fill-o2family',mode:'timeline',duration:12,viewBox:'0 0 560 250',
 label:o=>'הנפשה של מילוי אורביטלים מולקולריים במשפחת החמצן, אלקטרון אחרי אלקטרון לפי אאופבאו, פאולי והונד. '+['O₂ עם 12 אלקטרונים: סדר קשר 2 ושני אלקטרונים לא מזווגים ב־π*2p','F₂ עם 14 אלקטרונים: סדר קשר 1 וכל האלקטרונים מזווגים','Ne₂ עם 16 אלקטרונים: סדר קשר 0'][o.mol],
 stages:fillStages,
 stageLabel:(i,o)=>fillLabel(FILL_N[o.mol],(i+1)/6),
 params:[{id:'mol',label:'המולקולה (בסדר האנרגיות של משפחת החמצן)',min:0,max:2,step:1,value:0,options:['O₂','F₂','Ne₂']}],
 frame:fillFrame,
};

// ---------- 2. sigma and pi overlap ----------
const Lobe=({cx,cy,rx,ry,sign,op=0.55})=><g>
 <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={sign>0?POS:NEG} opacity={op} stroke={sign>0?POS:NEG} strokeWidth={1.4}/>
 <T x={cx} y={cy+5} size={15} fill={C.ink} ltr>{sign>0?'+':'−'}</T>
</g>;
function overlapFrame(t,{accent,params}){
 const anti=params.phase===1,p=seg(t,0,0.6),dx=lerp(135,50,p),cx=290,show=t>=0.65;
 const sgn=s=>anti?-s:s;
 // sigma row: atoms on the axis, lobes left and right. pi row: lobes above and below the axis.
 const sy=62,sr=30,py=215;
 return <>
  <T x={100} y={24} size={13} fill={C.ink}>חפיפה ראש בראש: pz</T>
  <T x={100} y={146} size={13} fill={C.ink}>חפיפה צידית: px</T>
  <L x1={60} y1={sy} x2={520} y2={sy} stroke={C.soft}/>
  <L x1={60} y1={py} x2={520} y2={py} stroke={C.soft}/>
  {[-1,1].map(side=><g key={side}>
   {side<0?<><Lobe cx={cx-dx-sr} cy={sy} rx={sr} ry={20} sign={-1}/><Lobe cx={cx-dx+sr} cy={sy} rx={sr} ry={20} sign={1}/></>
         :<><Lobe cx={cx+dx-sr} cy={sy} rx={sr} ry={20} sign={sgn(-1)*-1}/><Lobe cx={cx+dx+sr} cy={sy} rx={sr} ry={20} sign={sgn(-1)}/></>}
   <Dot cx={cx+side*dx} cy={sy} r={3.5} fill={C.ink}/>
   {side<0?<><Lobe cx={cx-dx} cy={py-30} rx={20} ry={30} sign={1}/><Lobe cx={cx-dx} cy={py+30} rx={20} ry={30} sign={-1}/></>
         :<><Lobe cx={cx+dx} cy={py-30} rx={20} ry={30} sign={sgn(1)}/><Lobe cx={cx+dx} cy={py+30} rx={20} ry={30} sign={sgn(-1)}/></>}
   <Dot cx={cx+side*dx} cy={py} r={3.5} fill={C.ink}/>
  </g>)}
  {show&&anti&&<><L x1={cx} y1={sy-34} x2={cx} y2={sy+34} stroke={accent} dash="4 3" w={2}/><L x1={cx} y1={py-66} x2={cx} y2={py+66} stroke={accent} dash="4 3" w={2}/></>}
  {show&&<L x1={cx-dx-30} y1={py} x2={cx+dx+30} y2={py} stroke={accent} dash="4 3" w={2}/>}
  {show&&<T x={515} y={sy+34} size={18} fill={C.ink} anchor="end" ltr>{anti?'σ*2p':'σ2p'}</T>}
  {show&&<T x={290} y={112} size={13} fill={accent}>{anti?'צומת בין הגרעינים: אנטי־קושר':'צפיפות אלקטרונית בין הגרעינים: קושר'}</T>}
  {show&&<T x={515} y={py+6} size={18} fill={C.ink} anchor="end" ltr>{anti?'π*2p':'π2p'}</T>}
  {show&&<T x={290} y={292} size={13} fill={accent}>{anti?'צומת בין הגרעינים וצומת לאורך הציר: אנטי־קושר':'צפיפות מעל ומתחת לציר, צומת לאורכו: קושר'}</T>}
 </>;
}
export const moOverlapSpec={
 id:'mo-sigma-pi-overlap',mode:'timeline',duration:8,viewBox:'0 0 560 300',
 label:o=>'חפיפה של אורביטלי p: למעלה pz חופפים ראש בראש ויוצרים σ, למטה px חופפים צידית ויוצרים π. '+(o.phase===1?'מחוץ לפאזה: סימנים הפוכים בין הגרעינים, צומת, אורביטל אנטי־קושר.':'בפאזה: אותו סימן בין הגרעינים, צפיפות אלקטרונית בין הגרעינים, אורביטל קושר.'),
 stages:[{at:0,label:'1. אורביטלים אטומיים רחוקים'},{at:0.3,label:'2. התקרבות וחפיפה'},{at:0.65,label:'3. האורביטל המולקולרי'}],
 stageLabel:(i,o)=>['1. אורביטלים אטומיים רחוקים','2. התקרבות וחפיפה',o.phase===1?'3. מחוץ לפאזה: אנטי־קושר':'3. בפאזה: קושר'][i],
 params:[{id:'phase',label:'הפאזה בין האורביטלים',min:0,max:1,step:1,value:0,options:['בפאזה','מחוץ לפאזה']}],
 frame:overlapFrame,
};

// ---------- 3. H2, He2, Li2, Be2 ----------
const SMOLS=[
 {f:'H₂',e:2,ao:'1s',bo:'σ1s',ba:'σ*1s',per:1},
 {f:'He₂',e:4,ao:'1s',bo:'σ1s',ba:'σ*1s',per:1},
 {f:'Li₂',e:2,ao:'2s',bo:'σ2s',ba:'σ*2s',per:2},
 {f:'Be₂',e:4,ao:'2s',bo:'σ2s',ba:'σ*2s',per:2},
];
function sFrame(t,{accent,params}){
 const m=SMOLS[params.mol],showMo=t>=0.34,fillT=Math.max(0,(t-0.67)/0.33),n=t>=1-1e-9?m.e:Math.min(m.e,Math.floor(fillT*m.e+1e-9));
 const perAo=m.e/2;
 const bondN=Math.min(2,n),antiN=Math.max(0,n-2);
 const bo=(bondN-antiN)/2;
 const arr=(c,x,y)=>c>=1?<T x={x+(c>=2?20:28)} y={y+6} size={17} fill={accent} ltr>{c>=2?'↑↓':'↑'}</T>:null;
 const aoY=130,bY=190,aY=70;
 return <>
  <Arrow x1={40} y1={235} x2={40} y2={20} stroke={C.line} id="ms-e"/>
  <T x={26} y={128} size={15} fill={C.mut} ltr>E</T>
  {[[100,'A'],[400,'B']].map(([x,k])=><g key={k}>
   <L x1={x} y1={aoY} x2={x+56} y2={aoY} stroke={C.ink} w={2.2}/>
   <T x={x+28} y={aoY+24} size={14} fill={C.mut} ltr>{m.ao}</T>
   {arr(perAo,x,aoY)}
  </g>)}
  {showMo&&<>
   <L x1={156} y1={aoY} x2={250} y2={aY} stroke={C.soft} dash="4 3"/><L x1={400} y1={aoY} x2={306} y2={aY} stroke={C.soft} dash="4 3"/>
   <L x1={156} y1={aoY} x2={250} y2={bY} stroke={C.soft} dash="4 3"/><L x1={400} y1={aoY} x2={306} y2={bY} stroke={C.soft} dash="4 3"/>
   <L x1={250} y1={bY} x2={306} y2={bY} stroke={C.ink} w={2.2}/><T x={240} y={bY+5} size={15} fill={C.mut} anchor="end" ltr>{m.bo}</T>
   <L x1={250} y1={aY} x2={306} y2={aY} stroke={C.ink} w={2.2}/><T x={240} y={aY+5} size={15} fill={C.mut} anchor="end" ltr>{m.ba}</T>
   {arr(bondN,250,bY)}{arr(antiN,250,aY)}
  </>}
  <T x={300} y={26} size={18} fill={C.ink} ltr>{m.f}</T>
  <T x={300} y={46} size={13} fill={C.mut}>{m.per===2?'אלקטרוני ערכיות בלבד, ליבת 1s לא מוצגת':'אלקטרוני ערכיות'}</T>
  {t>=1-1e-9&&<T x={300} y={218} size={15} fill={C.ink} ltr>{'BO = ('+bondN+' − '+antiN+') / 2 = '+(Number.isInteger(bo)?bo:bo.toFixed(1))}</T>}
  {t>=1-1e-9&&<T x={300} y={240} size={13} fill={accent}>{bo>0?'יש קשר: אלקטרונים קושרים יותר מאנטי־קושרים':'אין קשר יציב בתורת MO הפשוטה: קושרים שווה לאנטי־קושרים'}</T>}
 </>;
}
export const moSeriesSpec={
 id:'mo-s-series',mode:'timeline',duration:9,viewBox:'0 0 560 250',
 label:o=>'דיאגרמת אורביטלים מולקולריים של '+SMOLS[o.mol].f+': שני אורביטלים אטומיים נותנים אורביטל קושר ואנטי־קושר, ממלאים '+SMOLS[o.mol].e+' אלקטרוני ערכיות, סדר הקשר '+(SMOLS[o.mol].e===2?'1':'0')+'.',
 stages:[{at:0,label:'1. האורביטלים האטומיים'},{at:0.34,label:'2. נוצרים אורביטל קושר ואנטי־קושר'},{at:0.67,label:'3. מילוי האלקטרונים וסדר הקשר'}],
 params:[{id:'mol',label:'מולקולה',min:0,max:3,step:1,value:0,options:['H₂','He₂','Li₂','Be₂']}],
 frame:sFrame,
};

const wrap=spec=>function F({accent}){return <AnimatedFigure spec={spec} accent={accent||'#71e4f4'}/>};
export const moSeriesFigures={
 'mo-fill-o2family':wrap(moFillSpec),
 'mo-sigma-pi-overlap':wrap(moOverlapSpec),
 'mo-s-series':wrap(moSeriesSpec),
};
