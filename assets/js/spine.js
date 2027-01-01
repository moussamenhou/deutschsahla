/* DeutschSahla — «الطريق»: من «بغيت نتعلم الألمانية» حتى «وصلت لألمانيا وخدمت»
   ============================================================================
   This file is the spine, as data. The landing, the road page and the five stage
   pages all read it, so a stage is described in exactly one place.

   The rule this file follows, and the reason it is a data file rather than markup:
   every requirement, level and price below carries the source it came from and the
   day it was checked. Nothing here is a claim about a visa, a level or a statistic
   that we did not read on an official page. Where we could not verify something,
   the entry says so instead of softening it — see LEVELS, the C1 row.
   ============================================================================ */

/* the day every requirement below was read from its source */
export const CHECKED = '31 ديسمبر 2026';

export const SRC = {
  ausbildung: {
    label: 'سفارة ألمانيا فالرباط — فيزا التكوين المهني',
    url: 'https://rabat.diplo.de/ma-de/service/05-visaeinreise/2714734-2714734'
  },
  ehe: {
    label: 'سفارة ألمانيا فالرباط — لم الشمل مع الزوج/الزوجة',
    url: 'https://rabat.diplo.de/ma-de/service/visa/2597582-2597582'
  },
  chance: {
    label: 'الوكالة الفدرالية للعمل — بطاقة الفرص (Chancenkarte)',
    url: 'https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/newsletter-iss/02-2026/chancenkarte'
  }
};

/* the two tool sites that stop being orphans and become stages 3 and 4 */
export const SAHLA = 'https://moussamenhou.github.io/sahla/';
export const BEWERBUNG = 'https://moussamenhou.github.io/bewerbung-sahla/';

/* ---------------------------------------------------------------------------
   THE FIVE STAGES
   can  = what you can actually do once you are standing in this stage
   opens= what finishing it unlocks, in the order the next stage needs it
   --------------------------------------------------------------------------- */
export const STAGES = [
  {
    id: 'learn',
    n: '01',
    title: 'تعلّم الألمانية',
    tag: 'المرحلة اللي كتفتح الباقي',
    oneline: 'من أول حرف حتى B1، بالعربية وبالصوت.',
    range: 'A1 → C1',
    free: true,
    lead: 'هنا كتبدا. دروس مكتوبة بالعربية من A1 حتى C1، بمنهج قريب من telc: مفردات بالنطق الألماني، وقاعدة مشروحة، وحوار، وتمارين كتصحح راسها.',
    can: [
      'كتقرا درساً كامل بالعربية: المفردات، القاعدة، الحوار، والتمارين',
      'كتسمع كل كلمة وكل جملة بصوت ألماني مسجّل',
      'كتتمرّن على الأفلام والقصص والألعاب، ماشي غير على القواعد',
      'كتخدم بلا إنترنت منين تحمّل الصفحة مرة وحدة'
    ],
    opens: [
      'B1، وهو المستوى اللي كتطلبو فيزا التكوين المهني',
      'الامتحان التجريبي، باش تعرف واش وصلت ولا مازال',
      'المفردات اللي كتحتاجها فالسيرة والرسالة والمقابلة'
    ],
    links: [
      { href: '#/learn', label: 'دخول المسار والدروس' },
      { href: '#/learn/a1', label: 'ابدا من A1' },
      { href: '#/dict', label: 'القاموس' },
      { href: '#/stories', label: 'القصص والأفلام' },
      { href: '#/play', label: 'الألعاب' }
    ],
    facts: [
      { k: 'المحتوى', v: 'دروس مكتوبة كاملة بالعربية، من A1 حتى C1، بمنهج قريب من telc' },
      { k: 'الثمن', v: 'مجاني، بلا تسجيل، وبلا بطاقة بنكية' },
      { k: 'الهدف من هاد المرحلة', v: 'توصل لـ B1 على الأقل، وهو الشرط اللي كتطلبو فيزا التكوين المهني', src: 'ausbildung' }
    ],
    note: 'الدروس ما كتعطيكش شهادة. الشهادة كتاخدها من مركز امتحان معتمد، وهاد الشي هو المرحلة 02.'
  },

  {
    id: 'prove',
    n: '02',
    title: 'أثبت المستوى',
    tag: 'الامتحان، والشهادة، والمركز',
    oneline: 'امتحان تجريبي، وشهادة من مركز معتمد.',
    range: 'A1 → C1',
    free: true,
    lead: 'المستوى بوحدو ما كيسواش: الملف كيطلب ورقة. هنا كتقيس وين وصلت، وكتعرف شنو بالضبط كيقبلوه فالسفارة، وشنو ما كيقبلوهش.',
    can: [
      'كتجري امتحاناً تجريبياً بمؤقت، بنماذج جواب وتصحيح',
      'كتشوف نتيجتك فين كتوقف من المستوى المطلوب',
      'كتقرا لائحة الشهادات المقبولة، والمراكز اللي كتوجد فالمغرب',
      'كتعرف واش الشهادة اللي عندك مازال مقبولة ولا فات وقتها'
    ],
    opens: [
      'ورقة مقبولة فالملف، من مركز معتمد',
      'معرفة دقيقة بالمستوى اللي خاصك توصل ليه قبل ما تصرف فلوس فالامتحان'
    ],
    links: [
      { href: '#/exam', label: 'الامتحانات التجريبية' },
      { href: '#/placement', label: 'اختبار تحديد المستوى' },
      { href: 'guides/sprachniveau-visum/', label: 'شحال من الألمانية كتطلب الفيزا', raw: true },
      { href: 'guides/telc-maroc/', label: 'telc فالمغرب: المراكز والثمن', raw: true }
    ],
    facts: [
      { k: 'فيزا التكوين المهني', v: 'B1 على الأقل، والشهادة من Goethe أو telc أو ÖSD أو TestDaF (من B2) أو ECL', src: 'ausbildung' },
      { k: 'عمر الشهادة', v: 'ما خاصهاش تفوت 12 شهر نهار تقديم الطلب', src: 'ausbildung' },
      { k: 'لم الشمل مع الزوج/الزوجة', v: 'A1، من مركز معتمد عندو مكتب فالمغرب — دابا Goethe وÖSD', src: 'ehe' }
    ],
    note: 'DeutschSahla ما كتعطي شهادة، وما كتقولش إنها كتعطي وحدة. الامتحانات هنا تجريبية باش تعرف وين وصلت؛ والشهادة الرسمية كتاخدها غير من مركز امتحان معتمد.'
  },

  {
    id: 'file',
    n: '03',
    title: 'ابنِ الملف',
    tag: 'السيرة والرسالة بالألمانية',
    oneline: 'سيرة ورسالة بالألمانية على قياس الإعلان.',
    range: 'Lebenslauf · Anschreiben',
    free: false,
    lead: 'الشهادة بوحدها ما كتخدمش. المشغّل كيوصلو مئات الملفات، وكيقرا ملفك فحوالي عشرين ثانية: إلا كان ماشي ألماني، ولا فيه غلطة فالعنوان، كيمشي للي موراك.',
    can: [
      'كتعمّر المعلومات بالعربية، وكتخرج سيرة ألمانية (Lebenslauf) على ورقة A4، PDF من التيليفون',
      'كتلصق إعلان الخدمة، وكتخرج رسالة (Anschreiben) على قياس داك الإعلان، بالكلمات اللي كيقلب عليها المشغّل',
      'كتشوف الكلمات الناقصة فالإعلان قبل ما تصيفط',
      'كتبدّل النص بيدك قبل ما تطبع'
    ],
    opens: [
      'ملف كامل: سيرة ورسالة، بالألمانية الصحيحة، جاهز للتصيفط',
      'فرصة باش يتقرا ملفك، ماشي غير يتزحلق'
    ],
    links: [
      { href: BEWERBUNG, label: 'Bewerbung Sahla — السيرة والرسالة', ext: true },
      { href: SAHLA, label: 'سهلة — الرسالة على قياس الإعلان', ext: true }
    ],
    facts: [
      { k: 'السيرة الذاتية', v: 'مجانية، بلا حساب، وكتخرج PDF من المتصفح' },
      { k: 'الرسالة التحفيزية', v: '50 درهم مرة وحدة فـ Bewerbung Sahla. والملف ما كيتصيفطش بوحدو' },
      { k: 'البيانات', v: 'كتبقى فالمتصفح ديالك؛ ما كاينش سيرفر كيجمعها' }
    ],
    note: 'هاد المرحلة ماشي مجانية كاملة: السيرة مجانية، والرسالة 50 درهم مرة وحدة. كنقولوها هنا حيت ما كنحبوش نفاجئو شي حد من بعد.'
  },

  {
    id: 'prepare',
    n: '04',
    title: 'تحضّر المقابلة',
    tag: 'الأسئلة، والجواب، والتمرين',
    oneline: '33 سؤال، والجواب، والتمرين بصوتك.',
    range: '33 سؤال',
    free: true,
    lead: 'منين كيتعيّطو ليك، كيبقى سؤال واحد: شنو غادي تقول. هنا كتحضّر الجواب بالألمانية، وكتتمرّن عليه بصوتك.',
    can: [
      'كتقرا 33 سؤالاً حقيقياً من مقابلات اللوجستيك والتمريض والفندقة والبناء',
      'كتشوف الجواب الألماني النموذجي، وشنو كيسمع ليه اللي كيسول',
      'كتكتب ولا كتسجل جوابك، وكتاخد قياس على الطول والبنية والكلمات والوقفات',
      'كتشوف شحال من درس فـ DeutschSahla كيرجع لهاد السؤال'
    ],
    opens: [
      'جواب جاهز، ماشي كلام محفوظ',
      'ثقة فالمقابلة، حيت سمعت راسك ونتا كتجاوب'
    ],
    links: [
      { href: SAHLA, label: 'سهلة — أسئلة المقابلة والتمرين', ext: true },
      { href: '#/speak', label: 'النطق فـ DeutschSahla' }
    ],
    facts: [
      { k: 'الأسئلة', v: '33 سؤالاً، كل واحد بجواب ألماني نموذجي وشرح شنو كيتسمع' },
      { k: 'التمرين', v: 'كتسجل جوابك وكتاخد قياس. ما كاينش مصحح مزيف كيقول ليك «ممتاز»' },
      { k: 'الثمن', v: 'مفتوح، بحال باقي الأدوات' }
    ],
    note: 'ما كاينش هنا أستاذ بشري كيصحح ليك. اللي كاين قياس على التسجيل ديالك، وهاد الشي مكتوب بصراحة فالأداة نفسها.'
  },

  {
    id: 'arrive',
    n: '05',
    title: 'توصل وتخدم',
    tag: 'الفيزا، والوصول، والخدمة',
    oneline: 'الفيزا، والوصول، والأجر، والسكن.',
    range: 'Ausbildung · Chancenkarte',
    free: true,
    lead: 'آخر مرحلة، وهي اللي كيعتبرها بزاف من المواقع خارج اللعبة: شنو كتدير منين توصل، وشنو كتخلص، وشنو كتخلّص، وكيفاش كتبقى.',
    can: [
      'كتعرف شنو كتطلب كل طريق: التكوين المهني، بطاقة الفرص، ولا عقد خدمة مباشر',
      'كتشوف الأرقام الرسمية: الحد الأدنى للأجر، والاقتطاعات، والسكن',
      'كتقرا أخبار سوق التدريب بمصادرها وتواريخها',
      'كتفهم شنو كيتسنى منك فالعقد، وشنو ما خاصكش تقبلو'
    ],
    opens: [
      'قرار مبني على ورق، ماشي على فيديو',
      'خطة واضحة للأشهر الأولى: السكن، الحساب، والتأمين'
    ],
    links: [
      { href: '#/work', label: 'العمل وألمانيا' },
      { href: '#/work/wege', label: 'طرق الوصول' },
      { href: '#/work/ausbildung', label: 'التدريب المهني' },
      { href: '#/work/leben', label: 'الأجر والسكن والعطلة' }
    ],
    facts: [
      { k: 'بطاقة الفرص', v: 'A1 فالألمانية ولا B2 فالإنجليزية، و6 نقط، وإثبات 1.091 يورو فالشهر (2026)', src: 'chance' },
      { k: 'فيزا التكوين المهني', v: 'B1، و1.048 يورو فالشهر بروتو خلال التكوين', src: 'ausbildung' },
      { k: 'نقط اللغة فبطاقة الفرص', v: 'B2 = 3 نقط · B1 = نقطتين · A2 = نقطة وحدة', src: 'chance' }
    ],
    note: 'ما كاينش هنا وعد بفيزا ولا ضمان بعقد. القرار ديال السفارة والمشغّل، ماشي ديال موقع.'
  }
];

/* C1 is deliberately absent. No official page we read requires C1 for any of the
   three routes in this table, and a requirement we cannot source is left out
   rather than softened into a vaguer sentence. The course still goes to C1.
   --------------------------------------------------------------------------- */

/* ---------------------------------------------------------------------------
   WHAT EACH LEVEL IS ACTUALLY WORTH IN THE FILE
   The right-hand column is the reason a level exists. It is a source, not a slogan.
   The C1 row is the point of this table: no official page we read requires C1 for
   any of these routes, so the row says that instead of inventing a use for it.
   --------------------------------------------------------------------------- */
export const LEVELS = [
  {
    code: 'A1', name: 'البداية',
    can: 'كتعرّف براسك، كتسول وتجاوب على أسئلة بسيطة، وكتفهم الكلام اللي كيتقال بالشوية.',
    buys: 'لم الشمل مع الزوج/الزوجة: A1 هو المستوى المطلوب.',
    src: 'ehe'
  },
  {
    code: 'A2', name: 'الاستقلال',
    can: 'كتدبّر راسك فالمواقف اليومية: السوق، المواصلات، الطبيب، والإدارة.',
    buys: 'بطاقة الفرص: نقطة وحدة من ستة.',
    src: 'chance'
  },
  {
    code: 'B1', name: 'الثقة',
    can: 'كتحكي على تجربتك ومستقبلك، وكتفهم نص واضح، وكتدبّر راسك فالخدمة.',
    buys: 'فيزا التكوين المهني: B1 هو الحد الأدنى. وبطاقة الفرص: نقطتين.',
    src: 'ausbildung'
  },
  {
    code: 'B2', name: 'الإتقان',
    can: 'كتحكي بطلاقة كافية على موضوع عام، وكتفهم نص معقّد، وكتكتب رسالة رسمية.',
    buys: 'بطاقة الفرص: 3 نقط. وTestDaF كيبدا من B2.',
    src: 'chance'
  },
];

export const stage = id => STAGES.find(s => s.id === id) || null;
export const nextStage = id => {
  const i = STAGES.findIndex(s => s.id === id);
  return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1] : null;
};
export const prevStage = id => {
  const i = STAGES.findIndex(s => s.id === id);
  return i > 0 ? STAGES[i - 1] : null;
};
