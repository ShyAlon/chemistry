import {bidiElement} from './bidi-react.js';
import React from 'react';
import {T,L,Curve,Dot,Fig,figurePalette as Paint} from './figures-core.jsx';
import {series} from './figure-series.js';

const cyan=series('teal','#71e4f4'),gold=series('amber','#f0c978'),red=series('red','#f09797'),green=series('green','#8be1a6');
const panel=(x,y,w,h)=> <rect x={x} y={y} width={w} height={h} rx="11" fill={Paint.faint} stroke={Paint.line}/>;
const ring=(x,y)=> <circle cx={x} cy={y} r="9" fill="none" stroke={gold} strokeWidth="2" strokeDasharray="3 3"/>;
const lattice=(x,y,draw,n=4,step=26)=>Array.from({length:n*n},(_,i)=>draw(x+(i%n)*step,y+Math.floor(i/n)*step,i%n,Math.floor(i/n)));
const axes=(w,h)=><>
 <L palette={Paint} x1={52} y1={20} x2={52} y2={h-42} stroke={Paint.mut}/>
 <L palette={Paint} x1={52} y1={h-42} x2={w-16} y2={h-42} stroke={Paint.mut}/>
</>;

function Classify(){return <Fig viewBox="0 0 470 156" label="ארבעה ממדים של פגם: אתר ריק, נקע, גבול גרעין ונקבובית">
 {['אתר ריק','נקע','גבול גרעין','נקבובית'].map((label,i)=>{const x0=8+114*i,cx=x0+52;return <g key={label}>
  {panel(x0,8,104,132)}<T palette={Paint} x={cx} y={126} fill={Paint.ink} size={16}>{label}</T>
  {i===0&&lattice(x0+22,26,(x,y,c,r)=>c===2&&r===1?ring(x,y):<Dot cx={x} cy={y} r={5.4} fill={cyan}/>,3,22)}
  {i===1&&Array.from({length:4},(_,r)=>Array.from({length:r===2?3:4},(_,c)=><Dot key={r+'-'+c} cx={x0+24+c*20} cy={26+r*18} r={4.6} fill={r===2?gold:cyan}/>))}
  {i===2&&<>{lattice(x0+16,26,(x,y)=><Dot cx={x} cy={y} r={3.4} fill={cyan}/>,3,15)}<g transform={`rotate(14 ${x0+52} 40)`}>{lattice(x0+52,26,(x,y)=><Dot cx={x} cy={y} r={3.4} fill={gold}/>,3,15)}</g></>}
  {i===3&&lattice(x0+20,26,(x,y)=>Math.hypot(x-cx,y-56)<17?null:<Dot cx={x} cy={y} r={4.6} fill={cyan}/>,4,20)}
  {i===3&&<circle cx={cx} cy={56} r={16} fill="none" stroke={Paint.mut} strokeWidth="2" strokeDasharray="3 3"/>}
 </g>})}
</Fig>}

function Sites(){return <Fig viewBox="0 0 470 156" label="שלושה שינויים באתר סריג אחד: אטום בין האתרים, אטום זר באתר תחליפי ואתר ריק">
 {['אתר ביניים','תחליפי','אתר ריק'].map((label,i)=>{const x0=8+152*i,cx=x0+68;return <g key={label}>
  {panel(x0,8,140,132)}<T palette={Paint} x={cx} y={126} fill={Paint.ink} size={16}>{label}</T>
  {lattice(x0+28,30,(x,y,c,r)=>(c===1&&r===1&&i===2)?ring(x,y):<Dot cx={x} cy={y} r={7} fill={(c===1&&r===1&&i===1)?gold:cyan}/>,3,34)}
  {i===0&&<Dot cx={x0+45} cy={47} r={5.4} fill={gold}/>}
 </g>})}
</Fig>}

function FreeEnergy(){
 const t=.44,x=52+286*t,y=112+92*t-96*t*t;
 return <Fig viewBox="0 0 400 240" label="שלוש עקומות מול שיעור האתרים הריקים: עלות אנטלפית, תרומה אנטרופית שלילית וסכומן עם מינימום בשיעור קטן וחיובי">
 {axes(400,240)}
 <L palette={Paint} x1={52} y1={112} x2={356} y2={112} stroke={Paint.dim} dash="4 4"/>
 <Curve d="M52 112 L338 26" stroke={red} w={3}/>
 <Curve d="M52 112 Q190 200 338 186" stroke={cyan} w={3}/>
 <Curve d="M52 112 Q190 160 338 104" stroke={gold} w={3}/>
 <L palette={Paint} x1={x} x2={x} y1={y} y2={198} stroke={gold} dash="4 4"/><Dot cx={x} cy={y} fill={gold}/>
 <T palette={Paint} x={344} y={30} ltr fill={red} size={17}>ΔH</T><T palette={Paint} x={344} y={186} ltr fill={cyan} size={16}>−TΔS</T><T palette={Paint} x={346} y={104} ltr fill={gold} size={17}>ΔG</T>
 <T palette={Paint} x={48} y={16} fill={Paint.ink} size={15}>שינוי אנרגיה</T><T palette={Paint} x={190} y={228} fill={Paint.ink} size={17}>שיעור אתרים ריקים</T>
</Fig>}

function DislocationLine(){return <Fig viewBox="0 0 430 190" label="משמאל חתך של נקע קצה שבו חצי מישור מסתיים בתוך הגביש, ומימין מבט לאורך קו הנקע שבו הוא נראה כנקודה">
 {panel(6,8,196,150)}{panel(214,8,208,150)}
 {[4,4,3,4,4].map((n,r)=>Array.from({length:n},(_,c)=><Dot key={'l'+r+c} cx={40+c*26} cy={30+r*21} r={6.4} fill={r===2?gold:cyan}/>))}
 <T palette={Paint} x={104} y={148} size={15} fill={Paint.ink}>חצי מישור מסתיים</T>
 {Array.from({length:25},(_,i)=>{const c=i%5,r=Math.floor(i/5);return <Dot key={'r'+i} cx={252+c*27} cy={34+r*21} r={6.4} fill={c===2&&r===2?gold:cyan}/>})}
 <path d="M306 66 V86 M306 76 H316" stroke={Paint.ink} strokeWidth="2"/>
 <T palette={Paint} x={300} y={148} size={15} fill={Paint.ink}>מבט לאורך הקו</T>
</Fig>}

function Glide(){return <Fig viewBox="0 0 470 170" label="משמאל גלישת נקע שבה רק אטומים סמוך לקו מחליפים שכנים, ומימין גזירה אחידה של שכבה שלמה">
 {['גלישת נקע','גזירה אחידה'].map((label,i)=>{const x0=8+228*i;return <g key={label}>
  {panel(x0,8,220,132)}<T palette={Paint} x={x0+110} y={126} fill={Paint.ink} size={16}>{label}</T>
  {Array.from({length:20},(_,k)=>{const c=k%5,r=Math.floor(k/5);const shift=i? (r<2?12:0) : (r<2?Math.max(0,12-(c-2)*3):0);return <Dot key={k} cx={x0+34+c*36+shift} cy={34+r*16} r={5.2} fill={cyan}/>})}
  {!i&&<><L palette={Paint} x1={x0+18} x2={x0+206} y1={58} y2={58} stroke={gold} dash="5 4"/><T palette={Paint} x={x0+168} y={22} size={13} fill={gold}>קו נע</T></>}
 </g>})}
</Fig>}

function SlipSystems(){return <Fig viewBox="0 0 470 214" label="תא יחידה של FCC עם מישור 111, מבט לאורך 111 עם שלושה כיוונים במישור, וצפיפות מישורית בשלוש משפחות מישורים">
 {panel(6,8,180,146)}{panel(190,8,140,146)}{panel(334,8,130,146)}
 <g stroke={Paint.mut} strokeWidth="1.6" fill="none">
  <path d="M30 120 L120 120 L120 40 L30 40 Z"/><path d="M30 120 L74 142 L164 142 L120 120"/><path d="M120 40 L164 62 L164 142"/><path d="M30 40 L74 62 L164 62"/>
 </g>
 <polygon points="30,40 120,120 74,142" fill={gold} opacity="0.35"/>
 {[[30,120],[120,120],[120,40],[30,40],[74,142],[164,142],[164,62],[74,62]].map(([x,y],k)=><Dot key={k} cx={x} cy={y} r={3.6} fill={Paint.ink}/>)}
 <T palette={Paint} x={92} y={170} fill={Paint.ink} size={15}>מישור (111)</T>
 {Array.from({length:12},(_,k)=>{const c=k%4,r=Math.floor(k/4);return <Dot key={'p'+k} cx={210+c*30+(r%2)*15} cy={46+r*30} r={9} fill={Paint.faint} stroke={Paint.mut}/>})}
 <path d="M240 76 L285 46 L285 106 Z" fill="none" stroke={gold} strokeWidth="2.4"/>
 <T palette={Paint} x={260} y={170} fill={Paint.ink} size={15}>מבט לאורך [111]</T>
 {[['(111)','2.31/a²',1],['(110)','1.41/a²',0.60],['(100)','2/a²',0.42]].map(([lab,val,frac],k)=><g key={lab}>
  <T palette={Paint} x={399} y={46+k*34} size={11} fill={Paint.ink} ltr>{lab+' '+val}</T>
  <L palette={Paint} x1={449-100*frac} x2={449} y1={56+k*34} y2={56+k*34} stroke={k===0?gold:cyan} />
 </g>)}
 <T palette={Paint} x={399} y={170} fill={Paint.ink} size={13}>צפיפות מישורית</T>
</Fig>}

function Surface(){return <Fig viewBox="0 0 430 160" label="פני שטח חופשיים שבהם לאטום יש שכנים פחותים, וגבול גרעין בין שני גרעינים בכיוונים שונים">
 {panel(6,8,200,140)}{panel(214,8,210,140)}
 {lattice(40,26,(x,y,c,r)=>{const edge=c===0||c===3||r===0||r===3;return <Dot cx={x} cy={y} r={6} fill={edge?gold:cyan}/>},4,30)}
 <T palette={Paint} x={104} y={140} fill={Paint.ink} size={15}>פני שטח</T>
 {lattice(240,34,(x,y)=><Dot cx={x} cy={y} r={3.6} fill={cyan}/>,3,16)}
 <g transform="rotate(26 340 56)">{lattice(318,34,(x,y)=><Dot cx={x} cy={y} r={3.6} fill={gold}/>,3,16)}</g>
 <path d="M330 20 L326 52 L332 84 L327 112" fill="none" stroke={Paint.mut} strokeWidth="2"/>
 <T palette={Paint} x={318} y={140} fill={Paint.ink} size={15}>גבול גרעין</T>
</Fig>}

function FiveStages(){return <Fig viewBox="0 0 410 250" label="עקומת מאמץ ועיבור עם חמישה מסומנים: שיפוע אלסטי, כניעה, הקשיה בעבודה, שיא מאמץ ושבר">
 {axes(410,250)}
 <Curve d="M52 208 L92 112 C140 74 214 52 274 52 C316 52 352 70 378 96" stroke={cyan} w={3}/>
 {[[92,112],[274,52],[378,96]].map(([x,y])=> <Dot key={x} cx={x} cy={y} fill={gold}/>)}
 {[[1,60,168],[2,100,98],[3,186,74],[4,274,36],[5,384,110]].map(([n,x,y])=><g key={n}><circle cx={x} cy={y} r="10" fill={Paint.faint} stroke={gold}/><T palette={Paint} x={x} y={y+4} size={12} ltr fill={Paint.ink}>{n}</T></g>)}
 <T palette={Paint} x={44} y={16} fill={Paint.ink} size={14}>מאמץ</T><T palette={Paint} x={214} y={240} fill={Paint.ink} size={15}>עיבור</T>
</Fig>}

function Unload(){return <Fig viewBox="0 0 410 236" label="פריקה באמצע העקומה בקו מקביל לקטע האלסטי, והעיבור הפלסטי שנשאר על הציר">
 {axes(410,236)}
 <Curve d="M52 196 L96 108 C150 72 230 58 300 66" stroke={cyan} w={3}/>
 <L palette={Paint} x1={300} x2={235} y1={66} y2={196} stroke={gold} dash="5 4"/>
 <Dot cx={300} cy={66} fill={gold}/>
 <L palette={Paint} x1={52} y1={196} x2={235} y2={196} stroke={gold}/>
 <T palette={Paint} x={144} y={186} fill={gold} size={13}>עיבור פלסטי</T>
 <T palette={Paint} x={250} y={54} fill={Paint.ink} size={14}>פריקה</T>
 <T palette={Paint} x={44} y={16} fill={Paint.ink} size={14}>מאמץ</T><T palette={Paint} x={214} y={228} fill={Paint.ink} size={15}>עיבור</T>
</Fig>}

function Toughness(){return <Fig viewBox="0 0 410 236" label="שתי עקומות: חזקה ופריכה שנשברת מוקדם, וחלשה ומשיכה שנמשכת רחוק, ושתי שטחי האנרגיה שמתחתן">
 {axes(410,236)}
 <path d="M52 196 L92 92 C112 60 128 54 140 62 L150 84 L140 100" fill="none" stroke={red} strokeWidth="3"/>
 <path d="M52 196 L92 92 C112 60 128 54 140 62 L150 84 L140 100 L52 196 Z" fill={red} opacity="0.14"/>
 <Curve d="M52 196 C120 150 200 128 300 124" stroke={cyan} w={3}/>
 <path d="M52 196 C120 150 200 128 300 124 L300 196 Z" fill={cyan} opacity="0.14"/>
 <T palette={Paint} x={132} y={48} fill={red} size={14}>חזק ופריך</T>
 <T palette={Paint} x={262} y={112} fill={cyan} size={14}>חלש ומשיך</T>
 <T palette={Paint} x={44} y={16} fill={Paint.ink} size={14}>מאמץ</T><T palette={Paint} x={214} y={228} fill={Paint.ink} size={15}>עיבור</T>
</Fig>}

function Cooling(){return <Fig viewBox="0 0 410 226" label="שתי עקומות קירור: קירור איטי בכבשן וקירור מהיר במים, משתי טמפרטורות התחלה זהות לטמפרטורת החדר">
 {axes(410,226)}
 <Curve d="M60 40 C130 70 220 130 320 172" stroke={red} w={3}/>
 <Curve d="M60 40 C74 140 96 166 180 172 L330 172" stroke={cyan} w={3}/>
 <T palette={Paint} x={205} y={84} fill={red} size={14}>קירוב איטי</T>
 <T palette={Paint} x={152} y={152} fill={cyan} size={14}>קירור מהיר</T>
 <T palette={Paint} x={40} y={16} fill={Paint.ink} size={14}>טמפרטורה</T><T palette={Paint} x={244} y={216} fill={Paint.ink} size={15}>זמן</T>
</Fig>}

function Engineering(){return <Fig viewBox="0 0 470 168" label="שלושה פגמים מתוכננים: מרכז חנקן ואתר ריק ביהלום, זרחן ובורון באתרי סיליקון, ופחמן בין אטומי ברזל">
 {['יהלום: חנקן ואתר ריק','סיליקון: זרחן ובורון','פלדה: פחמן'].map((label,i)=>{const x0=8+154*i,cx=x0+72;return <g key={label}>
  {panel(x0,8,146,140)}<T palette={Paint} x={cx} y={130} fill={Paint.ink} size={13}>{label}</T>
  {lattice(x0+30,30,(x,y,c,r)=><Dot cx={x} cy={y} r={5.4} fill={(i===0&&c===1&&r===1)?green:(i===1&&c===1&&r===1)?gold:(i===1&&c===2&&r===1)?red:cyan}/>,3,30)}
  {i===0&&ring(x0+60,60)}
  {i===2&&<Dot cx={x0+45} cy={60} r={4.4} fill={gold}/>}
  {i===0&&<T palette={Paint} x={x0+38} y={118} size={11} fill={green}>N</T>}
  {i===1&&<><T palette={Paint} x={x0+30} y={118} size={11} fill={gold}>P</T><T palette={Paint} x={x0+62} y={118} size={11} fill={red}>B</T></>}
 </g>})}
</Fig>}

export const ss16Figures={'ss16-classify':Classify,'ss16-sites':Sites,'ss16-free-energy':FreeEnergy,'ss16-dislocation-line':DislocationLine,'ss16-glide-vs-shear':Glide,'ss16-slip-systems':SlipSystems,'ss16-surface':Surface,'ss16-five-stages':FiveStages,'ss16-unload':Unload,'ss16-toughness':Toughness,'ss16-cooling':Cooling,'ss16-defect-engineering':Engineering};
export const ss16Schematic=new Set(Object.keys(ss16Figures));
