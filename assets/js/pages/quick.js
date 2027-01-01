/* DeutschSahla — the five-exercise cut of a lesson.

   Same exercises, same blocks, same sentence under a wrong answer: the difference is the
   length. It exists so the first thing a beginner meets is something they can finish in a
   minute, and it ends by pointing at the whole lesson rather than pretending to be it. */
import {ICON,esc,store,toast,addXp,creditMinutes,arN,arNP,grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {exerciseList,wireExercises} from '../exercise.js';
import {count as metric} from '../metrics.js';
import {keepHTML,mountKeep} from '../keep.js';

export default async function quickPage(id){
  const c=await D.course();
  const mod=c.modules.find(m=>m.status==='ready'&&m.lessons.some(l=>l.id===id));
  if(!mod)return shell(`<div class="page page-narrow"><h1 class="h2">لم نجد هذا الدرس</h1>
    <p class="small">الرابط الذي فتحته لا يطابق درساً في هذا الموقع.</p>
    <a class="btn btn-navy" href="#/learn">ارجع إلى المسار</a></div>`,{active:'learn'});
  const data=await D.lessons(mod.id);
  const les=data.lessons.find(l=>l.id===id);
  if(!les)return shell(`<div class="page page-narrow"><h1 class="h2">لم نجد هذا الدرس</h1><a class="btn btn-navy" href="#/learn">ارجع إلى المسار</a></div>`,{active:'learn'});

  const pool=[...(les.exercises||[]),...(les.quiz||[])].filter(x=>x&&(x.type==='mcq'||x.type==='listen'||x.type==='fill'||x.type==='order')).slice(0,5);
  const n=pool.length;
  const html=shell(`
  <div class="page page-narrow">
    <div class="crumb"><a href="#/">الرئيسية</a><span class="sep">/</span><a href="#/learn">المسار</a><span class="sep">/</span><span>${esc(mod.title||'')}</span></div>
    <div class="page-head" style="margin-bottom:var(--sp-4)">
      <div class="kicker">بداية سريعة · ${n} ${arN(n,'exercise')}</div>
      <h1 class="h2" style="font-size:1.5rem">${esc(les.title)}</h1>
      <p class="lead" style="margin:.2rem 0 0">${esc(les.de)}</p>
    </div>
    <div class="bar" style="margin-bottom:var(--sp-4)"><i id="qbar" style="width:0%"></i></div>
    <div id="qlist">${exerciseList(pool)}</div>
    <div id="qdone" hidden></div>
    <p class="tiny" style="margin-top:var(--sp-5)">هذه خمسة من تمارين الدرس نفسه. الدرس الكامل فيه ${grp((les.vocab||[]).length)} ${arN((les.vocab||[]).length,'word')}، والقاعدة، والحوار، و${grp(n)} ${arN(n,'exercise')} مثل هذه.</p>
  </div>`,{active:'learn'});

  return {html,mount:(el)=>{
    metric('lesson');
    const bar=el.querySelector('#qbar'),done=el.querySelector('#qdone');
    const state={answered:0,correct:0,cut:{}};
    const perItem=les.minutes/Math.max(1,(les.exercises||[]).length+(les.quiz||[]).length);
    const upd=()=>{bar.style.width=Math.round(state.answered/n*100)+'%';};
    const mark=(box,ok)=>{
      if(box.dataset.done)return;
      box.dataset.done='1';
      state.answered++;if(ok){state.correct++;addXp(10);}
      /* the work counts towards the day's goal, and the lesson is told which items were
         answered here so it does not ask them again as if nothing happened */
      creditMinutes(perItem);
      state.cut[box.dataset.ex]=ok;
      const why=box.querySelector('.ex-why');if(why)why.hidden=false;
      upd();
      if(state.answered>=n)finish();
    };
    const finish=()=>{
      /* the lesson's record, merged, with these answers marked as coming from the cut */
      const prev=(store.s.exProgress&&store.s.exProgress[les.id])||{ids:[],correct:0,rev:[]};
      const cut={...(prev.cut||{}),...state.cut};
      store.s.exProgress=store.s.exProgress||{};
      store.s.exProgress[les.id]={ids:[...new Set([...(prev.ids||[]),...Object.keys(cut)])],
        correct:(prev.correct||0)+state.correct,rev:prev.rev||[],cut};
      store.save();
      done.hidden=false;
      done.innerHTML=`<div class="callout" style="display:block;margin-top:var(--sp-5)">
        <div class="h4">خلصت ${n} ${arN(n,'exercise')} — ${state.correct} من ${n} صحيح</div>
        <p style="margin:.3rem 0 .9rem">هادشي كافٍ باش تبدا. من هنا تقدر تكمّل الدرس كامل، ولا ترجع غدا وتلقى بلاصتك.</p>
        <a class="btn btn-primary" href="#/lesson/${esc(les.id)}">كمّل الدرس كامل ${ICON.arrow}</a>
        <a class="btn btn-ghost" href="#/learn">شوف المسار</a>
      </div>
      ${keepHTML(les.id,les.title)}`;
      mountKeep(done,les.id,les.title);
      done.scrollIntoView({behavior:'smooth',block:'center'});
    };
    wireExercises(el,mark);
    upd();
  }};
}
