import {ICON,esc,mix,store,toast,addXp,checkBadges,playText,todayStr,loadAudioManifest,norm, arN, arNGen, arNP} from '../core.js';
import * as D from '../data.js';
import {langAr} from '../data.js';
import {shell} from '../ui.js';
import {addCard,hasCard,keyOf,removeCard} from '../srs.js';

const art=w=>{const m=/^(der|die|das)\s/.exec(w||'');return m?`<span class="art ${m[1]}">${m[1]}</span>`:'';};
const bare=w=>(w||'').replace(/^(der|die|das)\s+/,'');

const SECTIONS=[
  {id:'s1',n:'01',t:'ما الذي ستتعلمه'},
  {id:'s2',n:'02',t:'المفردات'},
  {id:'s3',n:'03',t:'القاعدة'},
  {id:'s4',n:'04',t:'الحوار'},
  {id:'s5',n:'05',t:'تمارين'},
  {id:'s6',n:'06',t:'اختبار قصير'}
];

function exBlock(x,i){
  const n=i+1;
  if(x.type==='mcq'||x.type==='listen'){
    return `<div class="ex" data-ex="${i}" data-type="${x.type}" data-a="${x.a}">
      <div class="q-num">${x.type==='listen'?'سمع':'سؤال'} ${n}</div>
      <div class="ex-q">${mix(esc(x.q))}</div>
      ${x.type==='listen'?`<div class="listen-box"><button class="audio-btn" data-say="${esc(x.say)}" aria-label="اسمع">${ICON.speaker}</button><div class="txt">اضغط لتسمع الجملة، ويمكنك الإعادة.</div></div>`:''}
      <div class="ex-opts">${x.opts.map((o,j)=>`<button class="opt" data-pick="${j}"><span class="k">${'ABCD'[j]}</span><span dir="auto">${esc(o)}</span></button>`).join('')}</div>
      <div class="ex-why" hidden>${x.why?`<b>${esc(x.why)}</b>`:''}</div>
    </div>`;
  }
  if(x.type==='fill'){
    return `<div class="ex" data-ex="${i}" data-type="fill" data-a="${esc(x.a)}">
      <div class="q-num">عمّر الفراغ ${n}</div>
      <div class="ex-q">${mix(esc(x.q))}</div>
      <div class="ex-fill"><input class="input" dir="ltr" placeholder="اكتب الكلمة" aria-label="الجواب"><button class="btn btn-sm btn-navy" data-check>تحقق</button></div>
      <div class="ex-why" hidden>${x.why?`<b>${esc(x.why)}</b>`:''}</div>
    </div>`;
  }
  if(x.type==='order'){
    const words=esc(x.a).replace(/[.!?]$/,'').split(/\s+/).sort(()=>Math.random()-.5);
    return `<div class="ex" data-ex="${i}" data-type="order" data-a="${esc(x.a)}">
      <div class="q-num">رتّب الجملة ${n}</div>
      <div class="ex-q">${mix(esc(x.q))}</div>
      <div class="slot" data-slot></div>
      <div class="words">${words.map((w,j)=>`<button data-word="${j}">${w}</button>`).join('')}</div>
      <div class="row" style="gap:.4rem"><button class="btn btn-sm btn-navy" data-check>تحقق</button><button class="btn btn-sm btn-ghost" data-reset>إعادة</button></div>
      <div class="ex-why" hidden>${x.why?`<b>${esc(x.why)}</b>`:''}</div>
    </div>`;
  }
  return '';
}

function lvLabel(id){const m=/^(?:en-|fr-)?([a-z]\d)$/.exec(id||'');const code=(m?m[1]:id||'').toUpperCase();
  if(/^en-/.test(id||''))return code+' · الإنجليزية';
  if(/^fr-/.test(id||''))return code+' · الفرنسية';
  return code;}

export default async function lessonPage(idIn){
  const c=await D.course();
  const ready=c.modules.filter(x=>x.status==='ready');
  let id=idIn;
  let mod=ready.find(m=>m.lessons.some(l=>l.id===id))||null;
  if(!mod){
    /* the link may name a module rather than a lesson: open that module's first lesson
       instead of asking for a lesson file that cannot exist */
    const asMod=ready.find(m=>m.id===id);
    if(asMod&&asMod.lessons.length){id=asMod.lessons[0].id;mod=asMod;}
  }
  if(!mod){
    /* nothing matches: say so plainly and offer the way back. Never claim the site is
       missing a section when the link is simply wrong. */
    return shell(`<div class="page"><h1 class="h2">لم نجد هذا الدرس</h1>
      <p class="small">الرابط الذي فتحته لا يطابق درساً في هذا الموقع. ربما تغيّر الرابط أو فيه خطأ مطبعي.</p>
      <a class="btn btn-navy" href="#/learn">ارجع إلى المسار</a></div>`,{active:'learn'});
  }
  const data=await D.lessons(mod.id);
  const les=data.lessons.find(l=>l.id===id);
  if(!les)return shell(`<div class="page"><h1 class="h2">لم نجد هذا الدرس</h1><a class="btn btn-navy" href="#/learn">ارجع للمسار</a></div>`,{active:'learn'});
  const idx=mod.lessons.findIndex(l=>l.id===id);
  const next=mod.lessons[idx+1]?{mod,lesson:mod.lessons[idx+1]}:null;
  const prev=idx>0?mod.lessons[idx-1]:null;
  const done=store.s.lessons[les.id];
  const total=les.exercises.length+les.quiz.length;
  const lvl=(mod.level||'a1');

  /* the example row gets a speaker only when the manifest really has that sentence:
     a button that toasts "لم يُعثر على الملف الصوتي" is worse than no button */
  const man=await loadAudioManifest();
  const hasClip=t=>!!t&&!!man[norm(t)];
  const html=shell(`
  <div class="lesson-top"><div class="wrap">
    <a class="icon-btn" href="#/learn/${lvl}" aria-label="ارجع للمسار">${ICON.arrowR}</a>
    <div class="lt-meta">
      <span class="lt-lv">${lvl.toUpperCase()}</span>
      <span class="lt-mod">${esc(mod.title||'')}</span>
    </div>
    <div class="bar"><i id="lbar" style="width:0%"></i></div>
    <span class="tiny num" id="lcount">0/${total}</span>
  </div></div>

  <article class="lesson-wrap">
    <aside class="lesson-toc" aria-label="أقسام الدرس">
      <div class="toc-t">في هذا الدرس</div>
      <ol>${SECTIONS.map(s=>`<li><a href="#${s.id}" data-scroll="#${s.id}" data-toc="${s.id}"><span class="num">${s.n}</span>${s.t}</a></li>`).join('')}</ol>
    </aside>

    <div class="lesson-body">
      <header class="lesson-head">
        <div class="crumb"><a href="#/learn">المسار</a><span class="sep">/</span><a href="#/learn/${lvl}">${lvLabel(lvl)}</a><span class="sep">/</span><span>${esc(mod.title||'')}</span></div>
        <div class="eyebrow">الوحدة ${String(mod.n||1).padStart(2,'0')} · الدرس ${idx+1}</div>
        <h1 class="lesson-h1">${esc(les.title)}</h1>
        <div class="lesson-de"><span class="de" style="display:inline">${esc(les.de)}</span></div>
        <div class="lesson-facts">
          <span>${arNP(les.minutes,'minute')}</span><span class="dot"></span>
          <span>${les.vocab.length} ${arN(les.vocab.length,'word')}</span><span class="dot"></span>
          <span>${total} ${arN(total,'exercise')}</span>
          ${done?`<span class="chip chip-ok">✓ مكتمل — أعد من حيث تشاء</span>`:''}
        </div>
      </header>

      <section class="block" id="s1">
        <div class="block-h"><span class="n">01</span><h2>ما الذي ستتعلمه</h2></div>
        <ul class="goals">${les.goals.map(g=>`<li>${mix(esc(g))}</li>`).join('')}</ul>
      </section>

      <section class="block" id="s2">
        <div class="block-h"><span class="n">02</span><h2>المفردات</h2><span class="tiny">${les.vocab.length} ${arN(les.vocab.length,'word')}</span></div>
        <div class="vocab">
          ${les.vocab.map(v=>`<div class="v-item">
            <div class="v-top">
              <span class="v-term">${art(v.de)}<span class="v-word">${esc(bare(v.de))}</span></span>
              <div class="v-tools">
                <button class="audio-btn" data-say="${esc(v.de)}" aria-label="اسمع الكلمة">${ICON.speaker}</button>
                <button class="add-card ${hasCard(v.de)?'on':''}" data-card="${esc(v.de)}" data-ar="${esc(v.ar)}" data-pl="${esc(v.pl||'')}" aria-label="زيد للبطاقات">${hasCard(v.de)?ICON.check:ICON.plus}</button>
              </div>
            </div>
            <div class="v-ar">${esc(v.ar)}</div>
            ${v.pl?`<div class="v-pl"><span>الجمع:</span><bdi>${esc(v.pl)}</bdi></div>`:''}
            ${v.ex?`<div class="v-ex"><span class="de">${esc(v.ex)}</span>${hasClip(v.ex)?`<button class="audio-btn v-ex-audio" data-say="${esc(v.ex)}" aria-label="اسمع الجملة">${ICON.speaker}</button>`:''}${v.exAr?`<span class="v-exar">${esc(v.exAr)}</span>`:''}</div>`:''}
          </div>`).join('')}
        </div>
      </section>

      <section class="block" id="s3">
        <div class="block-h"><span class="n">03</span><h2>القاعدة</h2></div>
        <div class="grammar">
          <h3>${esc(les.grammar.title)}</h3>
          <p>${mix(esc(les.grammar.body))}</p>
          ${les.grammar.table?`<table class="gtable"><thead><tr>${les.grammar.table.cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>${les.grammar.table.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:''}
          ${les.grammar.tip?`<div class="tip"><span class="tip-ic">${ICON.bulb}</span><span>${mix(esc(les.grammar.tip))}</span></div>`:''}
          ${les.grammar.examples?`<div class="g-ex">${les.grammar.examples.map(e=>`<div class="row" style="gap:.55rem">
            <button class="audio-btn" data-say="${esc(e.de)}" aria-label="اسمع">${ICON.speaker}</button>
            <div><div class="de">${esc(e.de)}</div><div class="tiny">${esc(e.ar)}</div></div></div>`).join('')}</div>`:''}
        </div>
      </section>

      <section class="block" id="s4">
        <div class="block-h"><span class="n">04</span><h2>الحوار</h2></div>
        <div class="dialog" data-ar-block id="dlg">
          ${les.dialog.map((d,i)=>`<div class="dline show-ar" data-line="${i}">
            <span class="who">${esc(d.who)}</span>
            <div class="body"><div class="de">${esc(d.de)}</div><div class="ar">${esc(d.ar)}</div></div>
            <button class="audio-btn" data-say="${esc(d.de)}" aria-label="اسمع">${ICON.speaker}</button>
          </div>`).join('')}
        </div>
        <div class="dialog-bar">
          <button class="btn btn-sm btn-navy" id="playDlg">${ICON.play} سمع الحوار كامل</button>
          <button class="btn btn-sm btn-ghost" data-toggle-ar>خفي الترجمة</button>
          <a class="btn btn-sm btn-ghost" href="#/listen/dictate">تمرّن على السمع ${ICON.arrow}</a>
          <a class="btn btn-sm btn-ghost" href="#/speak/lesson/${les.id}">${ICON.mic} تمرّن على النطق</a>
          <span class="tiny">${les.dialog.length} ${arN(les.dialog.length,'sentence')} · كل جملة بصوتها</span>
        </div>
      </section>

      <section class="block" id="s5">
        <div class="block-h"><span class="n">05</span><h2>تمارين</h2><span class="tiny">${les.exercises.length} ${arN(les.exercises.length,'exercise')}</span></div>
        ${les.exercises.map(exBlock).join('')}
      </section>

      <section class="block" id="s6">
        <div class="block-h"><span class="n">06</span><h2>اختبار قصير</h2><span class="tiny">${les.quiz.length} ${arN(les.quiz.length,'question')}</span></div>
        ${les.quiz.map((q,i)=>exBlock({...q,type:q.type||'mcq'},les.exercises.length+i)).join('')}
      </section>

      <section class="block" id="finish">
        <div class="quiz-foot">
          <div class="row" style="gap:.85rem">
            <div class="score-ring" id="ring" style="--p:0"><span id="ringtxt">0%</span></div>
            <div><div class="h4">نتيجتك</div><div class="tiny" id="scoretxt">أجب على التمارين لترى النتيجة</div></div>
          </div>
          <button class="btn btn-primary" id="finishBtn">${done?'سجّل مراجعة':'أنهِ الدرس'} ${ICON.arrow}</button>
        </div>
        <div id="doneBox" hidden style="margin-top:var(--sp-5)"></div>
      </section>

      <div class="card card-pad" style="margin-top:var(--sp-5)">
        <div class="row-between" style="gap:.5rem;flex-wrap:wrap">
          <div style="min-width:0">
            <div class="h4">ترجم حوار هذا الدرس</div>
            <p class="tiny" style="margin:.2rem 0 0">تكتب الجمل ${langAr()} من العربية، ويُقبل ما يطابق جملة الدرس. ما تخطئ فيه يُحفظ في قائمة الأخطاء.</p>
          </div>
          <a class="btn btn-ghost btn-sm" href="#/translate/${esc(les.id)}">ابدأ الترجمة</a>
        </div>
      </div>

      <nav class="lesson-nav" aria-label="التنقل بين الدروس">
        ${prev?`<a class="btn btn-sm btn-ghost" href="#/lesson/${prev.id}">${ICON.arrowR} الدرس السابق</a>`:'<span></span>'}
        ${next?`<a class="btn btn-sm btn-navy" href="#/lesson/${next.lesson.id}">الدرس الجاي ${ICON.arrow}</a>`:`<a class="btn btn-sm btn-navy" href="#/learn/${lvl}">كمّل المسار</a>`}
      </nav>
    </div>
  </article>`,{active:'learn'});

  return {html,mount:(el)=>mountLesson(el,les,total,next)};
}

function mountLesson(el,les,total,next){
  /* a learner who stops halfway keeps the halfway: the answered exercises are stored per
     lesson and come back on the next open (lesson completion is still a separate step) */
  const saved=(store.s.exProgress&&store.s.exProgress[les.id])||null;
  const state={answered:new Set(saved?saved.ids:[]),correct:saved?saved.correct:0};
  const saveEx=()=>{
    store.s.exProgress=store.s.exProgress||{};
    store.s.exProgress[les.id]={ids:[...state.answered],correct:state.correct};
    store.save();
  };
  const bar=el.querySelector('#lbar'),count=el.querySelector('#lcount');
  const upd=()=>{
    const n=state.answered.size;
    bar.style.width=Math.round(n/total*100)+'%';
    count.textContent=`${n}/${total}`;
    /* the ring is the first number a learner reads, so it is measured the same way the
       completion card is: right answers over the lesson's whole exercise count. How many
       were actually answered is said separately, not folded into the percentage. */
    const pct=total?Math.round(state.correct/total*100):0;
    el.querySelector('#ring').style.setProperty('--p',pct);
    el.querySelector('#ringtxt').textContent=pct+'%';
    el.querySelector('#scoretxt').textContent=n?`${state.correct} من ${total} صحيح · أجبت عن ${n}`:'أجب على التمارين لترى النتيجة';
  };
  const mark=(box,ok,chosen)=>{
    if(box.dataset.done)return;
    box.dataset.done='1';
    if(state.answered.has(box.dataset.ex)){const w=box.querySelector('.ex-why');if(w)w.hidden=false;upd();return;}
    state.answered.add(box.dataset.ex);
    if(ok)state.correct++;
    saveEx();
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
    if(hasCard(de)){removeCard(keyOf(de));b.classList.remove('on');b.innerHTML=ICON.plus;toast('تحيدت من البطاقات');}
    else{addCard({de,ar:b.dataset.ar,pl:b.dataset.pl});b.classList.add('on');b.innerHTML=ICON.check;toast('أُضيفت إلى البطاقات');}
  }));

  /* ---- dialogue: play the whole scene, highlight the line being spoken ---- */
  const lines=[...el.querySelectorAll('.dline')];
  const playBtn=el.querySelector('#playDlg');
  let seqTimer=null,seqOn=false;
  const stopSeq=()=>{
    seqOn=false;
    if(seqTimer){clearTimeout(seqTimer);seqTimer=null;}
    lines.forEach(l=>l.classList.remove('on'));
    if(playBtn)playBtn.innerHTML=`${ICON.play} سمع الحوار كامل`;
  };
  const playFrom=(i)=>{
    if(!seqOn||i>=lines.length){stopSeq();return;}
    const line=lines[i];
    lines.forEach(l=>l.classList.remove('on'));
    line.classList.add('on');
    const btn=line.querySelector('[data-say]');
    const txt=btn?btn.dataset.say:'';
    Promise.resolve(playText(txt,btn)).then(a=>{
      if(!seqOn)return;
      if(a){const prevEnd=a.onended;a.onended=()=>{if(prevEnd)prevEnd();if(seqOn){clearTimeout(seqTimer);playFrom(i+1);}};}
      else{seqTimer=setTimeout(()=>playFrom(i+1),1600);}
    }).catch(()=>{if(seqOn)seqTimer=setTimeout(()=>playFrom(i+1),400);});
  };
  if(playBtn)playBtn.addEventListener('click',()=>{
    if(seqOn){stopSeq();return;}
    seqOn=true;
    playBtn.innerHTML=`${ICON.check} وقّف`;
    playFrom(0);
  });

  /* ---- section rail: highlight the section you are reading ---- */
  let tocIO=null;
  const tocLinks=[...el.querySelectorAll('[data-toc]')];
  if(tocLinks.length&&'IntersectionObserver' in window){
    tocIO=new IntersectionObserver((ents)=>{
      for(const en of ents){
        if(en.isIntersecting){
          tocLinks.forEach(a=>a.classList.toggle('on',a.dataset.toc===en.target.id));
        }
      }
    },{rootMargin:'-30% 0px -55% 0px',threshold:0});
    SECTIONS.forEach(s=>{const node=el.querySelector('#'+s.id);if(node)tocIO.observe(node);});
  }

  const finish=el.querySelector('#finishBtn'),box=el.querySelector('#doneBox');
  finish.addEventListener('click',()=>{
    /* a lesson is not finished by scrolling to the bottom of it */
    if(state.answered.size===0){
      toast('أجب على تمرين واحد على الأقل قبل أن تسجّل الدرس');
      el.querySelector('.ex')?.scrollIntoView({behavior:'smooth',block:'center'});
      return;
    }
    const n=state.answered.size;
    /* the percentage and the "perfect" badge are measured against the whole lesson, not
       against the handful of exercises someone happened to answer: one right answer out
       of nine is 11%, not a perfect lesson */
    const pct=total?Math.round(state.correct/total*100):0;
    const perfect=total>0&&state.correct===total&&n===total;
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
        <div><div class="h4" style="color:#F8F6EF">${perfect?'درس كامل بلا غلطة':(pct>=80?'جيد جداً!':'مكتمل، لكنك ما زلت تحتاج تمريناً')}</div>
        <p style="margin:.2rem 0 0">${state.correct} من ${total} صحيح (${pct}% على ${n} ${arNGen(n,'exercise')} أجبت عنها). ${pct<80?'أعد التمارين التي أخطأت فيها، أو استعمل البطاقات على الكلمات الجديدة.':'انتقل إلى الدرس التالي، أو راجع البطاقات.'}</p></div>
        <div class="row" style="gap:.4rem">
          ${next?`<a class="btn btn-primary btn-sm" href="#/lesson/${next.lesson.id}">الدرس الجاي</a>`:''}
          <a class="btn btn-ghost btn-sm" href="#/cards" style="color:#F7F4EC;border-color:rgba(247,244,236,.3)">البطاقات</a>
        </div>
      </div></div>`;
    finish.textContent='تسجل ✓';finish.disabled=true;
    el.querySelector('#ring').scrollIntoView({behavior:'smooth',block:'center'});
  });
  upd();

  return ()=>{stopSeq();if(tocIO)tocIO.disconnect();};
}
