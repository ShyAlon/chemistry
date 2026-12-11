import {getAI,GoogleAIBackend,getGenerativeModel} from 'firebase/ai';
import {app,appCheck} from './firebase-init.js';

// Imported on the first chat request. App Check must exist before getAI.
if(!appCheck)throw new Error('App Check must initialize before AI');
export const ai=getAI(app,{backend:new GoogleAIBackend()});
export {getGenerativeModel};
