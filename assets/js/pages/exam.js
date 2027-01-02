import {ICON,esc,mix,store,toast,addXp,todayStr,checkBadges, arN, arNP, grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {count} from '../metrics.js';

const PART_AR={hoeren:'السمع',lesen:'القراءة',sprachbausteine:'القواعد والمفردات',schreiben:'الكتابة',sprechen:'المحادثة',
  hoerverstehen:'السمع',leseverstehen:'القراءة',
  sprechen1:'المحادثة · Teil 1',sprechen2:'المحادثة · Teil 2',sprechen3:'المحادثة · Teil 3',
  'sprechen-1':'المحادثة · Teil 1','sprechen-2':'المحادثة · Teil 2','sprechen-3':'المحادثة · Teil 3',
  sprechen_1:'المحادثة · Teil 1',sprechen_2:'المحادثة · Teil 2',sprechen_3:'المحادثة · Teil 3'};
const partLabel=(id)=>PART_AR[String(id||'').toLowerCase()]||String(id||'');
/* a reading item carries its whole notice in the question text: the review shows the
   opening of it, and the full wording is one tap away in the folded review below */
const clip=(t,n)=>{const s=String(t||'');return s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s;};
/* a title wraps as «نموذج على شكل» / «telc A1»: the model token never leaves its
   level alone on a line, and a date is one unbreakable token */
const titleHtml=t=>{
  const str=String(t||'');
  const i=str.indexOf('telc');
  if(i<0)return esc(str);
  return esc(str.slice(0,i))+'<span class="nb">'+esc(str.slice(i))+'</span>';
};
const dateHtml=d=>`<bdi class="nb">${esc(String(d||''))}</bdi>`;

/* ---- the part intro: layers, not one string -------------------------------
   The defect this replaces: the intro was one interpolated string, so the Arabic
   instruction and the German source text shared a single paragraph and a single
   direction. The paragraph took the Arabic direction and centred every line, so
   every line started at a different x and the German had no left edge to read
   from; a gap marker sat inside a word with no space around it, and the base text
   ran into the next sentence.
   A part's intro is now either a plain Arabic string, or a list of segments:
     {ar:'…'}                         the instruction: its own paragraph, its own colour
     {src:[{kind:'p',text:'…'}]}      the German: its own sheet, LTR, left aligned, Latin
     {src:[{kind:'sections',items:[{k:'A',text:'…'}]}]}   labelled sections, one per line
     {src:[{kind:'items',items:['…']}]}                    numbered sentences under the text
   A gap arrives as {{1}} and is drawn as a numbered blank with space around it, so a
   gap can never read as a glyph the font is missing. The minutes are the fourth
   layer and their own line, which is why the separator dot can no longer lead one. */
const gapChip=n=>`<span class="gm">${esc(String(n))}</span>`;
const deRun=s=>esc(String(s||'')).replace(/\{\{(\d+)\}\}/g,(m,n)=>gapChip(n));
const arRun=s=>mix(esc(String(s||''))).replace(/\u25a2\s*(\d+)/g,(m,n)=>gapChip(n));
const introSegments=p=>{const raw=p&&p.intro;return Array.isArray(raw)?raw:(raw?[{ar:String(raw)}]:[]);};
const introHasSource=p=>introSegments(p).some(s=>s&&Array.isArray(s.src)&&s.src.length);
function introBlock(b){
  if(!b)return '';
  if(b.kind==='items')return `<ol class="ex-src-items">${(b.items||[]).map(t=>`<li>${deRun(t)}</li>`).join('')}</ol>`;
  if(b.kind==='sections')return `<div class="ex-src-secs">${(b.items||[]).map(x=>`<p class="ex-src-sec"><span class="k">${esc(x.k||'')}</span>${deRun(x.text)}</p>`).join('')}</div>`;
  return `<p class="ex-src-p">${deRun(b.text)}</p>`;
}
/* a reading question's German quote, on the same sheet the intro's German uses, so a
   learner meets one system: the Arabic prompt keeps its own paragraph, the German gets
   its own LTR surface with a fixed left edge. The data carries it in `quote`, never in
   `q`: one string cannot be right-aligned as Arabic and left-aligned as German at once,
   which is what split the closing guillemet across the line in the first place. */
function qHtml(q){
  let h='';
  if(q&&q.q)h+=`<div class="ex-q">${arRun(q.q)}</div>`;
  if(q&&Array.isArray(q.quote)&&q.quote.length)
    h+=`<div class="ex-src" dir="ltr" lang="de">${q.quote.map(introBlock).join('')}</div>`;
  return h;
}

function introHtml(p){
  let h='<div class="ex-intro">';
  for(const s of introSegments(p)){
    if(s&&Array.isArray(s.src)&&s.src.length)h+=`<div class="ex-src" dir="ltr" lang="de">${s.src.map(introBlock).join('')}</div>`;
    else if(s&&s.ar)h+=`<p class="ex-intro-ar">${arRun(s.ar)}</p>`;
  }
  if(p&&p.minutes)h+=`<p class="ex-intro-meta">${arNP(p.minutes,'minute')}\u00a0لهذا\u00a0الجزء</p>`;
  return h+'</div>';
}

const key=id=>'almaniti.exam.'+id;
const loadRun=id=>{try{return JSON.parse(sessionStorage.getItem(key(id))||'null')}catch(e){return null}};
const saveRun=(id,v)=>{try{sessionStorage.setItem(key(id),JSON.stringify(v))}catch(e){}};

const H=()=>{if(!Array.isArray(store.s.examHistory))store.s.examHistory=[];return store.s.examHistory;};

/* the history card: every stored run with its own numbers, and per exam the last
   run against the best one, so progress is a comparison and not a memory */
function histCard(exams){
  const h=H();
  const titleOf=id=>{const x=(exams||[]).find(y=>y.id===id);return (x&&x.title)||((h.find(r=>r.id===id)||{}).title)||id;};
  if(!h.length)return `<div class="card card-pad" style="margin-top:var(--sp-5)">
    <div class="h4">سجل المحاولات</div>
    <p class="small" style="margin:.35rem 0 0">لم تخض امتحاناً بعد. كل محاولة تُسجَّل هنا بتاريخها ونقاطها ووقت انتهائها، ليكون عندك ما تقارن به بدل أن تتذكّر.</p>
  </div>`;
  const last=h.slice(-12).reverse();
  const byExam={};
  for(const r of h){(byExam[r.id]=byExam[r.id]||[]).push(r);}
  const rows=Object.entries(byExam).map(([id,runs])=>{
    const best=runs.reduce((a,b)=>(b.points>b.points?a=b:a),runs[0]);
    const lastRun=runs[runs.length-1];
    const prev=runs.length>1?runs[runs.length-2]:null;
    const d=prev?Math.round((lastRun.points-prev.points)*10)/10:null;
    return `<div class="ex-hrow">
      <div style="min-width:0"><b>${titleHtml(titleOf(id))}</b><div class="tiny">${runs.length} ${runs.length===1?'محاولة':'محاولات'} · آخرها ${dateHtml(lastRun.at)}</div></div>
      <div class="tiny">أفضل: <b class="num">${best.points}/${best.pointsMax}</b></div>
      <div class="tiny">آخر: <b class="num">${lastRun.points}/${lastRun.pointsMax}</b>${d!=null?` <span style="color:${d>0?'var(--ok)':(d<0?'var(--err)':'var(--muted)')}">${d>0?'+':''}${d}</span>`:''}</div>
    </div>`;
  }).join('');
  return `<div class="card card-pad" style="margin-top:var(--sp-5)">
    <div class="row-between"><div class="h4">سجل المحاولات</div><span class="chip">${h.length} ${h.length===1?'محاولة':'محاولات'} محفوظة</span></div>
    <div class="ex-hlist">${rows}</div>
    <details style="margin-top:.7rem"><summary class="small" style="cursor:pointer;color:var(--gold);font-weight:700">كل المحاولات (${last.length} الأحدث)</summary>
      <div class="ex-htable">
        ${last.map(r=>`<div class="ex-hrow">
          <div class="tiny">${dateHtml(r.at)}</div>
          <div class="tiny">${titleHtml(titleOf(r.id))}</div>
          <div class="tiny"><b class="num">${r.points}/${r.pointsMax}</b> · ${r.pct}%</div>
          <div class="tiny">${(r.timedOut||[]).length?`انتهى وقت ${r.timedOut.length} جزء`:'كل الأجزاء في وقتها'}</div>
        </div>`).join('')}
      </div>
    </details>
    <p class="tiny" style="margin:.6rem 0 0">النقاط هنا للأجزاء الموضوعية وحدها. والكتابة والمحادثة بلا رقم في كل محاولة، لأن أحداً لم يصححهما.</p>
  </div>`;
}

/* a gap-fill answer is typed, not chosen, so it is compared as text. One normaliser, in one
   place: trim, collapse spaces, case-fold, fold umlauts to their digraph so "Bär" and "Baer"
   and "ss" and "ß" are one answer, drop punctuation, and drop a leading article. The accepted
   forms live in the item's own key beside the canonical answer, so the why can always show
   the form that would have been right. */
function normAns(s){
  let t=String(s==null?'':s).toLowerCase();
  t=t.replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
  t=t.replace(/[.,;:!?'"„“”«»()\[\]{}\-–—\/]/g,' ');
  t=t.replace(/\s+/g,' ').trim();
  t=t.replace(/^(der|die|das|den|dem|des|ein|eine|einen|einem|einer)\s+/,'');
  return t;
}
function isRight(q,chosen){
  if(q&&q.gap){
    if(chosen==null||chosen==='')return false;
    const set=[q.gap.answer].concat(q.gap.accept||[]).map(normAns);
    return set.indexOf(normAns(chosen))>=0;
  }
  return chosen===q.a;
}
function answerText(q,chosen){
  if(q&&q.gap)return (chosen==null||chosen==='')?null:String(chosen);
  return null;
}

/* an option is either the whole advertisement or a letter pointing at one listed above
   the questions. The review should always read as the advertisement, never as a bare
   letter, so both shapes resolve through here. */
function boardOf(part,teil){
  if(!part)return [];
  const by=part.offersByTeil||{};
  const own=by[String(teil)]||by[teil];
  return own||part.offers||[];
}
function optText(part,opts,i,teil){
  const o=opts?opts[i]:undefined;
  if(o==null)return null;
  const t=String(o).trim();
  if(t.length<=3){
    const hit=boardOf(part,teil).find(x=>String(x.k).toLowerCase()===t.toLowerCase());
    if(hit)return `${hit.k} — ${hit.de}`;
  }
  return t;
}

export async function examIndex(){
  const [e,c]=await Promise.all([D.exams(),D.course()]);
  const done=store.s.exams;
  /* a paper can exist and still not be offered: C1 is finished but its Teil 3 is
     the wrong task type, so it waits off the list rather than teaching the wrong
     judgement. Its route still works for anyone holding the link. */
  const listed=(e.exams||[]).filter(x=>x.listed!==false);
  const have=new Set(listed.map(x=>x.level));
  const missing=c.levels.filter(l=>l.status==='ready'&&!have.has(l.id));
  const soonLv=c.levels.filter(l=>l.status!=='ready'&&!have.has(l.id));
  const html=shell(`<div class="page">
    <div class="page-band page-band--exam"><div class="band-art" aria-hidden="true"></div>
    <div class="page-head"><div class="kicker">مركز الامتحانات</div>
      <h1 class="h2">امتحانات تجريبية بمؤقت</h1>
      <p class="lead" style="margin:0">أربعة إلى خمسة أجزاء على شكل telc: قراءة، سمع، قواعد، كتابة، ومحادثة، ولكل جزء وقته. الأجزاء الموضوعية تُصحَّح آلياً بنقاط، والكتابة والمحادثة بلا رقم: نموذج جواب تقارن به.</p></div>
    </div>
    <div class="card ex-honest">
      <div class="ex-honest-top">
        <b>ما هذه الصفحة وما ليست</b>
        <button class="ex-more" id="ex-more" aria-expanded="false" aria-controls="ex-honest-full">المزيد</button>
      </div>
      <ul class="ex-honest-lines">
        <li>نماذج كتبناها بأنفسنا على بنية telc، وليست أوراقاً رسمية ولا تُنسب إليها.</li>
        <li>لا شهادة هنا: النتيجة لك وحدك في متصفحك، ولا جهة تعتمدها.</li>
        <li>الموضوعي يُصحَّح بنقاط، والكتابة والمحادثة بلا رقم.</li>
      </ul>
      <div class="ex-honest-full" id="ex-honest-full" hidden>
        <p>هذه نماذج كتبناها بأنفسنا على بنية امتحانات telc: الأجزاء، والوقت، والنقاط. وليست أوراق امتحان رسمية، ولا تُشترى من telc ولا تُنسب إليها.</p>
        <p>لا شهادة هنا: النتيجة رقم لك وحدك في متصفحك، ولا مصحح بشري يراها، ولا جهة تعتمدها.</p>
        <p>الأجزاء الموضوعية (السمع، القراءة، القواعد) تُصحَّح آلياً بنقاط. والكتابة والمحادثة لا يُعطى لهما رقم، لأن إعطاء رقم بلا مصحح كذب.</p>
      </div>
    </div>
    <!-- the shorter route is a second door, so it comes after the page has said what it
         is and what it is not: it used to sit above the title, where the first thing a
         learner met on the exam shelf was an offer to leave it -->
    <a class="ex-trainer-link" href="#/trainer">
      <div style="min-width:0"><b>تدريب على جزء واحد</b>
      <p>ليس شرطاً أن تخوض الامتحان كاملاً لتتدرّب. اختر جزءاً واحداً وأنجز تدريباً قصيراً بتصحيح فوري وسبب الجواب.</p></div>
      <span class="btn btn-sm btn-ghost">افتح التدريب ${ICON.arrow}</span>
    </a>
    <div class="exam-grid">
      ${listed.map(x=>{
        const r=done[x.id];
        return `<div class="exam-card ready">
          <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
            <div style="min-width:0"><div class="h3">${titleHtml(x.title)}</div><div class="tag ex-sub" style="margin-top:.15rem">${mix(esc(x.sub))}</div></div>
            ${r?`<span class="chip ${r.pct>=60?'chip-ok':''}">آخر نتيجة ${r.pct}%</span>`:'<span class="chip chip-gold">جديد</span>'}
          </div>
          <p class="small" style="margin:.2rem 0 0;max-width:66ch">${mix(esc(x.desc))}</p>
          <div class="exam-meta">
            <span class="chip">${arNP(x.duration,'minute')}</span>
            <span class="chip">${x.items} ${arN(x.items,'question')} موضوعي</span>
            ${x.total?`<span class="chip">${x.total} ${arN(x.total,'point')} · النجاح ${x.pass}</span>`:''}
          </div>
          <div class="row" style="gap:.35rem;flex-wrap:wrap;margin-top:.4rem"><span class="chip">نموذج DeutschSahla</span><span class="chip">بنية مستوحاة من telc</span>
            ${(()=>{const c=x.content||null;if(!c)return '';return c.fromTrainer?`<span class="chip chip-gold">${c.fromTrainer} من ${c.objective} ${arN(c.objective,'question')} من بنك التدريب</span>`:`<span class="chip">أسئلتها خاصة بها</span>`;})()}
          </div>
          <div class="tiny" style="margin-top:.3rem">الأجزاء وأوقاتها: ${x.parts.map(p=>`${esc(partLabel(p.id))} ${p.minutes?p.minutes+' د':'—'}`).join(' · ')}</div>
          <div class="row" style="gap:.5rem;padding-top:.85rem;border-top:1px solid var(--line-2);margin-top:auto">
            <a class="btn btn-sm btn-primary" href="#/exam/${x.id}">${r?'أعد الامتحان':'ابدأ الامتحان'} ${ICON.arrow}</a>
            ${r?`<a class="btn btn-sm btn-ghost" href="#/exam/${x.id}/result">شاهد النتيجة</a>`:''}
          </div>
        </div>`}).join('')}
      ${missing.length?`<div class="soon-box"><h3>${ICON.lock} ${missing.map(l=>l.name).join(' · ')}</h3><p>مستوياتها مفتوحة، ونماذج ${missing.map(l=>l.name).join(' · ')} في الطريق. وستكون الأجزاء بالشكل نفسه، بسمع أطول وكتابة بمقال.</p></div>`:''}
      ${soonLv.length?`<div class="soon-box"><h3>${ICON.lock} ${soonLv.map(l=>l.name).join(' · ')}</h3><p>هذه المستويات لم تُفتح بعد، وستأتي نماذجها مع المحتوى.</p></div>`:''}
    </div>
    ${histCard(listed)}
    <p class="tiny" style="margin-top:var(--sp-5)">${esc(e.notice)}</p>
  </div>`,{active:'exam'});
  /* the honesty card keeps its three lines and puts the long form behind one tap,
     so the first paper is on the first screen instead of below the fold */
  return {html,mount:(el)=>{
    const btn=el.querySelector('#ex-more'), full=el.querySelector('#ex-honest-full');
    if(!btn||!full)return;
    const short=el.querySelector('.ex-honest-lines');
    btn.addEventListener('click',()=>{
      const open=full.hidden;
      full.hidden=!open;
      if(short) short.hidden=open;      /* one or the other, never both */
      btn.setAttribute('aria-expanded',String(open));
      btn.textContent=open?'أقل':'المزيد';
    });
  }};
}

export async function examRun(id){
  const data=await D.exams();
  const ex=data.exams.find(x=>x.id===id);
  if(!ex)return shell(`<div class="page"><h1 class="h2">لم نجد هذا الامتحان</h1><a class="btn btn-navy" href="#/exam">ارجع</a></div>`,{active:'exam'});
  const run=loadRun(id);
  const html=shell(`
  <div class="page page-narrow">
    <div class="crumb"><a href="#/exam">الامتحانات</a><span class="sep">/</span><span>${titleHtml(ex.title)}</span></div>
    ${(()=>{const c=ex.content||null;if(!c)return '';return `<div class="ex-prov">${c.fromTrainer?`هذه الورقة ${c.objective} ${arN(c.objective,'question')} موضوعياً، ${c.fromTrainer} منها مأخوذة من بنك التدريب في الموقع و${c.fresh?`${c.fresh} جديدة`:'لا سؤال جديد فيها'}. أبقيناها كاملة بدل أن نقصّها، لتكون أقرب إلى ورقة حقيقية في الحجم والوقت. والأسئلة كلها من كتابتنا وليست من telc.`:`هذه الورقة ${c.objective} ${arN(c.objective,'question')} موضوعياً، كلها مكتوبة لهذه الورقة ولا تظهر في بنك التدريب.`}</div>`;})()}
    <div class="exam-run-head"><div class="wrap" style="max-width:none">
      <div style="flex:1"><div class="tiny" style="color:rgba(245,241,230,.6)" id="partName">${esc(ex.parts[0].name)}</div>
      <div class="bar" style="background:rgba(245,241,230,.15);margin-top:.35rem"><i id="pbar" style="width:0%"></i></div>
      <div class="tiny" id="ttimer" style="color:rgba(245,241,230,.55);margin-top:.3rem">الامتحان كله: --:--</div></div>
      <div style="text-align:center"><div class="timer" id="timer">--:--</div><div class="tiny" id="tlabel" style="color:rgba(245,241,230,.55)">وقت هذا الجزء</div></div>
    </div></div>
    <div class="part-nav" id="pnav">${ex.parts.map((p,i)=>`<button data-part="${i}" class="${i===0?'on':''}">${esc(partLabel(p.id))}${p.points?` <span class="num" style="opacity:.6">${p.points}</span>`:''}</button>`).join('')}</div>
    <div class="tiny" style="margin:.35rem 0 0">الرقم بعد اسم كل جزء هو نقاطه من ${ex.total}.</div>
    <div id="stage"></div>
    <div class="quiz-foot" style="position:sticky;bottom:calc(var(--tab) + 8px);background:var(--paper);padding:.7rem 0;border-top:1px solid var(--line);margin-top:1.5rem">
      <span class="tiny num" id="prog">0/${ex.items}</span>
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
  /* the clock does not start because the page opened. Opening a paper to look at its
     shape is not sitting it, so nothing is timed until the learner presses start. */
  if(!run){
    const stage0=el.querySelector('#stage');
    el.querySelector('#timer').textContent='--:--';
    el.querySelector('#ttimer').textContent='الامتحان كله: '+ex.duration+' دقيقة';
    el.querySelector('#tlabel').textContent='لم يبدأ بعد';
    stage0.innerHTML=`<div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">${esc(ex.title)}</div>
      <p class="small" style="margin:.4rem 0 .6rem">هذه الورقة ${grp(ex.duration)} ${arN(ex.duration,'minute')}. المؤقّت لا يعمل حتى تضغط «ابدأ الآن»، ويتوقّف إن خرجت من الصفحة ويرجع كما كان عندما تعود. وما تسجّله محفوظ.</p>
      <button class="btn btn-primary" id="startExam">ابدأ الآن</button></div>`;
    let cleanup=()=>{};
    stage0.querySelector('#startExam').addEventListener('click',()=>{
      /* a paper counts as sat when the clock starts, not when it is opened */
      count('exam');
      saveRun(ex.id,{answers:{},endsAt:Date.now()+ex.duration*60000,partEnds:{},locked:[],startedAt:Date.now(),seenAt:Date.now()});
      cleanup=mountExam(el,ex,loadRun(ex.id));
    });
    return ()=>cleanup();
  }
  /* time spent away from the page is not time spent on the paper: the deadlines move
     forward by exactly the length of the absence */
  const away=run.seenAt?Math.max(0,Date.now()-run.seenAt):0;
  const answers=run.answers?run.answers:{};
  const endsAt=(run.endsAt?run.endsAt:Date.now()+ex.duration*60000)+away;
  const partEnds={};
  for(const k of Object.keys(run.partEnds||{})) partEnds[k]=run.partEnds[k]+away;
  const locked=new Set(run.locked||[]);
  const persist=()=>saveRun(ex.id,{answers,endsAt,partEnds,locked:[...locked],startedAt:run.startedAt||Date.now(),seenAt:Date.now()});
  persist();
  const stage=el.querySelector('#stage'),timer=el.querySelector('#timer'),ttimer=el.querySelector('#ttimer'),
        tlabel=el.querySelector('#tlabel'),pbar=el.querySelector('#pbar'),prog=el.querySelector('#prog'),partName=el.querySelector('#partName');

  const totalQ=ex.items;
  const answeredCount=()=>Object.values(answers).filter(v=>v!==undefined&&v!==null&&v!=='').length;
  const fmt=ms=>{const l=Math.max(0,ms);return String(Math.floor(l/60000)).padStart(2,'0')+':'+String(Math.floor(l%60000/1000)).padStart(2,'0');};

  const draw=()=>{
    const p=ex.parts[cur];
    /* a part gets its own deadline the first time it is opened; it is stored, so a
       reload does not hand back a fresh clock */
    if(p.minutes&&partEnds[cur]==null){partEnds[cur]=Date.now()+p.minutes*60000;persist();}
    const isLocked=locked.has(cur);
    partName.textContent=partLabel(p.id)+' · '+p.name;
    el.querySelectorAll('#pnav button').forEach((b,i)=>{b.classList.toggle('on',i===cur);});
    pbar.style.width=Math.round((cur+1)/ex.parts.length*100)+'%';
    prog.textContent=`${answeredCount()}/${totalQ} مسجّل`;
    let h=`<div class="card card-pad" style="margin-top:var(--sp-5)"><div class="row-between"><div class="h4">${esc(partLabel(p.id))}</div>${p.points?`<span class="chip chip-gold">${p.points} ${arN(p.points,'point')}</span>`:''}</div>
      ${introHtml(p)}
      ${(p.offers&&p.offers.length&&!p.offersByTeil)?`<div class="ex-offers" aria-label="الإعلانات">${p.offers.map(o=>`<div class="ex-offer"><span class="k">${esc(o.k||'')}</span><span class="de" dir="ltr">${esc(o.de||'')}</span></div>`).join('')}</div>`:''}`;
    if(isLocked){
      h+=`<div class="ls-note" style="margin-bottom:.7rem">انتهى وقت هذا الجزء، وأُقفل. ما سجّلته فيه محفوظ، والباقي بلا جواب.</div>`;
    }
    if(p.type==='mcq'||p.type==='listen'){
      h+=p.questions.map((q,qi)=>{
        const k=p.id+':'+qi;
        const prev=qi>0?p.questions[qi-1].teil:null;
        const head=(q.teil&&q.teil!==prev)?`<div class="tag" style="margin-top:var(--sp-5);color:var(--gold-text)">Teil ${q.teil}${q.teilTitle?' · '+esc(q.teilTitle):''}</div>${(()=>{const b=boardOf(p,q.teil);return (p.offersByTeil&&b.length)?`<div class="ex-offers" aria-label="الإعلانات">${b.map(o=>`<div class="ex-offer"><span class="k">${esc(o.k||'')}</span><span class="de" dir="ltr">${esc(o.de||'')}</span></div>`).join('')}</div>`:'';})()}`:'';
        return `${head}<div class="q-block"><div class="q-num">سؤال ${qi+1}</div>
          ${q.text?`<div class="ex-why" style="margin-bottom:.5rem;background:var(--line-2)"><div class="de" style="white-space:pre-line">${esc(q.text)}</div></div>`:''}
          ${qHtml(q)}
          ${q.say?`<div class="listen-box"><button class="audio-btn" data-say="${esc(q.say)}">${ICON.speaker}</button><div class="txt">اسمع الجملة (يمكنك إعادتها)</div></div>`:''}
          ${(()=>{
            /* when the answers are references into a list of advertisements, the option is
               the letter itself: a compact row of letters reads faster than nine buttons
               each repeating a letter it already carries. */
            const compact=(q.opts||[]).every(o=>String(o).length<=3);
            const btn=(o,j)=>`<button class="opt ${answers[k]===j?'sel':''}" data-ans="${k}" data-v="${j}" ${isLocked?'disabled':''}>${compact?`<span class="k only" dir="ltr">${esc(String(o))}</span>`:`<span class="k">${/^\s*[xX]\s*[—–-]/.test(o)?'x':('ABCDE'[j]||'')}</span><span dir="auto">${esc(o)}</span>`}</button>`;
            if(q.gap)return `<div class="ex-gap"><input class="input" dir="ltr" data-gap="${k}" value="${esc(answers[k]||'')}" ${isLocked?'disabled':''} placeholder="…" autocomplete="off" spellcheck="false">${q.gap.hint?`<div class="tiny">${mix(esc(q.gap.hint))}</div>`:''}</div>`;
            return `<div class="ex-opts${compact?' ex-opts-letters':''}">${q.opts.map(btn).join('')}</div>`;
          })()}</div>`;
      }).join('');
    }else if(p.type==='write'||p.type==='speak'){
      h+=`<div class="ls-note" style="margin-bottom:.7rem">هذا الجزء لا يُصحَّح آلياً ولا يراه مصحح بشري: تقارنه بنموذج الجواب بنفسك.</div>`;
      h+=p.tasks.map(t=>`<div class="q-block">
        <div class="row-between"><div class="h4">${esc(t.title)}</div>${t.points?`<span class="chip">${t.points} ${arN(t.points,'point')}</span>`:''}</div>
        <p class="small">${mix(esc(t.prompt))}</p>
        ${p.type==='write'?`<textarea class="input" dir="ltr" data-write="${t.id}" placeholder="اكتب هنا…" ${isLocked?'disabled':''}>${esc((answers['w:'+t.id])||'')}</textarea>`
          :`<div class="listen-box"><button class="audio-btn" data-say="${esc(t.model)}">${ICON.speaker}</button><div class="txt">اسمع النموذج ثم أعد بصوتك</div></div>`}
        <details style="margin-top:.6rem"><summary class="small" style="cursor:pointer;color:var(--gold);font-weight:700">شاهد نموذج الجواب${(m=>{const w=(m||'').trim().split(/\s+/).filter(Boolean).length;return w?` · ${grp(w)} ${arN(w,'word')}`:'';})(t.model)}</summary>
          <div class="ex-why" style="margin-top:.4rem"><div class="de" style="white-space:pre-line">${esc(t.model)}</div></div>
          ${t.redemittel?`<div class="row" style="flex-wrap:wrap;gap:.3rem;margin-top:.5rem">${t.redemittel.map(r=>`<span class="chip redem">${esc(r)}</span>`).join('')}</div>`:''}
        </details>
      </div>`).join('');
    }
    h+='</div>';
    stage.innerHTML=h;
    stage.querySelectorAll('[data-ans]').forEach(b=>b.addEventListener('click',()=>{
      if(locked.has(cur))return;
      answers[b.dataset.ans]=+b.dataset.v;
      persist();
      b.closest('.ex-opts').querySelectorAll('[data-ans]').forEach(x=>x.classList.remove('sel'));
      b.classList.add('sel');prog.textContent=`${answeredCount()}/${totalQ} مسجّل`;
    }));
    stage.querySelectorAll('[data-gap]').forEach(t=>t.addEventListener('input',()=>{
      if(locked.has(cur))return;
      answers[t.dataset.gap]=t.value;
      persist();
      prog.textContent=`${answeredCount()}/${totalQ} مسجّل`;
    }));
    stage.querySelectorAll('[data-write]').forEach(t=>t.addEventListener('input',()=>{
      if(locked.has(cur))return;
      answers['w:'+t.dataset.write]=t.value;
      persist();
    }));
  };
  el.querySelectorAll('#pnav button').forEach(b=>b.addEventListener('click',()=>{cur=+b.dataset.part;draw();window.scrollTo({top:120,behavior:'smooth'});}));
  el.querySelector('#prev').addEventListener('click',()=>{if(cur>0){cur--;draw();}});
  el.querySelector('#next').addEventListener('click',()=>{if(cur<ex.parts.length-1){cur++;draw();window.scrollTo({top:120,behavior:'smooth'});}});
  el.querySelector('#submit').addEventListener('click',()=>{
    const un=totalQ-answeredCount();
    if(un>0&&!confirm(`بقي ${un} ${arN(un,'question')} بلا جواب. هل تريد التسليم؟`))return;
    count('exam_done');
    finish(ex,answers,[...locked],partEnds);
  });
  const lockPart=i=>{
    locked.add(i);persist();
    const p=ex.parts[i];
    toast(`انتهى وقت ${partLabel(p.id)}`);
    if(i===cur)draw();
  };
  const tick=()=>{
    const now=Date.now();
    const totalLeft=endsAt-now;
    ttimer.textContent='الامتحان كله: '+fmt(totalLeft);
    const p=ex.parts[cur];
    if(p&&p.minutes&&partEnds[cur]!=null){
      const partLeft=partEnds[cur]-now;
      timer.textContent=fmt(partLeft);
      tlabel.textContent='وقت هذا الجزء';
      timer.classList.toggle('low',partLeft<60000);
      if(partLeft<=0&&!locked.has(cur))lockPart(cur);
    }else{
      timer.textContent=fmt(totalLeft);
      tlabel.textContent='وقت الامتحان';
      timer.classList.toggle('low',totalLeft<5*60000);
    }
    if(totalLeft<=0){clearInterval(iv);toast('انتهى وقت الامتحان. سلّمنا ما سجّلت.');finish(ex,answers,[...locked],partEnds);}
  };
  const iv=setInterval(tick,1000);tick();
  draw();
  return ()=>{clearInterval(iv);persist();};
}

/* the run before this one, so the result can say what changed instead of standing alone */
function prevLine(exId,rec){
  const h=H().filter(r=>r.id===exId);
  if(h.length<2)return '';
  const prev=h[h.length-2];
  const d=Math.round((rec.points-prev.points)*10)/10;
  const same=rec.points===prev.points;
  return `<div class="ex-prev" style="margin-top:.6rem">
    <span class="chip">المحاولة السابقة: ${prev.points}/${prev.pointsMax} · ${dateHtml(prev.at)}</span>
    <span class="chip ${same?'':(d>0?'chip-ok':'chip-err')}">${same?'بلا تغيير':(d>0?'+'+d+' نقطة':d+' نقطة')}</span>
    <span class="tiny">${h.length} ${h.length===1?'محاولة':'محاولات'} مسجّلة لهذا النموذج.</span>
  </div>`;
}

function finish(ex,answers,lockedParts,partEnds){
  const parts={};let right=0,max=0,points=0,pointsMax=0;
  for(const p of ex.parts){
    if(p.type==='mcq'||p.type==='listen'){
      let r=0;
      p.questions.forEach((q,qi)=>{if(isRight(q,answers[p.id+':'+qi]))r++;});
      const pp=p.points!=null?p.points:p.questions.length;
      const earned=p.questions.length?Math.round(r/p.questions.length*pp*2)/2:0;
      parts[p.id]={right:r,max:p.questions.length,points:earned,pointsMax:pp,teile:p.teile||1};
      right+=r;max+=p.questions.length;points+=earned;pointsMax+=pp;
    }else if(p.type==='write'||p.type==='speak'){
      parts[p.id]={right:null,max:null,points:0,pointsMax:p.points||0,self:true,teile:p.teile||1};
    }
  }
  /* the mistakes as data, not as a number: one entry per wrong item, with the part, the
     item, what was chosen and what is right. Nothing stores it yet beyond this browser, but
     when the database lands the shape it needs is already here. */
  const review=[];
  for(const p of ex.parts){
    if(p.type!=='mcq'&&p.type!=='listen')continue;
    p.questions.forEach((q,qi)=>{
      const chosen=answers[p.id+':'+qi];
      if(isRight(q,chosen))return;
      review.push({part:p.id,teil:q.teil||null,item:qi+1,qid:q.id||null,
        chosen:chosen===undefined?null:chosen,
        correct:q.gap?null:q.a,
        chosenText:q.gap?answerText(q,chosen):(chosen===undefined?null:optText(p,q.opts,chosen,q.teil)),
        correctText:q.gap?q.gap.answer:optText(p,q.opts,q.a,q.teil),
        why:q.why||null});
    });
  }
  const pct=max?Math.round(right/max*100):0;
  const passMark=pointsMax?Math.round(pointsMax*0.6*2)/2:null;
  const rec={exam:ex.id,pct,right,max,parts,points,pointsMax,passMark,review,
    passed:passMark!=null?points>=passMark:null,at:todayStr(),duration:ex.duration,
    telcTotal:ex.total||null,telcPass:ex.pass||null,
    timedOut:(lockedParts||[]).map(i=>ex.parts[i]&&ex.parts[i].id).filter(Boolean),
    spent:partEnds?Object.keys(partEnds).length:0};
  store.s.exams[ex.id]=rec;
  /* every run is kept, newest last, so the learner can compare runs rather than
     remember them: the last result alone cannot show progress */
  if(!Array.isArray(store.s.examHistory))store.s.examHistory=[];
  store.s.examHistory.push({id:ex.id,level:ex.level||'',title:ex.title,at:todayStr(),ts:Date.now(),
    pct,right,max,points,pointsMax,parts,timedOut:rec.timedOut});
  if(store.s.examHistory.length>60)store.s.examHistory=store.s.examHistory.slice(-60);
  store.save();addXp(40);checkBadges();
  location.hash=`#/exam/${ex.id}/result`;
}

export async function examResult(id){
  const data=await D.exams();
  const ex=data.exams.find(x=>x.id===id);
  const rec=store.s.exams[id];
  if(!ex||!rec)return shell(`<div class="page"><h1 class="h2">لا توجد نتيجة</h1><a class="btn btn-navy" href="#/exam">ارجع</a></div>`,{active:'exam'});
  const run=loadRun(id)||{answers:{}};
  const html=shell(`<div class="page page-narrow">
    <div class="result-hero">
      <div class="ar-kicker" style="color:rgba(245,241,230,.6)">${titleHtml(ex.title)}</div>
      <div class="big">${rec.points!=null?rec.points:rec.pct}<small>${rec.points!=null?'/'+(rec.pointsMax||0):'%'}</small></div>
      <p style="color:rgba(247,244,236,.94);margin:.4rem 0 0">${rec.right} من ${rec.max} جواب صحيح في الأجزاء الموضوعية${rec.passMark!=null?` · النجاح في هذا الجزء ${rec.passMark} ${arN(rec.passMark,'point')}`:''}</p>
      <div class="row" style="justify-content:center;gap:.4rem;margin-top:.8rem;flex-wrap:wrap">
        ${rec.passed!=null?`<span class="chip ${rec.passed?'chip-ok':''}">${rec.passed?'ناجح في الأجزاء الموضوعية':'لم تصل بعد إلى معدل النجاح'}</span>`:''}
        ${rec.telcTotal?`<span class="chip">مقياس النموذج كله (بالكتابة والمحادثة): ${rec.telcTotal} ${arN(rec.telcTotal,'point')} · العتبة ${rec.telcPass} — وليس حكماً على محاولتك</span>`:''}
        <span class="chip">${esc(rec.at)}</span>
      </div>
    </div>
    ${(()=>{
      /* the learner asked for «فين غلطتي بالضبط، ماشي غير النقطة»: the wrong items come
         before the breakdown, each with what was chosen, what is right, and one line why.
         Records written before this change have no review array, so it is rebuilt from the
         run's own answers rather than showing an empty box. */
      const wrong=rec.review||(()=>{
        const out=[];
        for(const p of ex.parts){
          if(p.type!=='mcq'&&p.type!=='listen')continue;
          p.questions.forEach((q,qi)=>{
            const chosen=run.answers[p.id+':'+qi];
            if(isRight(q,chosen))return;
            out.push({part:p.id,item:qi+1,
              chosenText:q.gap?answerText(q,chosen):(chosen===undefined?null:optText(p,q.opts,chosen,q.teil)),
              correctText:q.gap?q.gap.answer:optText(p,q.opts,q.a,q.teil),why:q.why||null});
          });
        }
        return out;
      })();
      if(!wrong.length)return `<div class="card card-pad" style="margin-top:var(--sp-5)">
        <div class="h4">${ICON.check} ما فيها غلطة</div>
        <p class="small" style="margin:.3rem 0 0">كل أجوبة الأجزاء الموضوعية صحيحة. جرّب النموذج الآخر، أو ارفع المستوى.</p></div>`;
      return `<div class="card card-pad" style="margin-top:var(--sp-5)" id="wrongCard">
        <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
          <div class="h4">فين غلطتي — ${wrong.length} ${arN(wrong.length,'question')}</div>
          <span class="tiny">السؤال، بعدها اللي جاوبت والصحيح وعلاش</span>
        </div>
        <div class="wrong-list">
        ${wrong.map(w=>{
          /* the question itself comes from the paper, not from the record: the record keeps
             the identifiers, and the wording stays in one place */
          const pp=ex.parts.find(x=>x.id===w.part);
          const qq=pp&&pp.questions?pp.questions[w.item-1]:null;
          return `<div class="wrong-row">
          <div class="wr-head"><span class="wr-part">${esc(partLabel(w.part))}${w.teil?' · Teil '+esc(String(w.teil)):''}</span><span class="wr-n">سؤال ${w.item}</span></div>
          ${qq&&qq.text?`<div class="wr-tx">${mix(esc(clip(qq.text,260)))}</div>`:''}
          ${qq&&!qq.text&&pp&&introHasSource(pp)?`<details class="wr-src"><summary class="tiny">النص الكامل للجزء</summary><div class="wr-tx">${introHtml(pp)}</div></details>`:''}
          ${qq&&qq.q?`<div class="wr-q">${mix(esc(clip(String(qq.q).replace(/^Teil \d+ · /,''),220)))}</div>`:''}
          <div class="wr-a"><span class="wr-lab">جاوبت</span><span class="wr-bad">${w.chosenText?esc(w.chosenText):'بلا جواب'}</span></div>
          <div class="wr-a"><span class="wr-lab">والصحيح</span><span class="wr-good">${esc(w.correctText||'')}</span></div>
          ${w.why?`<div class="wr-why">${mix(esc(w.why))}</div>`:''}
        </div>`;}).join('')}
        </div>
      </div>`;
    })()}
    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">التفصيل حسب الجزء</div>
      <div class="skill-list">
        ${Object.entries(rec.parts).map(([k,v])=>v.self?`<div class="skill"><span>${partLabel(k)}</span>
            <div class="bar"><i style="width:0%"></i></div><span class="v">بلا رقم</span></div>`:
          `<div class="skill"><span>${partLabel(k)}${v.teile>1?` <span class="tiny" dir="ltr">(${v.teile} Teile)</span>`:''}</span>
            <div class="bar"><i style="width:${v.max?Math.round(v.right/v.max*100):0}%"></i></div>
            <span class="v num">${v.right}/${v.max}${v.pointsMax?` · ${v.points}/${v.pointsMax} ن`:''}</span></div>`).join('')}
      </div>
      <p class="tiny" style="margin-top:.5rem">الكتابة والمحادثة لا تُحتسبان آلياً ولا رآهما مصحح: تقارنهما بنموذج الجواب. والنقاط أعلاه تُحتسب على الأجزاء الموضوعية وحدها، وعتبة 60% هي عتبة telc في هذه الأجزاء، لا حكم من telc على محاولتك.</p>
      ${prevLine(ex.id,rec)}
      <hr class="divider">
      <div class="h4">ما تفعله الآن</div>
      <ul class="list-plain" style="margin-top:.4rem">
        ${rec.pct<60?'<li><span class="ic">1</span><span>أعد دروس الوحدات التي أخطأت فيها، وخصوصاً القواعد.</span></li>':'<li><span class="ic">1</span><span>النتيجة جيدة. انتقل إلى النموذج الآخر لتختبر نفسك مرة أخرى.</span></li>'}
        <li><span class="ic">2</span><span>أضف الكلمات الجديدة إلى البطاقات، وراجعها كل يوم.</span></li>
        <li><span class="ic">3</span><span>شاهد نموذج الجواب في الكتابة والمحادثة، وقارن به ما كتبت أو قلت.</span></li>
      </ul>
      ${Object.entries(rec.parts).filter(([,v])=>v.self).length?`<hr class="divider">
      <div class="h4">الأجزاء التي لا رقم لها</div>
      <p class="small" style="margin:.35rem 0 .5rem">الكتابة والمحادثة في هذه المحاولة لم يصححهما أحد: لا مصحح آلي ولا بشري. اقرأ نموذج الجواب وقارن به ما كتبت أو قلت، ثم علّم بنفسك أنك فعلت — ولا يدخل ذلك في أي مجموع.</p>
      ${Object.entries(rec.parts).filter(([,v])=>v.self).map(([k])=>`<label class="wr-ci" style="padding:.35rem 0">
        <input type="checkbox" data-self="${esc(ex.id)}:${esc(k)}" ${(store.s.examSelf||{})[ex.id+':'+k]?'checked':''}>
        <span>قارنت ${partLabel(k)} بنموذج الجواب وتحققت منه بنفسي.</span></label>`).join('')}`:''}
      <div class="row" style="gap:.5rem;margin-top:var(--sp-5);flex-wrap:wrap">
        <a class="btn btn-sm btn-primary" href="#/exam/${ex.id}">أعد الامتحان</a>
        <a class="btn btn-sm btn-ghost" href="#/learn">ارجع للدروس</a>
        <a class="btn btn-sm btn-ghost" href="#/me">شاهد التقدم</a>
      </div>
    </div>
    <details class="card card-pad" style="margin-top:var(--sp-5)">
      <summary class="h4" style="cursor:pointer">مراجعة كل الأسئلة، واحدة واحدة</summary>
      <p class="tiny" style="margin:.2rem 0 .6rem">نموذج DeutschSahla على بنية telc الرسمية، لكنه ليس ورقة امتحان من telc. والأسئلة كلها مكتوبة عندنا.</p>
      ${ex.parts.filter(p=>p.type==='mcq'||p.type==='listen').map(p=>`<div style="margin-top:.9rem">
        <div class="tag">${esc(p.name)}</div>
        ${p.questions.map((q,qi)=>{
          const a=run.answers[p.id+':'+qi];const ok=isRight(q,a);
          const mine=q.gap?answerText(q,a):(a===undefined?undefined:q.opts[a]);
          const right=q.gap?q.gap.answer:q.opts[q.a];
          return `<div style="padding:.5rem 0;border-bottom:1px solid var(--line-2)">
            <div class="small" style="color:var(--ink);font-weight:600">${qi+1}. ${q.q?arRun(q.q):''}</div>
            ${Array.isArray(q.quote)&&q.quote.length?`<div class="ex-src" dir="ltr" lang="de">${q.quote.map(introBlock).join('')}</div>`:''}
            <div class="tiny" style="margin-top:.2rem">جوابك: <b style="color:${ok?'var(--ok)':'var(--err)'}">${(mine===undefined||mine===null||mine==='')?'بلا جواب':esc(mine)}</b>
            ${ok?'':' · الصحيح: <b style="color:var(--ok)">'+esc(right)+'</b>'}</div>
            ${q.why?`<div class="tiny">${mix(esc(q.why))}</div>`:''}
          </div>`}).join('')}
      </div>`).join('')}
    </details>
  </div>`,{active:'exam'});
  return {html,mount:(el)=>{
    el.querySelectorAll('[data-self]').forEach(c=>c.addEventListener('change',()=>{
      if(!store.s.examSelf||typeof store.s.examSelf!=='object')store.s.examSelf={};
      store.s.examSelf[c.dataset.self]=c.checked;
      store.save();
    }));
  }};
}
