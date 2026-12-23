import React,{createContext,useContext,useState} from 'react';
import {bidiElement} from './bidi-display.js';

export const APP_NAME='Chemistry';
const THEME_KEY='chemistry-theme-v1';
const ThemeContext=createContext(null);

export function ThemeProvider({children}){
 const [theme,setTheme]=useState(()=>document.documentElement.dataset.theme==='academic'?'academic':'classic');
 const choose=next=>{
  if(next!=='academic'&&next!=='classic')return;
  document.documentElement.dataset.theme=next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',next==='academic'?'#131a20':'#080d17');
  setTheme(next);
  try{localStorage.setItem(THEME_KEY,next)}catch{} // Switching still works for this visit when storage is blocked.
 };
 return <ThemeContext.Provider value={{theme,choose}}>{children}</ThemeContext.Provider>;
}
export const useTheme=()=>useContext(ThemeContext);

export function ThemeSetting(){
 const {theme,choose}=useTheme();
 return <label className="theme-setting"><span>ערכת עיצוב</span><select value={theme} onChange={e=>choose(e.target.value)}><option value="classic">קלאסית</option><option value="academic">אקדמית</option></select></label>;
}
