
/* DeutschSahla — router + global behaviour */
import {store,applyTheme,toggleTheme,playText,loadAudioManifest,toast,ICON,esc,startClock,noteActivity} from './core.js';
import home from './pages/home.js';
import {learnIndex,levelPage} from './pages/learn.js';
import lessonPage from './pages/lesson.js';
import {dictPage,dictQuiz} from './pages/study.js';
import {cardsHub,reviewPage,vocabProgress} from './pages/cards.js';
import {trainerIndex,trainerLevel,trainerRun,trainerResult} from './pages/trainer.js';
import {gamesIndex,playPage} from './pages/games.js';
import {listenIndex,dictatePage,earPage,listenResult} from './pages/listen.js';
import {storiesShelf,storyPage} from './pages/stories.js';
import {checkPage} from './pages/check.js';
import {setLang,getLang,getSite,idLang} from './data.js';
import {applyMeta} from './meta.js';
import {examIndex,examRun,examResult} from './pages/exam.js';
import {progressPage,planPage,placementPage,premiumPage,certPage,sourcesPage} from './pages/me.js';
import {readShelf,readText} from './pages/read.js';
import {writeShelf} from './pages/write.js';
import {morePage} from './pages/more.js';
import {contactPage} from './pages/contact.js';
import {syncChannelFloat} from './wafloat.js';
import {workHub,workAusbildung,workWege,workFirmen,workLeben,workAraa2} from './pages/work.js';
import {downloadPage} from './pages/download.js';
import {speakIndex,speakRun,speakLesson} from './pages/speak.js';
import {watchPage,watchShelf} from './pages/watch.js';
import translatePage,{mistakesPage} from './pages/translate.js';
import matchPage from './pages/match.js';
import {shell} from './ui.js';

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
  [/^\/?$/,home],
  [/^\/learn\/?$/,learnIndex],
  [/^\/learn\/([a-z0-9-]+)\/?$/,levelPage],
  [/^\/lesson\/([a-z0-9-]+)\/?$/,lessonPage],
  [/^\/translate\/([a-z0-9-]+)\/?$/,translatePage],
  [/^\/mistakes\/?$/,mistakesPage],
  [/^\/dict\/quiz\/?$/,dictQuiz],
  [/^\/match\/?$/,matchPage],
  [/^\/dict\/?$/,dictPage],
  [/^\/cards\/?$/,cardsHub],
  [/^\/cards\/review\/?$/,reviewPage],
  [/^\/cards\/progress\/?$/,vocabProgress],
  [/^\/trainer\/?$/,trainerIndex],
  [/^\/trainer\/([a-z0-9]+)\/([a-z0-9-]+)\/result\/?$/,trainerResult],
  [/^\/trainer\/([a-z0-9]+)\/([a-z0-9-]+)\/?$/,trainerRun],
  [/^\/trainer\/([a-z0-9]+)\/?$/,trainerLevel],
  [/^\/play\/?$/,gamesIndex],
  [/^\/play\/([a-z]+)\/?$/,playPage],
  [/^\/listen\/?$/,listenIndex],
  [/^\/listen\/dictate\/?$/,dictatePage],
  [/^\/listen\/ear\/?$/,earPage],
  [/^\/listen\/result\/?$/,listenResult],
  [/^\/read\/?$/,readShelf],
  [/^\/read\/([a-z0-9-]+)\/?$/,readText],
  [/^\/write\/?$/,writeShelf],
  [/^\/more\/?$/,morePage],
  [/^\/contact\/?$/,contactPage],
  [/^\/download\/?$/,downloadPage],
  [/^\/stories\/?$/,storiesShelf],
  [/^\/stories\/([a-z0-9-]+)\/?$/,storyPage],
  [/^\/watch\/?$/,watchShelf],
  [/^\/watch\/([a-z0-9-]+)\/?$/,watchPage],
  [/^\/check\/?$/,checkPage],
  [/^\/exam\/?$/,examIndex],
  [/^\/exam\/([a-z0-9-]+)\/result\/?$/,examResult],
  [/^\/exam\/([a-z0-9-]+)\/?$/,examRun],
  [/^\/work\/?$/,workHub],
  [/^\/work\/ausbildung\/?$/,workAusbildung],
  [/^\/work\/wege\/?$/,workWege],
  [/^\/work\/firmen\/?$/,workFirmen],
  [/^\/work\/leben\/?$/,workLeben],
  [/^\/work\/araa2\/?$/,workAraa2],
  [/^\/me\/?$/,progressPage],
  [/^\/speak\/?$/,speakIndex],
  [/^\/speak\/run\/?$/,speakRun],
  [/^\/speak\/lesson\/([a-z0-9-]+)\/?$/,speakLesson],
  [/^\/plan\/?$/,planPage],
  [/^\/placement\/?$/,placementPage],
  [/^\/premium\/?$/,premiumPage],
  [/^\/cert\/([a-z0-9]+)\/?$/,certPage],
  [/^\/sources\/?$/,sourcesPage]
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
  let page=null,params=[];
  for(const [re,fn] of routes){const m=path.match(re);if(m){page=fn;params=m.slice(1);break;}}
  if(!page){page=notFound;params=[];}
  else if(landingIntro&&page===learnIndex)params=['home'];
  try{
    if(currentCleanup){try{currentCleanup()}catch(e){} currentCleanup=null;}
    window.scrollTo({top:0,behavior:'instant'});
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
  if(th){toggleTheme();render();return;}
  const rev=e.target.closest('[data-reveal]');
  if(rev){const row=rev.closest('.demo-row');row.classList.toggle('open');rev.textContent=row.classList.contains('open')?'إخفاء':'الترجمة';return;}
  const ar=e.target.closest('[data-toggle-ar]');
  if(ar){const p=ar.closest('.dline')||ar.closest('[data-ar-block]');if(p)p.classList.toggle('show-ar');return;}
});

window.addEventListener('scroll',syncScroll,{passive:true});
window.addEventListener('hashchange',render);
loadAudioManifest();
render();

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
