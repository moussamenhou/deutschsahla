/* DeutschSahla — writing workshop: the site's own Schreiben tasks, with a draft you
   keep, word and sentence counters, the model answer to compare against, and a
   checklist you work through yourself. Nothing here corrects your German. */
import {ICON,esc,mix,store,toast,arCount, arN} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

/* A task prompt is Arabic with German words inside it, and some of them end with a
   form to fill in. That form is not Arabic: printed inside the Arabic paragraph its
   colons and blank lines fall to the wrong end of each line. So the prompt is split
   once — Arabic above, the form as its own left-to-right block below — and the
   Arabic half goes through mix() so every German word keeps its own order. */
function promptHTML(prompt){
  const raw=String(prompt||'');
  const m=raw.match(/^([\s\S]*?)\n\s*\n([\s\S]*)$/);
  const de=m && /^[A-Za-z\u00C0-\u024F]/.test(m[2].trim()) ? m[2] : null;
  const ar=de?m[1]:raw;
  return `<p class="small wr-prompt">${mix(esc(ar))}</p>`
    + (de?`<div class="small wr-form" dir="ltr">${esc(de)}</div>`:'');
}
const wc=s=>String(s||'').trim().split(/\s+/).filter(Boolean).length;
const sc=s=>String(s||'').split(/[.!?؟]+|\n+/).map(x=>x.trim()).filter(x=>x.length>1).length;
const W=()=>{if(!store.s.drafts||typeof store.s.drafts!=='object')store.s.drafts={};return store.s.drafts;};
const LEVELS=['a1','a2','b1','b2','c1'];

async function tasks(){
  const data=await D.trainer();
  const out=[];
  const seen=new Set();
  for(const lid of LEVELS){
    const lv=(data.levels||{})[lid];
    if(!lv)continue;
    for(const p of lv.parts||[]){
      if(p.type!=='write')continue;
      for(const it of (p.items||p.tasks||[])){
        if(!it||!it.prompt)continue;
        if(seen.has(it.id))continue;
        seen.add(it.id);
        out.push({...it,level:lid,part:p.id,partAr:p.nameAr||p.name||''});
      }
    }
  }
  /* the workshop's own tasks (data/writing.json): same shape, same rendering.
     The mock-exam bank above stays exactly as it was. */
  let own=null;
  try{own=await D.writing();}catch(e){own=null;}
  for(const it of ((own&&own.tasks)||[])){
    if(!it||!it.prompt||!it.model)continue;
    const lid=String(it.level||'').toLowerCase();
    if(!LEVELS.includes(lid))continue;
    if(seen.has(it.id))continue;
    seen.add(it.id);
    out.push({...it,level:lid,part:it.part||'writing',partAr:it.partAr||''});
  }
  return out;
}

export async function writeShelf(){
  const list=await tasks();
  const dr=W();
  const filled=list.filter(t=>(dr[t.id]||{}).text&&(dr[t.id].text||'').trim()).length;
  const byLevel=LEVELS.map(l=>({l,n:list.filter(t=>t.level===l).length})).filter(x=>x.n);
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">الكتابة</div><h1 class="h2">ورشة الكتابة</h1>
      <p class="lead" style="margin:0">مهام الكتابة التي على الموقع، مجموعة في مكان واحد: تكتب، يبقى نصك محفوظاً في متصفحك، ثم تقارن بنموذج الجواب وتمشي على قائمة تحقق بنفسك.</p></div>
    <div class="card card-pad" style="margin-top:var(--sp-5);border-color:rgba(216,166,43,.4)">
      <div class="h4">ما لا يفعله هذا القسم</div>
      <p class="small" style="margin:.35rem 0 0">لا يوجد تصحيح آلي لنحوِك ولا إملائك، ولا أستاذ يقرأ نصك. الذي عندك: المهمة، عبارات تساعدك، نموذج جواب من المنصة تقارن به، وقائمة تتحقق بها. ومن قال لك إن صفحة تصحح الألمانية بلا نموذج لغوي فهو يبيعك وهماً.</p>
    </div>
    <div class="stat-grid" style="margin-top:var(--sp-5)">
      <div class="stat"><div class="k">مهام</div><b>${list.length}</b><div class="sub">${byLevel.map(x=>x.l.toUpperCase()+' '+x.n).join(' · ')}</div></div>
      <div class="stat"><div class="k">مسودات</div><b>${filled}</b><div class="sub">كتبت فيها شيئاً</div></div>
      <div class="stat"><div class="k">الحفظ</div><b class="tx">في متصفحك</b><div class="sub">بلا حساب وبلا رفع</div></div>
    </div>
    ${LEVELS.map(lid=>{
      const items=list.filter(t=>t.level===lid);
      if(!items.length)return '';
      return `<div class="wr-group">
        <div class="row-between" style="margin:var(--sp-6) 0 .6rem"><div class="h3">${lid.toUpperCase()}</div><span class="chip">${items.length} ${arCount(items.length,{one:'مهمة',two:'مهمتان',few:'مهام',many:'مهمة'})}</span></div>
        ${items.map(t=>{
          const d=dr[t.id]||{};
          const txt=d.text||'';
          const chk=Array.isArray(t.checklist)?t.checklist:(t.checklist?String(t.checklist).split('\n').filter(Boolean):[]);
          return `<article class="card card-pad wr-task" data-task="${esc(t.id)}">
            <div class="row-between" style="gap:.4rem;flex-wrap:wrap">
              <span class="chip">${esc(t.title||'مهمة')}</span>
              ${t.points?`<span class="chip chip-gold">${t.points} ${arN(t.points,'point')}</span>`:''}
            </div>
            ${promptHTML(t.prompt)}
            ${t.redemittel?`<details class="wr-red"><summary>عبارات تساعدك</summary><div class="small" style="margin-top:.4rem;white-space:pre-line">${esc(t.redemittel)}</div></details>`:''}
            <textarea class="input wr-ta" rows="5" dir="ltr" data-draft="${esc(t.id)}" placeholder="اكتب بالألمانية هنا…">${esc(txt)}</textarea>
            <div class="row-between tiny" style="margin-top:.35rem">
              <span data-cnt="${esc(t.id)}">${wc(txt)} ${arCount(wc(txt),{one:'كلمة',two:'كلمتان',few:'كلمات',many:'كلمة'})} · ${sc(txt)} ${arCount(sc(txt),{one:'جملة',two:'جملتان',few:'جمل',many:'جملة'})}</span>
              <span data-saved="${esc(t.id)}">${d.at?'محفوظ':'لم يُحفظ بعد'}</span>
            </div>
            <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.55rem">
              <button class="btn btn-ghost btn-sm" data-model="${esc(t.id)}" aria-expanded="false">أظهر النموذج</button>
              <button class="btn btn-ghost btn-sm" data-copy="${esc(t.id)}">انسخ نصي</button>
            </div>
            <div class="wr-model" data-mbox="${esc(t.id)}" hidden>
              <div class="ls-lbl">نموذج الجواب من المنصة</div>
              <div class="de" style="white-space:pre-line;margin-top:.3rem" dir="ltr">${esc(t.model||'—')}</div>
              ${chk.length?`<div class="wr-check">
                <div class="ls-lbl" style="margin-top:.7rem">قائمة تحقق — علّم عليها بنفسك</div>
                ${chk.map((c,i)=>`<label class="wr-ci"><input type="checkbox" data-chk="${esc(t.id)}:${i}"> <span>${esc(c)}</span></label>`).join('')}
              </div>`:''}
            </div>
          </article>`;
        }).join('')}
      </div>`;
    }).join('')}
    <p class="tiny" style="margin-top:var(--sp-5)">المهام والنماذج من بيانات الموقع نفسه (بنك تدريب Schreiben). وما تكتبه يبقى في هذا المتصفح وحده.</p>
  </div>`,{active:'learn'});
  return {html,mount:(el)=>{
    const dr=W();
    el.querySelectorAll('[data-draft]').forEach(ta=>{
      const id=ta.dataset.draft;
      const cnt=el.querySelector(`[data-cnt="${id}"]`),saved=el.querySelector(`[data-saved="${id}"]`);
      const sync=()=>{
        const v=ta.value;
        if(cnt)cnt.textContent=`${wc(v)} ${arCount(wc(v),{one:'كلمة',two:'كلمتان',few:'كلمات',many:'كلمة'})} · ${sc(v)} ${arCount(sc(v),{one:'جملة',two:'جملتان',few:'جمل',many:'جملة'})}`;
        dr[id]={text:v,at:new Date().toISOString()};
        store.save();
        if(saved)saved.textContent='محفوظ';
      };
      ta.addEventListener('input',sync);
      ta.addEventListener('blur',()=>{if(saved)saved.textContent='محفوظ';});
    });
    el.querySelectorAll('[data-model]').forEach(b=>b.addEventListener('click',()=>{
      const box=el.querySelector(`[data-mbox="${b.dataset.model}"]`);
      if(!box)return;
      const show=box.hidden;
      box.hidden=!show;
      b.textContent=show?'أخفِ النموذج':'أظهر النموذج';
      b.setAttribute('aria-expanded',String(show));
      if(show)box.scrollIntoView({behavior:'smooth',block:'nearest'});
    }));
    el.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
      const id=b.dataset.copy;
      const ta=el.querySelector(`[data-draft="${id}"]`);
      const v=(ta&&ta.value)||'';
      if(!v.trim()){toast('لا شيء لتنسخه بعد');return;}
      try{await navigator.clipboard.writeText(v);toast('نُسخ نصك');}
      catch(e){ta.select();toast('حدّدنا النص: انسخه بلوحة المفاتيح');}
    }));
  }};
}

export const writePage=writeShelf;
