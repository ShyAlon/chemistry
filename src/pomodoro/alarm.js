// The train follows the original wall-clock deadline, not the time a sleeping
// browser wakes. Inactive tabs may miss slots; never replay several at once.
export function startAlarm({end,plays,gap,play,onActive,now=Date.now,after=setTimeout,clear=clearTimeout}){
 const grace=1250,tail=1750,started=now();
 // The first normal UI tick can arrive up to a second after the deadline.
 // Keep the selected interval between sounds, rather than shortening the first gap.
 const base=started>=end&&started-end<=grace?started:end;
 let index=0,timer,voice,stopped=false;
 const stop=()=>{
  if(stopped)return;
  stopped=true;clear(timer);voice?.();voice=null;onActive(false);
 };
 const pump=()=>{
  if(stopped)return;
  const elapsed=now()-base;
  while(index<plays&&elapsed-index*gap>grace)index++;
  if(index===plays){stop();return;}
  const due=index*gap-elapsed;
  if(due>0){timer=after(pump,due);return;}
  voice?.();voice=play();index++;
  timer=after(index===plays?stop:pump,index===plays?tail:Math.max(0,base+index*gap-now()));
 };
 if(plays>0&&started<=base+(plays-1)*gap+grace){onActive(true);pump();}
 else stopped=true;
 return stop;
}
