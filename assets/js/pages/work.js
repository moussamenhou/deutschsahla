/* DeutschSahla — «العمل وألمانيا»: أخبار العمل والتدريب، مسارات الوصول، المشغلون،
   أحوال العمل والحياة، وآراء الزوار.
   قاعدة هذا القسم: كل خبر وكل رقم معه مصدره وتاريخه، ظاهران للقارئ. لا رقم
   بلا مصدر، ولا خبر بلا تاريخ. وإن لم نجد المصدر، لا نكتبه. */
import {ICON,esc,store,toast,arCount} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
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
    <p class="small">لم نتمكن من تحميل ملف الأخبار. لا نعرض أرقاماً من غير مصدر، والأفضل أن نتوقف هنا.</p>
    <a class="btn btn-navy" href="#/">ارجع للرئيسية</a></div></div>`,{active:'work'});

/* the six entries of the section, in the order the section itself is built */
const CARDS=[
  {href:'#/work/ausbildung',t:'التدريب المهني',d:'كيف يعمل النظام المزدوج، وكم يُدفع، وأي فيزا'},
  {href:'#/work/wege',t:'طرق الوصول',d:'فيزا التدريب، عقد خدمة، Chancenkarte، والاعتراف بالشهادة'},
  {href:'#/work/firmen',t:'المشغلون',d:'من يوظف، القنوات الرسمية، وكيف تتأكد من مشغّل'},
  {href:'#/work/leben',t:'أحوال ألمانيا',d:'الأجر، الاقتطاعات، السكن، الوقت، والعطلة'},
  {href:'#/work/araa2',t:'آراء الزوار',d:'اكتب تجربتك، محفوظة عندك وحدك'},
  {href:CV,t:'الملف الألماني (CV)',d:'سيرة ورسالة بالألمانية، مجاناً وفي المتصفح',ext:true}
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
      <h1 class="h2">من هنا إلى العمل في ألمانيا</h1>
      <p class="lead" style="margin:0">أخبار سوق العمل والتدريب، مسارات الوصول، المشغلون، وأحوال العمل. كل خبر وكل رقم معه مصدره وتاريخه، وكل قصة هي قصة شخص حقيقي نشرتها جهة معروفة باسمها.</p></div>

    <div class="stat-grid wk-strip">
      <div class="stat"><div class="k">الحد الأدنى للأجر في الساعة</div><b class="num">14,60 €</b><div class="sub">من 1 يناير 2027</div><div class="sub wk-next"><span class="wk-rate">13,90 €</span> حتى 31 ديسمبر 2026</div></div>
      <div class="stat"><div class="k">متوسط أجر التدريب</div><b class="num">1.209 €</b><div class="sub">في الشهر، بروتو، 2025</div></div>
      <div class="stat"><div class="k">Chancenkarte</div><b class="num">1.091 €</b><div class="sub">في الشهر، إثبات المعيشة 2026</div></div>
    </div>
    <div class="wk-fine">الأرقام أعلاه: الحد الأدنى من وزارة العمل (قرار 29.10.2025، والزيادة الثانية في بيان 29.12.2026)، متوسط أجر التدريب من BIBB (بيانات 2025)، وإثبات المعيشة من Make it in Germany (2026). التفاصيل والمصادر في صفحتي «أحوال ألمانيا» و«طرق الوصول».</div>

    ${cardGrid()}

    <section class="wk-sec">
      <div class="wk-sec-head"><h2 class="h3">أخبار سوق العمل والتدريب</h2><span class="wk-count">${d.news.length} ${arCount(d.news.length,{one:'خبر',two:'خبران',few:'أخبار',many:'خبراً'})} · آخر تحديث ${fmtDate(d.updated)}</span></div>
      <p class="small">هذه أخبار مختارة من مصادر رسمية أو مهنية، مرتبة من الجديد إلى القديم. ليست تدفقاً مباشراً: نضيف الخبر عندما يتأكد مصدره، وكل خبر يبقى بتاريخه.</p>
      <div class="wk-list">${newsList(d.news)}</div>
    </section>

    <section class="wk-sec">
      <div class="wk-sec-head"><h2 class="h3">قصص حقيقية</h2><span class="wk-count">${d.stories.length} ${arCount(d.stories.length,{one:'قصة',two:'قصتان',few:'قصص',many:'قصة'})}</span></div>
      <p class="small">أشخاص بأسمائهم، نشرت قصتهم جهة معروفة (صحيفة، مؤسسة، جمعية). لا توجد هنا قصة مركّبة ولا اسم مخترع: إن لم نجد مصدراً، لا نكتب القصة.</p>
      <div class="wk-list">${storyList(d.stories)}</div>
    </section>

    <section class="wk-sec wk-method">
      <h2 class="h3">كيف نختار</h2>
      <ul class="wk-ul">
        <li>الأخبار من جهات رسمية أو مهنية: وزارات، BIBB، الوكالة الفدرالية للعمل، اتحادات المشغلين. وعندما نأخذ من صحيفة، نقول من نقل الخبر.</li>
        <li>كل رقم في هذا القسم معه رابط للمصدر وتاريخ النشر. وإذا تغير الرقم، تغير معه النص.</li>
        <li>القصص لأشخاص حقيقيين فقط، بمصدر علني، وبتفاصيل كما نُشرت.</li>
        <li>لا يوجد هنا وعد بالعمل ولا ضمان بالفيزا. القرار قرار السفارة والمشغّل، لا قرار موقع.</li>
      </ul>
      <p class="tiny">آخر تحديث للقسم: ${fmtDate(d.updated)}. وإذا وجدت رقماً قديماً أو رابطاً لا يفتح، أخبرنا عبر واتساب.</p>
    </section>
  </div>`,{active:'work'});
}

/* ---------- 1. التدريب المهني ---------- */
export async function workAusbildung(){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · التدريب</div>
      <h1 class="h2">التدريب المهني (Ausbildung)</h1>
      <p class="lead" style="margin:0">هو الطريق الذي يسلكه أكبر عدد من الشباب الأجانب إلى ألمانيا. تكون عند شركة، وتدرس في مدرسة مهنية، وتتقاضى أجراً من الشهر الأول.</p></div>

    <div class="wk-box">
      <h2 class="h4">كيف يعمل النظام المزدوج</h2>
      <p>التدريب المزدوج (duale Ausbildung) يدوم من سنتين إلى ثلاث سنوات ونصف حسب المهنة. الأسبوع مقسوم: أغلب الوقت في الشركة، ويوم أو يومان في المدرسة المهنية (Berufsschule). توقّع عقد تدريب (Ausbildungsvertrag) مع الشركة، وتتقاضى أجر تدريب (Ausbildungsvergütung) من الشهر الأول، ويشمل التأمين.</p>
      <p>في النهاية تجتاز امتحان الغرفة (IHK أو HWK)، وتخرج بشهادة مهنية معترف بها في ألمانيا. بعدها يمكنك البقاء عاملاً عند الشركة نفسها أو التغيير.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">أرقام 2026: مقاعد موجودة، والاختيار صعب</h2>
      <p>سوق التدريب يتقلص، ولكن فيه فراغ كبير. هذه هي الأرقام الرسمية:</p>
      <ul class="wk-ul">
        <li><b>459.500</b> عقد تدريب مزدوج جديد في 2026، أقل رقم منذ الوحدة الألمانية و3,5% أقل من 2025. <span class="wk-inline-src">BIBB، 09.12.2026</span></li>
        <li><b>48.000</b> مقعد تدريب بقي شاغراً في 30 سبتمبر 2026، مقابل <b>46.000</b> مترشح بلا مقعد وبلا بديل. <span class="wk-inline-src">Cedefop عن الوكالة الفدرالية للعمل، 07.12.2026</span></li>
        <li><b>12.300</b> مقعد في الحرف وحدها ما زالت تبحث عن مترشحين، والصناعة التقليدية زادت للمرة الرابعة على التوالي. <span class="wk-inline-src">ZDH، 09.12.2026</span></li>
        <li>في الكيمياء والصيدلة <b>84%</b> من المتدربين تعاقدوا بعد التدريب، مقابل 75% في المعدل الوطني. <span class="wk-inline-src">BAVC، 10.12.2026</span></li>
      </ul>
      <p class="small">المعنى العملي: المقاعد موجودة، ولكن الاختيار يتم على اللغة والملف والاستعداد للانتقال. ومن يصل بملف ألماني واضح وبمستوى B1 تكون حظوظه أكبر بكثير من حظوظ من يرسل رسالة بالعربية.</p>
      ${REF('BIBB — Ausbildungsmarkt 2026','https://www.bibb.de/de/pressemitteilung_231959.php','2026-12-09')}
    </div>

    <div class="wk-box">
      <h2 class="h4">كم يتقاضى المتدرب</h2>
      <p>متوسط أجر التدريب التعاقدي في ألمانيا كان <b>1.209 يورو بروتو في الشهر</b> في 2025، بزيادة 6,7% على 2024. هذا متوسط على كل سنوات التدريب وكل المهن، أي أن السنة الأولى عادة أقل، وكل سنة تزيد. والقطاعات والمهن تختلف كثيراً.</p>
      ${REF('BIBB — Tarifliche Ausbildungsvergütungen (بيانات 1 أكتوبر 2025)','https://www.bibb.de/de/12209.php')}
      <p class="tiny">ملاحظة: هذا متوسط الأجور التعاقدية (tariflich) في المهن التي لها اتفاقية جماعية. والشركات الصغيرة بلا اتفاقية تدفع أقل في بعض الأحيان.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">الفيزا: ما المطلوب بالضبط</h2>
      <p>فيزا التدريب المهني <bdi class="lat">(§ 16a AufenthG)</bdi> تطلب أربعة أمور:</p>
      <ul class="wk-ul">
        <li><b>عقد تدريب ملموس</b> في شركة ألمانية (أو مقعد في مدرسة مهنية).</li>
        <li><b>الألمانية B1</b> في المستوى العام، إلا إذا شهد المشغّل بأن اللغة كافية، أو إذا اجتزت دورة تحضيرية.</li>
        <li><b>إثبات المعيشة:</b> في التدريب في الشركة، أجر تدريب قدره 1.048 يورو بروتو (822 يورو نيتو) في الشهر يُقبل كإثبات لسنة 2026. وإذا كان أقل، تكمل الفرق بحساب مجمّد (Sperrkonto) أو بالتزام طرف ثالث. وفي التدريب المدرسي تحتاج 959 يورو في الشهر (2026).</li>
        <li><b>موافقة الوكالة الفدرالية للعمل</b> في حالة التدريب في الشركة.</li>
      </ul>
      <p>وبفيزا التدريب يمكنك العمل حتى 20 ساعة في الأسبوع إضافية، بشرط ألا تكون مرتبطة بالتدريب نفسه.</p>
      ${REF('Make it in Germany — Visum zum Absolvieren einer Berufsausbildung','https://www.make-it-in-germany.com/de/visum-anerkennung/visaarten/berufsausbildung','2026-12-21')}
    </div>

    <div class="wk-box">
      <h2 class="h4">من أين تبحث</h2>
      <ul class="wk-ul">
        <li><a href="https://www.arbeitsagentur.de/bildung/ausbildung" target="_blank" rel="noopener">سوق التدريب لدى الوكالة الفدرالية للعمل</a>: أكبر قاعدة مقاعد تدريب.</li>
        <li><a href="https://www.make-it-in-germany.com/de/jobs" target="_blank" rel="noopener">Make it in Germany — عروض للمترشحين من خارج أوروبا</a>.</li>
        <li>مواقع الشركات مباشرة، خصوصاً في الحرف والبناء والتمريض والطبخ واللوجستيك.</li>
      </ul>
      <p class="small">الملف: سيرة ذاتية ورسالة تحفيزية بالألمانية. وإن لم يكن لديك، هذه الأداة المجانية تملؤها بالعربية وتخرج PDF بالألمانية: <a href="${CV}" target="_blank" rel="noopener">Bewerbung Sahla</a>.</p>
    </div>

    <div class="wk-warn">
      <h2 class="h4">قبل أن تدفع لأي جهة</h2>
      <p>السفارة الألمانية في الرباط تحذر بشكل صريح من الوسطاء الذين يدّعون أنهم يجلبون مواعيد أسرع، وتقول إنها لا تتعامل مع «وسطاء» ولا «مستشارين» ولا «وكالات». المواعيد والنماذج والمعلومات مجانية (ما عدا رسوم الهاتف)، وTLScontact تأخذ رسوم خدمة على الحجز، وتوفّر خدمات اختيارية بمال.</p>
      <p>والوكالة الفدرالية للعمل تقول إنه في التوظيف النزيه، <b>المشغّل</b> هو الذي يتحمل كلفة الوساطة، لا أنت.</p>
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
      <p class="lead" style="margin:0">لا توجد طريق واحدة. هناك أربع طرق رئيسية، وكل واحدة تطلب شيئاً مختلفاً. اقرأ شروط كل واحدة واختر على حسب ما لديك الآن.</p></div>

    <div class="wk-box">
      <h2 class="h4">1. Chancenkarte: تسافر وتبحث عن عمل من الداخل</h2>
      <p>بطاقة فرص العمل <bdi class="lat">(§ 20a AufenthG)</bdi> تتيح لك دخول ألمانيا بلا عقد، للبحث عن عمل أو عن تدريب. وتُمنح لسنة واحدة كحد أقصى <bdi class="lat">(Such-Chancenkarte)</bdi>.</p>
      <p><b>الشرط:</b> إما شهادة معترف بها في ألمانيا (مهنية أو جامعية)، وإما 6 نقاط على الأقل في نظام النقط. وفي الحالتين يجب أن تثبت أن معيشتك مضمونة مدة البقاء: الحساب المجمّد (Sperrkonto) عادة يتطلب <b>1.091 يورو في الشهر</b> لسنة 2026، أو التزام طرف ثالث.</p>
      <p class="small">هذه ليست شرطاً للدخول: إذا وجدت عقداً من بلدك، يمكنك الانتقال مباشرة إلى فيزا عمل أو فيزا تدريب. البطاقة فقط تمنحك وقتاً في ألمانيا للبحث ومقابلة المشغلين.</p>
      ${REF('Make it in Germany — Chancenkarte: الشروط ونظام النقط','https://www.make-it-in-germany.com/de/visum-anerkennung/chancenkarte/jobsuche','2026-12-21')}
      ${REF('الوكالة الفدرالية للعمل — شرح البطاقة (2026)','https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/newsletter-iss/02-2026/chancenkarte')}
    </div>

    <div class="wk-box">
      <h2 class="h4">2. فيزا التدريب: العقد أولاً، ثم الفيزا</h2>
      <p>إذا وجدت مقعد تدريب، فالطريق واضحة: عقد تدريب + ألمانية B1 + إثبات المعيشة + موافقة الوكالة الفدرالية للعمل. والتفاصيل كاملة في صفحة <a href="#/work/ausbildung">التدريب المهني</a>.</p>
      ${REF('Make it in Germany — Visum zur Berufsausbildung','https://www.make-it-in-germany.com/de/visum-anerkennung/visaarten/berufsausbildung','2026-12-21')}
    </div>

    <div class="wk-box">
      <h2 class="h4">3. عقد عمل مباشر من المغرب</h2>
      <p>إذا كان لديك مؤهل مهني أو جامعي، ولديك مشغّل ألماني يريد التعاقد معك، تنتقل إلى فيزا عمل للمؤهلين. والشرطان العمليان: أن تكون الشهادة معترفاً بها أو قابلة للاعتراف، وأن يكون المشغّل مسجلاً ويريد خوض المسطرة.</p>
      <p class="small">هذه الطريق تختارها قبل أن تسافر، وهذا يوفّر عليك مال الحساب المجمّد وسنة البحث. ولكنها تطلب صبراً: الاعتراف بالشهادة يأخذ وقتاً، والمواعيد تأخذ شهوراً.</p>
      ${REF('Make it in Germany — الاعتراف بالشهادات الأجنبية','https://www.make-it-in-germany.com/de/visum-anerkennung/anerkennung')}
    </div>

    <div class="wk-box">
      <h2 class="h4">4. الدراسة</h2>
      <p>الجامعة طريق أخرى، بشرط القبول وشهادة اللغة وإثبات التمويل. هذا القسم لا يغطيها بالتفصيل: المعلومات الرسمية عند <a href="https://www.daad.de/de/" target="_blank" rel="noopener">DAAD</a>.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">الاعتراف بالشهادة (Anerkennung)</h2>
      <p>قبل أن تفكر في الفيزا، اعرف هل شهادتك معترف بها في ألمانيا. أداتان رسميتان:</p>
      <ul class="wk-ul">
        <li><a href="https://anabin.kmk.org/" target="_blank" rel="noopener">anabin</a>: قاعدة بيانات الشهادات الأجنبية عند مؤتمر وزراء التعليم.</li>
        <li><a href="https://www.anerkennung-in-deutschland.de/html/de/" target="_blank" rel="noopener">anerkennung-in-deutschland.de</a>: المسطرة حسب المهنة والولاية.</li>
      </ul>
      <p>والمغرب من البلدان التي يتعامل معها BIBB مباشرة: في 2026 زار المغرب مع برنامج THAMM Plus التابع لـGIZ والتقى مع OFPPT وANAPEC ووزارة الإدماج الاقتصادي، لتوضيح مسارات الهجرة والاعتراف.</p>
      ${REF('BIBB — Marokko: Faire Migration durch Anerkennung der Qualifikation','https://www.bibb.de/de/218897.php','2026-02-24')}
    </div>

    <div class="wk-box">
      <h2 class="h4">السفارة في الرباط: المسطرة الرسمية</h2>
      <p>التأشيرة الوطنية (أكثر من 90 يوماً) تُطلب من سفارة ألمانيا في الرباط، والتسجيل والمواعيد تمر عبر مركز TLScontact في الرباط. السفارة تنصح ببدء التحضير حين تكون لديك خطة واضحة، لأن مدة الانتظار تختلف كثيراً حسب نوع الفيزا.</p>
      <p><b>تحذير السفارة نفسها:</b> هناك وسطاء يدّعون أنهم يجلبون مواعيد أسرع مقابل مال. السفارة تقول إنها لا تتعامل معهم، ولا يملكون وصولاً خاصاً إلى النظام. النماذج والمعلومات والمواعيد مجانية (ما عدا رسوم الهاتف)، وTLScontact تأخذ رسوم خدمة على الحجز، وتوفّر خدمات اختيارية بمال.</p>
      ${REF('سفارة ألمانيا بالرباط — التأشيرة الوطنية (D)','https://rabat.diplo.de/ma-de/service/visa/visa-national','2026-06-24')}
    </div>

    <div class="wk-warn">
      <h2 class="h4">ما الذي لا يوجد</h2>
      <ul class="wk-ul">
        <li>لا توجد «فيزا عمل مضمونة» تُشترى من وكالة. الفيزا تُمنح على أساس عقد وشروط، لا على أساس دفع مال.</li>
        <li>لا يوجد «عقد عمل» تدفع عليه قبل أن ترى الشركة. الوكالة الفدرالية للعمل تقول إن الكلفة على المشغّل، لا عليك.</li>
        <li>لا توجد طريق تنتظر فيها بلا مال: في كل الحالات يجب أن تثبت المعيشة.</li>
      </ul>
      ${REF('Make it in Germany — كيف تعرف الوكالة الجدية','https://www.make-it-in-germany.com/de/unternehmen/fachkraft-finden/vermittlungsagenturen-erkennen','2026-12-08')}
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
      <h1 class="h2">المشغلون: من يوظف، ومن أين</h1>
      <p class="lead" style="margin:0">لا توجد قائمة سحرية للشركات التي توظف المغاربة. هناك القطاعات التي فيها نقص حقيقي، وهناك القنوات الرسمية التي تعلن فيها الشركات، وهناك طريقة للتأكد من أن المشغّل حقيقي.</p></div>

    <div class="wk-box">
      <h2 class="h4">أين يوجد النقص فعلاً</h2>
      <p>آخر تحليل رسمي للنقص (سنة 2025، نشر في 02.09.2026): <b>157 مهنة</b> فيها نقص، مقابل 163 في السنة التي قبلها. الأكثر نقصاً: التمريض والصحة، البناء والحرف، الطباخون، سائقو الشاحنات، والمربّون. ونصف العروض المعلنة كانت في مهن فيها نقص.</p>
      <p>والتحليل نفسه يقول إن عدد الأجراء الأجانب تضاعف منذ 2014، وإنهم أصبحوا ضروريين في كثير من مهن النقص. ولكن في المقابل، بعض المهن خرجت من قائمة النقص في 2025، منها تطوير البرمجيات وبيع تقنية المعلومات والمعادن. أي أن القائمة تتحرك، لا ثابتة.</p>
      ${REF('الوكالة الفدرالية للعمل — Fachkräfteengpassanalyse 2025، بلاغ 32/2026','https://www.arbeitsagentur.de/presse/2026-32-fachkraefte-bleiben-knapp-zuwanderung-gewinnt-weiter-an-bedeutung','2026-09-02')}
    </div>

    <div class="wk-box">
      <h2 class="h4">القنوات الرسمية للتوظيف</h2>
      <ul class="wk-ul">
        <li><a href="https://www.make-it-in-germany.com/de/jobs" target="_blank" rel="noopener">Make it in Germany — عروض موجهة للأجانب</a>: بوابة الحكومة الألمانية للمؤهلين من خارج أوروبا.</li>
        <li><a href="https://www.arbeitsagentur.de/jobsuche/" target="_blank" rel="noopener">Jobbörse الوكالة الفدرالية للعمل</a>: أكبر قاعدة عروض في ألمانيا.</li>
        <li><a href="https://eures.europa.eu/index_de" target="_blank" rel="noopener">EURES</a>: الشبكة الأوروبية للتوظيف.</li>
        <li>الوكالة المركزية للوساطة الخارجية (ZAV) التابعة للوكالة الفدرالية للعمل هي الجهة التي تتوسط للمؤهلين من خارج أوروبا. في 2025 توسطت لـ365 شخصاً من المغرب.</li>
      </ul>
      <p class="small">ملاحظة مهمة: «Make it in Germany» يقول بوضوح إنه لا يقوم بأي وساطة، وإن أي وكالة تستعمل اسمه مقابل مال ليست تابعة له.</p>
      ${REF('Make it in Germany — Vermittlungsagenturen: Seriöse Anbieter erkennen','https://www.make-it-in-germany.com/de/unternehmen/fachkraft-finden/vermittlungsagenturen-erkennen','2026-12-08')}
    </div>

    <div class="wk-box">
      <h2 class="h4">صفحات توظيف شركات كبيرة</h2>
      <p>هذه صفحات التوظيف الرسمية لشركات ألمانية كبيرة، يمكنك البحث فيها مباشرة. لا نقول إنها توظف من المغرب أو تدفع الفيزا: كل شركة لها سياستها، وهذه الصفحات هي المصدر.</p>
      <div class="wk-firms">
        ${FIRMS.map(f=>`<a class="wk-firm" href="${f.u}" target="_blank" rel="noopener"><b>${esc(f.n)}</b><span>${esc(f.s)}</span></a>`).join('')}
      </div>
    </div>

    <div class="wk-box">
      <h2 class="h4">كيف تتأكد من أن المشغّل حقيقي</h2>
      <ul class="wk-ul">
        <li><b>البريد:</b> يجب أن يكون من نطاق الشركة، لا Gmail ولا Outlook باسم الشركة.</li>
        <li><b>الموقع:</b> انظر في الـImpressum (إلزامي في ألمانيا): فيه العنوان ورقم التسجيل والشخص المسؤول.</li>
        <li><b>المال:</b> لا يوجد مشغّل حقيقي يطلب منك الدفع على العقد أو على «التكوين» أو على «الملف». الوكالة الفدرالية للعمل تقول إن كلفة الوساطة على المشغّل.</li>
        <li><b>الوثائق:</b> لا ترسل صور جواز السفر ولا الحساب البنكي قبل أن يكون هناك عقد مكتوب ومقروء.</li>
        <li><b>المقابلة:</b> عادي أن تكون بالفيديو. ولكن إذا كان كل شيء بالرسائل وبلا اسم ولا منصب واضح، توقّف.</li>
      </ul>
      ${REF('الوكالة الفدرالية للعمل — Faire Migration: حقوقك في العمل','https://www.arbeitsagentur.de/arbeiten-in-deutschland/faire-migration')}
    </div>

    <div class="wk-box">
      <h2 class="h4">ماذا يكون في العقد</h2>
      <p>العقد الألماني يكون مكتوباً وفيه على الأقل: المنصب والمهام، الأجر (بروتو) وعدد الساعات في الأسبوع، مدة التجربة (Probezeit)، مدة الإشعار قبل الفسخ (Kündigungsfrist)، أيام العطلة، وإذا كان هناك اتفاق جماعي (Tarifvertrag). وإن لم تفهم بنداً، فمن حقك أن تسأل قبل أن توقّع.</p>
      <p class="small">وإذا كنت تحضّر الملف: <a href="${CV}" target="_blank" rel="noopener">Bewerbung Sahla</a> تملأ السيرة والرسالة بالعربية وتخرجهما بالألمانية، مجاناً وفي المتصفح.</p>
    </div>
  </div>`,{active:'work'});
}

/* ---------- 4. أحوال ألمانيا ---------- */
export async function workLeben(){
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · الأحوال</div>
      <h1 class="h2">أحوال العمل والحياة</h1>
      <p class="lead" style="margin:0">كم تتقاضى، وما يُخصم، وكم الوقت في الأسبوع، وكم العطلة، وكم السكن. كل رقم معه مصدره، وكل رقم يتغير بالسنة التي يتعلق بها.</p></div>

    <div class="wk-box">
      <h2 class="h4">الأجر الأدنى</h2>
      <p>الحد الأدنى القانوني للأجر: <b>14,60 يورو في الساعة</b> من 1 يناير 2027، وكان <b>13,90 يورو</b> من 1 يناير 2026. هذه زيادة إجمالية بـ13,88% على مرحلتين.</p>
      ${REF('وزارة العمل والشؤون الاجتماعية (BMAS)','https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2025/mindestlohn-steigt-zum-ersten-januar-2026.html','2025-10-29')}
      ${REF('BMAS، بيان 29.12.2026: 14,60 يورو من 1 يناير 2027','https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/mindestlohn-steigt-zum-ersten-januar-2027.html')}
    </div>

    <div class="wk-box">
      <h2 class="h4">بروتو ونيتو: ما الذي يُخصم</h2>
      <p>من الأجر البروتو يُخصم التأمين الاجتماعي والضريبة. نسب 2026:</p>
      <div class="wk-table">
        <div><span>التأمين الصحي (Krankenversicherung)</span><b dir="ltr">14,6% + 2,9%</b></div>
        <div><span>التأمين على التقاعد (Rentenversicherung)</span><b dir="ltr">18,6%</b></div>
        <div><span>التأمين على البطالة (Arbeitslosenversicherung)</span><b dir="ltr">2,6%</b></div>
        <div><span>تأمين الرعاية (Pflegeversicherung)</span><b dir="ltr">3,6%</b></div>
      </div>
      <p class="small">هذه النسب الإجمالية: النصف على المشغّل والنصف عليك (في التأمين الصحي، 2,9% هي متوسط المساهمة الإضافية للصناديق، وكل صندوق يحدد نسبته). وبلا أطفال تزيد 0,6% على تأمين الرعاية، وتلك كاملة عليك. وبالحساب، حصتك من هذه الاقتطاعات تقرب من 21% من الأجر البروتو.</p>
      <p>الضريبة على الدخل تبدأ فوق حد معفى: <b>12.348 يورو</b> في السنة لسنة 2026. وفوق ذلك تُحسب على الشريحة. وكثير من الأسر تأخذ <b>259 يورو</b> في الشهر لكل طفل (Kindergeld) في 2026.</p>
      ${REF('lohn-info — نسب التأمين الاجتماعي 2026','https://www.lohn-info.de/sozialversicherungsbeitraege2026.html')}
      ${REF('وزارة المالية (BMF) — التغييرات الضريبية 2026','https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/das-aendert-sich-2026.html','2025-12-30')}
      <p class="small">لمعرفة نيتو راتبك بالضبط، استعمل الحاسبة الرسمية لوزارة المالية: <a href="https://www.bmf-steuerrechner.de/" target="_blank" rel="noopener">bmf-steuerrechner.de</a>.</p>
    </div>

    <div class="wk-box">
      <h2 class="h4">الوقت والعطلة والتجربة</h2>
      <ul class="wk-ul">
        <li><b>ساعات العمل:</b> النهار لا يتعدى 8 ساعات، ويمكن أن يصل 10 بشرط أن يكون المعدل 8 ساعات في النهار على 6 شهور أو 24 أسبوعاً. <span class="wk-inline-src"><bdi class="lat">ArbZG § 3</bdi></span></li>
        <li><b>العطلة السنوية:</b> 24 يوماً في السنة على الأقل، أي 4 أسابيع على أساس 6 أيام في الأسبوع. وكثير من العقود تعطي أكثر. <span class="wk-inline-src"><bdi class="lat">BUrlG § 3</bdi></span></li>
        <li><b>مدة التجربة:</b> 6 شهور كحد أقصى، وفيها الإشعار أسبوعان. <span class="wk-inline-src"><bdi class="lat">BGB § 622 (3)</bdi></span></li>
        <li><b>الإشعار العادي:</b> 4 أسابيع. ويطول مع الأقدمية إذا كان الفسخ من المشغّل. <span class="wk-inline-src"><bdi class="lat">BGB § 622 (1)</bdi></span></li>
      </ul>
      ${REF('\u2066ArbZG § 3\u2069 — قانون ساعات العمل','https://www.gesetze-im-internet.de/arbzg/__3.html')}
      ${REF('\u2066BUrlG § 3\u2069 — قانون العطلة','https://www.gesetze-im-internet.de/burlg/__3.html')}
      ${REF('\u2066BGB § 622\u2069 — مدة الإشعار','https://www.gesetze-im-internet.de/bgb/__622.html')}
    </div>

    <div class="wk-box">
      <h2 class="h4">السكن</h2>
      <p>في التعداد الرسمي 2022، كان متوسط الإيجار الصافي (Nettokaltmiete) <b>7,28 يورو للمتر المربع</b> على المستوى الوطني. هذا متوسط وطني يخلط المدن الصغيرة والكبيرة: في برلين وميونيخ وفرانكفورت تصل الأثمنة كثيراً فوق هذا الرقم، وفي المدن الصغيرة تنزل تحته.</p>
      <p class="small">أي: الرقم الوطني لا يكفي للتخطيط. قبل أن تقبل عقداً، انظر في أثمنة الكراء في المدينة التي فيها العمل (مواقع الكراء المحلية، أو Mietspiegel البلدية). وفي الحساب زد الكهرباء والتدفئة والتأمين.</p>
      ${REF('تعداد 2022 — متوسط الإيجار الصافي (عرض في tagesschau)','https://www.tagesschau.de/inland/zensus-miete-heizen-100.html','2024-06-25')}
    </div>

    <div class="wk-box">
      <h2 class="h4">اللغة: كم تحتاج</h2>
      <p><b>للتدريب المهني:</b> B1 في المستوى العام، إلا إذا شهد المشغّل بأن اللغة كافية.</p>
      <p><b>للمهن المؤهلة مثل التمريض:</b> الرخصة المهنية تطلب شهادة <b>B2</b>. في بافاريا مثلاً، Landesamt für Pflege يطلب شهادة B2 من الإطار الأوروبي لمنح الرخصة، ولا يطلب حالياً امتحان لغة مهنية منفصلاً.</p>
      ${REF('Bayerisches Landesamt für Pflege — أي مستوى لغة خاص للرخصة','https://www.lfp.bayern.de/faq-items/welche-deutschkenntnisse-muss-ich-nachweisen/','2023-06-28')}
      ${REF('Make it in Germany — شرط B1 لفيزا التدريب','https://www.make-it-in-germany.com/de/visum-anerkennung/visaarten/berufsausbildung','2026-12-21')}
    </div>

    <div class="wk-warn">
      <h2 class="h4">أمور لا توجد</h2>
      <ul class="wk-ul">
        <li>لا يوجد سكن مجاني مع العمل. وإن وُجد، يكون مذكوراً في العقد، وتدفع عليه أو يُخصم.</li>
        <li>لا يوجد ضمان بالعمل بعد التدريب. النسب تقول إن الغالبية يبقون، لا الكل.</li>
        <li>لا توجد أجرة بلا اقتطاعات: النيتو يكون أقل من البروتو، دائماً.</li>
      </ul>
    </div>
  </div>`,{active:'work'});
}

/* ---------- 5. آراء الزوار ----------
   الموقع ثابت (GitHub Pages)، لا يوجد سيرفر يستقبل الآراء. لذلك الرأي
   يُسجل في جهاز الزائر وحده، والصفحة تقول هذا بالصراحة فوق الاستمارة.
   لا يوجد زر يرسل الرأي إلى جهة بعينها: زر النسخ يأخذ فقط ما كتبه الزائر،
   وهو من يقرر أين يرسله. */
const RV=()=>{if(!Array.isArray(store.s.workReviews))store.s.workReviews=[];return store.s.workReviews;};
const rvList=()=>{
  const a=RV();
  if(!a.length)return `<p class="small wk-empty">لا يوجد لديك أي رأي مسجل في جهازك.</p>`;
  return a.map(r=>`<article class="wk-rev">
    <div class="wk-rev-head"><b>${esc(r.name||'بلا اسم')}</b>${r.city?`<span>· ${esc(r.city)}</span>`:''}${r.stage?`<span class="wk-tag">${esc(r.stage)}</span>`:''}
      <button class="wk-del" data-del="${esc(r.id)}" aria-label="حذف الرأي" title="حذف">×</button></div>
    <p>${esc(r.text)}</p>
    <div class="wk-src">محفوظ في الجهاز · ${fmtDate((r.at||'').slice(0,10))}</div>
  </article>`).join('');
};
const rvText=a=>a.map(r=>`${r.name||'بلا اسم'}${r.city?' ('+r.city+')':''}${r.stage?' — '+r.stage:''}: ${r.text}`).join('\n\n');

export async function workAraa2(){
  const html=shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">العمل وألمانيا · الآراء</div>
      <h1 class="h2">اكتب رأيك</h1>
      <p class="lead" style="margin:0">تجربتك في المسار إلى ألمانيا تفيد من يأتي بعدك: كم أخذ الوقت، وما الصعب، وما كان صحيحاً وما كان خاطئاً.</p></div>

    <div class="wk-note">
      <b>قبل أن تكتب:</b> هذا الموقع ثابت، لا سيرفر له. الرأي الذي تكتبه <b>يُسجل في جهازك فقط</b>، ولا يراه أحد آخر، ولا نحن. لا يوجد نشر تلقائي، ولا ندّعي أنه موجود.
      <br>وإذا أردت مشاركته، انسخه وأرسله حيث تريد: لصاحبك، لمجموعة، أو لأي جهة. ولا نضيف عليه لا عنواناً ولا رقماً.
    </div>

    <form class="wk-form" id="wk-rev-form" novalidate>
      <div class="wk-row">
        <label>الاسم (اختياري)<input name="name" type="text" maxlength="40" autocomplete="name" placeholder="مثلاً: ياسين"></label>
        <label>المدينة<input name="city" type="text" maxlength="40" placeholder="مثلاً: مكناس"></label>
      </div>
      <label>أين وصلت؟
        <select name="stage">
          <option value="">اختار</option>
          <option>أحضّر اللغة</option>
          <option>أبحث عن تدريب</option>
          <option>لدي عقد وأنتظر الفيزا</option>
          <option>وصلت وبدأت</option>
          <option>رجعت من ألمانيا</option>
        </select>
      </label>
      <label>الرأي<textarea name="text" rows="5" maxlength="1200" required placeholder="ما الذي أفادك، وما تمنيت معرفته قبل، وما تنصح به من يأتي بعدك."></textarea></label>
      <div class="wk-actions">
        <button class="btn btn-navy" type="submit">سجّل الرأي في الجهاز</button>
        <button class="btn btn-ghost" type="button" id="wk-rev-copy">انسخ الرأي</button>
      </div>
      <p class="tiny">النسخ يأخذ فقط ما كتبته. لا نضيف عنواناً ولا رقماً من عندنا، ولا يُرسل شيء تلقائياً.</p>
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
      if(text.length<10){toast('اكتب رأياً أطول قليلاً');return;}
      RV().unshift({id:Math.random().toString(36).slice(2,9),name:String(f.get('name')||'').trim().slice(0,40),city:String(f.get('city')||'').trim().slice(0,40),stage:String(f.get('stage')||''),text:text.slice(0,1200),at:new Date().toISOString()});
      store.save();sync();form.reset();
      toast('سُجل في جهازك، ولا يراه أحد آخر');
    });
    if(list)list.addEventListener('click',ev=>{
      const b=ev.target.closest('[data-del]');if(!b)return;
      const i=RV().findIndex(r=>r.id===b.dataset.del);
      if(i>=0){RV().splice(i,1);store.save();sync();toast('حذف');}
    });
    const cp=el.querySelector('#wk-rev-copy');
    if(cp)cp.addEventListener('click',async()=>{
      const f=form?new FormData(form):null;
      const draft=f?String(f.get('text')||'').trim():'';
      const parts=[];
      if(draft)parts.push(`${String(f.get('name')||'').trim()||'بلا اسم'}${String(f.get('city')||'').trim()?' ('+String(f.get('city')||'').trim()+')':''}${String(f.get('stage')||'')?' — '+String(f.get('stage')||''):''}: ${draft}`);
      const saved=rvText(RV());
      if(saved)parts.push(saved);
      const txt=parts.join('\n\n')||'سلام، أريد أن أكتب رأياً على قسم العمل وألمانيا.';
      try{await navigator.clipboard.writeText(txt);toast('نُسخ. أرسله حيث تريد.');}
      catch(e){
        const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();
        try{document.execCommand('copy');toast('نُسخ. أرسله حيث تريد.');}catch(e2){toast('لم نتمكن من النسخ، حدد النص بيدك');}
        ta.remove();
      }
    });
    return ()=>{};
  }};
}
