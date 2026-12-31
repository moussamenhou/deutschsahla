/* DeutschSahla — «تواصل مع المطوّر»
   One person builds this site, so this page is a letter to that person, not a support
   desk. There is no backend: the message is written here, shown exactly as it will
   arrive, and handed to WhatsApp. Nothing is stored, and nothing is sent until the
   visitor presses send in their own app. */
import {ICON,esc,toast} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {CHANNEL_URL} from '../support.js';

const TYPES=[
  {id:'opinion',label:'رأي في الموقع'},
  {id:'idea',label:'اقتراح'},
  {id:'bug',label:'خطأ أو مشكلة'},
  {id:'other',label:'شيء آخر'}
];
const SITE_AR={de:'الألمانية',en:'الإنجليزية',fr:'الفرنسية'};
const MAX=1200;

export async function contactPage(){
  const site=await D.site();
  const lang=D.getLang();
  const waDirect='https://wa.me/'+site.whatsapp;
  const numLtr=`<bdi dir="ltr">+${esc(site.whatsapp)}</bdi>`;

  const html=shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/">الرئيسية</a><span class="sep">/</span><span>تواصل</span></div>
    <div class="page-head">
      <div class="kicker">تواصل</div>
      <h1 class="h2">تواصل مع المطوّر</h1>
      <p class="lead" style="margin:0">DeutschSahla يبنيها شخص واحد. فإن وجدت خطأً في درس، أو كلمة غير واضحة، أو شيئاً ينقصك في الموقع، أو رأياً في شكله وترتيبه، فاكتبه هنا: يصل إليّ مباشرة، وأقرأ كل ما يصلني.</p>
    </div>

    <div class="card card-pad">
      <div class="h4">اكتب رسالتك</div>
      <p class="small" style="margin:.3rem 0 .9rem">لا حساب ولا تسجيل. تكتب هنا، وتُفتح الرسالة في واتساب جاهزة، وترسلها أنت بنفسك. ولا يُحفظ في الموقع شيء مما تكتبه.</p>

      <div class="field">
        <span>نوع الرسالة</span>
        <div class="ct-types" role="group" aria-label="نوع الرسالة">
          ${TYPES.map((t,i)=>`<button class="ct-type" type="button" data-type="${t.id}" aria-pressed="${i===0?'true':'false'}">${esc(t.label)}</button>`).join('')}
        </div>
      </div>

      <label class="field"><span>رسالتك</span>
        <textarea class="input" id="ct-msg" maxlength="${MAX}" placeholder="اكتب ما تريد أن يصل إلى المطوّر: الخطأ الذي رأيته، أو الاقتراح، أو رأيك في الموقع."></textarea>
      </label>

      <div class="field">
        <span>تقييمك للموقع (اختياري)</span>
        <div class="ct-rate" role="group" aria-label="تقييم الموقع من خمسة">
          ${[1,2,3,4,5].map(n=>`<button class="ct-star" type="button" data-rate="${n}" aria-pressed="false" aria-label="${n} من 5">${ICON.star}</button>`).join('')}
          <span class="ct-rate-tx tiny" id="ct-rate-tx">لم تختر بعد.</span>
        </div>
      </div>

      <label class="field"><span>الصفحة أو الدرس (اختياري)</span>
        <input class="input" id="ct-page" type="text" placeholder="مثلاً /learn/a1 أو اسم الدرس">
      </label>
      <label class="field"><span>اسمك (اختياري)</span>
        <input class="input" id="ct-name" type="text" maxlength="60" placeholder="إن أردت أن أناديك به">
      </label>

      <div class="ct-actions">
        <a class="btn btn-primary is-off" id="ct-send" href="${waDirect}" target="_blank" rel="noopener" aria-disabled="true">أرسل على واتساب ${ICON.arrowR}</a>
        <button class="btn btn-ghost" type="button" id="ct-copy">انسخ الرسالة</button>
      </div>
      <p class="tiny" id="ct-hint" style="margin:.55rem 0 0">اكتب رسالتك أولاً.</p>
      <div class="ct-preview" id="ct-preview" hidden>
        <div class="ct-preview-h">هكذا ستصل الرسالة:</div>
        <div class="ct-preview-b" id="ct-preview-b"></div>
      </div>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">قنوات مباشرة</div>
      <p class="small" style="margin:.4rem 0 .7rem">وإن أردت أن تكتب بلا نموذج، أو أن تتابع ما يُنشر: القناتان على واتساب، والرقم واحد ومكتوب في كل مكان في الموقع.</p>
      <div class="ct-channels">
        <a class="btn btn-navy" href="${waDirect}" target="_blank" rel="noopener">راسل المطوّر: واتساب ${numLtr}</a>
        <a class="btn btn-ghost" href="${CHANNEL_URL}" target="_blank" rel="noopener">قناة DeutschSahla على واتساب ${ICON.arrowR}</a>
      </div>
      <p class="tiny" style="margin:.7rem 0 0">الرقم للرسائل، والقناة لمتابعة الجديد. والاثنان يقرأهما شخص واحد: من كتب الدروس وأصلح الأخطاء.</p>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">ماذا يحدث بعد الإرسال</div>
      <ul class="list-plain" style="margin-top:.4rem">
        <li><span class="ic">•</span><span>تصل الرسالة إلى واتساب المطوّر، ويقرأها هو.</span></li>
        <li><span class="ic">•</span><span>لا يوجد فريق دعم ولا تذاكر ولا ردّ آلي: الردّ يأتي من الشخص الذي يكتب الدروس ويصلح الأخطاء.</span></li>
        <li><span class="ic">•</span><span>إن كانت رسالتك عن درس، فاذكر اسمه أو مستواه، فهذا يوفّر وقت البحث.</span></li>
      </ul>
      <p class="tiny" style="margin:.7rem 0 0">هذه الصفحة لا تطلب بريدك ولا رقمك، ولا تحتفظ بما تكتبه: النص يبقى في جهازك حتى ترسله بنفسك.</p>
    </div>
  </div>`,{active:'contact',channel:false});   /* the card below already carries the channel, and a floating one would sit over the message box */

  return {html,mount(el){
    const msg=el.querySelector('#ct-msg');
    const pageInp=el.querySelector('#ct-page');
    const nameInp=el.querySelector('#ct-name');
    const send=el.querySelector('#ct-send');
    const copy=el.querySelector('#ct-copy');
    const hint=el.querySelector('#ct-hint');
    const prev=el.querySelector('#ct-preview');
    const prevB=el.querySelector('#ct-preview-b');
    const rateTx=el.querySelector('#ct-rate-tx');
    const typeBtns=[...el.querySelectorAll('[data-type]')];
    const stars=[...el.querySelectorAll('[data-rate]')];
    if(!msg||!send)return;

    let type=TYPES[0].id;
    let rating=0;
    /* the page the visitor came from is the one a report is almost always about, so
       it is filled in for them; they can clear it or write a lesson name instead */
    const here=(location.hash||'').replace(/^#/,'').split('?')[0];
    if(here&&here!=='/'&&here!=='/contact')pageInp.value=here;

    const typeLabel=id=>(TYPES.find(t=>t.id===id)||TYPES[0]).label;
    const compose=()=>{
      const lines=[`رسالة إلى مطوّر DeutschSahla`,`الموقع: ${SITE_AR[lang]||SITE_AR.de}`,`النوع: ${typeLabel(type)}`];
      if(rating)lines.push(`التقييم: ${rating} من 5`);
      const pg=pageInp.value.trim();
      if(pg)lines.push(`الصفحة: ${pg}`);
      const nm=nameInp.value.trim();
      if(nm)lines.push(`الاسم: ${nm}`);
      lines.push('',msg.value.trim());
      return lines.join('\n');
    };
    const sync=()=>{
      const ok=msg.value.trim().length>0;
      const text=compose();
      send.href=ok?`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`:waDirect;
      send.classList.toggle('is-off',!ok);
      send.setAttribute('aria-disabled',ok?'false':'true');
      hint.textContent=ok
        ? 'الرسالة جاهزة: الزر يفتح واتساب وفيها نصّها كاملاً. وترسلها أنت من هناك.'
        : 'اكتب رسالتك أولاً.';
      if(ok){prevB.textContent=text;prev.hidden=false;}else{prev.hidden=true;}
      rateTx.textContent=rating?`تقييمك: ${rating} من 5`:'لم تختر بعد.';
    };
    typeBtns.forEach(b=>b.addEventListener('click',()=>{
      type=b.dataset.type;
      typeBtns.forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
      sync();
    }));
    stars.forEach(b=>b.addEventListener('click',()=>{
      const n=+b.dataset.rate;
      rating=rating===n?0:n;                 /* tapping the same star clears it */
      stars.forEach(x=>{
        const on=+x.dataset.rate<=rating;
        x.classList.toggle('on',on);
        x.setAttribute('aria-pressed',+x.dataset.rate===rating?'true':'false');
      });
      sync();
    }));
    [msg,pageInp,nameInp].forEach(x=>x.addEventListener('input',sync));
    copy.addEventListener('click',async()=>{
      const text=compose();
      try{await navigator.clipboard.writeText(text);toast('نُسخت الرسالة. الصقها حيث تريد.');}
      catch(e){
        /* a browser that refuses the clipboard still has the text on the page */
        prevB.textContent=text;prev.hidden=false;
        toast('انسخ النص من الصندوق أدناه.');
      }
    });
    send.addEventListener('click',e=>{
      if(send.classList.contains('is-off')){e.preventDefault();msg.focus();}
    });
    sync();
    msg.focus({preventScroll:true});
  }};
}
