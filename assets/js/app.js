/* DeutschSahla — router + global behaviour.
   Every page is fetched when its route is opened, never before: the first screen used to
   carry the whole app (forty-odd modules) before it could paint anything. The map below is
   the only place that knows which file a route lives in. */
import {store,applyTheme,toggleTheme,playText,loadAudioManifest,toast,ICON,esc,startClock,noteActivity} from './core.js';
import {setLang,getLang,getSite,idLang} from './data.js';
import {applyMeta} from './meta.js';
import {syncChannelFloat} from './wafloat.js';
import {shell} from './ui.js';
import {isPremiumConfigured} from './premium.js';

const P={
  home:      ()=>import('./pages/home.js').then(m=>m.default),
  learnIndex:()=>import('./pages/learn.js').then(m=>m.learnIndex),
  levelPage: ()=>import('./pages/learn.js').then(m=>m.levelPage),
  lessonPage:()=>import('./pages/lesson.js').then(m=>m.default),
  quickPage: ()=>import('./pages/quick.js').then(m=>m.default),
  restorePage:()=>import('./pages/restore.js').then(m=>m.default),
  translatePage:()=>import('./pages/translate.js').then(m=>m.default),
  mistakesPage:()=>import('./pages/translate.js').then(m=>m.mistakesPage),
  dictQuiz:  ()=>import('./pages/study.js').then(m=>m.dictQuiz),
  matchPage: ()=>import('./pages/match.js').then(m=>m.default),
  dictPage:  ()=>import('./pages/study.js').then(m=>m.dictPage),
  cardsHub:  ()=>import('./pages/cards.js').then(m=>m.cardsHub),
  reviewPage:()=>import('./pages/cards.js').then(m=>m.reviewPage),
  vocabProgress:()=>import('./pages/cards.js').then(m=>m.vocabProgress),
  trainerIndex:()=>import('./pages/trainer.js').then(m=>m.trainerIndex),
  trainerResult:()=>import('./pages/trainer.js').then(m=>m.trainerResult),
  trainerRun:()=>import('./pages/trainer.js').then(m=>m.trainerRun),
  trainerLevel:()=>import('./pages/trainer.js').then(m=>m.trainerLevel),
  gamesIndex:()=>import('./pages/games.js').then(m=>m.gamesIndex),
  playPage:  ()=>import('./pages/games.js').then(m=>m.playPage),
  listenIndex:()=>import('./pages/listen.js').then(m=>m.listenIndex),
  dictatePage:()=>import('./pages/listen.js').then(m=>m.dictatePage),
  earPage:   ()=>import('./pages/listen.js').then(m=>m.earPage),
  listenResult:()=>import('./pages/listen.js').then(m=>m.listenResult),
  readShelf: ()=>import('./pages/read.js').then(m=>m.readShelf),
  readText:  ()=>import('./pages/read.js').then(m=>m.readText),
  writeShelf:()=>import('./pages/write.js').then(m=>m.writeShelf),
  morePage:  ()=>import('./pages/more.js').then(m=>m.morePage),
  contactPage:()=>import('./pages/contact.js').then(m=>m.contactPage),
  downloadPage:()=>import('./pages/download.js').then(m=>m.downloadPage),
  storiesShelf:()=>import('./pages/stories.js').then(m=>m.storiesShelf),
  storyPage: ()=>import('./pages/stories.js').then(m=>m.storyPage),
  watchShelf:()=>import('./pages/watch.js').then(m=>m.watchShelf),
  watchPage: ()=>import('./pages/watch.js').then(m=>m.watchPage),
  checkPage: ()=>import('./pages/check.js').then(m=>m.checkPage),
  examIndex: ()=>import('./pages/exam.js').then(m=>m.examIndex),
  examResult:()=>import('./pages/exam.js').then(m=>m.examResult),
  examRun:   ()=>import('./pages/exam.js').then(m=>m.examRun),
  workHub:   ()=>import('./pages/work.js').then(m=>m.workHub),
  workAusbildung:()=>import('./pages/work.js').then(m=>m.workAusbildung),
  workWege:  ()=>import('./pages/work.js').then(m=>m.workWege),
  workFirmen:()=>import('./pages/work.js').then(m=>m.workFirmen),
  workLeben: ()=>import('./pages/work.js').then(m=>m.workLeben),
  workAraa2: ()=>import('./pages/work.js').then(m=>m.workAraa2),
  progressPage:()=>import('./pages/me.js').then(m=>m.progressPage),
  speakIndex:()=>import('./pages/speak.js').then(m=>m.speakIndex),
  speakRun:  ()=>import('./pages/speak.js').then(m=>m.speakRun),
  speakLesson:()=>import('./pages/speak.js').then(m=>m.speakLesson),
  planPage:  ()=>import('./pages/me.js').then(m=>m.planPage),
  placementPage:()=>import('./pages/me.js').then(m=>m.placementPage),
  premiumPage:()=>import('./pages/me.js').then(m=>m.premiumPage),
  certPage:  ()=>import('./pages/me.js').then(m=>m.certPage),
  sourcesPage:()=>import('./pages/me.js').then(m=>m.sourcesPage)
};

/* a shell cached before the three-site split boots without ALMANITI_SITE and then
   runs today's assets underneath yesterday's document. Under /almaniti/ that is a
   stale shell by definition: drop the worker and its caches, reload once. */
if(!window.ALMANITI_SITE && /\/almaniti\//.test(location.pathname) && !sessionStorage.getItem('almaniti.healed')){
  sessionStorage.setItem('almaniti.healed','1');
  (async()=>{
    try{
      if('serviceWorker' in navigator){
        const rs=await navigator.serviceWorker.getRegistrations();
        await Promise.all(rs.map(r=>r.unregister()));
      }
      const ks=await caches.keys();
      await Promise.all(ks.map(k=>caches.delete(k)));
    }catch(e){}
    location.replace(location.pathname+'?h='+Date.now()+location.hash);
  })();
}

/* the site moved from /almaniti/ to /deutschsahla/. A worker registered under the old
   path can never update (its script is gone from the server) and would keep answering
   navigations with yesterday's shell, so the new site retires it. The caches stay: the
   cache names did not change, so everything the learner already downloaded still counts. */
if('serviceWorker' in navigator && /\/deutschsahla\//.test(location.pathname)){
  navigator.serviceWorker.getRegistrations()
    .then(rs=>rs.filter(r=>/\/almaniti\//.test(r.scope)).forEach(r=>r.unregister().catch(()=>{})))
    .catch(()=>{});
}

document.documentElement.classList.add('anim');
applyTheme();
/* real time-on-task, counted only while the learner is actually here */
noteActivity();startClock();
const app=document.getElementById('app');

/* an address that matches no route is a wrong link, not the home page: say so and
   offer the two places a visitor actually wants, instead of silently rendering home */
const notFound=()=>shell(`<div class="page page-narrow">
  <div class="page-head"><div class="kicker">404</div><h1 class="h2">الصفحة غير موجودة</h1>
    <p class="lead" style="margin:0">الرابط الذي فتحته لا يطابق صفحة في هذا الموقع. ربما تغيّر الرابط أو فيه خطأ مطبعي.</p></div>
  <div class="row" style="gap:.5rem;flex-wrap:wrap">
    <a class="btn btn-navy" href="#/">الرئيسية</a>
    <a class="btn btn-ghost" href="#/learn">المسار والدروس</a>
    <a class="btn btn-ghost" href="#/dict">القاموس</a>
  </div>
</div>`,{active:''});

const routes=[
  [/^\/?$/,'home'],
  [/^\/learn\/?$/,'learnIndex'],
  [/^\/learn\/([a-z0-9-]+)\/?$/,'levelPage'],
  [/^\/lesson\/([a-z0-9-]+)\/?$/,'lessonPage'],
  [/^\/quick\/([a-z0-9-]+)\/?$/,'quickPage'],
  [/^\/restore\/([A-Za-z0-9_-]+)\/?$/,'restorePage'],
  [/^\/translate\/([a-z0-9-]+)\/?$/,'translatePage'],
  [/^\/mistakes\/?$/,'mistakesPage'],
  [/^\/dict\/quiz\/?$/,'dictQuiz'],
  [/^\/match\/?$/,'matchPage'],
  [/^\/dict\/?$/,'dictPage'],
  [/^\/cards\/?$/,'cardsHub'],
  [/^\/cards\/review\/?$/,'reviewPage'],
  [/^\/cards\/progress\/?$/,'vocabProgress'],
  [/^\/trainer\/?$/,'trainerIndex'],
  [/^\/trainer\/([a-z0-9]+)\/([a-z0-9-]+)\/result\/?$/,'trainerResult'],
  [/^\/trainer\/([a-z0-9]+)\/([a-z0-9-]+)\/?$/,'trainerRun'],
  [/^\/trainer\/([a-z0-9]+)\/?$/,'trainerLevel'],
  [/^\/play\/?$/,'gamesIndex'],
  [/^\/play\/([a-z]+)\/?$/,'playPage'],
  [/^\/listen\/?$/,'listenIndex'],
  [/^\/listen\/dictate\/?$/,'dictatePage'],
  [/^\/listen\/ear\/?$/,'earPage'],
  [/^\/listen\/result\/?$/,'listenResult'],
  [/^\/read\/?$/,'readShelf'],
  [/^\/read\/([a-z0-9-]+)\/?$/,'readText'],
  [/^\/write\/?$/,'writeShelf'],
  [/^\/more\/?$/,'morePage'],
  [/^\/contact\/?$/,'contactPage'],
  [/^\/download\/?$/,'downloadPage'],
  [/^\/stories\/?$/,'storiesShelf'],
  [/^\/stories\/([a-z0-9-]+)\/?$/,'storyPage'],
  [/^\/watch\/?$/,'watchShelf'],
  [/^\/watch\/([a-z0-9-]+)\/?$/,'watchPage'],
  [/^\/check\/?$/,'checkPage'],
  [/^\/exam\/?$/,'examIndex'],
  [/^\/exam\/([a-z0-9-]+)\/result\/?$/,'examResult'],
  [/^\/exam\/([a-z0-9-]+)\/?$/,'examRun'],
  [/^\/work\/?$/,'workHub'],
  [/^\/work\/ausbildung\/?$/,'workAusbildung'],
  [/^\/work\/wege\/?$/,'workWege'],
  [/^\/work\/firmen\/?$/,'workFirmen'],
  [/^\/work\/leben\/?$/,'workLeben'],
  [/^\/work\/araa2\/?$/,'workAraa2'],
  [/^\/me\/?$/,'progressPage'],
  [/^\/speak\/?$/,'speakIndex'],
  [/^\/speak\/run\/?$/,'speakRun'],
  [/^\/speak\/lesson\/([a-z0-9-]+)\/?$/,'speakLesson'],
  [/^\/plan\/?$/,'planPage'],
  [/^\/placement\/?$/,'placementPage'],
  [/^\/premium\/?$/,'premiumPage'],
  [/^\/cert\/([a-z0-9]+)\/?$/,'certPage'],
  [/^\/sources\/?$/,'sourcesPage']
];

let currentCleanup=null;
let revealIO=null;

/* reveal-on-scroll: content fades up once, then stays. Elements above the
   fold are released immediately so nothing is ever hidden behind a missing
   observer. */
function watchReveals(root){
  const items=root.querySelectorAll('.rv');
  if(!items.length)return;
  if(!('IntersectionObserver' in window)){items.forEach(e=>e.classList.add('in'));return;}
  if(revealIO)revealIO.disconnect();
  revealIO=new IntersectionObserver((ents)=>{
    for(const en of ents){if(en.isIntersecting){en.target.classList.add('in');revealIO.unobserve(en.target);}}
  },{rootMargin:'0px 0px -6% 0px',threshold:.06});
  items.forEach(e=>revealIO.observe(e));
}

function syncScroll(){
  const y=window.scrollY||document.documentElement.scrollTop||0;
  const tb=document.querySelector('.topbar');
  if(tb)tb.classList.toggle('is-scrolled',y>4);
  const wf=document.querySelector('.wa-float');
  if(wf)wf.classList.toggle('is-scrolled',y>4);
  const lp=document.querySelector('.lp-nav');
  if(lp)lp.classList.toggle('is-scrolled',y>28);
}

function syncLang(path){
  if(getSite())return;                       /* a site is locked to its own language */
  if(/^\/check/.test(path)||/en-/.test(path))setLang('en');
  else if(/fr-/.test(path))setLang('fr');
  else if(/\/(a1|a2|b1|b2|c1)(-|\/|$)/.test(path))setLang('de');
}
export async function render(){
  const hash=location.hash.replace(/^#/,'')||'/';
  let path=hash.split('?')[0];
  /* the channel pill belongs to the home page and nowhere else: leaving home it
     blows apart, arriving home it comes together out of dust. It lives outside
     #app, so the route change never cuts its animation short. */
  syncChannelFloat(path==='/'||path==='');
  syncLang(path);
  applyMeta(path);
  /* a site serves one language only: a level or lesson that belongs to another
     language is refused here, in Arabic, instead of quietly loading German data. */
  const site=getSite();
  if(site){
    const m=path.match(/^\/(?:learn|lesson)\/([a-z0-9-]+)/);
    const wrongId=m&&idLang(m[1])!==site;
    const wrongRoute=site!=='en'&&/^\/check/.test(path);
    if(wrongId||wrongRoute){
      app.innerHTML=`<div class="page page-narrow" style="padding-top:3rem">
        <h1 class="h2">هذا المحتوى ليس في هذا الموقع</h1>
        <p class="small">كل لغة لها موقعها المستقل. هذا الموقع مخصص للغة واحدة فقط، والمحتوى المطلوب ينتمي إلى لغة أخرى.</p>
        <a class="btn btn-navy" href="#/learn">إلى دروس هذا الموقع</a></div>`;
      return;
    }
  }
  /* a site without a landing of its own opens on its path page, and that page then
     has to say what the site is before it shows a dashboard of zeroes */
  let landingIntro=false;
  if(getLang()!=='de'&&path==='/'){path='/learn';landingIntro=true;}
  let pageName=null,params=[];
  for(const [re,name] of routes){const m=path.match(re);if(m){pageName=name;params=m.slice(1);break;}}
  if(!pageName){pageName='notFound';params=[];}
  else if(landingIntro&&pageName==='learnIndex')params=['home'];
  try{
    if(currentCleanup){try{currentCleanup()}catch(e){} currentCleanup=null;}
    window.scrollTo({top:0,behavior:'instant'});
    /* the page's own module, fetched now */
    const page=pageName==='notFound'?notFound:await P[pageName]();
    const out=await page(...params);
    const html=typeof out==='string'?out:out.html;
    app.innerHTML=html;
    app.classList.remove('fade-in');void app.offsetWidth;app.classList.add('fade-in');
    /* the class is applied right here, so the cleanup belongs here too: a guard on
       a fixed timer can fire before a slow render and never look at it again */
    const unstick=()=>{app.classList.remove('fade-in');app.style.removeProperty('animation');};
    app.addEventListener('animationend',unstick,{once:true});
    setTimeout(unstick,500);
    /* the home hero and stats strip animate for .85s and .9s+.2s; strip their
       animation after that render, leaving the classes that carry the layout */
    setTimeout(()=>{document.querySelectorAll('.hero-in>*,.stats-strip').forEach(el=>{el.style.setProperty('animation','none','important')});},1300);
    if(out&&out.mount)currentCleanup=await out.mount(app)||null;
    /* the first real screen is on the glass: the splash may go now */
    try{if(!window.__almanitiReady){window.__almanitiReady=true;window.dispatchEvent(new CustomEvent('almaniti:ready'));}}catch(e){}
    syncScroll();
    watchReveals(app);
  }catch(err){
    console.error(err);
    if(err&&err.code==='PREMIUM_REQUIRED'&&isPremiumConfigured()){
      app.innerHTML=`<div class="page page-narrow" style="padding-top:3rem">
        <div class="kicker">DeutschSahla Premium</div>
        <h1 class="h2">هذا المحتوى ضمن العضوية الكاملة</h1>
        <p class="small">ابدأ بعينة A1 المجانية، أو سجّل الدخول إذا كانت لديك عضوية Premium.</p>
        <a class="btn btn-primary" href="#/premium">تفاصيل العضوية وتسجيل الدخول</a></div>`;
      return;
    }
    /* a file this site does not carry is not a connection problem, and must not be
       reported as one: the learner would go and check their wifi for our gap. */
    if(err&&err.status===404){
      app.innerHTML=`<div class="page page-narrow" style="padding-top:3rem">
        <h1 class="h2">هذا القسم غير متوفر في هذا الموقع بعد</h1>
        <p class="small">هذا الموقع لا يحتوي بعد على مواد هذا القسم الخاصة بلغته. وما هو موجود يعمل عادياً.</p>
        <a class="btn btn-navy" href="#/learn">إلى الدروس</a></div>`;
      return;
    }
    app.innerHTML=`<div class="page page-narrow" style="padding-top:3rem">
      <h1 class="h2">تعذّر تحميل هذه الصفحة</h1>
      <p class="small">لم نتمكن من تحميل هذه الصفحة. تحقّق من اتصالك بالإنترنت ثم أعد المحاولة.</p>
      <p class="tiny">${esc(String(err&&err.message||err))}</p>
      <a class="btn btn-navy" href="#/">ارجع للرئيسية</a></div>`;
  }
}

/* global click delegation */
document.addEventListener('click',async e=>{
  const jump=e.target.closest('[data-scroll]');
  if(jump){
    const t=document.querySelector(jump.dataset.scroll);
    if(t){e.preventDefault();t.scrollIntoView({behavior:'smooth',block:'start'});}
    return;
  }
  const say=e.target.closest('[data-say]');
  if(say){e.preventDefault();playText(say.dataset.say,say);return;}
  const lg=e.target.closest('[data-lang]');
  if(lg){e.preventDefault();setLang(lg.dataset.lang);if(location.hash==='#/learn'||location.hash==='#/'){render();}else{location.hash='#/learn';}return;}
  const th=e.target.closest('[data-theme-toggle]');
  if(th){
    /* The theme is one attribute on <html>, and the only thing drawn from it is this
       button's own icon — so repaint the icon and stop there. Re-rendering the route
       here re-mounted the page under the learner: a matching round lost its board and
       its score, an ordering round restarted with a new sentence, and an exam would
       have gone back to question one. */
    toggleTheme();
    const dark=document.documentElement.dataset.theme==='dark';
    th.innerHTML=dark?ICON.sun:ICON.moon;
    th.setAttribute('aria-label',dark?'الوضع النهاري':'الوضع الليلي');
    th.setAttribute('aria-pressed',String(dark));
    return;
  }
  /* scoped to the home page's demo rows on purpose: a bare [data-reveal] on the document
     catches every future control that happens to use the same name, and one of them
     (the «أرني الجواب» button in a lesson) threw on every press because it has no
     .demo-row above it. Ask for the row first, then the button inside it. */
  const rev=e.target.closest('.demo-row [data-reveal]');
  if(rev){const row=rev.closest('.demo-row');if(!row)return;row.classList.toggle('open');rev.textContent=row.classList.contains('open')?'إخفاء':'الترجمة';return;}
  const ar=e.target.closest('[data-toggle-ar]');
  if(ar){
    /* The button sits in .dialog-bar, outside every .dline, and the rule that hides a
       translation is `.dline.show-ar .ar` — so the class has to land on the lines, and
       the block has to be findable even from a bar that is a sibling of it. Without
       both, this control exists and does nothing, with no error and no trace. */
    const box=ar.closest('.dline')||ar.closest('[data-ar-block]')
      ||(ar.closest('section')||document).querySelector('.dialog[data-ar-block]');
    if(box){const lines=[...box.querySelectorAll('.dline')];
      const hide=lines.length?lines.some(d=>d.classList.contains('show-ar')):!box.classList.contains('show-ar');
      if(lines.length)lines.forEach(d=>d.classList.toggle('show-ar',!hide));
      else box.classList.toggle('show-ar');
      if(ar.hasAttribute('data-toggle-ar')&&lines.length)ar.textContent=hide?'أظهر الترجمة':'خفي الترجمة';
    }
    return;}
});

window.addEventListener('scroll',syncScroll,{passive:true});
window.addEventListener('hashchange',render);
loadAudioManifest();
render();
/* the use counters: after the first screen is on the glass, never in front of it, and
   never a hard dependency of the app shell — a counter is not worth breaking a cold
   offline start over, so it is fetched when it is needed and its absence is silent */
import('./metrics.js').then(m=>m.opened()).catch(()=>{});

/* an entrance animation that never starts leaves the page at opacity 0, and the
   learner sees a blank page with the right title. Nothing may stay invisible. */
function revealStuck(){
  /* backstop only: the real cleanup is per render, where .fade-in is applied */
  document.querySelectorAll('.fade-in,.hero-in>*,.stats-strip,.rv').forEach(el=>{
    if(parseFloat(getComputedStyle(el).opacity)===0)el.style.setProperty('animation','none','important');
  });
}
setTimeout(revealStuck,700);
setTimeout(revealStuck,2500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(revealStuck,300);});

/* service worker */
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('../sw.js',{updateViaCache:'none'}).catch(()=>{}));
}
