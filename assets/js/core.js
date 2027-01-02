/* DeutschSahla — state, storage, xp, badges, audio, helpers */
import {isPremiumConfigured,downloadPremiumJSON,premiumSignedUrl} from './premium.js';
const KEY='almaniti.v1';
export const todayStr=()=>new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD local
export const dayDiff=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Wrap Latin runs — with their own punctuation, arrows, digits — in <bdi> so a
   German phrase keeps its internal order inside an Arabic sentence.
   Input must already be escaped plain text, never markup. */
const LATIN_RUN=/[\u0021-\u007E\u00A0-\u024F\u00AB\u00BB\u00B7\u2013-\u201F\u2039\u203A\u2190-\u2199]+(?:[ \u00A0]+[\u0021-\u007E\u00A0-\u024F\u00AB\u00BB\u00B7\u2013-\u201F\u2039\u203A\u2190-\u2199]+)*/g;
/* An Arabic comma straight after a Latin run is allowed to break away and start the
   next line, so a paragraph can open with «،». A word joiner keeps the separator on
   the line its Latin run is on. It is invisible and ignored by reordering. */
const AR_ONE=/[\u0600-\u06FF]/;
export const mix=s=>String(s??'').replace(LATIN_RUN,(m,off,src)=>{
  if(!/[A-Za-z\u00C0-\u024F]/.test(m))return m;
  let core=m,head='',tail='';
  /* A bracket that opens something on the Arabic side is not part of the German run:
     inside the island it travels to the far end of the line, away from the word it
     belongs to, so «Er ist ___. (عازب)» keeps its pair around عازب. */
  const next=String(src).slice(off+m.length).replace(/^[\s\u00A0]+/,'').charAt(0);
  if(AR_ONE.test(next)){const t=core.match(/[({\[«‹]+$/);if(t){tail=t[0];core=core.slice(0,-tail.length);}}
  /* A separator that closes an Arabic sentence is not part of the German run either:
     «الفرق بين du و Sie:» wants its colon at the end of the Arabic line, not at the far
     end of the island. Only when Arabic precedes the run and nothing follows it — a
     German-only line legitimately ends in «=» or «:», and so does a trainer prompt. */
  if(!tail){
    const before=String(src).slice(0,off),after=String(src).slice(off+m.length);
    const t=core.match(/[:=]+$/),next=after.replace(/^[\s\u00A0]+/,'');
    /* a separator between the German run and the Arabic beside it belongs between them,
       so it stays outside the island on either side: «Guten Abend = مساء الخير» */
    if(t&&(AR_ONE.test(next.charAt(0))||(AR_ONE.test(before)&&!/[A-Za-z\u00C0-\u024F\u0600-\u06FF]/.test(after)))){tail=t[0];core=core.slice(0,-tail.length);}
  }
  /* Look back past closing quotes and brackets: «سميتي آنا». heiße = … puts a full stop
     between the Arabic quote and the German run, and that stop is the Arabic sentence's,
     not the island's. */
  const prev=String(src).slice(0,off).replace(/[\s\u00A0]+$/,'').replace(/[)\]}>»›"'’”]+$/,'');
  /* …and a separator or a stop that opens the Arabic sentence's quote belongs there too:
     in «الجملة الصحيحة: «Ich wohne in Berlin.»» the colon must sit next to the Arabic, and
     a stop that ends the sentence before a German example must stay outside the island,
     or it renders at the island's far end («= . heiße»). An ellipsis is German and stays. */
  if(AR_ONE.test(prev.charAt(prev.length-1))){
    for(;;){
      let h=core.match(/^[:=]+|^[)\]}>»›]+/);
      if(!h&&!/^\.{2,}/.test(core))h=core.match(/^[.!?\u061F]+/);
      if(!h)break;
      head+=h[0];core=core.slice(h[0].length);
    }
  }
  return head+(/[A-Za-z\u00C0-\u024F]/.test(core)?`<bdi class="lat">${core}</bdi>`:core)+tail;
}).replace(/(<\/bdi>)([\u060C\u061B])/g,'$1\u2060$2');
/* A quoted sentence closes itself. An answer that already ends in . ! or ؟ keeps its
   own stop; one that does not gets a full stop after the guillemet. Every sentence the
   site says back to a learner goes through this, so «Ich wohne in Berlin.» is never
   printed as «Ich wohne in Berlin.». */
export const quoted=t=>{const s=String(t??'');return /[\u061F.!?]$/.test(s)?`«${s}»`:`«${s}».`;};
/* one way to print a count: 1307 -> 1.307. Every count on the site goes through
   this, so a new figure is grouped without anyone remembering to group it. */
export const grp=n=>String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
/* Arabic counts change the noun: 1 (one), 2 (two), 3-10 (few), 11+ (many).
   A card that says «9 مفردة» is simply wrong to an Arabic reader, so every
   dynamic count on the site goes through this. */
/* the nouns that follow a count on this site. Every one of them changes form at
   2 and again at 11, so a hand-built «8 كلمة» is a bug wherever it appears. */
export const NOUN={
  word:{one:'كلمة',two:'كلمتان',few:'كلمات',many:'كلمة'},
  lesson:{one:'درس',two:'درسان',few:'دروس',many:'درس'},
  module:{one:'وحدة',two:'وحدتان',few:'وحدات',many:'وحدة'},
  exercise:{one:'تمرين',two:'تمرينان',few:'تمارين',many:'تمرين'},
  question:{one:'سؤال',two:'سؤالان',few:'أسئلة',many:'سؤالاً'},
  exam:{one:'امتحان تجريبي',two:'امتحانان تجريبيان',few:'امتحانات تجريبية',many:'امتحاناً تجريبياً'},
  sentence:{one:'جملة',two:'جملتان',few:'جمل',many:'جملة'},
  minute:{one:'دقيقة',two:'دقيقتان',few:'دقائق',many:'دقيقة'},
  hour:{one:'ساعة',two:'ساعتان',few:'ساعات',many:'ساعة'},
  point:{one:'نقطة',two:'نقطتان',few:'نقاط',many:'نقطة'},
  card:{one:'بطاقة',two:'بطاقتان',few:'بطاقات',many:'بطاقة'},
  attempt:{one:'محاولة',two:'محاولتان',few:'محاولات',many:'محاولة'},
  text:{one:'نص',two:'نصان',few:'نصوص',many:'نصاً'},
  task:{one:'مهمة',two:'مهمتان',few:'مهام',many:'مهمة'},
  item:{one:'عنصر',two:'عنصران',few:'عناصر',many:'عنصراً'},
  term:{one:'مفردة',two:'مفردتان',few:'مفردات',many:'مفردة'}
};
export const arN=(n,key)=>arCount(n,NOUN[key]||NOUN.word);
/* the dual takes the genitive after a preposition: «على تمرينين», not «على تمرينان» */
/* the dual already carries «two»: «دقيقتان», never «2 دقيقتان» */
export const arNP=(n,key)=>Number(n)===2?arN(2,key):`${n} ${arN(n,key)}`;
export const arNGen=(n,key)=>{const t=arN(n,key);return n===2?t.replace(/ان$/,'ين'):t;};
/* the streak is a number with its own adjective, and the dual drops the numeral:
   «يوم واحد», «يومان متتاليان», «4 أيام متتالية», «11 يوماً متتالياً» */
export const streakPhrase=n=>{
  const v=Math.abs(Math.round(Number(n)||0));
  if(v===0)return '0 أيام متتالية';
  if(v===1)return 'يوم واحد';
  if(v===2)return 'يومان متتاليان';
  if(v>=3&&v<=10)return `${v} أيام متتالية`;
  return `${v} يوماً متتالياً`;
};
export function arCount(n,{one,two,few,many}){
  const v=Math.abs(Math.round(Number(n)||0));
  if(v===1)return one;
  if(v===2)return two;
  if(v>=3&&v<=10)return few;
  return many;
}
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const uid=()=>Math.random().toString(36).slice(2,9);

const fresh=()=>({
  v:1,profile:{name:'',level:'a1',targetDate:'',minutes:20,days:5,placement:null,startedAt:todayStr()},
  xp:0,streak:{last:'',count:0,best:0},days:{},lessons:{},cards:{},exams:{},favs:{},lists:{},mistakes:{},
  daily:{date:'',done:false,score:0},plan:null,writing:{},badges:[],theme:'light',seen:{},lang:'de',checks:{},
  listen:{pace:1,level:'',kind:'mix',weak:{},recent:[],last:null,
    stats:{dict:{n:0,caught:0,total:0},ear:{n:0,caught:0,total:0}},best:{dict:0,ear:0},hist:[]}
});

export const store={
  s:fresh(),
  load(){try{const raw=localStorage.getItem(KEY);if(raw){const p=JSON.parse(raw);this.s={...fresh(),...p,profile:{...fresh().profile,...(p.profile||{})},streak:{...fresh().streak,...(p.streak||{})}};}}catch(e){}return this.s},
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.s))}catch(e){}},
  reset(){this.s=fresh();this.save()}
};
store.load();

/* ---------- xp, streak, days ---------- */
export const RANKS=[
  {min:0,name:'البداية',icon:'seed'},{min:300,name:'مبتدئ',icon:'book'},{min:800,name:'متعلّم',icon:'book'},
  {min:1600,name:'متمكّن',icon:'book'},{min:3000,name:'متقدّم',icon:'star'},{min:5000,name:'محترف',icon:'target'}
];
export const rank=()=>RANKS.slice().reverse().find(r=>store.s.xp>=r.min)||RANKS[0];
export const nextRank=()=>RANKS.find(r=>r.min>store.s.xp)||null;

export function touchDay(){
  const t=todayStr(),st=store.s.streak;
  if(st.last===t)return;
  if(st.last && dayDiff(st.last,t)===1)st.count+=1; else st.count=1;
  st.last=t; st.best=Math.max(st.best,st.count);
  if(!store.s.days[t])store.s.days[t]={xp:0,lessons:0,items:0};
}
export function addXp(n,{lesson=false}={}){
  if(!n)return;
  touchDay();store.s.xp+=n;
  const d=store.s.days[todayStr()]||(store.s.days[todayStr()]={xp:0,lessons:0,items:0});
  d.xp+=n; if(lesson)d.lessons+=1;
  store.save();checkBadges();
  /* the chip in the top bar is the visible reward: move it now, not after a reload */
  document.querySelectorAll('[data-xp]').forEach(n=>{n.textContent=store.s.xp;});
}

/* ---------- time on task ----------
   The site is local-only, so "time learned" is measured here: real seconds with the
   tab visible and the learner active. Nothing is estimated and nothing is invented -
   a day with no activity has no entry. */
export const dayOf=()=>(store.s.days[todayStr()]||(store.s.days[todayStr()]={xp:0,lessons:0,items:0,m:0}));
export function addMinutes(min){
  if(!(min>0))return;
  const d=dayOf();
  d.m=Math.round(((d.m||0)+min)*10)/10;
  store.save();
  /* the tick moves today's minutes, so the ring and the sentence move with it: without
     this they kept the numbers from the last paint and the three could drift apart
     again while the page sat open */
  paintGoal();
}
/* one call per 30 s while the page is visible and the learner touched it in the last
   three minutes; a tab left open all evening does not count as study time */
let lastAct=0, lastTick=0, ticking=false;
export function noteActivity(){lastAct=Date.now();}
export function startClock(){
  if(ticking)return; ticking=true;
  const step=()=>{
    const now=Date.now();
    if(document.visibilityState==='visible'&&lastAct&&now-lastAct<180000&&lastTick&&now-lastTick<90000){
      addMinutes(Math.min(60,(now-lastTick)/60000));
    }
    lastTick=now;
  };
  lastTick=Date.now();
  setInterval(step,30000);
  ['pointerdown','keydown','scroll','touchstart'].forEach(ev=>
    window.addEventListener(ev,noteActivity,{passive:true}));
  document.addEventListener('visibilitychange',()=>{noteActivity();lastTick=Date.now();});
}
/* minutes for a day: the larger of the time the tab was really open (d.m) and the time the
   work itself is worth (d.mx, credited per finished exercise). Larger, never the sum: the
   same minute must not be counted twice. */
export const minutesOn=d=>Math.round(Math.max((store.s.days[d]||{}).m||0,(store.s.days[d]||{}).mx||0));
/* an exercise is worth a slice of its lesson's estimate: doing the work is doing the work,
   even when the reader is faster than the estimate */
export function creditMinutes(min){
  if(!(min>0))return;
  const d=dayOf();
  d.mx=Math.round(((d.mx||0)+min)*10)/10;
  store.save();
  /* the goal in the top bar moves now, not after a reload: a learner who just did the work
     should see the bar acknowledge it while they are still on the page */
  const now=minutesOn(todayStr());
  document.querySelectorAll('[data-goal-min]').forEach(n=>{n.textContent=now;});
}
export function minutesBetween(days){
  let m=0,lessons=0,xp=0;
  /* minutesOn, not e.m: the week and month cards must count what the day total counts,
     otherwise the same day reads 14 in the ring and 1 in the card beside it */
  for(const d of days){const e=store.s.days[d]||{};m+=minutesOn(d);lessons+=e.lessons||0;xp+=e.xp||0;}
  return {m:Math.round(m),lessons,xp};
}
export const dailyGoal=()=>Math.max(5,Number(store.s.profile.minutes)||20);
export function setDailyGoal(min){store.s.profile.minutes=Math.max(5,Math.min(120,Math.round(min)));store.save();}

/* One painter for the daily goal. Three places show it — the header chip, the dashboard
   ring and the «باقي X دقيقة» sentence — and before this each writer repainted one of
   them, so changing the goal on the dashboard left the sentence reading the previous
   goal (1/45 in the ring, «باقي 29» under it). Every writer calls this instead:
   the wizard, the plan form and the dashboard chips. It reads the two numbers and
   writes all three, so they cannot disagree. It never writes plan.minutes: nothing
   reads the plan for the goal. */
export function paintGoal(){
  const g=Math.max(0,Math.round(dailyGoal()||0));
  const today=minutesOn(todayStr());
  const pct=g>0?Math.min(100,Math.round(today/g*100)):(today>0?100:0);
  const say=g<=0?'لم تحدّد هدفاً بعد.':(today>=g?'أتممت هدف اليوم.':'باقي '+arNP(Math.max(0,g-today),'minute')+' للوصول إلى هدفك.');
  document.querySelectorAll('[data-goal-num]').forEach(n=>{n.textContent=g;});
  document.querySelectorAll('[data-goal-min]').forEach(n=>{n.textContent=today;});
  document.querySelectorAll('[data-goal-say]').forEach(n=>{n.textContent=say;});
  document.querySelectorAll('.dash-goal .ring').forEach(r=>{
    r.style.setProperty('--p',pct);
    const b=r.querySelector('b');
    if(b)b.innerHTML=`${today}<span>/${g}</span>`;
  });
  document.querySelectorAll('[data-goal]').forEach(x=>{
    x.classList.toggle('chip-gold',Number(x.dataset.goal)===g);
  });
}

/* ---------- badges ---------- */
export const BADGES=[
  {id:'first',name:'الخطوة الأولى',desc:'أول درس كامل',ic:'play',check:s=>Object.keys(s.lessons).length>=1},
  {id:'five',name:'خمسة دروس',desc:'5 دروس مكتملة',ic:'book',check:s=>Object.keys(s.lessons).length>=5},
  {id:'ten',name:'عشرة دروس',desc:'10 دروس مكتملة',ic:'target',check:s=>Object.keys(s.lessons).length>=10},
  {id:'streak3',name:'ثلاثة أيام',desc:'3 أيام متتالية',ic:'flame',check:s=>s.streak.best>=3},
  {id:'streak7',name:'أسبوع كامل',desc:'7 أيام متتالية',ic:'flame',check:s=>s.streak.best>=7},
  {id:'cards50',name:'جامع الكلمات',desc:'50 كلمة في البطاقات',ic:'cards',check:s=>Object.keys(s.cards).length>=50},
  {id:'cards200',name:'قاموس متنقّل',desc:'200 كلمة في البطاقات',ic:'dict',check:s=>Object.keys(s.cards).length>=200},
  {id:'exam1',name:'يوم الامتحان',desc:'أول امتحان تجريبي',ic:'exam',check:s=>Object.keys(s.exams).length>=1},
  {id:'exampass',name:'ناجح',desc:'60% أو أكثر في الامتحان',ic:'star',check:s=>Object.values(s.exams).some(e=>e.pct>=60)},
  {id:'perfect',name:'بلا غلطة',desc:'درساً بلا خطأ واحد',ic:'check',check:s=>Object.values(s.lessons).some(l=>l.perfect)},
  {id:'xp500',name:'500 نقطة',desc:'500 XP',ic:'star',check:s=>s.xp>=500},
  {id:'module',name:'وحدة كاملة',desc:'وحدة كاملة مكملة',ic:'lock',check:s=>s.seen.modules&&s.seen.modules.length>0},
  {id:'listen1',name:'أذن مفتوحة',desc:'أول جلسة في مختبر السمع',ic:'ear',check:s=>{const l=s.listen;return !!l&&(l.stats.dict.n+l.stats.ear.n)>=1;}},
  {id:'listen10',name:'عشر جلسات سمع',desc:'10 جلسات في مختبر السمع',ic:'ear',check:s=>{const l=s.listen;return !!l&&(l.stats.dict.n+l.stats.ear.n)>=10;}},
  {id:'listenclean',name:'أذن حادة',desc:'جلسة سمع كاملة بلا غلطة',ic:'star',check:s=>{const l=s.listen;return !!l&&Math.max(l.best.dict||0,l.best.ear||0)===100;}}
];
export function checkBadges(){const s=store.s;let gained=[];
  for(const b of BADGES){if(!s.badges.includes(b.id)&&b.check(s)){s.badges.push(b.id);gained.push(b);}}
  if(gained.length){store.save();gained.forEach(b=>toast(`شارة جديدة: ${b.name}`));}
  return gained;
}

/* ---------- toast ---------- */
let toastT;
export function toast(msg){
  const el=document.getElementById('toast');if(!el)return;
  el.textContent=msg;el.classList.add('show');
  clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),2600);
}

/* ---------- audio ---------- */
let manifest=null,manifestLang=null,curAudio=null,curBtn=null,premiumAudioKeys=new Set();
export async function loadAudioManifest(force=false){
  const want=(typeof window!=='undefined'&&window.ALMANITI_SITE)||((store.s&&store.s.lang)==='en'?'en':(store.s&&store.s.lang)==='fr'?'fr':'de');
  if(manifest&&manifestLang===want&&!force)return manifest;
  const src=(typeof window!=='undefined'&&window.ALMANITI_SITE)?'data/audio.json':(want==='en'?'data/en/audio.json':want==='fr'?'data/fr/audio.json':'data/audio.json');
  try{const r=await fetch(src);manifest=await r.json();manifestLang=want;}catch(e){manifest={};manifestLang=want;}
  premiumAudioKeys=new Set();
  if(want==='de'&&typeof window!=='undefined'&&window.ALMANITI_SITE==='de'&&isPremiumConfigured()){
    try{
      const paid=await downloadPremiumJSON('audio-premium.json');
      premiumAudioKeys=new Set(Object.keys(paid||{}));
      manifest={...manifest,...paid};
    }catch(e){if(e&&e.code!=='PREMIUM_REQUIRED')console.warn('Premium audio index is not available yet.');}
  }
  return manifest;
}
/* The clips live in one shared folder at the Pages root while the pages sit one level
   down in /de/, /en/, /fr/. Resolve against the site root, the same way film media does. */
export function audioUrl(text){
  if(!manifest||!text)return null;
  const k=norm(text);const f=manifest[k];
  if(!f)return null;
  if(premiumAudioKeys.has(k))return `premium-audio:${f}`;
  const site=(typeof window!=='undefined'&&window.ALMANITI_SITE)||null;
  return (site?'../':'')+`assets/audio/v/${f}`;
}
export function norm(t){return String(t||'').toLowerCase().replace(/[.,!?;:„“"'’()\[\]]/g,'').replace(/\s+/g,' ').trim();}
export async function resolveAudioUrl(text){
  await loadAudioManifest();
  const k=norm(text),f=manifest&&manifest[k];
  if(!f)return null;
  if(premiumAudioKeys.has(k))return premiumSignedUrl(`audio/v/${f}`,900);
  const site=(typeof window!=='undefined'&&window.ALMANITI_SITE)||null;
  return (site?'../':'')+`assets/audio/v/${f}`;
}
export async function playText(text,btn){
  await loadAudioManifest();
  const url=await resolveAudioUrl(text);
  if(!url){toast('لم يُعثر على الملف الصوتي.');return;}
  if(curAudio){curAudio.pause();if(curBtn)curBtn.classList.remove('playing');}
  const a=new Audio(url);curAudio=a;curBtn=btn||null;
  if(btn)btn.classList.add('playing');
  a.onended=()=>{if(btn)btn.classList.remove('playing');};
  a.onerror=()=>{if(btn)btn.classList.remove('playing');toast('تعذّر تحميل الملف الصوتي. تحقّق من الاتصال ثم أعد المحاولة.');};
  a.play().catch(()=>{if(btn)btn.classList.remove('playing');toast('تعذّر تشغيل الصوت. اضغط مرة أخرى.');});
  return a;
}
export const audioBtn=(text,size='')=>`<button class="audio-btn ${size}" data-say="${esc(text)}" aria-label="اسمع">${ICON.speaker}</button>`;

/* ---------- icons ---------- */
/* the browser's install prompt can be used once, and only from a gesture, so it is
   captured when it arrives and handed to the download page */
let installPrompt=null;
if(typeof window!=='undefined'){
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;
    try{window.dispatchEvent(new CustomEvent('almaniti:installable'));}catch(err){}});
}
export const installPromptRef=()=>installPrompt;
export const consumeInstallPrompt=()=>{const e=installPrompt;installPrompt=null;return e;};
export const isStandalone=()=>{
  try{return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;}
  catch(e){return false;}
};

export const ICON={
  more:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>',
  download:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  plus:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  speaker:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
  /* mirrored: in an RTL interface "back" points right, "next" points left */
  arrowR:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  dict:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h7a3 3 0 0 1 3 3v11a2.5 2.5 0 0 0-2.5-2.5H4z"/><path d="M20 6h-3a3 3 0 0 0-3 3v11a2.5 2.5 0 0 1 2.5-2.5H20z"/></svg>',
  cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v11"/></svg>',
  exam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l1 3h4v15H4V6h4z"/><path d="M9 12h6M9 16h4"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  calendar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>',
  target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  flame:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 1-3s.5 2 2 2c0-3 2-6 2-8z"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.7 5.7 6.3.8-4.6 4.4 1.2 6.1L12 17.2 6.4 20l1.2-6.1L3 9.5l6.3-.8z"/></svg>',
  pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  bulb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1 1 1.7V16h5v-.4c0-.7.4-1.3 1-1.7A6 6 0 0 0 12 3z"/></svg>',
  chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  ear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 2.6-1.7 3.7-2.8 5-.8 1-1.2 1.9-1.2 3a2.5 2.5 0 0 1-4.6 1.3"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5 0c0 1.3-.8 2-1.6 2.7"/></svg>',
  replay:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.9-6.4"/><path d="M3.5 4v5h5"/></svg>'
};

/* ---------- theme ---------- */
export function applyTheme(){
  const t=store.s.theme||'light';
  document.documentElement.dataset.theme=t;
  const m=document.querySelector('meta[name=theme-color]');
  if(m)m.setAttribute('content',t==='dark'?'#060F22':'#0A1730');
}
export function toggleTheme(){store.s.theme=store.s.theme==='dark'?'light':'dark';store.save();applyTheme();}

/* ---------- misc ---------- */
export function download(name,text,type='text/plain'){
  const b=new Blob([text],{type:type+';charset=utf-8'});const u=URL.createObjectURL(b);
  const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
}
/* Moroccan Arabic month names (دجنبر، يوليوز، غشت) are not Fusha: build the date by hand */
const MONTHS_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const WEEKDAYS_AR=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
export const fmtDate=(d)=>{
  const x=new Date(d+'T12:00');
  if(isNaN(x))return '';
  return `${WEEKDAYS_AR[x.getDay()]}، ${x.getDate()} ${MONTHS_AR[x.getMonth()]}`;
};
