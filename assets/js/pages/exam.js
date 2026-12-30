import {ICON,esc,mix,store,toast,addXp,todayStr,checkBadges} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const PART_AR={hoeren:'السمع',lesen:'القراءة',sprachbausteine:'القواعد والمفردات',schreiben:'الكتابة',sprechen:'المحادثة',
  hoerverstehen:'السمع',leseverstehen:'القراءة',
  sprechen1:'المحادثة · Teil 1',sprechen2:'المحادثة · Teil 2',sprechen3:'المحادثة · Teil 3',
  'sprechen-1':'المحادثة · Teil 1','sprechen-2':'المحادثة · Teil 2','sprechen-3':'المحادثة · Teil 3',
  sprechen_1:'المحادثة · Teil 1',sprechen_2:'المحادثة · Teil 2',sprechen_3:'المحادثة · Teil 3'};
const partLabel=(id)=>PART_AR[String(id||'').toLowerCase()]||String(id||'');

const key=id=>'almaniti.exam.'+id;
const loadRun=id=>{try{return JSON.parse(sessionStorage.getItem(key(id))||'null')}catch(e){return null}};
const saveRun=(id,v)=>{try{sessionStorage.setItem(key(id),JSON.stringify(v))}catch(e){}};

export async function examIndex(){
  const [e,c]=await Promise.all([D.exams(),D.course()]);
  const done=store.s.exams;
  const have=new Set((e.exams||[]).map(x=>x.level));
  const missing=c.levels.filter(l=>l.status==='ready'&&!have.has(l.id));
  const soonLv=c.levels.filter(l=>l.status!=='ready'&&!have.has(l.id));
  return shell(`<div class="page">
    <a class="callout" href="#/trainer" style="display:block;margin-bottom:1rem">
      <div class="h4">تدريب على جزء واحد</div>
      <p>ماشي واجب تدوز الامتحان كامل باش تتدرب. اختار جزء واحد ودير دريل قصير بتصحيح فوري وسبب الجواب.</p>
      <span class="btn btn-primary btn-sm">افتح التدريب ${ICON.arrow}</span>
    </a>
    <div class="page-head"><div class="kicker">مركز الامتحانات</div>
      <h1 class="h2">امتحانات تجريبية بمؤقت</h1>
      <p class="lead" style="margin:0">بنفس بنية telc: قراءة، سمع، قواعد، كتابة، ومحادثة. الأجزاء الموضوعية كتصحح أوتوماتيكيا، والكتابة والمحادثة عندهم نموذج جواب كتقارن بيه.</p></div>
    <div class="exam-grid">
      ${e.exams.map(x=>{
        const r=done[x.id];
        return `<div class="exam-card ready">
          <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
            <div style="min-width:0"><div class="h3">${esc(x.title)}</div><div class="tag" style="margin-top:.15rem">${esc(x.sub)}</div></div>
            ${r?`<span class="chip ${r.pct>=60?'chip-ok':''}">آخر نتيجة ${r.pct}%</span>`:'<span class="chip chip-gold">جديد</span>'}
          </div>
          <p class="small" style="margin:.2rem 0 0;max-width:66ch">${mix(esc(x.desc))}</p>
          <div class="exam-meta">
            <span class="chip">${x.duration} دقيقة</span>
            <span class="chip">${x.items} سؤال موضوعي</span>
            ${x.total?`<span class="chip">${x.total} نقطة · النجاح ${x.pass}</span>`:''}
          </div>
          <div class="tiny">بنية telc الرسمية: ${x.parts.map(p=>`${esc(partLabel(p.id))} ${p.minutes?p.minutes+' د':'—'}`).join(' · ')}</div>
          <div class="row" style="gap:.5rem;padding-top:.85rem;border-top:1px solid var(--line-2);margin-top:auto">
            <a class="btn btn-sm btn-primary" href="#/exam/${x.id}">${r?'عاود الامتحان':'ابدأ الامتحان'} ${ICON.arrow}</a>
            ${r?`<a class="btn btn-sm btn-ghost" href="#/exam/${x.id}/result">شوف النتيجة</a>`:''}
          </div>
        </div>`}).join('')}
      ${missing.length?`<div class="soon-box"><h3>${ICON.lock} ${missing.map(l=>l.name).join(' و ')}</h3><p>المستويات ديالهم مفتوحة، والنماذج ديال ${missing.map(l=>l.name).join(' و ')} فطريقهم. الأجزاء غادي يكونو بنفس الشكل، مع سمع أطول وكتابة بمقال.</p></div>`:''}
      ${soonLv.length?`<div class="soon-box"><h3>${ICON.lock} ${soonLv.map(l=>l.name).join(' و ')}</h3><p>هاد المستويات مازال ما تفتحوش، والنماذج ديالهم غادي تجي مع المحتوى.</p></div>`:''}
    </div>
    <p class="tiny" style="margin-top:1.2rem">${esc(e.notice)}</p>
  </div>`,{active:'exam'});
}

export async function examRun(id){
  const data=await D.exams();
  const ex=data.exams.find(x=>x.id===id);
  if(!ex)return shell(`<div class="page"><h1 class="h2">ما لقيناش هاد الامتحان</h1><a class="btn btn-navy" href="#/exam">ارجع</a></div>`,{active:'exam'});
  const run=loadRun(id);
  const html=shell(`
  <div class="page page-narrow">
    <div class="crumb"><a href="#/exam">الامتحانات</a><span class="sep">/</span><span>${esc(ex.title)}</span></div>
    <div class="exam-run-head"><div class="wrap" style="max-width:none">
      <div style="flex:1"><div class="tiny" style="color:rgba(245,241,230,.6)" id="partName">${esc(ex.parts[0].name)}</div>
      <div class="bar" style="background:rgba(245,241,230,.15);margin-top:.35rem"><i id="pbar" style="width:0%"></i></div></div>
      <div class="timer" id="timer">--:--</div>
    </div></div>
    <div class="part-nav" id="pnav">${ex.parts.map((p,i)=>`<button data-part="${i}" class="${i===0?'on':''}">${esc(partLabel(p.id))}${p.points?` <span class="num" style="opacity:.6">${p.points}</span>`:''}</button>`).join('')}</div>
    <div id="stage"></div>
    <div class="quiz-foot" style="position:sticky;bottom:calc(var(--tab) + 8px);background:var(--paper);padding:.7rem 0;border-top:1px solid var(--line);margin-top:1.5rem">
      <span class="tiny" id="prog">0/${ex.items}</span>
      <div class="row" style="gap:.4rem">
        <button class="btn btn-ghost btn-sm" id="prev">السابق</button>
        <button class="btn btn-navy btn-sm" id="next">التالي</button>
        <button class="btn btn-primary btn-sm" id="submit">سلّم</button>
      </div>
    </div>
  </div>`,{active:'exam'});
  return {html,mount:(el)=>mountExam(el,ex,run)};
}

function mountExam(el,ex,run){
  let cur=0;
  const answers=run&&run.answers?run.answers:{};
  const endsAt=run&&run.endsAt?run.endsAt:Date.now()+ex.duration*60000;
  saveRun(ex.id,{answers,endsAt,startedAt:run?run.startedAt:Date.now()});
  const stage=el.querySelector('#stage'),timer=el.querySelector('#timer'),pbar=el.querySelector('#pbar'),prog=el.querySelector('#prog'),partName=el.querySelector('#partName');

  const totalQ=ex.items;
  const answeredCount=()=>Object.values(answers).filter(v=>v!==undefined&&v!==null&&v!=='').length;

  const draw=()=>{
    const p=ex.parts[cur];
    partName.textContent=partLabel(p.id)+' · '+p.name;
    el.querySelectorAll('#pnav button').forEach((b,i)=>{b.classList.toggle('on',i===cur);});
    pbar.style.width=Math.round((cur+1)/ex.parts.length*100)+'%';
    prog.textContent=`${answeredCount()}/${totalQ} مسجّل`;
    let h=`<div class="card card-pad" style="margin-top:1rem"><div class="row-between"><div class="h4">${esc(partLabel(p.id))}</div>${p.points?`<span class="chip chip-gold">${p.points} نقطة</span>`:''}</div>
      <p class="small" style="margin:.3rem 0 .6rem">${mix(esc(p.intro||''))}${p.minutes?` · ${p.minutes} دقيقة`:''}</p>`;
    if(p.type==='mcq'||p.type==='listen'){
      h+=p.questions.map((q,qi)=>{
        const k=p.id+':'+qi;
        const prev=qi>0?p.questions[qi-1].teil:null;
        const head=(q.teil&&q.teil!==prev)?`<div class="tag" style="margin-top:1rem;color:var(--gold)">Teil ${q.teil}${q.teilTitle?' · '+esc(q.teilTitle):''}</div>`:'';
        return `${head}<div class="q-block"><div class="q-num">سؤال ${qi+1}</div>
          ${q.text?`<div class="ex-why" style="margin-bottom:.5rem;background:var(--line-2)"><div class="de" style="white-space:pre-line">${esc(q.text)}</div></div>`:''}
          <div class="ex-q">${mix(esc(q.q))}</div>
          ${q.say?`<div class="listen-box"><button class="audio-btn" data-say="${esc(q.say)}">${ICON.speaker}</button><div class="txt">سمع الجملة (تقدر تعاودها)</div></div>`:''}
          <div class="ex-opts">${q.opts.map((o,j)=>`<button class="opt ${answers[k]===j?'sel':''}" data-ans="${k}" data-v="${j}"><span class="k">${'ABCD'[j]}</span><span dir="auto">${esc(o)}</span></button>`).join('')}</div></div>`;
      }).join('');
    }else if(p.type==='write'||p.type==='speak'){
      h+=p.tasks.map(t=>`<div class="q-block">
        <div class="row-between"><div class="h4">${esc(t.title)}</div>${t.points?`<span class="chip">${t.points} نقطة</span>`:''}</div>
        <p class="small">${mix(esc(t.prompt))}</p>
        ${p.type==='write'?`<textarea class="input" data-write="${t.id}" placeholder="اكتب هنا…">${esc((answers['w:'+t.id])||'')}</textarea>`
          :`<div class="listen-box"><button class="audio-btn" data-say="${esc(t.model)}">${ICON.speaker}</button><div class="txt">اسمع النموذج، من بعد عاود بصوتك</div></div>`}
        <details style="margin-top:.6rem"><summary class="small" style="cursor:pointer;color:var(--gold);font-weight:700">شوف نموذج الجواب</summary>
          <div class="ex-why" style="white-space:pre-line;margin-top:.4rem">${esc(t.model)}</div>
          ${t.redemittel?`<div class="row" style="flex-wrap:wrap;gap:.3rem;margin-top:.5rem">${t.redemittel.map(r=>`<span class="chip">${esc(r)}</span>`).join('')}</div>`:''}
        </details>
      </div>`).join('');
    }
    h+='</div>';
    stage.innerHTML=h;
    stage.querySelectorAll('[data-ans]').forEach(b=>b.addEventListener('click',()=>{
      answers[b.dataset.ans]=+b.dataset.v;
      saveRun(ex.id,{answers,endsAt,startedAt:run?run.startedAt:Date.now()});
      b.closest('.ex-opts').querySelectorAll('[data-ans]').forEach(x=>x.classList.remove('sel'));
      b.classList.add('sel');prog.textContent=`${answeredCount()}/${totalQ} مسجّل`;
    }));
    stage.querySelectorAll('[data-write]').forEach(t=>t.addEventListener('input',()=>{
      answers['w:'+t.dataset.write]=t.value;
      saveRun(ex.id,{answers,endsAt,startedAt:run?run.startedAt:Date.now()});
    }));
  };
  el.querySelectorAll('#pnav button').forEach(b=>b.addEventListener('click',()=>{cur=+b.dataset.part;draw();window.scrollTo({top:120,behavior:'smooth'});}));
  el.querySelector('#prev').addEventListener('click',()=>{if(cur>0){cur--;draw();}});
  el.querySelector('#next').addEventListener('click',()=>{if(cur<ex.parts.length-1){cur++;draw();window.scrollTo({top:120,behavior:'smooth'});}});
  el.querySelector('#submit').addEventListener('click',()=>{
    const un=totalQ-answeredCount();
    if(un>0&&!confirm(`باقي ${un} سؤال بلا جواب. واش بغيت تسلّم؟`))return;
    finish(ex,answers);
  });
  const tick=()=>{
    const left=Math.max(0,endsAt-Date.now());
    const m=Math.floor(left/60000),s=Math.floor(left%60000/1000);
    timer.textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    timer.classList.toggle('low',left<5*60000);
    if(left<=0){clearInterval(iv);toast('سالا الوقت. كنصيفطو الجواب.');finish(ex,answers);}
  };
  const iv=setInterval(tick,1000);tick();
  draw();
  return ()=>clearInterval(iv);
}

function finish(ex,answers){
  const parts={};let right=0,max=0,points=0,pointsMax=0;
  for(const p of ex.parts){
    if(p.type==='mcq'||p.type==='listen'){
      let r=0;
      p.questions.forEach((q,qi)=>{if(answers[p.id+':'+qi]===q.a)r++;});
      const pp=p.points!=null?p.points:p.questions.length;
      const earned=p.questions.length?Math.round(r/p.questions.length*pp*2)/2:0;
      parts[p.id]={right:r,max:p.questions.length,points:earned,pointsMax:pp,teile:p.teile||1};
      right+=r;max+=p.questions.length;points+=earned;pointsMax+=pp;
    }else if(p.type==='write'||p.type==='speak'){
      parts[p.id]={right:null,max:null,points:0,pointsMax:p.points||0,self:true,teile:p.teile||1};
    }
  }
  const pct=max?Math.round(right/max*100):0;
  const passMark=pointsMax?Math.round(pointsMax*0.6*2)/2:null;
  store.s.exams[ex.id]={pct,right,max,parts,points,pointsMax,passMark,
    passed:passMark!=null?points>=passMark:null,at:todayStr(),duration:ex.duration,
    telcTotal:ex.total||null,telcPass:ex.pass||null};
  store.save();addXp(40);checkBadges();
  location.hash=`#/exam/${ex.id}/result`;
}

export async function examResult(id){
  const data=await D.exams();
  const ex=data.exams.find(x=>x.id===id);
  const rec=store.s.exams[id];
  if(!ex||!rec)return shell(`<div class="page"><h1 class="h2">ما كاينش نتيجة</h1><a class="btn btn-navy" href="#/exam">ارجع</a></div>`,{active:'exam'});
  const run=loadRun(id)||{answers:{}};
  return shell(`<div class="page page-narrow">
    <div class="result-hero">
      <div class="ar-kicker" style="color:rgba(245,241,230,.6)">${esc(ex.title)}</div>
      <div class="big">${rec.points!=null?rec.points:rec.pct}<small>${rec.points!=null?'/'+(rec.pointsMax||0):'%'}</small></div>
      <p style="color:rgba(245,241,230,.75);margin:.4rem 0 0">${rec.right} من ${rec.max} جواب صحيح فالأجزاء الموضوعية${rec.passMark!=null?` · النجاح فهاد الجزء ${rec.passMark} نقطة`:''}</p>
      <div class="row" style="justify-content:center;gap:.4rem;margin-top:.8rem;flex-wrap:wrap">
        ${rec.passed!=null?`<span class="chip ${rec.passed?'chip-ok':''}">${rec.passed?'ناجح فالأجزاء الموضوعية':'مازال ما وصلتيش لمعدل النجاح'}</span>`:''}
        ${rec.telcTotal?`<span class="chip">النموذج كامل: ${rec.telcTotal} نقطة · النجاح ${rec.telcPass}</span>`:''}
        <span class="chip">${esc(rec.at)}</span>
      </div>
    </div>
    <div class="card card-pad" style="margin-top:1rem">
      <div class="h4">التفصيل حسب الجزء</div>
      <div class="skill-list">
        ${Object.entries(rec.parts).map(([k,v])=>v.self?`<div class="skill"><span>${partLabel(k)}</span>
            <div class="bar"><i style="width:0%"></i></div><span class="v">تصحيح ذاتي</span></div>`:
          `<div class="skill"><span>${partLabel(k)}${v.teile>1?` <span class="tiny">(${v.teile} Teile)</span>`:''}</span>
            <div class="bar"><i style="width:${v.max?Math.round(v.right/v.max*100):0}%"></i></div>
            <span class="v num">${v.right}/${v.max}${v.pointsMax?` · ${v.points}/${v.pointsMax} ن`:''}</span></div>`).join('')}
      </div>
      <p class="tiny" style="margin-top:.5rem">الكتابة والمحادثة ما كيتحسبوش أوتوماتيكيا: كتقارنهم بنموذج الجواب. النقط فوق كتحسب على الأجزاء الموضوعية بوحدها، والنسبة ديال النجاح 60% كي كيما فـ telc.</p>
      <hr class="divider">
      <div class="h4">شنو دير دابا</div>
      <ul class="list-plain" style="margin-top:.4rem">
        ${rec.pct<60?'<li><span class="ic">1</span><span>عاود الدروس ديال الوحدات اللي غلطتي فيهم، وخصوصاً القواعد.</span></li>':'<li><span class="ic">1</span><span>النتيجة مزيانة. دوز للنموذج الآخر باش تختبر راسك مرة أخرى.</span></li>'}
        <li><span class="ic">2</span><span>زيد الكلمات الجديدة فالبطاقات، وراجعها كل نهار.</span></li>
        <li><span class="ic">3</span><span>شوف نموذج الجواب ديال الكتابة والمحادثة، وقارن معاه اللي كتبتي/قلتي.</span></li>
      </ul>
      <div class="row" style="gap:.5rem;margin-top:1rem;flex-wrap:wrap">
        <a class="btn btn-sm btn-primary" href="#/exam/${ex.id}">عاود الامتحان</a>
        <a class="btn btn-sm btn-ghost" href="#/learn">ارجع للدروس</a>
        <a class="btn btn-sm btn-ghost" href="#/me">شوف التقدم</a>
      </div>
    </div>
    <div class="card card-pad" style="margin-top:1rem">
      <div class="h4">مراجعة الأجوبة</div>
      <p class="tiny" style="margin:.2rem 0 .6rem">النموذج ديال ألمانيتي على بنية telc الرسمية، ولكن ماشي ورقة امتحان من telc. الأسئلة كلها مكتوبة عندنا.</p>
      ${ex.parts.filter(p=>p.type==='mcq'||p.type==='listen').map(p=>`<div style="margin-top:.9rem">
        <div class="tag">${esc(p.name)}</div>
        ${p.questions.map((q,qi)=>{
          const a=run.answers[p.id+':'+qi];const ok=a===q.a;
          return `<div style="padding:.5rem 0;border-bottom:1px solid var(--line-2)">
            <div class="small" style="color:var(--ink);font-weight:600">${qi+1}. ${mix(esc(q.q))}</div>
            <div class="tiny" style="margin-top:.2rem">جوابك: <b style="color:${ok?'var(--ok)':'var(--err)'}">${a===undefined?'بلا جواب':esc(q.opts[a])}</b>
            ${ok?'':' · الصحيح: <b style="color:var(--ok)">'+esc(q.opts[q.a])+'</b>'}</div>
            ${q.why?`<div class="tiny">${mix(esc(q.why))}</div>`:''}
          </div>`}).join('')}
      </div>`).join('')}
    </div>
  </div>`,{active:'exam'});
}
