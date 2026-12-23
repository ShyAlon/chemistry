import React,{useState} from 'react';
import {bidiElement} from './bidi-react.js';
import {C,T,L,Arrow,Box,Fig} from './figures-core.jsx';
const accent='#71e4d0';

function Optics(){return <Fig viewBox="0 0 560 370" label="פער CdS הוא 2.42 אלקטרון וולט. פוטון של 575 ננומטר נותן 2.16 אלקטרון וולט ואינו מספיק. בגרף מול אורך גל קצה הבליעה נמצא ב־512.4 ננומטר והבליעה בצד הקצר יותר.">
 <Box x={60} y={35} w={440} h={42} fill="#263d51"/><Box x={60} y={162} w={440} h={42} fill="#1e4745"/>
 <T x={280} y={62} fill={C.ink}>פס ההולכה</T><T x={280} y={190} fill={C.ink}>פס הערכיות</T>
 <Arrow x1={95} y1={162} x2={95} y2={78} stroke={accent} id="sq2-energy"/><T x={175} y={122} ltr fill={C.ink}>E_g = 2.42 eV</T>
 <Arrow x1={380} y1={162} x2={380} y2={87} stroke="#f0c978" id="sq2-low"/><T x={440} y={112} ltr>2.16 eV</T>
 <L x1={65} y1={325} x2={500} y2={325}/><L x1={65} y1={325} x2={65} y2={230}/>
 <path d="M70 242 H250 Q265 242 270 280 Q275 317 300 317 H490" stroke={accent} fill="none" strokeWidth="3"/>
 <L x1={270} y1={230} x2={270} y2={330} dash="4 4"/><L x1={390} y1={230} x2={390} y2={330} dash="4 4"/>
 <T x={270} y={349} ltr>512.4</T><T x={390} y={349} ltr>575</T><T x={490} y={349} ltr>λ / nm</T>
 <T x={140} y={225}>בליעה גבוהה</T><T x={430} y={288}>מתחת לסף</T>
 </Fig>}
function Fermi(){return <Fig viewBox="0 0 560 270" label="Zn באתר In יוצר חומר מסוג p עם רמת פרמי קרובה לפס הערכיות; S באתר P יוצר חומר מסוג n עם רמת פרמי קרובה לפס ההולכה. האנרגיה גדלה מעלה.">
 <T x={140} y={30} ltr fill={C.ink}>Zn at In site · p-type</T><T x={420} y={30} ltr fill={C.ink}>S at P site · n-type</T>
 {[40,320].map(x=><g key={x}><L x1={x} y1={70} x2={x+200} y2={70} w={3}/><L x1={x} y1={210} x2={x+200} y2={210} w={3}/></g>)}
 <L x1={40} y1={180} x2={240} y2={180} stroke={accent} dash="6 4" w={2}/><L x1={320} y1={100} x2={520} y2={100} stroke={accent} dash="6 4" w={2}/>
 <T x={140} y={163} ltr fill={accent}>E_F</T><T x={420} y={125} ltr fill={accent}>E_F</T><T x={280} y={75} ltr>E_C</T><T x={280} y={215} ltr>E_V</T>
 <T x={140} y={250}>חורים הם נושאי הרוב</T><T x={420} y={250}>אלקטרונים הם נושאי הרוב</T>
 </Fig>}
function Plane({offset,points,label}){
 const pt=([x,y,z])=>[offset+85+60*y-50*x,170-90*z+26*x+12*y];
 const lines=[];
 for(const x of [0,1])for(const y of [0,1])for(const z of [0,1])for(let a=0;a<3;a++){const v=[x,y,z];if(v[a]===0){const u=[...v];u[a]=1;const p=pt(v),q=pt(u);lines.push(<L key={v.join('')+a} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]}/>);}}
 return <g>{lines}<polygon points={points.map(p=>pt(p).join(',')).join(' ')} stroke={accent} fill={accent} fillOpacity=".3" strokeWidth="2"/>
 <T x={offset+90} y={45} ltr fill={C.ink}>{label}</T>
 {[[[0,0,0],'O'],[[1,0,0],'x'],[[0,1,0],'y'],[[0,0,1],'z']].map(([v,t])=>{const p=pt(v);return <T key={t} x={p[0]-9} y={p[1]-6} ltr size={12}>{t}</T>})}
 </g>
}
const planeModels=[
 {label:'(211)',points:[[.5,0,0],[0,1,0],[0,0,1]],description:'חותך את x בחצי ואת y ו־z באחת.'},
 {label:'(102)',points:[[1,0,0],[1,1,0],[0,1,.5],[0,0,.5]],description:'מקביל ל־y; חותך את x באחת ואת z בחצי.'},
 {label:'(030)',points:[[0,1/3,0],[1,1/3,0],[1,1/3,1],[0,1/3,1]],description:'החיתוך עם y הוא בשליש; מקביל ל־x ול־z.'},
];
function Planes(){return <><div className="sq2-planes-wide"><Fig viewBox="0 0 560 240" label={planeModels.map(({label,description})=>label+' '+description).join(' ')}>{planeModels.map((model,i)=><Plane key={model.label} offset={185*i} {...model}/>)}</Fig></div><div className="sq2-planes-small">{planeModels.map(model=><Fig key={model.label} viewBox="5 25 165 192" label={model.label+' '+model.description}><Plane offset={0} {...model}/></Fig>)}</div></>}
function Bragg(){return <Fig viewBox="0 0 560 250" label="גלים מפוזרים ממישורים במרווח d. הזווית בין הקרן למישור היא תטא. הפרש הדרך הוא 2d sinθ, והתאבכות בונה מתקבלת כאשר הוא כפולה שלמה של אורך הגל.">
 <L x1={35} y1={105} x2={530} y2={105} w={2}/><L x1={35} y1={185} x2={530} y2={185} w={2}/>
 <path d="M65 25 L225 105 L385 25 M65 85 L265 185 L465 85" fill="none" stroke={accent} strokeWidth="3"/>
 <L x1={470} y1={110} x2={470} y2={180} stroke="#f0c978"/><T x={488} y={152} ltr>d</T><T x={186} y={98} ltr>θ</T>
 <T x={280} y={231} ltr fill={C.ink}>Δpath = 2d sinθ = n_B λ</T>
 </Fig>}
function Radius(){return <Fig viewBox="0 0 560 250" label="ב־BCC האטומים נוגעים לאורך אלכסון הגוף: רדיוס של אטום פינה, קוטר של אטום מרכזי ורדיוס של הפינה הנגדית. ארבעה רדיוסים שווים לשורש שלוש כפול קבוע הסריג.">
 <T x={280} y={25} fill={C.ink}>מגע לאורך אלכסון הגוף</T>
 {[140,280,420].map((x,i)=><circle key={x} cx={x} cy="120" r="70" fill={i===1?'#24493f':'#233e53'} stroke={accent}/>)}
 <L x1={140} y1={120} x2={420} y2={120} stroke={C.ink} w={2}/>
 <T x={175} y={108} ltr>r</T><T x={280} y={108} ltr>2r</T><T x={385} y={108} ltr>r</T>
 <T x={140} y={210}>פינה</T><T x={280} y={210}>מרכז הגוף</T><T x={420} y={210}>פינה</T><T x={280} y={240} ltr fill={accent}>√3a = 4r</T>
 </Fig>}
const figures={'sq2-optics':Optics,'sq2-fermi':Fermi,'sq2-planes':Planes,'sq2-bragg':Bragg,'sq2-radius':Radius};
// Shared figure classes provide the same scroll/zoom behavior as topic figures.
export function Quiz2Figure({block}){
 const [zoom,setZoom]=useState(false);const Drawing=figures[block.figure];
 if(!Drawing)throw Error('Unknown Quiz 2 figure: '+block.figure);
 return <figure className={'figure-block sq2-figure '+block.figure+(zoom?' zoomed':'')}><button type="button" className="fig-zoom" aria-expanded={zoom} aria-label={zoom?'הקטנת התרשים':'הגדלת התרשים'} onClick={()=>setZoom(v=>!v)}>{zoom?'הקטנה ←':'הגדלה +'}</button><p className="sq2-figure-hint">התרשים רחב: אפשר לגלול אותו הצידה או להגדיל אותו.</p><div className="fig-scroll" role="region" aria-label="תרשים הניתן לגלילה אופקית" tabIndex={0}><Drawing/></div><figcaption>{block.text} התרשים סכמטי ואינו בקנה מידה.</figcaption></figure>;
}
