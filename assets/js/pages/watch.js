/* DeutschSahla — watch a film and tap a word in its subtitle.
   One page (#/watch/<film>): the film, its German line under the picture,
   and a word sheet that shows the meaning, plays the clip and keeps the word
   as a card with the sentence it came from.

   Everything it shows already exists on the site: the films and their beats
   (data/stories.json), the headwords (data/vocab.json + each film's own
   vocabulary rows) and the clips (data/audio.json). words.js does the matching
   and says plainly when a form has no entry. */
import {ICON,esc,loadAudioManifest,audioUrl,toast, arN, grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {srs,addCard,hasCard,removeCard,keyOf,setSrsLang} from '../srs.js';
import {buildIndex,lookup,bare,article} from '../words.js';

const PAUSE='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const PREV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5 8 12l11 7z" fill="currentColor" stroke="none"/><path d="M5 5v14"/></svg>';
const NEXT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5l11 7L5 19z" fill="currentColor" stroke="none"/><path d="M19 5v14"/></svg>';
const CLOSE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

/* one index for the whole app: deck + every film's own vocabulary rows */
let IDX=null;
async function wordIndex(){
  if(IDX)return IDX;
  const [deck,st]=await Promise.all([D.vocabFor('de'),D.stories()]);
  const extra=[];
  for(const f of st.films||[])for(const v of f.vocab||[]){
    if(v&&v.de)extra.push({...v,fromFilm:f.id});
  }
  IDX=buildIndex(deck.words,extra);
  return IDX;
}

const mmss=s=>{const t=Math.max(0,Math.round(s));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};

/* the line as tappable words: punctuation stays outside the tap target, so an
   underline never runs under a full stop and "U-Bahn" stays one word */
const WORD=/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu;
function lineHTML(de,hl){
  let out='',last=0,m;
  WORD.lastIndex=0;
  while((m=WORD.exec(de))){
    out+=esc(de.slice(last,m.index));
    const on=hl&&m[0].toLowerCase()===hl.toLowerCase();
    out+=`<span class="w-w${on?' hl':''}" role="button" tabindex="0" data-w="${esc(m[0])}">${esc(m[0])}</span>`;
    last=m.index+m[0].length;
  }
  return out+esc(de.slice(last));
}

export async function watchPage(id){
  /* the films are German, so this page reads the German deck and writes German
     cards even while the interface is in French */
  setSrsLang('de');
  const [st,ix]=await Promise.all([D.stories(),wordIndex()]);
  await loadAudioManifest();
  const films=(st.films||[]).filter(x=>x&&x.video);
  const f=films.find(x=>x.id===id);
  if(!f)return watchShelf();
  const beats=(f.beats||[]).filter(b=>b&&b.de);
  if(!beats.length)return watchShelf();
  const i=films.indexOf(f),next=films[(i+1)%films.length];
  const saved=()=>Object.values(srs().w).filter(r=>r&&r.fid===f.id).length;

  const html=shell(`<div class="page w-page">
    <div class="w-top">
      <a class="w-back" href="#/stories">${ICON.arrowR}<span>القصص</span></a>
      <div class="w-id">
        <b>${esc(f.title_ar)}</b>
        <i class="lat">${esc(f.title_de)}</i>
      </div>
      <span class="chip">${esc(f.level||'')}</span>
    </div>

    <div class="w-grid">
      <div class="w-screen">
        <div class="w-stage">
          <video id="v" playsinline preload="metadata" poster="${esc(D.media(f.cover))}" aria-label="${esc(f.title_ar)} — ${esc(f.title_de)}">
            <source src="${esc(D.media(f.video))}" type="video/mp4">
          </video>
          <button class="w-bigplay" id="big" aria-label="شغّل الفيلم">${ICON.play}</button>
          <div class="w-off" id="off" hidden>
            <b>تعذّر تحميل الفيلم</b>
            <span>قد لا يكون هناك إنترنت الآن. السطر والكلمات يعملان — اضغط على جملة من اللائحة أدناه لتتصفّح الكلمات.</span>
          </div>
          <div class="w-track" id="track" role="slider" aria-label="وقت الفيلم" aria-valuemin="0" aria-valuemax="${Math.round(f.duration_s||0)}" aria-valuenow="0" tabindex="0">
            <i class="w-buf" id="buf"></i><i class="w-fill" id="fill"></i>
          </div>
        </div>

        <div class="w-subs" id="subs" aria-live="polite">
          <button class="w-line-re" id="again" aria-label="أعد هذه الجملة" title="أعد هذه الجملة">${ICON.replay}</button>
          <div class="w-line lat" id="line"></div>
          <div class="w-line-ar" id="lineAr" hidden></div>
        </div>

        <div class="w-ctrl">
          <button class="w-btn" id="prev" aria-label="الجملة السابقة">${PREV}</button>
          <button class="w-btn w-btn-play" id="play" aria-label="شغّل">${ICON.play}</button>
          <button class="w-btn" id="next" aria-label="الجملة التالية">${NEXT}</button>
        </div>

        <div class="w-under">
          <button class="w-toggle" id="tr" aria-pressed="false">الترجمة</button>
          <span class="w-count num" id="bcount">1 / ${beats.length}</span>
          <span class="w-saved num" id="saved">${saved()} ${arN(saved(),'word')} مجمّعة</span>
        </div>
      </div>

      <aside class="w-side">
        <p class="w-hint">اضغط على أي كلمة في السطر تحت الصورة: ترى معناها بالعربية، وتسمعها، وتضيفها إلى البطاقات. والكلمات التي لها معنى في القاموس تحتها خط.</p>
        <div class="w-beats" id="beats">
          ${beats.map((b,k)=>`<button class="w-beat" data-b="${k}">
            <span class="w-beat-t num">${mmss(b.start)}</span>
            <span class="w-beat-de lat">${esc(b.de)}</span>
          </button>`).join('')}
        </div>
        <a class="card w-next" href="#/watch/${esc(next.id)}">
          <img src="${esc(D.media(next.cover))}" alt="" width="48" height="86" loading="lazy">
          <span><span class="tiny">الفيلم التالي</span><b>${esc(next.title_ar)}</b><i class="lat tiny">${esc(next.title_de)}</i></span>
        </a>
        <p class="tiny w-credit">الفيلم والصوت والمفردات كلها من DeutschSahla. ويعمل بلا إنترنت بعد مشاهدته مرة.</p>
      </aside>
    </div>
  </div>

  <div class="w-scrim" id="scrim" hidden></div>
  <div class="w-sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sw" hidden>
    <div class="w-grip" aria-hidden="true"></div>
    <button class="w-x" id="sx" aria-label="سدّ">${CLOSE}</button>
    <div class="w-sheet-in" id="sbody"></div>
  </div>`,{active:'stories'});

  return {html,mount:(el)=>{
    const $=s=>el.querySelector(s);
    const v=$('#v'),big=$('#big'),playBtn=$('#play'),track=$('#track'),fill=$('#fill'),buf=$('#buf'),
      subs=$('#subs'),line=$('#line'),lineAr=$('#lineAr'),trBtn=$('#tr'),bcount=$('#bcount'),
      savedEl=$('#saved'),sheet=$('#sheet'),scrim=$('#scrim'),sbody=$('#sbody'),beatsEl=$('#beats'),
      offEl=$('#off');

    let bi=0,showAr=false,resume=false,lastKey='',want=null,dead=false;

    const cardRec=()=>srs().w;

    const paintWord=(span)=>{
      if(!span)return;
      const r=lookup(ix,span.dataset.w);
      span.classList.toggle('known',!!r);
      if(r&&cardRec()[keyOf(r.e.de)])span.classList.add('saved');
    };

    const drawBeat=(force)=>{
      const b=beats[bi];
      if(!b)return;
      const key=bi+'|'+b.de;
      if(!force&&key===lastKey)return;
      lastKey=key;
      line.innerHTML=lineHTML(b.de);
      lineAr.textContent=b.ar||'';
      lineAr.hidden=!showAr;
      bcount.textContent=(bi+1)+' / '+beats.length;
      line.querySelectorAll('.w-w').forEach(paintWord);
      beatsEl.querySelectorAll('.w-beat').forEach((x,k)=>x.classList.toggle('on',k===bi));
    };

    const at=t=>{
      for(let k=beats.length-1;k>=0;k--)if(t>=beats[k].start-0.15)return k;
      return 0;
    };
    const sync=()=>{
      /* a seek that has not landed yet must not pull the line back */
      if(want!==null){
        if(Math.abs(v.currentTime-want)<0.4)want=null; else return;
      }
      const d=v.duration||f.duration_s||0;
      if(d){fill.style.width=Math.min(100,(v.currentTime/d)*100)+'%';track.setAttribute('aria-valuenow',String(Math.round(v.currentTime)));}
      const k=at(v.currentTime);
      if(k!==bi){bi=k;drawBeat();}
    };
    const setPlaying=p=>{
      big.hidden=p;
      playBtn.innerHTML=p?PAUSE:ICON.play;
      playBtn.setAttribute('aria-label',p?'وقّف':'شغّل');
      subs.classList.toggle('is-live',p);
    };
    const play=()=>{v.play().catch(()=>{});};
    /* the film may not be loadable (no connection, or metadata still on its way);
       the line must still move, so a seek that cannot be applied yet is kept */
    const applySeek=()=>{
      if(want===null)return;
      try{if(v.readyState>=1)v.currentTime=want;}catch(e){}
    };
    const go=k=>{
      bi=Math.max(0,Math.min(beats.length-1,k));
      want=beats[bi].start+0.02;
      applySeek();
      drawBeat(true);
      if(v.readyState>=2)play();
    };

    v.addEventListener('timeupdate',sync);
    v.addEventListener('loadedmetadata',applySeek);
    v.addEventListener('canplay',applySeek);
    v.addEventListener('seeked',()=>{if(want!==null&&Math.abs(v.currentTime-want)<0.4)want=null;});
    v.addEventListener('durationchange',sync);
    v.addEventListener('progress',()=>{
      if(v.buffered.length&&v.duration)buf.style.width=Math.min(100,(v.buffered.end(v.buffered.length-1)/v.duration)*100)+'%';
    });
    /* the film streams; without a connection the page still has the line and
       the transcript, so say what is missing instead of showing a dead button */
    const netCheck=()=>{
      if(dead)return;
      const off=navigator.onLine===false;
      offEl.hidden=!off;
      if(off)big.hidden=true; else if(v.paused)big.hidden=false;
    };
    v.addEventListener('error',()=>{
      if(dead)return;                 /* dropping the source on unmount fires this */
      offEl.hidden=false;
      big.hidden=true;
    });
    window.addEventListener('offline',netCheck);
    window.addEventListener('online',netCheck);
    v.addEventListener('play',()=>setPlaying(true));
    v.addEventListener('pause',()=>setPlaying(false));
    v.addEventListener('ended',()=>setPlaying(false));
    v.addEventListener('click',()=>{v.paused?play():v.pause();});

    big.addEventListener('click',play);
    playBtn.addEventListener('click',()=>{v.paused?play():v.pause();});
    $('#prev').addEventListener('click',()=>go(bi-1));
    $('#next').addEventListener('click',()=>go(bi+1));
    $('#again').addEventListener('click',()=>go(bi));
    beatsEl.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b)go(+b.dataset.b);});

    trBtn.addEventListener('click',()=>{
      showAr=!showAr;
      trBtn.classList.toggle('on',showAr);
      trBtn.setAttribute('aria-pressed',showAr?'true':'false');
      lineAr.hidden=!showAr;
    });

    const seek=e=>{
      const r=track.getBoundingClientRect();
      const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
      if(v.duration){v.currentTime=x*v.duration;sync();}
    };
    track.addEventListener('click',seek);

    /* ---------- the word sheet ---------- */
    const close=()=>{
      sheet.classList.remove('open');
      scrim.hidden=true;
      setTimeout(()=>{sheet.hidden=true;},260);
      if(resume){resume=false;play();}
    };
    const openSheet=()=>{
      resume=!v.paused&&!v.ended;
      v.pause();
      sheet.hidden=false;
      scrim.hidden=false;
      requestAnimationFrame(()=>sheet.classList.add('open'));
      $('#sx').focus({preventScroll:true});
    };

    const paintSheet=(w)=>{
      const r=lookup(ix,w);
      const beat=beats[bi];
      const art=r?article(r.e.de):'';
      const head=r?bare(r.e.de):w;
      const clip=r?audioUrl(r.e.de):null;
      const on=r?hasCard(r.e.de):false;
      const isName=r?r.e.pos==='name':false;   /* a person or a place is not a word to memorise */
      const ctx=`<div class="w-ex">
          <div class="w-ex-de lat">${lineHTML(beat.de,w)}</div>
          ${beat.ar?`<div class="w-ex-ar">${esc(beat.ar)}</div>`:''}
        </div>`;
      if(!r){
        sbody.innerHTML=`
          <div class="w-w-head"><h2 class="w-word lat" id="sw">${esc(w)}</h2></div>
          <p class="w-none">هذه الكلمة ليست في القاموس.</p>
          <p class="small w-none-p">لم نجد لها معنى في قاموس DeutschSahla، ولم نرغب في تخمين معنى لك. والجملة التي وردت فيها أدناه، ويمكنك البحث عنها في القاموس.</p>
          ${ctx}
          <a class="btn btn-ghost btn-block" href="#/dict">ابحث في القاموس</a>`;
        return;
      }
      sbody.innerHTML=`
        <div class="w-w-head">
          <h2 class="w-word lat" id="sw">${art?`<span class="art ${art}">${art}</span> `:''}${esc(head)}</h2>
          ${clip?`<button class="w-say" data-say="${esc(r.e.de)}" aria-label="اسمع الكلمة">${ICON.speaker}</button>`:''}
        </div>
        ${isName?`<span class="chip chip-gold w-from">اسم علم</span>`:''}
        ${r.e.fromFilm&&!r.e.src?`<span class="chip chip-gold w-from">من مفردات هذا الفيلم</span>`:''}
        <p class="w-ar">${esc(r.e.ar||'')}</p>
        ${r.e.pl?`<p class="w-pl"><span>الجمع</span><b class="lat">${esc(r.e.pl)}</b></p>`:''}
        ${ctx}
        <div class="w-add">
          ${isName?`<p class="small w-none-p">هذا اسم علم، وليس كلمة تتعلمها. ولا يُضاف إلى البطاقات.</p>`:`
          <button class="btn ${on?'btn-ghost':'btn-primary'} btn-lg btn-block" id="add" data-de="${esc(r.e.de)}" ${on?'disabled':''}>
            ${on?ICON.check+'<span>هي في البطاقات</span>':ICON.plus+'<span>أضفها إلى البطاقات</span>'}
          </button>
          ${on?`<button class="w-undo" id="undo">حيّدها من البطاقات</button>`:''}`}
        </div>
        <p class="tiny w-note">${isName?'الجملة التي وردت فيها تظهر أعلاه، ولا تُحفظ مع بطاقة.':(on?'تظهر لك في مراجعة البطاقات، والجملة التي وردت فيها محفوظة معها.':'الجملة التي ضغطت عليها تُحفظ مع الكلمة كمثال.')}</p>`;
      const add=$('#add');
      if(add&&!on)add.addEventListener('click',()=>{
        addCard({de:r.e.de,ar:r.e.ar||'',pl:r.e.pl||'',ex:beat.de,exAr:beat.ar||'',src:f.title_ar,fid:f.id});
        toast('أُضيفت إلى البطاقات');
        savedEl.textContent=saved()+' كلمة مجمّعة';
        line.querySelectorAll('.w-w').forEach(paintWord);
        paintSheet(w);
        const s=line.querySelector('.w-w.on');if(s)paintWord(s);
      });
      const undo=$('#undo');
      if(undo)undo.addEventListener('click',()=>{
        removeCard(keyOf(r.e.de));
        toast('تحيّدت من البطاقات');
        savedEl.textContent=saved()+' كلمة مجمّعة';
        line.querySelectorAll('.w-w').forEach(paintWord);
        paintSheet(w);
      });
    };

    const tap=(span)=>{
      if(!span)return;
      line.querySelectorAll('.w-w.on').forEach(x=>x.classList.remove('on'));
      span.classList.add('on');
      paintSheet(span.dataset.w);
      openSheet();
    };
    line.addEventListener('click',e=>{const s=e.target.closest('.w-w');if(s){e.preventDefault();tap(s);}});
    line.addEventListener('keydown',e=>{
      if(e.key!=='Enter'&&e.key!==' ')return;
      const s=e.target.closest('.w-w');if(s){e.preventDefault();tap(s);}
    });
    sheet.addEventListener('click',e=>{if(e.target.closest('#sx'))close();});
    scrim.addEventListener('click',close);
    const onKey=e=>{
      if(e.key==='Escape'&&!sheet.hidden){close();return;}
      if(sheet.hidden&&(e.key===' '||e.key==='k')){e.preventDefault();v.paused?play():v.pause();}
    };
    document.addEventListener('keydown',onKey);

    setPlaying(false);
    drawBeat(true);
    netCheck();

    return ()=>{
      dead=true;
      document.removeEventListener('keydown',onKey);
      window.removeEventListener('offline',netCheck);
      window.removeEventListener('online',netCheck);
      try{v.pause();v.removeAttribute('src');v.load();}catch(e){}
    };
  }};
}

/* no film id: the shelf, in watch mode */
export async function watchShelf(){
  setSrsLang('de');
  const [st,ix]=await Promise.all([D.stories(),wordIndex()]);
  /* only stories that are actually films: a reading story has no player */
  const films=(st.films||[]).filter(f=>f&&f.video);
  const rows=Object.values(srs().w||{});
  const html=shell(`<div class="page">
    <div class="page-head">
      <div class="kicker">شاهد وتصفّح</div>
      <h1 class="h2">شاهد فيلماً، واضغط على الكلمات</h1>
      <p class="lead" style="margin:0">كل فيلم له السطر الألماني تحت الصورة. اضغط على أي كلمة: ترى معناها بالعربية، وتسمع النطق، وتضيفها إلى البطاقات مع الجملة التي وردت فيها.</p>
    </div>
    <div class="story-grid">
      ${films.map(f=>{
        const n=rows.filter(r=>r&&r.fid===f.id).length;
        return `<a class="story-tile" href="#/watch/${esc(f.id)}" aria-label="${esc(f.title_ar)} — شاهد وتصفّح الكلمات">
          <img src="${esc(D.media(f.cover))}" alt="" loading="lazy" width="720" height="1280">
          <span class="story-chip">${esc(f.level||'')}</span>
          <span class="story-scrim"><b>${esc(f.title_ar)}</b><i class="lat">${esc(f.title_de)}</i>
          <em>${n?grp(n)+' '+arN(n,'word')+' مجمّعة':mmss(f.duration_s)}</em></span>
        </a>`;}).join('')}
    </div>
  </div>`,{active:'stories'});
  return {html,mount:()=>{}};
}
