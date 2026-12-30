import {ICON,esc,mix,store,toast} from '../core.js';
import * as D from '../data.js';
import {shell,barRow,skillStrip} from '../ui.js';

function levelDone(level,modules){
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

export async function learnIndex(landing){
  const c=await D.course();
  /* this site's own opening page: a visitor who has never seen the site needs to be
     told what it is and where to press before the dashboard of zeroes appears */
  const isLanding=landing==='home';
  const site=isLanding?await D.site():null;
  const wa=isLanding?`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}`:'';
  const NUM=isLanding?`+${site.whatsapp}`:'';
  const nl=nextLesson(c);
  const readyLv=c.levels.filter(l=>l.status==='ready');
  const all=levelDone(readyLv.map(l=>l.id),c.modules);
  const pct=all.total?Math.round(all.done/all.total*100):0;
  const readyMods=c.modules.filter(m=>m.status==='ready');
  const firstLv=readyLv[0]?readyLv[0].name:'';
  const lastLv=c.levels.length?c.levels[c.levels.length-1].name:'';
  /* built only on the opening page: a page that is not the opening one has no site object */
  const intro=!isLanding?'':`<div class="page-head">
      <div class="kicker">منهج telc · ${c.levels.length>1?`${c.levels[0].name} → ${lastLv}`:`${c.levels[0].name}`} · بالعربية</div>
      <h1 class="h2">${esc(site.tagline)}</h1>
      <p class="lead" style="margin:0">دروس مكتوبة كاملة، وقاموس، وبطاقات مفردات، وتمارين سمع — كل ذلك في مكان واحد، ويعمل على الهاتف حتى بلا إنترنت.</p>
      <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:var(--sp-5)">
        <a class="btn btn-primary" href="#/lesson/${nl.lesson.id}">ابدأ مجاناً الآن ${ICON.arrow}</a>
        <a class="btn btn-ghost" href="#/placement">اختبار تحديد المستوى</a>
      </div>
      <div class="small" style="display:flex;flex-wrap:wrap;gap:.4rem 1rem;margin-top:.9rem">
        <span>${ICON.check} بلا تسجيل</span><span>${ICON.check} بلا بطاقة بنكية</span><span>${ICON.check} كل المحتوى مفتوح الآن</span>
      </div>
      ${skillStrip({schreibenSoon:true,onLight:true})}
    </div>`;
  const head=`<div class="page-head">
      <div class="row-between"><div class="kicker">المسار</div><a class="chip" href="#/placement" style="text-decoration:none">اختبار تحديد المستوى</a></div>
      <h1 class="h2">${c.levels.length>1?`من ${c.levels[0].name} إلى ${lastLv}`:`مستوى ${c.levels[0].name} كامل`}</h1>
      <p class="lead" style="margin:0">اختر المستوى، وادخل إلى الوحدات. كل درس فيه مفردات، وقاعدة، وحوار، وتمارين تصحح نفسها.</p>
    </div>`;
  return shell(`
  <div class="page">
    ${isLanding?intro:head}

    <div class="hero-app">
      <div class="row-between" style="flex-wrap:wrap;gap:.8rem">
        <div style="min-width:0">
          <div class="ar-kicker" style="color:rgba(247,244,236,.5)">${all.done?'واصل من هنا':'ابدا من هنا'}</div>
          <div class="h3" style="color:#F8F6EF;margin-top:.25rem">${esc(nl.module.title)} · ${esc(nl.lesson.title)}</div>
        </div>
        <a class="btn btn-primary" href="#/lesson/${nl.lesson.id}">${all.done?'أعد الدرس':'افتح الدرس'} ${ICON.arrow}</a>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b>${all.done}/${all.total}</b><span>دروس مفتوحة</span></div>
        <div class="hero-stat"><b>${pct}%</b><span>${lastLv?`من ${firstLv} إلى ${lastLv}`:`من ${firstLv}`}</span></div>
        <div class="hero-stat"><b>${store.s.xp}</b><span>نقطة</span></div>
        <div class="hero-stat"><b>${store.s.streak.count}</b><span>أيام متتالية</span></div>
      </div>
    </div>

    <div class="level-ladder" style="margin-top:var(--sp-5)">
      ${c.levels.map(lv=>{
        const d=levelDone(lv.id,c.modules);
        const p=d.total?Math.round(d.done/d.total*100):0;
        return `<a class="level-card ${lv.status==='ready'?'ready':''}" href="#/learn/${lv.id}" style="display:flex">
          <div class="row-between"><div class="lvl">${lv.name}<em>${lv.status==='ready'?'مفتوح':'قريباً'}</em></div>
          ${lv.status==='ready'?`<span class="tag num">${p}%</span>`:`<span class="chip chip-soon">قيد التحضير</span>`}</div>
          <div class="h4">${esc(lv.title)}</div>
          <p class="small" style="margin:0">${esc(lv.desc)}</p>
          <div class="bar" style="margin-top:.5rem"><i style="width:${p}%"></i></div>
          <div class="lc-foot"><span class="tiny">${lv.lessons} درس · ${lv.hours} ساعة</span><span class="tiny" style="color:var(--ink);font-weight:700">شاهد ${ICON.arrow}</span></div>
        </a>`}).join('')}
    </div>

    ${readyLv.map(lv=>{
      const mods=readyMods.filter(m=>m.level===lv.id);
      return `<div style="margin-top:2.4rem">
        <div class="row-between"><h2 class="h3">وحدات ${lv.name}</h2><span class="chip">${mods.length} وحدة · ${mods.reduce((n,m)=>n+m.lessons.length,0)} درس</span></div>
        <div class="module-list">
          ${mods.map(m=>{
            const done=m.lessons.filter(l=>store.s.lessons[l.id]).length;
            return `<div class="module">
              <a class="module-head" href="#/lesson/${m.lessons[0].id}">
                <span class="module-n num">${String(m.n).padStart(2,'0')}</span>
                <span style="min-width:0"><b>${esc(m.title)}</b><span class="de">${esc(m.titleDe)}</span></span>
                <span class="right"><span class="tiny num">${done}/${m.lessons.length}</span><span class="chip ${done===m.lessons.length?'chip-ok':''}">${done===m.lessons.length?'كاملة':'دخل'}</span></span>
              </a>
            </div>`}).join('')}
        </div>
      </div>`}).join('')}
    ${isLanding?`<p class="foot-support">الموقع مجاني: بلا تسجيل، وبلا إعلانات، وكل المحتوى مفتوح. ومن أراد أن يدعمه كان شريكاً في نفعه وأجره — <a href="${wa}" target="_blank" rel="noopener">واتساب <bdi dir="ltr">${NUM}</bdi></a>.</p>`:''}
  </div>`,{active:'learn'});
}

export async function levelPage(level){
  const c=await D.course();
  const lv=c.levels.find(x=>x.id===level);
  if(!lv)return shell(`<div class="page"><h1 class="h2">لم نجد هذا المستوى</h1><a class="btn btn-navy" href="#/learn">ارجع</a></div>`,{active:'learn'});
  const mods=c.modules.filter(m=>m.level===level);
  const d=levelDone(level,c.modules);
  const pct=d.total?Math.round(d.done/d.total*100):0;
  const html=shell(`
  <div class="page">
    <div class="crumb"><a href="#/learn">المسار</a><span class="sep">/</span><span>${lv.name}</span></div>
    <div class="page-head">
      <div class="kicker">${mix(esc(`${lv.name} · ${lv.modules} وحدة`))}</div>
      <h1 class="h2">${esc(lv.title)} — ${esc(lv.desc)}</h1>
      <div class="row" style="flex-wrap:wrap;gap:.4rem">
        <span class="chip">${lv.lessons} درس</span><span class="chip">${lv.hours} ساعة تقديرية</span>
        <span class="chip ${d.done===d.total&&d.total?'chip-ok':''}">${d.done}/${d.total} مكمل</span>
        ${d.total?`<span class="chip chip-gold">${pct}%</span>`:''}
      </div>
    </div>
    ${lv.status!=='ready'?`<div class="soon-box" style="margin-bottom:var(--sp-5)">
      <h3>${ICON.lock} هذا المستوى قيد التحضير</h3>
      <p>الوحدات والدروس مبنية، لكن المحتوى لم يُكتب بعد. والمستويات المفتوحة الآن: ${c.levels.filter(x=>x.status==='ready').map(x=>x.name).join(' · ')||'—'}.</p>
      ${c.levels.filter(x=>x.status==='ready').slice(0,1).map(x=>`<a class="btn btn-sm btn-primary" href="#/learn/${x.id}" style="margin-top:.7rem">دخل لـ ${x.name}</a>`).join('')}
    </div>`:''}
    <div class="module-list">
      ${mods.map(m=>{
        const done=m.lessons.filter(l=>store.s.lessons[l.id]).length;
        return m.status==='ready'?`<div class="module">
        <button class="module-head" data-acc aria-expanded="false">
          <span class="module-n num">${String(m.n).padStart(2,'0')}</span>
          <span style="min-width:0"><b>${esc(m.title)}</b><span class="de">${esc(m.titleDe)}</span></span>
          <span class="right"><span class="tiny num">${done}/${m.lessons.length}</span>${ICON.chev}</span>
        </button>
        <div class="module-body" hidden>
          <p class="small" style="margin:.7rem 0">${esc(m.desc)}</p>
          ${m.lessons.map(l=>`<div class="lesson-row ${store.s.lessons[l.id]?'done':''}">
            <span class="st">${store.s.lessons[l.id]?ICON.check:''}</span>
            <span style="min-width:0"><b>${esc(l.title)}</b><small class="de">${esc(l.de)} · ${l.minutes} دقيقة</small></span>
            <a class="go" href="#/lesson/${l.id}">${store.s.lessons[l.id]?'أعد':'ادخل'}</a>
          </div>`).join('')}
        </div>
      </div>`:`<div class="module"><div class="module-head">
        <span class="module-n num">${String(m.n).padStart(2,'0')}</span>
        <span style="min-width:0"><b>${esc(m.title)}</b><span class="de">${esc(m.titleDe)}</span></span>
        <span class="right"><span class="chip chip-soon">قريباً</span></span></div>
        <div class="module-body"><p class="small" style="margin:.7rem 0 .2rem">${esc(m.desc)}</p>
        <ul class="list-plain">${m.lessons.map(l=>`<li><span class="ic">·</span><span>${esc(l.title)} <span class="de tiny">${esc(l.de)}</span></span></li>`).join('')}</ul></div>
      </div>`}).join('')}
    </div>
  </div>`,{active:'learn'});
  return {html,mount:(el)=>{
    const heads=[...el.querySelectorAll('[data-acc]')];
    const open=(b,on)=>{const body=b.nextElementSibling;body.hidden=!on;b.setAttribute('aria-expanded',on?'true':'false');};
    heads.forEach(b=>b.addEventListener('click',()=>open(b,b.getAttribute('aria-expanded')!=='true')));
    /* open the module the reader is actually on */
    let target=null;
    for(const b of heads){
      const rows=[...b.nextElementSibling.querySelectorAll('.lesson-row')];
      if(rows.some(r=>!r.classList.contains('done'))){target=b;break;}
    }
    if(!target&&heads.length)target=heads[0];
    if(target)open(target,true);
  }};
}
