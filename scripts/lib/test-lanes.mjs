// Browser coverage beyond the routine checks. This lives outside package.json so
// changing test cadence does not invalidate the content review dependency hashes.
export const laneNames=Object.freeze(['print','responsive','animations','study']);

export function parseTestLanes(value){
 if(value==='all')return [...laneNames];
 if(value==='smoke')return [];
 const named=value?.split(',')??[];
 if(!named.length||new Set(named).size!==named.length||named.some(n=>!laneNames.includes(n)))throw Error('Invalid CHEMISTRY_TEST_LANES. Use smoke, all, or a comma-separated list of '+laneNames.join(', '));
 return laneNames.filter(n=>named.includes(n));
}

export function deepTest(lane){
 if(!laneNames.includes(lane))throw Error('Unknown browser test lane: '+lane);
 // A direct invocation of a named test retains its original full checks. The
 // npm rebuild defaults to routine mode; CI and the local release gate set an
 // explicit selection from the exact changed paths.
 const profile=process.env.CHEMISTRY_TEST_LANES??(process.env.npm_lifecycle_event?'smoke':'all');
 return parseTestLanes(profile).includes(lane);
}

export function lanesForPaths(paths){
 const selected=new Set();
 const add=(...names)=>names.forEach(n=>selected.add(n));
 for(const file of paths){
  // Non-runtime artifacts are covered by the unconditional release gates.
  if(/^(?:docs\/.*\.md|README\.md|AGENTS\.md|TECHNICAL-DEBT\.md|architecture\.md|pills\.md|ingest\/.*\.(?:json|md)|recovery\/known-good\.(?:json|zip))$/u.test(file))continue;
  // Separate packs for clearly owned code. Shared CSS, fonts, renderers,
  // dependencies, build/route infrastructure and unknown changes get all packs.
  if(/^src\/(?:FormulaPrint\.jsx|formula-print-(?:data|layout)\.js|formula-print-spacing\.css)$/u.test(file)||/^tests\/formula-print-(?:data|layout)\.test\.js$/u.test(file)){add('print');continue;}
  if(/^src\/(?:anim-(?:core|figures)\.jsx|figures-mo-hetero-anim\.jsx)$/u.test(file)||/^scripts\/test-animations(?:-[a-z0-9-]+)?\.mjs$/u.test(file)){add('animations');continue;}
  if(/^src\/(?:Paper[A-Z][A-Za-z]+\.jsx|PracticeSessions\.jsx|ExamPractice\.jsx|FinalPrepSolution\.jsx|final-prep-84101\.js|practice-sessions\.js)$/u.test(file)||/^scripts\/test-(?:papers|practice|mock-exam|final-prep)\.mjs$/u.test(file)){add('study');continue;}
  const match=file.match(/^src\/content\/(84101|84102|solid-state|nano|nuclear|general-chemistry-2)\/topics\/([A-Z0-9]+)\.json$/u);
  if(match){
   const [,course,topic]=match;
   if(course==='84101'||course==='84102')add('print','study');
   if(course==='84102'||course==='nano'||course==='nuclear'||(course==='solid-state'&&['SS6','SS7'].includes(topic)))add('animations');
   if(course==='nano'||course==='nuclear')add('study');
   // Long labels and formula gutters can affect the width matrix's fixtures.
   if(course==='84102'&&topic==='P7')add('responsive');
   continue;
  }
  add(...laneNames);
 }
 return laneNames.filter(n=>selected.has(n));
}

export const formatTestLanes=lanes=>lanes.length===laneNames.length?'all':lanes.join(',')||'smoke';
