/* DeutschSahla — listening lab engine
   Item pool, session building, word-level marking, replay counting, weak-word
   queue and pace ladder. Pages live in pages/listen.js; this file holds the
   logic so it stays testable without the DOM. */
import {store,norm,toast,todayStr} from './core.js';
import {audioUrl,loadAudioManifest,resolveAudioUrl} from './core.js';

/* ---------- pace ---------- */
export const PACES=[
  {r:0.75,label:'مشيّ'},
  {r:0.9,label:'بطيء قليلاً'},
  {r:1,label:'عادي'},
  {r:1.15,label:'سريع'}
];
export const paceIndex=r=>{const i=PACES.findIndex(p=>Math.abs(p.r-r)<0.001);return i<0?2:i;};
export const paceLabel=r=>PACES[paceIndex(r)].label;

/* ---------- persisted state ---------- */
/* The lab keeps its own state per language: the French weak list, history and
   pace never touch the German ones. German keeps the original key. */
const lang=()=>(typeof window!=='undefined'&&window.ALMANITI_SITE)||((store.s&&store.s.lang)==='fr'?'fr':'de');
const stateKey=()=>lang()==='fr'?'listenFr':'listen';
const defaults=()=>({pace:1,level:'',kind:'mix',weak:{},recent:[],last:null,
  stats:{dict:{n:0,caught:0,total:0},ear:{n:0,caught:0,total:0}},
  best:{dict:0,ear:0},hist:[]});
export function L(){
  const s=store.s,k=stateKey();
  if(!s[k]||typeof s[k]!=='object')s[k]=defaults();
  const d=defaults(),x=s[k];
  for(const key of Object.keys(d))if(x[key]===undefined)x[key]=d[key];
  x.stats=x.stats||d.stats;
  for(const m of ['dict','ear'])x.stats[m]=x.stats[m]||d.stats[m];
  x.best=x.best||d.best;
  x.weak=x.weak||{};
  x.recent=x.recent||[];
  x.hist=x.hist||[];
  return x;
}
export const pace=()=>L().pace||1;
export function setPace(r){L().pace=r;store.save();}
export function stepPace(dir=1){
  const i=Math.max(0,Math.min(PACES.length-1,paceIndex(pace())+dir));
  setPace(PACES[i].r);return PACES[i].r;
}
export const activeLevel=()=>L().level||store.s.profile.level||'a1';

/* ---------- word keys + marking ---------- */
/* Letters, not a fixed alphabet: French adds é è ê à ç ù â î ô û ë ï œ, and a
   key built from [a-z] alone would silently drop them. */
const LIG={'œ':'oe','æ':'ae','ß':'ss','ø':'o','đ':'d'};
const fold=t=>String(t||'').toLowerCase().replace(/[œæßøđ]/g,c=>LIG[c])
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'');
/* strict: case + punctuation only. loose: accents and ligatures folded too, so
   a missing accent is a spelling note, not a word the learner failed to hear. */
export const keyStrict=t=>String(t||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export const keyLoose=t=>fold(t).replace(/[^\p{L}\p{N}]/gu,'');

/* words as chips and as review entries: punctuation off, duplicates once */
export const cleanWords=list=>[...new Set((list||[])
  .map(w=>String(w||'').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,''))
  .filter(Boolean))];

/* Aligns what the learner typed with the German sentence (LCS over loose
   word keys) and returns per-word marks for both sides. */
export function markDictation(de,typed){
  const src=String(de||'').trim().split(/\s+/).filter(Boolean);
  const dst=String(typed||'').trim().split(/\s+/).filter(Boolean);
  const A=src.map(keyLoose),B=dst.map(keyLoose);
  const n=A.length,m=B.length;
  const dp=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)
    dp[i][j]=(A[i]&&A[i]===B[j])?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const hitA=new Array(n).fill(false),hitB=new Array(m).fill(false),pairs=[];
  let i=0,j=0;
  while(i<n&&j<m){
    if(A[i]&&A[i]===B[j]){hitA[i]=true;hitB[j]=true;pairs.push([i,j]);i++;j++;}
    else if(dp[i+1][j]>=dp[i][j+1])i++;
    else j++;
  }
  const spell=[];
  for(const [a,b] of pairs)if(keyStrict(src[a])!==keyStrict(dst[b]))spell.push(src[a]);
  const words=src.map((w,k)=>({w,hit:hitA[k],gap:!A[k]}));
  const missed=src.filter((w,k)=>!hitA[k]&&A[k]);
  const extra=dst.filter((w,k)=>!hitB[k]&&B[k]);
  return {words,typedWords:dst.map((w,k)=>({w,hit:hitB[k],gap:!B[k]})),
    missed,missedWords:cleanWords(missed),extra,spell,caught:missed.length===0};
}

/* ---------- pool ---------- */
let index=null,indexLang=null;
export async function loadIndex(){
  const want=lang();
  if(index&&indexLang===want)return index;
  /* inside a site the file sits next to the page; on the legacy root build it followed the language */
  const site=(typeof window!=='undefined'&&window.ALMANITI_SITE)||null;
  const src=site?'data/listening.json':(want==='fr'?'data/fr/listening.json':'data/listening.json');
  const r=await fetch(src);
  if(!r.ok)throw new Error(src+' '+r.status);
  index=await r.json();indexLang=want;
  return index;
}
/* loads the audio map first: pool() only keeps items it can actually play */
export async function ready(){await loadAudioManifest();return loadIndex();}
const sentItem=r=>({mode:'d',de:r[0],ar:r[1],level:r[2],lesson:r[3],src:r[4]});
const wordItem=r=>({mode:'w',de:r[0],ar:r[1],level:r[2],theme:r[3]||''});
export const itemKey=(mode,de)=>mode+':'+norm(de);

export function pool(idx,mode,level){
  const rows=mode==='d'?idx.sent:idx.words;
  const items=rows.map(mode==='d'?sentItem:wordItem);
  const keep=items.filter(x=>level==='all'?true:x.level===level);
  /* only offer what the audio manifest can actually play */
  return keep.filter(x=>audioUrl(x.de));
}
export function counts(idx,level){
  return {sent:pool(idx,'d',level).length,words:pool(idx,'w',level).length};
}

/* ---------- weak queue ---------- */
export function weakList(mode){
  const w=L().weak;
  return Object.values(w).filter(x=>!mode||x.mode===mode).sort((a,b)=>(b.n||1)-(a.n||1)||String(a.last).localeCompare(String(b.last)));
}
export function weakWords(){
  const seen=new Map();
  for(const it of weakList())for(const w of it.words||[]){
    const k=norm(w);const cur=seen.get(k)||{w,n:0};
    cur.n++;seen.set(k,cur);
  }
  return [...seen.values()].sort((a,b)=>b.n-a.n);
}
export function saveWeak(items){
  const Ls=L();
  for(const it of items){
    const k=it.k||itemKey(it.mode,it.de);
    const prev=Ls.weak[k];
    Ls.weak[k]={mode:it.mode,de:it.de,ar:it.ar,level:it.level||'',lesson:it.lesson||'',
      words:it.missed&&it.missed.length?cleanWords(it.missed):(prev?prev.words:[]),
      n:(prev?prev.n||1:0)+1,last:todayStr(),plays:it.plays||0};
  }
  store.save();
}
export function clearWeak(k){delete L().weak[k];store.save();}

/* ---------- session building ---------- */
export const SESSION=10;
const shuffle=a=>{const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};

export function buildSession(idx,mode,{level,only}={}){
  const Ls=L();
  level=level||activeLevel();
  const weak=weakList(mode).filter(x=>level==='all'||x.level===level||!x.level)
    .map(x=>({mode:x.mode,de:x.de,ar:x.ar,level:x.level,lesson:x.lesson,words:x.words||[],wasWeak:true}));
  if(only==='weak')return weak.slice(0,SESSION);
  const recent=new Set(Ls.recent||[]);
  const picked=weak.filter(x=>!recent.has(itemKey(x.mode,x.de))).slice(0,3);
  const taken=new Set(picked.map(x=>itemKey(x.mode,x.de)));
  const fresh=shuffle(pool(idx,mode,level).filter(x=>!recent.has(itemKey(x.mode,x.de))&&!taken.has(itemKey(x.mode,x.de))));
  return picked.concat(fresh.slice(0,Math.max(0,SESSION-picked.length)));
}

export function rememberSession(items){
  const Ls=L();
  const keys=items.map(x=>itemKey(x.mode,x.de));
  Ls.recent=keys.concat((Ls.recent||[]).filter(k=>!keys.includes(k))).slice(0,40);
  store.save();
}

/* four options for ear training: the right meaning plus three from the pool.
   Distractors that look like the target (same level, same kind of word: a noun
   with its article, or not) make the drill about hearing, not about guessing. */
const ART_RE=/^(der|die|das|le|la|les|un|une|des)\s/i;
const isNoun=t=>ART_RE.test(String(t||''));
export function meaningOptions(idx,item,level){
  const rows=(item.mode==='w'?idx.words:idx.sent);
  const items=rows.map(item.mode==='w'?wordItem:sentItem).filter(x=>x.ar&&x.ar!==item.ar);
  const sameKind=x=>item.mode==='w'?(isNoun(x.de)===isNoun(item.de)):true;
  const score=x=>(sameKind(x)?2:0)+((level==='all'||x.level===level)?1:0);
  const ranked=items.map(x=>({x,s:score(x)})).sort((a,b)=>b.s-a.s);
  const top=ranked.filter(r=>r.s>=ranked[0].s);
  const seen=new Set([item.ar]);
  const picks=[];
  const take=arr=>{for(const {x} of arr){if(seen.has(x.ar))continue;seen.add(x.ar);picks.push(x.ar);if(picks.length===3)return true;}return false;};
  if(!take(shuffle(top)))take(shuffle(ranked));
  return shuffle([{ar:item.ar,ok:true}].concat(picks.map(ar=>({ar,ok:false}))));
}

/* ---------- audio ---------- */
let player=null,playerBtn=null;
export function stopAudio(){
  if(player){try{player.pause();}catch(e){}player=null;}
  if(playerBtn){playerBtn.classList.remove('playing');playerBtn=null;}
}
/* Plays an item at the current pace. Resolves to the Audio element only when
   playback actually started, so callers never count a blocked or failed play. */
export async function playItem(text,btn,rate){
  await loadAudioManifest();
  const url=await resolveAudioUrl(text);
  if(!url){toast('لم نجد صوت هذه الجملة.');return null;}
  stopAudio();
  const a=new Audio(url);
  a.playbackRate=rate||pace();
  if(btn){btn.classList.add('playing');playerBtn=btn;}
  a.onended=()=>{if(btn)btn.classList.remove('playing');};
  a.onerror=()=>{if(btn)btn.classList.remove('playing');toast('تعذّر تحميل الملف الصوتي. تحقّق من الاتصال ثم أعد المحاولة.');};
  try{await a.play();}
  catch(e){if(btn)btn.classList.remove('playing');return null;}
  player=a;
  return a;
}

/* ---------- results ---------- */
export function saveResult(res){
  const Ls=L();
  /* the session pages carry the mode as 'd'/'w'; the counters and best scores are
     kept as 'dict'/'ear'. Writing res.mode straight in left both at zero for every
     session that was ever played, in every language. */
  const key=res.mode==='d'?'dict':'ear';
  const st=Ls.stats[key]||(Ls.stats[key]={n:0,caught:0,total:0});
  st.n+=1;st.caught+=res.caught;st.total+=res.total;
  Ls.best[key]=Math.max(Ls.best[key]||0,res.pct);
  Ls.last=res;
  Ls.hist=[{at:res.at,mode:res.mode,level:res.level,caught:res.caught,total:res.total,pct:res.pct,pace:res.pace}]
    .concat(Ls.hist||[]).slice(0,12);
  store.save();
}
export const lastResult=()=>L().last;
