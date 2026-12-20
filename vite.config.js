import {defineConfig} from 'vite';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {pwaBuild} from './scripts/pwa-build.mjs';
import {catalogueSummary} from './scripts/catalogue-summary.mjs';
// BROWSER_TEST_STUB=1 (npm run build:test) aliases firebase/* to the hermetic
// doubles in src/test-stubs/ so the browser suites run with no network,
// accounts or live models. Production builds never set it.
const testStub=process.env.BROWSER_TEST_STUB==='1';
// Production behavior is tracked source, so the exact recovery snapshot binds it.
const featureConfig=JSON.parse(readFileSync(new URL('./config/release-features.json',import.meta.url),'utf8'));
if(typeof featureConfig.privateHomeworkImport!=='boolean')throw Error('Missing tracked homework release flag');
const privateHomework=testStub?process.env.SPECTRA_PRIVATE_HOMEWORK!=='0':featureConfig.privateHomeworkImport;
const stub=name=>path.resolve('src/test-stubs/'+name);
export default defineConfig({define:{__SPECTRA_PRIVATE_HOMEWORK__:JSON.stringify(privateHomework)},plugins:[catalogueSummary(),pwaBuild()],base:'/chemistry/',esbuild:{jsxFactory:'bidiElement',jsxFragment:'React.Fragment'},resolve:testStub?{alias:{'firebase/app':stub('firebase-app.js'),'firebase/auth':stub('firebase-auth.js'),'firebase/firestore':stub('firebase-firestore.js'),'firebase/ai':stub('firebase-ai.js'),'firebase/app-check':stub('firebase-app-check.js')}}:{}});
