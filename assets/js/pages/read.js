/* DeutschSahla — reading lab: the site's own story texts, read paragraph by
   paragraph, with the Arabic translation opened one paragraph at a time. */
import {ICON,esc,store,audioUrl,arCount, arN, arNP, grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const wc=s=>String(s||'').trim().split(/\s+/).filter(Boolean).length;
/* reading speed belongs to the level: 110 words a minute is a B2 habit, and it made an
   A1 text look four times shorter than it is for the reader it was written for. Rounded
   up, so a text never claims to be faster than it is. */
const WPM={A1:50,A2:70,B1:90,B2:110,C1:130};
const mins=(n,level)=>Math.max(1,Math.ceil(n/(WPM[String(level||'').toUpperCase()]||70)));
const R=()=>{if(!store.s.reading||typeof store.s.reading!=='object')store.s.reading={texts:{}};return store.s.reading;};
/* a stable shuffle: the same text gives the same options every visit */
function rot(a,k){const n=a.length;if(!n)return a;const j=((k%n)+n)%n;return a.slice(j).concat(a.slice(0,j));}

const noTexts=()=>shell(`<div class="page page-narrow"><div class="card card-pad center">
    <h1 class="h2">لا نصوص قراءة على هذا الموقع بعد</h1>
    <p class="small">لا يوجد نص قراءة على هذا الموقع الآن. ولن نضع هنا نصاً بلغة أخرى لم نكتبه.</p>
    <a class="btn btn-navy" href="#/learn">ارجع للدروس</a></div></div>`,{active:'learn'});

/* two sources, one shelf: the reading texts written for this site
   (data/reading.json) and the story transcripts that were already readable here.
   Both carry beats, a translation and their own glossary, so the page below does
   not need to know which one it is showing. */
async function allTexts(){
  let d=null,rd=null;
  try{d=await D.stories();}catch(e){d=null;}
  try{rd=await D.reading();}catch(e){rd=null;}
  const written=((rd&&rd.texts)||[]).filter(t=>t&&t.transcript_de&&(t.beats||[]).length).map(t=>({...t,kind:'text'}));
  const films=((d&&d.films)||[]).filter(f=>f.transcript_de).map(f=>({...f,kind:'film'}));
  return [...written,...films];
}

export async function readShelf(){
  const films=await allTexts();
  if(!films.length)return noTexts();
  const st=R();
  const written=films.filter(f=>f.kind==='text').length;
  /* the levels actually on the shelf, not the range we hope to have one day */
  const lvls=[...new Set(films.filter(f=>f.kind==='text').map(f=>f.level))].filter(Boolean).sort();
  const done=films.filter(f=>(st.texts[f.id]||{}).done).length;
  const words=films.reduce((n,f)=>n+wc(f.transcript_de),0);
  /* the shelf total is the sum of the cards, never a second computation */
  const totalMins=films.reduce((n,f)=>n+mins(wc(f.transcript_de),f.level),0);
  return shell(`<div class="page">
    <div class="page-head"><div class="kicker">القراءة</div><h1 class="h2">نصوص للقراءة</h1>
      <p class="lead" style="margin:0">${[written?`${written} ${arCount(written,{one:'نص مكتوب',two:'نصان مكتوبان',few:'نصوص مكتوبة',many:'نصاً مكتوباً'})} لهذا الموقع (${lvls.join(' · ')})`:'',(films.length-written)?`${films.length-written} ${arCount(films.length-written,{one:'نص',two:'نصان',few:'نصوص',many:'نصاً'})} من قصص الموقع`:''].filter(Boolean).join('، ')}. تقرأ الألمانية فقرة فقرة، وتفتح الترجمة العربية حين تحتاجها، ثم تتأكد من مفردات النص.</p></div>
    <div class="stat-grid" style="margin-top:var(--sp-5)">
      <div class="stat"><div class="k">نصوص</div><b>${films.length}</b><div class="sub">${done} منها قرأتها</div></div>
      <div class="stat"><div class="k">كلمات</div><b>${grp(words)}</b><div class="sub">في كل النصوص</div></div>
      <div class="stat"><div class="k">الوقت</div><b>${totalMins}</b><div class="sub">دقيقة لقراءتها كلها</div></div>
    </div>
    <div class="rd-grid">
      ${films.map(f=>{const t=st.texts[f.id]||{};const w=wc(f.transcript_de);
        return `<a class="rd-card" href="#/read/${esc(f.id)}">
          <div class="row-between"><span class="row" style="gap:.3rem;flex-wrap:wrap"><span class="chip">${esc(f.level||'')}</span><span class="chip">${f.kind==='text'?'نص مكتوب':'قصة'}</span></span>${t.done?`<span class="chip chip-ok">قُرئ${t.score!=null?` · ${t.score}/${t.total}`:''}</span>`:''}</div>
          <div class="h4" style="margin:.5rem 0 .2rem">${esc(f.title_ar||f.id)}</div>
          <div class="tiny de" dir="ltr">${esc(f.title_de||'')}</div>
          <div class="tiny" style="margin-top:.45rem">${w} ${arN(w,'word')} · ${arNP(mins(w,f.level),'minute')} · ${(f.vocab||[]).length} ${arCount((f.vocab||[]).length,{one:'مفردة',two:'مفردتان',few:'مفردات',many:'مفردة'})}</div>
        </a>`;}).join('')}
    </div>
    <p class="tiny" style="margin-top:var(--sp-5)">لا نص هنا ورقة امتحان، ولا واحد منها منقول من كتاب. والترجمة موجودة لتفتحها حين تحتاجها، لا لتقرأها قبل الألمانية.</p>
  </div>`,{active:'learn'});
}

export async function readText(id){
  const films=await allTexts();
  if(!films.length)return noTexts();
  const f=films.find(x=>x.id===id)||films[0];
  if(!f)return shell(`<div class="page page-narrow"><div class="card card-pad center"><div class="h3">لا يوجد نص</div><a class="btn btn-navy" href="#/read">ارجع للنصوص</a></div></div>`,{active:'learn'});
  const beats=(f.beats||[]).filter(b=>b&&b.de);
  const paras=beats.length?beats:[{de:f.transcript_de,ar:f.translation_ar}];
  const vocab=(f.vocab||[]).filter(v=>v&&v.de&&v.ar);
  const w=wc(f.transcript_de);
  /* the check is built from the text's own vocabulary: no outside words */
  const pool=vocab.length>=4?vocab:[];
  const qs=pool.slice(0,3).map((v,i)=>{
    const others=pool.filter(x=>x!==v).map(x=>x.ar);
    const opts=rot([v.ar,...others.slice(0,3)],i+1);
    return {de:v.de,ar:v.ar,opts,ok:opts.indexOf(v.ar)};
  });
  const html=shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/read">القراءة</a><span class="sep">/</span><span>${esc(f.title_ar||f.id)}</span></div>
    <div class="page-head">
      <div class="kicker">${esc(f.level||'')} · ${w} ${arN(w,'word')} · ${arNP(mins(w,f.level),'minute')}</div>
      <h1 class="h2">${esc(f.title_ar||f.id)}</h1>
      <p class="small de" dir="ltr" style="margin:0">${esc(f.title_de||'')}</p>
    </div>
    <div class="row" style="gap:.5rem;flex-wrap:wrap;margin:.8rem 0">
      <button class="btn btn-ghost btn-sm" id="rd-all">أظهر الترجمة كلها</button>
      <span class="tiny" id="rd-note">الترجمة مغلقة. افتحها فقرة فقرة حين تحتاجها.</span>
    </div>
    <div class="rd-body">
      ${paras.map((b,i)=>`<div class="rd-para">
        <div class="de rd-de" dir="ltr">${esc(b.de)}</div>
        <button class="rd-tr" data-tr="${i}" aria-expanded="false" aria-controls="rd-ar-${i}">الترجمة</button>
        <div class="rd-ar" id="rd-ar-${i}" hidden>${esc(b.ar||'')}</div>
      </div>`).join('')}
    </div>
    ${vocab.length?`<div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">مفردات هذا النص</div>
      <div class="rd-vocab">
        ${vocab.map(v=>`<div class="rd-vrow">
          <div class="row" style="gap:.4rem;align-items:center;flex-wrap:wrap">
            ${audioUrl(v.de)?`<button class="audio-btn" data-say="${esc(v.de)}" aria-label="اسمع">${ICON.speaker}</button>`:''}
            <b class="de" dir="ltr">${esc(v.de)}</b>
            <span class="tiny de" dir="ltr">${esc(v.pl||'')}</span>
          </div>
          <div class="small">${esc(v.ar)}</div>
          ${v.ex?`<div class="tiny de" dir="ltr">${esc(v.ex)}</div><div class="tiny">${esc(v.exAr||'')}</div>`:''}
        </div>`).join('')}
      </div>
    </div>`:''}
    ${qs.length?`<div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">هل فهمت النص؟</div><span class="chip">${qs.length} ${arN(qs.length,'question')} من مفردات النص</span></div>
      <p class="tiny" style="margin:.3rem 0 .7rem">كل سؤال عن كلمة وردت في هذا النص. والأسئلة من مفرداته، لا من خارجها.</p>
      <div id="rd-check">
        ${qs.map((q,i)=>`<div class="rd-q" data-q="${i}">
          <div class="small" style="margin-bottom:.35rem">ما معنى <b class="de" dir="ltr">${esc(q.de)}</b>؟</div>
          <div class="rd-opts">${q.opts.map((o,j)=>`<button class="rd-opt" data-o="${j}">${esc(o)}</button>`).join('')}</div>
        </div>`).join('')}
      </div>
      <div id="rd-out" hidden></div>
    </div>`:`<div class="card card-pad" style="margin-top:var(--sp-5)"><p class="small" style="margin:0">هذا النص لا يحمل مفردات كافية لبناء أسئلة عليه، فلا نضع أسئلة من خارج النص.</p></div>`}
    <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:var(--sp-5)">
      <a class="btn btn-primary" href="#/read">نص آخر</a>
      ${f.video?`<a class="btn btn-ghost" href="#/stories/${esc(f.id)}">شاهد القصة</a>`:''}
    </div>
  </div>`,{active:'learn'});

  return {html,mount:(el)=>{
    const st=R();
    const rec=st.texts[f.id]||(st.texts[f.id]={at:'',done:false});
    let opened=rec.opened||0;
    const note=el.querySelector('#rd-note');
    const openPara=(i,btn)=>{
      const box=el.querySelector('#rd-ar-'+i);
      if(!box)return;
      const show=box.hidden;
      box.hidden=!show;
      if(btn){btn.textContent=show?'أخفِ الترجمة':'الترجمة';btn.setAttribute('aria-expanded',String(show));}
      if(show){opened++;note.textContent=`فتحت الترجمة في ${opened} ${opened===1?'فقرة':'فقرات'}. القراءة بلا ترجمة أولاً أنفع، ثم افتحها للتأكد.`;}
    };
    el.querySelectorAll('[data-tr]').forEach(b=>b.addEventListener('click',()=>openPara(+b.dataset.tr,b)));
    const all=el.querySelector('#rd-all');
    let allOpen=false;
    all.addEventListener('click',()=>{
      allOpen=!allOpen;
      el.querySelectorAll('[data-tr]').forEach(b=>{
        const i=+b.dataset.tr,box=el.querySelector('#rd-ar-'+i);
        if(!box)return;
        box.hidden=!allOpen;
        b.textContent=allOpen?'أخفِ الترجمة':'الترجمة';
        b.setAttribute('aria-expanded',String(allOpen));
      });
      all.textContent=allOpen?'أخفِ الترجمة كلها':'أظهر الترجمة كلها';
      if(allOpen){opened=el.querySelectorAll('.rd-para').length;note.textContent='الترجمة كلها مفتوحة: هذه قراءة مترجمة، وهي طريقة صحيحة للتعلّم، لكنها لا تقيس قراءتك للألمانية.';}
      else note.textContent='الترجمة مغلقة. افتحها فقرة فقرة حين تحتاجها.';
    });
    el.querySelectorAll('[data-say]').forEach(b=>b.addEventListener('click',()=>{
      const t=b.dataset.say;
      if(!audioUrl(t))return;
      const a=new Audio(audioUrl(t));a.play().catch(()=>{});
    }));
    /* the check */
    const out=el.querySelector('#rd-out');
    let right=0,answered=0;
    el.querySelectorAll('.rd-q').forEach(qEl=>{
      const i=+qEl.dataset.q;
      qEl.querySelectorAll('.rd-opt').forEach(b=>b.addEventListener('click',()=>{
        if(qEl.dataset.done)return;
        qEl.dataset.done='1';
        const j=+b.dataset.o,ok=j===qs[i].ok;
        if(ok)right++;
        answered++;
        qEl.querySelectorAll('.rd-opt').forEach(x=>{
          x.disabled=true;
          if(+x.dataset.o===qs[i].ok)x.classList.add('right');
          else if(x===b)x.classList.add('wrong');
        });
        if(answered===qs.length){
          rec.done=true;rec.at=new Date().toISOString();rec.score=right;rec.total=qs.length;rec.opened=opened;
          rec.words=w;store.save();
          out.hidden=false;
          out.innerHTML=`<div class="ls-verdict ${right===qs.length?'ok':'miss'}" style="margin-top:.8rem">
            <span class="ls-vic">${right===qs.length?ICON.check:'!'}</span>
            <div style="min-width:0"><b>${right} من ${qs.length}</b>
            <span>${right===qs.length?'فهمت مفردات النص.':(right? 'بعض المفردات تحتاج مراجعة — وهي محفوظة أعلاه في هذا النص.':'أعد قراءة النص، والمفردات فوق قريبة منك.')}${opened?' وفتحت الترجمة في '+opened+' فقرة، وهذا مسجّل مع النتيجة.':''}</span></div>
          </div>`;
          out.scrollIntoView({behavior:'smooth',block:'nearest'});
        }
      }));
    });
  }};
}
