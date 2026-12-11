export function topicFocus(route){
 const p=route.replace(/^\//,'').split('/');
 return p[0]==='course'&&p[3]&&['worked','quiz','theory'].includes(p[3])?{kind:p[3],id:p[4]||null}:null;
}
const COURSES=new Set(['84101','general-chemistry-2','solid-state','84102']);
export const hasExercises=courseId=>COURSES.has(courseId);
