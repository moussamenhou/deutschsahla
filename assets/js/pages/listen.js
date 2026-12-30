/* Almaniti — مختبر السمع (listening lab)
   Routes: #/listen · #/listen/dictate · #/listen/ear · #/listen/result
   Everything is built from audio that already exists: sentences and words are
   indexed in data/listening.json (build/listening.py) and played through the
   app's data/audio.json map. No new recordings. */
import {ICON,esc,store,toast,addXp,checkBadges,todayStr,fmtDate} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import * as LS from '../listen.js';

const MODE={d:{name:'إملاء',icon:'pen',href:'#/listen/dictate',title:'سمع واكتب'},
            w:{name:'المعنى',icon:'ear',href:'#/listen/ear',title:'سمع وختار'}};
const LV_AR={a1:'A1',a2:'A2',b1:'B1',b2:'B2',all:'كل المستويات','':'بلا مستوى'};
/* French runs the same lab on its own index; the voice is French, the levels are
   the ones that index actually has (fr-a1 in the course, a1 in the index). */
const FR=()=>D.getLang()==='fr';
const VOICE=()=>FR()?'فرنسي':'ألماني';
const SPELL=()=>FR()?'é / è / ê / à / ç / ù / œ':'ä / ö / ü / ß';
const levelsOf=(idx,c)=>FR()
  ? [...new Set([...Object.keys((idx.counts&&idx.counts.sentByLevel)||{}),
                 ...Object.keys((idx.counts&&idx.counts.wordsByLevel)||{}).filter(x=>x!=='all')]),'all']
  : [...c.levels.map(x=>x.id),'all'];
/* the stored level is per language; a level this language does not have falls
   back to its first one instead of showing an empty session */
function pickLevel(idx,c){
  const ls=levelsOf(idx,c),want=LS.activeLevel();
  if(ls.includes(want))return want;
  const first=ls.find(x=>x!=='all')||'all';
  LS.L().level=first;store.save();return first;
}
const lvLabel=l=>LV_AR[l]||String(l||'').toUpperCase();
const pctOf=(a,b)=>b?Math.round(a/b*100):0;
const speedChips=(cur,{step=false}={})=>`<div class="ls-pace" data-pace-group>
  ${LS.PACES.map(p=>`<button type="button" data-r="${p.r}" class="${Math.abs(p.r-cur)<.001?'on':''}"><b>×${p.r}</b><span>${p.label}</span></button>`).join('')}
  ${step?`<button type="button" class="ls-step" data-step="1" title="زيد السرعة خطوة">+</button>`:''}
</div>`;

/* ============================================================ index */
export async function listenIndex(){
  const [idx,c]=await Promise.all([LS.ready(),D.course()]);
  const l=LS.L();
  const level=pickLevel(idx,c);
  const cnt=LS.counts(idx,level);
  const sessions=l.stats.dict.n+l.stats.ear.n;
  const best=Math.max(l.best.dict||0,l.best.ear||0);
  const weak=LS.weakList();
  const ww=LS.weakWords();
  const levels=levelsOf(idx,c);

  const html=shell(`
  <div class="page">
    <div class="page-head">
      <div class="kicker">مختبر السمع</div>
      <h1 class="h2">سمع، كتب، وشوف شنو فاتك</h1>
      <p class="lead" style="margin:0">كلشي هنا مبني على الصوت اللي كاين فالمنصة: <b>${idx.counts.sent}</b> جملة و<b>${idx.counts.words}</b> كلمة مسجلين بصوت ${VOICE()}. ما زدناش حتى تسجيل جديد — غير رتبناهم باش تتمرن على الودن.</p>
    </div>

    <div class="hero-app">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div>
          <div class="ar-kicker" style="color:rgba(245,241,230,.55)">${sessions?'كمّل من هنا':'ابدا من هنا'} · ${lvLabel(level)}</div>
          <div class="h3" style="color:#F7F4EC;margin-top:.2rem">جلسة ${LS.SESSION} عناصر، ومن بعد نتيجة قصيرة</div>
        </div>
        <div class="row" style="gap:.4rem;flex-wrap:wrap">
          <a class="btn btn-primary" href="#/listen/dictate">إملاء ${ICON.arrow}</a>
          <a class="btn btn-ghost" href="#/listen/ear" style="color:#F5F1E6;border-color:rgba(245,241,230,.3)">المعنى</a>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b class="num" data-cnt-sent>${cnt.sent}</b><span>جملة فهاد المستوى</span></div>
        <div class="hero-stat"><b class="num" data-cnt-words>${cnt.words}</b><span>كلمة فهاد المستوى</span></div>
        <div class="hero-stat"><b class="num">${sessions}</b><span>جلسة مسجلة</span></div>
        <div class="hero-stat"><b class="num">${best}%</b><span>أحسن نتيجة</span></div>
      </div>
    </div>

    <div class="ls-settings card card-pad" style="margin-top:1rem">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div><div class="h4">المستوى</div><div class="tiny">الجمل والمفردات اللي غادي تسمع فالجلسة.</div></div>
        <div class="ls-chips" data-level-group>${levels.map(x=>`<button type="button" data-lv="${x}" class="${x===level?'on':''}">${lvLabel(x)}</button>`).join('')}</div>
      </div>
      <hr class="divider">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div><div class="h4">السرعة</div><div class="tiny">الصوت مسجل أصلاً بشوية من البطء. هادي كتطبق على كل تسميع فالجلسة.</div></div>
        ${speedChips(LS.pace(),{step:true})}
      </div>
    </div>

    <div class="ls-modes">
      <a class="ls-mode" href="#/listen/dictate">
        <span class="ls-mode-ic">${ICON.pen}</span>
        <div class="ls-mode-h"><b>${MODE.d.title}</b><span class="tag">DICTATION</span></div>
        <p>جملة كتسمع، وكتكتبها بلا ما تشوفها. التصحيح كيبيّن كل كلمة بوحدها: واش سمعتيها ولا فاتتك، مع الترجمة العربية.</p>
        <div class="ls-mode-foot"><span class="chip" data-cnt-sent2>${cnt.sent} جملة</span><span class="btn btn-sm btn-navy">ابدا ${ICON.arrow}</span></div>
      </a>
      <a class="ls-mode" href="#/listen/ear">
        <span class="ls-mode-ic">${ICON.ear}</span>
        <div class="ls-mode-h"><b>${MODE.w.title}</b><span class="tag">EAR TRAINING</span></div>
        <p>كلمة ولا جملة كتسمع، وكتختار المعنى من 4 اختيارات. ما كاينش ترجمة قبل ما تجاوب، وكل اختيار من نفس المستوى.</p>
        <div class="ls-mode-foot"><span class="chip" data-cnt-words2>${cnt.words} كلمة</span><span class="btn btn-sm btn-navy">ابدا ${ICON.arrow}</span></div>
      </a>
    </div>

    <div class="card card-pad" style="margin-top:1rem">
      <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
        <div class="h4">شنو فاتك</div>
        <span class="chip ${weak.length?'chip-gold':''}">${weak.length} عنصر · ${ww.length} كلمة</span>
      </div>
      <p class="small" style="margin:.3rem 0 .6rem">الكلمات اللي فاتوك فالجلسات اللي فاتو كيجيو هنا، وكيرجعو بوحدهم فالجلسات الجاية. تقدر تدير عليهم جلسة بوحدهم.</p>
      ${weak.length?`<div class="ls-weak">
        ${weak.slice(0,6).map(it=>`<div class="ls-weak-row">
          <button class="audio-btn" data-lplay="${esc(it.de)}" aria-label="اسمع">${ICON.speaker}</button>
          <div style="min-width:0;flex:1">
            <div class="de ls-weak-de">${esc(it.de)}</div>
            <div class="tiny">${esc(it.ar)}</div>
          </div>
          <div class="ls-weak-words">${(it.words||[]).slice(0,3).map(w=>`<span class="chip chip-err de">${esc(w)}</span>`).join('')}</div>
          <span class="tiny num">×${it.n||1}</span>
        </div>`).join('')}
      </div>
      <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.8rem">
        <a class="btn btn-sm btn-primary" href="#/listen/dictate?w=1">جلسة على اللي فاتك</a>
        <a class="btn btn-sm btn-ghost" href="#/listen/ear?w=1">تمرين المعنى عليهم</a>
      </div>`:`<div class="dict-empty" style="padding:1.2rem .5rem">مازال ما كاين حتى شي حاجة. منين تكمل أول جلسة، الكلمات اللي فاتوك كيجيو هنا.</div>`}
    </div>

    <div class="card card-pad" style="margin-top:1rem">
      <div class="h4">قواعد الإعادة، بصراحة</div>
      <ul class="list-plain" style="margin-top:.5rem">
        <li><span class="ic">1</span><span>تسميع أول + إعادة وحدة <b>عاديين</b>، وما كيتحسبوش ضدك.</span></li>
        <li><span class="ic">2</span><span>من التالت، كل تسميع كيتحسب وكيبان فكل سؤال وفالنتیجه: <span class="num">تسميعات: 3</span>.</span></li>
        <li><span class="ic">3</span><span>إلا سمعتي 3 مرات وجاوبتي صحيح، الجملة كتسجل فقائمة المراجعة — حيت الودن مازال ما شدّاتها من أول مرة.</span></li>
        <li><span class="ic">4</span><span>كل جملة فهاد المختبر عندها صوت أصلي من الدروس، والترجمة ديالها. ما كنخترعوش جمل.</span></li>
      </ul>
    </div>

    ${l.hist.length?`<div class="card card-pad" style="margin-top:1rem">
      <div class="row-between"><div class="h4">آخر الجلسات</div><span class="tiny">${l.hist.length}</span></div>
      <div class="ls-hist">${l.hist.slice(0,6).map(h=>`<div class="ls-hist-row">
        <span class="chip">${MODE[h.mode]?MODE[h.mode].name:h.mode}</span>
        <span class="tiny">${lvLabel(h.level)} · ${h.caught}/${h.total}</span>
        <span class="tiny num">×${h.pace}</span>
        <span class="chip ${h.pct>=80?'chip-ok':''}">${h.pct}%</span>
        <span class="tiny">${fmtDate(h.at)}</span>
      </div>`).join('')}</div>
    </div>`:''}
  </div>`,{active:'listen'});

  return {html,mount:(el)=>{
    const setC=(sel,v)=>{const n=el.querySelector(sel);if(n)n.textContent=v;};
    const redraw=(lv)=>{
      const k=LS.counts(idx,lv);
      setC('[data-cnt-sent]',k.sent);setC('[data-cnt-words]',k.words);
      setC('[data-cnt-sent2]',k.sent+' جملة');setC('[data-cnt-words2]',k.words+' كلمة');
    };
    el.querySelectorAll('[data-level-group] button').forEach(b=>b.addEventListener('click',()=>{
      el.querySelectorAll('[data-level-group] button').forEach(x=>x.classList.remove('on'));
      b.classList.add('on');LS.L().level=b.dataset.lv;store.save();redraw(b.dataset.lv);
    }));
    el.querySelectorAll('[data-pace-group] [data-r]').forEach(b=>b.addEventListener('click',()=>{
      LS.setPace(+b.dataset.r);
      el.querySelectorAll('[data-pace-group] [data-r]').forEach(x=>x.classList.toggle('on',x===b));
    }));
    const step=el.querySelector('[data-step]');
    if(step)step.addEventListener('click',()=>{
      const r=LS.stepPace(1);
      el.querySelectorAll('[data-pace-group] [data-r]').forEach(x=>x.classList.toggle('on',Math.abs(+x.dataset.r-r)<.001));
      toast(`السرعة دابا ×${r} · ${LS.paceLabel(r)}`);
    });
    el.querySelectorAll('[data-lplay]').forEach(b=>b.addEventListener('click',()=>LS.playItem(b.dataset.lplay,b,LS.pace())));
  }};
}

/* ============================================================ session */
function sessionShell(mode,title,body,extra=''){
  return shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/listen">مختبر السمع</a><span class="sep">/</span><span>${title}</span></div>
    <div class="ls-top">
      <div class="row-between">
        <span class="chip" id="ls-count">0/0</span>
        <span class="chip chip-gold" id="ls-plays">تسميعات: 0</span>
        <span class="tiny" id="ls-pace-note">السرعة ×${LS.pace()} · ${LS.paceLabel(LS.pace())}</span>
      </div>
      <div class="bar" style="margin-top:.5rem"><i id="ls-bar" style="width:0%"></i></div>
    </div>
    ${extra}
    <div id="ls-stage">${body}</div>
  </div>`,{active:'listen'});
}

const emptyCard=(mode)=>`<div class="card card-pad center">
  <div class="h3">ما لقيناش عناصر فهاد المستوى</div>
  <p class="small">بدّل المستوى ولا ختار «كل المستويات» باش تلقى عناصر أكثر.</p>
  <a class="btn btn-navy" href="#/listen">ارجع للمختبر</a></div>`;

export async function dictatePage(){return sessionPage('d');}
export async function earPage(){return sessionPage('w');}

async function sessionPage(mode){
  const idx=await LS.ready();
  const qs=new URLSearchParams((location.hash.split('?')[1]||''));
  const only=qs.get('w')?'weak':null;
  const level=pickLevel(idx,await D.course());
  const items=LS.buildSession(idx,mode,{level,only});
  const title=MODE[mode].title;
  if(!items.length){
    return {html:sessionShell(mode,title,emptyCard(mode)),mount:()=>{}};
  }
  const html=sessionShell(mode,title,`<div class="skeleton" style="height:320px;border-radius:20px"></div>`,
    only?`<div class="chip chip-gold" style="margin-bottom:.6rem">جلسة على اللي فاتك · ${items.length} عنصر</div>`:'');
  return {html,mount:(el)=>mountSession(el,{idx,mode,items,level})};
}

function mountSession(el,{idx,mode,items,level}){
  const stage=el.querySelector('#ls-stage');
  const cnt=el.querySelector('#ls-count'),bar=el.querySelector('#ls-bar'),
        playsChip=el.querySelector('#ls-plays'),paceNote=el.querySelector('#ls-pace-note');
  const state={i:0,plays:0,answers:[],started:Date.now(),opts:null,locked:false};

  const setProgress=()=>{
    cnt.textContent=`${state.i+1}/${items.length}`;
    bar.style.width=Math.round(state.i/items.length*100)+'%';
  };
  const setPlays=()=>{
    playsChip.textContent=`تسميعات: ${state.plays}`;
    playsChip.className='chip '+(state.plays>2?'chip-err':(state.plays>1?'chip-gold':''));
  };
  const setPaceNote=()=>{paceNote.textContent=`السرعة ×${LS.pace()} · ${LS.paceLabel(LS.pace())}`;};

  const wirePace=()=>{
    stage.querySelectorAll('[data-pace-group] [data-r]').forEach(b=>b.addEventListener('click',()=>{
      LS.setPace(+b.dataset.r);
      stage.querySelectorAll('[data-pace-group] [data-r]').forEach(x=>x.classList.toggle('on',x===b));
      setPaceNote();
    }));
    const st=stage.querySelector('[data-step]');
    if(st)st.addEventListener('click',()=>{
      const r=LS.stepPace(1);
      stage.querySelectorAll('[data-pace-group] [data-r]').forEach(x=>x.classList.toggle('on',Math.abs(+x.dataset.r-r)<.001));
      setPaceNote();toast(`السرعة دابلي ×${r}`);
    });
  };

  const listen=async(btn)=>{
    const it=items[state.i];
    const a=await LS.playItem(it.de,btn,LS.pace());
    if(a){state.plays++;setPlays();}
    return a;
  };

  const next=()=>{
    if(state.i>=items.length-1){finish();return;}
    state.i++;state.plays=0;state.locked=false;state.opts=null;
    draw();
    const btn=stage.querySelector('#ls-play');
    if(btn){ /* next item auto-plays inside the click, so it is a real gesture */
      listen(btn);
    }
  };

  const record=(caught,extra={})=>{
    const it=items[state.i];
    state.answers[state.i]={k:LS.itemKey(it.mode,it.de),mode:it.mode,de:it.de,ar:it.ar,
      level:it.level,lesson:it.lesson||'',plays:state.plays,caught,...extra};
  };

  const finish=()=>{
    const answers=state.answers.filter(Boolean);
    const caught=answers.filter(a=>a.caught).length;
    const total=answers.length||items.length;
    const pct=pctOf(caught,total);
    const res={at:todayStr(),mode,level,pace:LS.pace(),total,caught,pct,
      seconds:Math.round((Date.now()-state.started)/1000),items:answers};
    /* honest rule: an item caught only after three listens still goes back to review */
    LS.saveWeak(answers.filter(a=>!a.caught||a.plays>=3));
    LS.rememberSession(items);
    LS.saveResult(res);
    addXp(caught*3+(caught===total&&total?10:0));
    checkBadges();
    LS.stopAudio();
    location.hash='#/listen/result';
  };

  const corrHtml=(it,{caught,typed,missed,extra,spell,words,typedWords})=>{
    const slow=state.plays>=3;
    return `<div class="ls-corr">
      <div class="ls-verdict ${caught?'ok':'miss'}">
        <span class="ls-vic">${caught?ICON.check:'!'}</span>
        <div style="min-width:0">
          <b>${caught?'سمعتيها كاملة':'ما سمعتيش كل الكلمات'}</b>
          <span>${caught?(slow?'صحيحة، ولكن بعد 3 تسميعات ولا أكثر — غادي ترجع للمراجعة.':'صحيحة من أول مرة ولا بإعادة وحدة.'):`${missed.length} كلمة فاتوك من ${words.filter(w=>!w.gap).length}`}</span>
        </div>
      </div>
      <div class="ls-block">
        <div class="ls-lbl">${FR()?'الجملة الفرنسية':'الجملة الألمانية'}</div>
        <div class="ls-marked de" dir="ltr">${words.map(w=>`<span class="w ${w.hit?'hit':(w.gap?'gap':'miss')}">${esc(w.w)}</span>`).join(' ')}</div>
      </div>
      <div class="ls-ar">${esc(it.ar)}</div>
      ${typed?`<div class="ls-block">
        <div class="ls-lbl">اللي كتبتي</div>
        <div class="ls-marked de your" dir="ltr">${typedWords.map(w=>`<span class="w ${w.hit?'hit':(w.gap?'gap':'extra')}">${esc(w.w)}</span>`).join(' ')}</div>
      </div>`:''}
      ${missed.length?`<div class="ls-block">
        <div class="ls-lbl">الكلمات اللي فاتوك</div>
        <div class="ls-words">${LS.cleanWords(missed).map(w=>`<span class="chip chip-err de">${esc(w)}</span>`).join('')}</div>
      </div>`:`<div class="ls-block"><div class="ls-ok-note">${ICON.check} ما فاتك حتى كلمة</div></div>`}
      ${extra.length?`<div class="ls-note">زدت كلمات ما كايناش فالجملة: <span class="de">${extra.map(esc).join(' ')}</span></div>`:''}
      ${spell.length?`<div class="ls-note">الإملاء غير: <span class="de">${spell.map(esc).join(' ')}</span> — الودن سمعاتها، ولكن خاصها ${SPELL()}.</div>`:''}
      <div class="row" style="justify-content:space-between;gap:.5rem;margin-top:.9rem;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" data-lplay="${esc(it.de)}">${ICON.replay} عاود سمع</button>
        <button class="btn btn-primary" id="ls-next">${state.i>=items.length-1?'شوف النتيجة':'الجملة الجاية'} ${ICON.arrow}</button>
      </div>
    </div>`;
  };

  const drawDictation=()=>{
    const it=items[state.i];
    stage.innerHTML=`<div class="ls-card">
      <div class="ls-meta">
        <span class="chip">جملة ${state.i+1} من ${items.length}</span>
        <span class="chip">${lvLabel(it.level)}</span>
        ${it.wasWeak?'<span class="chip chip-gold">من اللي فاتك</span>':''}
        <span class="chip">${it.src==='dlg'?'من حوار':(it.src==='gra'?'من القاعدة':'من المفردات')}</span>
      </div>
      <button class="ls-play" id="ls-play" aria-label="اسمع الجملة">${ICON.speaker}<span>اسمع</span></button>
      <div class="ls-hint" id="ls-hint">اضغط باش تسمع الجملة. تسميع أول + إعادة وحدة عاديين.</div>
      <div class="ls-speed"><span class="ls-lbl">السرعة</span>${speedChips(LS.pace(),{step:true})}</div>
      <label class="ls-field">
        <span class="ls-lbl">اكتب اللي سمعتي (${FR()?'بالفرنسية':'بالألمانية'})</span>
        <textarea id="ls-answer" class="input de" dir="ltr" rows="2" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${FR()?'Je …':'Ich habe …'}"></textarea>
      </label>
      <div class="row" style="gap:.5rem;flex-wrap:wrap">
        <button class="btn btn-primary" id="ls-check">تحقق</button>
        <button class="btn btn-ghost" id="ls-give">ورّيني الجواب</button>
      </div>
      <div id="ls-corr" hidden></div>
    </div>`;
    setProgress();setPlays();
    const play=stage.querySelector('#ls-play'),answer=stage.querySelector('#ls-answer'),
          hint=stage.querySelector('#ls-hint'),corr=stage.querySelector('#ls-corr');
    play.addEventListener('click',async()=>{
      const a=await listen(play);
      if(a)hint.textContent=state.plays<=1?'تسميع أول. عندك إعادة وحدة عادية.':'هادي إعادة. من التالت، كل تسميع كيتحسب فالنتیجه.';
    });
    wirePace();
    const reveal=(gaveUp)=>{
      if(state.locked)return;
      state.locked=true;
      const typed=answer.value.trim();
      const m=LS.markDictation(it.de,typed);
      const caught=!gaveUp&&m.caught;
      record(caught,{typed,missed:m.missedWords,extra:m.extra});
      answer.disabled=true;
      stage.querySelector('#ls-check').disabled=true;
      stage.querySelector('#ls-give').disabled=true;
      corr.hidden=false;
      corr.innerHTML=corrHtml(it,{...m,caught,typed});
      corr.querySelector('#ls-next').addEventListener('click',next);
      corr.querySelectorAll('[data-lplay]').forEach(b=>b.addEventListener('click',()=>LS.playItem(b.dataset.lplay,b,LS.pace())));
      corr.scrollIntoView({behavior:'smooth',block:'nearest'});
    };
    stage.querySelector('#ls-check').addEventListener('click',()=>reveal(false));
    stage.querySelector('#ls-give').addEventListener('click',()=>reveal(true));
    answer.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();reveal(false);}});
  };

  const drawEar=()=>{
    const it=items[state.i];
    state.opts=LS.meaningOptions(idx,it,level);
    stage.innerHTML=`<div class="ls-card">
      <div class="ls-meta">
        <span class="chip">${state.i+1} من ${items.length}</span>
        <span class="chip">${lvLabel(it.level)}</span>
        <span class="chip">${it.mode==='w'?'كلمة':'جملة'}</span>
        ${it.wasWeak?'<span class="chip chip-gold">من اللي فاتك</span>':''}
      </div>
      <button class="ls-play" id="ls-play" aria-label="اسمع">${ICON.speaker}<span>اسمع</span></button>
      <div class="ls-hint" id="ls-hint">سمع، ومن بعد ختار المعنى. ما كاينش ترجمة قبل ما تجاوب.</div>
      <div class="ls-speed"><span class="ls-lbl">السرعة</span>${speedChips(LS.pace(),{step:true})}</div>
      <div class="ls-opts" id="ls-opts">
        ${state.opts.map((o,j)=>`<button class="ls-opt" data-opt="${j}"><span class="k">${'ABCD'[j]}</span><span dir="auto">${esc(o.ar)}</span></button>`).join('')}
      </div>
      <div id="ls-corr" hidden></div>
    </div>`;
    setProgress();setPlays();
    const play=stage.querySelector('#ls-play'),hint=stage.querySelector('#ls-hint'),corr=stage.querySelector('#ls-corr');
    play.addEventListener('click',async()=>{
      const a=await listen(play);
      if(a)hint.textContent=state.plays<=1?'تسميع أول. عندك إعادة وحدة عادية.':'هادي إعادة. من التالت، كل تسميع كيتحسب فالنتیجه.';
    });
    wirePace();
    stage.querySelectorAll('[data-opt]').forEach(b=>b.addEventListener('click',()=>{
      if(state.locked)return;
      state.locked=true;
      const j=+b.dataset.opt,ok=!!state.opts[j].ok;
      stage.querySelectorAll('[data-opt]').forEach(x=>{
        x.disabled=true;
        if(state.opts[+x.dataset.opt].ok)x.classList.add('right');
        else if(x===b)x.classList.add('wrong');
      });
      record(ok,{typed:'',missed:[]});
      corr.hidden=false;
      corr.innerHTML=`<div class="ls-corr">
        <div class="ls-verdict ${ok?'ok':'miss'}">
          <span class="ls-vic">${ok?ICON.check:'!'}</span>
          <div style="min-width:0"><b>${ok?'صحيح':'ماشي هو'}</b>
          <span>${ok?(state.plays>=3?'صحيح، ولكن بعد 3 تسميعات — غادي ترجع للمراجعة.':'صحيح من أول مرة ولا بإعادة وحدة.'):'المعنى الصحيح محدّد بالأخضر فوق.'}</span></div>
        </div>
        <div class="ls-block">
          <div class="ls-lbl">${it.mode==='w'?'الكلمة':'الجملة'}</div>
          <div class="ls-marked de" dir="ltr">${esc(it.de)}</div>
        </div>
        <div class="ls-ar">${esc(it.ar)}</div>
        <div class="row" style="justify-content:space-between;gap:.5rem;margin-top:.9rem;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" data-lplay="${esc(it.de)}">${ICON.replay} عاود سمع</button>
          <button class="btn btn-primary" id="ls-next">${state.i>=items.length-1?'شوف النتيجة':'الجاي'} ${ICON.arrow}</button>
        </div>
      </div>`;
      corr.querySelector('#ls-next').addEventListener('click',next);
      corr.querySelectorAll('[data-lplay]').forEach(x=>x.addEventListener('click',()=>LS.playItem(x.dataset.lplay,x,LS.pace())));
      corr.scrollIntoView({behavior:'smooth',block:'nearest'});
    }));
  };

  const draw=()=>{mode==='d'?drawDictation():drawEar();};
  draw();
  return ()=>LS.stopAudio();
}

/* ============================================================ result */
export async function listenResult(){
  const res=LS.lastResult();
  if(!res||!res.items){
    return shell(`<div class="page page-narrow"><div class="card card-pad center">
      <div class="h3">ما كايناش نتيجة دابا</div>
      <p class="small">دير جلسة سمع، ومن بعد كتجي هنا النتيجة.</p>
      <a class="btn btn-navy" href="#/listen">مختبر السمع</a></div></div>`,{active:'listen'});
  }
  const missed=res.items.filter(x=>!x.caught);
  const slow=res.items.filter(x=>x.caught&&x.plays>=3);
  const words=LS.cleanWords(missed.flatMap(x=>x.missed&&x.missed.length?x.missed:[x.de]));
  const oneListen=res.items.filter(x=>x.caught&&x.plays<=1).length;
  const afterReplay=res.items.filter(x=>x.caught&&x.plays===2).length;
  const nextPace=Math.min(LS.PACES.length-1,LS.paceIndex(res.pace)+1);
  const canStep=res.pct>=80&&nextPace>LS.paceIndex(res.pace);
  const modeHref=res.mode==='d'?'#/listen/dictate':'#/listen/ear';

  const markMissed=(x)=>{
    if(x.mode==='w'||!x.missed||!x.missed.length)return esc(x.de);
    const m=LS.markDictation(x.de,x.typed||'');
    return m.words.map(w=>`<span class="w ${w.hit?'hit':(w.gap?'gap':'miss')}">${esc(w.w)}</span>`).join(' ');
  };
  const html=shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/listen">مختبر السمع</a><span class="sep">/</span><span>النتيجة</span></div>
    <div class="result-hero ls-result-hero">
      <div class="ar-kicker" style="color:rgba(245,241,230,.6)">${MODE[res.mode]?MODE[res.mode].title:''} · ${lvLabel(res.level)}</div>
      <div class="big">${res.pct}<small>%</small></div>
      <p style="color:rgba(245,241,230,.75);margin:.4rem 0 0">شديتي ${res.caught} من ${res.total} · ${res.mode==='d'?'إملاء':'اختيار المعنى'}</p>
      <div class="row" style="justify-content:center;gap:.4rem;margin-top:.8rem;flex-wrap:wrap">
        <span class="chip">سمعتو مرة وحدة: ${oneListen}</span>
        <span class="chip">بعد إعادة وحدة: ${afterReplay}</span>
        ${slow.length?`<span class="chip chip-gold">بعد 3 تسميعات ولا أكثر: ${slow.length}</span>`:''}
        <span class="chip">السرعة ×${res.pace}</span>
        <span class="chip">${res.seconds}s</span>
      </div>
    </div>

    <div class="card card-pad" style="margin-top:1rem">
      <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
        <div class="h4">${missed.length?'اللي فاتك دابا':'ولا حتى جملة ما فاتتك'}</div>
        ${missed.length?`<span class="chip chip-gold">${missed.length} عنصر · ${words.length} كلمة</span>`:`<span class="chip chip-ok">كلشي تسمع</span>`}
      </div>
      ${missed.length?`<p class="small" style="margin:.3rem 0 .7rem">تسجلو فقائمة المراجعة، وغادي يرجعو بوحدهم فالجلسات الجاية. الكلمة اللي مازال ما سمعتيهاش كترجع.</p>
      <div class="ls-review">
        ${missed.map(x=>`<div class="ls-rev-row">
          <div class="ls-rev-head">
            <button class="audio-btn" data-lplay="${esc(x.de)}" aria-label="اسمع">${ICON.speaker}</button>
            <span class="chip">سمعتو ${x.plays}×</span>
            <span class="chip">${lvLabel(x.level)}</span>
            <span class="sp"></span>
            ${(x.missed||[]).slice(0,4).map(w=>`<span class="chip chip-err de">${esc(w)}</span>`).join('')}
          </div>
          <div class="ls-marked de" dir="ltr">${markMissed(x)}</div>
          <div class="ls-rev-ar">${esc(x.ar)}</div>
        </div>`).join('')}
      </div>
      <div class="ls-words" style="margin-top:.7rem">${words.map(w=>`<span class="chip chip-err de">${esc(w)}</span>`).join('')}</div>`
      :`<p class="small" style="margin:.3rem 0 .7rem">${slow.length?'ولكن كانو عناصر سمعتيهم 3 مرات ولا أكثر، وهادو تسجلو للمراجعة حيت الودن مازال ما شدّاتهم من أول مرة.':'كل عنصر سمعتيه من أول مرة ولا بإعادة وحدة. مزيان.'}</p>`}
    </div>

    ${slow.length?`<div class="card card-pad" style="margin-top:1rem">
      <div class="h4">صحيح، ولكن تقيل فالسمع</div>
      <p class="small" style="margin:.3rem 0 .6rem">هادو جاوبتي فيهم صحيح، ولكن بعد 3 تسميعات ولا أكثر — تسجلو للمراجعة.</p>
      <div class="ls-review">${slow.map(x=>`<div class="ls-rev-row">
        <div class="ls-rev-head">
          <button class="audio-btn" data-lplay="${esc(x.de)}" aria-label="اسمع">${ICON.speaker}</button>
          <span class="chip">سمعتو ${x.plays}×</span>
          <span class="sp"></span>
        </div>
        <div class="ls-marked de" dir="ltr">${esc(x.de)}</div>
        <div class="ls-rev-ar">${esc(x.ar)}</div>
      </div>`).join('')}</div>
    </div>`:''}

    ${canStep?`<div class="ls-stepup">
      <div>
        <b>${res.pct}% فهاد السرعة</b>
        <span>بغيتي تزيد الخطوة؟ ×${LS.PACES[nextPace].r} (${LS.PACES[nextPace].label}) غادي تخليك تسمع أسرع.</span>
      </div>
      <button class="btn btn-primary btn-sm" id="ls-up">زيد السرعة وابدا</button>
    </div>`:''}

    <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:1.1rem">
      <a class="btn btn-primary" href="${modeHref}">عاود جلسة</a>
      <a class="btn btn-ghost" href="${modeHref}?w=1">جلسة على اللي فاتك</a>
      <a class="btn btn-ghost" href="#/listen">مختبر السمع</a>
    </div>
  </div>`,{active:'listen'});

  return {html,mount:(el)=>{
    el.querySelectorAll('[data-lplay]').forEach(b=>b.addEventListener('click',()=>LS.playItem(b.dataset.lplay,b,LS.pace())));
    const up=el.querySelector('#ls-up');
    if(up)up.addEventListener('click',()=>{
      LS.stepPace(1);
      toast(`السرعة دابا ×${LS.pace()}`);
      location.hash=modeHref;
    });
  }};
}
