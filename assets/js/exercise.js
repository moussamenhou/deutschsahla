/* DeutschSahla — one exercise, rendered and wired, in one place.
   The lesson page and the quick start use the same three blocks: a multiple choice (or a
   listening) question, a gap to fill, and a sentence to put in order. The page keeps the
   scoring; this file only builds the block, listens to it, and says in words what was
   wrong when the answer is wrong. */
import {ICON,esc,mix,norm,quoted} from './core.js';

export function exBlock(x,i){
  const n=i+1;
  if(x.type==='mcq'||x.type==='listen'){
    return `<div class="ex" data-ex="${i}" data-type="${x.type}" data-a="${x.a}">
      <div class="q-num">${x.type==='listen'?'سمع':'سؤال'} ${n}</div>
      <div class="ex-q">${mix(esc(x.q))}</div>
      ${x.type==='listen'?`<div class="listen-box"><button class="audio-btn" data-say="${esc(x.say)}" aria-label="اسمع">${ICON.speaker}</button><div class="txt">اضغط لتسمع الجملة، ويمكنك الإعادة.</div></div>`:''}
      <div class="ex-opts">${x.opts.map((o,j)=>`<button class="opt" data-pick="${j}"><span class="k">${'ABCD'[j]}</span><span dir="auto">${esc(o)}</span></button>`).join('')}</div>
      <div class="ex-say" hidden></div>
      <div class="ex-why" hidden>${x.why?`<b>${mix(esc(x.why))}</b>`:''}</div>
    </div>`;
  }
  if(x.type==='fill'){
    return `<div class="ex" data-ex="${i}" data-type="fill" data-a="${esc(x.a)}">
      <div class="q-num">عمّر الفراغ ${n}</div>
      <div class="ex-q">${mix(esc(x.q))}</div>
      <div class="ex-fill"><input class="input" dir="ltr" placeholder="اكتب الكلمة" aria-label="الجواب"><button class="btn btn-sm btn-navy" data-check>تحقق</button></div>
      <div class="ex-say" hidden></div>
      <div class="ex-why" hidden>${x.why?`<b>${mix(esc(x.why))}</b>`:''}</div>
    </div>`;
  }
  /* production: the Arabic is given, the German has to be written. It is the one thing
     the course never asked for — every other block can be answered by recognising or by
     copying the word above it. */
  if(x.type==='produce'){
    return `<div class="ex" data-ex="${i}" data-type="produce" data-a="${esc(x.a)}">
      <div class="q-num">اكتب بالألمانية ${n}</div>
      <div class="ex-q">${esc(x.q)}</div>
      <div class="ex-fill"><input class="input" dir="ltr" placeholder="اكتب الجملة بالألمانية" aria-label="الجواب"><button class="btn btn-sm btn-navy" data-check>تحقق</button></div>
      <div class="row" style="gap:.4rem;margin-top:.5rem"><button class="btn btn-sm btn-ghost" data-show-answer>أرني الجواب</button></div>
      <div class="ex-say" hidden></div>
      <div class="ex-why" hidden>${x.why?`<b>${mix(esc(x.why))}</b>`:''}</div>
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
      <div class="ex-say" hidden></div>
      <div class="ex-why" hidden>${x.why?`<b>${mix(esc(x.why))}</b>`:''}</div>
    </div>`;
  }
  return '';
}

/* a list of exercises, in order */
export const exerciseList = list => list.map((x,i)=>exBlock(x,i)).join('');

/* wire every [data-ex] under root; mark(box, ok, chosen) is the page's own scoring */
export function wireExercises(root, mark){
  /* one sentence under a wrong answer: what was picked, and what the answer is */
  const say=(box,text)=>{const n=box.querySelector('.ex-say');if(n){n.innerHTML=mix(esc(text));n.hidden=false;}};
  root.querySelectorAll('[data-ex]').forEach(box=>{
    const type=box.dataset.type;
    if(type==='mcq'||type==='listen'){
      const a=+box.dataset.a;
      box.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{
        if(box.dataset.done)return;
        const j=+b.dataset.pick;
        box.querySelectorAll('[data-pick]').forEach(x=>x.disabled=true);
        b.classList.add(j===a?'right':'wrong');
        if(j!==a)box.querySelector(`[data-pick="${a}"]`).classList.add('right');
        /* the colour says wrong; the sentence says what was wrong and what is right */
        if(j!==a)say(box,`إجابتك «${b.querySelector('span:last-child').textContent.trim()}» غير صحيحة. الصحيح: ${quoted(box.querySelector(`[data-pick="${a}"] span:last-child`).textContent.trim())}`);
        mark(box,j===a,j===a?'ok':'wrong');
      }));
    }
    if(type==='fill'){
      const inp=box.querySelector('input'),btn=box.querySelector('[data-check]');
      const check=()=>{
        if(box.dataset.done)return;
        const ok=inp.value.trim().toLowerCase()===box.dataset.a.trim().toLowerCase();
        inp.style.borderColor=ok?'var(--ok)':'var(--err)';
        inp.disabled=true;btn.disabled=true;
        if(!ok)say(box,inp.value.trim()?`إجابتك «${inp.value.trim()}» غير صحيحة. الصحيح: ${quoted(box.dataset.a)}`:`لم تكتب جواباً. الصحيح: ${quoted(box.dataset.a)}`);
        mark(box,ok,ok?'ok':'wrong');
      };
      btn.addEventListener('click',check);
      inp.addEventListener('keydown',e=>{if(e.key==='Enter')check();});
    }
    if(type==='produce'){
      const inp=box.querySelector('input'),btn=box.querySelector('[data-check]');
      const check=()=>{
        if(box.dataset.done)return;
        const ok=norm(inp.value)===norm(box.dataset.a);
        inp.style.borderColor=ok?'var(--ok)':'var(--err)';
        inp.disabled=true;btn.disabled=true;
        if(!ok)say(box,inp.value.trim()?`إجابتك «${inp.value.trim()}» غير صحيحة. الجملة: ${quoted(box.dataset.a)}`:`لم تكتب جواباً. الجملة: ${quoted(box.dataset.a)}`);
        mark(box,ok,ok?'ok':'wrong');
      };
      btn.addEventListener('click',check);
      inp.addEventListener('keydown',e=>{if(e.key==='Enter')check();});
      /* writing German is the one thing here a beginner may simply not be able to do yet.
         The way out is a button, not a guess: it shows the sentence, records the item as
         seen rather than correct, and the lesson still completes. */
      box.querySelector('[data-show-answer]').addEventListener('click',()=>{
        if(box.dataset.done)return;
        inp.disabled=true;btn.disabled=true;
        say(box,`الجواب: ${quoted(box.dataset.a)} اقراه مرة، وكتبه غير مرة فالمراجعة.`);
        mark(box,false,'revealed');
      });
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
        if(!ok)say(box,`الجملة الصحيحة: ${quoted(box.dataset.a)}`);
        mark(box,ok,ok?'ok':'wrong');
        if(!ok){const w=box.querySelector('.ex-why');if(w)w.hidden=false;}
      });
      box.querySelector('[data-reset]').addEventListener('click',()=>{
        if(box.dataset.done)return;
        slot.innerHTML='';seq.forEach(w=>w.disabled=false);seq=[];
      });
    }
  });
}
