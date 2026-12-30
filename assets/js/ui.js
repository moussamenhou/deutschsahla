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

const tabs=()=>getLang()==='en'
  ? TABS.map(t=>t.id==='exam'?{...t,href:'#/check',label:'التقييم'}:t)
  : TABS;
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
  return `${topbar(active)}<main id="main">${html}</main>${tabbar(active)}`;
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
