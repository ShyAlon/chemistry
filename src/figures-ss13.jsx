import {bidiElement} from './bidi-react.js';
import React,{useState} from 'react';
import {C,T,L,Curve,Dot,Fig} from './figures-core.jsx';

const cyan='#71e4f4',gold='#f0c978',red='#f09797',green='#8be1a6';
const panel=(x,y,w,h)=> <rect x={x} y={y} width={w} height={h} rx="11" fill={C.faint} stroke={C.line}/>;
const ring=(x,y)=> <circle cx={x} cy={y} r="10" fill="none" stroke={gold} strokeWidth="2" strokeDasharray="3 3"/>;
const lattice=(x,y,draw,n=3,step=30)=>Array.from({length:n*n},(_,i)=>{
 const c=i%n,r=Math.floor(i/n);
 return <g key={i}>{draw(x+c*step,y+r*step,c,r)}</g>;
});
function Points(){return <Fig viewBox="0 0 450 148" label="שלושה פגמים נקודתיים: אתר ריק, אטום בין האתרים, אטום מחליף באתר של אטום מארח">
 {['תחליפי','בין־אתרי','אתר ריק'].map((label,i)=><g key={label}>
 {panel(8+148*i,8,138,132)}
 <T x={77+148*i} y={125} fill={C.ink} size={17}>{label}</T>
 {lattice(47+148*i,31,(x,y,c,r)=>c===1&&r===1&&i===2?ring(x,y):<Dot cx={x} cy={y} r={8} fill={c===1&&r===1&&i===0?gold:cyan}/>)}
 {i===1&&<Dot cx={92+148*i} cy={76} r={6} fill={gold}/>}
 </g>)}
 </Fig>}
function Ionic(){const ion=(x,y,p)=> <g><Dot cx={x} cy={y} r={11} stroke={p?cyan:red} fill={C.faint}/><T x={x} y={y+4} size={13} ltr fill={p?cyan:red}>{p?'+':'−'}</T></g>;
 return <Fig viewBox="0 0 370 174" label="פגם פרנקל משמאל: קטיון עובר לאתר ביניים. פגם שוטקי מימין: קטיון ואניון חסרים מאתריהם">
 {[0,1].map((i)=><g key={i}>
 {panel(8+i*182,8,172,158)}
 <T x={94+i*182} y={149} fill={C.ink} size={18}>{i?'שוטקי':'פרנקל'}</T>
 {lattice(53+i*182,34,(x,y,c,r)=>(c===1&&r===1)||(i===1&&c===2&&r===1)?ring(x,y):ion(x,y,(c+r)%2===0),3,40)}
 {!i&&<><path d="M87 70 L73 57 M74 63 L73 57 L80 57" fill="none" stroke={gold} strokeWidth="2"/>{ion(73,54,true)}</>}
 </g>)}
 </Fig>}
function Energy(){
 // H grows linearly, the magnitude of the entropy term saturates. SVG y runs down.
 const t=.475,x=51+288*t,y=99+95*t-100*t*t;
 return <Fig viewBox="0 0 410 248" label="תרשים אנרגיה מול שיעור אתרים ריקים. הנקודה המודגשת על שינוי אנרגיית גיבס היא מינימום בשיעור חיובי">
 <L x1={51} y1={22} x2={51} y2={192} stroke={C.mut}/><L x1={51} y1={192} x2={372} y2={192} stroke={C.mut}/>
 <L x1={51} y1={99} x2={372} y2={99} stroke={C.dim} dash="4 4"/>
 <Curve d="M51 99 L339 24" stroke={red} w={3}/><Curve d="M51 99 Q195 184 339 169" stroke={cyan} w={3}/>
 <Curve d="M51 99 Q195 146.5 339 94" stroke={gold} w={3}/>
 <L x1={x} x2={x} y1={y} y2={192} stroke={gold} dash="4 4"/><Dot cx={x} cy={y} fill={gold}/>
 <T x={357} y={30} ltr fill={red} size={19}>ΔH</T><T x={365} y={95} ltr fill={gold} size={19}>ΔG</T><T x={370} y={169} ltr fill={cyan} size={18}>−TΔS</T>
 <T x={46} y={17} fill={C.ink} size={16}>שינוי אנרגיה</T><T x={212} y={231} fill={C.ink} size={18}>שיעור אתרים ריקים</T>
 </Fig>}
function Edge(){const rows=Array.from({length:6},(_,r)=>Array.from({length:r===3?5:9},(_,c)=>[48+c*38,30+r*26+(c>=4?(r<3?(c===4?5:0):r===3?0:(c===4?-6:0)):0)]));
 return <Fig viewBox="0 0 410 226" label="נקע קצה: חצי מישור אטומים מודגש מסתיים בתוך הגביש">
 {rows.map((row,r)=><g key={r}><polyline points={row.map(p=>p.join(',')).join(' ')} fill="none" stroke={r===3?gold:C.dim} strokeWidth="2"/>{row.map(([x,y],i)=><Dot key={i} cx={x} cy={y} r={7} fill={r===3?gold:cyan}/>)}</g>)}
 <path d="M218 99 V117 M218 108 H234" stroke={gold} strokeWidth="2.5"/>
 <T x={245} y={213} fill={C.ink} size={17}>סיום חצי מישור</T><path d="M245 191 H221 V119" fill="none" stroke={gold} strokeWidth="1.5" strokeDasharray="3 3"/>
 </Fig>}
function Extended(){return <Fig viewBox="0 0 450 153" label="גבול גרעין, נקבובית ותכליל: המחשות של ממשק ושל פגמים שתופסים נפח">
 {['פאזה נוספת','נקבובית','גבול גרעין'].map((label,i)=><g key={label}>
 {panel(8+148*i,8,138,136)}
 <T x={77+148*i} y={128} fill={C.ink} size={17}>{label}</T>
 {i<2?lattice(37+148*i,32,(x,y,c,r)=>c===1&&r===1?null:<Dot cx={x} cy={y} r={5} fill={cyan}/>,3,34):<>
  {lattice(319,35,(x,y)=> <Dot cx={x} cy={y} r={3.6} fill={cyan}/>,3,16)}
  <g transform="rotate(23 414 53)">{lattice(398,35,(x,y)=> <Dot cx={x} cy={y} r={3.6} fill={gold}/>,3,16)}</g>
 </>}
 {i===0&&<ellipse cx="71" cy="66" rx="17" ry="13" fill={gold}/>} {i===1&&<ellipse cx="219" cy="66" rx="17" ry="13" fill="none" stroke={C.mut} strokeDasharray="3 3"/>} {i===2&&<path d="M388 21 L384 47 L390 68 L385 100" fill="none" stroke={C.mut} strokeWidth="2"/>}
 </g>)}
 </Fig>}
function Axes(){return <>
 <L x1={55} y1={25} x2={55} y2={199} stroke={C.mut}/><L x1={55} y1={199} x2={392} y2={199} stroke={C.mut}/>
 <T x={57} y={18} size={17} fill={C.ink}>מאמץ</T><T x={219} y={230} size={17} fill={C.ink}>עיבור</T>
 </>}
function Stress(){return <Fig viewBox="0 0 410 246" label="עקומת מאמץ מול עיבור: כניעה סביב 300 מגה־פסקל, שיא מאמץ סביב 500 מגה־פסקל ושבר סביב 25 אחוז עיבור">
 <Axes/>
 <L x1={55} y1={109} x2={87} y2={109} stroke={C.dim} dash="3 3"/><L x1={55} y1={49} x2={264} y2={49} stroke={C.dim} dash="3 3"/>
 <Curve d="M55 199 L87 109 C135 71 206 49 264 49 C306 49 344 67 371 91" stroke={cyan} w={3}/>
 {[[87,109],[264,49],[371,91]].map(([x,y])=><Dot key={x} cx={x} cy={y} fill={gold}/>)}
 <L x1={371} y1={91} x2={371} y2={199} stroke={gold} dash="3 4"/>
 <T x={29} y={114} size={16} ltr>300</T><T x={29} y={54} size={16} ltr>500</T><T x={33} y={76} size={12} ltr>MPa</T>
 <T x={120} y={128} size={16} fill={gold}>כניעה</T><T x={264} y={36} size={16} fill={gold} ltr>UTS</T><T x={369} y={75} size={16} fill={gold}>שבר</T>
 <T x={156} y={80} size={15} fill={C.ink}>הקשיה</T><T x={329} y={106} size={15} fill={C.ink}>צוואר</T><T x={367} y={221} size={16} ltr>25%</T>
 </Fig>}
function Selection(){return <Fig viewBox="0 0 410 246" label="גרף סכמטי של ארבע עקומות מאמץ ועיבור. עקומות A, B, C ו-D מסומנות ליד נקודת הסיום, ללא קנה מידה מספרי.">
 <Axes/>
 {[
 ['A',gold,'M55 199 C71 103 80 35 118 34 Q139 33 170 52',183,52],
 ['B',red,'M55 199 L94 103',103,99],
 ['C',cyan,'M55 199 C120 93 187 67 265 69 Q309 68 363 84',381,85],
 ['D',green,'M55 199 C128 157 187 147 256 146',275,148]
 ].map(([label,color,d,x,y])=><g key={label}><Curve d={d} stroke={color} w={3}/><T x={x} y={y} fill={color} ltr weight="bold" size={20}>{label}</T></g>)}
 </Fig>}
export const ss13Figures={'ss13-points':Points,'ss13-ionic':Ionic,'ss13-energy':Energy,'ss13-edge':Edge,'ss13-extended':Extended,'ss13-stress':Stress,'ss13-selection':Selection};
export const ss13Schematic=new Set(Object.keys(ss13Figures));

// Keep the control outside the art and keep reviewed shared renderers unchanged.
export function SS13FigureBlock({p,accent,CaptionText}){
 const [zoom,setZoom]=useState(false),Artwork=ss13Figures[p.figure];
 return <figure className={zoom?'figure-block zoomed':'figure-block'}>
  <button type="button" className="fig-zoom" style={{position:'static',display:'block',marginInlineEnd:'auto',marginBlockEnd:'.5rem'}} onClick={()=>setZoom(z=>!z)} aria-expanded={zoom} aria-label={zoom?'הקטנת התרשים':'הגדלת התרשים'}>{zoom?'הקטנה ←':'הגדלה +'}</button>
  <div className="fig-scroll"><Artwork accent={accent}/></div>
  <figcaption><CaptionText text={p.text+' התרשים סכמטי ואינו בקנה מידה.'}/></figcaption>
 </figure>;
}
