/* DeutschSahla — per-view head metadata
   The app is one hash-routed page, so a view cannot have its own URL for a crawler.
   What this module does is keep the tab, the bookmark, the shared link and the card honest:
   every view sets its own title, description, canonical and Open Graph / Twitter tags.
   The URLs a crawler can index are the generated pages in /learn/ and /exam/ (see build/seo_pages.py).
*/
import * as D from './data.js';
import {arN} from './core.js';

const SITE = 'https://moussamenhou.github.io/deutschsahla/';
const HOME = SITE;

const LEVEL_TEXT = {
  a1: {
    title: 'A1: البداية — دروس الألمانية للمبتدئين بالعربية',
    desc: 'مستوى A1 كامل بالعربية: التحيات والتعريف بالنفس، الأرقام والوقت، التسوق، السكن، والماضي القريب — مفردات بالنطق الألماني، قواعد مشروحة، وحوارات.'
  },
  a2: {
    title: 'A2: الاستقلال — الألمانية للحياة اليومية والإدارة',
    desc: 'مستوى A2 بالعربية: الخدمة والإدارة، الصحة، السفر، والعمل — دروس مكتوبة بتمارين وتصحيح فوري، ومنهج قريب من telc A2.'
  },
  b1: {
    title: 'B1: الثقة — تحضير telc B1 والرأي والحجة',
    desc: 'مستوى B1 بالعربية: تعبّر عن رأيك وتحتج به، وتتدرّب على مواضيع telc B1 Sprechen (Teil 2 وTeil 3) بتمارين وحوارات مسجّلة.'
  },
  'fr-a1': {
    title: 'الفرنسية A1: البداية — أول 20 درس بالعربية',
    desc: 'مستوى الفرنسية A1 بالعربية: التحيات، الأرقام والحروف، الأدوات والجنس، être و avoir، أفعال -er، النفي والسؤال، الوقت، العائلة، الطعام، الاتجاهات، والتسوق — بمفردات بالنطق الفرنسي وقواعد مشروحة وتمارين.'
  },
  b2: {
    title: 'B2: الإتقان — تحضير telc B2 والنقاش المتقدم',
    desc: 'مستوى B2 بالعربية: النقاش المتقدم، العمل في ألمانيا، والأسلوب — دروس مكتوبة وامتحانات telc B2 تجريبية بمؤقت.'
  }
};

const OTHER = {
  road: {
    title: 'الطريق إلى ألمانيا، من أول درس حتى الخدمة',
    desc: 'خمس مراحل: تعلّم الألمانية، أثبت المستوى، ابنِ الملف، تحضّر المقابلة، وتوصل وتخدم. كل مرحلة بمعناها، وكل شرط بمصدره الرسمي وتاريخ تحققه.'
  },
  work: {
    title: 'العمل وألمانيا — أخبار سوق العمل والتدريب بمصادرها',
    desc: 'قسم عن العمل في ألمانيا: أخبار سوق التدريب بمصادرها وتواريخها، قصص حقيقية، مسارات الوصول، المشغلون، وأحوال العمل والأجر.'
  },
  workausbildung: {
    title: 'التدريب المهني في ألمانيا (Ausbildung) — الشروط والفيزا والأجر',
    desc: 'كيف يعمل التدريب المزدوج، أرقام سوق التدريب 2026، متوسط الأجر، وشروط فيزا التدريب § 16a: B1 وإثبات المعيشة وموافقة الوكالة الفدرالية للعمل.'
  },
  workwege: {
    title: 'طرق الوصول لألمانيا — Chancenkarte وفيزا التدريب والاعتراف',
    desc: 'أربع طرق للوصول: بطاقة الفرص، فيزا التدريب، عقد خدمة مباشر، والدراسة. مع شروط كل واحدة ومصادرها الرسمية.'
  },
  workfirmen: {
    title: 'المشغلون في ألمانيا — القطاعات التي فيها نقص والقنوات الرسمية',
    desc: 'مهن النقص حسب الوكالة الفدرالية للعمل، القنوات الرسمية للتوظيف، وكيف تتأكد من أن المشغّل حقيقي قبل أن ترسل وثائقه.'
  },
  workleben: {
    title: 'أحوال العمل في ألمانيا — الأجر والاقتطاعات والعطلة والسكن',
    desc: 'الحد الأدنى للأجر 2026، نسب التأمين الاجتماعي، ساعات العمل والعطلة والتجربة، ومتوسط الإيجار، كل رقم بمصدره.'
  },
  workaraa2: {
    title: 'آراء الزوار — اكتب تجربتك في المسار لألمانيا',
    desc: 'اكتب رأيك على قسم العمل وألمانيا. الرأي يُسجل في جهازك وحده، والموقع يقول هذا بالصراحة.'
  },
  dict: {
    title: 'قاموس ألماني عربي بالنطق — كلمات الدروس كاملة',
    desc: 'قاموس ألماني عربي من داخل الدروس: الكلمة، الجمع، مثال ألماني وترجمته، والنطق الصوتي — بحث سريع ويعمل بلا إنترنت.'
  },
  cards: {
    title: 'بطاقات المفردات — مراجعة متباعدة للألمانية',
    desc: 'راجع مفرداتك الألمانية ببطاقات ومراجعة متباعدة: الكلمات التي تخطئ فيها تعود إليك في أقرب وقت.'
  },
  cardsFr: {
    title: 'بطاقات المفردات — مراجعة متباعدة للفرنسية',
    desc: 'راجع مفرداتك الفرنسية ببطاقات ومراجعة متباعدة: الكلمات التي تخطئ فيها تعود إليك في أقرب وقت.'
  },
  exam: {
    title: 'امتحانات telc تجريبية A1 A2 B1 B2 C1 بمؤقت',
    desc: 'خمسة نماذج امتحان telc بمؤقت وتصحيح مع شرح: Hören، Lesen، Schreiben، Sprechen — بنفس بنية الامتحان الرسمية (الأجزاء، الوقت، النقط، ومعدل النجاح).'
  },
  stories: {
    /* the count in the title comes from data/stories.json in storiesView() below, never from here */
    title: 'قصص قصيرة بالألمانية',
    desc: 'قصص أصلية بالألمانية بترجمة عربية ومفردات ونص كامل: استمع، تابع الترجمة، وتعلّم الكلمات الجديدة من السياق.'
  },
  trainer: {
    title: 'تدريب على جزء واحد من الامتحان — تدريب قصير بتصحيح فوري',
    desc: 'تدرّب على جزء واحد من الامتحان (سمع، قراءة، قواعد، كتابة، محادثة) بتدريب قصير من 5 إلى 10 أسئلة، بتصحيح فوري وسبب الجواب ودرجة الجزء.'
  },
  play: {
    title: 'ألعاب المفردات — مطابقة، سمع، ترتيب الجملة، der/die/das',
    desc: 'أربع جولات قصيرة تعمل على محتوى الدروس: مطابقة الكلمات، سمع واختيار، ترتيب الجملة، و der/die/das بسرعة — بنقاط وأفضل نتيجة.'
  },
  playFr: {
    title: 'ألعاب المفردات الفرنسية — مطابقة، سمع، ترتيب الجملة، un/une',
    desc: 'أربع جولات قصيرة على المفردات الفرنسية: مطابقة الكلمات، سمع واختيار، ترتيب الجملة، و un/une بسرعة — بنقاط وأفضل نتيجة.'
  },
  listen: {
    title: 'مختبر السمع — إملاء واختيار المعنى على الصوت المسجل',
    desc: 'جلسة سمع من 10 عناصر على الصوت المسجل: اكتب ما سمعت أو اختر المعنى، وشاهد كل كلمة فاتتك — مع التحكم في السرعة والتكرار.'
  },
  listenFr: {
    title: 'مختبر السمع — إملاء واختيار المعنى على الصوت الفرنسي',
    desc: 'جلسة سمع بالفرنسية من 10 عناصر: اكتب ما سمعت أو اختر المعنى، وشاهد كل كلمة فاتتك — مع التحكم في السرعة والتكرار.'
  },
  check: {
    title: 'تقييم A1 · الإنجليزية — 24 عنصر على أربع مهارات',
    desc: 'تقييم قصير للإنجليزية A1: سمع، قراءة، قواعد ومفردات، كتابة ومحادثة — بتصحيح فوري ودرجة لكل مهارة.'
  },
  learn: {
    title: 'المسار الكامل: دروس الألمانية من A1 إلى C1',
    desc: 'المسار كامل من A1 إلى C1: وحدات مرتبة، كل درس فيه مفردات وقاعدة وحوار وتمارين تصحح نفسها.'
  },
  speak: { title: 'تمرين النطق — سجّل صوتك وقارن مع الألماني', desc: 'استمع إلى الجملة بصوت ألماني، أعدها بالميكروفون، وشاهد كل كلمة نطقتها وكل كلمة فاتتك — والتسجيل لا يخرج من جهازك.' },
  watch: {
    title: 'شاهد فيلماً واضغط على الكلمات — الألمانية بالعربية',
    desc: 'شاهد الأفلام الألمانية في DeutschSahla واضغط على أي كلمة في السطر: المعنى بالعربية، النطق، وتُضاف الكلمة إلى البطاقات مع الجملة التي وردت فيها.'
  },
  me: { title: 'تقدّمي — النقاط والأيام والشارات', desc: 'تقدمك في DeutschSahla: النقاط، الأيام المتتالية، الدروس المكتملة، والشارات.' },
  plan: { title: 'خطة التعلّم — وقتك اليومي حتى الامتحان', desc: 'خطة تعلّم تناسب وقتك: كم دقيقة في اليوم، وأي درس اليوم، حتى تاريخ الامتحان.' },
  placement: { title: 'اختبار تحديد المستوى — من A1 إلى C1', desc: 'اختبار قصير يحدد المستوى الذي تبدأ منه في الألمانية: من A1 إلى C1.' },
  placementEn: { title: 'اختبار تحديد المستوى — الإنجليزية من A1 إلى B1', desc: 'اختبار قصير يحدد المستوى الذي تبدأ منه في الإنجليزية: من A1 إلى B1.' },
  placementFr: { title: 'اختبار تحديد المستوى — الفرنسية A1', desc: 'اختبار قصير يحدد إن كنت تبدأ من A1 أم من منتصفه: 12 سؤالاً من A1 إلى A1+.' },
  learnFr: { title: 'مسار الفرنسية A1 — 20 درس بالعربية', desc: 'مسار الفرنسية A1 كامل بالعربية: 20 درساً في 10 وحدات، مفردات بالنطق الفرنسي، قواعد مشروحة، حوارات، وتمارين تصحح نفسها.' },
  premium: { title: 'الدعم والشكر — ادعم DeutschSahla', desc: 'الدعم اختياري: مبالغ مقترحة 50 و100 و200 درهم أو مبلغ آخر، والاتفاق في واتساب. الموقع كله مفتوح بلا مقابل.' },
  cert: { title: 'شهادة إتمام', desc: 'شهادة إتمام المستوى من DeutschSahla.' },
  sources: { title: 'المصادر والتراخيص', desc: 'المصادر والتراخيص: ما استعملناه كمرجع، ورخصة كل عنصر.' },
  contact: { title: 'تواصل مع المطوّر — رأيك في الموقع', desc: 'اكتب إلى من يبني DeutschSahla: خطأ في درس، اقتراح، أو رأيك في الموقع. بلا حساب، والرسالة تُفتح في واتساب جاهزة، وقناة الموقع على واتساب بجانبها.' }
};

function setTag(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(selector.startsWith('link') ? 'link' : 'meta');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
}

function apply({ title, desc, url }) {
  document.title = title;
  setTag('meta[name="description"]', { name: 'description', content: desc });
  setTag('link[rel="canonical"]', { rel: 'canonical', href: url });
  setTag('meta[property="og:title"]', { property: 'og:title', content: title });
  setTag('meta[property="og:description"]', { property: 'og:description', content: desc });
  setTag('meta[property="og:url"]', { property: 'og:url', content: url });
  setTag('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
  setTag('meta[name="twitter:description"]', { name: 'twitter:description', content: desc });
}

function levelLine(lv) {
  if (!lv) return '';
  return ` ${lv.readyLessons || lv.lessons} ${arN(lv.readyLessons || lv.lessons,'lesson')} ف${lv.modules} ${arN(lv.modules,'module')}.`;
}

async function levelView(id) {
  const text = LEVEL_TEXT[id];
  if (!text) return null;
  let lv = null;
  try {
    const c = await D.course();
    lv = c.levels.find(x => x.id === id) || null;
  } catch (e) {}
  return {
    title: text.title + (lv && !text.title.startsWith(lv.name) ? ' — ' + lv.name : '') + ' | DeutschSahla',
    desc: text.desc + levelLine(lv),
    url: SITE + 'learn/' + id + '/'
  };
}

async function storiesView() {
  let n = 0;
  try { const d = await D.stories(); n = (d.films || []).length; } catch (e) {}
  const count = n ? n + ' قصة' : 'قصص';
  return {
    title: 'قصص قصيرة بالألمانية — ' + count + ' A2 إلى B1 | DeutschSahla',
    desc: (n ? n + ' قصص أصلية' : 'قصص أصلية') + ' بالألمانية بترجمة عربية ومفردات ونص كامل: اسمع، تابع الترجمة، وتعلم الكلمات الجديدة من السياق.',
    url: SITE + 'stories/'
  };
}

async function watchView(id) {
  let t = '', de = '';
  try {
    const d = await D.stories();
    const f = (d.films || []).find(x => x.id === id);
    if (f) { t = f.title_ar; de = f.title_de; }
  } catch (e) {}
  return {
    title: (t ? t + ' — ' : '') + 'شاهد الأفلام وتصفّح الكلمات في الألمانية | DeutschSahla',
    desc: (t ? t + ' (' + de + '): ' : '') + 'شاهد الفيلم الألماني واضغط على أي كلمة في السطر: المعنى بالعربية، النطق، وتُضاف الكلمة إلى البطاقات مع الجملة التي وردت فيها.',
    url: SITE + 'stories/'
  };
}

async function lessonView(id) {
  /* the lesson id carries the language: en-a1-… is English, a1-… is German */
  const en = /^en-/.test(id || '');
  const fr = /^fr-/.test(id || '');
  let title = '', level = '';
  try {
    const c = await D.course();
    for (const m of c.modules) {
      const l = (m.lessons || []).find(x => x.id === id);
      if (l) { title = l.title; level = String(m.level || '').replace(/^(en|fr)-/i, '').toUpperCase(); break; }
    }
  } catch (e) {}
  const kind = en ? 'درس إنجليزية' : fr ? 'درس فرنسية' : 'درس ألمانية';
  const lv = level || '';
  return {
    title: (title || kind) + ' — ' + kind + ' ' + lv + ' | DeutschSahla',
    desc: title + ': مفردات، قاعدة، حوار بالصوت ' + (en ? 'الإنجليزي' : fr ? 'الفرنسي' : 'الألماني') + '، وتمارين تصحح نفسها — من دروس DeutschSahla بالعربية.',
    url: HOME
  };
}

function examView(id) {
  return {
    title: 'نموذج على شكل telc بمؤقت | DeutschSahla',
    desc: 'نموذج على شكل telc بمؤقت وتصحيح مع شرح: Hören، Lesen، Schreiben، Sprechen — بنفس بنية الامتحان الرسمية.',
    url: SITE + 'exam/'
  };
}

/* Each site's tab title and shared card must name that site's language. The copy below is
   the same promise in each language's own words; anything not listed falls through to the
   shared text, which is already language-neutral. */
const SITE_ROUTE_TEXT = {
  en: {
    '/learn': ['مسار الإنجليزية الكامل — من A1 إلى B1',
               'مسار الإنجليزية من A1 إلى B1: وحدات مرتبة، وكل درس فيه مفردات وقاعدة وحوار وتمارين تصحح نفسها.'],
    '/dict': ['قاموس إنجليزي عربي بالنطق — كلمات الدروس',
              'قاموس إنجليزي عربي من داخل الدروس: الكلمة، والجمع، ومثال إنجليزي وترجمته، والنطق الصوتي — بحث سريع ويعمل بلا إنترنت.'],
    '/cards': ['بطاقات المفردات — مراجعة متباعدة للإنجليزية',
               'راجع مفرداتك الإنجليزية ببطاقات ومراجعة متباعدة: الكلمات التي تخطئ فيها تعود إليك في أقرب وقت.'],
    '/play': ['ألعاب المفردات الإنجليزية — مطابقة، سمع، ترتيب الجملة',
              'أربع جولات قصيرة على مفردات الإنجليزية: مطابقة الكلمات، وسمع واختيار، وترتيب الجملة — بنقاط وأفضل نتيجة.'],
    '/listen': ['مختبر السمع — إملاء واختيار المعنى على الصوت الإنجليزي',
                'جلسة سمع بالإنجليزية من 10 عناصر: اكتب ما سمعت أو اختر المعنى، وشاهد كل كلمة فاتتك — مع التحكم في السرعة والتكرار.'],
    '/stories': ['قصص قصيرة — الإنجليزية بالعربية',
                 'قصص بترجمة عربية ومفردات ونص كامل: استمع، تابع الترجمة، وتعلّم الكلمات الجديدة من السياق.'],
    '/trainer': ['تدريب على جزء واحد من التقييم — تدريب قصير بتصحيح فوري',
                 'تدرّب على جزء واحد من التقييم (سمع، قراءة، قواعد، كتابة، محادثة) بتدريب قصير من 5 إلى 10 أسئلة، بتصحيح فوري وسبب الجواب.'],
    '/watch': ['شاهد فيلماً واضغط على الكلمات — الإنجليزية بالعربية',
               'شاهد الأفلام واضغط على أي كلمة في السطر: المعنى بالعربية، والنطق، والكلمة تُضاف إلى البطاقات مع الجملة التي وردت فيها.']
  },
  fr: {
    '/learn': ['مسار الفرنسية A1 — 20 درساً بالعربية',
               'مسار الفرنسية A1 كامل بالعربية: 20 درساً في 10 وحدات، بمفردات بالنطق الفرنسي، وقواعد مشروحة، وحوارات، وتمارين تصحح نفسها.'],
    '/dict': ['قاموس فرنسي عربي بالنطق — كلمات الدروس',
              'قاموس فرنسي عربي من داخل الدروس: الكلمة، وجنسها، والجمع، ومثال فرنسي وترجمته، والنطق الصوتي — بحث سريع ويعمل بلا إنترنت.'],
    '/cards': ['بطاقات المفردات — مراجعة متباعدة للفرنسية',
               'راجع مفرداتك الفرنسية ببطاقات ومراجعة متباعدة: الكلمات التي تخطئ فيها تعود إليك في أقرب وقت.'],
    '/play': ['ألعاب المفردات الفرنسية — مطابقة، سمع، ترتيب الجملة',
              'أربع جولات قصيرة على المفردات الفرنسية: مطابقة الكلمات، وسمع واختيار، وترتيب الجملة — بنقاط وأفضل نتيجة.'],
    '/listen': ['مختبر السمع — إملاء واختيار المعنى على الصوت الفرنسي',
                'جلسة سمع بالفرنسية من 10 عناصر: اكتب ما سمعت أو اختر المعنى، وشاهد كل كلمة فاتتك — مع التحكم في السرعة والتكرار.'],
    '/watch': ['شاهد فيلماً واضغط على الكلمات — الفرنسية بالعربية',
               'شاهد الأفلام واضغط على أي كلمة في السطر: المعنى بالعربية، والنطق، والكلمة تُضاف إلى البطاقات مع الجملة التي وردت فيها.']
  }
};

/* One address per view. A hash route is not a URL a crawler indexes, so every view that has
   a generated static page (build/seo_lessons.py) declares that page as its canonical. Without
   this, the lesson rendered at /de/#/lesson/a1-m01-l1 and the page at /de/lesson/a1-m01-l1/
   would both describe the same lesson. With it, they are one address and one page. */
const DE = SITE + 'de/';   /* the German site lives one level down, not at the Pages root */

function staticFor(p) {
  let m = p.match(/^\/lesson\/([a-z0-9-]+)$/);
  if (m) return DE + 'lesson/' + m[1] + '/';
  m = p.match(/^\/watch\/([a-z0-9-]+)$/);
  if (m) return DE + 'story/' + m[1] + '/';
  m = p.match(/^\/learn\/([a-z0-9-]+)$/);
  if (m) return DE + 'learn/' + m[1] + '/';
  m = p.match(/^\/exam\/telc-([a-z0-9]+)$/);
  if (m) return DE + 'exam/' + m[1] + '/';
  if (p === '/learn') return DE + 'learn/';
  if (p === '/exam') return DE + 'exam/';
  if (p === '/dict') return DE + 'wortschatz/';
  if (p === '/stories' || p === '/watch') return DE + 'stories/';
  return null;
}

export async function applyMeta(path) {
  try {
    const p = (path || '/').replace(/\/+$/, '') || '/';
    let m;
    if (p === '/') {
      /* the tab and the shared card name the language of the site you are on */
      const site = (typeof window !== 'undefined' && window.ALMANITI_SITE) || 'de';
      const HOME_TEXT = {
        de: ['DeutschSahla | تعلّم الألمانية بالعربية من A1 إلى C1 — تحضير telc',
             'دروس ألمانية مكتوبة بالعربية من A1 إلى C1 على منهج telc: مفردات بالنطق، وقواعد، وحوارات، وامتحانات telc تجريبية بمؤقت. مجاناً، بلا تسجيل، ويعمل حتى بلا إنترنت.'],
        en: ['DeutschSahla | تعلّم الإنجليزية بالعربية من A1 إلى B1',
             'دروس إنجليزية مكتوبة بالعربية من A1 إلى B1: مفردات بالنطق، وقواعد، وحوارات، وتمارين تصحح نفسها. مجاناً، بلا تسجيل، ويعمل حتى بلا إنترنت.'],
        fr: ['DeutschSahla | تعلّم الفرنسية بالعربية — مستوى A1',
             'دروس فرنسية مكتوبة بالعربية: مستوى A1 كامل، بمفردات بالنطق الفرنسي، وقواعد مشروحة، وحوارات، وتمارين تصحح نفسها. مجاناً، بلا تسجيل، ويعمل حتى بلا إنترنت.']
      }[site] || null;
      m = HOME_TEXT
        ? { title: HOME_TEXT[0], desc: HOME_TEXT[1], url: SITE }
        : { title: 'DeutschSahla', desc: 'منصة عربية لتعلّم اللغات.', url: HOME };
    } else if (p === '/learn') {
      const frl = D.getLang() === 'fr';
      m = frl
        ? { title: OTHER.learnFr.title + ' | DeutschSahla', desc: OTHER.learnFr.desc, url: SITE + 'learn/' }
        : { title: OTHER.learn.title + ' | DeutschSahla', desc: OTHER.learn.desc, url: SITE + 'learn/' };
    } else if (p.startsWith('/learn/')) {
      m = (await levelView(p.split('/')[2])) || null;
    } else if (p.startsWith('/lesson/')) {
      m = await lessonView(p.split('/')[2]);
    } else if (p === '/watch') {
      m = { title: OTHER.watch.title + ' | DeutschSahla', desc: OTHER.watch.desc, url: SITE + 'stories/' };
    } else if (p.startsWith('/watch/')) {
      m = await watchView(p.split('/')[2]);
    } else if (p === '/stories') {
      m = await storiesView();
    } else if (p === '/exam') {
      m = { title: OTHER.exam.title + ' | DeutschSahla', desc: OTHER.exam.desc, url: SITE + 'exam/' };
    } else if (p.startsWith('/exam/')) {
      m = examView(p.split('/')[2]);
    } else if (p === '/work') {
      m = { title: OTHER.work.title + ' | DeutschSahla', desc: OTHER.work.desc, url: SITE };
    } else if (p.startsWith('/work/')) {
      const o = OTHER['work' + p.split('/')[2]] || OTHER.work;
      m = { title: o.title + ' | DeutschSahla', desc: o.desc, url: SITE };
    } else {
      const key = p.split('/')[1];
      const lang = D.getLang();
      const frKey = key + 'Fr';
      const o = key === 'placement'
        ? (lang === 'en' ? OTHER.placementEn : lang === 'fr' ? OTHER.placementFr : OTHER.placement)
        : (lang === 'fr' && OTHER[frKey] ? OTHER[frKey] : OTHER[key]);
      m = o ? { title: o.title + ' | DeutschSahla', desc: o.desc, url: HOME } : null;
    }
    const siteKey = (typeof window !== 'undefined' && window.ALMANITI_SITE) || null;
    const own = siteKey && SITE_ROUTE_TEXT[siteKey] && SITE_ROUTE_TEXT[siteKey][p];
    if (own) m = { title: own[0] + ' | DeutschSahla', desc: own[1], url: SITE + p.replace(/^\//, '') };
    const stat = (!siteKey || siteKey === 'de') ? staticFor(p) : null;
    if (m && stat) m = Object.assign({}, m, { url: stat });
    if (m) apply(m);
  } catch (e) {}
}
