/* DeutschSahla — النطق (speak) pages
   Routes: #/speak · #/speak/run · #/speak/lesson/<lessonId>

   The learner hears a German sentence from the course, records themselves,
   and gets either a measured score (when the browser has SpeechRecognition)
   or an honest self-check (when it does not). The recording never leaves the
   device: it lives in a Blob URL until the next sentence.

   Every failure below (no mic, blocked mic, insecure origin, silence, no
   recognition, recognition that failed) leaves the page working and says what
   happened in Darija — never an English error. */
import {ICON,esc,store,toast,addXp,checkBadges,todayStr,audioUrl,loadAudioManifest,resolveAudioUrl, arN, grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import * as SPK from '../speak.js';

/* ---------- environment ---------- */
const SR=()=>window.SpeechRecognition||window.webkitSpeechRecognition||null;
const REDUCE=()=>{try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};

function env(){
  if(!window.isSecureContext)return 'insecure';
  if(!navigator.mediaDevices||typeof navigator.mediaDevices.getUserMedia!=='function')return 'unsupported';
  if(typeof window.MediaRecorder==='undefined')return 'norecorder';
  return '';
}
const MIC_ERR={
  NotAllowedError:'denied',PermissionDeniedError:'denied',SecurityError:'insecure',
  NotFoundError:'nodevice',DevicesNotFoundError:'nodevice',OverconstrainedError:'nodevice',
  NotReadableError:'busy',TrackStartError:'busy',AbortError:'busy'
};
const MSG={
  insecure:{t:'التسجيل يحتاج اتصالاً آمناً',d:'هذه الصفحة مفتوحة بلا https، والمتصفح لا يمنح الميكروفون إلا على https أو localhost. الصوت الأصلي والكلمات يعملان عادياً — لكن التسجيل لن يعمل هنا.'},
  unsupported:{t:'هذا المتصفح لا يمنح الميكروفون للصفحات',d:'جرّب Chrome أو Safari في آخر نسخة. ويمكنك الآن الاستماع إلى الجملة وقراءة الكلمات.'},
  norecorder:{t:'المتصفح لا يدعم التسجيل',d:'هذه النسخة لا تحتوي MediaRecorder. استمع إلى الجملة واقرأ الكلمات، أو جرّب من متصفح آخر.'},
  denied:{t:'الميكروفون مغلق',d:'رفضت الإذن. من أيقونة القفل بجانب العنوان، اسمح بالميكروفون وأعد المحاولة. الصوت الأصلي والكلمات يعملان بلا ميكروفون.'},
  nodevice:{t:'لم نجد ميكروفوناً',d:'المتصفح لم يرَ ميكروفوناً في هذا الجهاز. وصّل واحداً، أو جرّب من الهاتف.'},
  busy:{t:'الميكروفون مشغول',d:'تطبيق آخر يستخدم الميكروفون. أغلقه ثم أعد المحاولة.'},
  silent:{t:'التسجيل فيه صمت',d:'وصلنا تسجيل بلا صوت. تحقق من أن الميكروفون غير مكتوم، واقترب قليلاً، وتحدّث بصوت عادي.'},
  nospeech:{t:'لم يتعرّف المتصفح على أي كلمة',d:'التسجيل فيه صوت، لكن التعرّف على الكلام لم يلتقط كلمة. أعد المحاولة بهدوء، أو قارن تسجيلك بالصوت.'},
  off:{t:'التعرّف على الكلام مغلق',d:'أنت من أغلقه، وهكذا يبقى كل شيء في الجهاز. استمع إلى الأصل وإلى تسجيلك وقارن — والكلمات أدناه هي التي يجب أن تركّز عليها.'},
  norec:{t:'المتصفح لا يدعم التعرّف على الكلام',d:'لن نمنحك نقطة لأننا لم نقس. استمع إلى الأصل، ثم إلى تسجيلك، وقارن — والكلمات أدناه هي التي يجب أن تركّز عليها.'},
  neterr:{t:'التعرّف على الكلام لم يتصل',d:'يرسل المتصفح الصوت إلى خدمة التعرّف الخاصة به، ولم تصل. تسجيلك موجود — قارن نفسك بالصوت.'},
  recfail:{t:'التعرّف على الكلام توقف',d:'لم نتمكن من أخذ النص. تسجيلك موجود — قارن نفسك بالصوت.'}
};
const msg=k=>MSG[k]||MSG.recfail;

/* ---------- reference audio ---------- */
let ref=null;
function stopRef(){if(ref){try{ref.pause();}catch(e){}ref=null;}}
async function playRef(text,btn,rate=1){
  await loadAudioManifest();
  const url=await resolveAudioUrl(text);
  if(!url){toast('لم نجد صوت هذه الجملة.');return null;}
  stopRef();
  const a=new Audio(url);a.playbackRate=rate;
  if(btn)btn.classList.add('playing');
  a.onended=()=>{if(btn)btn.classList.remove('playing');};
  a.onerror=()=>{if(btn)btn.classList.remove('playing');toast('تعذّر تحميل الملف الصوتي. تحقّق من الاتصال ثم أعد المحاولة.');};
  try{await a.play();}catch(e){if(btn)btn.classList.remove('playing');return null;}
  ref=a;return a;
}

/* ---------- recorder ----------
   One recorder for the page: open the stream, meter it, stop it, and hand back
   a Blob plus a measured peak so a silent take is never scored as a bad take. */
const Rec={
  stream:null,mr:null,chunks:[],ctx:null,an:null,src:null,raf:null,t0:0,timer:null,
  mime(){
    const list=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus',''];
    for(const m of list){
      if(!m)return '';
      try{if(window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))return m;}catch(e){}
    }
    return '';
  },
  async start(onTick){
    this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}});
    const mime=this.mime();
    this.mr=mime?new MediaRecorder(this.stream,{mimeType:mime}):new MediaRecorder(this.stream);
    this.chunks=[];
    this.mr.ondataavailable=e=>{if(e.data&&e.data.size)this.chunks.push(e.data);};
    this.mr.start(250);
    this.t0=performance.now();
    if(REDUCE())return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      this.ctx=this.ctx||new AC();
      if(this.ctx.state==='suspended')await this.ctx.resume().catch(()=>{});
      this.src=this.ctx.createMediaStreamSource(this.stream);
      this.an=this.ctx.createAnalyser();
      this.an.fftSize=1024;this.an.smoothingTimeConstant=.75;
      this.src.connect(this.an);
      const buf=new Uint8Array(this.an.fftSize);
      const tick=()=>{
        if(!this.an)return;
        this.an.getByteTimeDomainData(buf);
        let sum=0;
        for(let i=0;i<buf.length;i++){const v=(buf[i]-128)/128;sum+=v*v;}
        onTick&&onTick({ms:performance.now()-this.t0,rms:Math.sqrt(sum/buf.length)});
        this.raf=requestAnimationFrame(tick);
      };
      this.raf=requestAnimationFrame(tick);
    }catch(e){/* no meter: recording still works */}
  },
  elapsed(){return this.t0?(performance.now()-this.t0)/1000:0;},
  async stop(){
    const dur=this.elapsed();
    const blob=await new Promise(res=>{
      const done=()=>{
        const b=new Blob(this.chunks,{type:(this.mr&&this.mr.mimeType)||'audio/webm'});
        this.chunks=[];res(b);
      };
      if(!this.mr||this.mr.state==='inactive'){done();return;}
      this.mr.onstop=done;
      try{this.mr.stop();}catch(e){done();}
    });
    this.release();
    const info=await analyse(blob);
    return {blob,url:URL.createObjectURL(blob),dur:info.dur||dur,peak:info.peak,measured:info.measured};
  },
  release(){
    if(this.raf)cancelAnimationFrame(this.raf);this.raf=null;
    if(this.src){try{this.src.disconnect();}catch(e){}}
    if(this.an){try{this.an.disconnect();}catch(e){}}
    if(this.stream){try{this.stream.getTracks().forEach(t=>t.stop());}catch(e){}}
    this.stream=null;this.mr=null;this.an=null;this.src=null;
  },
  kill(){try{if(this.mr&&this.mr.state!=='inactive')this.mr.stop();}catch(e){}this.release();}
};

/* peak amplitude of the take, decoded locally. measured:false means we could
   not decode it — then we say nothing about silence instead of guessing. */
async function analyse(blob){
  let ac=null;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    ac=new AC();
    const ab=await blob.arrayBuffer();
    const buf=await Promise.race([
      ac.decodeAudioData(ab),
      new Promise((_,rej)=>setTimeout(()=>rej(new Error('decode-timeout')),2500))
    ]);
    let peak=0;
    for(let c=0;c<buf.numberOfChannels;c++){
      const d=buf.getChannelData(c);
      for(let i=0;i<d.length;i+=2){const v=d[i]<0?-d[i]:d[i];if(v>peak)peak=v;}
    }
    return {dur:buf.duration,peak,measured:true};
  }catch(e){
    return {dur:0,peak:0,measured:false};
  }finally{
    if(ac){try{ac.close();}catch(e){}}
  }
}
const SILENT_PEAK=.012;

/* ---------- recognition ----------
   Runs beside the recorder, because SpeechRecognition listens to the mic
   itself; it cannot read our Blob. Resolves with whatever it heard, or why it
   did not. Never throws into the page. */
function recognise(onPartial){
  const R=SR();
  if(!R||!SPK.recEnabled())return {on:false,stop(){},abort(){},done:Promise.resolve({ok:false,reason:'off'})};
  let rec=null;
  const out={text:'',error:''};
  let settle=null;
  const done=new Promise(r=>{settle=r;});
  try{rec=new R();}catch(e){return {on:false,stop(){},abort(){},done:Promise.resolve({ok:false,reason:'init'})};}
  try{rec.lang='de-DE';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;}catch(e){}
  rec.onresult=e=>{
    let t='';
    for(let i=0;i<e.results.length;i++)t+=(e.results[i][0]&&e.results[i][0].transcript||'')+' ';
    out.text=t.replace(/\s+/g,' ').trim();
    onPartial&&onPartial(out.text);
  };
  rec.onerror=e=>{out.error=(e&&e.error)||'error';};
  rec.onend=()=>settle({ok:!out.error,reason:out.error||'',text:out.text});
  try{rec.start();}catch(e){settle({ok:false,reason:'start',text:''});}
  return {
    on:true,
    stop(){try{rec.stop();}catch(e){try{rec.abort();}catch(e2){}}},
    abort(){try{rec.abort();}catch(e){}},
    done
  };
}
const REC_ERR={
  'not-allowed':()=>'denied','service-not-allowed':()=>'neterr','network':()=>'neterr',
  'audio-capture':()=>'nodevice','no-speech':()=>'nospeech','language-not-supported':()=>'recfail',
  'aborted':()=>'recfail'
};
const recReason=r=>r==='nospeech'?'nospeech':(r&&r!=='off'&&r!=='start')?'neterr':'recfail';

/* ---------- shared bits ---------- */
const lvLabel=SPK.levelLabel;
const SRC_AR={dlg:'من حوار',gra:'من القاعدة',vex:'من المفردات'};
const PRIVACY=`<div class="sp-privacy">${ICON.lock}<span>التسجيل يبقى في الجهاز: DeutschSahla لا ترفع شيئاً.</span></div>`;
const recLine=()=>{
  const has=!!SR();
  if(!has)return `<div class="sp-note">${ICON.ear}<span>التعرّف على الكلام غير متوفر في هذا المتصفح، إذن ستقارن نفسك بالصوت — بلا نقطة مزيفة.</span></div>`;
  if(!SPK.recEnabled())return `<div class="sp-note">${ICON.ear}<span>أغلقتَ التعرّف على الكلام. كل شيء سيبقى في الجهاز، والتقييم تقوم به أنت.</span></div>`;
  return `<div class="sp-note">${ICON.ear}<span>التعرّف على الكلام يقوم به المتصفح (Chrome يرسل الصوت إلى خدمة Google). وتسجيلك لا يُرسَل من عند DeutschSahla.</span></div>`;
};
const scoreChip=s=>s===null||s===undefined?'<span class="chip">بلا نقطة</span>'
  :`<span class="chip ${s>=85?'chip-ok':(s>=60?'chip-gold':'chip-err')}">${s}%</span>`;

/* The choice, asked once per device before recognition can ever run. */
function consentCard(){
  return `<div class="card card-pad sp-consent" id="sp-consent" style="margin-top:var(--sp-5)">
    <div class="h4">قبل أن تبدأ: هل يسمعك المتصفح؟</div>
    <p class="small" style="margin:.35rem 0 0">إذا شغّلت التعرّف على الكلام، يرسل المتصفح (Chrome) الصوت إلى خدمة Google لمقارنة نطقك بالجملة. وإذا أغلقتَه، يبقى كل شيء في الجهاز والتقييم تقوم به أنت.</p>
    <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.7rem">
      <button class="btn btn-primary btn-sm" data-consent="on">شعّل التعرّف</button>
      <button class="btn btn-ghost btn-sm" data-consent="off">خليه مطفي</button>
    </div>
    <p class="tiny" style="margin:.5rem 0 0">الاختيار يُسجَّل في هذا الجهاز، ويمكنك تغييره بعد ذلك.</p>
  </div>`;
}
function statusCard(){
  const has=!!SR();
  return `<div class="card card-pad" id="sp-rec-card" style="margin-top:var(--sp-5)">
    <div class="row-between">
      <div class="h4">التعرّف على الكلام</div>
      <button class="btn btn-sm ${has&&SPK.recEnabled()?'btn-ghost':'btn-soft'}" data-rec-toggle ${has?'':'disabled'}>
        ${has?(SPK.recEnabled()?'أغلق':'شغّل'):'غير متوفر'}
      </button>
    </div>
    ${recLine()}
  </div>`;
}

/* ============================================================ index */
export async function speakIndex(){
  let idx=null,err='';
  try{idx=await SPK.ready();}catch(e){err=String(e&&e.message||e);}
  const lv=SPK.level();
  const c=idx?SPK.counts(idx,lv):{sent:0,all:0};
  const sp=SPK.summary();
  const has=!!SR();

  const html=shell(`<div class="page">
    <div class="page-head">
      <div class="kicker">النطق · <span class="de">Sprechen</span></div>
      <h1 class="h2">قلها بصوتك، وانظر كم اقتربت</h1>
      <p class="lead" style="margin:0">استمع إلى الجملة بصوت ألماني حقيقي، أعدها بالميكروفون، ثم انظر كل كلمة — التي نطقتها والتي فاتتك. والكلمات التي تخطئ فيها تعود إليك.</p>
    </div>

    ${err?`<div class="sp-state err"><b>لم نتمكن من تحميل لائحة الجمل</b><span>${esc(err)} — تحقق من الإنترنت وأعد المحاولة. وبقية الصفحات تعمل عادياً.</span></div>`:''}

    <div class="hero-app">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div>
          <div class="ar-kicker" style="color:rgba(245,241,230,.55)">${sp.attempts?'كمّل من هنا':'ابدا من هنا'} · ${lvLabel(lv)}</div>
          <div class="h3" style="color:#F7F4EC;margin-top:.2rem">${SPK.SESSION} ${arN(SPK.SESSION,'sentence')}، واحدة بعد الأخرى</div>
        </div>
        <div class="row" style="gap:.4rem;flex-wrap:wrap">
          <a class="btn btn-primary" href="#/speak/run">${ICON.mic} ابدا التسجيل</a>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b class="num">${c.sent}</b><span>جملة في هذا المستوى</span></div>
        <div class="hero-stat"><b class="num">${sp.sentences}</b><span>جملة جرّبتيها</span></div>
        <div class="hero-stat"><b class="num">${sp.avg===null?'—':sp.avg+'%'}</b><span>متوسط النتيجة</span></div>
        <div class="hero-stat"><b class="num">${sp.scored?sp.best+'%':'—'}</b><span>أفضل نتيجة</span></div>
      </div>
    </div>

    ${PRIVACY}

    ${has&&!SPK.asked()?consentCard():statusCard()}

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">المستوى</div><span class="tiny">${grp(c.all)} ${arN(c.all,'sentence')} في كل المستويات</span></div>
      <div class="sp-chips" data-lv>
        ${SPK.LEVELS.map(x=>`<button type="button" data-set-lv="${x.id}" class="${x.id===lv?'on':''}">${x.name}</button>`).join('')}
      </div>
      <p class="tiny" style="margin:.6rem 0 0">الجمل كلها من دروسك: أمثلة المفردات، وأمثلة القاعدة، وحوارات الدروس — بصوتها المسجّل.</p>
    </div>


    ${sp.recent.length?`<div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">آخر المحاولات</div><a class="btn btn-sm btn-ghost" href="#/me">في التقدم</a></div>
      <div class="sp-hist">
        ${sp.recent.map(h=>`<div class="sp-hist-row">
          <span class="de">${esc(h.de)}</span>
          <span class="sp-hist-meta">${h.mode==='self'?'مقارنة ذاتية':(h.mode==='silence'?'سكوت':'مصحّح')}</span>
          ${scoreChip(h.score)}
        </div>`).join('')}
      </div>
    </div>`:''}

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">كلمات كتغلط فيها</div>
      ${sp.weak.length?`<div class="sp-weak">${sp.weak.map(w=>`<span class="chip chip-err de">${esc(w.w)}<b class="sp-num">×${w.miss}</b></span>`).join('')}</div>
        <p class="tiny" style="margin:.6rem 0 0">هذه الكلمات فاتتك أكثر مما نطقت. والجلسة التالية تبدأ بها.</p>`
      :`<p class="small" style="margin:.35rem 0 0">لم تُجمع بعد أي كلمات ناقصة. سجّل جملة، وستظهر هنا بالضبط ما يجب أن تعيده.</p>`}
    </div>

    <p class="tiny" style="margin-top:var(--sp-5)">كل شيء يعمل بلا إنترنت إلا التعرّف على الكلام. وفي كل درس زر «تمرّن على النطق» يجلب جمل الدرس وحدها.</p>
  </div>`,{active:'speak'});
  return {html,mount:el=>mountSpeakIndex(el)};
}

/* ---------- index interactions ---------- */
export function mountSpeakIndex(el){
  el.querySelectorAll('[data-set-lv]').forEach(b=>b.addEventListener('click',()=>{
    SPK.setLevel(b.dataset.setLv);
    location.hash='#/speak/run';
  }));
  el.querySelectorAll('[data-consent]').forEach(b=>b.addEventListener('click',()=>{
    const on=b.dataset.consent==='on';
    SPK.setRec(on);
    const card=el.querySelector('#sp-consent');
    if(card)card.outerHTML=statusCard();
    bindToggle(el);
    toast(on?'التعرّف مشغّل — المتصفح يرسل الصوت إلى خدمة التعرّف':'التعرّف مغلق — كل شيء يبقى في الجهاز');
  }));
  bindToggle(el);
}

function bindToggle(el){
  const t=el.querySelector('[data-rec-toggle]');
  if(t)t.addEventListener('click',()=>{
    SPK.setRec(!SPK.recEnabled());
    const on=SPK.recEnabled();
    t.textContent=on?'طفي':'شعّل';
    t.className='btn btn-sm '+(on?'btn-ghost':'btn-soft');
    const note=el.querySelector('.sp-note');
    if(note)note.outerHTML=recLine();
    toast(on?'التعرّف على الكلام مشغّل':'التعرّف على الكلام مغلق — كل شيء يبقى في الجهاز');
  });
}

/* ============================================================ session */
function emptyPage(title,text,cta){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">النطق · <span class="de">Sprechen</span></div><h1 class="h2">${esc(title)}</h1></div>
    <div class="sp-state"><b>${esc(title)}</b><span>${esc(text)}</span></div>
    <div class="row" style="gap:.5rem;margin-top:var(--sp-5)">${cta||''}<a class="btn btn-ghost" href="#/speak">رجع للنطق</a></div>
  </div>`,{active:'speak'});
}
const errPage=(t,d)=>emptyPage(t,d,`<a class="btn btn-primary" href="#/speak">إعادة</a>`);

function sessionHtml({title,sub,back,backLabel,here='النطق',count}){
  return `<div class="page page-narrow">
    <div class="page-head">
      <div class="crumb"><a href="${back}">${esc(backLabel)}</a><span class="sep">/</span><span>${esc(here)}</span></div>
      <div class="kicker">تمرين النطق</div>
      <h1 class="h2">${esc(title)}</h1>
      <p class="small" style="margin:0">${sub}</p>
    </div>
    <div class="sp-top">
      <span class="tiny num" id="sp-count">1/${count}</span>
      <div class="bar"><i id="sp-bar" style="width:0%"></i></div>
      <span class="tiny num" id="sp-avg">—</span>
    </div>
    <div id="sp-stage"></div>
    ${PRIVACY}
  </div>`;
}

export async function speakRun(){
  let idx=null;
  try{idx=await SPK.ready();}
  catch(e){return errPage('لم نتمكن من تحميل الجمل','تحقق من الإنترنت وأعد المحاولة. باقي المنصة كتخدم عادي.');}
  const lv=SPK.level();
  const items=SPK.buildSession(SPK.pool(idx,lv),{n:SPK.SESSION});
  if(!items.length)return errPage('لا توجد جمل في هذا المستوى','غيّر المستوى أو اختر «كل شيء» لتبدأ.');
  const html=sessionHtml({title:'جلسة نطق · '+lvLabel(lv),
    sub:'استمع إلى الجملة، أعدها بصوتك، وانظر كل كلمة. لا وقت — خذ راحتك.',
    back:'#/speak',backLabel:'النطق',here:'جلسة',count:items.length});
  return {html:shell(html,{active:'speak'}),mount:el=>mountSession(el,items)};
}

export async function speakLesson(lessonId){
  let idx=null,c=null;
  try{[idx,c]=await Promise.all([SPK.ready(),D.course()]);}
  catch(e){return errPage('تعذّر تحميل الدرس','تحقّق من الاتصال ثم أعد المحاولة.');}
  let les=null,mod=null;
  for(const m of (c.modules||[])){
    const l=(m.lessons||[]).find(x=>x.id===lessonId);
    if(l){les=l;mod=m;break;}
  }
  if(!les)return errPage('لم نجد هذا الدرس','قد يكون الرابط قديماً. ارجع إلى المسار واختر الدرس من جديد.');
  const items=SPK.lessonPool(idx,lessonId).slice(0,10);
  if(!items.length)return emptyPage('هذا الدرس ليس فيه جمل بصوت',
    'الدروس التي فيها حوارات وأمثلة بصوتها هي التي تعطي جملاً للنطق. جرّب جلسة من المستوى كامل.',
    `<a class="btn btn-primary" href="#/speak/run">جلسة ${lvLabel(SPK.level())}</a>`);
  const lv=String(mod.level||'').toUpperCase();
  const html=sessionHtml({title:'نطق · '+les.title,
    sub:`${items.length} ${arN(items.length,'sentence')} من هذا الدرس (${lv}) — الحوار والأمثلة، بصوتها المسجل.`,
    back:'#/lesson/'+lessonId,backLabel:'الدرس',here:'النطق',count:items.length});
  return {html:shell(html,{active:'speak'}),mount:el=>mountSession(el,items)};
}

/* ---------- the session itself ---------- */
function mountSession(el,items){
  const stage=el.querySelector('#sp-stage');
  const cnt=el.querySelector('#sp-count'),bar=el.querySelector('#sp-bar'),avgEl=el.querySelector('#sp-avg');
  const st={i:0,out:[],busy:false,stopping:false,recog:null,cur:null,maxTimer:null,timer:null,interim:''};

  const progress=()=>{
    cnt.textContent=`${Math.min(st.i+1,items.length)}/${items.length}`;
    bar.style.width=Math.round(st.i/items.length*100)+'%';
    const scored=st.out.filter(o=>typeof o.score==='number');
    avgEl.textContent=scored.length?Math.round(scored.reduce((a,b)=>a+b.score,0)/scored.length)+'%':'—';
  };
  const cleanup=()=>{
    if(st.timer)clearInterval(st.timer);
    if(st.maxTimer)clearTimeout(st.maxTimer);
    if(st.recog){try{st.recog.abort();}catch(e){}st.recog=null;}
    Rec.kill();stopRef();
    if(st.cur&&st.cur.url){try{URL.revokeObjectURL(st.cur.url);}catch(e){}}
  };

  /* ---- one sentence ---- */
  const draw=()=>{
    const it=items[st.i];
    const prev=SPK.sentenceState(it.de);
    st.interim='';
    stage.innerHTML=`<div class="sp-card">
      <div class="sp-meta">
        <span class="chip">جملة ${st.i+1} من ${items.length}</span>
        ${it.level?`<span class="chip">${lvLabel(it.level)}</span>`:''}
        ${it.src?`<span class="chip">${SRC_AR[it.src]||''}</span>`:''}
        ${prev?`<span class="chip chip-gold">جرّبتيها ${prev.n} ${prev.n>1?'مرات':'مرة'}</span>`:''}
      </div>
      <div class="sp-sentence de" dir="ltr">${esc(it.de)}</div>
      ${it.ar?`<div class="sp-ar">${esc(it.ar)}</div>`:''}
      <div class="sp-listen">
        <button class="sp-play" id="sp-play" aria-label="اسمع الجملة">${ICON.speaker}<span>اسمع</span></button>
        <button class="btn btn-sm btn-ghost" id="sp-slow" aria-label="اسمع بالراحة">×0.7 بالراحة</button>
        <span class="tiny" id="sp-hint">سمعها مرة ولا جوج، ومن بعد سجّل.</span>
      </div>
      <div id="sp-zone"></div>
      <div id="sp-out"></div>
    </div>`;
    progress();
    stage.querySelector('#sp-play').addEventListener('click',async()=>{
      const a=await playRef(it.de,stage.querySelector('#sp-play'),1);
      if(a)stage.querySelector('#sp-hint').textContent='الآن سجّل صوتك — بلا استعجال.';
    });
    stage.querySelector('#sp-slow').addEventListener('click',()=>playRef(it.de,null,.7));
    drawZone();
  };

  const drawZone=()=>{
    const zone=stage.querySelector('#sp-zone');
    const e=env();
    if(e){zone.innerHTML=stateCard(e);return;}
    zone.innerHTML=`<div class="sp-rec-zone">
      <button class="sp-rec" id="sp-rec" aria-label="سجّل صوتك">${ICON.mic}</button>
      <div class="sp-rec-hint">اضغط وسجّل الجملة. كتحبس وحدها إلا طوّلتي.</div>
    </div>`;
    zone.querySelector('#sp-rec').addEventListener('click',startRec);
  };

  const stateCard=k=>`<div class="sp-state ${k==='denied'||k==='nodevice'||k==='busy'?'err':'warn'}">
    <b>${esc(msg(k).t)}</b><span>${esc(msg(k).d)}</span>
    ${k==='denied'||k==='busy'?`<button class="btn btn-sm btn-ghost" id="sp-again" style="margin-top:.6rem">${ICON.replay} أعد المحاولة</button>`:''}
  </div>`;

  /* the choice comes before the first take, not after it */
  const drawChoice=()=>{
    const zone=stage.querySelector('#sp-zone');
    zone.innerHTML=`<div class="sp-consent">
      <div class="sp-consent-t">قبل أن تسجّل: هل يسمعك المتصفح؟</div>
      <p>إذا شغّلت التعرّف على الكلام، يرسل المتصفح (Chrome) الصوت إلى خدمة Google لمقارنة نطقك بالجملة. وإذا أغلقتَه، يبقى كل شيء في الجهاز والتقييم تقوم به أنت.</p>
      <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.7rem">
        <button class="btn btn-primary btn-sm" data-consent="on">شعّل التعرّف</button>
        <button class="btn btn-ghost btn-sm" data-consent="off">خليه مطفي</button>
      </div>
      <p class="tiny" style="margin:.5rem 0 0">الاختيار يُسجَّل في هذا الجهاز، ويمكنك تغييره من صفحة النطق.</p>
    </div>`;
    zone.querySelectorAll('[data-consent]').forEach(b=>b.addEventListener('click',()=>{
      SPK.setRec(b.dataset.consent==='on');
      drawZone();
      startRec();
    }));
  };

  const startRec=async()=>{
    if(st.busy)return;
    const e=env();
    if(e){stage.querySelector('#sp-zone').innerHTML=stateCard(e);return;}
    if(SR()&&!SPK.asked()){drawChoice();return;}
    st.busy=true;st.stopping=false;
    stopRef();
    const zone=stage.querySelector('#sp-zone');
    try{
      await Rec.start(tick=>{
        const m=zone.querySelector('.sp-meter i');
        if(m)m.style.width=Math.max(3,Math.min(100,Math.round(tick.rms*460)))+'%';
      });
    }catch(err){
      st.busy=false;
      const k=MIC_ERR[err&&err.name]||'denied';
      zone.innerHTML=stateCard(k);
      const again=zone.querySelector('#sp-again');
      if(again)again.addEventListener('click',startRec);
      return;
    }
    st.recog=recognise(t=>{
      st.interim=t;
      const live=stage.querySelector('#sp-live');
      if(live)live.textContent=t?'«'+t+'»':'كيسمع…';
    });
    drawRecording();
    const words=String(items[st.i].de).split(/\s+/).length;
    const maxMs=Math.min(15000,Math.max(6000,words*900+4000));
    st.maxTimer=setTimeout(()=>{if(st.busy)stopRec(true);},maxMs);
  };

  const drawRecording=()=>{
    const zone=stage.querySelector('#sp-zone');
    const quiet=REDUCE();
    zone.innerHTML=`<div class="sp-rec-zone recording">
      <div class="sp-rec-live">
        <button class="sp-rec on" id="sp-stop" aria-label="وقّف التسجيل">${ICON.check}</button>
        <div class="sp-rec-side">
          <div class="sp-timer num" id="sp-timer">0.0 ث</div>
          ${quiet?'':'<div class="sp-meter"><i style="width:3%"></i></div>'}
          <div class="sp-live" id="sp-live">كيسمع…</div>
        </div>
      </div>
      <div class="sp-rec-hint">تحدّث بصوت عادي. اضغط ✓ لتتوقف.</div>
    </div>`;
    zone.querySelector('#sp-stop').addEventListener('click',()=>stopRec(false));
    if(st.timer)clearInterval(st.timer);
    st.timer=setInterval(()=>{
      const t=zone.querySelector('#sp-timer');
      if(t)t.textContent=Rec.elapsed().toFixed(1)+' ث';
    },100);
  };

  const stopRec=async(auto)=>{
    if(!st.busy||st.stopping)return;
    st.stopping=true;
    if(st.timer)clearInterval(st.timer);
    if(st.maxTimer)clearTimeout(st.maxTimer);
    const zone=stage.querySelector('#sp-zone');
    zone.innerHTML=`<div class="sp-working"><span class="sp-dot"></span>كنحللو التسجيل…</div>`;
    let take=null;
    try{take=await Rec.stop();}
    catch(e){take=null;}
    const recog=st.recog;st.recog=null;
    if(recog)recog.stop();
    let rec={ok:false,reason:'off'};
    if(recog){
      rec=await Promise.race([
        recog.done,
        new Promise(r=>setTimeout(()=>r({ok:false,reason:'timeout',text:''}),2500))
      ]);
      try{recog.abort();}catch(e){}
    }
    st.busy=false;st.stopping=false;
    if(st.cur&&st.cur.url){try{URL.revokeObjectURL(st.cur.url);}catch(e){}}
    st.cur=take?{url:take.url,dur:take.dur}:null;
    const it=items[st.i];
    if(!take||!take.blob||!take.blob.size){
      SPK.recordAttempt({de:it.de,ar:it.ar,level:it.level,lesson:it.lesson,mode:'silence',dur:take?take.dur:0});
      drawSelf(it,take||{url:'',dur:0},'silent',{auto});
      return;
    }
    const silent=take.measured&&take.peak<SILENT_PEAK;
    if(silent){
      SPK.recordAttempt({de:it.de,ar:it.ar,level:it.level,lesson:it.lesson,mode:'silence',dur:take.dur});
      drawSelf(it,take,'silent',{auto});
      return;
    }
    const text=(rec&&rec.text)||st.interim||'';
    if(rec&&rec.ok&&/[A-Za-zÄÖÜäöüß]/.test(text)){
      const m=SPK.scoreAttempt(it.de,text);
      SPK.recordAttempt({de:it.de,ar:it.ar,level:it.level,lesson:it.lesson,mode:'rec',
        score:m.score,hit:m.hit,total:m.total,extra:m.extraCount,missed:m.missedWords,
        dur:take.dur,marked:m});
      st.out.push({de:it.de,score:m.score});
      drawScored(it,take,m,text);
      return;
    }
    const reason=!SR()?'norec'
      :(rec&&rec.reason==='off')?'off'
      :(rec&&rec.reason==='timeout')?'recfail'
      :(rec&&!rec.ok?recReason(rec.reason):'nospeech');
    drawSelf(it,take,reason,{auto});
  };

  /* ---- a measured result ---- */
  const drawScored=(it,take,m,text)=>{
    const out=stage.querySelector('#sp-out');
    const z=stage.querySelector('#sp-zone');if(z)z.innerHTML='';
    const v=SPK.verdict(m.score);
    const fix=SPK.firstFix(m.missedWords);
    const pairs=(m.pairs||[]).filter(p=>p.heard);
    out.innerHTML=`<div class="sp-result">
      <div class="sp-verdict ${v.key}">
        <div class="score-ring" style="--p:${m.score}"><span>${m.score}%</span></div>
        <div class="sp-verdict-txt"><b>${esc(v.t)}</b><span>${esc(v.d)}</span></div>
      </div>

      <div class="sp-block">
        <div class="sp-lbl">الجملة، وكل كلمة فيها</div>
        <div class="sp-marked de" dir="ltr">${m.words.map(w=>`<span class="w ${w.hit?'hit':(w.gap?'gap':'miss')}">${esc(w.w)}</span>`).join(' ')}</div>
        <div class="sp-key"><span class="sp-k hit"></span> وقعات <span class="sp-k miss"></span> فاتت</div>
      </div>

      <div class="sp-block">
        <div class="sp-lbl">ما سمعه المتصفح</div>
        <div class="sp-marked de" dir="ltr">${m.typedWords.length
          ? m.typedWords.map(w=>`<span class="w ${w.hit?'hit':(w.gap?'gap':'extra')}">${esc(w.w)}</span>`).join(' ')
          : '<span class="w gap">—</span>'}</div>
      </div>

      ${m.missedWords.length?`<div class="sp-block">
        <div class="sp-lbl">الكلمات التي فاتت (${m.missedWords.length})</div>
        <div class="sp-words">${m.missedWords.map(w=>`<span class="chip chip-err de">${esc(w)}</span>`).join('')}</div>
        ${pairs.length?`<ul class="sp-pairs">${pairs.slice(0,4).map(p=>`<li>سمعوها <b class="de">${esc(p.heard)}</b> — والأصل <b class="de">${esc(p.target)}</b></li>`).join('')}</ul>`:''}
      </div>`:`<div class="sp-block"><div class="sp-oknote">${ICON.check} كل كلمة وقعات</div></div>`}

      ${fix?`<div class="sp-fix">
        <span class="sp-fix-w de">${esc(fix.word)}</span>
        <span>${esc(fix.tip||'أعد هذه الكلمة وحدها على راحتك، ثم أدخلها في الجملة.')}</span>
      </div>`:''}

      <div class="sp-players">
        <button class="btn btn-sm btn-ghost" id="sp-ref">${ICON.speaker} الأصلية</button>
        <button class="btn btn-sm btn-ghost" id="sp-ref-slow">×0.7</button>
        <span class="sp-mine-lbl">تسجيلك</span>
        <audio class="sp-audio" id="sp-mine" controls preload="metadata" src="${take.url}"></audio>
      </div>

      <div class="sp-actions">
        <button class="btn btn-ghost btn-sm" id="sp-again">${ICON.replay} أعد التسجيل</button>
        <button class="btn btn-primary" id="sp-next">${st.i>=items.length-1?'شاهد الخلاصة':'الجملة التالية'} ${ICON.arrow}</button>
      </div>
      <p class="tiny sp-fine">النقطة من مقارنة الكلمات التي سمعها المتصفح مع الجملة — وليست قياساً صوتياً دقيقاً. وقد تظهر كلمة «فاتت» وهي غير مسموعة بطريقة مختلفة.</p>
    </div>`;
    wire(it,take,{});
  };

  /* ---- the honest fallback: no measured score, a self-check ---- */
  const drawSelf=(it,take,reason,opt={})=>{
    const out=stage.querySelector('#sp-out');
    const z=stage.querySelector('#sp-zone');if(z)z.innerHTML='';
    const words=String(it.de).replace(/[.!?…]+$/,'').split(/\s+/).filter(Boolean);
    const tricky=words.map(w=>({w,tip:(SPK.tipsFor(w)||[])[0]||''})).filter(x=>x.tip);
    const kind=(reason==='silent'||reason==='nospeech')?'warn':'info';
    out.innerHTML=`<div class="sp-result">
      <div class="sp-state ${kind}">
        <b>${esc(msg(reason).t)}</b><span>${esc(msg(reason).d)}</span>
        ${opt.auto?'<span class="sp-sub">أوقفنا التسجيل تلقائياً لأنه طال.</span>':''}
      </div>

      <div class="sp-block">
        <div class="sp-lbl">سمع الأصلية، ومن بعد تسجيلك</div>
        <div class="sp-players">
          <button class="btn btn-sm btn-ghost" id="sp-ref">${ICON.speaker} الأصلية</button>
          <button class="btn btn-sm btn-ghost" id="sp-ref-slow">×0.7</button>
        </div>
        ${take&&take.url?`<div class="sp-mine"><span class="sp-mine-lbl">تسجيلك</span>
          <audio class="sp-audio" id="sp-mine" controls preload="metadata" src="${take.url}"></audio></div>`:''}
      </div>

      <div class="sp-block">
        <div class="sp-lbl">الكلمات التي يجب أن تسمعها</div>
        <div class="sp-words">${words.map(w=>`<span class="chip ${(SPK.tipsFor(w)||[]).length?'chip-gold':''} de">${esc(w)}</span>`).join('')}</div>
        ${tricky.length?`<ul class="sp-tips">${tricky.slice(0,4).map(x=>`<li><b class="de">${esc(x.w)}</b><span>${esc(x.tip)}</span></li>`).join('')}</ul>`:''}
      </div>

      <div class="sp-selfq">
        <div class="sp-lbl">قارن أنت: هل نطقتها مثل الأصل؟</div>
        <div class="row" style="gap:.5rem;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" data-self="ok">${ICON.check} بدت جيدة</button>
          <button class="btn btn-ghost btn-sm" data-self="retry">أحتاج محاولة أخرى</button>
        </div>
        <p class="tiny">لن نمنحك نقطة لأننا لم نقس. التقييم هنا لك أنت، وتُسجّله لترى التقدم في صفحتك.</p>
      </div>

      <div class="sp-actions">
        <button class="btn btn-ghost btn-sm" id="sp-again">${ICON.replay} أعد التسجيل</button>
        <button class="btn btn-primary" id="sp-next">${st.i>=items.length-1?'شاهد الخلاصة':'الجملة التالية'} ${ICON.arrow}</button>
      </div>
    </div>`;
    let committed=false;
    const commit=self=>{
      if(committed)return;
      committed=true;
      SPK.recordAttempt({de:it.de,ar:it.ar,level:it.level,lesson:it.lesson,mode:'self',self,dur:take.dur});
      st.out.push({de:it.de,score:null});
      progress();
    };
    out.querySelectorAll('[data-self]').forEach(b=>b.addEventListener('click',()=>{
      commit(b.dataset.self);
      out.querySelectorAll('[data-self]').forEach(x=>x.classList.toggle('on',x===b));
      toast(b.dataset.self==='ok'?'سُجّل: بدت لي جيدة':'سُجّل: ما زلت تحتاج إعادة');
    }));
    wire(it,take,{beforeNext:()=>commit('')});
  };

  /* ---- shared wiring for both result cards ---- */
  const wire=(it,take,{beforeNext}={})=>{
    const out=stage.querySelector('#sp-out');
    const refBtn=out.querySelector('#sp-ref');
    if(refBtn)refBtn.addEventListener('click',()=>playRef(it.de,refBtn,1));
    const slowBtn=out.querySelector('#sp-ref-slow');
    if(slowBtn)slowBtn.addEventListener('click',()=>playRef(it.de,null,.7));
    out.querySelector('#sp-again').addEventListener('click',()=>{
      if(beforeNext)beforeNext();
      out.innerHTML='';
      drawZone();
      const btn=stage.querySelector('#sp-rec');
      if(btn)btn.focus();
    });
    out.querySelector('#sp-next').addEventListener('click',()=>{
      if(beforeNext)beforeNext();
      next();
    });
  };

  const next=()=>{
    if(st.i>=items.length-1){finish();return;}
    st.i++;
    draw();
  };

  const finish=()=>{
    const scored=st.out.filter(o=>typeof o.score==='number');
    const avg=scored.length?Math.round(scored.reduce((a,b)=>a+b.score,0)/scored.length):null;
    SPK.rememberSession(items);
    if(avg!==null)addXp(Math.round(avg/10)+(avg>=85?10:0));
    checkBadges();
    const sp=SPK.summary();
    bar.style.width='100%';
    avgEl.textContent=avg===null?'—':avg+'%';
    stage.innerHTML=`<div class="sp-card sp-summary">
      <div class="sp-meta"><span class="chip">${st.out.length} ${arN(st.out.length,'attempt')}</span><span class="chip">${scored.length} مصححة</span></div>
      <div class="sp-big">${avg===null?'<span class="de">—</span>':`<span class="num">${avg}</span><small>%</small>`}</div>
      <div class="sp-sub">${avg===null?'هذه الجلسة كانت بلا نقطة (مقارنة ذاتية). ومع ذلك، سُجّلت المحاولات.':(avg>=85?'نطق نقي. أكمل إلى الجمل الأطول.':'انظر الكلمات أدناه، وأعد الجلسة بها.')}</div>
      <div class="sp-stats">
        <div><b class="num">${st.out.length}</b><span>جمل في الجلسة</span></div>
        <div><b class="num">${sp.avg===null?'—':sp.avg+'%'}</b><span>متوسطك كامل</span></div>
        <div><b class="num">${sp.scored?sp.best+'%':'—'}</b><span>أفضل نتيجة</span></div>
      </div>
      ${sp.weak.length?`<div class="sp-block"><div class="sp-lbl">كلمات كتغلط فيها</div>
        <div class="sp-words">${sp.weak.map(w=>`<span class="chip chip-err de">${esc(w.w)}<b class="sp-num">×${w.miss}</b></span>`).join('')}</div></div>`:''}
      <div class="sp-actions">
        <button class="btn btn-ghost btn-sm" id="sp-again">${ICON.replay} أعد الجلسة</button>
        <a class="btn btn-primary" href="#/speak">سالي ${ICON.arrow}</a>
      </div>
    </div>`;
    stage.querySelector('#sp-again').addEventListener('click',()=>{
      st.i=0;st.out=[];draw();
    });
  };

  draw();
  return cleanup;
}
