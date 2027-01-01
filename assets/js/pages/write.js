/* DeutschSahla — writing workshop: the site's own Schreiben tasks, with a draft you
   keep, word and sentence counters, the model answer to compare against, and a
   checklist you work through yourself. Nothing here corrects your German. */
import {ICON,esc,store,toast,arCount, arN} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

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

const mmss=s=>{const t=Math.max(0,Math.round(s));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};

export async function writeShelf(){
  const list=await tasks();
  /* the explainer films: short Darija videos on how to work with the site. They are
     content, so a missing file must not take the workshop down with it. */
  let films=[];
  try{const h=await D.how();films=(h&&h.films)||[];}catch(e){films=[];}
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
    ${films.length?`<section class="how-band" aria-labelledby="how-h">
      <div class="how-head">
        <div class="kicker">كيفاش تخدم</div>
        <h2 class="h3" id="how-h" style="margin:.15rem 0 .2rem">شوف الفيلم، ومن بعد خدم</h2>
        <p class="small" style="margin:0">فيديوهات قصيرة بالدارجة: من فين تبدا، كيفاش تقرا درس، وكيفاش تخدم بالبطاقات. الصوت عربي مغربي، والصورة من الموقع نفسه.</p>
      </div>
      <div class="how-strip">
        ${films.map(f=>`<button class="how-card" type="button" data-how="${esc(f.id)}"
            data-src="${esc(D.media(f.src))}" data-poster="${esc(D.media(f.poster))}" data-title="${esc(f.title_ar)}">
          <span class="how-thumb">
            <img src="${esc(D.media(f.poster))}" alt="" loading="lazy" width="1280" height="720">
            <i class="how-dur">${mmss(f.seconds)}</i>
            <b class="how-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></b>
          </span>
          <span class="how-body">
            <b class="how-t">${esc(f.title_ar)}</b>
            <span class="how-k">${esc(f.kicker_ar||'')}</span>
          </span>
        </button>`).join('')}
      </div>
    </section>`:''}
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
            <p class="small" style="margin:.55rem 0 .6rem">${esc(t.prompt)}</p>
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
  </div>
  ${films.length?`<div class="how-lb" data-how-lb hidden>
    <div class="how-lb-box" role="dialog" aria-modal="true" aria-label="فيديو الشرح">
      <button class="how-lb-x" type="button" data-how-close aria-label="سد الفيديو">✕</button>
      <video class="how-lb-v" playsinline preload="none" data-how-v></video>
      <div class="how-ctl">
        <button class="how-btn" type="button" data-how-play aria-label="شغل">${ICON.play||'▶'}</button>
        <div class="how-bar" data-how-bar role="slider" tabindex="0" aria-label="الوقت"><i data-how-fill></i></div>
        <span class="how-time" data-how-time>0:00</span>
        <button class="how-btn" type="button" data-how-full aria-label="شاشة كاملة">⛶</button>
      </div>
      <div class="how-lb-t" data-how-t></div>
    </div>
  </div>`:''}`,{active:'learn'});
  return {html,mount:(el)=>{
    /* the film band: one player, opened from any card, closed on ✕, Esc or the backdrop.
       The video is stopped and emptied on close so nothing keeps loading behind the page. */
    const lb=el.querySelector('[data-how-lb]'),vid=el.querySelector('[data-how-v]'),lbt=el.querySelector('[data-how-t]');
    if(lb&&vid){
      /* the player carries its own controls, drawn in the site's own hand, because the
         browser's bar sits on top of the picture and the caption lives in the bottom
         strip of the frame - a native control hides the very words it is explaining. */
      const bPlay=lb.querySelector('[data-how-play]'),bar=lb.querySelector('[data-how-bar]'),
            fill=lb.querySelector('[data-how-fill]'),tt=lb.querySelector('[data-how-time]'),
            bFull=lb.querySelector('[data-how-full]');
      const mark=()=>{const d=vid.duration||0;if(fill)fill.style.width=d?(vid.currentTime/d*100)+'%':'0%';
        if(tt)tt.textContent=mmss(vid.currentTime||0)+' / '+mmss(d||0);
        if(bPlay)bPlay.textContent=vid.paused?'▶':'❚❚';};
      const open=(card)=>{vid.poster=card.dataset.poster||'';vid.src=card.dataset.src;if(lbt)lbt.textContent=card.dataset.title||'';
        lb.hidden=false;document.documentElement.classList.add('how-open');
        vid.play().catch(()=>{});mark();(lb.querySelector('[data-how-close]')||lb).focus();};
      const close=()=>{try{vid.pause();}catch(e){}vid.removeAttribute('src');vid.load();lb.hidden=true;
        document.documentElement.classList.remove('how-open');};
      if(bPlay)bPlay.addEventListener('click',()=>{if(vid.paused)vid.play().catch(()=>{});else vid.pause();mark();});
      vid.addEventListener('timeupdate',mark); vid.addEventListener('play',mark); vid.addEventListener('pause',mark);
      vid.addEventListener('loadedmetadata',mark);
      if(bar)bar.addEventListener('click',e=>{const r=bar.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width;if(vid.duration)vid.currentTime=Math.max(0,Math.min(1,x))*vid.duration;mark();});
      if(bFull)bFull.addEventListener('click',()=>{const bx=lb.querySelector('.how-lb-box');
        if(document.fullscreenElement)document.exitFullscreen();else if(bx&&bx.requestFullscreen)bx.requestFullscreen().catch(()=>{});});
      el.querySelectorAll('[data-how]').forEach(c=>c.addEventListener('click',()=>open(c)));
      const x=lb.querySelector('[data-how-close]'); if(x)x.addEventListener('click',close);
      lb.addEventListener('click',e=>{if(e.target===lb)close();});
      const onKey=e=>{if(e.key==='Escape'&&!lb.hidden)close();};
      document.addEventListener('keydown',onKey);
      if(el.__howCleanup)document.removeEventListener('keydown',el.__howCleanup);
      el.__howCleanup=onKey;
      close();
    }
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
