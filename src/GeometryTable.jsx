// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from './bidi-react.js';
import React from 'react';
import {GEOMETRY_ROWS} from './geometry-table-data.js';
import {TableView} from './TableView.jsx';
import './geometry-table.css';
import './geometry-sticky.css';
// One small ball-and-stick drawing per cell: bonds are lines to atoms, lone pairs are shaded lobes (light oblique projection).
const proj=([x,y,z],s,cx,cy)=>[cx+s*(x+0.62*z),cy-s*(y+0.46*z)];
export function Mini({bonds,lps,label,className='geo-mini'}){
 const cx=50,cy=46,s=30;
 const items=[...bonds.map(v=>({v,k:'b'})),...lps.map(v=>({v,k:'l'}))].sort((a,b)=>a.v[2]-b.v[2]);
 return <svg viewBox="0 0 100 92" role="img" aria-label={label} className={className}>
  {items.map((it,i)=>{
   if(it.k==='l'){
    const [lx,ly]=proj(it.v.map(c=>c*0.62),s,cx,cy);const ang=Math.atan2(ly-cy,lx-cx)*180/Math.PI;
    return <g key={i} transform={`rotate(${ang} ${lx} ${ly})`}><ellipse cx={lx+3} cy={ly} rx={11} ry={6.5} fill="#f2b86b" opacity={0.3} stroke="#f2b86b" strokeWidth={1}/><circle cx={lx} cy={ly} r={1.8} fill="#f2b86b"/><circle cx={lx+6} cy={ly} r={1.8} fill="#f2b86b"/></g>;
   }
   const [x,y]=proj(it.v,s,cx,cy);const z=it.v[2];
   return <g key={i}><line x1={cx} y1={cy} x2={x} y2={y} stroke="#a4b0c4" strokeWidth={z<-0.3?1.6:2.4} strokeDasharray={z<-0.3?'3 2':undefined}/><circle cx={x} cy={y} r={6+1.4*(z+1)/2*2} fill="#5ab86b" stroke="#2c6b38" strokeWidth={1}/></g>;
  })}
  <circle cx={cx} cy={cy} r={8} fill="#e0524f" stroke="#e8edf6" strokeWidth={1}/>
 </svg>;
}
const LP_HEAD=['ללא זוגות לא קושרים','זוג לא קושר אחד','שני זוגות לא קושרים','שלושה זוגות לא קושרים','ארבעה זוגות לא קושרים'];
export function GeometryTable(){
 return <section className="panel ref-topic geo-ref">
  <p className="ref-note">צורה מולקולרית לפי מספר אזורי האלקטרונים סביב האטום המרכזי (קשר כפול או משולש נספר כאזור אחד) ולפי מספר זוגות האלקטרונים הלא קושרים. הכדורים הירוקים הם אטומים קשורים, הגוש הכתום הוא זוג לא קושר.</p>
  <TableView caption="צורות מולקולריות לפי אזורי אלקטרונים וזוגות לא קושרים" scrollClassName="geo-scroll" tableClassName="geo-table" dir="rtl">
    <thead><tr><th scope="col">אזורי אלקטרונים</th><th scope="col">גיאומטריית זוגות האלקטרונים</th>{LP_HEAD.map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
    <tbody>{GEOMETRY_ROWS.map(r=><tr key={r.domains}>
     <th scope="row"><bdi dir="ltr">{r.domains}</bdi></th>
     <th scope="row">{r.electron}</th>
     {[0,1,2,3,4].map(lp=>{const c=r.cells.find(x=>x.lp===lp);return c?<td key={lp}><Mini bonds={c.bonds} lps={c.lps} label={'צורה '+c.name+', '+c.type}/><div className="geo-name">{c.name}</div><div className="geo-type" dir="ltr">{c.type}{c.example?' · '+c.example:''}</div><a className="geo-open" href={'#/tools/vsepr/'+c.bonds.length+'-'+c.lp} aria-label={'פתח בכלי: '+c.name+', '+c.type}>פתח בכלי</a></td>:<td key={lp} className="geo-empty" aria-hidden="true"></td>})}
    </tr>)}</tbody>
  </TableView>
 </section>;
}
