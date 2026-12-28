import test from 'node:test';
import assert from 'node:assert/strict';
import {saltResult,volumeResult,acidResult,mixResult,parseK,findSalt,molarMass,acidBasePath,parseAcidBase,baseSolve,acidSolve,SALTS,ACIDS,BASES,KW} from '../src/tools/acid-base-logic.js';
import {parseToolsRoute,TOOLS,filterTools} from '../src/tools/vsepr-logic.js';
import {TOOL_LINKS} from '../src/tool-links.js';

// The answers below are the topic's own worked answers (GC2 E4). A change to the model that moves any of them
// is a change to what the app teaches, so it fails here instead of on the page.
test('salt hydrolysis reproduces the four salts of the homework example',()=>{
 // The worksheet gives its own constants, so they are typed in; the defaults are the topic's constants list.
 const hw=[['CH3COONa','0.20','1.75e-5','9.03'],['KCN','0.20','2.1e-9','10.99'],['NH4Cl','0.20','1.76e-5','4.97']];
 for(const [saltId,conc,kText,pH] of hw)assert.equal(saltResult({saltId,conc,kText}).pH,pH,saltId);
 assert.equal(saltResult({saltId:'KBr',conc:'0.20'}).pH,'7.00');
 const kbr=saltResult({saltId:'KBr',conc:'0.20'});
 assert.equal(kbr.kind,'neutral');assert.equal(kbr.pOH,'7.00');
});

test('the defaults are the topic constants list, and the same salts without them land next to the worksheet',()=>{
 assert.equal(ACIDS.find(a=>a.id==='CH3COOH').ka,1.8e-5);
 assert.equal(ACIDS.find(a=>a.id==='HCN').ka,6.2e-10);
 assert.equal(BASES.find(b=>b.id==='NH3').kb,1.8e-5);
 assert.equal(saltResult({saltId:'CH3COONa',conc:'0.20'}).pH,'9.02');
 assert.equal(saltResult({saltId:'KCN',conc:'0.20'}).pH,'11.25');
 assert.equal(saltResult({saltId:'NH4Cl',conc:'0.20'}).pH,'4.98');
 // A typed constant is used, and the result says so.
 const typed=saltResult({saltId:'CH3COONa',conc:'0.20',kText:'1.75e-5'});
 assert.equal(typed.pH,'9.03');
 assert.ok(typed.notes.some(n=>/1.75/.test(n)));
});

test('salt hydrolysis reproduces the lesson exercises for NaF, NH4Cl and NaHCO3',()=>{
 assert.equal(saltResult({saltId:'NaF',conc:'0.20'}).pH,'8.24');
 assert.equal(saltResult({saltId:'NH4Cl',conc:'0.10'}).pH,'5.13');
 assert.equal(saltResult({saltId:'NH4Cl',conc:'0.10',kText:'1.76e-5'}).pH,'5.12');
 assert.equal(saltResult({saltId:'NaHCO3',conc:'0.20'}).pH,'8.34');
 assert.equal(saltResult({saltId:'NaH2PO4',conc:'0.10'}).pH,'4.68');
 assert.equal(saltResult({saltId:'Na2HPO4',conc:'0.10'}).pH,'9.79');
 assert.equal(saltResult({saltId:'HCOONa',conc:'0.100'}).pH,'8.37');
});

test('a salt of two weak ions follows the Ka against Kb comparison',()=>{
 const r=saltResult({saltId:'NH4CH3COO',conc:'0.10'});
 assert.equal(r.kind,'both');assert.equal(r.pH,'7.00');
 assert.ok(r.steps.some(s=>/pKa/.test(s.lines.join(' '))));
});

test('the volume for a target pH reproduces the sodium-acetate exercise',()=>{
 const r=volumeResult({saltId:'CH3COONa',mass:'36.9',pH:'9.0',kText:'1.75e-5'});
 assert.equal(r.status,'ok');assert.equal(fmt3(r.V),'2.57');
 assert.equal(r.n.toFixed(4),'0.4498');
 // A basic salt cannot reach an acidic pH, and a neutral salt cannot reach any other pH.
 assert.equal(volumeResult({saltId:'CH3COONa',mass:'10',pH:'5'}).why,'side');
 assert.equal(volumeResult({saltId:'NaCl',mass:'10',pH:'7'}).why,'neutral');
 assert.equal(volumeResult({saltId:'NaHCO3',mass:'10',pH:'8'}).why,'amphiprotic');
 // With the topic's default constant the required volume is larger.
 assert.equal(fmt3(volumeResult({saltId:'CH3COONa',mass:'36.9',pH:'9.0'}).V),'2.50');
});

test('a weak acid solution and the equivalence-point mixture reproduce the homework',()=>{
 assert.equal(acidResult({acidId:'HCOOH',conc:'0.05'}).pH,'2.54');
 const m=mixResult({acidId:'HCOOH',acidC:'0.10',acidV:'100',baseV:'100',baseC:'0.10'});
 assert.equal(m.case,'equivalence');assert.equal(m.pH,'8.22');
 // Excess strong base, and the buffer region before the equivalence point.
 assert.equal(mixResult({acidId:'HCOOH',acidC:'0.10',acidV:'100',baseV:'50',baseC:'0.30'}).pH,'12.52');
 const b=mixResult({acidId:'CH3COOH',acidC:'0.10',acidV:'100',baseV:'50',baseC:'0.10'});
 assert.equal(b.case,'buffer');assert.equal(b.pH,'4.74');
});

test('dilute solutions include water autoionization instead of returning a wrong pH',()=>{
 const dilute=saltResult({saltId:'CH3COONa',conc:'1e-8'});
 assert.equal(dilute.pH,'7.00');
 assert.ok(dilute.notes.some(n=>/יינון המים/.test(n)));
 const acid=acidResult({acidId:'CH3COOH',conc:'1e-9'});
 assert.ok(Number(acid.pH)<7.02&&Number(acid.pH)>6.9);
 // The solver never returns a negative or complex concentration.
 for(const c of ['1e-12','1e-8','1e-4','1','5']){
  for(const saltId of ['CH3COONa','NH4Cl','NaF']){const r=saltResult({saltId,conc:c});assert.equal(r.status,'ok');assert.ok(Number(r.pH)>=0&&Number(r.pH)<=14,saltId+c)}
 }
});

test('the root approximation is replaced by the quadratic when hydrolysis passes 5%',()=>{
 const r=acidResult({acidId:'HCOOH',conc:'0.05'});
 assert.ok(r.percent>5);
 assert.ok(r.steps.some(s=>/משוואה הריבועית/.test(s.why)));
 assert.ok(Math.abs(acidSolve(1.8e-4,0.05).quad-2.9113e-3)<1e-7);
 assert.ok(Math.abs(baseSolve(5.714e-10,0.2).quad-1.069e-5)<1e-8);
});

test('inputs that cannot be read are rejected, not guessed',()=>{
 assert.equal(saltResult({saltId:'CH3COONa',conc:''}).bad[0].why,'need');
 assert.equal(saltResult({saltId:'CH3COONa',conc:'1,000'}).bad[0].why,'thousands');
 assert.equal(saltResult({saltId:'CH3COONa',conc:'abc'}).bad[0].why,'num');
 assert.equal(saltResult({saltId:'CH3COONa',conc:'-1'}).bad[0].why,'pos');
 assert.equal(saltResult({saltId:'CH3COONa',conc:'0,2'}).status,'ok');
 assert.equal(volumeResult({saltId:'CH3COONa',mass:'',pH:'9'}).bad[0].k,'mass');
 assert.equal(volumeResult({saltId:'CH3COONa',mass:'10',pH:'15'}).bad[0].why,'range');
 assert.equal(mixResult({acidId:'HCOOH',acidC:'0',acidV:'100',baseV:'100',baseC:'0.1'}).bad[0].why,'pos');
 assert.equal(saltResult({saltId:'XYZ',conc:'0.1'}).status,'empty');
});

test('a typed constant is read in the forms an exercise uses',()=>{
 assert.equal(parseK('5.7e-10'),5.7e-10);
 assert.equal(parseK('5.7·10⁻¹⁰'),5.7e-10);
 assert.equal(parseK('5.7×10^-10'),5.7e-10);
 assert.equal(parseK('2.1×10⁻⁹'),2.1e-9);
 assert.equal(parseK('1,8e-4'),1.8e-4);
 assert.ok(Number.isNaN(parseK('')));
 assert.ok(Number.isNaN(parseK('abc')));
});

test('a salt formula is read in either ion order, and unknown ones are not invented',()=>{
 assert.equal(findSalt('CH3COONa').id,'CH3COONa');
 assert.equal(findSalt('CH₃COONa').id,'CH3COONa');
 assert.equal(findSalt('NaCH3COO').id,'CH3COONa');
 assert.equal(findSalt('KBr').id,'KBr');
 assert.equal(findSalt('Na2HPO4').id,'Na2HPO4');
 assert.equal(findSalt('FeCl3'),null);
 assert.equal(findSalt(''),null);
});

test('molar mass comes from the site atomic weights',()=>{
 assert.equal(molarMass(SALTS.find(s=>s.id==='CH3COONa')).value.toFixed(2),'82.03');
 assert.equal(molarMass(SALTS.find(s=>s.id==='NH4Cl')).value.toFixed(2),'53.49');
 assert.equal(molarMass(SALTS.find(s=>s.id==='Na2HPO4')).value.toFixed(2),'141.96');
});

test('the tool is registered, routed and shares its state',()=>{
 const tool=TOOLS.find(t=>t.id==='acid-base');
 assert.ok(tool);assert.ok(TOOL_LINKS.some(t=>t.id==='acid-base'&&t.kind==='app'));
 assert.deepEqual(parseToolsRoute('tools/acid-base'),{tool:'acid-base',segments:[]});
 assert.deepEqual(parseToolsRoute('tools/acid-base/salt/CH3COONa/0.2'),{tool:'acid-base',segments:['salt','CH3COONa','0.2']});
 assert.equal(filterTools('הידרוליזה')[0].id,'acid-base');
 assert.equal(filterTools('pH')[0].id,'acid-base');
 const s=parseAcidBase(['salt','CH3COONa','0.2']);
 assert.equal(s.mode,'salt');assert.equal(s.saltId,'CH3COONa');assert.equal(s.conc,'0.2');
 assert.equal(acidBasePath(s),'tools/acid-base/salt/CH3COONa/0.2');
 const a=parseAcidBase(['acid','HCOOH','0.05']);
 assert.equal(a.acidId,'HCOOH');assert.equal(acidBasePath(a),'tools/acid-base/acid/HCOOH/0.05');
 const v=parseAcidBase(['volume','CH3COONa','36.9','9']);
 assert.equal(v.mode,'volume');assert.equal(acidBasePath(v),'tools/acid-base/volume/CH3COONa/36.9/9');
 const m=parseAcidBase(['mix','HCOOH','0.1','100','100','0.1']);
 assert.equal(acidBasePath(m),'tools/acid-base/mix/HCOOH/0.1/100/100/0.1');
 // Untrusted route segments fall back to defaults, never into the model.
 assert.equal(parseAcidBase(['salt','<script>','1']).saltId,undefined);
 assert.equal(parseAcidBase(['salt','CH3COONa','999']).conc,'0.20');
 assert.equal(parseAcidBase(['volume','CH3COONa','1e9','9']).mass,'');
 assert.equal(acidBasePath({mode:'salt',saltId:'<x>',conc:'0.1'}),'tools/acid-base');
});

test('every salt and acid in the table computes and keeps the two decimals',()=>{
 for(const s of SALTS){
  const r=saltResult({saltId:s.id,conc:'0.10'});
  assert.equal(r.status,'ok',s.id);
  assert.match(r.pH,/^\d+\.\d\d$/,s.id);
  assert.ok(Number(r.pH)>=0&&Number(r.pH)<=14,s.id);
 }
 for(const a of ACIDS){
  const r=acidResult({acidId:a.id,conc:'0.10'});
  assert.equal(r.status,'ok',a.id);assert.match(r.pH,/^\d+\.\d\d$/);
  assert.ok(Math.abs(Number(r.pH)-(-Math.log10(acidSolve(a.ka,0.1).x)))<0.005);
 }
 assert.equal(KW,1e-14);
});
const fmt3=v=>v.toFixed(2);
