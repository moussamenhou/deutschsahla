/* Almaniti — shell + shared UI */
import {ICON,store,rank,todayStr,esc} from './core.js';

const NAV=[
  {href:'#/',label:'الرئيسية',icon:'home',id:'home'},
  {href:'#/learn',label:'المسار',icon:'book',id:'learn'},
  {href:'#/dict',label:'القاموس',icon:'dict',id:'dict'},
  {href:'#/cards',label:'البطاقات',icon:'cards',id:'cards'},
  {href:'#/me',label:'تقدمي',icon:'chart',id:'me'}
];
const TABS=[
  {href:'#/',label:'الرئيسية',icon:'home',id:'home'},
  {href:'#/learn',label:'المسار',icon:'book',id:'learn'},
  {href:'#/exam',label:'الامتحان',icon:'exam',id:'exam'},
  {href:'#/cards',label:'البطاقات',icon:'cards',id:'cards'},
  {href:'#/me',label:'تقدمي',icon:'chart',id:'me'}
];
export function topbar(active){
  const s=store.s,r=rank();
  const dark=s.theme==='dark';
  return `<header class="topbar"><div class="topbar-in">
    <a href="#/" class="brand" aria-label="ألمانيتي">
      <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 46 32 16l18 30" fill="none" stroke="#D8A62B" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M23 46h18" stroke="#D8A62B" stroke-width="4.5" stroke-linecap="round"/></svg>
      <span>ألمانيتي<small>ALMANITI</small></span>
    </a>
    <nav class="nav">${NAV.map(n=>`<a href="${n.href}" class="${n.id===active?'on':''}">${n.label}</a>`).join('')}</nav>
    <div class="topbar-actions">
      <span class="hud" title="النقط ديالك"><b>${s.xp}</b><span class="tiny" style="color:inherit;font-weight:600">XP</span></span>
      ${s.streak.count?`<span class="hud" title="أيام متتالية" style="background:transparent;border-color:var(--line);color:var(--ink-2)">${ICON.flame}<b>${s.streak.count}</b></span>`:''}
      <button class="icon-btn" data-theme-toggle aria-label="الوضع الليلي">${dark?ICON.sun:ICON.moon}</button>
    </div>
  </div></header>`;
}
export function tabbar(active){
  return `<nav class="tabbar">${TABS.map(t=>`<a href="${t.href}" class="${t.id===active?'on':''}">${ICON[t.icon]}<span>${t.label}</span></a>`).join('')}</nav>`;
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
