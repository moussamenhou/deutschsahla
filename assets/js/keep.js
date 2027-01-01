/* DeutschSahla — two things that make the site remember, without an account.

   1. A reminder the phone keeps: an .ics file with one daily event at a time the learner
      picks, whose description carries the link to the next lesson. Static hosting serves
      nothing and stores nothing; the calendar app does the remembering.

   2. A progress link: the XP, the streak and the lessons done, encoded into the URL. Open
      it on another phone (or after clearing the browser) and the site offers to put them
      back. It is a link the learner keeps, not an account they sign into. */
import {esc,store,todayStr,arN} from './core.js';

const pad=n=>String(n).padStart(2,'0');

function icsText({hour,minute,lessonId,title}){
  const now=new Date();
  const start=new Date(now.getFullYear(),now.getMonth(),now.getDate(),hour,minute,0);
  if(start.getTime()<now.getTime())start.setDate(start.getDate()+1);
  const stamp=`${start.getFullYear()}${pad(start.getMonth()+1)}${pad(start.getDate())}T${pad(hour)}${pad(minute)}00`;
  const created=`${now.getUTCFullYear()}${pad(now.getUTCMonth()+1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const url=`https://moussamenhou.github.io/deutschsahla/de/#/lesson/${lessonId}`;
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DeutschSahla//reminder//AR','CALSCALE:GREGORIAN','METHOD:PUBLISH',
    'BEGIN:VEVENT',`UID:${lessonId}-${stamp}@deutschsahla`,`DTSTAMP:${created}`,`DTSTART:${stamp}`,`DTEND:${stamp.slice(0,9)}${pad(hour)}${pad(minute)}00`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:درس الألمانية — DeutschSahla',
    `DESCRIPTION:${esc(title)} — ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY','DESCRIPTION:درس الألمانية','END:VALARM',
    'END:VEVENT','END:VCALENDAR'].join('\r\n');
}

/* the block shown at the end of a lesson: an optional daily reminder, and a link */
export function keepHTML(lessonId,title){
  return `<div class="keep" id="keep">
    <div class="keep-k">بغيتي الموقع يعاود يجيبك؟</div>
    <div class="keep-row">
      <label class="keep-lbl" for="keepHour">وقت التذكير</label>
      <select class="input keep-sel" id="keepHour">
        ${[7,9,12,15,18,20,21,22].map(h=>`<option value="${h}"${h===18?' selected':''}>${pad(h)}:00</option>`).join('')}
      </select>
      <button class="btn btn-sm btn-navy" id="keepIcs">أضف تذكيراً يومياً</button>
    </div>
    <div class="keep-row">
      <button class="btn btn-sm btn-ghost" id="keepLink">احفظ تقدمك كرابط</button>
      <span class="tiny" id="keepSay">الرابط فيه نقاطك وأيامك والدروس اللي كملت. عاود حله فاش تبدل الهاتف.</span>
    </div>
    <div class="tiny keep-out" id="keepOut" hidden></div>
  </div>`;
}

export function mountKeep(root,lessonId,title){
  const el=root.querySelector('#keep');if(!el)return;
  const sel=el.querySelector('#keepHour'),out=el.querySelector('#keepOut'),say=el.querySelector('#keepSay');
  el.querySelector('#keepIcs').addEventListener('click',()=>{
    const h=+sel.value;
    const blob=new Blob([icsText({hour:h,minute:0,lessonId,title})],{type:'text/calendar;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download='deutschsahla-reminder.ics';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    out.hidden=false;out.textContent=`تحمّل ملف التذكير: كل نهار على ${pad(h)}:00، وفيه رابط الدرس. افتحه و«أضف إلى التقويم».`;
  });
  el.querySelector('#keepLink').addEventListener('click',async()=>{
    const link=progressLink();
    out.hidden=false;
    out.innerHTML=`<div style="margin-bottom:.4rem">هذا رابطك، فيه تقدمك: <a href="${esc(link)}" dir="ltr" style="word-break:break-all">${esc(link)}</a></div>`;
    const btn=document.createElement('button');
    btn.className='btn btn-sm btn-ghost';btn.textContent='انسخ الرابط';
    btn.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(link);btn.textContent='تنسخ ✓';}catch(e){btn.textContent='انسخه بيدك';}});
    out.appendChild(btn);
    if(say)say.textContent='خزّن هذا الرابط عندك. حله فأي وقت، والموقع يعرض عليك استعادة نقاطك ودروسك.';
  });
}

/* everything worth carrying: xp, streak, the lessons done, the daily goal */
export function progressSnapshot(){
  const s=store.s;
  return {v:1,xp:s.xp||0,st:{c:(s.streak&&s.streak.count)||0,l:(s.streak&&s.streak.last)||''},
    m:(s.profile&&s.profile.minutes)||20,lv:(s.profile&&s.profile.level)||'a1',
    les:Object.keys(s.lessons||{})};
}
const b64u=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));

export function progressLink(){
  const code=b64u(JSON.stringify(progressSnapshot()));
  return `https://moussamenhou.github.io/deutschsahla/de/#/restore/${code}`;
}
export function readProgress(code){
  try{const o=JSON.parse(unb64u(code));return o&&typeof o==='object'&&o.v===1?o:null;}catch(e){return null;}
}
/* only ever adds: a restore never deletes what the phone already has */
export function applyProgress(o){
  const s=store.s;
  s.xp=Math.max(s.xp||0,o.xp||0);
  if(o.st&&(o.st.c||0)>(s.streak.count||0))s.streak={...s.streak,count:o.st.c,last:o.st.l||s.streak.last,best:Math.max(s.streak.best||0,o.st.c)};
  if(o.m)s.profile.minutes=o.m;
  for(const id of o.les||[])if(!s.lessons[id])s.lessons[id]={done:true,at:todayStr(),pct:null,perfect:false,restored:true};
  store.save();
  return {xp:s.xp,streak:s.streak.count,lessons:Object.keys(s.lessons).length};
}
