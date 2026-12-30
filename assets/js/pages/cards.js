/* Almaniti — vocabulary trainer: today's queue, the review card, progress */
import {ICON,esc,store,toast,todayStr,audioUrl,loadAudioManifest} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {srs,cfg,setCfg,dayState,session,answer,cardStats,coverage,leeches,wordState,KNOWN_BOX,setSrsLang} from '../srs.js';

/* The article is the language's own: der/die/das in German, un/une/le/la/des
   and the elided l' in French. The chip keeps its colour by gender group so
   the card reads the same way in both languages. */
const DE_ART=/^(der|die|das)\s+/i;
const FR_ART=/^(l'|le |la |les |un |une |des )/i;
const artRe=()=>D.getLang()==='fr'?FR_ART:DE_ART;
const head=de=>String(de||'').replace(artRe(),'').trim();
const article=de=>{const m=artRe().exec(String(de||''));return m?m[1].trim().toLowerCase():'';};
const artClass=a=>a==='un'||a==='le'?'der':a==='une'||a==='la'?'die':a?'das':'';
const themeName=(deck,id)=>{const t=deck.themes.find(x=>x.id===id);return t?t.name:'بلا تصنيف';};
const levelName=(deck,id)=>{const l=deck.levels.find(x=>x.id===id);return l?l.name:'قاموس';};
const byKey=deck=>{const m=new Map();for(const w of deck.words)m.set(w.k,w);return m;};
const num=n=>String(n??0);
const tomorrowDue=()=>{const t=new Date();t.setDate(t.getDate()+1);
  const y=t.toLocaleDateString('sv-SE');return Object.values(srs().w).filter(w=>w.d<=y).length;};

/* one small player for this page: silent when the browser blocks autoplay */
let curAudio=null;
function say(text,btn){
  const url=audioUrl(text);
  if(!url)return false;
  if(curAudio)curAudio.pause();
  const a=new Audio(url);curAudio=a;
  if(btn)btn.classList.add('playing');
  a.onended=()=>{if(btn)btn.classList.remove('playing')};
  a.onerror=()=>{if(btn)btn.classList.remove('playing')};
  a.play().catch(()=>{if(btn)btn.classList.remove('playing')});
  return true;
}

/* ============================ today's queue ============================ */
export async function cardsHub(){
  setSrsLang(D.getLang());
  const deck=await D.vocab();
  await loadAudioManifest();
  const ses=session(deck);
  const day=dayState(),c=cfg(),st=cardStats();
  const words=byKey(deck);
  const left=ses.q.length-ses.i;
  const dueLeft=ses.q.slice(ses.i).filter(k=>{const w=wordState(k);return w&&w.d<=todayStr();}).length;
  const newLeft=ses.q.slice(ses.i).filter(k=>!wordState(k)).length;
  const goalPct=Math.min(100,Math.round((day.done||0)/Math.max(1,c.goal)*100));
  const streak=store.s.streak||{count:0};

  const rows=ses.q.slice(ses.i,ses.i+40).map((k,i)=>{
    const rec=wordState(k);
    const w=words.get(k)||{de:(rec&&rec.de)||k,theme:'other'};
    const tag=!rec?'جديدة':(rec.l>=2?`عاودتيها ${num(rec.l)}`:rec.b>=3?'متقنة':rec.b>0?'فالتعلم':'مستحقة');
    return `<li class="rv-li">
      <span class="rv-li-n num">${num(i+1)}</span>
      <span class="rv-li-w"><b class="de">${esc(head(w.de))}</b><span class="tiny">${esc(themeName(deck,w.theme))}</span></span>
      <span class="chip ${!rec?'chip-gold':''}">${esc(tag)}</span>
    </li>`;
  }).join('');

  const html=shell(`<div class="page page-narrow">
    <div class="page-head">
      <div class="kicker">البطاقات</div>
      <h1 class="h2">${left?'مراجعة اليوم':'ما بقا شي كلمة اليوم'}</h1>
      <p class="lead" style="margin:0">${left?`${num(left)} كلمة فالطابور. كل كلمة كتجي فالوقت اللي كتحتاجو: اللي عرفتيها كتغبر، واللي نسيتيها كترجع قريب.`:'راجعتي كلشي اللي كان مستحق. عاود غدا، ولا زيد كلمات جديدة من القاموس.'}</p>
    </div>

    <div class="rv-quiet">
      <span class="rv-q"><span class="rv-q-ic">${ICON.flame}</span><b class="num">${num(streak.count||0)}</b> أيام</span>
      <span class="rv-q"><span class="rv-q-ic">${ICON.target}</span><b class="num">${num(day.done||0)}</b>/${num(c.goal)} اليوم</span>
      <a class="rv-q-link" href="#/cards/progress">التقدم</a>
    </div>
    <div class="rv-goalbar"><i style="width:${goalPct}%"></i></div>

    ${left?`<div class="card card-pad rv-start">
      <div class="row-between" style="gap:1rem;flex-wrap:wrap">
        <div>
          <div class="h3">${num(left)} كلمة</div>
          <div class="tiny">${num(dueLeft)} مستحقة · ${num(newLeft)} جديدة · ${num(st.known)} متقنة من ${num(st.total)}</div>
        </div>
        <a class="btn btn-primary btn-lg" href="#/cards/review">${ses.i?'كمّل الجلسة':'ابدأ المراجعة'}</a>
      </div>
    </div>

    <div class="rv-list-head row-between"><span class="h4">الطابور</span><span class="tiny">${ses.q.length>40?'أول 40 كلمة':num(ses.q.length)+' كلمة'}</span></div>
    <ol class="rv-list">${rows}</ol>
    ${ses.q.length>40?`<p class="tiny center">باقي ${num(ses.q.length-40)} كلمة مورا هادو.</p>`:''}
    `:`<div class="rv-start">
      <div class="quick" style="grid-template-columns:1fr 1fr">
        <a href="#/dict"><span>${ICON.dict}</span><b>افتح القاموس</b><span>${num((deck.levels.find(l=>l.id==='dict')||{}).entries||deck.unique)} كلمة</span></a>
        <a href="#/cards/progress"><span>${ICON.chart}</span><b>شوف التقدم</b><span>شحال عرفتي</span></a>
      </div>
    </div>
    <p class="tiny center" style="margin-top:1rem">غدا: ${num(tomorrowDue())} كلمة مستحقة</p>`}
  </div>`,{active:'cards'});
  return html;
}

/* ============================== one card ============================== */
export async function reviewPage(){
  setSrsLang(D.getLang());
  const deck=await D.vocab();
  await loadAudioManifest();
  const words=byKey(deck);
  const ses=session(deck);
  const c=cfg();

  const html=shell(`<div class="rv-wrap">
    <div class="rv-head">
      <a class="rv-x" href="#/cards" aria-label="خروج">✕</a>
      <div class="bar rv-prog"><i id="prog"></i></div>
      <span class="rv-count num" id="count"></span>
      <button class="rv-snd ${c.audio?'on':''}" id="snd" aria-label="الصوت" aria-pressed="${c.audio?'true':'false'}">${ICON.speaker}</button>
    </div>
    <div class="rv-stage" id="stage">
      <div class="rv-card" id="card">
        <div class="rv-meta" id="meta"></div>
        <div class="rv-front">
          <div class="rv-word de" id="word"></div>
          <button class="audio-btn rv-say" id="say" aria-label="اسمع الكلمة">${ICON.speaker}</button>
        </div>
        <div class="rv-answer" id="answer" hidden>
          <div class="rv-gram" id="gram"></div>
          <div class="rv-ar" id="ar"></div>
          <div class="rv-ex" id="ex"></div>
        </div>
        <div class="rv-tap" id="tap">اضغط على البطاقة باش تشوف الجواب</div>
      </div>
      <div class="rv-actions" id="actions" hidden>
        <button class="rv-btn rv-knew" data-a="knew">عرفتها</button>
        <button class="rv-btn rv-again" data-a="again">وريني عاوتاني</button>
      </div>
      <p class="rv-status tiny" id="status" aria-live="polite"></p>
    </div>
    <div class="rv-done" id="done" hidden></div>
  </div>`,{active:'cards',bare:false});

  return {html,mount:(el)=>{
    const $=id=>el.querySelector('#'+id);
    const card=$('card'),wordEl=$('word'),metaEl=$('meta'),ansEl=$('answer'),gramEl=$('gram'),
      arEl=$('ar'),exEl=$('ex'),tapEl=$('tap'),acts=$('actions'),statusEl=$('status'),
      countEl=$('count'),progEl=$('prog'),sayBtn=$('say'),sndBtn=$('snd'),doneEl=$('done'),stage=$('stage');
    let revealed=false,busy=false;

    const showSummary=(empty)=>{
      const day=dayState(),c2=cfg();
      const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
      const tmr=tomorrow.toLocaleDateString('sv-SE');
      const dueTmr=Object.values(srs().w).filter(w=>w.d<=tmr).length;
      const pct=Math.min(100,Math.round((day.done||0)/Math.max(1,c2.goal)*100));
      stage.hidden=true;
      doneEl.hidden=false;
      doneEl.innerHTML=`<div class="rv-sum">
        <div class="rv-sum-ic">${ICON.check}</div>
        <h2 class="h2">${empty?'ما بقا شي كلمة اليوم':'خلصت الجلسة'}</h2>
        <p class="small">${empty?'راجعتي كلشي اللي كان مستحق. عاود غدا.':`${num(ses.knew||0)} عرفتيها · ${num(ses.again||0)} عاودتيها`}</p>
        <div class="rv-sum-grid">
          <div><b class="num">${num(day.done||0)}</b><span>اليوم</span></div>
          <div><b class="num">${num(store.s.streak.count||0)}</b><span>أيام متتالية</span></div>
          <div><b class="num">${num(dueTmr)}</b><span>غدا</span></div>
        </div>
        <div class="rv-goalbar" style="margin-top:1rem"><i style="width:${pct}%"></i></div>
        <p class="tiny" style="margin-top:.4rem">الهدف: ${num(day.done||0)}/${num(c2.goal)} كلمة اليوم</p>
        <div class="row" style="gap:.5rem;justify-content:center;margin-top:1.1rem;flex-wrap:wrap">
          <a class="btn btn-primary" href="#/cards">رجع للبطاقات</a>
          <a class="btn btn-ghost" href="#/cards/progress">شوف التقدم</a>
        </div>
      </div>`;
    };

    const draw=()=>{
      if(ses.i>=ses.q.length){showSummary(ses.q.length===0);return;}
      revealed=false;busy=false;
      const key=ses.q[ses.i];
      const rec=wordState(key);
      /* a word kept from a film carries its own meaning and sentence */
      const w=words.get(key)||{k:key,de:(rec&&rec.de)||key,ar:(rec&&rec.ar)||'',
        pl:(rec&&rec.pl)||'',theme:'other',lv:[],ex:rec&&rec.ex,exAr:rec&&rec.exAr};
      countEl.textContent=`${num(ses.i+1)}/${num(ses.q.length)}`;
      progEl.style.width=Math.round(ses.i/Math.max(1,ses.q.length)*100)+'%';
      const art=article(w.de),artC=artClass(art);
      metaEl.innerHTML=`<span class="chip">${esc(levelName(deck,(w.lv&&w.lv[0])||''))}</span>
        <span class="chip">${esc(themeName(deck,w.theme))}</span>
        ${rec&&rec.src?`<span class="chip">${esc(rec.src)}</span>`:''}
        ${rec&&rec.l>=2?`<span class="chip chip-gold">عاودتيها ${num(rec.l)}</span>`:''}`;
      wordEl.innerHTML=esc(head(w.de));
      ansEl.hidden=true;acts.hidden=true;tapEl.hidden=false;
      card.classList.remove('open');
      gramEl.innerHTML=[
        art?`<span class="art ${artC}">${art}</span>`:'',
        w.pl?`<span class="rv-pl"><span class="rv-pl-k">الجمع</span><b class="de">${esc(w.pl)}</b></span>`:''
      ].filter(Boolean).join('<span class="rv-dot">·</span>');
      gramEl.hidden=!(art||w.pl);
      arEl.textContent=w.ar||'—';
      const ex=(rec&&rec.ex)||w.ex, exAr=(rec&&rec.exAr)||w.exAr;
      const hasEx=!!ex;
      const exAudio=hasEx&&audioUrl(ex);
      exEl.innerHTML=hasEx?`<div class="rv-ex">
        <div class="rv-ex-de de">${esc(ex)}${exAudio?`<button class="audio-btn rv-ex-say" data-ex="${esc(ex)}" aria-label="اسمع المثال">${ICON.speaker}</button>`:''}</div>
        <div class="rv-ex-ar">${esc(exAr||'')}</div></div>`
        :`<p class="rv-noex">بلا مثال: هاد الكلمة ما عندهاش جملة فالمحتوى دابا.</p>`;
      if(cfg().audio)say(w.de,sayBtn);
    };

    const reveal=()=>{
      if(revealed||ses.i>=ses.q.length)return;
      revealed=true;
      ansEl.hidden=false;acts.hidden=false;tapEl.hidden=true;
      card.classList.add('open');
      const w=words.get(ses.q[ses.i]);
      /* the example's audio waits for a tap; the answer buttons are big enough
         to find without stealing focus (Space/1/2 also work) */
    };

    const rate=knew=>{
      if(!revealed||busy||ses.i>=ses.q.length)return;
      busy=true;
      const key=ses.q[ses.i];
      const res=answer(key,knew);
      const w=words.get(key)||{de:key};
      draw();
      statusEl.innerHTML=`<b class="de">${esc(head(w.de))}</b> · ${knew?`ترجع بعد ${res.next===1?'غدا':num(res.next)+' أيام'}`:'ترجع ليك هاد الجلسة'}`;
    };

    card.addEventListener('click',e=>{
      if(e.target.closest('[data-say]')||e.target.closest('[data-ex]'))return;
      reveal();
    });
    sayBtn.addEventListener('click',e=>{
      e.stopPropagation();
      const w=words.get(ses.q[ses.i]);if(w)say(w.de,sayBtn);
    });
    exEl.addEventListener('click',e=>{
      const b=e.target.closest('[data-ex]');
      if(b){e.stopPropagation();say(b.dataset.ex,b);}
    });
    acts.addEventListener('click',e=>{
      const b=e.target.closest('[data-a]');
      if(b)rate(b.dataset.a==='knew');
    });
    sndBtn.addEventListener('click',()=>{
      const on=!cfg().audio;setCfg({audio:on});
      sndBtn.classList.toggle('on',on);sndBtn.setAttribute('aria-pressed',on?'true':'false');
      if(on&&ses.i<ses.q.length){const w=words.get(ses.q[ses.i]);if(w)say(w.de,sayBtn);}
    });
    const onKey=e=>{
      if(e.key===' '||e.key==='Enter'){if(!revealed){e.preventDefault();reveal();}return;}
      if(revealed&&(e.key==='1'||e.key==='ArrowRight')){e.preventDefault();rate(true);return;}
      if(revealed&&(e.key==='2'||e.key==='ArrowLeft')){e.preventDefault();rate(false);}
    };
    document.addEventListener('keydown',onKey);

    draw();
    return ()=>document.removeEventListener('keydown',onKey);
  }};
}

/* ============================== progress ============================== */
export async function vocabProgress(){
  setSrsLang(D.getLang());
  const deck=await D.vocab();
  const cov=coverage(deck);
  const day=dayState(),c=cfg(),st=cardStats();
  const hard=leeches(8);
  const words=byKey(deck);
  const pct=cov.total?Math.round(cov.known/cov.total*100):0;
  /* the split comes from the deck itself, so the sentence is true for whichever
     language is on screen instead of repeating one language's numbers */
  const dictEntries=((deck.levels||[]).find(l=>l.id==='dict')||{}).entries||0;
  const lessonEntries=(deck.levels||[]).filter(l=>l.id!=='dict').reduce((n,l)=>n+(l.entries||0),0);
  const seg=(n,cls)=>`<i class="${cls}" style="width:${cov.total?(n/cov.total*100):0}%"></i>`;
  const bar=(b)=>`<div class="skill rv-skill">
      <span>${esc(b.name)}</span>
      <div class="bar"><i style="width:${b.entries?Math.round(b.known/b.entries*100):0}%"></i></div>
      <span class="v num">${num(b.known)}/${num(b.entries)}</span>
    </div>`;

  const html=shell(`<div class="page">
    <div class="page-head">
      <div class="kicker">تقدم المفردات</div>
      <h1 class="h2">شحال عرفتي من الكلمات</h1>
      <p class="lead" style="margin:0">هاد الصفحة كتوري ليك الكلمات كيتعمرو واحدة بواحدة، حسب المستوى وحسب الموضوع. الأرقام كلها من المراجعة ديالك، ومحفوظة فالتليفون.</p>
    </div>

    <div class="card card-pad rv-total">
      <div class="row-between" style="gap:1rem">
        <div>
          <div class="rv-big"><b class="num">${num(cov.known)}</b><span class="tiny"> / ${num(cov.total)} مدخل</span></div>
          <div class="tiny">${num(cov.words)} كلمة فريدة متقنة من ${num(cov.unique)} · ${num(day.done||0)} جواب اليوم</div>
        </div>
        <div class="score-ring" style="--p:${pct}"><span>${num(pct)}%</span></div>
      </div>
      <div class="rv-seg">${seg(cov.known,'k')}${seg(cov.learning,'l')}${seg(cov.fresh,'f')}</div>
      <div class="rv-legend">
        <span><i class="k"></i> متقنة ${num(cov.known)}</span>
        <span><i class="l"></i> فالتعلم ${num(cov.learning)}</span>
        <span><i class="f"></i> باقية ${num(cov.fresh)}</span>
      </div>
      <p class="tiny rv-note">${num(cov.total)} مدخل = ${num(dictEntries)} كلمة من القاموس + ${num(lessonEntries)} مفردة من الدروس. المراجعة فيها ${num(deck.unique)} كلمة فريدة، المكرر مدموج فبطاقة وحدة. «متقنة» = جاوبت عليها «عرفتها» ${num(KNOWN_BOX)} مرات ولا أكثر.</p>
    </div>

    <div class="rv-block">
      <div class="row-between"><div class="h3">حسب المستوى</div><span class="tiny">مدخلات</span></div>
      <div class="rv-bars">${cov.levels.map(bar).join('')}</div>
    </div>

    <div class="rv-block">
      <div class="row-between"><div class="h3">حسب الموضوع</div><span class="tiny">${num(cov.themes.length)} موضوع</span></div>
      <div class="rv-bars rv-two">${cov.themes.map(bar).join('')}</div>
    </div>

    <div class="rv-block">
      <div class="h3">كلمات صعيبة عليك</div>
      ${hard.length?`<div class="rv-hard">${hard.map(c2=>{
        const w=words.get(c2.k)||{de:c2.k};
        return `<span class="chip rv-hardc"><b class="de">${esc(head(w.de))}</b><i>${num(c2.l)}</i></span>`;
      }).join('')}</div>`:`<p class="small">ما كايناش كلمات كتعاود ليك بزاف. مزيان.</p>`}
    </div>

    <div class="rv-block">
      <div class="h3">الهدف اليومي</div>
      <p class="small" style="margin:.2rem 0 .6rem">${num(day.done||0)} من ${num(c.goal)} كلمة اليوم. الهدف كيتبدل وقتما بغيت، وما كاين حتى عقاب إلا ما كملتيهش.</p>
      <div class="filters" id="goals">${[10,20,30,50].map(g=>`<button class="${c.goal===g?'on':''}" data-g="${g}">${num(g)} كلمة</button>`).join('')}</div>
      <div class="filters" id="fresh">${[4,8,12,20].map(g=>`<button class="${c.fresh===g?'on':''}" data-f="${g}">${num(g)} جديدة</button>`).join('')}</div>
      <p class="tiny">«جديدة» = شحال من كلمة جديدة كتدخل فالطابور كل نهار.</p>
    </div>
  </div>`,{active:'cards'});

  return {html,mount:(el)=>{
    el.querySelectorAll('#goals button').forEach(b=>b.addEventListener('click',()=>{
      setCfg({goal:+b.dataset.g});
      el.querySelectorAll('#goals button').forEach(x=>x.classList.remove('on'));
      b.classList.add('on');toast('تبدل الهدف');
    }));
    el.querySelectorAll('#fresh button').forEach(b=>b.addEventListener('click',()=>{
      setCfg({fresh:+b.dataset.f});
      el.querySelectorAll('#fresh button').forEach(x=>x.classList.remove('on'));
      b.classList.add('on');toast('تبدل عدد الكلمات الجديدة');
    }));
  }};
}
