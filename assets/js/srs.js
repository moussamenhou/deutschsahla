/* DeutschSahla — spaced repetition engine (vocabulary cards)
   Two honest answers only: "knew it" or "show me again".
   A missed word comes back inside the same session and is due again today;
   a known word moves one box up the ladder, so every success pushes it
   further out. State lives in the app store (localStorage), so it survives
   a reload and works offline. */
import {store,norm,todayStr,addXp,checkBadges} from './core.js';

/* days until the next review, per box. box 0 = learning, due today. */
const IV=[0,1,3,7,16,35,75,160,320];
const MAXBOX=IV.length-1;
export const KNOWN_BOX=3;          // box 3+ counts as "known" in the progress view
const REQUEUE_GAP=3;               // a missed card returns after 3 more cards

export const keyOf=de=>norm(de);
const today=()=>todayStr();
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE');};

const blank=()=>({v:1,mig:0,cfg:{goal:20,fresh:8,audio:true},w:{},day:{date:'',done:0,knew:0,again:0,intro:0},ses:null});

/* The review state is kept per language. A French card never lands in a
   German session and never moves a German number: German keeps the original
   top-level key (so nothing a German learner already has moves), French gets
   its own slice. A page that only shows one language's content says which one
   with setSrsLang() before it touches a card (the film player is German-only). */
let deckLang=null;
export function setSrsLang(l){deckLang=(l==='fr')?'fr':(l==='en'?'en':'de');}
const lang=()=>deckLang||(typeof window!=='undefined'&&window.ALMANITI_SITE)||((store.s&&store.s.lang)==='fr'?'fr':'de');
/* One deck, one queue and one day counter per site. The three sites share one origin and
   therefore one localStorage object, so a shared bucket means the German site deals the
   English words a learner met on /en/ a minute earlier. */
const root=()=>{
  const s=store.s, l=lang();
  if(l==='fr'){if(!s.srsFr||s.srsFr.v!==1)s.srsFr=blank();return s.srsFr;}
  if(l==='en'){if(!s.srsEn||s.srsEn.v!==1)s.srsEn=blank();return s.srsEn;}
  if(!s.srs||s.srs.v!==1)s.srs=blank();
  return s.srs;
};

/* one place that owns the srs slice of the store */
export function srs(){
  const x=root();
  if(!x.cfg)x.cfg={goal:20,fresh:8,audio:true};
  if(!x.w)x.w={};
  if(!x.day)x.day={date:'',done:0,knew:0,again:0,intro:0};
  if(!x.mig)migrate(x);
  return x;
}
/* words saved by the old dictionary "+" button become due-now cards */
function migrate(x){
  const old=store.s.cards||{};
  for(const k of Object.keys(old)){
    if(x.w[k])continue;
    const c=old[k];
    x.w[k]={b:0,d:today(),r:c.reps||0,l:c.lapses||0,s:'',intro:c.added||today()};
  }
  x.mig=1;store.save();
}

export function dayState(){
  const x=srs(),t=today();
  if(x.day.date!==t)x.day={date:t,done:0,knew:0,again:0,intro:0};
  return x.day;
}
export function cfg(){return srs().cfg;}
export function setCfg(patch){Object.assign(srs().cfg,patch);store.save();}

/* ---------- per word ---------- */
export function hasCard(de){return !!srs().w[keyOf(de)];}
export function addCard(w){
  const x=srs(),k=keyOf(w.de);
  if(x.w[k])return false;
  const rec={b:0,d:today(),r:0,l:0,s:'',intro:today()};
  /* A word saved from a film keeps its own meaning and sentence: the review
     deck does not list every word the films teach, and a card without them
     would come up empty. */
  if(w.de)rec.de=w.de;
  if(w.ar)rec.ar=w.ar;
  if(w.pl)rec.pl=w.pl;
  if(w.ex)rec.ex=w.ex;
  if(w.exAr)rec.exAr=w.exAr;
  if(w.src)rec.src=w.src;
  if(w.fid)rec.fid=w.fid;
  x.w[k]=rec;
  store.save();checkBadges();return true;
}
export function removeCard(k){delete srs().w[k];store.save();}
export function wordState(k){return srs().w[k]||null;}
export const allCards=()=>Object.entries(srs().w).map(([k,v])=>({k,...v}));

export function cardStats(){
  const x=srs(),t=today();
  const all=Object.values(x.w);
  return {
    total:all.length,
    due:all.filter(c=>c.d<=t).length,
    known:all.filter(c=>c.b>=KNOWN_BOX).length,
    learning:all.filter(c=>c.b>0&&c.b<KNOWN_BOX).length
  };
}
export function leeches(n=8){
  return allCards().filter(c=>(c.l||0)>=2)
    .sort((a,b)=>(b.l-a.l)||((a.d||'').localeCompare(b.d||'')))
    .slice(0,n);
}

/* ---------- the daily queue ---------- */
/* due words first (oldest due date, most-missed first), then today's new
   words, interleaved 3 due : 1 new so the session never feels like two
   different sessions stapled together. */
export function plan(deck){
  const x=srs(),t=today(),day=dayState();
  const due=[],fresh=[];
  for(const c of deck.words){
    const r=x.w[c.k];
    if(!r){fresh.push(c.k);continue;}
    if(r.d<=t)due.push({k:c.k,d:r.d,l:r.l||0});
  }
  /* a card saved from a film may not be in the deck; it still comes up */
  const listed=new Set(deck.words.map(c=>c.k));
  for(const [k,r] of Object.entries(x.w)){
    if(!listed.has(k)&&r&&r.d<=t)due.push({k,d:r.d,l:r.l||0});
  }
  due.sort((a,b)=>(a.d<b.d?-1:a.d>b.d?1:0)||(b.l-a.l));
  const quota=Math.max(0,(x.cfg.fresh||8)-(day.intro||0));
  const queue=[];let di=0,fi=0;
  const nd=due.map(d=>d.k),nf=fresh.slice(0,quota);
  while(di<nd.length||fi<nf.length){
    for(let i=0;i<3&&di<nd.length;i++)queue.push(nd[di++]);
    if(fi<nf.length)queue.push(nf[fi++]);
  }
  return {queue,due:nd,fresh:nf,quota};
}

/* the session is a snapshot, so a reload resumes where the learner stopped */
export function session(deck){
  const x=srs(),t=today();
  if(x.ses&&x.ses.date===t&&x.ses.i<x.ses.q.length)return x.ses;
  const p=plan(deck);
  x.ses={date:t,q:p.queue,i:0,due:p.due.length,fresh:p.fresh.length,knew:0,again:0};
  store.save();
  return x.ses;
}
export function dropSession(){srs().ses=null;store.save();}

/* answer(key, knew) — the only input the engine takes */
export function answer(key,knew){
  const x=srs(),t=today(),day=dayState();
  let w=x.w[key];
  const isNew=!w;
  if(!w)w=x.w[key]={b:0,d:t,r:0,l:0,s:'',intro:t};
  w.r=(w.r||0)+1;w.s=t;
  if(knew){
    w.b=Math.min(MAXBOX,(w.b||0)+1);
    w.d=addDays(IV[w.b]);
  }else{
    w.l=(w.l||0)+1;w.b=0;w.d=t;         // relearn from the bottom, back today
  }
  day.done++; if(knew)day.knew++; else day.again++;
  if(isNew||w.intro===t&&w.r===1)day.intro=(day.intro||0)+1;
  const ses=x.ses;
  if(ses&&ses.date===t){
    if(!knew){                            // show it again later in this session
      const at=Math.min(ses.q.length,ses.i+1+REQUEUE_GAP);
      ses.q.splice(at,0,key);
    }
    if(knew)ses.knew=(ses.knew||0)+1;else ses.again=(ses.again||0)+1;
    ses.i++;
  }
  addXp(knew?2:1);                        // xp + streak + badges come from core
  store.save();
  return {box:w.b,due:w.d,next:IV[w.b],isNew};
}

/* ---------- progress ---------- */
/* Coverage counts entries, the way the site counts words: the dictionary
   entries plus the lesson vocabulary entries of the deck being reviewed. A
   word that sits in both a level and the dictionary counts once in each
   bucket, because it is part of both sets. The review deck itself holds one
   card per unique word. */
export function coverage(deck){
  const x=srs();
  const known=k=>{const w=x.w[k];return !!w&&w.b>=KNOWN_BOX;};
  const learning=k=>{const w=x.w[k];return !!w&&w.b>0&&w.b<KNOWN_BOX;};
  const tally=keys=>{
    let k=0,l=0;
    for(const key of keys){if(known(key))k++;else if(learning(key))l++;}
    return {entries:keys.length,known:k,learning:l,fresh:keys.length-k-l};
  };
  const levels=deck.levels.map(b=>({...tally(b.keys),id:b.id,name:b.name}));
  const themes=deck.themes.map(b=>({...tally(b.keys),id:b.id,name:b.name}));
  const sum=(a,f)=>a.reduce((n,b)=>n+b[f],0);
  const words=deck.words.filter(w=>{const r=x.w[w.k];return !!r&&r.b>=KNOWN_BOX;}).length;
  return {levels,themes,total:deck.total,unique:deck.unique,words,
    known:sum(levels,'known'),learning:sum(levels,'learning'),fresh:sum(levels,'fresh')};
}
