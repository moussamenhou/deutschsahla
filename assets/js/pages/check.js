/* DeutschSahla — English A1 check (تقييم)
   A short skills check, not a telc-style exam: no timer, no pass mark,
   immediate feedback, and a self-check for writing and speaking. */
import {ICON,esc,store,toast,addXp,todayStr, arN, arNP, grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const KEY=id=>'almaniti.check.'+id;
const loadRun=id=>{try{return JSON.parse(sessionStorage.getItem(KEY(id))||'null')}catch(e){return null}};
const saveRun=(id,v)=>{try{sessionStorage.setItem(KEY(id),JSON.stringify(v))}catch(e){}};

export async function checkPage(){
  const c=await D.check();
  const rec=(store.s.checks||{})[c.id];
  const html=shell(`<div class="page page-narrow">
    <div class="page-head">
      <div class="kicker">تقييم A1 · الإنجليزية</div>
      <h1 class="h2">${esc(c.title)}</h1>
      <p class="lead" style="margin:0">${esc(c.desc)}</p>
      <div class="row" style="gap:.4rem;flex-wrap:wrap">
        <span class="chip">${c.parts.length} أجزاء</span>
        <span class="chip">~${arNP(c.duration,'minute')}</span>
        <span class="chip chip-gold">بلا مؤقت وبلا نجاح ورسوب</span>
        ${rec?`<span class="chip chip-ok">آخر نتيجة ${rec.pct}% · ${esc(rec.at)}</span>`:''}
      </div>
    </div>
    <div class="card card-pad">
      <div class="h4">ما الذي سيُسأل عنه</div>
      <ul class="list-plain" style="margin-top:.4rem">
        ${c.parts.map(p=>`<li><span class="ic">·</span><span><b>${esc(p.name)}</b> — ${esc(p.intro||'')}</span></li>`).join('')}
      </ul>
      <p class="tiny" style="margin-top:.6rem">${esc(c.intro||'')}</p>
    </div>
    <div class="row" style="gap:.5rem;margin-top:var(--sp-5);flex-wrap:wrap">
      <button class="btn btn-primary" id="start">${rec?'أعد التقييم':'ابدأ التقييم'} ${ICON.arrow}</button>
      <a class="btn btn-ghost" href="#/learn">ارجع للدروس</a>
    </div>
    <p class="tiny" style="margin-top:var(--sp-5)">${esc(c.notice||'')}</p>
    <div id="stage" style="margin-top:var(--sp-5)"></div>
  </div>`,{active:'exam'});
  return {html,mount:(el)=>mount(el,c,rec)};
}

function mount(el,c,rec){
  const stage=el.querySelector('#stage');
  const startBtn=el.querySelector('#start');
  const run=loadRun(c.id)||{answers:{}};
  const answers=run.answers||{};
  const total=c.parts.reduce((n,p)=>n+((p.questions||[]).length||(p.tasks||[]).length),0);
  let done=Object.keys(answers).length;

  const scoreParts=()=>{
    const parts={};let right=0,max=0;
    for(const p of c.parts){
      if(p.type==='write'||p.type==='speak'){parts[p.id]={self:true,max:(p.tasks||[]).length};continue;}
      let r=0;(p.questions||[]).forEach((q,qi)=>{if(answers[p.id+':'+qi]===q.a)r++;});
      parts[p.id]={right:r,max:(p.questions||[]).length};
      right+=r;max+=(p.questions||[]).length;
    }
    const pct=max?Math.round(right/max*100):0;
    return {parts,right,max,pct};
  };

  const finish=()=>{
    const s=scoreParts();
    const band=(c.bands||[]).slice().sort((a,b)=>b.min-a.min).find(b=>s.pct>=b.min)||{label:'',text:''};
    store.s.checks=store.s.checks||{};
    store.s.checks[c.id]={pct:s.pct,right:s.right,max:s.max,parts:s.parts,at:todayStr()};
    store.save();addXp(30);
    const pctOf=k=>{const v=s.parts[k];return v&&v.max&&!v.self?Math.round(v.right/v.max*100):null;};
    const weak=Object.keys(s.parts).filter(k=>!s.parts[k].self&&pctOf(k)<60);
    stage.innerHTML=`<div class="result-hero">
        <div class="ar-kicker" style="color:rgba(245,241,230,.6)">النتيجة في الأجزاء الموضوعية</div>
        <div class="big">${s.pct}<small>%</small></div>
        <p style="color:rgba(247,244,236,.94);margin:.4rem 0 0">${s.right} من ${s.max} جواب صحيح · ${esc(band.label)}</p>
      </div>
      <div class="card card-pad" style="margin-top:var(--sp-5)">
        <div class="h4">التفصيل</div>
        <div class="skill-list" style="margin-top:.5rem">
          ${c.parts.map(p=>{
            const v=s.parts[p.id];
            if(v.self)return `<div class="skill"><span>${esc(p.name)}</span><div class="bar"><i style="width:0%"></i></div><span class="v">تصحيح ذاتي</span></div>`;
            return `<div class="skill"><span>${esc(p.name)}</span><div class="bar"><i style="width:${v.max?Math.round(v.right/v.max*100):0}%"></i></div><span class="v num">${v.right}/${v.max}</span></div>`;
          }).join('')}
        </div>
        <p class="small" style="margin-top:.7rem">${esc(band.text)}</p>
        ${weak.length?`<p class="small">تحتاج تمريناً في: ${weak.map(k=>esc((c.parts.find(p=>p.id===k)||{}).name||k)).join(' · ')}</p>`:''}
        <p class="tiny" style="margin-top:.5rem">الكتابة والمحادثة لا تُحتسبان آلياً: قارنهما بنموذج الجواب الذي رأيته. وهذا التقييم داخلي من DeutschSahla، وليس امتحاناً معتمداً.</p>
        <div class="row" style="gap:.5rem;margin-top:.9rem;flex-wrap:wrap">
          <a class="btn btn-primary btn-sm" href="#/learn">كمّل الدروس</a>
          <a class="btn btn-ghost btn-sm" href="#/cards">راجع البطاقات</a>
          <button class="btn btn-ghost btn-sm" id="again">أعد التقييم</button>
        </div>
      </div>`;
    stage.querySelector('#again').addEventListener('click',()=>{
      Object.keys(answers).forEach(k=>delete answers[k]);done=0;saveRun(c.id,{answers});
      drawPart(0);stage.scrollIntoView({behavior:'smooth',block:'start'});
    });
  };

  const bar=(n)=>`<div class="bar" style="margin-bottom:.8rem"><i style="width:${Math.round(n/total*100)}%"></i></div>`;

  const drawPart=(pi)=>{
    const p=c.parts[pi];
    if(!p)return finish();
    const head=`<div class="crumb"><span>${esc(p.name)}</span><span class="sep">/</span><span class="tiny">${pi+1} من ${c.parts.length}</span></div>`;
    if(p.type==='write'||p.type==='speak'){
      stage.innerHTML=`${head}${bar(done)}<div class="card card-pad">
        <div class="h4">${esc(p.name)}</div>
        <p class="small" style="margin:.3rem 0 .8rem">${esc(p.intro||'')}</p>
        ${(p.tasks||[]).map(t=>`<div class="q-block">
          <div class="h4">${esc(t.title)}</div>
          <p class="small">${mix(esc(t.prompt))}</p>
          ${p.type==='write'
            ?`<textarea class="input" dir="ltr" data-write="${esc(t.id)}" placeholder="اكتب هنا…">${esc(answers['w:'+t.id]||'')}</textarea>`
            :`<div class="listen-box"><button class="audio-btn" data-say="${esc(t.model)}" aria-label="اسمع">${ICON.speaker}</button><div class="txt">اسمع النموذج ثم أعد بصوتك</div></div>`}
          <details style="margin-top:.5rem"><summary class="small" style="cursor:pointer;color:var(--gold);font-weight:700">شاهد نموذج الجواب${(m=>{const w=(m||'').trim().split(/\s+/).filter(Boolean).length;return w?` · ${grp(w)} ${arN(w,'word')}`:'';})(t.model)}</summary>
            <div class="ex-why" style="margin-top:.4rem"><div class="de" style="white-space:pre-line">${esc(t.model)}</div></div>
          </details>
        </div>`).join('')}
        <button class="btn btn-navy" id="nextPart" style="margin-top:.6rem">${pi+1<c.parts.length?'الجزء التالي':'شاهد النتيجة'} ${ICON.arrow}</button>
      </div>`;
      stage.querySelectorAll('[data-write]').forEach(t=>t.addEventListener('input',()=>{
        answers['w:'+t.dataset.write]=t.value;saveRun(c.id,{answers});
      }));
      stage.querySelector('#nextPart').addEventListener('click',()=>drawPart(pi+1));
      return;
    }
    let qi=0;
    const drawQ=()=>{
      const q=(p.questions||[])[qi];
      if(!q)return drawPart(pi+1);
      const k=p.id+':'+qi;
      stage.innerHTML=`${head}${bar(done)}<div class="card card-pad">
        <div class="row-between"><span class="q-num">سؤال ${qi+1} من ${p.questions.length}</span><span class="chip">${esc(p.name)}</span></div>
        ${q.text?`<div class="ex-why" style="margin:.5rem 0;background:var(--line-2)"><div class="de" style="white-space:pre-line">${esc(q.text)}</div></div>`:''}
        <div class="ex-q" style="margin-top:.4rem">${mix(esc(q.q))}</div>
        ${q.say?`<div class="listen-box"><button class="audio-btn" data-say="${esc(q.say)}" aria-label="اسمع">${ICON.speaker}</button><div class="txt">اضغط لتسمع (ويمكنك الإعادة)</div></div>`:''}
        <div class="ex-opts" style="margin-top:.6rem">${q.opts.map((o,j)=>`<button class="opt" data-p="${j}"><span class="k">${'ABCD'[j]}</span><span dir="auto">${esc(o)}</span></button>`).join('')}</div>
        <div class="ex-why" id="why" hidden></div>
        <div class="row" style="justify-content:flex-end;margin-top:.6rem"><button class="btn btn-sm btn-navy" id="nextQ" hidden>${qi+1<p.questions.length?'التالي':'الجزء الجاي'} ${ICON.arrow}</button></div>
      </div>`;
      stage.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{
        if(stage.dataset.locked)return;
        stage.dataset.locked='1';
        const j=+b.dataset.p,ok=j===q.a;
        answers[k]=j;saveRun(c.id,{answers});done=Object.keys(answers).length;
        stage.querySelectorAll('[data-p]').forEach(x=>x.disabled=true);
        b.classList.add(ok?'right':'wrong');
        if(!ok)stage.querySelector(`[data-p="${q.a}"]`).classList.add('right');
        const w=stage.querySelector('#why');
        w.hidden=false;w.innerHTML=`${ok?'<b style="color:var(--ok)">صحيح</b>':'<b style="color:var(--err)">غلط</b>'}${q.why?` — ${esc(q.why)}`:''}`;
        const nb=stage.querySelector('#nextQ');nb.hidden=false;
        nb.addEventListener('click',()=>{delete stage.dataset.locked;qi++;drawQ();});
        nb.focus();
      }));
    };
    drawQ();
  };

  startBtn.addEventListener('click',()=>{
    startBtn.disabled=true;
    drawPart(0);
    stage.scrollIntoView({behavior:'smooth',block:'start'});
  });
  if(rec)startBtn.textContent='أعد التقييم';
}
