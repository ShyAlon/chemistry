// Pomodoro hand-off for Study Day blocks: launch the floating timer in its 50/10
// setup for a block, and put the user's own settings back when the block ends.
// Pure: storage and dispatch are injected, so tests need no DOM.
import {STORAGE_KEY,createState,parseStored,setSettings,start,pause,reset,serialize} from '../pomodoro/logic.js';

export const BACKUP_KEY=STORAGE_KEY+'.sd-backup';
const notify=()=>{try{globalThis.dispatchEvent?.(new Event('pomodoro-sync'))}catch{}};

// Start a 50/10 round for the block. A round the user is already running is
// never reset and their settings are never overwritten; the block's focus
// seconds are recorded block-side either way. Returns whether a round started.
export function launchTimer(storage,now=Date.now()){
 let s;try{s=parseStored(storage.getItem(STORAGE_KEY),now)}catch{s=createState(now)}
 if(s.running)return false;
 try{storage.setItem(BACKUP_KEY,serialize(s))}catch{}
 s=setSettings(s,{...s.settings,focus:50,rest:10},now);
 s=start(reset(s),now);
 try{storage.setItem(STORAGE_KEY,serialize(s))}catch{}
 notify();return true;
}

// Block over or paused: restore the pre-block state when there is one,
// otherwise just pause whatever round is up.
export function pauseTimer(storage,now=Date.now()){
 try{
  const backup=storage.getItem(BACKUP_KEY);
  if(backup){storage.setItem(STORAGE_KEY,backup);storage.removeItem(BACKUP_KEY)}
  else storage.setItem(STORAGE_KEY,serialize(pause(parseStored(storage.getItem(STORAGE_KEY),now),now)));
 }catch{}
 notify();
}
