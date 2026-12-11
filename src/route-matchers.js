import {pages} from './reference-pages.js';
import {parseToolsRoute} from './tools/vsepr-logic.js';

export const isNanoBatteriesRoute=route=>route.replace(/^\//,'')==='course/nano/batteries';
export const isToolsRoute=route=>!!parseToolsRoute(route);
export function parseReferenceRoute(hash){
 const p=hash.replace(/^#/,'').split('/').filter(Boolean);
 return p[0]==='references'?{page:p[1]||'',valid:!p[1]||pages.some(x=>x.id===p[1]),...(p[2]?{courseId:p[2]}:{})}:null;
}
