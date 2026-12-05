import test from 'node:test';
import assert from 'node:assert/strict';
import {asciiFormula,cleanFormula,toolPath,pageUrl,shareLinks,setLiveLink} from '../src/tools/share.js';
import {parseToolsRoute} from '../src/tools/vsepr-logic.js';
import {lewisResult,EXAMPLES as LEWIS} from '../src/tools/lewis-logic.js';
import {moResult,EXAMPLES as MO} from '../src/tools/mo-logic.js';

test('ascii form of a formula',()=>{
 assert.equal(asciiFormula('O₂²⁻'),'O2^2-');assert.equal(asciiFormula('NO⁺'),'NO+');assert.equal(asciiFormula('NO₃⁻'),'NO3-');
 assert.equal(asciiFormula('SO₄²⁻'),'SO4^2-');assert.equal(asciiFormula('He₂⁺'),'He2+');assert.equal(asciiFormula('H₂O'),'H2O');
});
test('every example round-trips through its own parser',()=>{
 for(const f of LEWIS){const a=asciiFormula(f);assert.equal(lewisResult(a).formula,lewisResult(f).formula,f)}
 for(const f of MO){const a=asciiFormula(f);assert.equal(moResult(a).formula,moResult(f).formula,f)}
 for(const f of ['O₂²⁻','CO⁺','O₂⁻'])assert.equal(moResult(asciiFormula(f)).formula,moResult(f).formula,f);
});
test('paths are encoded and parse back to the same state',()=>{
 assert.equal(toolPath.lewis('NO₃⁻'),'tools/lewis/NO3-');assert.equal(toolPath.lewis('NH₄⁺'),'tools/lewis/NH4%2B');
 assert.equal(toolPath.mo('O₂','O₂⁻'),'tools/mo/O2/O2-');assert.equal(toolPath.mo('NO',''),'tools/mo/NO');assert.equal(toolPath.vsepr(3,1),'tools/vsepr/3-1');
 const back=parseToolsRoute(decodeURIComponent(toolPath.lewis('NH₄⁺')));assert.equal(back.formula,'NH4+');
 const m=parseToolsRoute(decodeURIComponent(toolPath.mo('NO⁺','NO')));assert.equal(m.formula,'NO+');assert.equal(m.compare,'NO');
 assert.deepEqual(parseToolsRoute('tools/vsepr/4-0'),{tool:'vsepr',x:4,e:0});
});
test('untrusted formulas are dropped',()=>{
 for(const bad of ['<script>alert(1)</script>','a'.repeat(25),'N2;rm -rf','javascript:x','%00','N2/../x',''])assert.equal(cleanFormula(bad),'',bad);
 for(const ok of ['NO3-','O2^2-','CO₂','SO₄²⁻','(NH4)2 +'])assert.equal(cleanFormula(ok),ok);
 assert.equal(parseToolsRoute('tools/lewis/<img src=x onerror=1>').formula,'');
 assert.equal(parseToolsRoute('tools/mo/'+'N'.repeat(30)+'/O2').formula,'');
 assert.equal(parseToolsRoute('tools/mo/NO/<b>').compare,'');
});
test('share links are plain https links with the page url encoded',()=>{
 const url=pageUrl(toolPath.lewis('NH₄⁺'),{origin:'https://shyalon.github.io',pathname:'/chemistry/'});
 assert.equal(url,'https://shyalon.github.io/chemistry/#tools/lewis/NH4%2B');
 const ls=shareLinks(url,'מבנה לואיס של NH₄⁺');assert.deepEqual(ls.map(l=>l.id),['whatsapp','telegram','x']);
 for(const l of ls){assert.ok(l.href.startsWith('https://'));assert.ok(!l.href.includes(' '));assert.ok(decodeURIComponent(l.href).includes('NH4%2B'))}
 assert.ok(ls[0].href.startsWith('https://wa.me/?text='));assert.ok(ls[1].href.startsWith('https://t.me/share/url?'));assert.ok(ls[2].href.startsWith('https://twitter.com/intent/tweet?'));
});
test('live link replaces the entry and only when the state changed',()=>{
 const calls=[];const loc={hash:'#tools/lewis',pathname:'/chemistry/',search:''},hist={state:null,replaceState:(...a)=>calls.push(a)};
 setLiveLink('tools/lewis/NO3-',loc,hist);assert.equal(calls.length,1);assert.equal(calls[0][2],'/chemistry/#tools/lewis/NO3-');
 loc.hash='#tools/lewis/NO3-';setLiveLink('tools/lewis/NO3-',loc,hist);assert.equal(calls.length,1);
});
