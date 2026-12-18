// One course list for the Study Day task form, filter and labels. It comes from the site's own course
// catalogue (the same list the course picker and the planner use), plus a "general" bucket for tasks
// that belong to no course. Order follows the catalogue. Pure, no network.
export const GENERAL_COURSE={id:'general',name:'כללי'};
export function courseOptions(courses){
 const seen=new Set(),out=[];
 for(const c of courses||[]){if(c&&typeof c.id==='string'&&c.id&&c.id!==GENERAL_COURSE.id&&!seen.has(c.id)){seen.add(c.id);out.push([c.id,c.name||'קורס ללא שם'])}}
 out.push([GENERAL_COURSE.id,GENERAL_COURSE.name]);
 return out;
}
