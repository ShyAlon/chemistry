import path from 'node:path';
import {loadCatalogue,contentRoot} from './content-store.mjs';
import {summarizeCatalogue} from '../src/catalogue-summary.js';
import {collectDocs} from '../src/search-documents.js';
import {createSearchIndex} from '../src/search-index.js';
import {packSearchIndex} from '../src/search-index-codec.js';

export function catalogueSummary({root=contentRoot}={}){
 const id='virtual:catalogue-summary',resolved='\0'+id,search='virtual:search-index';
 return {name:'catalogue-summary',enforce:'pre',resolveId(source,importer){
  if(source===id||source===search)return '\0'+source;
  // Node uses the same pure builder in tests; browsers receive the index
  // generated here and never import the complete catalogue through search.
  if(source==='./search-index-provider.js'&&importer===path.resolve('src/search.js'))return path.resolve('src/search-index-browser.js');
 },
  load(source){
   if(source==='\0'+search){
    const index=createSearchIndex(collectDocs(loadCatalogue(root)));
    return 'export default '+JSON.stringify(packSearchIndex(index));
   }
   if(source!==resolved)return;
   const catalogue=loadCatalogue(root);
   this.addWatchFile(path.join(root,'courses.json'));
   for(const course of catalogue.courses){
    this.addWatchFile(path.join(root,course.id,'topics.json'));
    for(const topic of course.topics)this.addWatchFile(path.join(root,course.id,'topics',topic.id+'.json'));
   }
   return 'export default '+JSON.stringify(summarizeCatalogue(catalogue));
  },
  handleHotUpdate({file,server}){
   if(file.startsWith(path.resolve(root)+path.sep)&&file.endsWith('.json')){
    for(const key of [resolved,'\0'+search]){
     const mod=server.moduleGraph.getModuleById(key);
     if(mod)server.moduleGraph.invalidateModule(mod);
    }
    server.ws.send({type:'full-reload'});
    return [];
   }
  }
 };
}
