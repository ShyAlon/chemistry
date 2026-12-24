// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from './bidi-react.js';
import React from 'react';
import './tool-links.css';
import {toolsForTopic,toolById,toolHref,toolBlockAnchor,topicHref,TOPIC_LABELS} from './tool-links.js';
// Inline tools share the lesson's tab, scroll, and focus behavior. Standalone tools are links.
export function ToolChips({course,topic,onJump}){
 const list=toolsForTopic(course,topic);
 if(!list.length)return null;
 return <ul className="tl-chips" aria-label="כלים לנושא"><li className="tl-chips-label">כלים לנושא</li>{list.map(t=><li key={t.id}>{t.kind==='figure'
  ?<button className="tl-chip" type="button" onClick={()=>onJump({tab:'theory',id:toolBlockAnchor(t.block)})}>{t.title}</button>
  :<a className="tl-chip" href={toolHref(t)}>{t.title}</a>}</li>)}</ul>;
}
// Chips on a tool page: the topics that use this tool.
export function TopicChips({toolId}){
 const t=toolById(toolId);
 if(!t)return null;
 return <ul className="tl-chips" aria-label="נושאים קשורים"><li className="tl-chips-label">נושאים קשורים</li>{t.topics.map(x=><li key={x.course+x.topic}><a className="tl-chip" href={topicHref(x)}>{TOPIC_LABELS[x.course+'/'+x.topic]}</a></li>)}</ul>;
}
