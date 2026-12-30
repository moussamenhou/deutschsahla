/* Almaniti — router + global behaviour */
import {store,applyTheme,toggleTheme,playText,loadAudioManifest,toast,ICON,esc} from './core.js';
import home from './pages/home.js';
import {learnIndex,levelPage} from './pages/learn.js';
import lessonPage from './pages/lesson.js';
import {dictPage,cardsPage} from './pages/study.js';
import {examIndex,examRun,examResult} from './pages/exam.js';
import {progressPage,planPage,placementPage,premiumPage,certPage,sourcesPage} from './pages/me.js';

applyTheme();
const app=document.getElementById('app');

const routes=[
  [/^\/?$/,home],
  [/^\/learn\/?$/,learnIndex],
  [/^\/learn\/([a-z0-9]+)\/?$/,levelPage],
  [/^\/lesson\/([a-z0-9-]+)\/?$/,lessonPage],
  [/^\/dict\/?$/,dictPage],
  [/^\/cards\/?$/,cardsPage],
  [/^\/exam\/?$/,examIndex],
  [/^\/exam\/([a-z0-9-]+)\/result\/?$/,examResult],
  [/^\/exam\/([a-z0-9-]+)\/?$/,examRun],
  [/^\/me\/?$/,progressPage],
  [/^\/plan\/?$/,planPage],
  [/^\/placement\/?$/,placementPage],
  [/^\/premium\/?$/,premiumPage],
  [/^\/cert\/([a-z0-9]+)\/?$/,certPage],
  [/^\/sources\/?$/,sourcesPage]
];

let currentCleanup=null;
export async function render(){
  const hash=location.hash.replace(/^#/,'')||'/';
  const path=hash.split('?')[0];
  let page=null,params=[];
  for(const [re,fn] of routes){const m=path.match(re);if(m){page=fn;params=m.slice(1);break;}}
  if(!page){page=home;params=[];}
  try{
    if(currentCleanup){try{currentCleanup()}catch(e){} currentCleanup=null;}
    window.scrollTo({top:0,behavior:'instant'});
    const out=await page(...params);
    const html=typeof out==='string'?out:out.html;
    app.innerHTML=html;
    app.classList.remove('fade-in');void app.offsetWidth;app.classList.add('fade-in');
    if(out&&out.mount)currentCleanup=await out.mount(app)||null;
    document.title=document.title;
  }catch(err){
    console.error(err);
    app.innerHTML=`<div class="page page-narrow" style="padding-top:3rem">
      <h1 class="h2">شي حاجة ما مشاتش مزيان</h1>
      <p class="small">ما قدرناش نحمّلو هاد الصفحة. تحقّق من الإنترنت وعاود.</p>
      <p class="tiny">${esc(String(err&&err.message||err))}</p>
      <a class="btn btn-navy" href="#/">ارجع للرئيسية</a></div>`;
  }
}

/* global click delegation */
document.addEventListener('click',async e=>{
  const say=e.target.closest('[data-say]');
  if(say){e.preventDefault();playText(say.dataset.say,say);return;}
  const th=e.target.closest('[data-theme-toggle]');
  if(th){toggleTheme();render();return;}
  const rev=e.target.closest('[data-reveal]');
  if(rev){const row=rev.closest('.demo-row');row.classList.toggle('open');rev.textContent=row.classList.contains('open')?'خفي':'الترجمة';return;}
  const ar=e.target.closest('[data-toggle-ar]');
  if(ar){const p=ar.closest('.dline')||ar.closest('[data-ar-block]');if(p)p.classList.toggle('show-ar');return;}
});

window.addEventListener('hashchange',render);
loadAudioManifest();
render();

/* service worker */
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
