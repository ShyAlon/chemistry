import React from 'react';
import {bidiElement} from './bidi-display.js';
import {AufbauChart,VBStructureTables,QuickChecks} from './InorganicQuiz2Tables.jsx';
import {inorganicQuiz2Columns as columns} from './inorganic-quiz2-sheet.js';
import './inorganic-quiz2-sheet.css';

const pdfName='inorganic-quiz2.pdf';
const pdfURL=`${import.meta.env.BASE_URL}formula-sheets/${pdfName}`;

const pages=[
 [[<AufbauChart key="aufbau"/>,columns[0][0]], [columns[0][1],columns[0][2],columns[0][3]], [<VBStructureTables key="vb"/>]],
 [[columns[1][0],columns[1][1],columns[1][2]], [columns[1][3],columns[2][0],columns[2][1]], [columns[2][2],columns[2][3],<QuickChecks key="checks"/>]],
];
function SheetSection({section}){
 return <section><h2>{section.title}</h2>
  {section.equations.map(eq=><div className="iq2-equation" key={eq}><bdi dir="ltr">{eq}</bdi></div>)}
  <p className="iq2-legend">{section.legend}</p>
  <ol>{section.steps.map(step=><li key={step}>{step}</li>)}</ol>
 </section>;
}
export function InorganicQuiz2Sheet(){
 return <main className="topic-page ref-page iq2-sheet-page" dir="rtl" aria-label="דף נוסחאות לבוחן 2 באי־אורגנית">
  <nav className="iq2-controls" aria-label="פעולות"><a href="#references/formulas/84102">נוסחאות באי־אורגנית</a><a className="iq2-download" href={pdfURL} download={pdfName}><span>הורדת <bdi dir="ltr">PDF</bdi> · שני עמודים</span></a></nav>
  <article className="iq2-sheet">{pages.map((page,pi)=><div className="iq2-paper" key={pi} aria-label={'עמוד '+(pi+1)}><div className="iq2-columns">{page.map((column,ci)=><div className="iq2-column" key={ci}>{column.map((item,i)=>React.isValidElement(item)?item:<SheetSection key={i} section={item}/>)}</div>)}</div></div>)}</article>
 </main>;
}
