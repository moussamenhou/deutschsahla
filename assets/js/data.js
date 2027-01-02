/* DeutschSahla — content loading
   Level availability is derived from the module data, never hard-coded:
   a level is "ready" as soon as at least one of its modules is ready. */
import {store,norm} from './core.js';
import {isPremiumConfigured,downloadPremiumJSON} from './premium.js';
/* Each language is now its own site: /de/, /en/, /fr/, each carrying only its own
   data/ next to its page. The page sets window.ALMANITI_SITE before the app loads,
   and from then on the language is fixed: it is not a stored setting any more, so a
   stale preference or a shared link cannot move a visitor into another language. */
const SITE=(typeof window!=='undefined'&&window.ALMANITI_SITE)||null;
export const getSite=()=>SITE;
/* which language a level or lesson id belongs to: en-a1 -> en, fr-a1 -> fr, a1 -> de */
export const idLang=id=>/^en-/.test(id||'')?'en':/^fr-/.test(id||'')?'fr':'de';
/* the language of this site, named in Arabic - every page that mentions a language
   takes it from here instead of writing «الألمانية» into the copy */
export const langAr=(l)=>{const x=l||getLang();return x==='en'?'الإنجليزية':x==='fr'?'الفرنسية':'الألمانية';};
export const langIn=()=>{const x=getLang();return x==='en'?'بالإنجليزية':x==='fr'?'بالفرنسية':'بالألمانية';};
export const getLang=()=>SITE||(()=>{const l=(store.s&&store.s.lang)||'de';return (l==='en'||l==='fr')?l:'de';})();
export function setLang(l){if(SITE)return;const v=(l==='en'||l==='fr')?l:'de';if(store.s.lang!==v){store.s.lang=v;store.save();}}
/* Media (films, covers, story stills) stays shared at the Pages root while the data that
   names it moved under /de/, /en/, /fr/. A path written in the data is site-relative, so it is
   resolved against the site root here, in one place: the data stays portable and the media
   stays in one copy. */
export const media=path=>{
  if(!path)return path;
  if(/^(https?:)?\/\//.test(path)||path.startsWith('/'))return path;
  return SITE?('../'+path):path;
};
const root=()=>{if(SITE)return 'data/';const l=getLang();return l==='en'?'data/en/':l==='fr'?'data/fr/':'data/';};
const cache=new Map();
const PREMIUM_DATA_NAMES=new Set(['dict.json','exams.json','placement.json','vocab.json','trainer.json','listening.json','stories.json','reading.json','writing.json','trainer-new.json']);
const isPremiumDataPath=path=>SITE==='de'&&isPremiumConfigured()&&/^data\/[^/]+\.json$/.test(path)&&PREMIUM_DATA_NAMES.has(path.slice(5));
async function getJSON(path){
  if(isPremiumDataPath(path))return downloadPremiumJSON(path.slice(5));
  if(cache.has(path))return cache.get(path);
  const p=fetch(path).then(r=>{if(!r.ok){const e=new Error(path+' '+r.status);e.status=r.status;e.path=path;throw e;}return r.json()});
  cache.set(path,p);return p;
}
function normalize(c){
  if(!c||c.__norm)return c;
  const mods=(c.modules||[]).map(m=>({...m,status:m.status||'soon',lessons:m.lessons||[]}));
  c.modules=mods;
  c.levels=(c.levels||[]).map(lv=>{
    const ms=mods.filter(m=>m.level===lv.id);
    const ready=ms.filter(m=>m.status==='ready');
    return {...lv,
      modules:ms.length,
      readyModules:ready.length,
      lessons:ms.reduce((n,m)=>n+m.lessons.length,0),
      readyLessons:ready.reduce((n,m)=>n+m.lessons.length,0),
      hours:Math.round(ms.reduce((n,m)=>n+m.lessons.reduce((k,l)=>k+(l.minutes||12),0),0)/6)/10,
      status:ready.length?'ready':'soon'};
  });
  c.__norm=1;
  return c;
}
export const course=async()=>normalize(await getJSON(root()+'course.json'));
export const lessons=async(m)=>{
  if(SITE==='de'&&isPremiumConfigured()){
    const c=await course();
    const mod=c.modules.find(x=>x.id===m);
    if(mod&&(mod.level!=='a1'||Number(mod.n)>2)){
      return downloadPremiumJSON(`lessons/${m}.json`);
    }
  }
  return getJSON(root()+`lessons/${m}.json`);
};
export const dict=()=>getJSON(root()+'dict.json');
export const exams=()=>getJSON(root()+'exams.json');
export const placement=()=>getJSON(root()+'placement.json');
/* The practice layer follows the language: French has its own review deck
   (data/fr/vocab.json, built by build/make_vocab_fr.py from the French
   dictionary and lessons) and its own listening index (data/fr/listening.json).
   German and English keep reading the German files, exactly as before. */
export const vocabFor=l=>getJSON(SITE?'data/vocab.json':(l==='fr'?'data/fr/vocab.json':'data/vocab.json'));
export const vocab=()=>vocabFor(getLang());
export const trainer=()=>getJSON('data/trainer.json');
export const listeningFor=l=>getJSON(SITE?'data/listening.json':(l==='fr'?'data/fr/listening.json':'data/listening.json'));
export const listening=()=>listeningFor(getLang());
export const stories=()=>getJSON('data/stories.json');
/* written for this site: reading texts per level, and the writing workshop's own
   tasks. Both are German content shared by de/en/fr, like stories.json. */
export const reading=()=>getJSON('data/reading.json');
export const writing=()=>getJSON('data/writing.json');
export const site=()=>getJSON(root()+'site.json');
export const check=()=>getJSON(root()+'check.json');
/* the work-and-Germany section: news, stories and the firm list, each item carrying
   its own source and date. It is content, not user progress, so it is fetched like
   the reading texts. The section is written once, in Arabic, and the English and
   French sites read the German site's copy instead of carrying a second one that
   would drift: a 404 there is a wrong path, not a missing section. */
export const work=async()=>{
  try{return await getJSON(root()+'work.json');}
  catch(e){
    if(getSite())return getJSON('../de/data/work.json');
    throw e;
  }
};

export async function allLessons(level){
  const c=await course();const out=[];
  for(const m of c.modules.filter(x=>x.status==='ready'&&(!level||x.level===level))){
    try{const l=await lessons(m.id);out.push(...(l.lessons||[]));}catch(e){}
  }
  return out;
}
export async function levelsView(){
  const [c,e]=await Promise.all([course(),exams()]);
  const examBy={};(e.exams||[]).forEach(x=>{(examBy[x.level]=examBy[x.level]||[]).push(x.id)});
  return c.levels.map(lv=>({...lv,examIds:examBy[lv.id]||[]}));
}
/* the same numbers stats() computes, written at build time by build/build_stats.py
   so a screen that only prints counts does not fetch the dictionary, the exams and
   every lesson file to do it */
export const statsFile=()=>getJSON(root()+'stats.json');

export async function stats(){
  const [c,d,e,pl]=await Promise.all([course(),dict(),exams(),placement()]);
  const l=await allLessons();
  let ex=0,q=0;
  /* one word counted once: the lesson rows repeat the same headword across lessons,
     and the dictionary is the full list of those words, so rows + dictionary double-counts.
     The honest number is the union of both, normalised the same way the audio lookup is. */
  const seen=new Set();
  for(const x of l){
    for(const v of (x.vocab||[])){if(v&&v.de)seen.add(norm(v.de));}
    ex+=(x.exercises||[]).length;q+=(x.quiz||[]).length;
  }
  for(const w of (d||[])){if(w&&w.de)seen.add(norm(w.de));}
  const eq=(e.exams||[]).reduce((n,x)=>n+(x.items||0),0);
  return {
    lessons:l.length,
    modules:c.modules.filter(m=>m.status==='ready').length,
    vocab:seen.size,
    exercises:ex+q+eq+(pl.questions||[]).length,
    words:d.length, examItems:eq, exams:(e.exams||[]).length,
    questions:eq+(pl.questions||[]).length,
    minutes:l.reduce((n,x)=>n+(x.minutes||12),0)+Math.round(eq*0.8),
    levels:c.levels.length,
    readyLevels:c.levels.filter(x=>x.status==='ready').map(x=>x.name),
    soonLevels:c.levels.filter(x=>x.status!=='ready').map(x=>x.name)
  };
}
