/* DeutschSahla — «المزيد»: everything that is not one of the four sections in the
   bottom bar, on one page of thumb-sized rows. The bar stays five targets wide
   so no label has to wrap on a 320 screen. */
import {ICON,esc} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {iconImg,iconArt} from '../iconart.js';

const GROUPS=[
  {title:'المفردات والقراءة',items:[
    {href:'#/dict',label:'القاموس',icon:'dict',note:'كل كلمة بالنطق، مع المستوى والجمع'},
    {href:'#/read',label:'القراءة',icon:'book',note:'نصوص الموقع فقرة فقرة، والترجمة عند الحاجة'},
    {href:'#/write',label:'الكتابة',icon:'pen',note:'مهام Schreiben، مسودة محفوظة، ونموذج للمقارنة'}
  ]},
  {title:'السمع والنطق',items:[
    {href:'#/listen',label:'مختبر السمع',icon:'ear',note:'إملاء واختيار المعنى على الصوت'},
    {href:'#/speak',label:'النطق',icon:'mic',note:'تسجيل وإعادة سماع، بلا حكم آلي'}
  ]},
  {title:'المحتوى',items:[
    {href:'#/stories',label:'قصص',icon:'book',note:'قصص قصيرة بالألمانية مع الترجمة'},
    {href:'#/play',label:'الألعاب',icon:'target',note:'مطابقة، ترتيب، سرعة، وسمع'}
  ]},
  {title:'حسابك وتقدمك',items:[
    {href:'#/me',label:'لوحة التحكم',icon:'chart',note:'النقاط، الأيام، المهارات، والشهادة'},
    {href:'#/plan',label:'خطة الدراسة',icon:'target',note:'تقسيم الدروس على وقتك'},
    {href:'#/placement',label:'اختبار المستوى',icon:'exam',note:'من أين تبدأ'}
  ]},
  {title:'العمل وألمانيا',items:[
    {href:'#/work',label:'قسم العمل وألمانيا',icon:'target',note:'أخبار سوق العمل والتدريب، وقصص حقيقية بمصادرها'},
    {href:'#/work/ausbildung',label:'التدريب المهني',icon:'book',note:'Ausbildung: الشروط، الأجر، والفيزا'},
    {href:'#/work/wege',label:'طرق الوصول',icon:'exam',note:'فيزا التدريب، Chancenkarte، والاعتراف بالشهادة'},
    {href:'#/work/firmen',label:'المشغلون',icon:'chart',note:'من كيوظف، والقنوات الرسمية'},
    {href:'#/work/leben',label:'أحوال ألمانيا',icon:'home',note:'الأجر، الاقتطاعات، السكن، والعطلة'},
    {href:'#/work/araa2',label:'آراء الزوار',icon:'pen',note:'اكتب تجربتك، محفوظة عندك وحدك'}
  ]},
  {title:'عن المنصة',items:[
    {href:'#/contact',label:'تواصل مع المطوّر',icon:'pen',note:'رأيك في الموقع، أو خطأ، أو اقتراح — يصل إلى من يبنيه'},
    {href:'#/premium',label:'DeutschSahla Premium',icon:'star',note:'المسار الكامل A1–C1 والتمارين والصوت'},
    {href:'#/download',label:'ثبّت التطبيق',icon:'download',note:'أيقونة على الشاشة الرئيسية، وتفتح بلا إنترنت لما فتحته'},
    {href:'#/sources',label:'المصادر والتراخيص',icon:'book',note:'ما استعملناه كمرجع ورخصة كل عنصر'}
  ]}
];

export async function morePage(){
  const site=await D.site();
  return shell(`<div class="page page-narrow">
    <div class="page-head"><div class="kicker">المزيد</div><h1 class="h2">كل ما على المنصة</h1>
      <p class="lead" style="margin:0">الشريط السفلي يحمل أربعة أقسام و«المزيد». وكل ما ليس فيه تجده هنا، بمجموعة واحدة واضحة.</p></div>
    ${GROUPS.map(g=>`<div class="more-group">
      <div class="more-title">${esc(g.title)}</div>
      <div class="more-grid">
        ${g.items.map(it=>`<a class="more-item" href="${it.href}">
          <span class="more-ic${iconArt(it.href)?" has-art":""}">${iconImg(it.href)||ICON[it.icon]||ICON.more}</span>
          <span class="more-tx"><b>${esc(it.label)}</b><span>${esc(it.note)}</span></span>
          <span class="more-go">${ICON.arrow}</span>
        </a>`).join('')}
      </div>
    </div>`).join('')}
    <p class="tiny" style="margin-top:var(--sp-5)">لا حساب ولا تسجيل: تقدمك محفوظ في هذا المتصفح وحده. وإن أردت التواصل: <a href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener">واتساب</a>.</p>
  </div>`,{active:'more'});
}
