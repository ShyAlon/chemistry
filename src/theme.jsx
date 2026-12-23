import React,{createContext,useContext,useState} from 'react';
import {bidiElement} from './bidi-display.js';

export const APP_NAME='Chemistry';
const THEME_KEY='chemistry-theme-v1';
const ThemeContext=createContext(null);
const tones={classic:'#080d17',academic:'#131a20',scratchpad:'#f8dc62'};
const valid=key=>Object.hasOwn(tones,key);

export function ThemeProvider({children}){
 const [theme,setTheme]=useState(()=>{const key=document.documentElement.dataset.theme;return valid(key)?key:'classic'});
 const choose=next=>{
  if(!valid(next))return;
  document.documentElement.dataset.theme=next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',tones[next]);
  setTheme(next);
  try{localStorage.setItem(THEME_KEY,next)}catch{} // Switching still works for this visit when storage is blocked.
 };
 return <ThemeContext.Provider value={{theme,choose}}>{children}</ThemeContext.Provider>;
}
export const useTheme=()=>useContext(ThemeContext);

export function ThemeSetting(){
 const {theme,choose}=useTheme();
 return <label className="theme-setting"><span>ערכת עיצוב</span><select value={theme} onChange={e=>choose(e.target.value)}><option value="classic">קלאסית</option><option value="academic">אקדמית</option><option value="scratchpad">דף משובץ</option></select></label>;
}
