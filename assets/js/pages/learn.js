import {ICON,esc,store,toast} from '../core.js';
import * as D from '../data.js';
import {shell,barRow} from '../ui.js';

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

export async function learnIndex(){
  const c=await D.course();
  const nl=nextLesson(c);
  const readyLv=c.levels.filter(l=>l.status==='ready');
  const all=levelDone(readyLv.map(l=>l.id),c.modules);
  const pct=all.total?Math.round(all.done/all.total*100):0;
  const readyMods=c.modules.filter(m=>m.status==='ready');
  const firstLv=readyLv[0]?readyLv[0].name:'';
  const lastLv=c.levels.length?c.levels[c.levels.length-1].name:'';
  return shell(`
  <div class="page">
    <div class="page-head">
      <div class="kicker">المسار</div>
      <h1 class="h2">من ${c.levels[0].name} حتى ${lastLv}</h1>
      <p class="lead" style="margin:0">اختر المستوى، ودخل للوحدات. كل درس فيه مفردات، قاعدة، حوار، وتمارين كتصحح راسها.</p>
    </div>

    <div class="hero-app">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div>
          <div class="ar-kicker" style="color:rgba(245,241,230,.55)">${all.done?'واصل من هنا':'ابدا من هنا'}</div>
          <div class="h3" style="color:#F7F4EC;margin-top:.2rem">${esc(nl.module.title)} · ${esc(nl.lesson.title)}</div>
        </div>
        <a class="btn btn-primary" href="#/lesson/${nl.lesson.id}">${all.done?'عاود الدرس':'افتح الدرس'} ${ICON.arrow}</a>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b>${all.done}/${all.total}</b><span>دروس مفتوحة</span></div>
        <div class="hero-stat"><b>${pct}%</b><span>من ${firstLv}${readyLv.length>1?' +':''}</span></div>
        <div class="hero-stat"><b>${store.s.xp}</b><span>نقطة</span></div>
        <div class="hero-stat"><b>${store.s.streak.count}</b><span>أيام متتالية</span></div>
      </div>
    </div>

    <div class="level-ladder" style="margin-top:1.4rem">
      ${c.levels.map(lv=>{
        const d=levelDone(lv.id,c.modules);
        const p=d.total?Math.round(d.done/d.total*100):0;
        return `<a class="level-card ${lv.status==='ready'?'ready':''}" href="#/learn/${lv.id}" style="display:flex">
          <div class="row-between"><div class="lvl">${lv.name}<em>${lv.status==='ready'?'مفتوح':'قريباً'}</em></div>
          ${lv.status==='ready'?`<span class="tag num">${p}%</span>`:`<span class="chip chip-soon">قيد التحضير</span>`}</div>
          <div class="h4">${esc(lv.title)}</div>
          <p class="small" style="margin:0">${esc(lv.desc)}</p>
          <div class="bar" style="margin-top:.4rem"><i style="width:${p}%"></i></div>
          <div class="lc-foot"><span class="tiny">${lv.lessons} درس · ${lv.hours} ساعة</span><span class="btn btn-sm btn-ghost">شوف</span></div>
        </a>`}).join('')}
    </div>

    ${readyLv.map(lv=>{
      const mods=readyMods.filter(m=>m.level===lv.id);
      return `<div style="margin-top:2rem">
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
  </div>`,{active:'learn'});
}

export async function levelPage(level){
  const c=await D.course();
  const lv=c.levels.find(x=>x.id===level);
  if(!lv)return shell(`<div class="page"><h1 class="h2">ما لقيناش هاد المستوى</h1><a class="btn btn-navy" href="#/learn">ارجع</a></div>`,{active:'learn'});
  const mods=c.modules.filter(m=>m.level===level);
  const d=levelDone(level,c.modules);
  const html=shell(`
  <div class="page">
    <div class="crumb"><a href="#/learn">المسار</a><span class="sep">/</span><span>${lv.name}</span></div>
    <div class="page-head">
      <div class="kicker">${lv.name} · ${lv.modules} وحدة</div>
      <h1 class="h2">${esc(lv.title)} — ${esc(lv.desc)}</h1>
      <div class="row" style="flex-wrap:wrap;gap:.4rem">
        <span class="chip">${lv.lessons} درس</span><span class="chip">${lv.hours} ساعة تقديرية</span>
        <span class="chip ${d.done===d.total&&d.total?'chip-ok':''}">${d.done}/${d.total} مكمل</span>
      </div>
    </div>
    ${lv.status!=='ready'?`<div class="soon-box" style="margin-bottom:1rem">
      <h3>${ICON.lock} هاد المستوى قيد التحضير</h3>
      <p>الوحدات والدروس مبنيين، ولكن المحتوى مازال ما كتبش. المستويات المفتوحة دابا: ${c.levels.filter(x=>x.status==='ready').map(x=>x.name).join(' · ')||'—'}.</p>
      ${c.levels.filter(x=>x.status==='ready').slice(0,1).map(x=>`<a class="btn btn-sm btn-primary" href="#/learn/${x.id}" style="margin-top:.6rem">دخل لـ ${x.name}</a>`).join('')}
    </div>`:''}
    <div class="module-list">
      ${mods.map(m=>m.status==='ready'?`<div class="module">
        <button class="module-head" data-acc>
          <span class="module-n num">${String(m.n).padStart(2,'0')}</span>
          <span style="min-width:0"><b>${esc(m.title)}</b><span class="de">${esc(m.titleDe)}</span></span>
          <span class="right"><span class="tiny num">${m.lessons.filter(l=>store.s.lessons[l.id]).length}/${m.lessons.length}</span>${ICON.chev}</span>
        </button>
        <div class="module-body" hidden>
          <p class="small" style="margin:.6rem 0">${esc(m.desc)}</p>
          ${m.lessons.map(l=>`<div class="lesson-row ${store.s.lessons[l.id]?'done':''}">
            <span class="st">${store.s.lessons[l.id]?'✓':''}</span>
            <span style="min-width:0"><b>${esc(l.title)}</b><small class="de">${esc(l.de)} · ${l.minutes} دقيقة</small></span>
            <a class="go" href="#/lesson/${l.id}">${store.s.lessons[l.id]?'عاود':'دخل'}</a>
          </div>`).join('')}
        </div>
      </div>`:`<div class="module"><div class="module-head">
        <span class="module-n num">${String(m.n).padStart(2,'0')}</span>
        <span style="min-width:0"><b>${esc(m.title)}</b><span class="de">${esc(m.titleDe)}</span></span>
        <span class="right"><span class="chip chip-soon">قريباً</span></span></div>
        <div class="module-body"><p class="small" style="margin:.6rem 0 .2rem">${esc(m.desc)}</p>
        <ul class="list-plain">${m.lessons.map(l=>`<li><span class="ic">·</span><span>${esc(l.title)} <span class="de tiny">${esc(l.de)}</span></span></li>`).join('')}</ul></div>
      </div>`).join('')}
    </div>
  </div>`,{active:'learn'});
  return {html,mount:(el)=>{
    el.querySelectorAll('[data-acc]').forEach(b=>b.addEventListener('click',()=>{
      const body=b.nextElementSibling;body.hidden=!body.hidden;
    }));
  }};
}
