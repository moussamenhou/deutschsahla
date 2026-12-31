/* DeutschSahla — where the learner is in the course. Two small questions asked by the
   home page, the path page and the dashboard; they live here so a page can ask them
   without pulling the whole learn page into its bundle. */
import {store} from './core.js';

export function levelDone(level,modules){
  const want=Array.isArray(level)?level:[level];
  const ids=modules.filter(m=>want.includes(m.level)&&m.status==='ready').flatMap(m=>m.lessons.map(l=>l.id));
  const done=ids.filter(id=>store.s.lessons[id]).length;
  return {done,total:ids.length};
}
export function nextLesson(course){
  const ready=course.modules.filter(m=>m.status==='ready');
  for(const m of ready)for(const l of m.lessons)if(!store.s.lessons[l.id])return {module:m,lesson:l};
  const m=ready[ready.length-1];
  return {module:m,lesson:m.lessons[m.lessons.length-1]};
}
