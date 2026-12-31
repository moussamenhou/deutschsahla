/* Almaniti — shell + shared UI */
import {levelArt} from './levelart.js';
import {iconImg,iconArt} from './iconart.js';
import {ICON,store,rank,todayStr,esc,arCount, arN, grp} from './core.js';
import {getLang,getSite} from './data.js';
import {CHANNEL_URL} from './support.js';

const NAV=[
  {href:'#/',label:'الرئيسية',icon:'home',id:'home'},
  {href:'#/learn',label:'المسار',icon:'book',id:'learn'},
  {href:'#/dict',label:'القاموس',icon:'dict',id:'dict'},
  {href:'#/cards',label:'البطاقات',icon:'cards',id:'cards'},
  {href:'#/stories',label:'قصص',icon:'book',id:'stories'},
  {href:'#/play',label:'الألعاب',icon:'target',id:'play'},
  {href:'#/listen',label:'السمع',icon:'ear',id:'listen'},
  {href:'#/speak',label:'النطق',icon:'mic',id:'speak'},
  {href:'#/me',label:'لوحة التحكم',icon:'chart',id:'me'}
];
const TABS=[
  {href:'#/',label:'الرئيسية',icon:'home',id:'home'},
  {href:'#/learn',label:'المسار',icon:'book',id:'learn'},
  {href:'#/cards',label:'البطاقات',icon:'cards',id:'cards'},
  {href:'#/exam',label:'الامتحان',icon:'exam',id:'exam'},
  {href:'#/more',label:'المزيد',icon:'more',id:'more'}
];
/* the bottom bar carries five thumb-sized targets; everything else lives under
   «المزيد». Any route that is not one of the five lights that tab, so the bar
   never loses its place while the learner is inside a section. */
const MORE_IDS=['dict','stories','play','listen','speak','me','plan','placement','premium','sources','read','write','translate','mistakes','match','trainer','cert','work','contact'];
const tabFor=active=>TABS.some(t=>t.id===active)?active:(MORE_IDS.includes(active)?'more':'');
const MARK=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 47 32 15l19 32" fill="none" stroke="#C99B2E" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M22.5 47h19" stroke="#C99B2E" stroke-width="4.2" stroke-linecap="round"/></svg>`;

/* the exam tab follows the language: English has its A1 check, French has the placement
   (no French mock exams yet), German keeps the telc exam centre. */
/* French mode: a section that still only carries German content says so on the page, in
   Fusha, and points back to what does work in French. Nothing is removed from the nav.
   Cards, the games and the listening lab are French now, so they are not on this list:
   a notice stays here only while the section behind it is German-only. */
/* a section that only exists in German, on a site that is not German. Both non-German
   sites get the notice: an English site showing German speech practice and German telc
   papers without saying so is the one thing this site must never do.
   Cards, the games and the listening lab are translated, so they are not on this list. */
const DE_ONLY={
  fr:{title:'هذا القسم ليس بالفرنسية بعد',avail:'المتوفر بالفرنسية الآن',items:{
    trainer:'التدريب على الامتحان ما زال بالألمانية: لا يوجد تدريب فرنسي حتى الآن.',
    stories:'القصص والأفلام ما زالت بالألمانية: لا يوجد فيلم فرنسي حتى الآن.',
    speak:'النطق ما زال بالجمل الألمانية: لا يوجد تمرين نطق فرنسي حتى الآن.',
    exam:'الامتحانات التجريبية ما زالت بالألمانية (telc): لا يوجد نموذج فرنسي حتى الآن.'
  }},
  en:{title:'هذا القسم ليس بالإنجليزية بعد',avail:'المتوفر بالإنجليزية الآن',items:{
    trainer:'التدريب على الامتحان ما زال بالألمانية: لا يوجد تدريب إنجليزي حتى الآن.',
    stories:'القصص والأفلام ما زالت بالألمانية: لا يوجد فيلم إنجليزي حتى الآن.',
    speak:'النطق ما زال بالجمل الألمانية: لا يوجد تمرين نطق إنجليزي حتى الآن.',
    exam:'الامتحانات التجريبية ما زالت بالألمانية (telc): لا يوجد نموذج إنجليزي حتى الآن.'
  }}
};
function deOnlyNotice(active){
  const l=getLang(),t=DE_ONLY[l];
  if(!t||!active||!t.items[active])return '';
  return `<div class="page" style="padding-bottom:0"><div class="callout" style="display:block">
    <div class="h4">${esc(t.title)}</div>
    <p>${esc(t.items[active])}</p>
    <p>${esc(t.avail)}: <a href="#/learn" style="color:#F0D9A0">الدروس</a> · <a href="#/dict" style="color:#F0D9A0">القاموس</a> · <a href="#/placement" style="color:#F0D9A0">اختبار المستوى</a></p>
  </div></div>`;
}
const tabs=()=>{const l=getLang();
  if(l==='en')return TABS.map(t=>t.id==='exam'?{...t,href:'#/check',label:'التقييم'}:t);
  if(l==='fr')return TABS.map(t=>t.id==='exam'?{...t,href:'#/placement',label:'المستوى'}:t);
  return TABS;};
export function topbar(active){
  const s=store.s,r=rank();
  const dark=s.theme==='dark';
  return `<header class="topbar"><div class="topbar-in">
    <a href="#/" class="brand" aria-label="ألمانيتي">
      ${MARK}
      <span>ألمانيتي<small>ALMANITI</small></span>
    </a>
    <nav class="nav" aria-label="التنقل الرئيسي">${NAV.map(n=>`<a href="${n.href}" class="${n.id===active?'on':''}"${n.id===active?' aria-current="page"':''}>${n.label}</a>`).join('')}</nav>
    <div class="topbar-actions">
      <span class="hud hud-gold" title="نقاطك"><b data-xp>${s.xp}</b> XP</span>
      ${s.streak.count?`<span class="hud" title="أيام متتالية">${ICON.flame}<b>${s.streak.count}</b></span>`:''}
      <button class="icon-btn" data-theme-toggle aria-label="${dark?'الوضع النهاري':'الوضع الليلي'}" aria-pressed="${dark}">${dark?ICON.sun:ICON.moon}</button>
    </div>
  </div></header>`;
}
export function tabbar(active){
  const on=tabFor(active);
  return `<nav class="tabbar" aria-label="التنقل">${tabs().map(t=>`<a href="${t.href}" class="${t.id===on?'on':''}"${t.id===on?' aria-current="page"':''}>${ICON[t.icon]||ICON.more}<span>${t.label}</span></a>`).join('')}</nav>`;
}
/* ---------- the channel, floating ----------
   One pill, pinned above the bottom bar on every page: the owner's WhatsApp channel,
   green but glass (translucent + blurred), with an up chevron. It is part of the
   shell so it is there the moment a page opens and stays put while the page scrolls;
   the room it takes is reserved in CSS, so nothing is ever read behind it. */
const WA_MARK='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15c-1.53 0-3.03-.41-4.34-1.19l-.31-.18-3.22.84.86-3.14-.2-.32a8.2 8.2 0 0 1-1.26-4.35c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23s-3.69 8.24-8.23 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.4-.12-.56.13-.17.25-.65.81-.8.98-.15.16-.29.18-.54.06-.25-.12-1.06-.39-2.02-1.25-.75-.67-1.25-1.49-1.4-1.74-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.83-.2-.48-.4-.42-.56-.42-.14 0-.31-.02-.47-.02s-.43.06-.66.31c-.23.25-.86.85-.86 2.06 0 1.21.88 2.38 1 2.55.12.17 1.72 2.63 4.17 3.69.58.25 1.04.4 1.4.51.59.19 1.13.16 1.55.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.23-.17-.48-.29z"/></svg>';
const UP_CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';
export function channelFloat(){
  return `<a class="wa-float" href="${CHANNEL_URL}" target="_blank" rel="noopener" aria-label="تابع قناة ألمانيتي على واتساب">
    <span class="wa-float-ic">${WA_MARK}</span>
    <span class="wa-float-tx">قناة ألمانيتي على واتساب</span>
    <span class="wa-float-up">${UP_CHEV}</span>
  </a>`;
}

export function shell(html,{active='',bare=false,channel=true}={}){
  if(bare)return `<main id="main">${html}</main>`;
  return `${topbar(active)}<main id="main">${deOnlyNotice(active)}${html}</main>${tabbar(active)}${channel?channelFloat():''}`;
}
export const badgePill=(t,cls='')=>`<span class="chip ${cls}">${t}</span>`;
export function ring(pct,label=''){
  return `<div class="score-ring" style="--p:${Math.round(pct)}"><span>${label||Math.round(pct)+'%'}</span></div>`;
}
export function barRow(label,val,max,cls=''){
  const p=max?Math.round(val/max*100):0;
  return `<div class="skill"><span>${label}</span><div class="bar ${cls}"><i style="width:${p}%"></i></div><span class="v num">${val}/${max}</span></div>`;
}
export function emptyState(title,text,cta){
  return `<div class="dict-empty"><p style="font-family:var(--f-disp);font-weight:700;font-size:1.05rem;color:var(--ink)">${title}</p><p class="small">${text}</p>${cta||''}</div>`;
}

/* the four skills, named the way telc names them and numbered in exam order, so the
   order survives any reading direction. `soon` marks a skill this site has no
   material for yet, so the chip tells the truth before it is tapped. */
/* ---------- level picker ----------
   One big card per level, the picture behind it coming from assets/js/levelart.js.
   prog is {levelId:{done,total}} and only decides the percentage line; nothing else
   about a card is per-level. */
export function levelCards(levels, prog={}){
  return `<div class="lvx">
    ${(levels||[]).map(lv=>{
      /* keyed by the level name (A1..C1), not the id: de calls its levels a1..c1 while
         en uses en-a1 and fr fr-a1, and the picture for A1 is the same picture on all three */
      const art=levelArt(lv.name);
      const d=prog[lv.id]||null;
      const pct=d&&d.total?Math.round(d.done/d.total*100):null;
      const ready=lv.status==='ready';
      const inner=`
        ${art?`<img class="lvx-img" src="${art.src}" alt="" aria-hidden="true" loading="lazy" decoding="async">`:''}
        <span class="lvx-scrim" aria-hidden="true"></span>
        <span class="lvx-top">
          <span class="lvx-code">${esc(lv.name)}</span>
          ${ready?`<span class="lvx-tag">${pct?pct+'%':'مفتوح'}</span>`:`<span class="lvx-tag soon">قيد التحضير</span>`}
        </span>
        <span class="lvx-body">
          <b class="lvx-title">${esc(lv.title)}</b>
          <span class="lvx-line">${esc(lv.desc)}</span>
          <span class="lvx-meta"><span>${lv.lessons} ${arN(lv.lessons,'lesson')}</span><span>${lv.hours} ${arN(lv.hours,'hour')}</span>${ready?`<span class="lvx-go">ادخل ${ICON.arrow}</span>`:''}</span>
        </span>`;
      return ready
        ? `<a class="lvx-card" href="#/learn/${lv.id}" aria-label="مستوى ${esc(lv.name)}: ${esc(lv.title)}">${inner}</a>`
        : `<div class="lvx-card is-soon" aria-label="مستوى ${esc(lv.name)}: ${esc(lv.title)}">${inner}</div>`;
    }).join('')}
  </div>`;
}

/* ---------- the four sections inside one level ----------
   Smaller than the level cards on purpose: the level was the choice, these are
   the doors inside it. Each one opens the lab that exists for it. */
export function skillCards({skills=null,level=null,byLevel=null}={}){
  /* Each card says what is actually behind it on THIS site, from the build-time
     counts (data/stats.json). A skill with nothing behind it is not a link: a door
     that opens on an empty shelf is worse than a card that says so.
     The writing card never claims automatic correction — the writing workshop says
     itself that no machine reads your German, so the card must not promise it. */
  const n = k => skills && typeof skills[k] === 'number' ? skills[k] : null;
  /* counts are grouped by the shared helper in core.js */
  const one=(href,icon,de,ar,note,count)=>{
    const off = count === 0;
    /* an off card says one thing only: no promise, then the reason */
    const body = `<span class="secx-ic${iconArt(href)?" has-art":""}">${iconImg(href)||ICON[icon]||ICON.book}</span>
    <b class="secx-de">${de}</b>
    ${off ? '' : `<span class="secx-ar">${ar}</span>`}
    <span class="secx-go">${off ? 'غير متوفر بعد' : (note||'افتح')}${off?'':` ${ICON.arrow}`}</span>`;
    return off
      ? `<div class="secx-card is-off" aria-disabled="true">${body}</div>`
      : `<a class="secx-card" href="${href}">${body}</a>`;
  };
  /* a level page must count THAT level, not the whole site: /de/learn/c1 saying
     "32 نصاً" when none of the 32 is a C1 text is the same lie in a smaller shape */
  const per = (level && byLevel && byLevel[level]) ? byLevel[level] : null;
  const n2 = k => { if(per && typeof per[k] === 'number') return per[k]; return n(k); };
  const say = (k,forms) => { const v=n2(k); return v===null ? null : (v? `${grp(v)} ${arCount(v,forms)}` : 0); };
  return `<div class="secx">
    ${one('#/listen','ear','Hören','مختبر السمع: جملة تسمعها وتكتبها', say('listen',{one:'جملة بالصوت',two:'جملتان بالصوت',few:'جمل بالصوت',many:'جملة بالصوت'}), n2('listen'))}
    ${one('#/read','book','Lesen','نصوص الموقع فقرة فقرة، والترجمة عند الحاجة', say('read',{one:'نص',two:'نصان',few:'نصوص',many:'نصاً'}), n2('read'))}
    ${one('#/write','pen','Schreiben','مهمة، ونموذج جواب، وقائمة تحقق بيدك', say('write',{one:'مهمة',two:'مهمتان',few:'مهام',many:'مهمة'}), n2('write'))}
    ${one('#/speak','mic','Sprechen','جملة تقولها وتسمع نفسك', say('speak',{one:'جملة',two:'جملتان',few:'جمل',many:'جملة'}), n2('speak'))}
  </div>`;
}

export function skillStrip({schreibenSoon=false,onLight=false}={}){
  return `<div class="skill-strip${onLight?' on-light':''}" aria-label="المهارات الأربع بالترتيب">
    <a class="skill-chip" href="#/listen"><i class="n">1</i><b>Hören</b><span>مختبر السمع</span></a>
    <a class="skill-chip" href="#/learn"><i class="n">2</i><b>Lesen</b><span>الدروس والقراءة</span></a>
    <a class="skill-chip" href="#/exam"><i class="n">3</i><b>Schreiben</b><span>الكتابة في الامتحان${schreibenSoon?' <em class="soon">قريباً</em>':''}</span></a>
    <a class="skill-chip" href="#/speak"><i class="n">4</i><b>Sprechen</b><span>النطق والمحادثة</span></a>
  </div>`;
}
