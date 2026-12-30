/* Almaniti — shell + shared UI */
import {ICON,store,rank,todayStr,esc} from './core.js';
import {getLang} from './data.js';

const NAV=[
  {href:'#/',label:'الرئيسية',icon:'home',id:'home'},
  {href:'#/learn',label:'المسار',icon:'book',id:'learn'},
  {href:'#/dict',label:'القاموس',icon:'dict',id:'dict'},
  {href:'#/cards',label:'البطاقات',icon:'cards',id:'cards'},
  {href:'#/stories',label:'قصص',icon:'book',id:'stories'},
  {href:'#/play',label:'الألعاب',icon:'target',id:'play'},
  {href:'#/listen',label:'السمع',icon:'ear',id:'listen'},
  {href:'#/speak',label:'النطق',icon:'mic',id:'speak'},
  {href:'#/me',label:'تقدمي',icon:'chart',id:'me'}
];
const TABS=[
  {href:'#/',label:'الرئيسية',icon:'home',id:'home'},
  {href:'#/learn',label:'المسار',icon:'book',id:'learn'},
  {href:'#/exam',label:'الامتحان',icon:'exam',id:'exam'},
  {href:'#/cards',label:'البطاقات',icon:'cards',id:'cards'},
  {href:'#/stories',label:'قصص',icon:'book',id:'stories'},
  {href:'#/play',label:'الألعاب',icon:'target',id:'play'},
  {href:'#/listen',label:'السمع',icon:'ear',id:'listen'},
  {href:'#/me',label:'تقدمي',icon:'chart',id:'me'}
];
const MARK=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 47 32 15l19 32" fill="none" stroke="#C99B2E" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M22.5 47h19" stroke="#C99B2E" stroke-width="4.2" stroke-linecap="round"/></svg>`;

/* the exam tab follows the language: English has its A1 check, French has the placement
   (no French mock exams yet), German keeps the telc exam centre. */
/* French mode: a section that still only carries German content says so on the page, in
   Darija, and points back to what does work in French. Nothing is removed from the nav. */
const FR_DE_ONLY={
  cards:'البطاقات مازال ما عمّرناهاش بالفرنسية: البطاقات اللي هنا مفردات ألمانية.',
  trainer:'التدريب على الامتحان مازال بالألمانية: ما كاينش دريل فرنسي دابا.',
  play:'الألعاب كتخدم بمفردات ألمانية: مازال ما زدناش ألعاب فرنسية.',
  listen:'مختبر السمع مازال بالألمانية: ما كاينش صوت فرنسي هنا دابا.',
  stories:'القصص والأفلام مازال بالألمانية: ما كاينش فيلم فرنسي دابا.',
  speak:'النطق مازال بالجمل الألمانية: ما كاينش تمرين نطق فرنسي دابا.',
  exam:'الامتحانات التجريبية مازال بالألمانية (telc): ما كاينش نموذج فرنسي دابا.'
};
function frNotice(active){
  if(getLang()!=='fr'||!active||!FR_DE_ONLY[active])return '';
  return `<div class="page" style="padding-bottom:0"><div class="callout" style="display:block">
    <div class="h4">هاد القسم مازال ماشي بالفرنسية</div>
    <p>${esc(FR_DE_ONLY[active])}</p>
    <p>اللي خدام بالفرنسية دابا: <a href="#/learn" style="color:#F0D9A0">الدروس</a> · <a href="#/dict" style="color:#F0D9A0">القاموس</a> · <a href="#/placement" style="color:#F0D9A0">اختبار المستوى</a></p>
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
      <span class="hud hud-gold" title="النقط ديالك"><b>${s.xp}</b> XP</span>
      ${s.streak.count?`<span class="hud" title="أيام متتالية">${ICON.flame}<b>${s.streak.count}</b></span>`:''}
      <span class="lang-switch" style="display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;background:var(--card)">
        <button data-lang="de" aria-label="Deutsch" style="border:0;cursor:pointer;font:700 .72rem var(--f-lat);padding:.3rem .55rem;background:${getLang()==='de'?'var(--navy-900)':'transparent'};color:${getLang()==='de'?'#F5F1E6':'var(--muted)'}">DE</button>
        <button data-lang="en" aria-label="English" style="border:0;cursor:pointer;font:700 .72rem var(--f-lat);padding:.3rem .55rem;background:${getLang()==='en'?'var(--navy-900)':'transparent'};color:${getLang()==='en'?'#F5F1E6':'var(--muted)'}">EN</button>
        <button data-lang="fr" aria-label="Français" style="border:0;cursor:pointer;font:700 .72rem var(--f-lat);padding:.3rem .55rem;background:${getLang()==='fr'?'var(--navy-900)':'transparent'};color:${getLang()==='fr'?'#F5F1E6':'var(--muted)'}">FR</button>
      </span>
      <button class="icon-btn" data-theme-toggle aria-label="${dark?'الوضع النهاري':'الوضع الليلي'}" aria-pressed="${dark}">${dark?ICON.sun:ICON.moon}</button>
    </div>
  </div></header>`;
}
export function tabbar(active){
  return `<nav class="tabbar" aria-label="التنقل">${tabs().map(t=>`<a href="${t.href}" class="${t.id===active?'on':''}"${t.id===active?' aria-current="page"':''}>${ICON[t.icon]}<span>${t.label}</span></a>`).join('')}</nav>`;
}
export function shell(html,{active='',bare=false}={}){
  if(bare)return `<main id="main">${html}</main>`;
  return `${topbar(active)}<main id="main">${frNotice(active)}${html}</main>${tabbar(active)}`;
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
