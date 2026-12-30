import {ICON,esc,store,toast,addXp,checkBadges,playText,todayStr} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {addCard,hasCard,keyOf,removeCard} from '../srs.js';

const art=w=>{const m=/^(der|die|das)\s/.exec(w||'');return m?`<span class="art ${m[1]}">${m[1]}</span>`:'';};
const bare=w=>(w||'').replace(/^(der|die|das)\s+/,'');

function exBlock(x,i){
  const n=i+1;
  if(x.type==='mcq'||x.type==='listen'){
    return `<div class="ex" data-ex="${i}" data-type="${x.type}" data-a="${x.a}">
      <div class="q-num">${x.type==='listen'?'سمع':'سؤال'} ${n}</div>
      <div class="ex-q">${esc(x.q)}</div>
      ${x.type==='listen'?`<div class="listen-box"><button class="audio-btn" data-say="${esc(x.say)}" aria-label="اسمع">${ICON.speaker}</button><div class="txt">اضغط باش تسمع الجملة، وتقدر تعاود.</div></div>`:''}
      <div class="ex-opts">${x.opts.map((o,j)=>`<button class="opt" data-pick="${j}"><span class="k">${'ABCD'[j]}</span><span dir="auto">${esc(o)}</span></button>`).join('')}</div>
      <div class="ex-why" hidden>${x.why?`<b>${esc(x.why)}</b>`:''}</div>
    </div>`;
  }
  if(x.type==='fill'){
    return `<div class="ex" data-ex="${i}" data-type="fill" data-a="${esc(x.a)}">
      <div class="q-num">عمّر الفراغ ${n}</div>
      <div class="ex-q de" style="direction:rtl;text-align:right;font-family:var(--f-ar)">${esc(x.q)}</div>
      <div class="ex-fill"><input class="input" placeholder="اكتب الكلمة" aria-label="الجواب"><button class="btn btn-sm btn-navy" data-check>تحقق</button></div>
      <div class="ex-why" hidden>${x.why?`<b>${esc(x.why)}</b>`:''}</div>
    </div>`;
  }
  if(x.type==='order'){
    const words=esc(x.a).replace(/[.!?]$/,'').split(/\s+/).sort(()=>Math.random()-.5);
    return `<div class="ex" data-ex="${i}" data-type="order" data-a="${esc(x.a)}">
      <div class="q-num">رتّب الجملة ${n}</div>
      <div class="ex-q">${esc(x.q)}</div>
      <div class="slot" data-slot></div>
      <div class="words">${words.map((w,j)=>`<button data-word="${j}">${w}</button>`).join('')}</div>
      <div class="row" style="gap:.4rem"><button class="btn btn-sm btn-navy" data-check>تحقق</button><button class="btn btn-sm btn-ghost" data-reset>عاود</button></div>
      <div class="ex-why" hidden>${x.why?`<b>${esc(x.why)}</b>`:''}</div>
    </div>`;
  }
  return '';
}

export default async function lessonPage(id){
  const c=await D.course();
  let mod=null,les=null;
  for(const m of c.modules.filter(x=>x.status==='ready')){
    if(m.lessons.some(l=>l.id===id)){mod=m;break;}
  }
  if(!mod){
    const lvl=(id.split('-')[0]||'a1');
    mod={id:lvl+'-m01',level:lvl,title:'',lessons:[]};
  }
  const data=await D.lessons(mod.id);
  les=data.lessons.find(l=>l.id===id);
  if(!les)return shell(`<div class="page"><h1 class="h2">ما لقيناش هاد الدرس</h1><a class="btn btn-navy" href="#/learn">ارجع للمسار</a></div>`,{active:'learn'});
  const idx=mod.lessons.findIndex(l=>l.id===id);
  const next=mod.lessons[idx+1]?{mod,lesson:mod.lessons[idx+1]}:null;
  const prev=idx>0?mod.lessons[idx-1]:null;
  const done=store.s.lessons[les.id];
  const total=les.exercises.length+les.quiz.length;

  const html=shell(`
  <div class="lesson-top"><div class="wrap">
    <a class="icon-btn" href="#/learn/${mod.level||'a1'}" aria-label="ارجع">${ICON.arrow}</a>
    <div class="bar"><i id="lbar" style="width:0%"></i></div>
    <span class="tiny num" id="lcount">0/${total}</span>
  </div></div>
  <div class="lesson-wrap">
    <div class="crumb"><a href="#/learn">المسار</a><span class="sep">/</span><a href="#/learn/${mod.level||'a1'}">${(mod.level||'a1').toUpperCase()}</a><span class="sep">/</span><span>${esc(mod.title)}</span></div>
    <h1 class="lesson-h1">${esc(les.title)}</h1>
    <div class="lesson-de"><span class="de" style="display:inline">${esc(les.de)}</span> <span style="opacity:.5">·</span> ${les.minutes} دقيقة</div>
    ${done?`<div class="chip chip-ok" style="margin-top:.6rem">✓ مكمّل — عاود منين بغيت</div>`:''}

    <section class="block">
      <div class="block-h"><span class="n">01</span><h2>شنو غادي تتعلم</h2></div>
      <ul class="goals">${les.goals.map(g=>`<li>${esc(g)}</li>`).join('')}</ul>
    </section>

    <section class="block">
      <div class="block-h"><span class="n">02</span><h2>المفردات</h2><span class="tiny">${les.vocab.length} كلمة</span></div>
      <div class="vocab">
        ${les.vocab.map(v=>`<div class="v-item">
          <div class="txt">
            <div class="w">${art(v.de)}<span>${esc(bare(v.de))}</span></div>
            <div class="ar">${esc(v.ar)}</div>
            ${v.pl?`<div class="pl">الجمع: ${esc(v.pl)}</div>`:''}
            ${v.ex?`<div class="vex">${esc(v.ex)}</div><div class="vexAr">${esc(v.exAr||'')}</div>`:''}
          </div>
          <div class="v-actions">
            <button class="audio-btn" data-say="${esc(v.de)}" aria-label="اسمع الكلمة">${ICON.speaker}</button>
            <button class="add-card ${hasCard(v.de)?'on':''}" data-card="${esc(v.de)}" data-ar="${esc(v.ar)}" data-pl="${esc(v.pl||'')}" aria-label="زيد للبطاقات">${hasCard(v.de)?'✓':'+'}</button>
          </div>
        </div>`).join('')}
      </div>
    </section>

    <section class="block">
      <div class="block-h"><span class="n">03</span><h2>القاعدة</h2></div>
      <div class="grammar">
        <h3>${esc(les.grammar.title)}</h3>
        <p>${esc(les.grammar.body)}</p>
        ${les.grammar.table?`<table class="gtable"><thead><tr>${les.grammar.table.cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead>
          <tbody>${les.grammar.table.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:''}
        ${les.grammar.tip?`<div class="tip"><span>💡</span><span>${esc(les.grammar.tip)}</span></div>`:''}
        ${les.grammar.examples?`<div style="margin-top:.7rem">${les.grammar.examples.map(e=>`<div class="row" style="gap:.5rem;align-items:flex-start;padding:.25rem 0">
          <button class="audio-btn" data-say="${esc(e.de)}" aria-label="اسمع">${ICON.speaker}</button>
          <div><div class="de">${esc(e.de)}</div><div class="tiny">${esc(e.ar)}</div></div></div>`).join('')}</div>`:''}
      </div>
    </section>

    <section class="block">
      <div class="block-h"><span class="n">04</span><h2>الحوار</h2></div>
      <div class="dialog" data-ar-block>
        ${les.dialog.map(d=>`<div class="dline show-ar">
          <span class="who">${esc(d.who)}</span>
          <div class="body"><div class="de">${esc(d.de)}</div><div class="ar">${esc(d.ar)}</div></div>
          <button class="audio-btn" data-say="${esc(d.de)}" aria-label="اسمع">${ICON.speaker}</button>
        </div>`).join('')}
      </div>
      <button class="btn btn-sm btn-ghost" data-toggle-ar style="margin-top:.5rem">خفي الترجمة</button>
    </section>

    <section class="block">
      <div class="block-h"><span class="n">05</span><h2>تمارين</h2><span class="tiny">${les.exercises.length} تمارين</span></div>
      ${les.exercises.map(exBlock).join('')}
    </section>

    <section class="block">
      <div class="block-h"><span class="n">06</span><h2>اختبار قصير</h2><span class="tiny">${les.quiz.length} أسئلة</span></div>
      ${les.quiz.map((q,i)=>exBlock({...q,type:q.type||'mcq'},les.exercises.length+i)).join('')}
    </section>

    <section class="block" id="finish">
      <div class="quiz-foot">
        <div class="row" style="gap:.8rem">
          <div class="score-ring" id="ring" style="--p:0"><span id="ringtxt">0%</span></div>
          <div><div class="h4">النتيجة ديالك</div><div class="tiny" id="scoretxt">جاوب على التمارين باش تشوف النتيجة</div></div>
        </div>
        <button class="btn btn-primary" id="finishBtn">${done?'سجّل مراجعة':'أنهِ الدرس'} ${ICON.arrow}</button>
      </div>
      <div id="doneBox" hidden style="margin-top:1rem"></div>
    </section>

    <div class="row-between" style="margin-top:2rem;border-top:1px solid var(--line);padding-top:1rem;gap:.6rem;flex-wrap:wrap">
      ${prev?`<a class="btn btn-sm btn-ghost" href="#/lesson/${prev.id}">${ICON.arrow} الدرس السابق</a>`:'<span></span>'}
      ${next?`<a class="btn btn-sm btn-navy" href="#/lesson/${next.lesson.id}">الدرس الجاي ${ICON.arrow}</a>`:`<a class="btn btn-sm btn-navy" href="#/learn/${mod.level||'a1'}">كمّل المسار</a>`}
    </div>
  </div>`,{active:'learn'});

  return {html,mount:(el)=>mountLesson(el,les,total,next)};
}

function mountLesson(el,les,total,next){
  const state={answered:new Set(),correct:0};
  const bar=el.querySelector('#lbar'),count=el.querySelector('#lcount');
  const upd=()=>{
    const n=state.answered.size;
    bar.style.width=Math.round(n/total*100)+'%';
    count.textContent=`${n}/${total}`;
    const pct=n?Math.round(state.correct/n*100):0;
    el.querySelector('#ring').style.setProperty('--p',pct);
    el.querySelector('#ringtxt').textContent=pct+'%';
    el.querySelector('#scoretxt').textContent=n?`${state.correct} من ${n} صحيح`:'جاوب على التمارين باش تشوف النتيجة';
  };
  const mark=(box,ok,chosen)=>{
    if(box.dataset.done)return;
    box.dataset.done='1';
    state.answered.add(box.dataset.ex);
    if(ok)state.correct++;
    const why=box.querySelector('.ex-why');if(why)why.hidden=false;
    if(ok)addXp(10);
    upd();
  };
  el.querySelectorAll('[data-ex]').forEach(box=>{
    const type=box.dataset.type;
    if(type==='mcq'||type==='listen'){
      const a=+box.dataset.a;
      box.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{
        if(box.dataset.done)return;
        const j=+b.dataset.pick;
        box.querySelectorAll('[data-pick]').forEach(x=>x.disabled=true);
        b.classList.add(j===a?'right':'wrong');
        if(j!==a)box.querySelector(`[data-pick="${a}"]`).classList.add('right');
        mark(box,j===a,j);
      }));
    }
    if(type==='fill'){
      const inp=box.querySelector('input'),btn=box.querySelector('[data-check]');
      const check=()=>{
        if(box.dataset.done)return;
        const ok=inp.value.trim().toLowerCase()===box.dataset.a.trim().toLowerCase();
        inp.style.borderColor=ok?'var(--ok)':'var(--err)';
        inp.disabled=true;btn.disabled=true;
        mark(box,ok);
      };
      btn.addEventListener('click',check);
      inp.addEventListener('keydown',e=>{if(e.key==='Enter')check();});
    }
    if(type==='order'){
      const slot=box.querySelector('[data-slot]');
      let seq=[];
      box.querySelectorAll('[data-word]').forEach(w=>w.addEventListener('click',()=>{
        if(box.dataset.done)return;
        w.disabled=true;seq.push(w);
        const chip=document.createElement('button');chip.textContent=w.textContent;
        chip.addEventListener('click',()=>{if(box.dataset.done)return;chip.remove();w.disabled=false;seq=seq.filter(x=>x!==w);});
        slot.appendChild(chip);
      }));
      box.querySelector('[data-check]').addEventListener('click',()=>{
        if(box.dataset.done)return;
        const said=seq.map(x=>x.textContent).join(' ');
        const ok=said.replace(/\s+/g,' ').trim().toLowerCase()===box.dataset.a.replace(/[.!?]$/,'').replace(/\s+/g,' ').trim().toLowerCase();
        mark(box,ok);
        if(!ok){const w=box.querySelector('.ex-why');if(w)w.hidden=false;}
      });
      box.querySelector('[data-reset]').addEventListener('click',()=>{
        if(box.dataset.done)return;
        slot.innerHTML='';seq.forEach(w=>w.disabled=false);seq=[];
      });
    }
  });
  el.querySelectorAll('[data-card]').forEach(b=>b.addEventListener('click',()=>{
    const de=b.dataset.card;
    if(hasCard(de)){removeCard(keyOf(de));b.classList.remove('on');b.textContent='+';toast('تحيدت من البطاقات');}
    else{addCard({de,ar:b.dataset.ar,pl:b.dataset.pl});b.classList.add('on');b.textContent='✓';toast('تزادت فالبطاقات');}
  }));
  const finish=el.querySelector('#finishBtn'),box=el.querySelector('#doneBox');
  finish.addEventListener('click',()=>{
    const n=state.answered.size,pct=n?Math.round(state.correct/n*100):0;
    const perfect=n>0&&state.correct===n;
    const prev=store.s.lessons[les.id];
    const first=!prev;
    store.s.lessons[les.id]={done:true,at:todayStr(),pct,perfect:!!(prev&&prev.perfect||perfect)};
    store.save();
    if(first){addXp(60+(perfect?20:0),{lesson:true});toast(perfect?'درس كامل بلا غلطة! +80 نقطة':'درس مكمّل! +60 نقطة');}
    else toast('تسجلت المراجعة');
    checkBadges();
    box.hidden=false;
    box.innerHTML=`<div class="callout">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div><div class="h4" style="color:#F7F4EC">${pct>=80?'مزيان بزاف!':'مكمّل، ولكن باقي خاصك تمرين'}</div>
        <p style="margin:.2rem 0 0">${state.correct} من ${n} صحيح (${pct}%). ${pct<80?'عاود التمارين اللي غلطتي فيهم، ولا استعمل البطاقات على الكلمات الجديدة.':'دوز للدرس الجاي، ولا راجع البطاقات.'}</p></div>
        <div class="row" style="gap:.4rem">
          ${next?`<a class="btn btn-primary btn-sm" href="#/lesson/${next.lesson.id}">الدرس الجاي</a>`:''}
          <a class="btn btn-ghost btn-sm" href="#/cards" style="color:#F5F1E6;border-color:rgba(245,241,230,.3)">البطاقات</a>
        </div>
      </div></div>`;
    finish.textContent='تسجل ✓';finish.disabled=true;
    el.querySelector('#ring').scrollIntoView({behavior:'smooth',block:'center'});
  });
  upd();
}
