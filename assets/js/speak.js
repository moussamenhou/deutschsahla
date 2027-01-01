/* DeutschSahla — النطق (speak) engine
   Everything that is not the DOM: the sentence pool, the word-by-word score,
   the per-word history, and the honest fallbacks. Pages live in pages/speak.js.

   Two rules this file keeps:
   1. A score exists only when a transcript was actually measured. Silence, a
      missing SpeechRecognition, or a failed recognition produce no number.
   2. Nothing is uploaded. The recording stays a Blob in the page; the only
      network step is the browser's own speech recognition, which the page says
      out loud and lets the learner switch off.

   State lives in the app store (localStorage, key almaniti.v1) next to
   lessons, cards and the listening lab, so it survives a reload and works
   offline with everything else. */
import {store,norm,todayStr,audioUrl,loadAudioManifest} from './core.js';
import {markDictation,cleanWords,keyLoose} from './listen.js';

/* ---------- persisted slice ---------- */
const defaults=()=>({
  v:1,
  cfg:{rec:true,asked:false,level:''}, // rec: use SpeechRecognition · asked: the learner has chosen
  stats:{n:0,scored:0,sum:0,best:0},  // n = attempts (any kind), scored = attempts with a measured score
  sent:{},                            // key = norm(german sentence)
  words:{},                           // key = keyLoose(word)
  hist:[],                            // newest first, capped
  recent:[]                           // last sentences, so a session does not repeat itself
});

export function state(){
  const s=store.s;
  if(!s.speak||typeof s.speak!=='object'||s.speak.v!==1)s.speak=defaults();
  const x=s.speak,d=defaults();
  for(const k of Object.keys(d))if(x[k]===undefined)x[k]=d[k];
  x.cfg={...d.cfg,...(x.cfg||{})};
  x.stats={...d.stats,...(x.stats||{})};
  if(!x.sent||typeof x.sent!=='object')x.sent={};
  if(!x.words||typeof x.words!=='object')x.words={};
  if(!Array.isArray(x.hist))x.hist=[];
  if(!Array.isArray(x.recent))x.recent=[];
  return x;
}
export const recEnabled=()=>state().cfg.rec!==false;
/* asked: the learner has been told what recognition does and has chosen.
   Nothing records with recognition until this is true. */
export const asked=()=>state().cfg.asked===true;
export function setRec(on){const c=state().cfg;c.rec=!!on;c.asked=true;store.save();}
export const level=()=>state().cfg.level||store.s.profile.level||'a1';
export function setLevel(l){state().cfg.level=l||'';store.save();}
export const sentenceKey=de=>norm(de);
export const wordKey=w=>keyLoose(w);

/* ---------- sentence pool ----------
   The pool is data/listening.json: 1,145 sentences that already exist in the
   site (vocabulary examples, grammar examples, dialogue lines), each with its
   level, its lesson and a real audio clip. Nothing new is recorded and no data
   file is touched. Rows are [de, ar, level, lesson, src]. */
let index=null;
export async function ready(){
  await loadAudioManifest();
  if(!index){
    const r=await fetch('data/listening.json');
    if(!r.ok)throw new Error('listening.json '+r.status);
    index=await r.json();
  }
  return index;
}
export const SESSION=8;
const rowItem=r=>({de:r[0],ar:r[1]||'',level:r[2]||'',lesson:r[3]||'',src:r[4]||''});
const SRC_ORDER={dlg:0,gra:1,vex:2};

export function pool(idx,level){
  const rows=(idx&&idx.sent)||[];
  const seen=new Set();
  const out=[];
  for(const r of rows){
    const it=rowItem(r);
    if(!it.de||seen.has(sentenceKey(it.de)))continue;
    if(level&&level!=='all'&&it.level!==level)continue;
    if(!audioUrl(it.de))continue;           /* only offer what can actually be played */
    seen.add(sentenceKey(it.de));
    out.push(it);
  }
  return out;
}
/* one lesson's own sentences, dialogue first: that is the speech a learner
   meets in the lesson itself */
export function lessonPool(idx,lessonId){
  const rows=(idx&&idx.sent)||[];
  const seen=new Set();
  const out=[];
  for(const r of rows){
    const it=rowItem(r);
    if(it.lesson!==lessonId||!it.de||seen.has(sentenceKey(it.de)))continue;
    if(!audioUrl(it.de))continue;
    seen.add(sentenceKey(it.de));
    out.push(it);
  }
  return out.sort((a,b)=>(SRC_ORDER[a.src]??3)-(SRC_ORDER[b.src]??3));
}
export function counts(idx,level){
  return {sent:pool(idx,level).length,all:pool(idx,'all').length};
}

const shuffle=a=>{const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};
/* A session leans on the words this learner keeps missing, then takes fresh
   sentences: the same rule the listening lab uses, so the two feel alike. */
export function buildSession(items,{n=SESSION,weakFirst=true}={}){
  const recent=new Set(state().recent||[]);
  const ww=new Set(weakWords(20).map(w=>wordKey(w.w)));
  const score=it=>{
    let s=0;
    if(weakFirst&&ww.size)for(const w of String(it.de).split(/\s+/))if(ww.has(wordKey(w)))s+=2;
    if(recent.has(sentenceKey(it.de)))s-=3;
    return s;
  };
  const ranked=items.map(it=>({it,s:score(it)}));
  const hot=shuffle(ranked.filter(r=>r.s>0)).sort((a,b)=>b.s-a.s).slice(0,3);
  const taken=new Set(hot.map(r=>sentenceKey(r.it.de)));
  const rest=shuffle(ranked.filter(r=>!taken.has(sentenceKey(r.it.de)))).map(r=>r.it);
  return hot.map(r=>r.it).concat(rest).slice(0,n).map(it=>({...it}));
}
export function rememberSession(items){
  const x=state();
  const keys=items.map(it=>sentenceKey(it.de));
  x.recent=keys.concat((x.recent||[]).filter(k=>!keys.includes(k))).slice(0,40);
  store.save();
}

/* ---------- the score ----------
   Alignment is the listening lab's (LCS over folded word keys), so a learner
   sees the same "this word went missing" marking in both places. The score is
   words that landed over (words in the sentence + words that were not in it):
   a transcript that invents words cannot score 100. */
export function scoreAttempt(de,transcript){
  const m=markDictation(de,transcript);
  const words=m.words.filter(w=>!w.gap);
  const total=words.length;
  const hit=words.filter(w=>w.hit).length;
  const extra=m.extra.length;
  const score=total?Math.max(0,Math.min(100,Math.round(hit/(total+extra)*100))):0;
  return {...m,total,hit,extraCount:extra,score,
    missedWords:cleanWords(m.missed),pairs:pairMissed(m.words,m.typedWords)};
}

/* A missed target word and a word the recogniser heard in its place, paired by
   position. Labelled as a guess in the UI: recognition is not an ear. */
export function pairMissed(words,typedWords){
  const misses=words.map((w,i)=>({w,i})).filter(x=>!x.w.hit&&!x.w.gap);
  const free=typedWords.map((w,i)=>({w,i})).filter(x=>!x.w.hit&&!x.w.gap);
  const out=[];
  const span=n=>Math.max(1,n-1);
  for(const m of misses){
    const want=m.i/span(words.length);
    let best=null,bd=9;
    for(const f of free){
      if(f.used)continue;
      const d=Math.abs(f.i/span(typedWords.length)-want);
      if(d<bd){bd=d;best=f;}
    }
    if(best&&bd<=.34){best.used=true;out.push({target:m.w.w,heard:best.w.w});}
    else out.push({target:m.w.w,heard:''});
  }
  return out;
}

export const VERDICTS=[
  {min:90,key:'great',t:'قريبة جداً من الأصل',d:'أذنك سمعت الجملة كاملة. أكمل إلى الجملة التالية.'},
  {min:70,key:'good',t:'جيدة، وبقيت بعض الكلمات',d:'وصلت الجملة، لكن هناك كلمات لم تظهر. انظر إليها أدناه.'},
  {min:40,key:'mid',t:'تحتاج أن تعيدها على راحتك',d:'سمع الجملة مرة أخرى بالسرعة ×0.7، ثم أعد قولها كلمة بكلمة.'},
  {min:0,key:'low',t:'بعيدة على الأصل',d:'لا تخف — اسمع الجملة كاملة، اقرأها، ثم أعد التسجيل.'}
];
export const verdict=score=>VERDICTS.find(v=>score>=v.min)||VERDICTS[VERDICTS.length-1];

/* ---------- what to fix: one concrete sound, not a lecture ---------- */
const TIPS=[
  {re:/[äöü]/i,t:'الحروف ذات النقطتين تخرج من الشفاه: ü = «إي» والشفاه مدوّرة، ö = «أُو» مخلوطة، ä = «إ» مفتوحة.'},
  {re:/ß/,t:'ß تُنطق «س» قوية، مثل ss. وليست «ب».'},
  {re:/sch/,t:'sch = «ش» واحدة، وليست «س خ».'},
  {re:/(?<![aeiouäöü])ch/i,t:'ch بعد a/o/u تخرج من الحلق مثل «خ» خفيفة (Buch، Nacht).'},
  {re:/ch/i,t:'ch في ich/euch تخرج رقيقة مثل «ش» هادئة، وليست «تش».'},
  {re:/ei|ai/i,t:'ei = «آي» (mein، heiße).'},
  {re:/ie/,t:'ie = «إي» طويلة (wie، sie).'},
  {re:/eu|äu/i,t:'eu و äu = «أوي» (neu، Läufer).'},
  {re:/^sp/i,t:'sp في البداية = «شپ» (sprechen).'},
  {re:/^st/i,t:'st في البداية = «شت» (stehen).'},
  {re:/z/,t:'z = «تس» (zehn، Zeit). وليست «ز».'},
  {re:/w/,t:'w = «ڤ» (wie، wohnen). وليست «و».'},
  {re:/v/,t:'v في الأغلب «ف» (vier)، وفي الكلمات الأجنبية «ڤ» (Vase).'},
  {re:/^j/i,t:'j = «ي» (ja).'},
  {re:/qu/,t:'qu = «كوڤ» (Quelle).'},
  {re:/er$/,t:'-er في الآخر تُنطق «ا» خفيفة (Lehrer، Kinder).'},
  {re:/ng/,t:'ng = «نغ» وحدة بلا g زايدة (singen).'},
  {re:/tion/,t:'-tion = «تسيون» (Information).'},
  {re:/r/i,t:'r الألمانية تخرج من الحلق، وليست مكرّرة ولا طويلة.'}
];
export function tipsFor(word){
  const w=String(word||'').toLowerCase();
  const out=[];
  for(const tip of TIPS){if(tip.re.test(w)&&!out.includes(tip.t))out.push(tip.t);}
  return out.slice(0,2);
}
/* the single thing to fix first: the longest missed word, with its sound tip */
export function firstFix(missedWords){
  const words=(missedWords||[]).filter(Boolean).sort((a,b)=>b.length-a.length);
  for(const w of words){
    const t=tipsFor(w);
    if(t.length)return {word:w,tip:t[0]};
  }
  return words.length?{word:words[0],tip:''}:null;
}

/* ---------- persistence ---------- */
const cap=(arr,n)=>arr.slice(0,n);
export function recordAttempt({de,ar='',level='',lesson='',mode='rec',score=null,
  hit=0,total=0,extra=0,missed=[],dur=0,self='',marked=null}){
  const x=state();
  const k=sentenceKey(de);
  const prev=x.sent[k];
  const scored=typeof score==='number';
  x.sent[k]={de,ar:ar||(prev&&prev.ar)||'',level,lesson,
    n:((prev&&prev.n)||0)+1,last:todayStr(),
    best:Math.max((prev&&prev.best)||0,scored?score:0),
    scored:((prev&&prev.scored)||0)+(scored?1:0),
    lastScore:scored?score:((prev&&prev.lastScore)||null),
    self:self||((prev&&prev.self)||'')};
  if(marked&&mode==='rec'){
    for(const w of marked.words){
      if(w.gap)continue;
      if(!/[A-Za-zÄÖÜäöüß]/.test(String(w.w||'')))continue;  /* a bare number is not a sound */
      const wk=wordKey(w.w);
      if(!wk)continue;
      const cur=x.words[wk]||{w:w.w,miss:0,ok:0,last:''};
      if(w.hit)cur.ok+=1; else cur.miss+=1;
      cur.last=todayStr();cur.w=w.w;
      x.words[wk]=cur;
    }
  }
  x.stats.n+=1;
  if(scored){x.stats.scored+=1;x.stats.sum+=score;x.stats.best=Math.max(x.stats.best||0,score);}
  x.hist=cap([{at:new Date().toISOString(),de,ar:ar||'',level,lesson,mode,
    score:scored?score:null,hit,total,extra,missed:cap(missed,12),dur:Math.round(dur||0),self}]
    .concat(x.hist||[]),40);
  store.save();
  return x.sent[k];
}

export function sentenceState(de){return state().sent[sentenceKey(de)]||null;}

/* words this learner keeps missing: missed more than they got right */
export function weakWords(n=8){
  const rows=Object.values(state().words)
    .filter(w=>w&&w.miss>0)
    .map(w=>({w:w.w,miss:w.miss,ok:w.ok||0,last:w.last||'',score:(w.miss||0)*2-(w.ok||0)}))
    .sort((a,b)=>b.score-a.score||b.miss-a.miss||String(b.last).localeCompare(String(a.last)));
  return rows.slice(0,n);
}

export function summary(){
  const x=state();
  const st=x.stats;
  return {
    attempts:st.n||0,
    scored:st.scored||0,
    avg:st.scored?Math.round(st.sum/st.scored):null,
    best:st.best||0,
    sentences:Object.keys(x.sent||{}).length,
    weak:weakWords(8),
    recent:cap(x.hist||[],6)
  };
}

/* ---------- levels, for the chips ---------- */
export const LEVELS=[{id:'a1',name:'A1'},{id:'a2',name:'A2'},{id:'b1',name:'B1'},{id:'b2',name:'B2'},{id:'all',name:'كلشي'}];
export const levelLabel=l=>l==='all'?'كل المستويات':String(l||'').toUpperCase();
