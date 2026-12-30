/* Almaniti — content loading */
const cache=new Map();
async function getJSON(path){
  if(cache.has(path))return cache.get(path);
  const p=fetch(path).then(r=>{if(!r.ok)throw new Error(path+' '+r.status);return r.json()});
  cache.set(path,p);return p;
}
export const course=()=>getJSON('data/course.json');
export const lessons=(m)=>getJSON(`data/lessons/${m}.json`);
export const dict=()=>getJSON('data/dict.json');
export const exams=()=>getJSON('data/exams.json');
export const placement=()=>getJSON('data/placement.json');
export const site=()=>getJSON('data/site.json');

export async function allLessons(){
  const c=await course();const out=[];
  for(const m of c.modules.filter(x=>x.status==='ready')){
    try{const l=await lessons(m.id);out.push(...l.lessons);}catch(e){}
  }
  return out;
}
export async function stats(){
  const [c,d,e,pl]=await Promise.all([course(),dict(),exams(),placement()]);
  const l=await allLessons();
  let vocab=0,ex=0,q=0;
  for(const x of l){vocab+=x.vocab.length;ex+=x.exercises.length;q+=x.quiz?x.quiz.length:0;}
  const eq=e.exams.reduce((n,x)=>n+(x.items||0),0);
  return {
    lessons:l.length, modules:c.modules.filter(m=>m.status==='ready').length, vocab:vocab+d.length,
    exercises:ex+q+eq+pl.questions.length, words:d.length, examItems:eq, exams:e.exams.length,
    questions:eq+pl.questions.length,
    minutes:l.reduce((n,x)=>n+(x.minutes||12),0)+Math.round(eq*0.8),
    levels:c.levels.length
  };
}
