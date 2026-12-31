/* DeutschSahla — الترجمة: من العربية إلى لغة الموقع، بجمل من حوار الدرس نفسه.
   التصحيح مطابقة مع الجملة كما كُتبت في الدرس (بعد تجاهل التشكيل وعلامات الوقف
   وحالة الأحرف)، وليس حكماً على صياغة حرة: لهذا يُعرض الجواب الصحيح دائماً. */
import {ICON,esc,store,toast,addXp, arN} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {langAr, langIn} from '../data.js';

const norm=s=>String(s||'').toLowerCase()
  .replace(/ß/g,'ss').replace(/[.,!?;:„“"'’()\-–—]/g,' ')
  .replace(/\s+/g,' ').trim();

function saveMistake(key,item){
  store.s.mistakes=store.s.mistakes||{};
  store.s.mistakes[key]={de:item.de,ar:item.ar,at:new Date().toLocaleDateString('sv-SE'),src:item.src||''};
  store.save();
}

export default async function translatePage(lessonId){
  const c=await D.course();
  const mod=c.modules.find(m=>m.lessons.some(l=>l.id===lessonId));
  const les=mod?mod.lessons.find(l=>l.id===lessonId):null;
  if(!les){
    return shell(`<div class="page page-narrow"><div class="page-head"><div class="kicker">ترجمة</div>
      <h1 class="h2">لم نجد هذا الدرس</h1><p class="lead">الرابط لا يطابق درساً في هذا الموقع.</p></div>
      <a class="btn btn-navy" href="#/learn">إلى المسار</a></div>`,{active:'learn'});
  }
  /* lesson files are per module: a1-m01-l1 lives in lessons/a1-m01.json */
  const moduleId=(les.id.match(/^(.+)-l\d+$/)||[])[1]||les.id;
  const pack=await D.lessons(moduleId);
  const one=(pack.lessons||[]).find(l=>l.id===les.id)||(pack.lessons||[])[0];
  if(!one)return shell(`<div class="page page-narrow"><h1 class="h2">لم نجد حوار هذا الدرس</h1></div>`,{active:'learn'});
  const lines=(one.dialog||[]).filter(x=>x&&x.de&&x.ar).map((x,i)=>({...x,i,src:lessonId}));
  const html=shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/learn">المسار</a><span class="sep">/</span>
      <a href="#/lesson/${esc(lessonId)}">${esc(les.title)}</a><span class="sep">/</span><span>ترجمة</span></div>
    <div class="page-head"><div class="kicker">ترجمة</div>
      <h1 class="h2">اكتب ${langAr()}</h1>
      <p class="lead" style="margin:0">${lines.length} ${arN(lines.length,'sentence')} من حوار «${esc(les.title)}». تُقبل الجملة إذا طابقت ما في الدرس، مع تجاهل الأحرف الكبيرة وعلامات الوقف. والجواب الصحيح يظهر دائماً بعد المحاولة.</p></div>
    <div id="tr-list"></div>
  </div>`,{active:'learn'});
  return {html,mount:(el)=>{
    const box=el.querySelector('#tr-list');
    let done=0,right=0;
    const draw=()=>{
      box.innerHTML=lines.map((ln,i)=>`<div class="card card-pad" style="margin-top:.8rem" data-row="${i}">
        <div class="row-between"><span class="tiny num">${i+1}/${lines.length}</span>${ln.who?`<span class="chip">${esc(ln.who)}</span>`:''}</div>
        <div class="h4" style="margin:.4rem 0 .1rem">${esc(ln.ar)}</div>
        <div class="row" style="gap:.4rem;margin-top:.5rem;flex-wrap:wrap">
          <input class="input" dir="ltr" data-in="${i}" placeholder="اكتب الجملة ${langIn()}…" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1 1 12rem">
          <button class="btn btn-primary btn-sm" data-check="${i}">تحقّق</button>
        </div>
        <div class="small" data-fb="${i}" style="margin-top:.4rem" hidden></div>
      </div>`).join('');
      box.querySelectorAll('[data-check]').forEach(b=>b.addEventListener('click',()=>check(+b.dataset.check)));
      box.querySelectorAll('[data-in]').forEach(inp=>inp.addEventListener('keydown',e=>{if(e.key==='Enter')check(+inp.dataset.in);}));
    };
    const check=(i)=>{
      const ln=lines[i];
      const inp=box.querySelector(`[data-in="${i}"]`);
      const fb=box.querySelector(`[data-fb="${i}"]`);
      if(!inp||!fb||fb.dataset.done==='1')return;
      const ok=norm(inp.value)===norm(ln.de);
      fb.hidden=false;fb.dataset.done='1';inp.disabled=true;
      const btn=box.querySelector(`[data-check="${i}"]`);if(btn)btn.disabled=true;
      done++;if(ok)right++;else saveMistake(norm(ln.de),ln,inp.value);
      fb.innerHTML=ok
        ? `<b style="color:var(--gold)">صحيح.</b> <span class="de">${esc(ln.de)}</span>`
        : `الجواب في الدرس: <span class="de">${esc(ln.de)}</span>${inp.value.trim()?`<div class="tiny" style="margin-top:.2rem">كتبت: <span class="de">${esc(inp.value.trim())}</span></div>`:''}`;
      if(ok)addXp(2);
      if(done===lines.length){
        addXp(5);
        box.insertAdjacentHTML('beforeend',`<div class="card card-pad" style="margin-top:var(--sp-5)">
          <div class="h4">${right} من ${lines.length}</div>
          <p class="small">${right===lines.length?'كلها صحيحة.':'الجمل التي لم تطابق حُفظت في قائمة الأخطاء لتعود إليها.'}</p>
          <div class="row" style="gap:.4rem;flex-wrap:wrap">
            <a class="btn btn-primary btn-sm" href="#/mistakes">قائمة الأخطاء</a>
            <a class="btn btn-ghost btn-sm" href="#/lesson/${esc(lessonId)}">إلى الدرس</a>
          </div></div>`);
        toast(`تمّت الترجمة: ${right}/${lines.length}`);
      }
    };
    draw();
  }};
}

/* الأخطاء المحفوظة: كل جملة أخطأ فيها المتعلم، مع الدرس الذي جاءت منه */
export async function mistakesPage(){
  const m=Object.entries(store.s.mistakes||{});
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">المراجعة</div>
      <h1 class="h2">قائمة الأخطاء</h1>
      <p class="lead" style="margin:0">كل جملة لم تطابقها في تمرين الترجمة تُحفظ هنا مع تاريخها، وتبقى في جهازك.</p></div>
    ${m.length?`<div class="card card-pad">
      <div class="row-between"><span class="tiny">${m.length} ${arN(m.length,'sentence')}</span>
        <button class="btn btn-sm btn-ghost" id="clear">أفرغ القائمة</button></div>
      <div style="margin-top:.6rem">
        ${m.map(([k,v])=>`<div style="padding:.55rem 0;border-bottom:1px solid var(--line-2)" data-m="${esc(k)}">
          <div class="de" style="font-weight:600">${esc(v.de)}</div>
          <div class="tiny">${esc(v.ar)}</div>
          ${v.mine?`<div class="tiny" style="margin-top:.25rem">كتبت: <span class="de" style="text-decoration:line-through;text-decoration-color:rgba(180,60,60,.55)">${esc(v.mine)}</span></div>`:''}
          <div class="row" style="gap:.4rem;margin-top:.35rem;flex-wrap:wrap">
            <input class="input" dir="ltr" data-fix="${esc(k)}" placeholder="اكتبها صحيحة هنا…" autocomplete="off" spellcheck="false" style="flex:1 1 10rem">
            <button class="btn btn-ghost btn-sm" data-fixbtn="${esc(k)}">صحّح</button>
          </div>
          <div class="tiny" data-fixfb="${esc(k)}" style="margin-top:.25rem"></div>
          <div class="tiny" style="color:var(--muted-2)">${esc(v.at||'')}${v.src?` · <a href="#/lesson/${esc(v.src)}" style="color:var(--gold)">الدرس</a>`:''}</div>
        </div>`).join('')}
      </div>
    </div>`:`<div class="card card-pad">
      <div class="h4" style="margin:0">القائمة فارغة</div>
      <p class="small" style="margin:.3rem 0 .7rem">لا تصل جملة إلى هنا إلا إذا أخطأت فيها في تمرين الترجمة. جرّب واحداً، وستعود إليك الجمل التي تحتاجها.</p>
      <div class="row" style="gap:.4rem;flex-wrap:wrap">
        <a class="btn btn-primary btn-sm" href="#/translate/a1-m01-l1">تمرين ترجمة</a>
        <a class="btn btn-ghost btn-sm" href="#/match">مطابقة الكلمات</a>
        <a class="btn btn-ghost btn-sm" href="#/dict/quiz">اختبار المفردات</a>
      </div>
    </div>`}
  </div>`,{active:'learn'});
  return {html,mount:(el)=>{
    const b=el.querySelector('#clear');
    if(b)b.addEventListener('click',()=>{store.s.mistakes={};store.save();toast('أُفرغت القائمة');location.reload();});
    /* correction: the same match as the drill, on the line you got wrong. Getting it
       right takes the line off the list - that is the only thing that removes one. */
    const fix=(key)=>{
      const v=(store.s.mistakes||{})[key];if(!v)return;
      const inp=el.querySelector(`[data-fix="${CSS.escape(key)}"]`);
      const fb=el.querySelector(`[data-fixfb="${CSS.escape(key)}"]`);
      const ok=norm(inp.value)===norm(v.de);
      fb.innerHTML=ok?'<b style="color:var(--gold)">صحيح. أُزيلت من القائمة.</b>'
        :`لم تطابق بعد. الجملة في الدرس: <span class="de">${esc(v.de)}</span>`;
      if(ok){delete store.s.mistakes[key];store.save();setTimeout(()=>location.reload(),700);}
    };
    el.querySelectorAll('[data-fixbtn]').forEach(btn=>btn.addEventListener('click',()=>fix(btn.dataset.fixbtn)));
    el.querySelectorAll('[data-fix]').forEach(inp=>inp.addEventListener('keydown',e=>{if(e.key==='Enter')fix(inp.dataset.fix);}));
  }};
}
