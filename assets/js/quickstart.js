/* DeutschSahla — the sixty-second start.

   The home page used to open with three buttons that all led somewhere and none of them
   led into a lesson. This block replaces them: two questions with one action each
   (how much German, how many minutes a day), then a five-exercise cut of a real lesson.
   Nothing is skipped: the quick cut is the same exercises the lesson carries, and the
   full lesson is the second button, not a hidden one.

   No account, no cookie: the two answers live in the same local store as the XP and the
   streak, and the minutes become the daily goal in the top bar. */
import {esc,store,ICON,arNP,arN,grp,streakPhrase,paintGoal} from './core.js';
import {resumeVerb} from './progress.js';

const LEVELS=[
  {id:'new', t:'والو، كنبدا من الصفر', s:'A1 من أول درس'},
  {id:'some',t:'شوية كلمات',          s:'A1 من الدرس 13'},
  {id:'know',t:'كنفهم وكنهضر',        s:'اختبار 34 سؤالاً يحدد مستواك'}
];
const MINS=[5,10,15,20,30];
const DAYS=[2,3,4,5,6,7];

export function quickStartHTML({lesson,lesson13,done}){
  if(done)return resumeHTML(done);
  return `<div class="qs" id="qs">
    <div class="qs-step" data-step="level">
      <div class="qs-k">شحال عندك ألمانية؟</div>
      <div class="qs-levels">
        ${LEVELS.map(l=>`<button class="qs-card" data-level="${l.id}"><b>${esc(l.t)}</b><span>${esc(l.s)}</span></button>`).join('')}
      </div>
    </div>
    <div class="qs-step" data-step="time" hidden>
      <div class="qs-k">شحال من وقت فالنهار؟</div>
      <div class="qs-mins">
        ${MINS.map(m=>`<button class="qs-min" data-min="${m}"><b>${m}</b><span>دقايق</span></button>`).join('')}
      </div>
      <div class="qs-k qs-k2">وشحال من يوم فالأسبوع؟</div>
      <div class="qs-days">
        ${DAYS.map(d=>`<button class="qs-day${d===5?' on':''}" data-day="${d}">${d}</button>`).join('')}
      </div>
      <div class="qs-go" hidden>
        <a class="btn btn-primary btn-lg" id="qsGo" href="#/lesson/${esc(lesson.id)}">ابدأ خمس تمارين ${ICON.arrow}</a>
        <a class="btn btn-ghost btn-lg" id="qsFull" href="#/lesson/${esc(lesson.id)}">الدرس الكامل</a>
        <div class="qs-note" id="qsNote"></div>
      </div>
    </div>
  </div>`;
}

function resumeHTML(r){
  const p=r.solved?` · ${grp(r.solved)} ${arN(r.solved,'exercise')} محلول`:'';
  return `<div class="qs qs-resume" id="qs">
    <div class="qs-k">${r.allDone?'أكملت المسار':(r.complete?'آخر درس':'الدرس التالي')} · ${esc(r.module)}</div>
    <div class="qs-resume-t">${esc(r.title)}</div>
    <div class="qs-resume-s">${esc(r.minutes)} دقيقة${p}</div>
    <div class="qs-resume-goal">
      <span class="qs-goal-n" dir="ltr"><b>${r.todayMin}</b> / ${r.goal}</span><span class="qs-goal-l">دقيقة اليوم</span>
      ${r.streak?`<span class="qs-dot"></span><span class="qs-streak">${streakPhrase(r.streak)}</span>`:''}
    </div>
    <div class="qs-go">
      ${r.allDone
        /* a learner who finished all 130 lessons is not sent back to lesson one: the next
           real thing this site has for them is the papers, so the way in is the exam shelf
           and the lesson they just finished is the smaller control underneath */
        ? `<a class="btn btn-primary btn-lg" href="#/exam">امتحاناتك${r.level?`: ${esc(String(r.level).toUpperCase())}`:''} ${ICON.arrow}</a>
           <a class="btn btn-ghost btn-sm" href="#/lesson/${esc(r.id)}">أعد الدرس</a>`
        : `<a class="btn btn-primary btn-lg" href="#/lesson/${esc(r.id)}">${resumeVerb(r)} ${ICON.arrow}</a>
           <a class="btn btn-ghost btn-lg" href="#/quick/${esc(r.id)}">خمس تمارين سريعة</a>`}
    </div>
  </div>`;
}

/* mount: the two questions, then the two ways in. `go` receives the chosen lesson. */
export function mountQuickStart(el,{lesson,lesson13}){
  const box=el.querySelector('#qs');
  if(!box||!box.querySelector('[data-step]'))return;
  const stepTime=box.querySelector('[data-step="time"]');
  const go=box.querySelector('#qsGo'),full=box.querySelector('#qsFull'),note=box.querySelector('#qsNote');
  let target=lesson;
  const chooseLevel=(b,{scroll=true}={})=>{
    const id=b.dataset.level;
    if(id==='know'){location.hash='#/placement';return;}
    target=id==='some'&&lesson13?lesson13:lesson;
    box.querySelectorAll('[data-level]').forEach(x=>x.classList.toggle('on',x===b));
    go.href=`#/quick/${target.id}`;full.href=`#/lesson/${target.id}`;
    /* the question is answered: fold it to one line, so the second question and the way in
       are on the same screen instead of two scrolls below */
    const stepLevel=box.querySelector('[data-step="level"]');
    if(stepLevel&&!stepLevel.classList.contains('folded')){
      stepLevel.classList.add('folded');
      const line=document.createElement('button');
      line.className='qs-chosen';
      line.type='button';
      line.innerHTML=`<b>${esc(b.querySelector('b').textContent)}</b><span>بدّل</span>`;
      line.addEventListener('click',()=>{stepLevel.classList.remove('folded');line.remove();});
      stepLevel.appendChild(line);
    }
    stepTime.hidden=false;
    if(scroll)stepTime.scrollIntoView({behavior:'smooth',block:'nearest'});
  };
  box.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{
    store.s.profile.start=b.dataset.level;store.save();
    chooseLevel(b);
  }));
  let days=store.s.profile.days||5;
  let mins=store.s.profile.minutes||10;
  /* one sentence, written from whatever the two answers are now: choosing the days after
     the minutes used to leave the old number in the text */
  const paintNote=()=>{if(note)note.textContent=`هدفك ${mins} دقايق، ${days} أيام فالأسبوع. خمس تمارين كافيين باش تبدا، والدرس الكامل كيجي من بعد.`;};
  box.querySelectorAll('[data-day]').forEach(b=>b.addEventListener('click',()=>{
    days=+b.dataset.day;
    box.querySelectorAll('[data-day]').forEach(x=>x.classList.toggle('on',x===b));
    store.s.profile.days=days;store.save();
    paintNote();
  }));
  box.querySelectorAll('[data-min]').forEach(b=>b.addEventListener('click',()=>{
    const m=+b.dataset.min;
    box.querySelectorAll('[data-min]').forEach(x=>x.classList.toggle('on',x===b));
    store.s.profile.minutes=m;store.s.profile.days=days;store.save();
    /* the header shows the goal now, not after a reload: same painter the dashboard and
       the plan form use, so all three numbers move together */
    paintGoal();
    go.parentElement.hidden=false;
    mins=m;paintNote();
    go.parentElement.scrollIntoView({behavior:'smooth',block:'nearest'});
  }));
  /* a visitor who answered before comes back to the answers, not to the questions: the
     three choices are in the store, so the two numbers are already chosen and the way in
     is already open. Nothing is locked: every chip still answers again. */
  if(store.s.profile.start){
    const b=box.querySelector(`[data-level="${store.s.profile.start}"]`);
    if(b)chooseLevel(b,{scroll:false});
  }
  if(store.s.profile.minutes){
    box.querySelectorAll('[data-day]').forEach(x=>x.classList.toggle('on',+x.dataset.day===days));
    box.querySelectorAll('[data-min]').forEach(x=>x.classList.toggle('on',+x.dataset.min===mins));
    go.parentElement.hidden=false;
    paintNote();
  }
}
