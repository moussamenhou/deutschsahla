/* DeutschSahla — shared scaffolding for the practice games
   Storage, timers, round header and result card. No dependencies on a single game. */
import {ICON,addXp,esc,todayStr,audioUrl,loadAudioManifest,resolveAudioUrl,grp} from '../core.js';
import {getLang} from '../data.js';

export const GKEY='almaniti.games.v1';
/* French rounds keep their own scores: a French best score never overwrites a
   German one, and the German board reads exactly what it read before. */
const gkey=()=>getLang()==='fr'?'almaniti.games.fr.v1':GKEY;

/* the four games, in menu order */
export const GAMES=[
  {id:'pairs',title:'مطابقة',href:'#/play/pairs',icon:'cards',dur:'75 ثانية',
   line:'كلمة ألمانية أمام معناها بالعربية. ضد الوقت.',meta:'6 أزواج في الجولة'},
  {id:'listen',title:'سمع واختار',href:'#/play/listen',icon:'speaker',dur:'8 مقاطع',
   line:'كلمة تسمعها، وتختار الكلمة أو المعنى.',meta:'8 أسئلة بمؤقت'},
  {id:'build',title:'رتّب الجملة',href:'#/play/build',icon:'pen',dur:'5 جمل',
   line:'كلمات مخلوطة، رتّبها جملة ألمانية صحيحة.',meta:'5 جمل + القاعدة'},
  {id:'blitz',title:'der / die / das',href:'#/play/blitz',icon:'target',dur:'60 ثانية',
   line:'صحيح أم خطأ، بسرعة، على المفردات والأدوات.',meta:'جولة سريعة'},
  /* the four added by the games workshop */
  {id:'spell',title:'تهجّى',href:'#/play/spell',icon:'spell',dur:'5 كلمات',
   line:'تسمع الكلمة، وتركّبها حرفاً حرفاً. ä ö ü ß كاينين فالحروف.',meta:'5 كلمات بمؤقت'},
  {id:'cloze',title:'كمّل الجملة',href:'#/play/cloze',icon:'cloze',dur:'6 جمل',
   line:'جملة من الدروس ناقصة كلمة، والكلمة اللي بين قوسين كتحدد الجواب.',meta:'6 جمل + القاعدة'},
  {id:'memory',title:'الكلمة اللي غبرت',href:'#/play/memory',icon:'memory',dur:'5 جمل',
   line:'جملة كتظهر لحظة، الكلمات كتغبر وحدة بوحدة، وكتختار اللي غبرت.',meta:'5 جمل · ذاكرة'},
  {id:'dialog',title:'رتّب الحوار',href:'#/play/dialog',icon:'dialog',dur:'3 حوارات',
   line:'حوار من الدروس مخلوط: رتّبو بالترتيب اللي تقال بيه.',meta:'3 حوارات'}
];
/* same four games, same rules, French vocabulary: the words and the sentences
   come from the French course, and the gender round asks un / une */
export const GAMES_FR=[
  {id:'pairs',title:'مطابقة',href:'#/play/pairs',icon:'cards',dur:'75 ثانية',
   line:'كلمة فرنسية أمام معناها بالعربية. ضد الوقت.',meta:'6 أزواج في الجولة'},
  {id:'listen',title:'سمع واختار',href:'#/play/listen',icon:'speaker',dur:'8 مقاطع',
   line:'كلمة تسمعها، وتختار الكلمة أو المعنى.',meta:'8 أسئلة بمؤقت'},
  {id:'build',title:'رتّب الجملة',href:'#/play/build',icon:'pen',dur:'5 جمل',
   line:'كلمات مخلوطة، رتّبها جملة فرنسية صحيحة.',meta:'5 جمل + القاعدة'},
  {id:'blitz',title:'un / une',href:'#/play/blitz',icon:'target',dur:'60 ثانية',
   line:'صحيح أم خطأ، بسرعة، على المفردات والجنس.',meta:'جولة سريعة'},
  {id:'spell',title:'تهجّى',href:'#/play/spell',icon:'spell',dur:'5 كلمات',
   line:'تسمع الكلمة، وتركّبها حرفاً حرفاً. é è ê à ç فالحروف.',meta:'5 كلمات بمؤقت'},
  {id:'cloze',title:'كمّل الجملة',href:'#/play/cloze',icon:'cloze',dur:'6 جمل',
   line:'جملة من الدروس ناقصة كلمة، والكلمة اللي بين قوسين كتحدد الجواب.',meta:'6 جمل + القاعدة'},
  {id:'memory',title:'الكلمة اللي غبرت',href:'#/play/memory',icon:'memory',dur:'5 جمل',
   line:'جملة كتظهر لحظة، الكلمات كتغبر وحدة بوحدة، وكتختار اللي غبرت.',meta:'5 جمل · ذاكرة'},
  {id:'dialog',title:'رتّب الحوار',href:'#/play/dialog',icon:'dialog',dur:'3 حوارات',
   line:'حوار من الدروس مخلوط: رتّبو بالترتيب اللي تقال بيه.',meta:'3 حوارات'}
];
export const games=()=>getLang()==='fr'?GAMES_FR:GAMES;

/* the four marks the workshop's games need; they live here so core.js keeps the
   icons the rest of the site shares */
export const GICON={
  spell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="7" rx="1.6"/><rect x="14" y="4" width="7" height="7" rx="1.6"/><rect x="8.5" y="14" width="7" height="7" rx="1.6"/></svg>',
  cloze:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h4M16 8h4M4 16h16"/><rect x="9" y="5.5" width="6" height="5" rx="1.4" stroke-dasharray="2.4 2.4"/></svg>',
  memory:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.4"/></svg>',
  dialog:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.6a6.9 6.4 0 0 1-7 6.2H8.6L4 20.6v-3.3A6 6 0 0 1 6 6.6h7.5a6.9 6.4 0 0 1 7 5z"/><path d="M9 11.5h.01M12.2 11.5h.01M15.4 11.5h.01"/></svg>'
};

/* ---------- local score keeping ---------- */
const blank=()=>({v:1,best:{},plays:{},last:{}});
export function gstate(){
  try{
    const raw=localStorage.getItem(gkey());
    if(raw){const p=JSON.parse(raw);return {...blank(),...p,best:p.best||{},plays:p.plays||{},last:p.last||{}};}
  }catch(e){}
  return blank();
}
function gsave(s){try{localStorage.setItem(gkey(),JSON.stringify(s))}catch(e){}}
export const bestOf=id=>{const b=gstate().best[id];return b?b.score:0};
export const lastOf=id=>gstate().last[id]||null;
export const playsOf=id=>gstate().plays[id]||0;

/* a finished round: keeps best score, last result (with misses) and a play count,
   and pays XP into the app's existing progress system. */
export function recordRound(id,res){
  const s=gstate();
  s.plays[id]=(s.plays[id]||0)+1;
  s.last[id]={...res,at:todayStr()};
  const prev=s.best[id];
  const improved=!prev||res.score>prev.score;
  if(improved)s.best[id]={score:res.score,right:res.right,total:res.total,seconds:res.seconds,at:todayStr()};
  gsave(s);
  const xp=Math.max(4,Math.round(res.score/12));
  addXp(xp);
  return {improved,xp};
}

/* ---------- numbers & time ---------- */
export const fmt=n=>grp(n);
export const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

/* countdown in seconds; onTick(leftSeconds, fraction) fires ~8x a second.
   Returns a stop function. */
export function countdown({seconds,onTick,onEnd}){
  const end=Date.now()+seconds*1000;let fired=false;
  const step=()=>{
    const left=Math.max(0,end-Date.now());
    onTick(left/1000,left/(seconds*1000));
    if(left<=0&&!fired){fired=true;clearInterval(iv);onEnd&&onEnd();}
  };
  const iv=setInterval(step,120);step();
  return ()=>{fired=true;clearInterval(iv)};
}

/* ---------- round chrome ---------- */
export function roundHead({label,clock='',score=0,back='#/play'}){
  return `<div class="gx-head">
    <a class="gx-back" href="${back}" aria-label="خرج من اللعبة">${ICON.arrow}</a>
    <div class="gx-head-mid"><b>${esc(label)}</b><span class="tiny" data-clock>${esc(clock)}</span></div>
    <div class="gx-hud"><span class="tiny">نقطة</span><b class="num" data-score>${fmt(score)}</b></div>
  </div>`;
}

/* thin time bar under the header; width follows the countdown fraction */
export const timebar=`<div class="gx-time"><i data-bar style="width:100%"></i></div>`;

export function setScore(el,n){
  const s=el.querySelector('[data-score]');if(s)s.textContent=fmt(n);
}
export function setClock(el,text){
  const c=el.querySelector('[data-clock]');if(c)c.textContent=text;
}
export function setBar(el,f){
  const b=el.querySelector('[data-bar]');if(!b)return;
  b.style.width=Math.max(0,Math.min(100,f*100)).toFixed(1)+'%';
  b.classList.toggle('low',f<0.22);
}

/* ---------- result card ---------- */
export function resultCard({id,score,right,total,seconds,missed=[],improved=false,note='',extra='',xp=0}){
  const best=bestOf(id);
  return `<div class="gx-result">
    <div class="gx-res-top">
      <span class="ar-kicker">النتيجة</span>
      <div class="gx-big num">${fmt(score)}</div>
      <div class="gx-res-sub"><span class="num">${right}/${total}</span> صحيح · <span class="num">${mmss(seconds)}</span>${improved?' · أعلى نقطة عندك':` · أفضل نقطة <span class="num">${fmt(best)}</span>`}</div>
      ${xp?`<div class="gx-xp"><span class="num">+${fmt(xp)}</span> XP</div>`:''}
      ${note?`<p class="gx-note">${esc(note)}</p>`:''}
    </div>
    ${extra}
    <div class="gx-miss">
      <div class="gx-miss-h">ما فاتك${missed.length?` <span class="num">${missed.length}</span>`:''}</div>
      ${missed.length?`<ul>${missed.map(m=>`<li${String(m.de||'').length>26?' class="long"':''}>
        <span class="de">${esc(m.de)}</span>
        <span class="gx-miss-ar">${esc(m.ar)}</span>
        ${m.note?`<em>${esc(m.note)}</em>`:''}
      </li>`).join('')}</ul>`
      :`<p class="small" style="margin:.2rem 0 0">ما فاتك شيء في هذه الجولة.</p>`}
    </div>
    <div class="gx-actions">
      <button class="btn btn-primary" data-replay>أعد الجولة</button>
      <a class="btn btn-ghost" href="#/play">الألعاب</a>
    </div>
  </div>`;
}

/* ---------- audio ---------- */
let cur=null;
/* plays a dictionary clip; returns false when the browser blocks playback,
   so a game can ask for a tap instead of firing a toast on every item. */
export async function playClip(text,btn){
  await loadAudioManifest();
  const url=await resolveAudioUrl(text);
  if(!url)return false;
  if(cur){try{cur.pause()}catch(e){}}
  const a=new Audio(url);cur=a;
  document.querySelectorAll('.gx-play.playing').forEach(b=>b.classList.remove('playing'));
  if(btn)btn.classList.add('playing');
  a.onended=()=>{if(btn)btn.classList.remove('playing')};
  try{await a.play();return true;}
  catch(e){if(btn)btn.classList.remove('playing');return false;}
}

/* ---------- small helpers ---------- */
export const shuffle=a=>{const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r};
export const pick=(a,n)=>shuffle(a).slice(0,n);
export const byId=id=>games().find(g=>g.id===id);
