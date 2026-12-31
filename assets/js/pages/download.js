/* DeutschSahla — «ثبّت التطبيق»: the install page. It talks about a home-screen icon,
   not about manifests. Each device gets the route it actually has: Android gets the
   browser's install prompt when the browser offers one, iPhone gets the share menu
   spelled out because Safari has no install API at all. */
import {ICON,esc,installPromptRef,consumeInstallPrompt,isStandalone,toast} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const UA=()=>String(navigator.userAgent||'');
const isIOS=()=>/iPad|iPhone|iPod/.test(UA())||(/Macintosh/.test(UA())&&(navigator.maxTouchPoints||0)>1);
const isAndroid=()=>/Android/i.test(UA());

export async function downloadPage(){
  const site=await D.site();
  const html=shell(`<div class="page page-narrow">
    <div class="page-head">
      <div class="kicker">التطبيق</div>
      <h1 class="h2">ثبّت DeutschSahla على هاتفك</h1>
      <p class="lead" style="margin:0">نفس الموقع، لكن بأيقونة على الشاشة الرئيسية، وبلا شريط عنوان، ويفتح بلا إنترنت لما فتحته من قبل. لا متجر ولا حساب جديد: التثبيت من المتصفح نفسه.</p>
    </div>

    <div class="card card-pad" id="dl-state" style="margin-top:var(--sp-5)">
      <div id="dl-body"><div class="skeleton" style="height:56px;border-radius:12px"></div></div>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">ماذا يعطيك التثبيت</div>
      <ul class="list-plain" style="margin-top:.45rem">
        <li><span class="ic">•</span><span>أيقونة «DeutschSahla» على الشاشة الرئيسية، تفتح على الدروس مباشرة.</span></li>
        <li><span class="ic">•</span><span>شاشة كاملة بلا شريط عنوان: مساحة أكبر للدرس.</span></li>
        <li><span class="ic">•</span><span>يفتح بلا إنترنت لكل ما فتحته من قبل: الدروس، القواعد، القاموس.</span></li>
      </ul>
      <p class="tiny" style="margin:.6rem 0 0">والصدق في المقابل: الصوت والقصص التي لم تشغّلها بعد لا تعمل بلا إنترنت حتى تُحمَّل مرة واحدة. والتحديثات تصل حين تفتح التطبيق والاتصال موجود.</p>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">كيف ثبّته على جهازك</div>
      <div class="dl-steps" id="dl-steps" style="margin-top:.5rem"></div>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5);border-color:rgba(216,166,43,.4)">
      <div class="h4">ما هذا بالضبط</div>
      <p class="small" style="margin:.35rem 0 0">هذا «تطبيق ويب» مثبَّت من المتصفح: نفس الصفحات، محفوظة على جهازك. لا يوجد ملف APK من عندنا، ولا نضع زر تحميل لملف لم نبنِه ولم نجرّبه. ومن يريد أيقونة على أندرويد يجدها من قائمة المتصفح كما هو موضح فوق.</p>
    </div>

    <div class="row" style="gap:.5rem;flex-wrap:wrap;margin-top:var(--sp-5)">
      <a class="btn btn-primary" href="#/learn">افتح الدروس</a>
      <a class="btn btn-ghost" href="#/more">كل الأقسام</a>
      <a class="btn btn-ghost" href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener">سؤال على واتساب</a>
    </div>
  </div>`,{active:'more'});
  return {html,mount:(el)=>{
    const body=el.querySelector('#dl-body'),steps=el.querySelector('#dl-steps');
    const manual=()=>{
      if(isIOS())return `<ol class="dl-ol">
        <li>افتح الموقع في <b>سافاري</b> (لا في تطبيق آخر).</li>
        <li>اضغط زر المشاركة ${ICON.share} في أسفل الشاشة.</li>
        <li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b>، ثم <b>«إضافة»</b>.</li>
      </ol>
      <p class="tiny">سافاري لا يعطي أي زر تثبيت للصفحات، ولهذا لا نضع زراً لا يفعل شيئاً: الطريق هو قائمة المشاركة.</p>`;
      if(isAndroid())return `<ol class="dl-ol">
        <li>افتح قائمة المتصفح (⋮) في الأعلى.</li>
        <li>اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>
        <li>أكّد <b>«تثبيت»</b>.</li>
      </ol>`;
      return `<ol class="dl-ol">
        <li>في كروم أو إيدج: أيقونة التثبيت في شريط العنوان، أو القائمة ⋮ ← <b>«تثبيت DeutschSahla»</b>.</li>
        <li>في سافاري على ماك: قائمة <b>ملف</b> ← <b>«إضافة إلى Dock»</b>.</li>
      </ol>`;
    };
    const draw=()=>{
      const prompt=installPromptRef();
      /* iOS never gets the prompt button, even if some engine reports one: Safari
         has no install API and a button there would do nothing */
      if(isIOS()&&!isStandalone()){
        body.innerHTML=`<div class="h4">على الآيفون: من قائمة المشاركة</div>
          <p class="small" style="margin:.3rem 0 0">سافاري لا يسمح لأي صفحة بأن تثبّت نفسها بزر، فالطريق هو زر المشاركة ${ICON.share} ثم «إضافة إلى الشاشة الرئيسية». الخطوات كاملة في الأسفل.</p>`;
        steps.innerHTML=manual();
        return;
      }
      if(isStandalone()){
        body.innerHTML=`<div class="row-between" style="gap:.5rem;flex-wrap:wrap">
          <div style="min-width:0"><div class="h4">مثبَّت بالفعل</div>
          <p class="small" style="margin:.3rem 0 0">أنت تستعمل DeutschSahla كتطبيق الآن: شاشة كاملة، وأيقونة على جهازك.</p></div>
          <span class="chip chip-ok">${ICON.check} مثبَّت</span></div>`;
      }else if(prompt){
        body.innerHTML=`<div class="row-between" style="gap:.6rem;flex-wrap:wrap">
          <div style="min-width:0"><div class="h4">جاهز للتثبيت</div>
          <p class="small" style="margin:.3rem 0 0">متصفحك يعرض التثبيت الآن. زر واحد ويصير عندك تطبيق.</p></div>
          <button class="btn btn-primary" id="dl-install">${ICON.download} ثبّت التطبيق</button></div>`;
        const btn=body.querySelector('#dl-install');
        btn.addEventListener('click',async()=>{
          const ev=installPromptRef();
          if(!ev){draw();return;}
          btn.disabled=true;btn.textContent='جارٍ التثبيت…';
          try{ev.prompt();}catch(e){}
          /* the prompt's answer can be slow, or never arrive if the browser suppresses
             it, so the button must not wait forever with no sign of life */
          let outcome='';
          try{
            outcome=await Promise.race([
              ev.userChoice.then(r=>(r&&r.outcome)||''),
              new Promise(r=>setTimeout(()=>r('timeout'),8000))
            ]);
          }catch(e){}
          consumeInstallPrompt();
          if(outcome==='accepted')toast('أُضيف إلى الشاشة الرئيسية');
          else if(outcome==='dismissed')toast('لم يُثبَّت. جرّب من قائمة المتصفح.');
          else toast('لم يظهر مربع التثبيت. استعمل قائمة المتصفح في الأسفل.');
          draw();
        });
      }else{
        body.innerHTML=`<div class="h4">ثبّته من قائمة المتصفح</div>
        <p class="small" style="margin:.3rem 0 0">${isIOS()?'سافاري على الآيفون لا يعطي زر تثبيت برمجياً، فالطريق هو قائمة المشاركة كما في الأسفل.':'متصفحك لا يعرض زر تثبيت الآن، والطريق اليدوي في الأسفل يعمل دائماً.'}</p>`;
      }
      steps.innerHTML=manual();
    };
    draw();
    const onReady=()=>draw();
    window.addEventListener('almaniti:installable',onReady);
    window.addEventListener('appinstalled',onReady);
    return ()=>{window.removeEventListener('almaniti:installable',onReady);window.removeEventListener('appinstalled',onReady);};
  }};
}
