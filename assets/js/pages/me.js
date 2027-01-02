import {ICON,esc,store,toast,todayStr,dayDiff,fmtDate,addXp,checkBadges,download,RANKS,rank,nextRank,
  minutesOn,minutesBetween,dailyGoal,setDailyGoal,paintGoal, arN, arNP,grp,streakPhrase} from '../core.js';
import {nextLesson,resume,lastCompleted,resumeVerb} from '../progress.js';
import * as D from '../data.js';
import {langAr} from '../data.js';
import {shell,barRow} from '../ui.js';
import {cardStats} from '../srs.js';
import * as SPK from '../speak.js';
import {PREMIUM_PLANS,premiumIntentUrl} from '../support.js';
import {isPremiumConfigured,getMembershipState,requestPremiumLogin} from '../premium.js';

/* level ids are language-prefixed in English (en-a1 …); German ones are bare (a1 …) */
function lvHref(id){const l=D.getLang();if(l==='de')return id;return new RegExp('^'+l+'-').test(id)?id:l+'-'+id;}


const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const DAYS_SHORT=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
const addDays=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE');};

/* ---------- dashboard: today, the level, what to do next, and the calendar ---------- */
function dashBlock({c,readyLv,cs,goal,todayMin,weekStat,monthStat,curLv,lvDone,lvLessons,lvPct,lastLes,nextLes,exams,lvMods=[],rs}){
  const t=todayStr();
  const goalPct=Math.min(100,Math.round(todayMin/goal*100));
  const doneToday=(store.s.days[t]||{}).lessons||0;
  const itemsToday=(store.s.days[t]||{}).items||0;
  const days=Array.from({length:56},(_,i)=>addDays(i-55));
  /* a square is a day the learner worked, not a day the tab was open: the minutes are the
     same minutes the day total shows (clock or credited, whichever is larger), and a day with
     a finished lesson is lit even when the learner closed the tab the moment they were done */
  const cell=d=>{const e=store.s.days[d]||{};const m=minutesOn(d);const worked=(e.lessons||0)>0||(e.xp||0)>0;
    const lvl=m>=goal?3:m>=goal/2?2:(m>0||worked)?1:0;
    const mins=m>0?`${arNP(Math.round(m),'minute')}`:'';
    const lsn=e.lessons?`${e.lessons} ${arN(e.lessons,'lesson')}`:'';
    return `<i class="cal-c l${lvl}${d===t?' today':''}" title="${[d,mins,lsn].filter(Boolean).join(' · ')}"></i>`};
  const tasks=[
    {href:`#/lesson/${rs.lesson.id}`,
     label:resumeVerb(rs),
     sub:`${esc(rs.module.title)} · ${esc(rs.lesson.title)}`,
     state:rs.complete?'مكتمل':'لم يبدأ', done:rs.complete},
    {href:'#/cards/review',label:'راجع الكلمات المستحقة',sub:cs.due?`${cs.due} ${arN(cs.due,'card')} حان موعدها`:'لا شيء مستحق الآن',state:cs.due?'':'مؤجّل',done:!cs.due},
    {href:'#/listen',label:'جلسة سمع قصيرة',sub:'خمس دقائق تكفي',state:itemsToday?`${itemsToday} ${arN(itemsToday,'item')} اليوم`:'لم تبدأ',done:itemsToday>0},
    {href:'#/exam',label:'نموذج امتحان',sub:lvPct>=40?'مستواك يسمح بتجربة نموذج':'بعد إتمام جزء أكبر من المستوى',state:exams.length?`${exams.length} نموذج سابق`:'لم تجرّب',done:exams.length>0}
  ];
  /* the tile is a value with a small label under it, and the dual takes no numeral:
     «يومان» over «متتاليان», not «2» over «أيام متتالية» */
  const sc=store.s.streak.count||0;
  const scV=sc===1?'يوم':sc===2?'يومان':`${sc}`;
  const scL=sc===1?'واحد متتالٍ':sc===2?'متتاليان':sc>=11?'يوماً متتالياً':'أيام متتالية';
  return `<div class="dash">
    <div class="dash-today">
      <div class="dash-goal">
        <div class="ring" style="--p:${goalPct}"><b>${todayMin}<span>/${goal}</span></b><i>دقيقة</i></div>
        <div style="min-width:0">
          <div class="h4" style="margin:0">هدف اليوم</div>
          <p class="small" style="margin:.15rem 0 .5rem" data-goal-say>${goalPct>=100?'أتممت هدف اليوم.':'باقي '+arNP(Math.max(0,goal-todayMin),'minute')+' للوصول إلى هدفك.'}</p>
          <div class="row" style="gap:.3rem;flex-wrap:wrap">
            ${[10,20,30,45].map(v=>`<button class="chip ${v===goal?'chip-gold':''}" data-goal="${v}" style="cursor:pointer">${v} د</button>`).join('')}
          </div>
        </div>
      </div>
      <div class="dash-side">
        <div><b class="num">${scV}</b><span>${scL}</span></div>
        <div><b class="num">${(store.s.days[t]||{}).xp||0}</b><span>نقطة اليوم</span></div>
        <div><b class="num">${cs.known}</b><span>كلمة متمكنة</span></div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="card card-pad">
        <div class="row-between"><div class="kicker">مستواك</div><span class="chip chip-gold">${curLv?curLv.name:''}</span></div>
        <div class="h3" style="margin:.3rem 0 .1rem">${curLv?esc(curLv.title):''}</div>
        <div class="bar" style="margin:.5rem 0 .3rem"><i style="width:${lvPct}%"></i></div>
        <div class="row-between tiny"><span>${lvDone} من ${lvLessons.length} ${arN(lvLessons.length,'lesson')}اً</span><span class="num">${lvPct}%</span></div>
        <div class="row-between tiny" style="margin-top:.7rem;gap:.5rem;flex-wrap:wrap">
          <span>${lastLes?`آخر درس: ${esc(lastLes.lesson.title)} · ${fmtDate(String((store.s.lessons[lastLes.lesson.id]||{}).at||''))}`:'لم تدرس درساً بعد'}</span>
          <a class="btn btn-primary btn-sm" href="#/lesson/${rs.lesson.id}">${resumeVerb(rs)}</a>
        </div>
        ${(()=>{const at=Math.max(0,lvMods.findIndex(m=>m.id===nextLes.module.id));
          const near=lvMods.length?[...lvMods.slice(at,at+3),...lvMods.slice(0,Math.max(0,at+3-lvMods.length))]:[];
          return near.length?`<div class="mod-mini">${near.map(m=>{
          const done=m.lessons.filter(l=>store.s.lessons[l.id]).length;
          const p=m.lessons.length?Math.round(done/m.lessons.length*100):0;
          return `<a class="mod-row" href="#/lesson/${m.lessons[0].id}">
            <span class="mod-n num">${String(m.n).padStart(2,'0')}</span>
            <span class="mod-t"><b>${esc(m.title)}</b><i class="de">${esc(m.titleDe)}</i></span>
            <span class="mod-p"><span class="bar"><i style="width:${p}%"></i></span><span class="tiny num">${done}/${m.lessons.length}</span></span>
          </a>`}).join('')}</div>
          ${lvMods.length>near.length?`<a class="tiny" href="#/learn/${curLv?curLv.id:''}" style="display:inline-block;margin-top:.4rem;color:var(--muted)">${grp(lvMods.length-near.length)} ${arN(lvMods.length-near.length,'module')} أخرى في هذا المستوى</a>`:''}`:''})()}
        <a class="btn btn-ghost btn-sm" style="margin-top:.5rem" href="#/learn/${curLv?curLv.id:''}">افتح المستوى</a>
      </div>

      <div class="card card-pad">
        <div class="kicker">ماذا أفعل الآن</div>
        <div class="task-list">
          ${tasks.map(k=>`<a class="task ${k.done?'is-done':''}" href="${k.href}">
            <span class="t-ic">${k.done?ICON.check:ICON.arrow}</span>
            <span class="t-body"><b>${k.label}</b><span>${k.sub}</span></span>
            <span class="t-state">${k.state}</span></a>`).join('')}
        </div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="card card-pad">
        <div class="row-between"><div class="kicker">آخر 8 أسابيع</div><span class="tiny">كل مربع يوم</span></div>
        <div class="cal">${days.map(cell).join('')}</div>
        <div class="row-between tiny" style="margin-top:.5rem"><span>أقل</span>
          <span class="cal-key"><i class="cal-c l0"></i><i class="cal-c l1"></i><i class="cal-c l2"></i><i class="cal-c l3"></i></span>
          <span>هدف اليوم</span></div>
      </div>
      <div class="card card-pad">
        <div class="kicker">الوقت والتقدم</div>
        <div class="mini-stats">
          <div><b class="num">${weekStat.m}</b><span>دقيقة هذا الأسبوع</span></div>
          <div><b class="num">${monthStat.m}</b><span>دقيقة هذا الشهر</span></div>
          <div><b class="num">${weekStat.lessons}</b><span>درساً هذا الأسبوع</span></div>
          <div><b class="num">${monthStat.lessons}</b><span>درساً هذا الشهر</span></div>
        </div>
        <p class="tiny" style="margin:.6rem 0 0">لكل يوم الوقت الأكبر من جلوسك على الموقع ومن قيمة العمل الذي أنجزته، ولا يُجمع الاثنان. والمربع يُضاء في يوم أنهيت فيه درساً ولو أغلقت النافذة فوراً.</p>
      </div>
    </div>
  </div>`;
}

export async function progressPage(){
  const c=await D.course();
  const readyLv=c.levels.filter(l=>l.status==='ready');
  const lessons=c.modules.filter(m=>m.status==='ready').flatMap(m=>m.lessons);
  const doneIds=lessons.filter(l=>store.s.lessons[l.id]).map(l=>l.id);
  const pct=lessons.length?Math.round(doneIds.length/lessons.length*100):0;
  const cs=cardStats();
  const exams=Object.entries(store.s.exams);
  const r=rank(),nx=nextRank();
  const last14=Array.from({length:14},(_,i)=>addDays(i-13));
  const maxXp=Math.max(20,...last14.map(d=>(store.s.days[d]||{}).xp||0));
  const week=Array.from({length:7},(_,i)=>addDays(i-6));
  const exParts=exams.flatMap(([,v])=>Object.entries(v.parts||{}));
  const avg=k=>{const xs=exParts.filter(([id])=>id===k).map(([,v])=>v.max?v.right/v.max*100:0);return xs.length?Math.round(xs.reduce((a,b)=>a+b,0)/xs.length):null;};
  const lessonAvg=Object.values(store.s.lessons).filter(l=>l.pct!==undefined).map(l=>l.pct);
  const grammar=lessonAvg.length?Math.round(lessonAvg.reduce((a,b)=>a+b,0)/lessonAvg.length):null;
  const writing=Object.keys(store.s.writing||{}).length;
  const skills=[['القراءة',avg('lesen')],['السمع',avg('hoeren')],['القواعد',grammar],['المفردات',cs.total?Math.round(cs.known/cs.total*100):null]];
  const earned=store.s.badges;
  const sp=SPK.summary();

  /* ---- dashboard inputs: every one of these is read from the learner's own record ---- */
  const goal=dailyGoal(), todayMin=minutesOn(todayStr());
  const weekStat=minutesBetween(Array.from({length:7},(_,i)=>addDays(i-6)));
  const monthStat=minutesBetween(Array.from({length:30},(_,i)=>addDays(i-29)));
  const curLv=readyLv.find(l=>l.id===lvHref(store.s.profile.level))||readyLv[0]||null;
  const lvLessons=curLv?c.modules.filter(m=>m.status==='ready'&&m.level===curLv.id).flatMap(m=>m.lessons):[];
  const lvDone=lvLessons.filter(l=>store.s.lessons[l.id]).length;
  const lvPct=lvLessons.length?Math.round(lvDone/lvLessons.length*100):0;
  const allReady=c.modules.filter(m=>m.status==='ready');
  /* the one expression for "where the reader is": resume() in progress.js, shared with the
     home card and the path page, so no surface can offer a different lesson again */
  const rs=resume(c);
  const lastLes=lastCompleted(c);
  const nextLes=nextLesson(c);
  const lvMods=curLv?c.modules.filter(m=>m.status==='ready'&&m.level===curLv.id):[];
  const dash=dashBlock({c,readyLv,cs,goal,todayMin,weekStat,monthStat,curLv,lvDone,lvLessons,lvPct,lastLes,nextLes,exams,lvMods,rs});

  const shellHtml=shell(`<div class="page">
    <div class="page-head">
      <div class="kicker">لوحة التحكم</div>
      <h1 class="h2">${store.s.profile.name?`أهلاً ${esc(store.s.profile.name)}`:`تقدمك في ${langAr()}`}</h1>
      <div class="row" style="gap:.4rem;flex-wrap:wrap">
        <span class="chip chip-gold">${ICON[r.icon]||ICON.star} ${r.name}</span>
        <span class="chip">${store.s.xp} ${arN(store.s.xp,'point')}</span>
        <span class="chip">${ICON.flame} ${streakPhrase(store.s.streak.count)}</span>
        <a class="chip" href="#/plan" style="text-decoration:none">${ICON.target||''} خطة الدراسة</a>
        <a class="chip" href="#/read" style="text-decoration:none">القراءة</a>
        <a class="chip" href="#/write" style="text-decoration:none">الكتابة</a>
        <a class="chip" href="#/premium" style="text-decoration:none">Premium</a>
      </div>
    </div>

    ${dash}

    <div class="stat-grid">
      <div class="stat"><div class="k">دروس مكملة</div><b>${doneIds.length}<span style="font-size:.9rem;color:var(--muted-2)">/${lessons.length}</span></b><div class="sub">${readyLv.map(l=>l.name).join(' · ')} · ${pct}%</div></div>
      <div class="stat"><div class="k">بطاقات</div><b>${cs.total}</b><div class="sub">${cs.known} متمكنة · ${cs.due} للمراجعة</div></div>
      <div class="stat"><div class="k">امتحانات</div><b>${exams.length}</b><div class="sub">${exams.length?`أفضل نتيجة ${Math.max(...exams.map(([,v])=>v.pct))}%`:'لم تجرّب بعد'}</div></div>
      <!-- the same two numbers the wizard wrote and the home page reads: this tile used to
           read profile.targetDate, which the wizard never sets, so a learner who had just
           answered «15 دقيقة، 5 أيام» was told here that no goal had been set -->
      <div class="stat"><div class="k">هدفك اليومي</div><b class="tx">${dailyGoal()} دقيقة</b><div class="sub">${store.s.profile.days||5} أيام فالأسبوع${store.s.profile.targetDate?` · امتحانك ${fmtDate(store.s.profile.targetDate)}`:' · <a href="#/plan" style="color:var(--gold-text);font-weight:700">حدّد تاريخ امتحانك</a>'}</div></div>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">هذا الأسبوع</div><span class="tiny">${store.s.streak.best} أفضل سلسلة</span></div>
      <div class="week">${week.map(d=>{const act=store.s.days[d];const on=act&&act.xp>0;
        return `<i><b class="${on?'done':''} ${d===todayStr()?'today':''}">${new Date(d+'T12:00').getDate()}</b>${DAYS_SHORT[new Date(d+'T12:00').getDay()]}</i>`}).join('')}</div>
      <hr class="divider">
      <div class="h4">النقاط في آخر 14 يوماً</div>
      ${last14.some(d=>((store.s.days[d]||{}).xp||0)>0)?`<div style="display:flex;align-items:flex-end;gap:4px;height:90px;margin-top:.6rem">
        ${last14.map(d=>{const x=(store.s.days[d]||{}).xp||0;const h=Math.max(3,Math.round(x/maxXp*84));
          return `<div title="${d}: ${x} ${arN(x,'point')}" style="flex:1;height:${h}px;background:${x?'var(--gold)':'var(--line)'};border-radius:4px 4px 2px 2px"></div>`}).join('')}
      </div>`:`<div class="tiny" style="margin-top:.5rem;padding:.9rem 0;border-top:1px solid var(--line-2)">لم تُسجَّل أي نقطة في هذه الأيام الـ14. أنجز درساً أو امتحاناً وستظهر هنا.</div>`}
      <div class="row-between tiny" style="margin-top:.3rem"><span>${fmtDate(last14[0])}</span><span>اليوم</span></div>
    </div>

    <div class="grid" style="grid-template-columns:minmax(0,1fr);margin-top:var(--sp-5)">
      <div class="card card-pad">
        <div class="h4">المهارات</div>
        <div class="skill-list" style="margin-top:.6rem">
          ${skills.map(([n,v])=>`<div class="skill"><span>${n}</span>
            <div class="bar"><i style="width:${v||0}%"></i></div>
            <span class="v num">${v===null?'—':v+'%'}</span></div>`).join('')}
          <div class="skill"><span>الكتابة</span><div class="bar"><i style="width:${Math.min(100,writing*25)}%"></i></div><span class="v num">${writing}</span></div>
        </div>
        ${skills.every(([,v])=>v===null)&&!writing?`<p class="small" style="margin-top:.5rem;color:var(--muted)">هذه الأرقام تمتلئ عندما تبدأ الدروس والامتحانات. أنجز درساً أو امتحاناً ثم عُد لتنظر.</p>`:''}
        <p class="tiny" style="margin-top:.6rem">القراءة والسمع من نتائج الامتحانات. والقواعد من تمارين الدروس. والكتابة = عدد النصوص التي كتبتها.</p>
      </div>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">النطق</div><a class="btn btn-sm btn-ghost" href="#/speak">${sp.attempts?'افتح':'جرّب'}</a></div>
      ${sp.attempts?`<div class="stat-grid" style="grid-template-columns:repeat(3,1fr);margin-top:.6rem">
        <div class="stat"><div class="k">جمل جرّبتيها</div><b>${sp.sentences}</b></div>
        <div class="stat"><div class="k">متوسط النتيجة</div><b>${sp.avg===null?'—':sp.avg+'%'}</b><div class="sub">${sp.scored} ${arN(sp.scored,'attempt')} مصححة</div></div>
        <div class="stat"><div class="k">أفضل نتيجة</div><b>${sp.scored?sp.best+'%':'—'}</b></div>
      </div>
      ${sp.weak.length?`<div class="row" style="gap:.3rem;flex-wrap:wrap;margin-top:.7rem"><span class="tiny">كلمات كتغلط فيها:</span>${sp.weak.map(w=>`<span class="chip chip-err de">${esc(w.w)}</span>`).join('')}</div>`
        :`<p class="tiny" style="margin:.5rem 0 0">${sp.scored?'لا توجد كلمة واحدة تخطئ فيها كثيراً.':'تظهر النتيجة عندما يدعم المتصفح التعرّف على الكلام.'}</p>`}`
      :`<p class="small" style="margin:.4rem 0 0">استمع إلى الجملة، أعدها بصوتك، وشاهد الكلمات التي فاتتك — والتسجيل يبقى في جهازك.</p>`}
    </div>

    <div style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h3">الشارات</div><span class="tiny">${earned.length}/${(await import('../core.js')).BADGES.length}</span></div>
      <div class="badge-grid" style="margin-top:.6rem">
        ${(await import('../core.js')).BADGES.map(b=>`<div class="badge ${earned.includes(b.id)?'':'locked'}"><div class="ic">${ICON[b.ic]||ICON.star}</div><b>${b.name}</b><span>${b.desc}</span></div>`).join('')}
      </div>
    </div>

    <div style="margin-top:var(--sp-6)">
      <div class="row-between"><div class="h3">الامتحانات</div><a class="btn btn-sm btn-ghost" href="#/exam">مركز الامتحانات</a></div>
      ${exams.length?`<div class="list-plain" style="margin-top:.6rem">${exams.map(([id,v])=>`<div class="row-between card card-pad" style="padding:.7rem .9rem">
        <div><b style="font-family:var(--f-lat)">${id}</b><div class="tiny">${fmtDate(v.at)} · ${v.right}/${v.max}</div></div>
        <div class="row"><span class="chip ${v.pct>=60?'chip-ok':''}">${v.pct}%</span><a class="btn btn-sm btn-ghost" href="#/exam/${id}/result">التفصيل</a></div>
      </div>`).join('')}</div>`:`<p class="small">لم تجرّب أي امتحان بعد. <a href="#/exam" style="color:var(--gold-text);font-weight:700">ابدأ بأول نموذج</a>.</p>`}
    </div>

    ${pct>=80?`<div class="callout" style="margin-top:var(--sp-6)">
      <div class="h4" style="color:#F7F4EC">وصلتي لـ ${pct}% من ${readyLv.map(l=>l.name).join(' + ')}</div>
      <p>يمكنك الحصول على شهادة الإتمام من DeutschSahla (وليست شهادة telc رسمية).</p>
      <a class="btn btn-primary btn-sm" href="#/cert/a1">شاهد الشهادة</a>
    </div>`:`<div class="callout" style="margin-top:var(--sp-6)">
      <div class="h4" style="color:#F7F4EC">الخطوة الجاية</div>
      <p>${nx?`باقي ليك ${nx.min-store.s.xp} ${arN(nx.min-store.s.xp,'point')} للوصول إلى رتبة «${nx.name}».`:'وصلت إلى أعلى رتبة.'} أكمل درساً أو اثنين كل يوم، وراجع البطاقات.</p>
      <a class="btn btn-primary btn-sm" href="#/learn">كمّل المسار</a>
    </div>`}
  </div>`,{active:'me'});
  return {html:shellHtml, mount:(el)=>{
    el.querySelectorAll('[data-goal]').forEach(btn=>btn.addEventListener('click',()=>{
      const g=Number(btn.dataset.goal);if(!g)return;
      setDailyGoal(g);
      /* ring, sentence and header chip are one painter now: changing the goal here used
         to leave the sentence and the header reading the previous number */
      paintGoal();
      toast(`هدف اليوم: ${arNP(g,'minute')}`);
    }));
  }};
}

export async function planPage(){
  const c=await D.course();
  const lessons=c.modules.filter(m=>m.status==='ready').flatMap(m=>m.lessons);
  const p=store.s.profile;
  const plan=store.s.plan;
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">خطة الدراسة</div><h1 class="h2">خطة على قد وقتك</h1>
      <p class="lead" style="margin:0">أدخل هدفك والوقت المتاح لديك، وتقسم المنصة الدروس على الأيام حسب المستويات المفتوحة.</p></div>
    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">مختبر السمع</div><a class="btn btn-sm btn-ghost" href="#/listen">افتح</a></div>
      <p class="tiny" style="margin:.3rem 0 0">إملاء واختيار المعنى على الصوت المسجل — والسمع هنا ليس من امتحان telc.</p>
    </div>
    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">القراءة</div><a class="btn btn-sm btn-ghost" href="#/read">افتح</a></div>
      <p class="tiny" style="margin:.3rem 0 0">نصوص الموقع فقرة فقرة، والترجمة تُفتح حين تحتاجها، ثم أسئلة من مفردات النص نفسه.</p>
    </div>
    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">الكتابة</div><a class="btn btn-sm btn-ghost" href="#/write">افتح</a></div>
      <p class="tiny" style="margin:.3rem 0 0">مهام Schreiben كلها في صفحة واحدة: مسودة محفوظة في متصفحك، عدّاد كلمات وجمل، نموذج للمقارنة، وقائمة تحقق بيدك.</p>
    </div>
    ${D.getLang()==='de'?`<div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">قصص</div><a class="btn btn-sm btn-ghost" href="#/stories">افتح</a></div>
      <p class="tiny" style="margin:.3rem 0 0">قصص قصيرة بالألمانية بترجمة عربية ومفردات: أفلام بصوت، وقصص للقراءة.</p>
    </div>`:''}
    <form class="card card-pad" id="planForm">
      <label class="field"><span>اسمك (اختياري)</span><input class="input" name="name" value="${esc(p.name||'')}" placeholder="مثلاً يوسف"></label>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:.7rem">
        <label class="field"><span>دقائق في اليوم</span><select class="input" name="minutes">${[10,15,20,30,45,60].map(m=>`<option value="${m}" ${p.minutes==m?'selected':''}>${arNP(m,'minute')}</option>`).join('')}</select></label>
        <label class="field"><span>أيام في الأسبوع</span><select class="input" name="days">${[2,3,4,5,6,7].map(d=>`<option value="${d}" ${p.days==d?'selected':''}>${d} أيام</option>`).join('')}</select></label>
      </div>
      <label class="field"><span>تاريخ الهدف (امتحان ولا سفر)</span><input class="input" type="date" name="target" value="${p.targetDate||''}"></label>
      <button class="btn btn-primary btn-block" type="submit">${plan?'حدّث الخطة':'أنشئ لي خطة'}</button>
    </form>
    <div id="planOut">${plan?renderPlan(plan,lessons):''}</div>
  </div>`,{active:'me'});
  return {html,mount:(el)=>{
    el.querySelector('#planForm').addEventListener('submit',e=>{
      e.preventDefault();
      const f=new FormData(e.target);
      store.s.profile.name=f.get('name').trim();
      store.s.profile.minutes=+f.get('minutes');
      store.s.profile.days=+f.get('days');
      store.s.profile.targetDate=f.get('target');
      const plan=buildPlan(lessons,store.s.profile);
      store.s.plan=plan;store.save();
      paintGoal();
      el.querySelector('#planOut').innerHTML=renderPlan(plan,lessons);
      toast('أُنشئت الخطة');
      el.querySelector('#planOut').scrollIntoView({behavior:'smooth'});
    });
  }};
}
function buildPlan(lessons,profile){
  const start=new Date();
  let end=profile.targetDate?new Date(profile.targetDate+'T12:00'):new Date(Date.now()+42*864e5);
  if(end<=start)end=new Date(Date.now()+42*864e5);
  const days=[];const d=new Date(start);
  while(d<=end){
    const wd=d.getDay();
    const isStudy=profile.days>=7||(profile.days>=6&&wd!==0)||(profile.days===5&&wd!==0&&wd!==6)||(profile.days===4&&[1,2,3,4].includes(wd))||(profile.days===3&&[1,3,5].includes(wd))||(profile.days===2&&[2,4].includes(wd));
    days.push({date:d.toLocaleDateString('sv-SE'),study:isStudy});
    d.setDate(d.getDate()+1);
  }
  const studyDays=days.filter(x=>x.study);
  const per=Math.max(1,Math.ceil(lessons.length/Math.max(1,studyDays.length)));
  let i=0;
  const schedule=studyDays.map(day=>{
    const items=lessons.slice(i,i+per);i+=per;
    return {date:day.date,lessons:items.map(l=>({id:l.id,title:l.title,minutes:l.minutes}))};
  }).filter(x=>x.lessons.length);
  return {created:todayStr(),target:profile.targetDate||'',days:profile.days,minutes:profile.minutes,schedule,
    totalLessons:lessons.length,weeks:Math.ceil(schedule.length/Math.max(1,profile.days))};
}
function renderPlan(plan,lessons){
  const today=todayStr();
  const next=plan.schedule.find(x=>x.date>=today);
  const doneIds=new Set(Object.keys(store.s.lessons));
  return `<div class="card card-pad" style="margin-top:var(--sp-5)">
    <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
      <div class="h4">خطتك</div>
      <div class="row" style="gap:.35rem"><span class="chip">${plan.days} أيام/أسبوع</span><span class="chip">${plan.minutes} د/نهار</span>
      ${plan.target?`<span class="chip chip-gold">الهدف ${fmtDate(plan.target)}</span>`:''}</div>
    </div>
    ${next?`<div class="callout" style="margin-top:.8rem">
      <div class="tiny" style="color:rgba(245,241,230,.6)">اليوم · ${fmtDate(today)}</div>
      <div class="h4" style="color:#F7F4EC;margin:.2rem 0">${next.lessons.length} ${arN(next.lessons.length,'lesson')}</div>
      ${next.lessons.map(l=>`<div class="row" style="gap:.4rem;padding:.15rem 0"><span style="color:${doneIds.has(l.id)?'var(--gold-2)':'rgba(245,241,230,.8)'}">${doneIds.has(l.id)?'✓':'○'}</span>
        <a href="#/lesson/${l.id}" style="color:#F7F4EC;font-size:.88rem">${esc(l.title)}</a><span class="tiny" style="color:rgba(245,241,230,.5)">${l.minutes} د</span></div>`).join('')}
      <a class="btn btn-primary btn-sm" href="#/lesson/${next.lessons[0].id}">ابدأ</a>
    </div>`:`<p class="small" style="margin-top:.6rem">الخطة كاملة ولا وصلتي للهدف. ${doneIds.size}/${lessons.length} ${arN(lessons.length,'lesson')} مكمل.</p>`}
    <div class="list-plain" style="margin-top:var(--sp-5);max-height:420px;overflow:auto">
      ${plan.schedule.slice(0,40).map(x=>`<div class="row-between" style="padding:.45rem 0;border-bottom:1px solid var(--line-2)">
        <span class="small">${fmtDate(x.date)}</span>
        <span class="tiny" style="text-align:end">${x.lessons.map(l=>esc(l.title)).join(' · ')}</span>
      </div>`).join('')}
    </div>
    ${plan.schedule.length>40?`<p class="tiny">+ ${plan.schedule.length-40} يوم آخر</p>`:''}
  </div>`;
}

export async function placementPage(){
  const [data,c]=await Promise.all([D.placement(),D.course()]);
  const qs=data.questions;
  /* someone who has never learned German should not have to guess through 34 questions to
     reach lesson one: the door out is here, named, and it opens the first lesson */
  const fresh=nextLesson(c).lesson.id;
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">اختبار تحديد المستوى</div><h1 class="h2">${qs.length} ${arN(qs.length,'question')}، ${esc(data.range||'من A1 حتى B2')}</h1>
      <p class="lead" style="margin:0">أجب بحسب ما تفهم. لا وقت محدد ولا غش: النتيجة تُظهر لك من أين تبدأ.</p>
      <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:var(--sp-4)">
        <a class="btn btn-ghost" href="#/lesson/${esc(fresh)}">جديد تماماً — ابدأ من الدرس الأول</a>
        <span class="tiny" style="align-self:center">ما محتاجش تجاوب على ${grp(qs.length)} ${arN(qs.length,'question')} باش تبدا.</span>
      </div></div>
    <div class="bar" style="margin-bottom:var(--sp-5)"><i id="pbar" style="width:0%"></i></div>
    <div id="stage"></div>
  </div>`,{active:'me'});
  return {html,mount:(el)=>{
    let i=0;const ans=[];const stage=el.querySelector('#stage'),pbar=el.querySelector('#pbar');
    /* the options are drawn in a fresh order every session: the key in the data is spread
       across A/B/C, and this makes the drawn position independent of it either way */
    const orders=qs.map(q=>{
      const idx=q.opts.map((_,k)=>k);
      for(let k=idx.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));const t=idx[k];idx[k]=idx[j];idx[j]=t;}
      return idx;
    });
    const draw=()=>{
      if(i>=qs.length)return result();
      const q=qs[i];
      pbar.style.width=Math.round(i/qs.length*100)+'%';
      stage.innerHTML=`<div class="card card-pad">
        <div class="row-between"><span class="q-num">سؤال ${i+1} من ${qs.length}</span><span class="chip">${q.level.toUpperCase()}</span></div>
        <div class="ex-q" style="margin-top:.5rem;font-family:var(--f-lat);direction:ltr;text-align:left;font-size:1rem">${esc(q.q)}</div>
        <div class="ex-opts" style="margin-top:.7rem">${orders[i].map((j,pos)=>`<button class="opt" data-p="${j}"><span class="k">${'ABC'[pos]}</span><span style="font-family:var(--f-lat);direction:ltr">${esc(q.opts[j])}</span></button>`).join('')}</div>
        <div class="row" style="justify-content:space-between;margin-top:.8rem">
          <button class="btn btn-sm btn-ghost" id="skip">لا أعرف</button>
          <span class="tiny">${i+1}/${qs.length}</span>
        </div>
      </div>`;
      stage.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{
        ans.push({q:+b.dataset.p,level:q.level,ok:+b.dataset.p===q.a,why:q.why});
        i++;draw();
      }));
      stage.querySelector('#skip').addEventListener('click',()=>{ans.push({q:null,level:q.level,ok:false,why:q.why});i++;draw();});
    };
    const result=()=>{
      pbar.style.width='100%';
      /* the levels come from the data file, so a new level needs no code change */
      const lv=[...new Set(qs.map(q=>q.level))];
      const sc={};lv.forEach(l=>{const xs=ans.filter(a=>a.level===l);sc[l]={ok:xs.filter(a=>a.ok).length,n:xs.length};});
      /* pass[l]: share of that level's items needed; requires[l]: levels that must also pass */
      const pass=data.pass||{},req=data.requires||{};
      const okLv=l=>{const s=sc[l];if(!s||!s.n)return false;return s.ok/s.n>=(pass[l]!==undefined?pass[l]:0.6);};
      let rec=lv[0]||'a1';
      for(const l of lv){if(okLv(l)&&(req[l]||[]).every(okLv))rec=l;}
      /* a band can be narrower than a level (French A1+ inside A1): data.map names the level to open */
      const target=(data.map&&data.map[rec])||rec;
      const totalOk=ans.filter(a=>a.ok).length;
      store.s.profile.placement={level:rec,pct:ans.length?Math.round(totalOk/ans.length*100):0,at:todayStr()};
      store.save();
      const label={a1:'A1 — البداية',a2:'A2 — الاستقلال',b1:'B1 — الثقة',b2:'B2 — الإتقان',c1:'C1 — الاحتراف',...data.labels};
      stage.innerHTML=`<div class="result-hero">
        <div class="ar-kicker" style="color:rgba(245,241,230,.6)">المستوى المقترح</div>
        <div class="big" style="font-family:var(--f-disp)">${rec.toUpperCase()}</div>
        <p style="color:rgba(247,244,236,.94);margin:.3rem 0 0">${label[rec]} · ${totalOk} من ${ans.length} صحيح</p>
      </div>
      <div class="card card-pad" style="margin-top:var(--sp-5)">
        <div class="h4">التفصيل</div>
        <div class="skill-list" style="margin-top:.5rem">
          ${lv.map(l=>`<div class="skill"><span>${l.toUpperCase()}</span><div class="bar"><i style="width:${sc[l].n?Math.round(sc[l].ok/sc[l].n*100):0}%"></i></div><span class="v num">${sc[l].ok}/${sc[l].n}</span></div>`).join('')}
        </div>
        <p class="small" style="margin-top:.8rem">${rec==='a1'?'ابدأ من A1: الأساسيات كاملة، ثم تتدرّج.':'المستوى الذي يمكنك البدء منه هو '+rec.toUpperCase()+'. ويمكنك أيضاً البدء من A1 لسدّ الثغرات، أو الانتقال مباشرة إلى مستواك.'}</p>
        <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.8rem">
          <a class="btn btn-primary btn-sm" href="#/learn/${lvHref(target)}">${rec==='a1'?'ابدأ A1':'شاهد '+rec.toUpperCase()}</a>
          <a class="btn btn-ghost btn-sm" href="#/learn/${lvHref('a1')}">ابدأ A1 على كل حال</a>
          <a class="btn btn-ghost btn-sm" href="#/plan">أنشئ خطة</a>
        </div>
        <hr class="divider">
        <div class="h4">مراجعة الأجوبة</div>
        ${ans.map((a,k)=>`<div style="padding:.4rem 0;border-bottom:1px solid var(--line-2)">
          <div class="tiny" style="color:${a.ok?'var(--ok)':'var(--err)'}">${k+1}. ${a.ok?'صحيح':'غلط'} · ${esc(a.why||'')}</div></div>`).join('')}
      </div>`;
    };
    draw();
  }};
}

export async function premiumPage(){
  const site=await D.site();
  const priceCard=plan=>`<div class="plan${plan.id==='yearly'?' hot':''}">
      <div class="row-between"><div class="h3"${plan.id==='yearly'?' style="color:#F8F6EF"':''}>${plan.label}</div>${plan.badge?`<span class="chip chip-gold">${plan.badge}</span>`:''}</div>
      <div class="price">${plan.amount} <small>درهم / ${plan.unit}</small></div>
      <p class="small"${plan.id==='yearly'?' style="color:rgba(247,244,236,.72)"':''}>وصول Premium المقترح لكل دروس A1–C1 والتمارين والامتحانات والملفات الصوتية.</p>
      <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:auto">
        <a class="btn btn-primary" href="${premiumIntentUrl(site.whatsapp,plan.id,'mastercard')}" target="_blank" rel="noopener">استفسر عبر Mastercard</a>
        <a class="btn btn-ghost" style="${plan.id==='yearly'?'color:#F8F6EF;border-color:rgba(247,244,236,.4);':''}" href="${premiumIntentUrl(site.whatsapp,plan.id,'cashplus')}" target="_blank" rel="noopener">استفسر عبر Cash Plus</a>
      </div>
    </div>`;
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">DeutschSahla Premium</div><h1 class="h2">تعلّم من A1 إلى C1 بخطّة واحدة</h1>
      <p class="lead" style="margin:0">نسخة Premium ستجمع الدروس الكاملة والتمارين والامتحانات والسمع والنطق في عضوية واحدة، مع بداية مجانية بسيطة للمتعلمين الجدد.</p></div>

    <div class="card card-pad">
      <div class="row-between" style="gap:.8rem;flex-wrap:wrap"><div><div class="h4">النسخة المجانية</div><p class="small" style="margin:.3rem 0 0">بداية بسيطة من A1 مع عيّنة من الدروس والتمارين.</p></div><span class="chip chip-ok">مجانية</span></div>
      <div class="note" style="margin-top:.9rem">${isPremiumConfigured()?'سجّل الدخول أدناه للتحقق من عضويتك.':'العضوية المدفوعة قيد التجهيز. كل المواد المنشورة حالياً ما زالت مفتوحة إلى أن يكتمل نظام الوصول الآمن.'}</div>
    </div>

    <div class="secx-head"><div class="kicker">الأسعار المقترحة</div><span class="tiny">بالدرهم المغربي</span></div>
    <div class="plans">${PREMIUM_PLANS.map(priceCard).join('')}</div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">دخول أعضاء Premium</div>
      <p class="small" data-premium-status style="margin:.35rem 0 .8rem">${isPremiumConfigured()?'أدخل بريدك الإلكتروني لنرسل لك رابط دخول آمن.':'تسجيل الدخول سيتاح بعد إعداد مشروع العضوية.'}</p>
      <form id="premiumLoginForm" class="row" style="gap:.5rem;flex-wrap:wrap">
        <label class="field" style="flex:1 1 230px"><span>البريد الإلكتروني</span><input class="input" type="email" name="email" autocomplete="email" required placeholder="name@example.com"${isPremiumConfigured()?'':' disabled'}></label>
        <button class="btn btn-navy" type="submit"${isPremiumConfigured()?'':' disabled'}>أرسل رابط الدخول</button>
      </form>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">طرق الدفع عند الإطلاق</div>
      <ul class="list-plain" style="margin-top:.4rem">
        <li><span class="ic">•</span><span>Mastercard عبر صفحة دفع تجارية آمنة.</span></li>
        <li><span class="ic">•</span><span>Cash Plus عبر رمز دفع خاص بالطلب.</span></li>
      </ul>
      <p class="small" style="margin:.6rem 0 0">زر واتساب يسجّل اهتمامك بالخطة وطريقة الدفع فقط. لا ترسل رقم البطاقة أو رمزها في واتساب.</p>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">ما الذي نجهزه</div>
      <ul class="list-plain" style="margin-top:.4rem">
        <li><span class="ic">•</span><span>دروس كاملة من A1 إلى C1 بالعربية.</span></li>
        <li><span class="ic">•</span><span>تمارين ومراجعة مفردات وامتحانات تجريبية بمؤقت.</span></li>
        <li><span class="ic">•</span><span>ملفات صوتية للتدرب على النطق والسمع.</span></li>
      </ul>
      <div class="note" style="margin-top:.8rem">الأسعار مقترحة الآن. لن يبدأ تحصيل المال أو قفل المحتوى قبل ربط الدفع والتحقق الآمن من العضوية.</div>
    </div>
  </div>`,{active:'me'});
  return {html,mount(el){
    const form=el.querySelector('#premiumLoginForm');
    const status=el.querySelector('[data-premium-status]');
    if(!form||!status)return;
    let alive=true;
    const showMembership=async()=>{
      if(!isPremiumConfigured())return;
      try{
        const state=await getMembershipState();
        if(!alive)return;
        if(!state.user)status.textContent='أدخل بريدك الإلكتروني لنرسل لك رابط دخول آمن.';
        else if(state.member){
          const expiry=state.membership.expires_at?` حتى ${fmtDate(state.membership.expires_at.slice(0,10))}`:'';
          status.textContent=`أهلاً ${state.user.email}. عضويتك Premium فعّالة${expiry}.`;
        }else status.textContent=`أهلاً ${state.user.email}. لا توجد عضوية Premium فعّالة لهذا الحساب حالياً.`;
      }catch(e){if(alive)status.textContent='تعذّر الاتصال بخدمة العضوية. أعد المحاولة بعد قليل.';}
    };
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      const input=form.elements.email;
      if(!input||!input.value)return;
      const button=form.querySelector('button[type="submit"]');
      if(button)button.disabled=true;
      status.textContent='جارٍ إرسال رابط الدخول…';
      try{
        await requestPremiumLogin(input.value);
        status.textContent='أرسلنا رابط دخول إلى بريدك. افتحه للعودة إلى DeutschSahla.';
      }catch(err){status.textContent='لم نتمكن من إرسال الرابط. تأكد من البريد وإعداد خدمة العضوية.';}
      finally{if(button&&alive)button.disabled=false;}
    });
    showMembership();
    return ()=>{alive=false;};
  }};
}

export async function certPage(level){
  const c=await D.course();
  const lv=c.levels.find(x=>x.id===level)||c.levels[0];
  const lessons=c.modules.filter(m=>m.level===lv.id).flatMap(m=>m.lessons);
  const done=lessons.filter(l=>store.s.lessons[l.id]).length;
  const pct=lessons.length?Math.round(done/lessons.length*100):0;
  const named=()=>String(store.s.profile.name||'').trim();
  const ok=pct>=80;
  /* the document is drawn only when it is earned: below 80% the page shows what is left to do
     instead of a certificate, and above it the certificate asks for a name before it prints
     one (a fresh account used to print «تشهد المنصة أن —» with a dash where the name goes). */
  const certBody=()=>{
    if(!ok){
      const next=lessons.find(l=>!store.s.lessons[l.id])||lessons[0];
      return `<div class="card card-pad" id="certLocked">
      <div class="h4">الشهادة تُفتح عند 80%</div>
      <p class="small" style="margin:.35rem 0 .6rem">${done===0?`لم تبدأ مستوى ${esc(lv.name)} بعد.`:`أكملت ${done} من ${lessons.length} ${arN(lessons.length,'lesson')}اً في مستوى ${esc(lv.name)}.`} تُفتح الشهادة عند إتمام 80% من دروس المستوى.</p>
      <div class="bar" style="margin:.2rem 0 .35rem"><i style="width:${pct}%"></i></div>
      <div class="row-between tiny"><span>${done} من ${lessons.length}</span><span class="num">${pct}%</span></div>
      <a class="btn btn-primary" style="margin-top:1rem" href="#/lesson/${next.id}">${done===0?'ابدأ أول درس':'تابع الدرس التالي'}</a>
    </div>`;
    }
    const name=named();
    if(!name) return `<div class="card card-pad" id="certNeedName">
      <div class="h4">الشهادة تُطبع باسمك</div>
      <p class="small" style="margin:.3rem 0 .8rem">أضف اسمك مرة واحدة، ويظهر على الشهادة في هذا المستوى وفي كل مستوى بعده.</p>
      <form id="certNameForm">
        <label class="field"><span>الاسم على الشهادة</span><input class="input" name="name" autocomplete="name" placeholder="مثلاً يوسف بن علي" required></label>
        <button class="btn btn-primary" type="submit">أضف الاسم واعرض الشهادة</button>
      </form>
    </div>`;
    return `<div class="cert">
      <div class="seal"><svg viewBox="0 0 64 64" style="width:30px;height:30px" aria-hidden="true"><path d="M13 47 32 15l19 32" fill="none" stroke="#C99B2E" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M22.5 47h19" stroke="#C99B2E" stroke-width="4.2" stroke-linecap="round"/></svg></div>
      <div class="tag" style="letter-spacing:.2em">DeutschSahla</div>
      <h2>شهادة إتمام</h2>
      <p class="small" style="margin:.4rem 0 0">تشهد المنصة أن</p>
      <div class="name">${esc(name)}</div>
      <p class="small" style="margin:.6rem 0 0">أكمل ${done} من ${lessons.length} ${arN(lessons.length,'lesson')}اً في مستوى <b>${lv.name}</b> (${pct}%)</p>
      <p class="small">بتاريخ ${fmtDate(todayStr())} ${todayStr().slice(0,4)}</p>
      <div class="cert-note">
        <b>ملاحظة مهمة:</b> هذه شهادة إتمام داخلية من DeutschSahla، تُظهر تقدمك في المنصة.<br>
        وليست شهادة معتمدة من telc ولا من أي جهة رسمية ألمانية، ولا تُغني عن امتحان telc الرسمي.
      </div>
    </div>`;
  };
  const html=shell(`<div class="page page-narrow">
    <div class="crumb no-print"><a href="#/me">تقدمي</a><span class="sep">/</span><span>شهادة ${lv.name}</span></div>
    <div id="certWrap">${certBody()}</div>
    <div class="row no-print" style="gap:.5rem;justify-content:center;margin-top:var(--sp-5);flex-wrap:wrap">
      ${named()&&ok?`<button class="btn btn-navy" onclick="window.print()">اطبع أو أرسل PDF</button>`:''}
      ${named()?`<a class="btn btn-ghost" href="#/plan">غيّر الاسم</a>`:''}
      <a class="btn btn-ghost" href="#/me">ارجع</a>
    </div>
  </div>`,{active:'me'});
  return {html,mount:(el)=>{
    const f=el.querySelector('#certNameForm');
    if(!f) return;
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const v=String(new FormData(e.target).get('name')||'').trim();
      if(!v){toast('اكتب اسماً أولا');return;}
      store.s.profile.name=v; store.save();
      /* the router owns this page: send it through a re-render rather than rebuild half of it */
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
  }};
}

export async function sourcesPage(){
  let data={sources:[]};
  try{data=await (await fetch('data/sources.json')).json();}
  catch(e){
    /* the references are the same on every site (the telc format documents), and only
       the German site ships the file: fall back to it rather than show an empty list */
    try{data=await (await fetch('../de/data/sources.json')).json();}catch(e2){}
  }
  const items=(data.sources||[]);
  return shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/">الرئيسية</a><span class="sep">/</span><span>المصادر والتراخيص</span></div>
    <div class="page-head"><div class="kicker">المصادر</div><h1 class="h2">المصادر والتراخيص</h1>
      <p class="lead" style="margin:0">كل الدروس والحوارات والتمارين وأسئلة الامتحانات في DeutschSahla مكتوبة لدينا. وهنا ما استعملناه كمرجع، ورخصة كل عنصر.</p></div>
    <div class="card card-pad">
      <div class="h4">المحتوى التعليمي</div>
      <p class="small">مكتوب بالكامل لدى DeutschSahla، بلا نسخ ولا إعادة صياغة من كتاب أو من موقع دورة. والصوت مولّد بصوت اصطناعي (de-DE) من نصّنا.</p>
      <hr class="divider">
      <hr class="divider">
      <div class="h4">الفرنسية A1</div>
      <p class="small">دروس الفرنسية (20 درساً، قاموس من 426 كلمة، 766 تسجيلاً) مكتوبة من الصفر لدى DeutschSahla: لا نص ولا حوار ولا تمرين منقول من كتاب أو من موقع دورات. والقواعد مشروحة بالعربية بكلامنا، والصوت مولّد بصوت اصطناعي فرنسي (fr-FR) من نصّنا، بالطريقة نفسها المتبعة في الألمانية والإنجليزية. ولم نستعمل أي مرجع خارجي في الفرنسية، لأنه لا يوجد شيء منسوخ لنذكر رخصته.</p>
      <hr class="divider">
      <div class="h4">بنية الامتحانات</div>
      <p class="small">النماذج مبنية على بنية امتحانات telc الرسمية (الأجزاء، وعدد الأسئلة، والوقت، والنقاط، ومعدل النجاح)، والبنية ليست محمية بحقوق المؤلف. ولا يوجد أي سؤال ولا نص ولا صوت من telc في هذا الموقع.</p>
      ${items.length?`<hr class="divider"><div class="h4">المراجع</div>
      <div class="list-plain" style="margin-top:.6rem">
        ${items.map(x=>`<div style="padding:.5rem 0;border-bottom:1px solid var(--line-2);text-align:start">
          <div style="font-weight:600;font-size:.9rem">${esc(x.title||x.id||'')}</div>
          ${x.author?`<div class="tiny">${esc(x.author)}</div>`:''}
          ${x.licence?`<div class="tiny" style="color:var(--gold-text)">${esc(x.licence)}</div>`:''}
          ${x.url?`<a class="tiny" href="${esc(x.url)}" target="_blank" rel="noopener" style="word-break:break-all">${esc(x.url)}</a>`:''}
          ${x.file?`<a class="btn btn-sm btn-ghost" href="${esc(x.file)}" download style="margin-top:.35rem">تحميل ملف التراخيص (${esc(String(x.file).split('/').pop())})</a>`:''}
          ${x.note&&!x.file?`<div class="tiny" style="white-space:pre-line;margin-top:.3rem">${esc(String(x.note).slice(0,600))}</div>`:''}
        </div>`).join('')}
      </div>`:''}
    </div>
  </div>`,{active:''});
}
