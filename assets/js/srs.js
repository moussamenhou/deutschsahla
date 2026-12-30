/* Almaniti — vocabulary cards (spaced repetition, small SM-2) */
import {store,norm,todayStr,dayDiff,addXp,checkBadges} from './core.js';
const IV=[0,1,3,7,16,35,70];
export const keyOf=de=>norm(de);
export function addCard(w){
  const k=keyOf(w.de);const s=store.s;
  if(s.cards[k])return false;
  s.cards[k]={de:w.de,ar:w.ar||'',pl:w.pl||'',box:0,due:todayStr(),added:todayStr(),reps:0,lapses:0};
  store.save();checkBadges();return true;
}
export function removeCard(k){delete store.s.cards[k];store.save();}
export const hasCard=de=>!!store.s.cards[keyOf(de)];
export function allCards(){return Object.entries(store.s.cards).map(([k,v])=>({k,...v}));}
export function dueCards(){
  const t=todayStr();
  return allCards().filter(c=>!c.due||dayDiff(c.due,t)>=0||c.due<=t).sort((a,b)=>(a.due||'').localeCompare(b.due||''));
}
export function review(k,grade){ // 0 again, 1 good, 2 easy
  const c=store.s.cards[k];if(!c)return;
  c.reps=(c.reps||0)+1;
  if(grade===0){c.box=Math.max(0,c.box-1);c.lapses=(c.lapses||0)+1;c.due=todayStr();}
  else{
    c.box=Math.min(IV.length-1,c.box+(grade===2?2:1));
    const d=new Date();d.setDate(d.getDate()+IV[c.box]);
    c.due=d.toLocaleDateString('sv-SE');
  }
  store.save();addXp(grade===0?1:2);
}
export function cardStats(){
  const t=todayStr();
  const all=allCards();
  const due=all.filter(c=>!c.due||c.due<=t).length;
  const known=all.filter(c=>c.box>=3).length;
  return {total:all.length,due,known};
}
