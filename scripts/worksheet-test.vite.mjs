import {defineConfig} from 'vite';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import base from '../vite.config.js';

const flags=JSON.parse(readFileSync(new URL('../config/release-features.json',import.meta.url),'utf8'));
if(process.env.BROWSER_TEST_STUB!=='1'||process.env.SPECTRA_PRIVATE_HOMEWORK==='0'||flags.worksheetUploadPreview!==false)throw Error('Isolated worksheet preview requires fake accounts and a disabled production flag');
const replacement=fileURLToPath(new URL('../src/homework/WorksheetPreview.jsx',import.meta.url));
const localEntitlement=fileURLToPath(new URL('./worksheet-demo-firestore-stub.mjs',import.meta.url));
export default defineConfig({...base,resolve:{...base.resolve,alias:{...base.resolve.alias,'firebase/firestore':localEntitlement,'./worksheet-preview-entry.js':replacement}}});
