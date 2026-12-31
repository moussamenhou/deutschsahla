/* Almaniti — «العمل وألمانيا»: أخبار العمل والتدريب، مسارات الوصول، المشغلون،
   أحوال العمل والحياة، وآراء الزوار.
   قاعدة هاد القسم: كل خبر وكل رقم معاه مصدره وتاريخه، ظاهرين للقارئ. لا رقم
   بلا مصدر، ولا خبر بلا تاريخ. وإلا ما لقيناش المصدر، ما كنكتبوهش. */
import {ICON,esc,store,toast,arCount} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const MONTHS=['يناير','فبراير','مارس','أبريل','ماي','يونيو','يوليوز','غشت','شتنبر','أكتوبر','نونبر','دجنبر'];
export const fmtDate=iso=>{
  if(!iso)return '';
  const [y,m,d]=String(iso).split('-').map(Number);
  if(!y||!m||!d)return String(iso);
  return `${d} ${MONTHS[m-1]||''} ${y}`;
};
/* the source line that travels with every item: name, link, date. Nothing in this
   section is printed without it. */
const SRC=(it,{label='المصدر'}={})=>`<div class="wk-src">${esc(label)}: <a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.source)}</a>${it.date?` · ${fmtDate(it.date)}`:''}</div>`;
const REF=(source,url,date)=>`<div class="wk-src">المصدر: <a href="${esc(url)}" target="_blank" rel="noopener">${esc(source)}</a>${date?` · ${fmtDate(date)}`:''}</div>`;
const A=(href,label,cls='')=>`<a class="${cls||'btn btn-ghost'}" href="${href}">${esc(label)}</a>`;
const CV='https://moussamenhou.github.io/bewerbung-sahla/';

const noData=()=>shell(`<div class="page page-narrow"><div class="card card-pad center">
    <h1 class="h2">تعذّر تحميل القسم</h1>
    <p class="small">ما قدرناش نحمّلو ملف الأخبار. ما كنعرضوش أرقاماً من غير مصدر، فحسن نوقفو هنا.</p>
    <a class="btn btn-navy" href="#/">ارجع للرئيسية</a></div></div>`,{active:'work'});

/* the six entries of the section, in the order the section itself is built */
const CARDS=[
  {href:'#/work/ausbildung',t:'التدريب المهني',d:'كيفاش كيخدم النظام المزدوج، شحال كيتخلّص، وأشمن فيزا'},
  {href:'#/work/wege',t:'طرق الوصول',d:'Chancenkarte، فيزا التدريب، عقد خدمة، والاعتراف بالشهادة'},
  {href:'#/work/firmen',t:'المشغلون',d:'من كيوظف، القنوات الرسمية، وكيفاش تتأكد من مشغّل'},
  {href:'#/work/leben',t:'أحوال ألمانيا',d:'الأجر، الاقتطاعات، السكن، الوقت، والعطلة'},
  {href:'#/work/araa2',t:'آراء الزوار',d:'اكتب تجربتك، محفوظة عندك وحدك'},
  {href:CV,t:'الملف الألماني (CV)',d:'سيرة ورسالة بالألمانية، مجاناً وفالمتصفح',ext:true}
];

function cardGrid(){
  return `<div class="wk-grid">${CARDS.map(c=>`<a class="wk-card" href="${c.href}"${c.ext?' target="_blank" rel="noopener"':''}>
    <b>${esc(c.t)}</b><span>${esc(c.d)}</span></a>`).join('')}</div>`;
}

function newsList(items){
  return items.map(n=>`<article class="wk-item">
    <div class="wk-meta"><span class="wk-tag">${esc(n.tag||'')}</span><time datetime="${esc(n.date)}">${fmtDate(n.date)}</time></div>
    <h3 class="wk-h">${esc(n.title)}</h3>
    <p>${esc(n.body)}</p>
    ${SRC(n)}
  </article>`).join('');
}

function storyList(items){
  return items.map(s=>`<article class="wk-item wk-story">
    <div class="wk-meta"><span class="wk-tag wk-tag-gold">قصة</span><time datetime="${esc(s.date)}">${fmtDate(s.date)}</time></div>
    <h3 class="wk-h">${esc(s.name)}</h3>
    <p class="wk-where">${esc(s.title)}</p>
    <p>${esc(s.body)}</p>
    ${SRC(s,{label:'نُشرت في'})}
  </article>`).join('');
}

export async function workHub(){
  let d=null;
  try{d=await D.work();}catch(e){d=null;}
  if(!d||!d.news)return noData();
  return shell(`<div class="page">
    <div class="page-head"><div class="kicker">العمل وألمانيا</div>
      <h1 class="h2">من هنا للعمل في ألمانيا</h1>
      <p class="lead" style="margin:0">أخبار سوق العمل والتدريب، مسارات الوصول، المشغلون، وأحوال العمل. كل خبر وكل رقم معاه مصدره وتاريخه، وكل قصة هي قصة شخص حقيقي نشرت جهة معروفة اسمها.</p></div>

    <div class="stat-grid wk-strip">
      <div class="stat"><div class="k">الحد الأدنى للأجر</div><b class="num">13,90 €</b><div class="sub">فالساعة، من 1 يناير 2026</div></div>
      <div class="stat"><div class="k">متوسط أجر التدريب</div><b class="num">1.209 €</b><div class="sub">فالشهر، بروتو، 2025</div></div>
      <div class="stat"><div class="k">Chancenkarte</div><b class="num">1.091 €</b><div class="sub">فالشهر، إثبات المعيشة 2026</div></div>
    </div>
    <div class="wk-fine">الأرقام أعلاه: الحد الأدنى من وزارة العمل (29.10.2025)، متوسط أجر التدريب من BIBB (بيانات 2025)، وإثبات المعيشة من Make it in Germany (2026). التفاصيل والمصادر فصفحة «أحوال ألمانيا» و«طرق الوصول».</div>

    ${cardGrid()}

    <section class="wk-sec">
      <div class="wk-sec-head"><h2 class="h3">أخبار سوق العمل والتدريب</h2><span class="wk-count">${d.news.length} ${arCount(d.news.length,{one:'خبر',two:'خبران',few:'أخبار',many:'خبراً'})} · آخر تحديث ${fmtDate(d.updated)}</span></div>
      <p class="small">هادو أخبار مختارة من مصادر رسمية أو مهنية، مرتّبة من الجديد للقديم. ماشي تدفّق مباشر: كنزيدو الخبر ملي كيتأكد مصدره، وكل خبر كيبقى بتاريخه.</p>
      <div class="wk-list">${newsList(d.news)}</div>
    </section>

    <section class="wk-sec">
      <div class="wk-sec-head"><h2 class="h3">قصص حقيقية</h2><span class="wk-count">${d.stories.length} ${arCount(d.stories.length,{one:'قصة',two:'قصتان',few:'قصص',many:'قصة'})}</span></div>
      <p class="small">أشخاص بأسمائهم، نشرت قصتهم جهة معروفة (صحيفة، مؤسسة، جمعية). ما كاينش هنا قصة مركّبة ولا اسم مخترع: إلا ما لقيناش مصدراً، ما كنكتبوش القصة.</p>
      <div class="wk-list">${storyList(d.stories)}</div>
    </section>

    <section class="wk-sec wk-method">
      <h2 class="h3">كيفاش كنختارو</h2>
      <ul class="wk-ul">
        <li>الأخبار من جهات رسمية أو مهنية: وزارات، BIBB، الوكالة الفدرالية للعمل، اتحادات المشغلين. وملي كناخدو من صحيفة، كنقولو من شكون نقل الخبر.</li>
        <li>كل رقم فهاد القسم معاه رابط للمصدر وتاريخ النشر. إلا تحرك الرقم، كيتحرك معاه النص.</li>
        <li>القصص غير ديال أشخاص حقيقيين، بمصدر علني، وبتفاصيل بحال ما نشرت.</li>
        <li>ما كاينش هنا وعد بالعمل ولا ضمان بالفيزا. القرار ديال السفارة وديال المشغّل، ماشي ديال موقع.</li>
      </ul>
      <p class="tiny">آخر تحديث للقسم: ${fmtDate(d.updated)}. وإلا لقيتي رقم قديم ولا رابط ما كيدخلش، خبرنا بالواتساب.</p>
    </section>
  </div>`,{active:'work'});
}

/* ---------- 1. التدريب المهني ---------- */
export async function workAusbildung(){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · التدريب</div>
      <h1 class="h2">التدريب المهني (Ausbildung)</h1>
      <p class="lead" style="margin:0">هو الطريق اللي كيمشي عليه أكبر عدد من الشباب الأجانب لألمانيا. كتكون عند شركة، وكتقرا فمدرسة مهنية، وكتخلّص من الشهر الأول.</p></div>

    <div class="wk-box">
      <h2 class="h4">كيفاش كيخدم النظام المزدوج</h2>
      <p>التدريب المزدوج (duale Ausbildung) كيدوم من سنتين حتى ثلاث سنوات ونصف حسب المهنة. الأسبوع مقسوم: أغلب الوقت فالشركة، ويوم أو جوج فالمدرسة المهنية (Berufsschule). كتوقّع عقد تدريب (Ausbildungsvertrag) مع الشركة، وكتخلص أجر تدريب (Ausbildungsvergütung) من الشهر الأول، وكيمشي ليك التأمين.</p>
      <p>فالنهاية كتدوز امتحان الغرفة (IHK أو HWK)، وكتخرج بشهادة مهنية معترف بها فألمانيا. بعدها كتقدر تبقى خدام عند نفس الشركة ولا تبدل.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">الأرقام ديال 2026: مقاعد كاينة، والاختيار صعيب</h2>
      <p>سوق التدريب كيتقلّص، ولكن فيه فراغ كبير. هادو الأرقام الرسمية:</p>
      <ul class="wk-ul">
        <li><b>459.500</b> عقد تدريب مزدوج جديد في 2026، أقل رقم منذ الوحدة الألمانية و3,5% أقل من 2025. <span class="wk-inline-src">BIBB، 09.12.2026</span></li>
        <li><b>48.000</b> مقعد تدريب بقاو بلا تعمير فـ30 سبتمبر 2026، مقابل <b>46.000</b> مترشح بلا مقعد وبلا بديل. <span class="wk-inline-src">Cedefop عن الوكالة الفدرالية للعمل، 07.12.2026</span></li>
        <li><b>12.300</b> مقعد فالحرف وحدها ما زالو كيقلبو على مترشحين، والصناعة التقليدية زادت للمرة الرابعة على التوالي. <span class="wk-inline-src">ZDH، 09.12.2026</span></li>
        <li>فالكيمياء والصيدلة <b>84%</b> من المتدربين تعاقدوا بعد التدريب، مقابل 75% فالمعدل الوطني. <span class="wk-inline-src">BAVC، 10.12.2026</span></li>
      </ul>
      <p class="small">المعنى العملي: المقاعد كاينة، ولكن الاختيار كيدار على اللغة والملف والاستعداد للانتقال. اللي كيوصل بملف ألماني واضح وبمستوى B1 كيكون عندو حظوظ أكبر بزاف من اللي كيصيفط رسالة بالعربية.</p>
      ${REF('BIBB — Ausbildungsmarkt 2026','https://www.bibb.de/de/pressemitteilung_231959.php','2026-12-09')}
    </div>

    <div class="wk-box">
      <h2 class="h4">شحال كيتخلّص المتدرب</h2>
      <p>متوسط أجر التدريب التعاقدي فسألمانيا كان <b>1.209 يورو بروتو فالشهر</b> فـ2025، بزيادة 6,7% على 2024. هادا متوسط على كل سنوات التدريب وكل المهن، يعني السنة الأولى عادة أقل، وكل سنة كتزيد. القطاعات والمهن كيختلفو بزاف.</p>
      ${REF('BIBB — Tarifliche Ausbildungsvergütungen (بيانات 1 أكتوبر 2025)','https://www.bibb.de/de/12209.php')}
      <p class="tiny">ملاحظة: هادا متوسط الأجور التعاقدية (tariflich) فالمهن اللي عندها اتفاقية جماعية. الشركات الصغيرة بلا اتفاقية كتخلص أقل فأحيان.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">الفيزا: شنو كيتطلب بالضبط</h2>
      <p>فيزا التدريب المهني (§ 16a AufenthG) كتطلب أربعة حوايج:</p>
      <ul class="wk-ul">
        <li><b>عقد تدريب ملموس</b> فشركة ألمانية (ولا مقعد فمدرسة مهنية).</li>
        <li><b>الألمانية B1</b> فالمستوى العام، إلا إلا شهد المشغّل بلي اللغة كافية، ولا إلا كنتي دوزتي كورس تحضيري.</li>
        <li><b>إثبات المعيشة:</b> فالتدريب فالشركة، أجر تدريب ديال 1.048 يورو بروتو (822 يورو نيتو) فالشهر كيتقبل كإثبات لسنة 2026. إلا كان أقل، كتكمل الفراغ بحساب مجمّد (Sperrkonto) ولا بالتزام طرف ثالث. فالتدريب المدرسي كتحتاج 959 يورو فالشهر (2026).</li>
        <li><b>موافقة الوكالة الفدرالية للعمل</b> فحالة التدريب فالشركة.</li>
      </ul>
      <p>وبالفيزا ديال التدريب كتقدر تخدم حتى 20 ساعة فالأسبوع زيادة، بشرط ما تكونش مرتبطة بالتدريب نفسه.</p>
      ${REF('Make it in Germany — Visum zum Absolvieren einer Berufsausbildung','https://www.make-it-in-germany.com/de/visum-anerkennung/visaarten/berufsausbildung','2026-12-21')}
    </div>

    <div class="wk-box">
      <h2 class="h4">من أين تبحث</h2>
      <ul class="wk-ul">
        <li><a href="https://www.arbeitsagentur.de/bildung/ausbildung" target="_blank" rel="noopener">سوق التدريب ديال الوكالة الفدرالية للعمل</a> — أكبر قاعدة مقاعد تدريب.</li>
        <li><a href="https://www.make-it-in-germany.com/de/jobs" target="_blank" rel="noopener">Make it in Germany — عروض للمترشحين من خارج أوروبا</a>.</li>
        <li>مواقع الشركات مباشرة، خصوصاً فالحرف والبناء والتمريض والطبخ واللوجستيك.</li>
      </ul>
      <p class="small">الملف: سيرة ذاتية ورسالة تحفيزية بالألمانية. إلا ما عندكش، هاد الأداة المجانية كتعمّرها بالعربية وكتخرّج PDF بالألمانية: <a href="${CV}" target="_blank" rel="noopener">Bewerbung Sahla</a>.</p>
    </div>

    <div class="wk-warn">
      <h2 class="h4">قبل ما تخلّص لأي حد</h2>
      <p>السفارة الألمانية فالرباط كتحذر بشكل صريح من الوسطاء اللي كيدّعيو بلي كيجيبو مواعيد أسرع، وكتقول إنها ما كتخدمش مع «وسطاء» ولا «مستشارين» ولا «وكالات». المواعيد والنماذج والمعلومات مجانية (ما عدا رسوم الهاتف)، وTLScontact كتاخد رسوم خدمة على الحجز، وكتوفّر خدمات اختيارية بفلوس.</p>
      <p>والوكالة الفدرالية للعمل كتقول إنه فالتوظيف النزيه، <b>المشغّل</b> هو اللي كيتحمّل كلفة الوساطة، ماشي أنت.</p>
      ${REF('سفارة ألمانيا بالرباط — التأشيرة الوطنية','https://rabat.diplo.de/ma-de/service/visa/visa-national','2026-06-24')}
      ${REF('الوكالة الفدرالية للعمل — Faire Migration','https://www.arbeitsagentur.de/arbeiten-in-deutschland/faire-migration')}
    </div>
  </div>`,{active:'work'});
}

/* ---------- 2. طرق الوصول ---------- */
export async function workWege(){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · الطرق</div>
      <h1 class="h2">طرق الوصول</h1>
      <p class="lead" style="margin:0">ما كايناش طريق واحدة. كاينين أربع طرق رئيسية، وكل واحدة كتطلب حاجة مختلفة. اقرا الشروط ديال كل واحدة واختار على حساب اللي عندك دابا.</p></div>

    <div class="wk-box">
      <h2 class="h4">1. Chancenkarte: تمشي وتقلب على خدمة من الداخل</h2>
      <p>بطاقة فرص العمل (§ 20a AufenthG) كتخليك تدخل لألمانيا بلا عقد، باش تقلب على خدمة ولا على تدريب. كتعطى لسنة وحدة كحد أقصى (Such-Chancenkarte).</p>
      <p><b>الشرط:</b> إما شهادة معترف بها فألمانيا (مهنية أو جامعية)، وإما 6 نقاط على الأقل فنظام النقط. وفالحالتين خاصك تثبت أن معيشتك مضمونة مدة البقاء: الحساب المجمّد (Sperrkonto) عادة كيتطلب <b>1.091 يورو فالشهر</b> لسنة 2026، ولا التزام طرف ثالث.</p>
      <p class="small">هادي ماشي شرط للدخول: إلا لقيتي عقد من بلدك، كتقدر تدوز مباشرة لفيزا عمل ولا فيزا تدريب. البطاقة غير كتعطيك وقت فسألمانيا باش تقلب وتقابل المشغلين.</p>
      ${REF('Make it in Germany — Chancenkarte: الشروط ونظام النقط','https://www.make-it-in-germany.com/de/visum-anerkennung/chancenkarte/jobsuche','2026-12-21')}
      ${REF('الوكالة الفدرالية للعمل — شرح البطاقة (2026)','https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/newsletter-iss/02-2026/chancenkarte')}
    </div>

    <div class="wk-box">
      <h2 class="h4">2. فيزا التدريب: عقد أولاً، ومن بعد الفيزا</h2>
      <p>إلا لقيتي مقعد تدريب، الطريق واضحة: عقد تدريب + ألمانية B1 + إثبات المعيشة + موافقة الوكالة الفدرالية للعمل. التفاصيل كاملة فصفحة <a href="#/work/ausbildung">التدريب المهني</a>.</p>
      ${REF('Make it in Germany — Visum zur Berufsausbildung','https://www.make-it-in-germany.com/de/visum-anerkennung/visaarten/berufsausbildung','2026-12-21')}
    </div>

    <div class="wk-box">
      <h2 class="h4">3. عقد خدمة مباشر من المغرب</h2>
      <p>إلا كان عندك مؤهل مهني ولا جامعي، وعندك مشغّل ألماني باغي يعقد معاك، كتدوز لفيزا عمل للمؤهلين. الشرطين العمليين: الشهادة خاصها تكون معترف بها ولا قابلة للاعتراف، والمشغّل خاصو يكون مسجل وباغي يخوض المسطرة.</p>
      <p class="small">هاد الطريق كتختار فيها من قبل ما تمشي، وهادشي كيوفّر عليك فلوس الحساب المجمّد والسنة ديال البحث. ولكن كتطلب صبر: الاعتراف بالشهادة كياخد وقت، والمواعيد كتاخد شهور.</p>
      ${REF('Make it in Germany — الاعتراف بالشهادات الأجنبية','https://www.make-it-in-germany.com/de/visum-anerkennung/anerkennung')}
    </div>

    <div class="wk-box">
      <h2 class="h4">4. الدراسة</h2>
      <p>الجامعة طريق آخر، بشرط القبول وشهادة اللغة وإثبات التمويل. هاد القسم ما كيغطيهاش بالتفصيل: المعلومات الرسمية عند <a href="https://www.daad.de/de/" target="_blank" rel="noopener">DAAD</a>.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">الاعتراف بالشهادة (Anerkennung)</h2>
      <p>قبل ما تفكر فالفيزا، عرف واش شهادتك كتعترف فألمانيا. جوج أدوات رسمية:</p>
      <ul class="wk-ul">
        <li><a href="https://anabin.kmk.org/" target="_blank" rel="noopener">anabin</a> — قاعدة بيانات الشهادات الأجنبية عند مؤتمر وزراء التعليم.</li>
        <li><a href="https://www.anerkennung-in-deutschland.de/html/de/" target="_blank" rel="noopener">anerkennung-in-deutschland.de</a> — المسطرة حسب المهنة والولاية.</li>
      </ul>
      <p>والمغرب من البلدان اللي كيتعامل معها BIBB مباشرة: فـ2026 زار المغرب مع برنامج THAMM Plus ديال GIZ وتلاقى مع OFPPT وANAPEC ووزارة الإدماج الاقتصادي، باش يوضحو مسارات الهجرة والاعتراف.</p>
      ${REF('BIBB — Marokko: Faire Migration durch Anerkennung der Qualifikation','https://www.bibb.de/de/218897.php','2026-02-24')}
    </div>

    <div class="wk-box">
      <h2 class="h4">السفارة فالرباط: المسطرة الرسمية</h2>
      <p>التأشيرة الوطنية (أكثر من 90 يوم) كتدار من سفارة ألمانيا فالرباط، والتسجيل والمواعيد كيدوزو عبر مركز TLScontact فالرباط. السفارة كتنصح تبدا التحضير ملي تكون عندك خطة واضحة، حيت مدة الانتظار كتختلف بزاف حسب نوع الفيزا.</p>
      <p><b>تحذير السفارة نفسها:</b> كاينين وسطاء كيدّعيو بلي كيجيبو مواعيد أسرع مقابل فلوس. السفارة كتقول إنها ما كتخدمش معاهم، وما عندهمش وصول خاص للنظام. النماذج والمعلومات والمواعيد مجانية (ما عدا رسوم الهاتف)، وTLScontact كتاخد رسوم خدمة على الحجز، وكتوفّر خدمات اختيارية بفلوس.</p>
      ${REF('سفارة ألمانيا بالرباط — التأشيرة الوطنية (D)','https://rabat.diplo.de/ma-de/service/visa/visa-national','2026-06-24')}
    </div>

    <div class="wk-warn">
      <h2 class="h4">شنو ما كاينش</h2>
      <ul class="wk-ul">
        <li>ما كاينش «فيزا عمل مضمونة» كتشريها من وكالة. الفيزا كتعطى على أساس عقد وشروط، ماشي على أساس خلاص.</li>
        <li>ما كاينش «عقد خدمة» كتخلص عليه قبل ما تشوف الشركة. الوكالة الفدرالية للعمل كتقول إن الكلفة على المشغّل، ماشي عليك.</li>
        <li>ما كاينش طريق كتسنا فيها بلا فلوس: فكل الحالات خاصك تثبت المعيشة.</li>
      </ul>
      ${REF('Make it in Germany — كيفاش تعرف الوكالة الجدية','https://www.make-it-in-germany.com/de/unternehmen/fachkraft-finden/vermittlungsagenturen-erkennen','2026-12-08')}
    </div>
  </div>`,{active:'work'});
}

/* ---------- 3. المشغلون ---------- */
const FIRMS=[
  {n:'Deutsche Bahn',s:'السكك الحديدية والنقل',u:'https://karriere.deutschebahn.com/'},
  {n:'Siemens',s:'الصناعة والطاقة والتقنية',u:'https://www.siemens.com/global/en/company/jobs.html'},
  {n:'Bosch',s:'الصناعة وتقنية السيارات',u:'https://www.bosch.com/careers/'},
  {n:'Volkswagen',s:'السيارات',u:'https://www.volkswagen-karriere.de/'},
  {n:'DHL Group',s:'اللوجستيك والبريد',u:'https://careers.dhl.com/'},
  {n:'Fresenius',s:'الصحة والمستشفيات',u:'https://www.fresenius.com/careers'},
  {n:'Charité',s:'المستشفيات الجامعية، برلين',u:'https://karriere.charite.de/'}
];

export async function workFirmen(){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · المشغلون</div>
      <h1 class="h2">المشغلون: من كيوظف، ومنين</h1>
      <p class="lead" style="margin:0">ما كايناش ليستة سحرية ديال الشركات اللي كتوظف المغاربة. كاين القطاعات اللي فيها نقص حقيقي، وكاينة القنوات الرسمية اللي كتعلن فيها الشركات، وكاينة طريقة باش تتأكد بلي المشغّل حقيقي.</p></div>

    <div class="wk-box">
      <h2 class="h4">فين كاين النقص فعلاً</h2>
      <p>آخر تحليل رسمي للنقص (سنة 2025، نشر في 02.09.2026): <b>157 مهنة</b> فيها نقص، مقابل 163 فالسنة اللي قبلها. الأكثر نقصاً: التمريض والصحة، البناء والحرف، الطباخين، سائقي الشاحنات، والمربّين. ونصف العروض المعلنة كانت فمهن فيها نقص.</p>
      <p>ونفس التحليل كيقول إن عدد الأجراء الأجانب تضاعف من 2014، وإنهم ولاو ضروريين فبزاف من مهن النقص. ولكن فالمقابل، بعض المهن خرجات من ليستة النقص فـ2025، منها تطوير البرمجيات وبيع تقنية المعلومات والمعادن. يعني الليستة كتتحرك، ماشي ثابتة.</p>
      ${REF('الوكالة الفدرالية للعمل — Fachkräfteengpassanalyse 2025، بلاغ 32/2026','https://www.arbeitsagentur.de/presse/2026-32-fachkraefte-bleiben-knapp-zuwanderung-gewinnt-weiter-an-bedeutung','2026-09-02')}
    </div>

    <div class="wk-box">
      <h2 class="h4">القنوات الرسمية للتوظيف</h2>
      <ul class="wk-ul">
        <li><a href="https://www.make-it-in-germany.com/de/jobs" target="_blank" rel="noopener">Make it in Germany — عروض موجهة للأجانب</a>: بوابة الحكومة الألمانية للمؤهلين من خارج أوروبا.</li>
        <li><a href="https://www.arbeitsagentur.de/jobsuche/" target="_blank" rel="noopener">Jobbörse ديال الوكالة الفدرالية للعمل</a>: أكبر قاعدة عروض فألمانيا.</li>
        <li><a href="https://eures.europa.eu/index_de" target="_blank" rel="noopener">EURES</a>: الشبكة الأوروبية للتوظيف.</li>
        <li>الوكالة المركزية للوساطة الخارجية (ZAV) ديال الوكالة الفدرالية للعمل، هي الجهة اللي كتوسط للمؤهلين من خارج أوروبا. فـ2025 وسطّت 365 شخصاً من المغرب.</li>
      </ul>
      <p class="small">ملاحظة مهمة: «Make it in Germany» كيقول بوضوح إنه ما كيقومش بأي وساطة، وإن أي وكالة كتستعمل سميتو مقابل فلوس ماشي ديالو.</p>
      ${REF('Make it in Germany — Vermittlungsagenturen: Seriöse Anbieter erkennen','https://www.make-it-in-germany.com/de/unternehmen/fachkraft-finden/vermittlungsagenturen-erkennen','2026-12-08')}
    </div>

    <div class="wk-box">
      <h2 class="h4">صفحات توظيف شركات كبيرة</h2>
      <p>هادو صفحات التوظيف الرسمية ديال شركات ألمانية كبيرة، كتقدر تقلب فيها مباشرة. ما كنقولوش إنهم كيوظفو من المغرب ولا كيدفعو الفيزا: كل شركة عندها سياستها، وهاد الصفحات هي المصدر.</p>
      <div class="wk-firms">
        ${FIRMS.map(f=>`<a class="wk-firm" href="${f.u}" target="_blank" rel="noopener"><b>${esc(f.n)}</b><span>${esc(f.s)}</span></a>`).join('')}
      </div>
    </div>

    <div class="wk-box">
      <h2 class="h4">كيفاش تتأكد بلي المشغّل حقيقي</h2>
      <ul class="wk-ul">
        <li><b>الإيميل:</b> خاصو يكون من domaine الشركة، ماشي Gmail ولا Outlook باسم الشركة.</li>
        <li><b>الموقع:</b> شوف الـImpressum (إلزامي فألمانيا) فيه العنوان ورقم التسجيل والشخص المسؤول.</li>
        <li><b>الفلوس:</b> ما كاينش مشغّل حقيقي كيطلب منك تخلّص على العقد ولا على «التكوين» ولا على «الملف». الوكالة الفدرالية للعمل كتقول إن كلفة الوساطة على المشغّل.</li>
        <li><b>الوثائق:</b> ما تصيفطش صور جواز السفر ولا الحساب البنكي قبل ما يكون عقد مكتوب ومقروء.</li>
        <li><b>المقابلة:</b> عادي تكون بالفيديو. ولكن إلا كان كلشي بالرسائل وبلا اسم ولا منصب واضح، توقّف.</li>
      </ul>
      ${REF('الوكالة الفدرالية للعمل — Faire Migration: حقوقك فالخدمة','https://www.arbeitsagentur.de/arbeiten-in-deutschland/faire-migration')}
    </div>

    <div class="wk-box">
      <h2 class="h4">شنو كيكون فالعقد</h2>
      <p>العقد الألماني كيكون مكتوب وفيه على الأقل: المنصب والمهام، الأجر (بروتو) وعدد الساعات فالأسبوع، مدة التجربة (Probezeit)، مدة الإشعار قبل الفسخ (Kündigungsfrist)، أيام العطلة، وإلا كان اتفاق جماعي (Tarifvertrag). إلا ما فهمتيش شي بند، عندك الحق تسول قبل ما توقّع.</p>
      <p class="small">وإلا كنتي كتحضّر الملف: <a href="${CV}" target="_blank" rel="noopener">Bewerbung Sahla</a> كتعمّر السيرة والرسالة بالعربية وكتخرّجهما بالألمانية، مجاناً وفالمتصفح.</p>
    </div>
  </div>`,{active:'work'});
}

/* ---------- 4. أحوال ألمانيا ---------- */
export async function workLeben(){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · الأحوال</div>
      <h1 class="h2">أحوال العمل والحياة</h1>
      <p class="lead" style="margin:0">شنو كتخلص، شنو كيتخصم، شحال الوقت فالأسبوع، شحال العطلة، وشحال السكن. كل رقم معاه مصدره، وكل رقم كيتبدل بالسنة اللي كيتعلق بها.</p></div>

    <div class="wk-box">
      <h2 class="h4">الأجر الأدنى</h2>
      <p>الحد الأدنى القانوني للأجر: <b>13,90 يورو فالساعة</b> من 1 يناير 2026، وكيوصل <b>14,60 يورو</b> من 1 يناير 2027. هادي زيادة إجمالية بـ13,88% على مرحلتين.</p>
      ${REF('وزارة العمل والشؤون الاجتماعية (BMAS)، 29.10.2025','https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2025/mindestlohn-steigt-zum-ersten-januar-2026.html','2025-10-29')}
    </div>

    <div class="wk-box">
      <h2 class="h4">بروتو ونيتو: شنو كيتخصم</h2>
      <p>من الأجر البروتو كيتخصم التأمين الاجتماعي والضريبة. نسب 2026:</p>
      <div class="wk-table">
        <div><span>التأمين الصحي (Krankenversicherung)</span><b dir="ltr">14,6% + 2,9%</b></div>
        <div><span>التأمين على التقاعد (Rentenversicherung)</span><b dir="ltr">18,6%</b></div>
        <div><span>التأمين على البطالة (Arbeitslosenversicherung)</span><b dir="ltr">2,6%</b></div>
        <div><span>تأمين الرعاية (Pflegeversicherung)</span><b dir="ltr">3,6%</b></div>
      </div>
      <p class="small">هادو النسب الإجمالية: النص على المشغّل والنص عليك (فالتأمين الصحي، 2,9% هي متوسط المساهمة الإضافية ديال الصناديق، وكل صندوق كيحدد ديالو). بلا دراري كتزيد 0,6% على تأمين الرعاية، وهاديك كاملة عليك. بالحساب، الحصة ديالك من هاد الاقتطاعات كتقرب من 21% من الأجر البروتو.</p>
      <p>الضريبة على الدخل كتبدا فوق حد معفى: <b>12.348 يورو</b> فالسنة لسنة 2026. وفوق هادشي كتتحسب على الشريحة. وبزاف من الأسر كتاخد <b>259 يورو</b> فالشهر لكل طفل (Kindergeld) فـ2026.</p>
      ${REF('lohn-info — نسب التأمين الاجتماعي 2026','https://www.lohn-info.de/sozialversicherungsbeitraege2026.html')}
      ${REF('وزارة المالية (BMF) — التغييرات الضريبية 2026','https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/das-aendert-sich-2026.html','2025-12-30')}
      <p class="small">باش تعرف النيتو ديالك بالضبط، استعمل الحاسبة الرسمية ديال وزارة المالية: <a href="https://www.bmf-steuerrechner.de/" target="_blank" rel="noopener">bmf-steuerrechner.de</a>.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">الوقت والعطلة والتجربة</h2>
      <ul class="wk-ul">
        <li><b>ساعات العمل:</b> النهار ما كيتعداش 8 ساعات، وكيقدر يوصل 10 بشرط يكون المعدل 8 ساعات فالنهار على 6 شهور ولا 24 أسبوعاً. <span class="wk-inline-src">ArbZG § 3</span></li>
        <li><b>العطلة السنوية:</b> 24 يوماً فالسنة على الأقل، أي 4 أسابيع على أساس 6 أيام فالأسبوع. بزاف من العقود كتعطي أكثر. <span class="wk-inline-src">BUrlG § 3</span></li>
        <li><b>مدة التجربة:</b> 6 شهور كحد أقصى، وفيها الإشعار أسبوعين. <span class="wk-inline-src">BGB § 622 (3)</span></li>
        <li><b>الإشعار العادي:</b> 4 أسابيع. وكيطول مع الأقدمية إلا كان الفسخ من المشغّل. <span class="wk-inline-src">BGB § 622 (1)</span></li>
      </ul>
      ${REF('ArbZG § 3 — قانون ساعات العمل','https://www.gesetze-im-internet.de/arbzg/__3.html')}
      ${REF('BUrlG § 3 — قانون العطلة','https://www.gesetze-im-internet.de/burlg/__3.html')}
      ${REF('BGB § 622 — مدة الإشعار','https://www.gesetze-im-internet.de/bgb/__622.html')}
    </div>

    <div class="wk-box">
      <h2 class="h4">السكن</h2>
      <p>فالتعداد الرسمي 2022، كان متوسط الإيجار الصافي (Nettokaltmiete) <b>7,28 يورو للمتر المربع</b> على المستوى الوطني. هادا متوسط وطني كيخلّط المدن الصغيرة والكبيرة: فبرلين وميونيخ وفرانكفورت كتوصل الأثمنة بزاف فوق هاد الرقم، وفالمدن الصغيرة كتنزل تحتو.</p>
      <p class="small">يعني: الرقم الوطني ما كافيش باش تخطط. قبل ما تقبل عقد، شوف أثمنة الكراء فالمدينة اللي فيها الخدمة (مواقع الكراء المحلية، ولا Mietspiegel ديال البلدية). وفالحساب زيد الكهرباء والتدفئة والتأمين.</p>
      ${REF('تعداد 2022 — متوسط الإيجار الصافي (عرض في tagesschau)','https://www.tagesschau.de/inland/zensus-miete-heizen-100.html','2024-06-25')}
    </div>

    <div class="wk-box">
      <h2 class="h4">اللغة: شحال خاصك</h2>
      <p><b>للتدريب المهني:</b> B1 فالمستوى العام، إلا إلا شهد المشغّل بلي اللغة كافية.</p>
      <p><b>للمهن المؤهلة بحال التمريض:</b> الرخصة المهنية كتطلب شهادة <b>B2</b>. فبافاريا مثلاً، Landesamt für Pflege كيطلب شهادة B2 ديال الإطار الأوروبي باش يعطي الرخصة، وما كيطلبش حالياً امتحان لغة مهنية منفصل.</p>
      ${REF('Bayerisches Landesamt für Pflege — أي مستوى لغة خاص للرخصة','https://www.lfp.bayern.de/faq-items/welche-deutschkenntnisse-muss-ich-nachweisen/','2023-06-28')}
      ${REF('Make it in Germany — شرط B1 لفيزا التدريب','https://www.make-it-in-germany.com/de/visum-anerkennung/visaarten/berufsausbildung','2026-12-21')}
    </div>

    <div class="wk-warn">
      <h2 class="h4">حوايج ما كايناش</h2>
      <ul class="wk-ul">
        <li>ما كاينش سكن مجاني مع الخدمة. إلا كان، كيكون مذكور فالعقد، وكتخلص عليه ولا كيتخصم.</li>
        <li>ما كاينش ضمان بالخدمة بعد التدريب. النسب كتقول إن الغالبية كيبقاو، ماشي الكل.</li>
        <li>ما كاينش أجرة بلا اقتطاعات: النيتو كيكون أقل من البروتو، دائماً.</li>
      </ul>
    </div>
  </div>`,{active:'work'});
}

/* ---------- 5. آراء الزوار ----------
   الموقع ثابت (GitHub Pages)، ما كاينش سيرفر كيتقبل الآراء. داكشي علاش الرأي
   كيتسجل فالجهاز ديال الزائر وحدو، والصفحة كتقول هادشي بالصراحة فوق الفورم.
   ما كاينش زر كيصيفط الرأي عند شي حد بعينه: زر النسخ كياخد غير اللي كتب الزائر،
   وهو اللي كيقرر فين كيصيفطو. */
const RV=()=>{if(!Array.isArray(store.s.workReviews))store.s.workReviews=[];return store.s.workReviews;};
const rvList=()=>{
  const a=RV();
  if(!a.length)return `<p class="small wk-empty">ما عندكش شي رأي مسجّل فالجهاز ديالك.</p>`;
  return a.map(r=>`<article class="wk-rev">
    <div class="wk-rev-head"><b>${esc(r.name||'بلا اسم')}</b>${r.city?`<span>· ${esc(r.city)}</span>`:''}${r.stage?`<span class="wk-tag">${esc(r.stage)}</span>`:''}
      <button class="wk-del" data-del="${esc(r.id)}" aria-label="حذف الرأي" title="حذف">×</button></div>
    <p>${esc(r.text)}</p>
    <div class="wk-src">محفوظ فالجهاز · ${fmtDate((r.at||'').slice(0,10))}</div>
  </article>`).join('');
};
const rvText=a=>a.map(r=>`${r.name||'بلا اسم'}${r.city?' ('+r.city+')':''}${r.stage?' — '+r.stage:''}: ${r.text}`).join('\n\n');

export async function workAraa2(){
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · الآراء</div>
      <h1 class="h2">اكتب رأيك</h1>
      <p class="lead" style="margin:0">تجربتك فالمسار لألمانيا كتفيد اللي جاي من بعدك: شحال خدا الوقت، شنو صعيب، شنو كان صحيح وشنو كان خاطئ.</p></div>

    <div class="wk-note">
      <b>قبل ما تكتب:</b> هاد الموقع ثابت، ما عندوش سيرفر. الرأي اللي كتكتب <b>كيتسجل غير فالجهاز ديالك</b>، حتى حد آخر ما كيشوفو، حتى حنا. ما كاينش نشر تلقائي، وما كنعرضوش بلي كاين.
      <br>إلا بغيتي تشاركو، انسخو وصيفطو فين بغيتي: لصاحبك، لمجموعة، ولا لأي حد. ما كنزيدوش عليه لا عنوان ولا رقم.
    </div>

    <form class="wk-form" id="wk-rev-form" novalidate>
      <div class="wk-row">
        <label>الاسم (اختياري)<input name="name" type="text" maxlength="40" autocomplete="name" placeholder="مثلاً: ياسين"></label>
        <label>المدينة<input name="city" type="text" maxlength="40" placeholder="مثلاً: مكناس"></label>
      </div>
      <label>فين وصلتي؟
        <select name="stage">
          <option value="">اختار</option>
          <option>كنحضر اللغة</option>
          <option>كنقلب على تدريب</option>
          <option>عندي عقد وكنتسنا الفيزا</option>
          <option>وصلت وبديت</option>
          <option>رجعت من ألمانيا</option>
        </select>
      </label>
      <label>الرأي<textarea name="text" rows="5" maxlength="1200" required placeholder="شنو فادك، شنو تمنيتي تعرف قبل، وشنو تنصح اللي جاي."></textarea></label>
      <div class="wk-actions">
        <button class="btn btn-navy" type="submit">سجّل الرأي فالجهاز</button>
        <button class="btn btn-ghost" type="button" id="wk-rev-copy">انسخ الرأي</button>
      </div>
      <p class="tiny">النسخ كياخد غير اللي كتبتي. ما كاينش عنوان ولا رقم كيتزاد من عندنا، وما كيتصيفط والو بوحدو.</p>
    </form>

    <section class="wk-sec">
      <div class="wk-sec-head"><h2 class="h3">الآراء المحفوظة عندك</h2><span class="wk-count" id="wk-rev-count"></span></div>
      <div id="wk-rev-list">${rvList()}</div>
    </section>
  </div>`,{active:'work'});

  return {html,mount(el){
    const form=el.querySelector('#wk-rev-form');
    const list=el.querySelector('#wk-rev-list');
    const count=el.querySelector('#wk-rev-count');
    const sync=()=>{if(list)list.innerHTML=rvList();if(count)count.textContent=`${RV().length}`;};
    sync();
    if(form)form.addEventListener('submit',ev=>{
      ev.preventDefault();
      const f=new FormData(form);
      const text=String(f.get('text')||'').trim();
      if(text.length<10){toast('اكتب رأياً أطول شوية');return;}
      RV().unshift({id:Math.random().toString(36).slice(2,9),name:String(f.get('name')||'').trim().slice(0,40),city:String(f.get('city')||'').trim().slice(0,40),stage:String(f.get('stage')||''),text:text.slice(0,1200),at:new Date().toISOString()});
      store.save();sync();form.reset();
      toast('تسجّل فالجهاز ديالك، حد آخر ما كيشوفو');
    });
    if(list)list.addEventListener('click',ev=>{
      const b=ev.target.closest('[data-del]');if(!b)return;
      const i=RV().findIndex(r=>r.id===b.dataset.del);
      if(i>=0){RV().splice(i,1);store.save();sync();toast('تحيد');}
    });
    const cp=el.querySelector('#wk-rev-copy');
    if(cp)cp.addEventListener('click',async()=>{
      const f=form?new FormData(form):null;
      const draft=f?String(f.get('text')||'').trim():'';
      const parts=[];
      if(draft)parts.push(`${String(f.get('name')||'').trim()||'بلا اسم'}${String(f.get('city')||'').trim()?' ('+String(f.get('city')||'').trim()+')':''}${String(f.get('stage')||'')?' — '+String(f.get('stage')||''):''}: ${draft}`);
      const saved=rvText(RV());
      if(saved)parts.push(saved);
      const txt=parts.join('\n\n')||'سلام، بغيت نكتب رأي على قسم العمل وألمانيا.';
      try{await navigator.clipboard.writeText(txt);toast('تنسخ. صيفطو فين بغيتي.');}
      catch(e){
        const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();
        try{document.execCommand('copy');toast('تنسخ. صيفطو فين بغيتي.');}catch(e2){toast('ما قدرناش ننسخو، حدد النص بيدك');}
        ta.remove();
      }
    });
    return ()=>{};
  }};
}
