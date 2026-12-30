/* Almaniti — النطق (speak) pages
   Routes: #/speak · #/speak/run · #/speak/lesson/<lessonId>

   The learner hears a German sentence from the course, records themselves,
   and gets either a measured score (when the browser has SpeechRecognition)
   or an honest self-check (when it does not). The recording never leaves the
   device: it lives in a Blob URL until the next sentence.

   Every failure below (no mic, blocked mic, insecure origin, silence, no
   recognition, recognition that failed) leaves the page working and says what
   happened in Darija — never an English error. */
import {ICON,esc,store,toast,addXp,checkBadges,todayStr,audioUrl,loadAudioManifest} from '../core.js';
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
  insecure:{t:'التسجيل كيحتاج اتصال آمن',d:'هاد الصفحة محلولة بلا https، والمتصفح كيعطي الميكرو غير على https ولا localhost. الصوت الأصلي والكلمات كيخدمو عادي — غير التسجيل ما غاديش يخدم هنا.'},
  unsupported:{t:'هاد المتصفح ما كيعطيش الميكرو للصفحات',d:'جرّب Chrome ولا Safari فآخر نسخة. وتقدر دابا تسمع الجملة وتقرا الكلمات.'},
  norecorder:{t:'المتصفح ما كيدعمش التسجيل',d:'هاد النسخة ما فيهاش MediaRecorder. سمع الجملة وقرا الكلمات، ولا جرّب من متصفح آخر.'},
  denied:{t:'الميكرو مسدود',d:'سديتي الإذن. من أيقونة القفل فجنب العنوان، سمح بالميكرو وعاود جرّب. الصوت الأصلي والكلمات كيخدمو بلا ميكرو.'},
  nodevice:{t:'ما لقيناش ميكرو',d:'المتصفح ما شافش ميكرو فهاد الجهاز. وصّل واحد، ولا جرّب من التليفون.'},
  busy:{t:'الميكرو مشغول',d:'شي تطبيق آخر كيستعمل الميكرو. سدّه وعاود جرّب.'},
  silent:{t:'التسجيل فيه سكوت',d:'وصلنا تسجيل بلا صوت. تحقّق واش الميكرو ماشي مكتوم، قرّب شوية، وهضر بصوت عادي.'},
  nospeech:{t:'المتصفح ما سمعش حتى كلمة',d:'التسجيل فيه صوت، ولكن التعرّف على الكلام ما لقا فيه حتى كلمة. عاود بالراحة، ولا قارن راسك بالصوت.'},
  off:{t:'التعرّف على الكلام مطفي',d:'نتا اللي طفّيتيه، وهاكا كلشي كيبقى فالجهاز. سمع الأصلية والتسجيل ديالك وقارن — والكلمات اللي تحت هي اللي خاصك تركز عليها.'},
  norec:{t:'المتصفح ما عندوش التعرّف على الكلام',d:'ما غانعطيوكش نقطة حيت ما قسناش. سمع الأصلية، سمع التسجيل ديالك، وقارن — والكلمات اللي تحت هي اللي خاصك تركز عليها.'},
  neterr:{t:'التعرّف على الكلام ما وصلش',d:'المتصفح كيصيفط الصوت لخدمة التعرّف ديالو، وما وصلش ليها. التسجيل ديالك كاين — قارن راسك بالصوت.'},
  recfail:{t:'التعرّف على الكلام توقّف',d:'ما قدرناش ناخدو النص. التسجيل ديالك كاين — قارن راسك بالصوت.'}
};
const msg=k=>MSG[k]||MSG.recfail;

/* ---------- reference audio ---------- */
let ref=null;
function stopRef(){if(ref){try{ref.pause();}catch(e){}ref=null;}}
async function playRef(text,btn,rate=1){
  await loadAudioManifest();
  const url=audioUrl(text);
  if(!url){toast('ما لقيناش الصوت ديال هاد الجملة.');return null;}
  stopRef();
  const a=new Audio(url);a.playbackRate=rate;
  if(btn)btn.classList.add('playing');
  a.onended=()=>{if(btn)btn.classList.remove('playing');};
  a.onerror=()=>{if(btn)btn.classList.remove('playing');toast('الملف الصوتي ما تحمّلش. تحقّق من الإنترنت وعاود.');};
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
const PRIVACY=`<div class="sp-privacy">${ICON.lock}<span>التسجيل كيبقى فالجهاز: ألمانيتي ما كترفع حتى حاجة.</span></div>`;
const recLine=()=>{
  const has=!!SR();
  if(!has)return `<div class="sp-note">${ICON.ear}<span>التعرّف على الكلام ما كاينش فهاد المتصفح، إدن غادي تقارن راسك بالصوت — بلا نقطة مزوّرة.</span></div>`;
  if(!SPK.recEnabled())return `<div class="sp-note">${ICON.ear}<span>طفتي التعرّف على الكلام. كلشي غادي يبقى فالجهاز، والتقييم ديالك نتا اللي كتديرو.</span></div>`;
  return `<div class="sp-note">${ICON.ear}<span>التعرّف على الكلام كيديرو المتصفح (Chrome كيصيفط الصوت لخدمة Google). التسجيل ديالك ما كيتصيفطش من عند ألمانيتي.</span></div>`;
};
const scoreChip=s=>s===null||s===undefined?'<span class="chip">بلا نقطة</span>'
  :`<span class="chip ${s>=85?'chip-ok':(s>=60?'chip-gold':'chip-err')}">${s}%</span>`;

/* The choice, asked once per device before recognition can ever run. */
function consentCard(){
  return `<div class="card card-pad sp-consent" id="sp-consent" style="margin-top:1rem">
    <div class="h4">قبل ما تبدا: واش المتصفح يسمعك؟</div>
    <p class="small" style="margin:.35rem 0 0">إلا شعّلتي التعرّف على الكلام، المتصفح (Chrome) كيصيفط الصوت لخدمة Google باش يقارن نطقك بالجملة. إلا طفّيتيه، كلشي كيبقى فالجهاز والتقييم كتديرو نتا.</p>
    <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.7rem">
      <button class="btn btn-primary btn-sm" data-consent="on">شعّل التعرّف</button>
      <button class="btn btn-ghost btn-sm" data-consent="off">خليه مطفي</button>
    </div>
    <p class="tiny" style="margin:.5rem 0 0">الاختيار كيتسجل فهاد الجهاز، وكتقدر تبدلو من بعد.</p>
  </div>`;
}
function statusCard(){
  const has=!!SR();
  return `<div class="card card-pad" id="sp-rec-card" style="margin-top:1rem">
    <div class="row-between">
      <div class="h4">التعرّف على الكلام</div>
      <button class="btn btn-sm ${has&&SPK.recEnabled()?'btn-ghost':'btn-soft'}" data-rec-toggle ${has?'':'disabled'}>
        ${has?(SPK.recEnabled()?'طفي':'شعّل'):'ما كاينش'}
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
      <div class="kicker">النطق</div>
      <h1 class="h2">قولها بصوتك، وشوف شحال قربتي</h1>
      <p class="lead" style="margin:0">سمع الجملة بصوت ألماني حقيقي، عاودها بالميكرو ديالك، ومن بعد شوف كل كلمة — اللي وقعات واللي فاتت. الكلمات اللي كتغلط فيها كترجع ليك.</p>
    </div>

    ${err?`<div class="sp-state err"><b>ما قدرناش نحمّلو لائحة الجمل</b><span>${esc(err)} — تحقّق من الإنترنت وعاود. باقي الصفحات كيخدمو عادي.</span></div>`:''}

    <div class="hero-app">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div>
          <div class="ar-kicker" style="color:rgba(245,241,230,.55)">${sp.attempts?'كمّل من هنا':'ابدا من هنا'} · ${lvLabel(lv)}</div>
          <div class="h3" style="color:#F7F4EC;margin-top:.2rem">${SPK.SESSION} جمل، وحدة بوحدة</div>
        </div>
        <div class="row" style="gap:.4rem;flex-wrap:wrap">
          <a class="btn btn-primary" href="#/speak/run">${ICON.mic} ابدا التسجيل</a>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b class="num">${c.sent}</b><span>جملة فهاد المستوى</span></div>
        <div class="hero-stat"><b class="num">${sp.sentences}</b><span>جملة جرّبتيها</span></div>
        <div class="hero-stat"><b class="num">${sp.avg===null?'—':sp.avg+'%'}</b><span>متوسط النتيجة</span></div>
        <div class="hero-stat"><b class="num">${sp.scored?sp.best+'%':'—'}</b><span>أحسن نتيجة</span></div>
      </div>
    </div>

    ${PRIVACY}

    ${has&&!SPK.asked()?consentCard():statusCard()}

    <div class="card card-pad" style="margin-top:1rem">
      <div class="row-between"><div class="h4">المستوى</div><span class="tiny">${c.all} جملة فكل المستويات</span></div>
      <div class="sp-chips" data-lv>
        ${SPK.LEVELS.map(x=>`<button type="button" data-set-lv="${x.id}" class="${x.id===lv?'on':''}">${x.name}</button>`).join('')}
      </div>
      <p class="tiny" style="margin:.6rem 0 0">الجمل كلها من الدروس ديالك: أمثلة المفردات، أمثلة القاعدة، وحوارات الدروس — بصوتها المسجل.</p>
    </div>


    ${sp.recent.length?`<div class="card card-pad" style="margin-top:1rem">
      <div class="row-between"><div class="h4">آخر المحاولات</div><a class="btn btn-sm btn-ghost" href="#/me">فالتقدم</a></div>
      <div class="sp-hist">
        ${sp.recent.map(h=>`<div class="sp-hist-row">
          <span class="de">${esc(h.de)}</span>
          <span class="sp-hist-meta">${h.mode==='self'?'مقارنة ذاتية':(h.mode==='silence'?'سكوت':'مصحّح')}</span>
          ${scoreChip(h.score)}
        </div>`).join('')}
      </div>
    </div>`:''}

    <div class="card card-pad" style="margin-top:1rem">
      <div class="h4">كلمات كتغلط فيها</div>
      ${sp.weak.length?`<div class="sp-weak">${sp.weak.map(w=>`<span class="chip chip-err de">${esc(w.w)}<b class="sp-num">×${w.miss}</b></span>`).join('')}</div>
        <p class="tiny" style="margin:.6rem 0 0">هادو الكلمات اللي فاتوك كثر من اللي وقعتي فيهم. الجلسة الجاية كتبدا بيهم.</p>`
      :`<p class="small" style="margin:.35rem 0 0">مازال ما تجمعات شي كلمات ناقصة. سجّل شي جملة، وغادي تبان هنا بالضبط شنو خاصك تعاود.</p>`}
    </div>

    <p class="tiny" style="margin-top:1rem">كلشي كيخدم بلا إنترنت غير التعرّف على الكلام. فكل درس كاين زر «تمرّن على النطق» كيجيب جمل الدرس بوحدهم.</p>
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
    toast(on?'التعرّف مشعّل — المتصفح كيصيفط الصوت لخدمة التعرّف':'التعرّف مطفي — كلشي كيبقى فالجهاز');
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
    toast(on?'التعرّف على الكلام مشعّل':'التعرّف على الكلام مطفي — كلشي كيبقى فالجهاز');
  });
}

/* ============================================================ session */
function emptyPage(title,text,cta){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">النطق</div><h1 class="h2">${esc(title)}</h1></div>
    <div class="sp-state"><b>${esc(title)}</b><span>${esc(text)}</span></div>
    <div class="row" style="gap:.5rem;margin-top:1rem">${cta||''}<a class="btn btn-ghost" href="#/speak">رجع للنطق</a></div>
  </div>`,{active:'speak'});
}
const errPage=(t,d)=>emptyPage(t,d,`<a class="btn btn-primary" href="#/speak">عاود</a>`);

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
  catch(e){return errPage('ما قدرناش نحمّلو الجمل','تحقّق من الإنترنت وعاود. باقي المنصة كتخدم عادي.');}
  const lv=SPK.level();
  const items=SPK.buildSession(SPK.pool(idx,lv),{n:SPK.SESSION});
  if(!items.length)return errPage('ما كايناش جمل فهاد المستوى','بدّل المستوى ولا اختار «كلشي» باش تبدا.');
  const html=sessionHtml({title:'جلسة نطق · '+lvLabel(lv),
    sub:'سمع الجملة، عاودها بصوتك، وشوف كل كلمة. ما كاينش وقت — خود راحتك.',
    back:'#/speak',backLabel:'النطق',here:'جلسة',count:items.length});
  return {html:shell(html,{active:'speak'}),mount:el=>mountSession(el,items)};
}

export async function speakLesson(lessonId){
  let idx=null,c=null;
  try{[idx,c]=await Promise.all([SPK.ready(),D.course()]);}
  catch(e){return errPage('ما قدرناش نحمّلو الدرس','تحقّق من الإنترنت وعاود.');}
  let les=null,mod=null;
  for(const m of (c.modules||[])){
    const l=(m.lessons||[]).find(x=>x.id===lessonId);
    if(l){les=l;mod=m;break;}
  }
  if(!les)return errPage('ما لقيناش هاد الدرس','يمكن الرابط قديم. ارجع للمسار واختار الدرس من جديد.');
  const items=SPK.lessonPool(idx,lessonId).slice(0,10);
  if(!items.length)return emptyPage('هاد الدرس ما عندوش جمل بصوت',
    'الدروس اللي فيهم حوارات وأمثلة بصوتها هي اللي كتعطي جمل للنطق. جرّب جلسة من المستوى كامل.',
    `<a class="btn btn-primary" href="#/speak/run">جلسة ${lvLabel(SPK.level())}</a>`);
  const lv=String(mod.level||'').toUpperCase();
  const html=sessionHtml({title:'نطق · '+les.title,
    sub:`${items.length} جمل من هاد الدرس (${lv}) — الحوار والأمثلة، بصوتها المسجل.`,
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
      if(a)stage.querySelector('#sp-hint').textContent='دابا سجّل بصوتك — بلا ما تستعجل.';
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
    ${k==='denied'||k==='busy'?`<button class="btn btn-sm btn-ghost" id="sp-again" style="margin-top:.6rem">${ICON.replay} عاود جرّب</button>`:''}
  </div>`;

  /* the choice comes before the first take, not after it */
  const drawChoice=()=>{
    const zone=stage.querySelector('#sp-zone');
    zone.innerHTML=`<div class="sp-consent">
      <div class="sp-consent-t">قبل ما تسجّل: واش المتصفح يسمعك؟</div>
      <p>إلا شعّلتي التعرّف على الكلام، المتصفح (Chrome) كيصيفط الصوت لخدمة Google باش يقارن نطقك بالجملة. إلا طفّيتيه، كلشي كيبقى فالجهاز والتقييم كتديرو نتا.</p>
      <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:.7rem">
        <button class="btn btn-primary btn-sm" data-consent="on">شعّل التعرّف</button>
        <button class="btn btn-ghost btn-sm" data-consent="off">خليه مطفي</button>
      </div>
      <p class="tiny" style="margin:.5rem 0 0">الاختيار كيتسجل فهاد الجهاز، وكتقدر تبدلو من صفحة النطق.</p>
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
      <div class="sp-rec-hint">هضر بصوت عادي. اضغط ✓ باش تحبس.</div>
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
        <div class="sp-lbl">اللي سمعو المتصفح</div>
        <div class="sp-marked de" dir="ltr">${m.typedWords.length
          ? m.typedWords.map(w=>`<span class="w ${w.hit?'hit':(w.gap?'gap':'extra')}">${esc(w.w)}</span>`).join(' ')
          : '<span class="w gap">—</span>'}</div>
      </div>

      ${m.missedWords.length?`<div class="sp-block">
        <div class="sp-lbl">الكلمات اللي فاتت (${m.missedWords.length})</div>
        <div class="sp-words">${m.missedWords.map(w=>`<span class="chip chip-err de">${esc(w)}</span>`).join('')}</div>
        ${pairs.length?`<ul class="sp-pairs">${pairs.slice(0,4).map(p=>`<li>سمعوها <b class="de">${esc(p.heard)}</b> — والأصل <b class="de">${esc(p.target)}</b></li>`).join('')}</ul>`:''}
      </div>`:`<div class="sp-block"><div class="sp-oknote">${ICON.check} كل كلمة وقعات</div></div>`}

      ${fix?`<div class="sp-fix">
        <span class="sp-fix-w de">${esc(fix.word)}</span>
        <span>${esc(fix.tip||'عاود هاد الكلمة وحدها بالراحة، ومن بعد دخلها فالجملة.')}</span>
      </div>`:''}

      <div class="sp-players">
        <button class="btn btn-sm btn-ghost" id="sp-ref">${ICON.speaker} الأصلية</button>
        <button class="btn btn-sm btn-ghost" id="sp-ref-slow">×0.7</button>
        <span class="sp-mine-lbl">التسجيل ديالك</span>
        <audio class="sp-audio" id="sp-mine" controls preload="metadata" src="${take.url}"></audio>
      </div>

      <div class="sp-actions">
        <button class="btn btn-ghost btn-sm" id="sp-again">${ICON.replay} عاود سجّل</button>
        <button class="btn btn-primary" id="sp-next">${st.i>=items.length-1?'شوف الخلاصة':'الجملة الجاية'} ${ICON.arrow}</button>
      </div>
      <p class="tiny sp-fine">النقطة من مقارنة الكلمات اللي سمعها المتصفح مع الجملة — ماشي قياس صوتي دقيق. كلمة ممكن تبان «فاتت» وهي غير مسموعة بطريقة مختلفة.</p>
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
        ${opt.auto?'<span class="sp-sub">حبسنا التسجيل بوحدنا حيت طال.</span>':''}
      </div>

      <div class="sp-block">
        <div class="sp-lbl">سمع الأصلية، ومن بعد التسجيل ديالك</div>
        <div class="sp-players">
          <button class="btn btn-sm btn-ghost" id="sp-ref">${ICON.speaker} الأصلية</button>
          <button class="btn btn-sm btn-ghost" id="sp-ref-slow">×0.7</button>
        </div>
        ${take&&take.url?`<div class="sp-mine"><span class="sp-mine-lbl">التسجيل ديالك</span>
          <audio class="sp-audio" id="sp-mine" controls preload="metadata" src="${take.url}"></audio></div>`:''}
      </div>

      <div class="sp-block">
        <div class="sp-lbl">الكلمات اللي خاصك تسمع</div>
        <div class="sp-words">${words.map(w=>`<span class="chip ${(SPK.tipsFor(w)||[]).length?'chip-gold':''} de">${esc(w)}</span>`).join('')}</div>
        ${tricky.length?`<ul class="sp-tips">${tricky.slice(0,4).map(x=>`<li><b class="de">${esc(x.w)}</b><span>${esc(x.tip)}</span></li>`).join('')}</ul>`:''}
      </div>

      <div class="sp-selfq">
        <div class="sp-lbl">قارن نتا: واش نطقتها بحال الأصل؟</div>
        <div class="row" style="gap:.5rem;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" data-self="ok">${ICON.check} بانت ليا مزيانة</button>
          <button class="btn btn-ghost btn-sm" data-self="retry">باقي خاصني نعاود</button>
        </div>
        <p class="tiny">ما غانعطيوكش نقطة حيت ما قسناش. التقييم هنا ديالك نتا، وكتسجلو باش تشوف التقدم فالتقدم ديالك.</p>
      </div>

      <div class="sp-actions">
        <button class="btn btn-ghost btn-sm" id="sp-again">${ICON.replay} عاود سجّل</button>
        <button class="btn btn-primary" id="sp-next">${st.i>=items.length-1?'شوف الخلاصة':'الجملة الجاية'} ${ICON.arrow}</button>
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
      toast(b.dataset.self==='ok'?'تسجلت: بانت ليا مزيانة':'تسجلت: باقي خاصك تعاود');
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
      <div class="sp-meta"><span class="chip">${st.out.length} محاولة</span><span class="chip">${scored.length} مصححة</span></div>
      <div class="sp-big">${avg===null?'<span class="de">—</span>':`<span class="num">${avg}</span><small>%</small>`}</div>
      <div class="sp-sub">${avg===null?'هاد الجلسة كانت بلا نقطة (مقارنة ذاتية). واخا هاكا، المحاولات تسجلو.':(avg>=85?'نطق نقي. كمّل للجمل الأطول.':'شوف الكلمات اللي تحت، وعاود الجلسة بيهم.')}</div>
      <div class="sp-stats">
        <div><b class="num">${st.out.length}</b><span>جمل فالجلسة</span></div>
        <div><b class="num">${sp.avg===null?'—':sp.avg+'%'}</b><span>متوسطك كامل</span></div>
        <div><b class="num">${sp.scored?sp.best+'%':'—'}</b><span>أحسن نتيجة</span></div>
      </div>
      ${sp.weak.length?`<div class="sp-block"><div class="sp-lbl">كلمات كتغلط فيها</div>
        <div class="sp-words">${sp.weak.map(w=>`<span class="chip chip-err de">${esc(w.w)}<b class="sp-num">×${w.miss}</b></span>`).join('')}</div></div>`:''}
      <div class="sp-actions">
        <button class="btn btn-ghost btn-sm" id="sp-again">${ICON.replay} عاود الجلسة</button>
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
