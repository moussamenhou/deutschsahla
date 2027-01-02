/* DeutschSahla — stories: the shelf and the film page (data/stories.json) */
import {ICON,esc,loadAudioManifest,audioUrl,arCount,grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const mmss=s=>{const t=Math.max(0,Math.round(s));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const wc=s=>String(s||'').trim().split(/\s+/).filter(Boolean).length;
/* A story with no video is a reading story. It keeps the same beats, the same
   translation and the same vocabulary; only the player is missing, so the shelf
   sends it to the reading lab and its own page shows the text. */
const isFilm=f=>!!(f&&f.video);
/* "جديد" on anything added in the last two weeks, so a fresh batch is visible */
const isNew=f=>{const a=f&&f.added;return !!a&&(Date.now()-Date.parse(a+'T00:00:00Z'))<14*864e5;};

async function hasAudio(){try{const m=await loadAudioManifest();return t=>!!m[t];}catch(e){return ()=>false;}}

/* the first sentence of the German, for the tile: the cover carries the art now, so the
   words are the page's job and they get the floor size like every other target-language line */
const firstLine=s=>{const t=String(s||'').replace(/\s+/g,' ').trim();
  const m=t.match(/^.{12,120}?[.!?](\s|$)/); return (m?m[0]:t.slice(0,110)).trim();};

export async function storiesShelf(){
  const d=await D.stories();
  const films=d.films||[];
  const voiced=films.filter(isFilm).length;
  const lead=voiced===films.length
    ? `${grp(films.length)} ${arCount(films.length,{one:'قصة قصيرة',two:'قصتان قصيرتان',few:'قصص قصيرة',many:'قصة قصيرة'})} بالألمانية. سمع، قرا، وتعلّم: كل قصة معاها الترجمة بالعربية، المفردات، والنص الألماني كامل.`
    : `${films.length} ${arCount(films.length,{one:'قصة قصيرة',two:'قصتان قصيرتان',few:'قصص قصيرة',many:'قصة قصيرة'})} بالألمانية: ${voiced} ${arCount(voiced,{one:'فيلم',two:'فيلمان',few:'أفلام',many:'فيلماً'})} بصوت، و${films.length-voiced} للقراءة. وكلها معاها الترجمة بالعربية، المفردات، والنص الألماني كامل.`;
  const html=shell(`
  <div class="page">
    <div class="page-head">
      <div class="kicker">قصص قصيرة بالألمانية — A2 إلى B1</div>
      <h1 class="h2">قصص</h1>
      <p class="lead" style="margin:0">${lead}</p>
    </div>
    <div class="story-grid">
      ${films.map(f=>{const film=isFilm(f);return `<a class="story-tile${f.posterTitle?' has-poster':''}" href="#/${film?'stories':'read'}/${esc(f.id)}" aria-label="${esc(f.title_ar)} — ${film?'قصة صوتية بالألمانية':'قصة للقراءة بالألمانية'}">
        <img src="${esc(D.media(f.cover))}" alt="" loading="lazy" width="720" height="1280">
        <span class="story-chip">${esc(f.level)}</span>
        ${isNew(f)?'<span class="story-chip is-new">جديد</span>':''}
        <span class="story-scrim">
          <b>${esc(f.title_ar)}</b>
          <i class="lat">${esc(f.title_de)}</i>
          <span class="story-ex">${esc(firstLine(f.transcript_de))}</span>
          <em>${film?mmss(f.duration_s):'قراءة · '+wc(f.transcript_de)+' كلمة'}</em>
        </span>
      </a>`;}).join('')}
    </div>
    <p class="tiny" style="margin-top:var(--sp-5)">القصص أصلية، مكتوبة ومصوّرة لDeutschSahla. والتراخيص في صفحة <a href="#/sources">المصادر</a>.</p>
  </div>`,{active:'stories'});
  return {html,mount:()=>{}};
}

export async function storyPage(id){
  const d=await D.stories();
  const films=d.films||[];
  const i=films.findIndex(f=>f.id===id);
  if(i<0) return storiesShelf();
  const f=films[i], next=films[(i+1)%films.length], film=isFilm(f);
  const has=await hasAudio();
  const vocab=(f.vocab||[]).map(v=>`<div class="dict-row">
      <div class="dw"><div class="w">${esc(v.de)}</div><div class="ar">${esc(v.ar)}</div></div>
      <span class="pl">${v.pl?`<span class="pl-k">الجمع</span><bdi dir="ltr">${esc(v.pl)}</bdi>`:''}</span>
      ${has(v.de)?`<button class="audio-btn" data-say="${esc(v.de)}" aria-label="اسمع">${ICON.speaker}</button>`:''}
    </div>${v.ex?`<div class="tiny" style="margin:-.2rem 0 .7rem"><bdi class="lat">${esc(v.ex)}</bdi> — ${esc(v.exAr||'')}</div>`:''}`).join('');
  const beats=(f.beats||[]).map(b=>`<p class="story-beat"><span>${esc(b.ar)}</span><i class="lat">${esc(b.de)}</i></p>`).join('');
  const html=shell(`
  <div class="page">
    <div class="crumb"><a href="#/stories">قصص</a><span class="sep">/</span><span>${esc(f.title_ar)}</span></div>
    <div class="page-head" style="margin-bottom:.8rem">
      <h1 class="h2" style="margin:0">${esc(f.title_ar)}</h1>
      <div class="row" style="gap:.5rem;align-items:center;margin-top:.3rem">
        <span class="lat" style="color:var(--muted)">${esc(f.title_de)}</span>
        <span class="chip">${esc(f.level)}</span>
        <span class="tiny">${film?mmss(f.duration_s):wc(f.transcript_de)+' كلمة'}</span>
      </div>
      <p class="tiny" style="margin:.4rem 0 0">${esc(f.kicker_ar||'')}</p>
    </div>
    ${film?`<video class="story-video" controls playsinline preload="metadata" poster="${esc(D.media(f.cover))}"
      aria-label="${esc(f.title_ar)} — ${esc(f.title_de)}" aria-describedby="story-text">
      <source src="${esc(D.media(f.video))}" type="video/mp4">
    </video>
    <a class="btn btn-primary btn-block" href="#/watch/${esc(f.id)}" style="margin-top:.9rem">شاهد وتصفّح الكلمات في السطر</a>
    <p class="tiny center" style="margin:.45rem 0 0">اضغط على أي كلمة في السطر الألماني: المعنى، والنطق، وتُضاف إلى البطاقات.</p>`
    :`<img class="story-cover" src="${esc(D.media(f.cover))}" alt="" width="720" height="1280">
    <a class="btn btn-primary btn-block" href="#/read/${esc(f.id)}" style="margin-top:.9rem">اقرأها فقرة فقرة، والترجمة تحت كل فقرة</a>
    <p class="tiny center" style="margin:.45rem 0 0">قصة للقراءة: النص، الترجمة، والمفردات — بلا صوت.</p>`}
    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">الترجمة</div>
      <p class="tiny" style="margin:.1rem 0 .7rem">الترجمة نفسها المكتوبة في القصة، جملة بجملة.</p>
      ${beats}
    </div>
    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">المفردات</div>
      <div class="dict-list" style="margin-top:.6rem">${vocab||'<p class="tiny">بلا مفردات.</p>'}</div>
    </div>
    <div class="card card-pad" id="story-text" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">النص الألماني</div><button class="btn btn-sm btn-ghost" data-toggle-de>وري</button></div>
      <div class="lat story-transcript" data-de hidden style="margin-top:.6rem">${esc(f.transcript_de)}</div>
    </div>
    <a class="card card-pad" href="#/stories/${esc(next.id)}" style="display:flex;gap:.8rem;align-items:center;margin-top:var(--sp-5);text-decoration:none">
      <img src="${esc(D.media(next.cover))}" alt="" width="54" height="96" style="width:54px;height:96px;object-fit:cover;border-radius:10px">
      <span><span class="tiny">القصة التالية</span><b class="h4" style="display:block">${esc(next.title_ar)}</b><i class="lat tiny" style="color:var(--muted)">${esc(next.title_de)}</i></span>
    </a>
  </div>`,{active:'stories'});
  return {html,mount:(el)=>{
    const b=el.querySelector('[data-toggle-de]'),t=el.querySelector('[data-de]');
    if(b&&t)b.addEventListener('click',()=>{t.hidden=!t.hidden;b.textContent=t.hidden?'وري':'خفي';});
  }};
}
