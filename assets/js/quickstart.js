/* DeutschSahla — the sixty-second start.

   The home page used to open with three buttons that all led somewhere and none of them
   led into a lesson. This block replaces them: two questions with one action each
   (how much German, how many minutes a day), then a five-exercise cut of a real lesson.
   Nothing is skipped: the quick cut is the same exercises the lesson carries, and the
   full lesson is the second button, not a hidden one.

   No account, no cookie: the two answers live in the same local store as the XP and the
   streak, and the minutes become the daily goal in the top bar. */
import {esc,store,ICON,arNP} from './core.js';

const LEVELS=[
  {id:'new', t:'والو، كنبدا من الصفر', s:'A1 من أول درس'},
  {id:'some',t:'شوية كلمات',          s:'A1 من الدرس 13'},
  {id:'know',t:'كنفهم وكنهضر',        s:'اختبار 34 سؤالاً يحدد مستواك'}
];
const MINS=[5,10,15,20];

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
      <div class="qs-go" hidden>
        <a class="btn btn-primary btn-lg" id="qsGo" href="#/lesson/${esc(lesson.id)}">ابدأ خمس تمارين ${ICON.arrow}</a>
        <a class="btn btn-ghost btn-lg" id="qsFull" href="#/lesson/${esc(lesson.id)}">الدرس الكامل</a>
        <div class="qs-note" id="qsNote"></div>
      </div>
    </div>
  </div>`;
}

function resumeHTML(r){
  const p=r.solved?` · ${r.solved} تمرين محلول`:'';
  return `<div class="qs qs-resume" id="qs">
    <div class="qs-k">واصل من هنا</div>
    <div class="qs-resume-t">${esc(r.title)}</div>
    <div class="qs-resume-s">${esc(r.module)}${p} · ${arNP(r.minutes,'minute')}</div>
    <div class="qs-go">
      <a class="btn btn-primary btn-lg" href="#/lesson/${esc(r.id)}">واصل الدرس ${ICON.arrow}</a>
      <a class="btn btn-ghost btn-lg" href="#/quick/${esc(r.id)}">خمس تمارين سريعة</a>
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
  box.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{
    const id=b.dataset.level;
    if(id==='know'){location.hash='#/placement';return;}
    target=id==='some'&&lesson13?lesson13:lesson;
    box.querySelectorAll('[data-level]').forEach(x=>x.classList.toggle('on',x===b));
    go.href=`#/quick/${target.id}`;full.href=`#/lesson/${target.id}`;
    stepTime.hidden=false;
    stepTime.scrollIntoView({behavior:'smooth',block:'nearest'});
  }));
  box.querySelectorAll('[data-min]').forEach(b=>b.addEventListener('click',()=>{
    const m=+b.dataset.min;
    box.querySelectorAll('[data-min]').forEach(x=>x.classList.toggle('on',x===b));
    store.s.profile.minutes=m;store.save();
    /* the header shows the goal now, not after a reload */
    document.querySelectorAll('[data-goal-num]').forEach(n=>{n.textContent=m;});
    go.parentElement.hidden=false;
    if(note)note.textContent=`هدفك ${m} دقايق فالنهار. خمس تمارين كافيين باش تبدا، والدرس الكامل كيجي من بعد.`;
    go.parentElement.scrollIntoView({behavior:'smooth',block:'nearest'});
  }));
}
