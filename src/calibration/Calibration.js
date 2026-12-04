import React from 'react';
import {ScientificText} from '../scientific-text.js';
import {confidentWrong,summary} from './log.js';
const h=React.createElement;
const ltr=t=>h('bdi',{dir:'ltr'},t);

// Two taps before the answer is revealed. value: true (sure), false (unsure) or undefined (not marked).
export function ConfidenceTap({value,onChange,disabled,label}){
 const btn=(on,text)=>h('button',{type:'button',className:value===on?'selected':'','aria-pressed':value===on,disabled,onClick:()=>onChange(value===on?undefined:on)},text);
 return h('div',{className:'cal-tap',role:'group','aria-label':label||'כמה אתם בטוחים בתשובה'},
  h('span',{className:'cal-tap-q'},'כמה אתם בטוחים?'),btn(true,'בטוח'),btn(false,'לא בטוח'));
}

// Shown on a revealed question: the answer was marked sure and was wrong.
export const ConfidentWrongBadge=()=>h('p',{className:'cal-badge',role:'note'},'סימנתם "בטוח" וטעיתם. זו הטעות שהכי כדאי לעצור עליה: ההסבר למטה מראה איפה הביטחון הטעה.');

// The confident-but-wrong items, each with the question, the right answer and the explanation.
// status: 'synced' (saved to the account), 'syncing', 'device' (waiting for a connection) or 'attention' (the account refused or storage failed).
const STORE_NOTE={synced:'הרשימה מסונכרנת עם החשבון שלך, כך שהיא זהה בכל המכשירים.',syncing:'הרשימה מסתנכרנת עם החשבון שלך עכשיו.',device:'הרשימה שמורה במכשיר הזה ותסונכרן עם החשבון כשיהיה חיבור.',attention:'הסנכרון עם החשבון נכשל. הרשימה נשמרת במכשיר הזה ותסונכרן בניסיון הבא.'};
export function ConfidentWrongList({entries,heading,status}){
 const wrong=confidentWrong(entries),s=summary(entries);
 if(!s.sure&&!s.unsure)return null;
 return h('details',{className:'panel cal-list'},
  h('summary',null,(heading||'כיול: בטחתי וטעיתי')+' ',ltr('('+wrong.length+')')),
  h('p',{className:'cal-sum'},'בשאלות שסימנתם "בטוח": ',ltr(s.sureRight+'/'+s.sure),' נכונות. בשאלות שסימנתם "לא בטוח": ',ltr(s.unsureRight+'/'+s.unsure),' נכונות. '+(STORE_NOTE[status]||STORE_NOTE.device)),
  wrong.length?h('ul',null,wrong.map(e=>h('li',{key:e.k},
   h('p',{className:'cal-q'},h(ScientificText,{runs:[e.q||'שאלה']})),
   h('p',null,h('strong',null,'התשובה הנכונה:'),' ',h(ScientificText,{runs:[e.a]})),
   e.x?h('p',{className:'cal-x'},h(ScientificText,{runs:[e.x]})):null))):h('p',null,'אין כרגע שאלות שסימנתם "בטוח" וטעיתם בהן.'));
}
