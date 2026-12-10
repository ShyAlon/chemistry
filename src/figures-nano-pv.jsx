import {bidiElement} from './bidi-react.js';
import React,{useState} from 'react';
import {C,T,L,Arrow,Curve,Dot,Box,Fig} from './figures-core.jsx';

const gold='#ffcc65',blue='#95cbff',pink='#ffa0bd',green='#92e6ad';
const Label=props=><T size={23} fill={C.ink} {...props}/>;
const S=(label,height,children)=><Fig viewBox={`0 0 560 ${height}`} label={label}>{children}</Fig>;
const line=(x1,y1,x2,y2,stroke=C.mut)=> <L {...{x1,y1,x2,y2,stroke}} w={3}/>;
const arrow=(x1,y1,x2,y2,stroke,id)=> <Arrow {...{x1,y1,x2,y2,stroke,id}} w={3}/>;
function Reveal({labels,label,notes,height,children}){
 const [step,setStep]=useState(0);
 return <div><div role="group" aria-label="שלבי התרשים" style={{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:6,padding:6}}>
 {labels.map((x,i)=><button key={x} className="anim-btn" style={{width:'auto',padding:'4px 10px',borderColor:i===step?gold:undefined,minHeight:44}} type="button" aria-pressed={step===i} onClick={()=>setStep(i)}><span>{x}</span></button>)}
 </div>{S(label[step],height,children(step))}
 <div role="status" className="pv-step-result" style={{margin:'8px 10px 4px',lineHeight:1.55,minHeight:'1.55em'}}>{notes[step]||null}</div></div>;
}
function Flow(){return <Reveal height={225} labels={['לפני הגילוי','חשיפת המסלולים']} notes={['', 'הזרם במעגל מעביר חלק מהאנרגיה לעומס. השאר יכול לצאת כאור מוחזר, כאור שעובר בלי להיבלע או כחום. החצים מציינים העברת אנרגיה, לא חוטים.']} label={['האור פוגע בתא, והעומס מחובר למעגל.','חלק מהאנרגיה מגיע לעומס; חלק מוחזר, עובר דרך התא או יוצא כחום.']}>{s=><>
 <Label x={86} y={61} fill={gold}>אור נכנס</Label>{arrow(85,80,178,80,gold,'pvlight')}<Box x={188} y={46} w={155} h={68} fill={C.soft}/><Label x={265} y={87}>תא שמש</Label>
 <Box x={405} y={46} w={121} h={68} fill={C.soft}/><Label x={465} y={87}>עומס</Label>
 {s===1&&<>{arrow(349,80,397,80,green,'pvuse')}{arrow(265,121,265,158,pink,'pvlose')}<Label x={275} y={198} fill={pink}>החזרה, מעבר וחום</Label></>}
 </>}</Reveal>}
function Spectrum(){return S('סף סיליקון: לאורך גל ארוך יותר מהסף אנרגיית הפוטון לא מספיקה.',190,<>
 <Label x={280} y={31}>סף אנרגיה בסיליקון</Label>{line(55,90,315,90,blue)}{arrow(319,90,514,90,C.mut,'pvspec')}{line(315,64,315,120,gold)}<Label x={315} y={151} ltr fill={gold}>≈ 1100 nm</Label>
 <Label x={158} y={67} fill={blue}>מעל סף האנרגיה</Label><Label x={429} y={67}>מתחת לסף</Label><Label x={280} y={182}>אורך הגל גדל ימינה</Label>
 </>)}
function Bands(){return <Reveal height={220} labels={['לפני הגילוי','0.9 eV','1.5 eV']} label={['אלקטרון בפס הערכיות; פס ההולכה מעליו.','האלקטרון נשאר בפס הערכיות.','אלקטרון עובר לפס ההולכה ומשאיר חור בפס הערכיות.']} notes={['',<>פוטון של <bdi dir="ltr">0.9 eV</bdi> לא מספיק למעבר: האנרגיה שלו קטנה מהפער.</>,<>פוטון של <bdi dir="ltr">1.5 eV</bdi> עובר את סף האנרגיה, אבל זה לא מבטיח בליעה. אם האלקטרון עובר לפס ההולכה, נשאר חור: מקום פנוי שמתנהג כנשא חיובי, לא פרוטון. עודף אנרגיה יכול להשתחרר כחום.</>]}>{s=><>
 {line(68,55,325,55,blue)}{line(68,148,325,148,C.mut)}<Label x={436} y={61}>פס הולכה</Label><Label x={436} y={154}>פס ערכיות</Label>
 <Dot cx={138} cy={s===2?55:148} r={10} fill={blue}/>{s===1&&arrow(175,141,175,105,gold,'pvshort')}
 {s===2&&<>{arrow(175,139,175,62,gold,'pvlong')}<Dot cx={138} cy={148} r={10} fill={C.faint} stroke={pink} w={3}/></>}
 <Label x={280} y={200} fill={s===2?pink:gold}>{['מה יקרה לאלקטרון?','אין מספיק אנרגיה למעבר','אלקטרון למעלה, חור למטה'][s]}</Label>
 </>}</Reveal>}
function Fermi(){return S('אכלוס מצבים חוצה חצי ברמת פרמי. הסכמה אינה בקנה מידה.',228,<>
 {line(70,173,502,173)}{line(70,34,70,173)}{line(70,109,285,109,C.line)}{line(285,109,285,173,C.line)}<Curve d="M78 44 C202 44 227 52 285 109 S380 163 493 165" stroke={blue} w={4}/><Dot cx={285} cy={109} r={7} fill={gold}/>
 <Label x={317} y={101} fill={gold} ltr>½</Label><Label x={285} y={205}>רמת פרמי</Label><Label x={459} y={206}>אנרגיה</Label><Label x={154} y={32}>אכלוס גבוה</Label>
 </>)}
function Doping(){return S('זרחן יוצר נשאי רוב מסוג אלקטרונים; בורון יוצר נשאי רוב מסוג חורים.',206,<>
 <Box x={22} y={28} w={243} h={152} fill={C.faint}/><Box x={295} y={28} w={243} h={152} fill={C.faint}/>
 <Label x={145} y={66}>זרחן תורם</Label><Label x={415} y={66}>בורון מקבל</Label><Dot cx={145} cy={101} r={13} fill={blue}/><Dot cx={415} cy={101} r={13} fill={C.faint} stroke={pink} w={3}/>
 <Label x={145} y={148} fill={blue}>אלקטרון נייד</Label><Label x={415} y={148} fill={pink}>חור נייד</Label>
 </>)}
function Junction(){return <Reveal height={240} labels={['לפני המגע','אחרי המגע','תחת אור']} label={['שני אזורי סיליקון לפני המגע.','יונים קבועים ושדה שמצביע מאזור n לאזור p.','האלקטרון נע לצד n והחור לצד p.']} notes={['',<>השדה פונה מצד <bdi dir="ltr">n</bdi> לצד <bdi dir="ltr">p</bdi>. עכשיו חזו לאיזה צד ינוע כל נשא שנוצר באור.</>,<>השדה דוחף את האלקטרון לצד <bdi dir="ltr">n</bdi> ואת החור לצד <bdi dir="ltr">p</bdi>. האלקטרון שלילי ולכן נע נגד כיוון השדה; החור חיובי ולכן נע בכיוון השדה.</>]}>{s=><>
 <Box x={54} y={40} w={220} h={145} fill={C.faint}/><Box x={286} y={40} w={220} h={145} fill={C.faint}/><Label x={122} y={74} ltr>p</Label><Label x={445} y={74} ltr>n</Label>
 {s>0?<><Label x={240} y={77} fill={pink} ltr>− −</Label><Label x={320} y={77} fill={blue} ltr>+ +</Label>{arrow(357,103,197,103,gold,'pvfield')}<Label x={280} y={133} fill={gold}>שדה</Label></>:<Label x={280} y={212}>כל צד כמעט נייטרלי</Label>}
 {s===2&&<>{arrow(285,157,429,157,blue,'pve')}{arrow(275,157,131,157,pink,'pvh')}<Label x={420} y={217} fill={blue}>אלקטרון</Label><Label x={140} y={217} fill={pink}>חור</Label></>}
 </>}</Reveal>}
function IV(){return <Reveal height={256} labels={['לפני הגילוי','קצר','נקודה בעקומה','מעגל פתוח']}
 label={['עקומת זרם–מתח של תא מואר ללא נקודה מסומנת.','בקצר המתח וההספק אפס.','בנקודת ההספק המרבי מלבן המתח כפול הזרם הגדול ביותר.','במעגל פתוח הזרם וההספק אפס.']}
 notes={['','בקצר זורם הזרם הגבוה ביותר, אבל המתח אפס. מתח כפול זרם נותן אפס הספק.','שטח המלבן הוא מתח כפול זרם. בתרשים הזה המלבן הגדול ביותר מתקבל בנקודה המסומנת.','במעגל פתוח אין זרם, כך שגם כאן ההספק אפס.']}>
 {s=>{const point=v=>[83+404*v,192-129*(1-v**8)];const [x,y]=point([0,0,9**(-1/8),1][s]);const d=Array.from({length:61},(_,i)=>`${i===0?'M':'L'}${point(i/60).join(' ')}`).join(' ');return <>
 {line(83,32,83,192)}{line(83,192,500,192)}
 {s===2&&<path d={`M83 192 V${y} H${x} V192 Z`} fill={green} opacity=".25"/>}
 <Curve d={d} stroke={blue} w={4}/>{s>0&&<Dot cx={x} cy={y} r={8} fill={gold}/>}
 <Label x={57} y={31}>זרם</Label><Label x={480} y={222}>מתח</Label><Label x={274} y={241} fill={gold}>{['איפה ההספק הכי גדול?','מתח אפס','שטח המלבן מייצג הספק','זרם אפס'][s]}</Label>
 </>}}</Reveal>}
function Power(){return S('בדוגמה, מהארה של עשרה ואט מופק ואט וחצי. הנצילות היא 15 אחוז.',175,<>
 <Box x={23} y={25} w={216} h={116} fill={C.faint}/><Box x={320} y={25} w={217} h={116} fill={C.faint}/>
 <Label x={129} y={66}>הספק אור</Label><Label x={129} y={109} ltr fill={gold}>10 W</Label><Label x={429} y={66}>הספק חשמלי</Label><Label x={429} y={109} ltr fill={green}>1.5 W</Label>{arrow(250,82,309,82,green,'pvpow')}
 </>)}
// Leave room for the topic figure's shared zoom button above the drawing and controls.
const inset=F=>function PvInset(){return <div style={{paddingTop:38}}><F/></div>};
export const nanoPvFigures={'pv-flow':inset(Flow),'pv-spectrum':inset(Spectrum),'pv-bands':inset(Bands),'pv-fermi':inset(Fermi),'pv-doping':inset(Doping),'pv-junction':inset(Junction),'pv-iv':inset(IV),'pv-power':inset(Power)};
