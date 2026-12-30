import {ICON,esc,store,toast,todayStr,dayDiff,fmtDate,addXp,checkBadges,download,RANKS,rank,nextRank} from '../core.js';
import * as D from '../data.js';
import {shell,barRow} from '../ui.js';
import {cardStats} from '../srs.js';
import * as SPK from '../speak.js';

/* level ids are language-prefixed in English (en-a1 …); German ones are bare (a1 …) */
function lvHref(id){const l=D.getLang();if(l==='de')return id;return new RegExp('^'+l+'-').test(id)?id:l+'-'+id;}


const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const DAYS_SHORT=['أحد','اثن','ثلا','أرب','خمي','جمع','سبت'];
const addDays=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE');};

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

  return shell(`<div class="page">
    <div class="page-head">
      <div class="kicker">تقدمي</div>
      <h1 class="h2">${store.s.profile.name?`أهلاً ${esc(store.s.profile.name)}`:'تقدمك فالألمانية'}</h1>
      <div class="row" style="gap:.4rem;flex-wrap:wrap">
        <span class="chip chip-gold">${ICON[r.icon]||ICON.star} ${r.name}</span>
        <span class="chip">${store.s.xp} نقطة</span>
        <span class="chip">${ICON.flame} ${store.s.streak.count} أيام متتالية</span>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat"><div class="k">دروس مكملة</div><b>${doneIds.length}<span style="font-size:.9rem;color:var(--muted-2)">/${lessons.length}</span></b><div class="sub">${readyLv.map(l=>l.name).join(' · ')} · ${pct}%</div></div>
      <div class="stat"><div class="k">بطاقات</div><b>${cs.total}</b><div class="sub">${cs.known} متمكنة · ${cs.due} للمراجعة</div></div>
      <div class="stat"><div class="k">امتحانات</div><b>${exams.length}</b><div class="sub">${exams.length?`أحسن نتيجة ${Math.max(...exams.map(([,v])=>v.pct))}%`:'مازال ما جربتي'}</div></div>
      <div class="stat"><div class="k">الهدف</div><b style="font-size:1.1rem;font-family:var(--f-disp)">${store.s.profile.targetDate?fmtDate(store.s.profile.targetDate):'ما محددش'}</b><div class="sub"><a href="#/plan" style="color:var(--gold);font-weight:700">${store.s.profile.targetDate?'بدل الخطة':'حدد خطة'}</a></div></div>
    </div>

    <div class="card card-pad" style="margin-top:1rem">
      <div class="row-between"><div class="h4">هادا الأسبوع</div><span class="tiny">${store.s.streak.best} أحسن سلسلة</span></div>
      <div class="week">${week.map(d=>{const act=store.s.days[d];const on=act&&act.xp>0;
        return `<i><b class="${on?'done':''} ${d===todayStr()?'today':''}">${new Date(d+'T12:00').getDate()}</b>${DAYS_SHORT[new Date(d+'T12:00').getDay()]}</i>`}).join('')}</div>
      <hr class="divider">
      <div class="h4">النقط فـ 14 يوم</div>
      ${last14.some(d=>((store.s.days[d]||{}).xp||0)>0)?`<div style="display:flex;align-items:flex-end;gap:4px;height:90px;margin-top:.6rem">
        ${last14.map(d=>{const x=(store.s.days[d]||{}).xp||0;const h=Math.max(3,Math.round(x/maxXp*84));
          return `<div title="${d}: ${x} نقطة" style="flex:1;height:${h}px;background:${x?'var(--gold)':'var(--line)'};border-radius:4px 4px 2px 2px"></div>`}).join('')}
      </div>`:`<div class="tiny" style="margin-top:.5rem;padding:.9rem 0;border-top:1px solid var(--line-2)">مازال ما تسجلت حتى نقطة فهاد 14 يوم. دير درس ولا امتحان وغادي تبان هنا.</div>`}
      <div class="row-between tiny" style="margin-top:.3rem"><span>${fmtDate(last14[0])}</span><span>اليوم</span></div>
    </div>

    <div class="grid" style="grid-template-columns:1fr;margin-top:1rem">
      <div class="card card-pad">
        <div class="h4">المهارات</div>
        <div class="skill-list" style="margin-top:.6rem">
          ${skills.map(([n,v])=>`<div class="skill"><span>${n}</span>
            <div class="bar"><i style="width:${v||0}%"></i></div>
            <span class="v num">${v===null?'—':v+'%'}</span></div>`).join('')}
          <div class="skill"><span>الكتابة</span><div class="bar"><i style="width:${Math.min(100,writing*25)}%"></i></div><span class="v num">${writing}</span></div>
        </div>
        ${skills.every(([,v])=>v===null)&&!writing?`<p class="small" style="margin-top:.5rem;color:var(--muted)">هاد الأرقام كتعمر منين تبدا الدروس والامتحانات. دير درس ولا امتحان وتعال شوف.</p>`:''}
        <p class="tiny" style="margin-top:.6rem">القراءة والسمع من نتائج الامتحانات. القواعد من تمارين الدروس. الكتابة = عدد النصوص اللي كتبتي.</p>
      </div>
    </div>

    <div class="card card-pad" style="margin-top:1rem">
      <div class="row-between"><div class="h4">النطق</div><a class="btn btn-sm btn-ghost" href="#/speak">${sp.attempts?'افتح':'جرّب'}</a></div>
      ${sp.attempts?`<div class="stat-grid" style="grid-template-columns:repeat(3,1fr);margin-top:.6rem">
        <div class="stat"><div class="k">جمل جرّبتيها</div><b>${sp.sentences}</b></div>
        <div class="stat"><div class="k">متوسط النتيجة</div><b>${sp.avg===null?'—':sp.avg+'%'}</b><div class="sub">${sp.scored} محاولة مصححة</div></div>
        <div class="stat"><div class="k">أحسن نتيجة</div><b>${sp.scored?sp.best+'%':'—'}</b></div>
      </div>
      ${sp.weak.length?`<div class="row" style="gap:.3rem;flex-wrap:wrap;margin-top:.7rem"><span class="tiny">كلمات كتغلط فيها:</span>${sp.weak.map(w=>`<span class="chip chip-err de">${esc(w.w)}</span>`).join('')}</div>`
        :`<p class="tiny" style="margin:.5rem 0 0">${sp.scored?'ما كايناش كلمة واحدة كتغلط فيها بزاف.':'النتيجة كتظهر منين المتصفح كيدعم التعرّف على الكلام.'}</p>`}`
      :`<p class="small" style="margin:.4rem 0 0">سمع الجملة، عاودها بصوتك، وشوف الكلمات اللي فاتوك — والتسجيل كيبقى فالجهاز.</p>`}
    </div>

    <div style="margin-top:1.2rem">
      <div class="row-between"><div class="h3">الشارات</div><span class="tiny">${earned.length}/${(await import('../core.js')).BADGES.length}</span></div>
      <div class="badge-grid" style="margin-top:.6rem">
        ${(await import('../core.js')).BADGES.map(b=>`<div class="badge ${earned.includes(b.id)?'':'locked'}"><div class="ic">${ICON[b.ic]||ICON.star}</div><b>${b.name}</b><span>${b.desc}</span></div>`).join('')}
      </div>
    </div>

    <div style="margin-top:1.4rem">
      <div class="row-between"><div class="h3">الامتحانات</div><a class="btn btn-sm btn-ghost" href="#/exam">مركز الامتحانات</a></div>
      ${exams.length?`<div class="list-plain" style="margin-top:.6rem">${exams.map(([id,v])=>`<div class="row-between card card-pad" style="padding:.7rem .9rem">
        <div><b style="font-family:var(--f-lat)">${id}</b><div class="tiny">${fmtDate(v.at)} · ${v.right}/${v.max}</div></div>
        <div class="row"><span class="chip ${v.pct>=60?'chip-ok':''}">${v.pct}%</span><a class="btn btn-sm btn-ghost" href="#/exam/${id}/result">التفصيل</a></div>
      </div>`).join('')}</div>`:`<p class="small">مازال ما جربتي حتى امتحان. <a href="#/exam" style="color:var(--gold);font-weight:700">ابدأ بأول نموذج</a>.</p>`}
    </div>

    ${pct>=80?`<div class="callout" style="margin-top:1.4rem">
      <div class="h4" style="color:#F7F4EC">وصلتي لـ ${pct}% من ${readyLv.map(l=>l.name).join(' + ')}</div>
      <p>تقدر تاخد شهادة الإتمام ديال ألمانيتي (ماشي شهادة telc رسمية).</p>
      <a class="btn btn-primary btn-sm" href="#/cert/a1">شوف الشهادة</a>
    </div>`:`<div class="callout" style="margin-top:1.4rem">
      <div class="h4" style="color:#F7F4EC">الخطوة الجاية</div>
      <p>${nx?`باقي ليك ${nx.min- store.s.xp} نقطة باش توصل لرتبة «${nx.name}».`:'وصلتي لأعلى رتبة.'} كمّل درس ولا جوج كل نهار، وراجع البطاقات.</p>
      <a class="btn btn-primary btn-sm" href="#/learn">كمّل المسار</a>
    </div>`}
  </div>`,{active:'me'});
}

export async function planPage(){
  const c=await D.course();
  const lessons=c.modules.filter(m=>m.status==='ready').flatMap(m=>m.lessons);
  const p=store.s.profile;
  const plan=store.s.plan;
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">خطة الدراسة</div><h1 class="h2">خطة على قد وقتك</h1>
      <p class="lead" style="margin:0">دخل الهدف ديالك والوقت اللي عندك، والمنصة كتقسم ليك الدروس على الأيام حسب المستويات اللي مفتوحة.</p></div>
    <div class="card card-pad" style="margin-top:1rem">
      <div class="row-between"><div class="h4">مختبر السمع</div><a class="btn btn-sm btn-ghost" href="#/listen">افتح</a></div>
      <p class="tiny" style="margin:.3rem 0 0">إملاء واختيار المعنى على الصوت المسجل — السمع هنا ماشي من امتحان telc.</p>
    </div>
    <div class="card card-pad" style="margin-top:1rem">
      <div class="row-between"><div class="h4">قصص</div><a class="btn btn-sm btn-ghost" href="#/stories">افتح</a></div>
      <p class="tiny" style="margin:.3rem 0 0">أربع قصص قصيرة بالألمانية بترجمة عربية ومفردات.</p>
    </div>
    <form class="card card-pad" id="planForm">
      <label class="field"><span>سميتك (اختياري)</span><input class="input" name="name" value="${esc(p.name||'')}" placeholder="مثلاً يوسف"></label>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:.7rem">
        <label class="field"><span>دقائق فالنهار</span><select class="input" name="minutes">${[10,15,20,30,45,60].map(m=>`<option value="${m}" ${p.minutes==m?'selected':''}>${m} دقيقة</option>`).join('')}</select></label>
        <label class="field"><span>أيام فالأسبوع</span><select class="input" name="days">${[2,3,4,5,6,7].map(d=>`<option value="${d}" ${p.days==d?'selected':''}>${d} أيام</option>`).join('')}</select></label>
      </div>
      <label class="field"><span>تاريخ الهدف (امتحان ولا سفر)</span><input class="input" type="date" name="target" value="${p.targetDate||''}"></label>
      <button class="btn btn-primary btn-block" type="submit">${plan?'حدّث الخطة':'صاوب ليا خطة'}</button>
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
      el.querySelector('#planOut').innerHTML=renderPlan(plan,lessons);
      toast('تصاوبت الخطة');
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
  return `<div class="card card-pad" style="margin-top:1rem">
    <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
      <div class="h4">الخطة ديالك</div>
      <div class="row" style="gap:.35rem"><span class="chip">${plan.days} أيام/أسبوع</span><span class="chip">${plan.minutes} د/نهار</span>
      ${plan.target?`<span class="chip chip-gold">الهدف ${fmtDate(plan.target)}</span>`:''}</div>
    </div>
    ${next?`<div class="callout" style="margin-top:.8rem">
      <div class="tiny" style="color:rgba(245,241,230,.6)">اليوم · ${fmtDate(today)}</div>
      <div class="h4" style="color:#F7F4EC;margin:.2rem 0">${next.lessons.length} درس</div>
      ${next.lessons.map(l=>`<div class="row" style="gap:.4rem;padding:.15rem 0"><span style="color:${doneIds.has(l.id)?'var(--gold-2)':'rgba(245,241,230,.8)'}">${doneIds.has(l.id)?'✓':'○'}</span>
        <a href="#/lesson/${l.id}" style="color:#F7F4EC;font-size:.88rem">${esc(l.title)}</a><span class="tiny" style="color:rgba(245,241,230,.5)">${l.minutes} د</span></div>`).join('')}
      <a class="btn btn-primary btn-sm" href="#/lesson/${next.lessons[0].id}">ابدأ</a>
    </div>`:`<p class="small" style="margin-top:.6rem">الخطة كاملة ولا وصلتي للهدف. ${doneIds.size}/${lessons.length} درس مكمل.</p>`}
    <div class="list-plain" style="margin-top:1rem;max-height:420px;overflow:auto">
      ${plan.schedule.slice(0,40).map(x=>`<div class="row-between" style="padding:.45rem 0;border-bottom:1px solid var(--line-2)">
        <span class="small">${fmtDate(x.date)}</span>
        <span class="tiny" style="text-align:end">${x.lessons.map(l=>esc(l.title)).join(' · ')}</span>
      </div>`).join('')}
    </div>
    ${plan.schedule.length>40?`<p class="tiny">+ ${plan.schedule.length-40} يوم آخر</p>`:''}
  </div>`;
}

export async function placementPage(){
  const data=await D.placement();
  const qs=data.questions;
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">اختبار تحديد المستوى</div><h1 class="h2">${qs.length} سؤال، ${esc(data.range||'من A1 حتى B2')}</h1>
      <p class="lead" style="margin:0">جاوب على اللي فاهم. ما كاينش وقت محدد، وما كاينش غش: النتيجة كتوريك منين تبدا.</p></div>
    <div class="bar" style="margin-bottom:1rem"><i id="pbar" style="width:0%"></i></div>
    <div id="stage"></div>
  </div>`,{active:'me'});
  return {html,mount:(el)=>{
    let i=0;const ans=[];const stage=el.querySelector('#stage'),pbar=el.querySelector('#pbar');
    const draw=()=>{
      if(i>=qs.length)return result();
      const q=qs[i];
      pbar.style.width=Math.round(i/qs.length*100)+'%';
      stage.innerHTML=`<div class="card card-pad">
        <div class="row-between"><span class="q-num">سؤال ${i+1} من ${qs.length}</span><span class="chip">${q.level.toUpperCase()}</span></div>
        <div class="ex-q" style="margin-top:.5rem;font-family:var(--f-lat);direction:ltr;text-align:left;font-size:1rem">${esc(q.q)}</div>
        <div class="ex-opts" style="margin-top:.7rem">${q.opts.map((o,j)=>`<button class="opt" data-p="${j}"><span class="k">${'ABC'[j]}</span><span style="font-family:var(--f-lat);direction:ltr">${esc(o)}</span></button>`).join('')}</div>
        <div class="row" style="justify-content:space-between;margin-top:.8rem">
          <button class="btn btn-sm btn-ghost" id="skip">ما عرفتش</button>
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
        <p style="color:rgba(245,241,230,.75);margin:.3rem 0 0">${label[rec]} · ${totalOk} من ${ans.length} صحيح</p>
      </div>
      <div class="card card-pad" style="margin-top:1rem">
        <div class="h4">التفصيل</div>
        <div class="skill-list" style="margin-top:.5rem">
          ${lv.map(l=>`<div class="skill"><span>${l.toUpperCase()}</span><div class="bar"><i style="width:${sc[l].n?Math.round(sc[l].ok/sc[l].n*100):0}%"></i></div><span class="v num">${sc[l].ok}/${sc[l].n}</span></div>`).join('')}
        </div>
        <p class="small" style="margin-top:.8rem">${rec==='a1'?'تبدا من A1: الأساسيات كاملة، ومن بعد كتطلع.':'المستوى اللي كتقدر تبدا منو هو '+rec.toUpperCase()+'. تقدر ديراً تبدا من A1 باش تسد الثغرات، ولا دوز ديركت للمستوى ديالك.'}</p>
        <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.8rem">
          <a class="btn btn-primary btn-sm" href="#/learn/${lvHref(target)}">${rec==='a1'?'ابدأ A1':'شوف '+rec.toUpperCase()}</a>
          <a class="btn btn-ghost btn-sm" href="#/learn/${lvHref('a1')}">دخل A1 على كل حال</a>
          <a class="btn btn-ghost btn-sm" href="#/plan">صاوب خطة</a>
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
  const [site,c]=await Promise.all([D.site(),D.course()]);
  const soonLv=c.levels.filter(l=>l.status!=='ready');
  const wa=`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}`;
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">الثمن</div><h1 class="h2">شنو كاين، وشنو غادي يجي</h1>
      <p class="lead" style="margin:0">بلا حيل: اللي كاين اليوم مفتوح ومجاني. النسخة الكاملة مازال ما طلقتش، وما غانطلبوش منك فلوس قبل ما تكون واجدة.</p></div>
    <div class="plans" style="margin-top:0">
      <div class="plan"><div class="row-between"><div class="h3">المجاني</div><span class="chip chip-ok">مفتوح دابا</span></div>
        <div class="price">0 <small>درهم</small></div>
        <ul><li>${c.levels.filter(l=>l.status==='ready').map(l=>l.name).join(' · ')||'—'} كاملين</li><li>القاموس بالنطق</li><li>بطاقات المفردات</li><li>كل الامتحانات التجريبية</li><li>خطة دراسة وشهادة إتمام داخلية</li></ul>
        <a class="btn btn-navy btn-block" href="#/learn">ابدأ دابا</a></div>
      <div class="plan hot"><div class="row-between"><div class="h3" style="color:#F7F4EC">النسخة الكاملة</div><span class="chip chip-gold">قيد الإطلاق</span></div>
        <div class="price">${site.premium.price} <small>${site.premium.currency} / ${site.premium.period}</small></div>
        <ul>${soonLv.length?`<li>${soonLv.map(l=>l.name).join(' · ')} كاملين</li>`:`<li>كل المستويات ${c.levels[0].name} → ${c.levels[c.levels.length-1].name}</li>`}<li>تصحيح الكتابة بالذكاء الاصطناعي</li><li>محادثة صوتية 24/7</li><li>جلسة مباشرة أسبوعية مع أستاذ</li><li>شهادة إتمام لكل مستوى</li><li>تحديثات شهرية</li></ul>
        <a class="btn btn-primary btn-block" href="${wa}" target="_blank" rel="noopener">سجّل اهتمامك على واتساب</a>
        <div class="note">بلا دفع دابا. منين تكون الخدمة واجدة، كنعيطو ليك ونتفقو.</div></div>
    </div>
    <div class="card card-pad" style="margin-top:1rem">
      <div class="h4">علاش ${site.premium.price} درهم فالسنة؟</div>
      <p class="small">معهد تقليدي كيكلف 3000-5000 درهم للمستوى الواحد. هنا عندك كل المستويات، بنماذج امتحانات، بثمن درس خصوصي واحد. الثمن مناسب حيت المحتوى مكتوب ومنظم، ماشي حيت كاين شي حاجة سحرية.</p>
      <div class="h4" style="margin-top:.8rem">شنو ما غانقولوش</div>
      <ul class="list-plain" style="margin-top:.4rem">
        <li><span class="ic">•</span><span>ما كاينش شهادة معتمدة من telc: هاديك كتاخدها غير من مركز امتحان رسمي.</span></li>
        <li><span class="ic">•</span><span>ما كاينش أساتذة دابا: المحتوى مكتوب، والتصحيح ذاتي مقابل نموذج.</span></li>
        <li><span class="ic">•</span><span>ما كاينش أرقام طلبة مخترعة: المنصة جديدة، والأرقام اللي كتشوف هي أرقام المحتوى.</span></li>
      </ul>
    </div>
  </div>`,{active:'me'});
}

export async function certPage(level){
  const c=await D.course();
  const lv=c.levels.find(x=>x.id===level)||c.levels[0];
  const lessons=c.modules.filter(m=>m.level===lv.id).flatMap(m=>m.lessons);
  const done=lessons.filter(l=>store.s.lessons[l.id]).length;
  const pct=lessons.length?Math.round(done/lessons.length*100):0;
  const name=store.s.profile.name||'—';
  const ok=pct>=80;
  const html=shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/me">تقدمي</a><span class="sep">/</span><span>شهادة ${lv.name}</span></div>
    <div class="cert">
      <div class="seal"><svg viewBox="0 0 64 64" style="width:30px;height:30px" aria-hidden="true"><path d="M13 47 32 15l19 32" fill="none" stroke="#C99B2E" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M22.5 47h19" stroke="#C99B2E" stroke-width="4.2" stroke-linecap="round"/></svg></div>
      <div class="tag" style="letter-spacing:.2em">ALMANITI · ألمانيتي</div>
      <h2>شهادة إتمام</h2>
      <p class="small" style="margin:.4rem 0 0">تشهد المنصة أن</p>
      <div class="name">${esc(name)}</div>
      <p class="small" style="margin:.6rem 0 0">أكمل ${done} من ${lessons.length} درساً فمستوى <b>${lv.name}</b> (${pct}%)</p>
      <p class="small">بتاريخ ${fmtDate(todayStr())}</p>
      <div class="foot">
        <b>ملاحظة مهمة:</b> هادي شهادة إتمام داخلية من ألمانيتي، كتوري التقدم ديالك فالمنصة.<br>
        ماشي شهادة معتمدة من telc ولا من أي جهة رسمية ألمانية، وما كتعوضش امتحان telc الرسمي.
      </div>
    </div>
    <div class="row no-print" style="gap:.5rem;justify-content:center;margin-top:1rem;flex-wrap:wrap">
      ${ok?`<button class="btn btn-navy" onclick="window.print()">طبع ولا صيفط PDF</button>`:`<a class="btn btn-primary" href="#/learn/${lv.id}">كمّل الدروس (${pct}% حتى دابا)</a>`}
      <a class="btn btn-ghost" href="#/me">ارجع</a>
    </div>
    ${ok?'':`<p class="tiny center" style="margin-top:.6rem">الشهادة كتتفتح منين تكمل 80% من الدروس.</p>`}
  </div>`,{active:'me'});
  return html;
}

export async function sourcesPage(){
  let data={sources:[]};
  try{data=await (await fetch('data/sources.json')).json();}catch(e){}
  const items=(data.sources||[]);
  return shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/">الرئيسية</a><span class="sep">/</span><span>المصادر والتراخيص</span></div>
    <div class="page-head"><div class="kicker">المصادر</div><h1 class="h2">المصادر والتراخيص</h1>
      <p class="lead" style="margin:0">كل الدروس والحوارات والتمارين وأسئلة الامتحانات فـ ألمانيتي مكتوبة لينا. هنا شنو استعملنا كمرجع، وشنو الرخصة ديال كل شي.</p></div>
    <div class="card card-pad">
      <div class="h4">المحتوى التعليمي</div>
      <p class="small">مكتوب كامل عند ألمانيتي، بلا نسخ ولا إعادة صياغة من كتاب ولا من موقع دورة. الصوت مولّد بصوت عصبي (de-DE) من النص ديالنا.</p>
      <hr class="divider">
      <hr class="divider">
      <div class="h4">الفرنسية A1</div>
      <p class="small">دروس الفرنسية (20 درس، قاموس من 426 كلمة، 766 تسجيل) مكتوبة من الصفر عند ألمانيتي: ما كاينش نص ولا حوار ولا تمرين منقول من شي كتاب ولا من شي موقع ديال دورات. القواعد مشروحة بالعربية بالكلام ديالنا، والصوت مولّد بصوت عصبي فرنسي (fr-FR) من النص ديالنا، بنفس الطريقة ديال الألمانية والإنجليزية. ما استعملناش حتى مرجع خارجي فالفرنسية، حيت ما كاينش شي حاجة منسوخة باش نذكر رخصتها.</p>
      <hr class="divider">
      <div class="h4">بنية الامتحانات</div>
      <p class="small">النماذج كتبنى على بنية امتحانات telc الرسمية (الأجزاء، عدد الأسئلة، الوقت، النقط، ومعدل النجاح)، والبنية ماشي محمية بحقوق المؤلف. ما كاينش حتى سؤال ولا نص ولا صوت من telc فهاد الموقع.</p>
      ${items.length?`<hr class="divider"><div class="h4">المراجع</div>
      <div class="list-plain" style="margin-top:.6rem">
        ${items.map(x=>`<div style="padding:.5rem 0;border-bottom:1px solid var(--line-2);text-align:start">
          <div style="font-weight:600;font-size:.9rem">${esc(x.title||x.id||'')}</div>
          ${x.author?`<div class="tiny">${esc(x.author)}</div>`:''}
          ${x.licence?`<div class="tiny" style="color:var(--gold)">${esc(x.licence)}</div>`:''}
          ${x.url?`<a class="tiny" href="${esc(x.url)}" target="_blank" rel="noopener" style="word-break:break-all">${esc(x.url)}</a>`:''}
          ${x.file?`<a class="btn btn-sm btn-ghost" href="${esc(x.file)}" download style="margin-top:.35rem">تحميل ملف التراخيص (${esc(String(x.file).split('/').pop())})</a>`:''}
          ${x.note&&!x.file?`<div class="tiny" style="white-space:pre-line;margin-top:.3rem">${esc(String(x.note).slice(0,600))}</div>`:''}
        </div>`).join('')}
      </div>`:''}
    </div>
  </div>`,{active:''});
}
