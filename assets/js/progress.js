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

/* One answer to "where is the reader", asked by the home card, the path page and the
   dashboard. The dashboard's rule is the one that holds: the lesson touched most recently
   wins, because a learner who opened lesson 5 is not at lesson 1 just because the earlier
   ones are empty. nextLesson() is only the fallback for someone with no record at all.
   `complete` says whether that lesson was finished, so every surface can use the same verb:
   «أعد» when it is done, «تابع» when it is not. */
export function resume(course){
  const ready=course.modules.filter(m=>m.status==='ready');
  const find=id=>{for(const m of ready)for(const l of m.lessons)if(l.id===id)return {module:m,lesson:l};return null;};
  const rec=store.s.lessons||{};
  const last=Object.entries(rec).sort((a,b)=>String(b[1].at||'').localeCompare(String(a[1].at||'')))[0];
  const hit=last?find(last[0]):null;
  const base=hit||nextLesson(course);
  const r=rec[base.lesson.id]||null;
  return {...base,complete:!!(r&&r.done),at:(r&&r.at)||'',anyDone:Object.keys(rec).length>0};
}
