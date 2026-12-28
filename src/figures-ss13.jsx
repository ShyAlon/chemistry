import {bidiElement} from './bidi-react.js';
import React,{useState} from 'react';
import {T,L,Curve,Dot,Fig,figurePalette as Paint} from './figures-core.jsx';
import {series} from './figure-series.js';

const cyan=series('teal','#71e4f4'),gold=series('amber','#f0c978'),red=series('red','#f09797'),green=series('green','#8be1a6');
const panel=(x,y,w,h)=> <rect x={x} y={y} width={w} height={h} rx="11" fill={Paint.faint} stroke={Paint.line}/>;
const ring=(x,y)=> <circle cx={x} cy={y} r="10" fill="none" stroke={gold} strokeWidth="2" strokeDasharray="3 3"/>;
const lattice=(x,y,draw,n=3,step=30)=>Array.from({length:n*n},(_,i)=>{
 const c=i%n,r=Math.floor(i/n);
 return <g key={i}>{draw(x+c*step,y+r*step,c,r)}</g>;
});
function Points(){return <Fig viewBox="0 0 450 148" label="שלושה פגמים נקודתיים: אתר ריק, אטום בין האתרים, אטום מחליף באתר של אטום מארח">
 {['תחליפי','בין־אתרי','אתר ריק'].map((label,i)=><g key={label}>
 {panel(8+148*i,8,138,132)}
 <T palette={Paint} x={77+148*i} y={125} fill={Paint.ink} size={17}>{label}</T>
 {lattice(47+148*i,31,(x,y,c,r)=>c===1&&r===1&&i===2?ring(x,y):<Dot cx={x} cy={y} r={8} fill={c===1&&r===1&&i===0?gold:cyan}/>)}
 {i===1&&<Dot cx={92+148*i} cy={76} r={6} fill={gold}/>}
 </g>)}
 </Fig>}
function Ionic(){const ion=(x,y,p)=> <g><Dot cx={x} cy={y} r={11} stroke={p?cyan:red} fill={Paint.faint}/><T palette={Paint} x={x} y={y+4} size={13} ltr fill={p?cyan:red}>{p?'+':'−'}</T></g>;
 return <Fig viewBox="0 0 370 174" label="פגם פרנקל משמאל: קטיון עובר לאתר ביניים. פגם שוטקי מימין: קטיון ואניון חסרים מאתריהם">
 {[0,1].map((i)=><g key={i}>
 {panel(8+i*182,8,172,158)}
 <T palette={Paint} x={94+i*182} y={149} fill={Paint.ink} size={18}>{i?'שוטקי':'פרנקל'}</T>
 {lattice(53+i*182,34,(x,y,c,r)=>(c===1&&r===1)||(i===1&&c===2&&r===1)?ring(x,y):ion(x,y,(c+r)%2===0),3,40)}
 {!i&&<><path d="M87 70 L73 57 M74 63 L73 57 L80 57" fill="none" stroke={gold} strokeWidth="2"/>{ion(73,54,true)}</>}
 </g>)}
 </Fig>}
function Energy(){
 // H grows linearly, the magnitude of the entropy term saturates. SVG y runs down.
 const t=.475,x=51+288*t,y=99+95*t-100*t*t;
 return <Fig viewBox="0 0 410 248" label="תרשים אנרגיה מול שיעור אתרים ריקים. הנקודה המודגשת על שינוי אנרגיית גיבס היא מינימום בשיעור חיובי">
 <L palette={Paint} x1={51} y1={22} x2={51} y2={192} stroke={Paint.mut}/><L palette={Paint} x1={51} y1={192} x2={372} y2={192} stroke={Paint.mut}/>
 <L palette={Paint} x1={51} y1={99} x2={372} y2={99} stroke={Paint.dim} dash="4 4"/>
 <Curve d="M51 99 L339 24" stroke={red} w={3}/><Curve d="M51 99 Q195 184 339 169" stroke={cyan} w={3}/>
 <Curve d="M51 99 Q195 146.5 339 94" stroke={gold} w={3}/>
 <L palette={Paint} x1={x} x2={x} y1={y} y2={192} stroke={gold} dash="4 4"/><Dot cx={x} cy={y} fill={gold}/>
 <T palette={Paint} x={357} y={30} ltr fill={red} size={19}>ΔH</T><T palette={Paint} x={365} y={95} ltr fill={gold} size={19}>ΔG</T><T palette={Paint} x={370} y={169} ltr fill={cyan} size={18}>−TΔS</T>
 <T palette={Paint} x={46} y={17} fill={Paint.ink} size={16}>שינוי אנרגיה</T><T palette={Paint} x={212} y={231} fill={Paint.ink} size={18}>שיעור אתרים ריקים</T>
 </Fig>}
function Edge(){const rows=Array.from({length:6},(_,r)=>Array.from({length:r===3?5:9},(_,c)=>[48+c*38,30+r*26+(c>=4?(r<3?(c===4?5:0):r===3?0:(c===4?-6:0)):0)]));
 return <Fig viewBox="0 0 410 226" label="נקע קצה: חצי מישור אטומים מודגש מסתיים בתוך הגביש">
 {rows.map((row,r)=><g key={r}><polyline points={row.map(p=>p.join(',')).join(' ')} fill="none" stroke={r===3?gold:Paint.dim} strokeWidth="2"/>{row.map(([x,y],i)=><Dot key={i} cx={x} cy={y} r={7} fill={r===3?gold:cyan}/>)}</g>)}
 <path d="M218 99 V117 M218 108 H234" stroke={gold} strokeWidth="2.5"/>
 <T palette={Paint} x={245} y={213} fill={Paint.ink} size={17}>סיום חצי מישור</T><path d="M245 191 H221 V119" fill="none" stroke={gold} strokeWidth="1.5" strokeDasharray="3 3"/>
 </Fig>}
function Extended(){return <Fig viewBox="0 0 450 153" label="גבול גרעין, נקבובית ותכליל: המחשות של ממשק ושל פגמים שתופסים נפח">
 {['פאזה נוספת','נקבובית','גבול גרעין'].map((label,i)=><g key={label}>
 {panel(8+148*i,8,138,136)}
 <T palette={Paint} x={77+148*i} y={128} fill={Paint.ink} size={17}>{label}</T>
 {i<2?lattice(37+148*i,32,(x,y,c,r)=>c===1&&r===1?null:<Dot cx={x} cy={y} r={5} fill={cyan}/>,3,34):<>
  {lattice(319,35,(x,y)=> <Dot cx={x} cy={y} r={3.6} fill={cyan}/>,3,16)}
  <g transform="rotate(23 414 53)">{lattice(398,35,(x,y)=> <Dot cx={x} cy={y} r={3.6} fill={gold}/>,3,16)}</g>
 </>}
 {i===0&&<ellipse cx="71" cy="66" rx="17" ry="13" fill={gold}/>} {i===1&&<ellipse cx="219" cy="66" rx="17" ry="13" fill="none" stroke={Paint.mut} strokeDasharray="3 3"/>} {i===2&&<path d="M388 21 L384 47 L390 68 L385 100" fill="none" stroke={Paint.mut} strokeWidth="2"/>}
 </g>)}
 </Fig>}
function Axes(){return <>
 <L palette={Paint} x1={55} y1={25} x2={55} y2={199} stroke={Paint.mut}/><L palette={Paint} x1={55} y1={199} x2={392} y2={199} stroke={Paint.mut}/>
 <T palette={Paint} x={57} y={18} size={17} fill={Paint.ink}>מאמץ</T><T palette={Paint} x={219} y={230} size={17} fill={Paint.ink}>עיבור</T>
 </>}
function Stress(){return <Fig viewBox="0 0 410 246" label="עקומת מאמץ מול עיבור: כניעה סביב 300 מגה־פסקל, שיא מאמץ סביב 500 מגה־פסקל ושבר סביב 25 אחוז עיבור">
 <Axes/>
 <L palette={Paint} x1={55} y1={109} x2={87} y2={109} stroke={Paint.dim} dash="3 3"/><L palette={Paint} x1={55} y1={49} x2={264} y2={49} stroke={Paint.dim} dash="3 3"/>
 <Curve d="M55 199 L87 109 C135 71 206 49 264 49 C306 49 344 67 371 91" stroke={cyan} w={3}/>
 {[[87,109],[264,49],[371,91]].map(([x,y])=><Dot key={x} cx={x} cy={y} fill={gold}/>)}
 <L palette={Paint} x1={371} y1={91} x2={371} y2={199} stroke={gold} dash="3 4"/>
 <T palette={Paint} x={29} y={114} size={16} ltr>300</T><T palette={Paint} x={29} y={54} size={16} ltr>500</T><T palette={Paint} x={33} y={76} size={12} ltr>MPa</T>
 <T palette={Paint} x={120} y={128} size={16} fill={gold}>כניעה</T><T palette={Paint} x={264} y={36} size={16} fill={gold} ltr>UTS</T><T palette={Paint} x={369} y={75} size={16} fill={gold}>שבר</T>
 <T palette={Paint} x={156} y={80} size={15} fill={Paint.ink}>הקשיה</T><T palette={Paint} x={329} y={106} size={15} fill={Paint.ink}>צוואר</T><T palette={Paint} x={367} y={221} size={16} ltr>25%</T>
 </Fig>}
function Selection(){return <Fig viewBox="0 0 410 246" label="גרף סכמטי של ארבע עקומות מאמץ ועיבור. עקומות A, B, C ו-D מסומנות ליד נקודת הסיום, ללא קנה מידה מספרי.">
 <Axes/>
 {[
 ['A',gold,'M55 199 C71 103 80 35 118 34 Q139 33 170 52',183,52],
 ['B',red,'M55 199 L94 103',103,99],
 ['C',cyan,'M55 199 C120 93 187 67 265 69 Q309 68 363 84',381,85],
 ['D',green,'M55 199 C128 157 187 147 256 146',275,148]
 ].map(([label,color,d,x,y])=><g key={label}><Curve d={d} stroke={color} w={3}/><T palette={Paint} x={x} y={y} fill={color} ltr weight="bold" size={20}>{label}</T></g>)}
 </Fig>}
function Volume(){
 const grid=(x0,y0)=>Array.from({length:16},(_,i)=>[x0+(i%4)*18,y0+Math.floor(i/4)*18]);
 return <Fig viewBox="0 0 470 148" label="ארבעה פגמים נפחיים: נקבובית ריקה, תכליל זר, משקע של פאזה נוספת וסדק">
 {['נקבובית','תכליל','משקע','סדק'].map((label,i)=>{
  const x0=8+114*i,cx=x0+53,cy=64;
  const near=([x,y],r)=>Math.hypot(x-cx,y-cy)<r;
  return <g key={label}>
  {panel(x0,8,106,124)}
  <T palette={Paint} x={cx} y={120} fill={Paint.ink} size={17}>{label}</T>
  {grid(x0+20,28).filter(([x,y])=>!(i===0&&near([x,y],20))&&!(i===1&&near([x,y],17))&&!(i===2&&Math.abs(x-cx)<19&&Math.abs(y-cy)<19)).map(([x,y],k)=><Dot key={k} cx={x} cy={y} r={3.4} fill={cyan}/>)}
  {i===0&&<ellipse cx={cx} cy={cy} rx={16} ry={13} fill={Paint.faint} stroke={Paint.mut} strokeWidth="2" strokeDasharray="3 3"/>}
  {i===1&&<circle cx={cx} cy={cy} r={13} fill={gold}/>}
  {i===2&&<><path d={`M${cx-17} ${cy-17} H${cx+17} V${cy+17} H${cx-17} Z`} fill="none" stroke={gold} strokeWidth="2"/>{[[-9,-9],[9,-9],[-9,9],[9,9]].map(([dx,dy],k)=><Dot key={k} cx={cx+dx} cy={cy+dy} r={3.4} fill={gold}/>)}</>}
  {i===3&&<polygon points={`${cx-24},${cy} ${cx-6},${cy-7} ${cx+10},${cy-4} ${cx+24},${cy+2} ${cx+6},${cy+6} ${cx-8},${cy+4}`} fill={Paint.faint} stroke={Paint.mut} strokeWidth="2"/>}
  </g>;
 })}
 </Fig>}
export const ss13Figures={'ss13-points':Points,'ss13-ionic':Ionic,'ss13-energy':Energy,'ss13-edge':Edge,'ss13-extended':Extended,'ss13-stress':Stress,'ss13-selection':Selection,'ss13-volume':Volume};
export const ss13Schematic=new Set(Object.keys(ss13Figures));

// Keep the control outside the art and keep reviewed shared renderers unchanged.
export function SS13FigureBlock({p,accent,CaptionText}){
 const [zoom,setZoom]=useState(false),Artwork=ss13Figures[p.figure];
 return <figure className={zoom?'figure-block zoomed':'figure-block'} data-course-figure={p.figure} data-scratchpad-art={p.figure}>
  <button type="button" className="fig-zoom" style={{position:'static',display:'block',marginInlineEnd:'auto',marginBlockEnd:'.5rem'}} onClick={()=>setZoom(z=>!z)} aria-expanded={zoom} aria-label={zoom?'הקטנת התרשים':'הגדלת התרשים'}>{zoom?'הקטנה ←':'הגדלה +'}</button>
  <div className="fig-scroll"><Artwork accent={accent}/></div>
  <figcaption><CaptionText text={p.text+' התרשים סכמטי ואינו בקנה מידה.'}/></figcaption>
 </figure>;
}
