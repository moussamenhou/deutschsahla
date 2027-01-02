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

/* the last lesson that has a record, i.e. the most recently finished one: this is
   history, and only the dashboard's «آخر درس» line asks for it */
export function lastCompleted(course){
  const ready=course.modules.filter(m=>m.status==='ready');
  const rec=store.s.lessons||{};
  /* Walked in course order rather than sorted by date, because equal dates are the normal
     case (a seed that marks every lesson done on one day, a learner who finishes two in one
     sitting) and a date sort then answers with whichever key happened to come first — which
     was lesson one. A tie goes to the later lesson in the course, so «آخر درس» can never be
     the first one. */
  let best=null,i=0;
  for(const m of ready)for(const l of m.lessons){
    const r=rec[l.id];
    if(r){
      const at=String(r.at||'');
      if(!best||at>best.at||(at===best.at&&i>best.i))best={module:m,lesson:l,at,i};
    }
    i++;
  }
  return best?{module:best.module,lesson:best.lesson,at:best.at}:null;
}

/* One answer to "where is the reader going next", asked by the home card, the path page
   and the dashboard. In this order: a lesson that has a record and is not finished; then
   the next lesson with no record; then, when everything is done, the last finished one.
   A record is only written on completion today, so the first branch is the one that will
   matter the day a lesson starts keeping one when it is opened. */
export function resume(course){
  const rec=store.s.lessons||{};
  const ready=course.modules.filter(m=>m.status==='ready');
  const last=lastCompleted(course);
  const lastRec=last?rec[last.lesson.id]:null;
  const allDone=ready.length>0&&ready.every(m=>m.lessons.every(l=>rec[l.id]));
  let base;
  if(lastRec&&!lastRec.done)base=last;
  else if(allDone&&last)base=last;
  else base=nextLesson(course);
  const r=rec[base.lesson.id]||null;
  return {...base,complete:!!(r&&r.done),at:(r&&r.at)||'',anyDone:Object.keys(rec).length>0,allDone};
}

/* the one verb: أعد only when the target is complete, ابدأ when there is no record at all */
export const resumeVerb=r=>r.complete?'أعد الدرس':(r.anyDone?'تابع الدرس':'ابدأ الدرس');
