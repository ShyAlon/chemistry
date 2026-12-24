import {bidiElement} from './bidi-react.js';
import React,{useEffect,useId,useRef,useState} from 'react';

// Shared animation framework. One behavior for every animated figure:
//  - the figure opens on its finished "poster" frame, so the page, print and
//    screen readers see a complete picture and nothing moves on its own;
//  - one control bar: play/pause, replay, previous/next stage, a scrubber and a
//    speed button;
//  - a frame is a pure function of time, frame(t), so scrubbing, stepping and
//    tests are deterministic;
//  - playback pauses when the figure leaves the screen or the tab is hidden;
//  - with reduced motion, play steps from stage to stage instead of animating;
//  - physical parameters (spec.params) get one slider each under the bar. They
//    are separate from playback speed, start at the values the lesson uses (so
//    the poster equals the static figure) and never start playback by themselves.
export const SPEEDS=[0.5,1,2];
export const clamp01=x=>Math.max(0,Math.min(1,x));
export const lerp=(a,b,p)=>a+(b-a)*p;
// Progress of a stage that runs from t=a to t=b, eased.
export const seg=(t,a,b)=>{const p=clamp01((t-a)/(b-a));return p*p*(3-2*p)};
const EPS=0.001;

export function useReducedMotion(){
  const [r,setR]=useState(()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{if(typeof matchMedia!=='function')return;const m=matchMedia('(prefers-reduced-motion: reduce)');const f=()=>setR(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);
  return r;
}

// See docs/figure-controls.md for the authored input/output contract.
const digits=n=>{const [mantissa,exponent='0']=String(n).toLowerCase().split('e');return Math.max(0,(mantissa.split('.')[1]?.length||0)-Number(exponent))};
export function figureParamText(q,v){
  return (q.options?.[Math.round((v-q.min)/q.step)]??Number(v).toFixed(Math.max(...[q.min,q.max,q.step,q.value].map(digits))))+(q.unit?' '+q.unit:'');
}
export function AnimatedFigure({spec,accent}){
  const poster=spec.poster??1;
  const [t,setT]=useState(poster);const [playing,setPlaying]=useState(false);const [speed,setSpeed]=useState(1);
  const quantities=spec.params||[];
  const defaults=Object.fromEntries(quantities.map(q=>[q.id,q.value]));
  const [params,setParams]=useState(defaults);
  const changed=quantities.some(q=>params[q.id]!==q.value);
  const root=useRef(null);const tRef=useRef(t);const reduced=useReducedMotion();
  const scope=useId(),artId=scope+'-art';
  const stages=spec.stages||[];
  const stageAt=x=>{let k=0;stages.forEach((s,i)=>{if(x>=s.at-1e-9)k=i});return k};
  const ends=stages.map((s,i)=>i<stages.length-1?stages[i+1].at-EPS:1);
  const stage=stageAt(t);
  const frameContext={accent,stage,params,t};
  const hasTimeline=spec.mode==='timeline';
  const transport=hasTimeline&&(!spec.transportWhen||spec.transportWhen(frameContext));
  const lbl=i=>spec.stageLabel?spec.stageLabel(i,params):stages[i]?.label;
  const set=x=>{const v=clamp01(x);tRef.current=v;setT(v)};
  useEffect(()=>{
    if(!transport){if(playing)setPlaying(false);return}
    if(!playing)return;let raf,last=performance.now();
    const tick=now=>{const dt=(now-last)/1000;last=now;const next=clamp01(tRef.current+dt*speed/spec.duration);set(next);if(next>=1){setPlaying(false);return}raf=requestAnimationFrame(tick)};
    raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
  },[playing,speed,spec.duration,transport]);
  useEffect(()=>{
    const stop=()=>setPlaying(false);const el=root.current;let io;
    if(el&&typeof IntersectionObserver==='function'){io=new IntersectionObserver(es=>{if(es.some(e=>!e.isIntersecting))stop()},{threshold:0.1});io.observe(el)}
    const vis=()=>{if(document.hidden)stop()};document.addEventListener('visibilitychange',vis);
    return()=>{io&&io.disconnect();document.removeEventListener('visibilitychange',vis)};
  },[]);
  const next=()=>{setPlaying(false);const e=ends.find(x=>x>tRef.current+EPS*2);set(e===undefined?1:e)};
  const prev=()=>{setPlaying(false);const e=[...ends].reverse().find(x=>x<tRef.current-EPS*2);set(e===undefined?0:e)};
  const play=()=>{
    if(reduced){if(tRef.current>=1-EPS)set(ends[0]);else next();return}
    if(playing){setPlaying(false);return}
    if(tRef.current>=1-EPS)set(0);setPlaying(true);
  };
  const replay=()=>{set(0);if(reduced){set(ends[0]);setPlaying(false)}else setPlaying(true)};
  const atEnd=t>=1-EPS,atStart=t<=EPS;
  const playLabel=reduced?'השלב הבא':playing?'עצירה':atEnd?'הפעלה מחדש':'הפעלה';
  const changeParam=(q,value)=>{setPlaying(false);setParams(o=>({...o,[q.id]:value}))};
  return <div className="anim" ref={root} data-anim-id={spec.id} data-figure-mode={spec.mode} data-anim-stages={stages.map(s=>s.at).join(',')} data-anim-t={t.toFixed(3)} data-anim-playing={transport&&playing?'1':'0'} data-anim-stage={stage} data-anim-params={JSON.stringify(params)}>
    <div className="anim-artwork" id={artId} role="region" aria-label="איור" tabIndex={0}>
      <svg viewBox={spec.viewBox} role="img" aria-label={typeof spec.label==='function'?spec.label(params):spec.label} className="fig-svg" data-figure-output="artwork">{spec.frame(t,frameContext)}</svg>
    </div>
    {transport?<div className="anim-controls" role="group" aria-label="בקרי ההנפשה" dir="ltr">
      <button type="button" className="anim-btn" data-figure-control="previous" aria-controls={artId} onClick={prev} disabled={atStart} aria-label="השלב הקודם">‹</button>
      <button type="button" className="anim-btn anim-play" data-figure-control="play" aria-controls={artId} onClick={play} aria-label={playLabel} aria-pressed={playing}>{reduced?'›':playing?'❚❚':'▶'}</button>
      <button type="button" className="anim-btn" data-figure-control="next" aria-controls={artId} onClick={next} disabled={atEnd} aria-label="השלב הבא">›</button>
      <input className="anim-scrub" data-figure-control="scrub" type="range" min="0" max="1000" step="1" value={Math.round(t*1000)} onChange={e=>{setPlaying(false);set(Number(e.target.value)/1000)}} aria-label="ציר הזמן של ההנפשה" aria-controls={artId} aria-valuetext={lbl(stage)}/>
      <button type="button" className="anim-btn anim-speed" data-figure-control="speed" aria-controls={artId} onClick={()=>setSpeed(s=>SPEEDS[(SPEEDS.indexOf(s)+1)%SPEEDS.length])} aria-label={'מהירות ההנפשה, כעת פי '+speed} disabled={reduced}>{speed}×</button>
      <button type="button" className="anim-btn" data-figure-control="replay" aria-controls={artId} onClick={replay} aria-label="מההתחלה">↺</button>
      <span className="anim-stage" dir="rtl" aria-live={playing?'off':'polite'}>{lbl(stage)}</span>
    </div>:hasTimeline&&<p className="anim-unavailable" data-figure-unavailable="transport">{spec.transportUnavailable}</p>}
    {quantities.length>0&&<div className="anim-params" role="group" aria-label="פרמטרים פיזיקליים של ההנפשה">
      {quantities.map(q=>{
        const ready=t>=(q.availableFrom??0)&&(!q.requires||q.requires(frameContext));
        const inputId=scope+'-'+q.id,hintId=inputId+'-hint',valueText=figureParamText(q,params[q.id]);
        return <div key={q.id} className="anim-param">
          <label htmlFor={inputId} className="anim-param-name">{q.label}</label>
          <input id={inputId} type="range" data-param={q.id} data-figure-control={'param:'+q.id} data-param-kind={q.options?'choice':'number'} data-available-from={q.availableFrom} min={q.min} max={q.max} step={q.step} value={params[q.id]} disabled={!ready} onChange={e=>{if(ready)changeParam(q,Number(e.target.value))}} aria-controls={artId} aria-describedby={ready?undefined:hintId} aria-valuetext={valueText}/>
          <output htmlFor={inputId} dir="ltr" className="anim-param-val">{valueText}</output>
          {!ready&&<p id={hintId} className="anim-unavailable" data-figure-unavailable={q.id}>{q.unavailable}</p>}
        </div>;
      })}
      <button type="button" className="anim-btn anim-param-reset" data-figure-control="reset" aria-controls={artId} onClick={()=>{setPlaying(false);setParams(defaults)}} disabled={!changed} aria-label="איפוס הפרמטרים לערכי השיעור">איפוס</button>
    </div>}
  </div>;
}
