import {ICON,esc,store,audioBtn,toast} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

export default async function home(){
  const [st,c,site,l1,ex]=await Promise.all([D.stats(),D.course(),D.site(),D.lessons('a1-m01'),D.exams()]);
  const examLevels=[...new Set((ex.exams||[]).map(x=>String(x.level).toUpperCase()))];
  const lv=c.levels;
  const ready=lv.filter(x=>x.status==='ready');
  const soon=lv.filter(x=>x.status!=='ready');
  const lvNames=a=>a.map(x=>x.name).join(' و ');
  const demo=l1.lessons[0].dialog.slice(0,3);
  const wa=`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}`;
  const a1=lv.find(x=>x.id==='a1');
  return shell(`
<header class="lp-nav"><div class="wrap">
  <a href="#/" class="brand brand-dark" aria-label="ألمانيتي">
    <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 46 32 16l18 30" fill="none" stroke="#D8A62B" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M23 46h18" stroke="#D8A62B" stroke-width="4.5" stroke-linecap="round"/></svg>
    <span>ألمانيتي<small>ALMANITI</small></span>
  </a>
  <nav class="lp-links">
    <a href="#/learn">المسار</a><a href="#/dict">القاموس</a><a href="#/exam">الامتحان</a><a href="#pricing">الثمن</a>
  </nav>
  <div class="lp-nav-cta">
    <a class="btn btn-sm btn-ghost" href="#/me">تقدمي</a>
    <a class="btn btn-sm btn-primary" href="#/learn">ابدأ مجاناً</a>
  </div>
</div></header>
<section class="hero">
  <div class="wrap hero-in">
    <div>
      <div class="flagline"></div>
      <div class="kicker">منهج telc · A1 → B2 · بالعربية</div>
      <h1 class="disp">الألمانية من الصفر،<br><em>حتى B2</em>. بالعربية.</h1>
      <p class="lead">دروس مكتوبة كاملة، قاموس بالنطق الألماني، بطاقات مفردات، وامتحانات تجريبية بمؤقت — كلشي فبلاصة وحدة، وكيخدم فالتليفون حتى بلا إنترنت.</p>
      <div class="hero-cta">
        <a class="btn btn-primary btn-lg" href="#/learn">ابدأ مجاناً الآن ${ICON.arrow}</a>
        <a class="btn btn-ghost btn-lg" href="#/placement">اختبار تحديد المستوى</a>
      </div>
      <div class="hero-note">
        <span>${ICON.check} بلا تسجيل</span>
        <span>${ICON.check} بلا بطاقة بنكية</span>
        <span>${ICON.check} كل المحتوى مفتوح دابا</span>
      </div>
    </div>
    <div class="mock">
      <div class="mock-card">
        <div class="mock-top"><div><div class="t">الوحدة 1 · الدرس 1</div><div class="tag">A1 · BEGRÜSSUNG</div></div><span class="chip chip-gold">14 دقيقة</span></div>
        <div class="mock-v"><span class="w">der Morgen</span><span class="a">الصباح</span><span class="dot">${ICON.speaker}</span></div>
        <div class="mock-v"><span class="w">heißen</span><span class="a">يتسمّى</span><span class="dot">${ICON.speaker}</span></div>
        <div class="mock-v"><span class="w">Ich komme aus Marokko.</span><span class="a">أنا من المغرب</span><span class="dot">${ICON.speaker}</span></div>
        <div class="mock-q">
          <div class="q">Ich ___ Anna.</div>
          <div class="o"><span class="k">A</span> bin</div>
          <div class="o ok"><span class="k">B</span> bist ${ICON.check}</div>
          <div class="o"><span class="k">C</span> ist</div>
        </div>
        <div class="mock-foot"><span class="pip"></span> +10 نقطة · التصحيح فوري مع الشرح</div>
      </div>
      <div class="float-chip a"><span class="ic" style="color:#B23A2A">${ICON.flame}</span> 7 أيام متتالية</div>
      <div class="float-chip b"><span class="ic" style="color:#7A5706">${ICON.star}</span> شهادة إتمام A1</div>
    </div>
  </div>
</section>

<div class="stats-strip"><div class="wrap">
  <div><b class="num">${st.lessons}</b><span>درس مكتوب كامل</span></div>
  <div><b class="num">${st.vocab}</b><span>كلمة بالنطق الألماني</span></div>
  <div><b class="num">${st.exercises}</b><span>سؤال وتمرين</span></div>
  <div><b class="num">${Math.round(st.minutes/60)}</b><span>ساعة محتوى</span></div>
</div></div>

<section class="sect"><div class="wrap">
  <div class="sect-head"><div class="kicker">كيف كتخدم</div><h2 class="h2">أربع خطوات، وبلا تعقيد</h2>
    <p>ما كاينش تسجيل وما كاينش التزام. حدد مستواك، وتبع المسار، وتمرن كل نهار شي 15 دقيقة.</p></div>
  <div class="steps">
    <div class="step"><div class="n">01</div><b>حدد مستواك</b><p>اختبار 24 سؤال من A1 حتى B2، وكيعطيك المستوى اللي تبدا منو.</p></div>
    <div class="step"><div class="n">02</div><b>تبع المسار</b><p>وحدات مرتبة: مفردات، قاعدة، حوار، وتمارين فكل درس.</p></div>
    <div class="step"><div class="n">03</div><b>تمرن كل نهار</b><p>بطاقات المفردات كتعاود ليك الكلمات فالوقت المناسب.</p></div>
    <div class="step"><div class="n">04</div><b>جرب الامتحان</b><p>نماذج telc بمؤقت، وتصحيح مع شرح كل جواب.</p></div>
  </div>
</div></section>

<section class="sect sect-alt"><div class="wrap">
  <div class="sect-head"><div class="kicker">المسار</div><h2 class="h2">${lv.length} مستويات، من ${lv[0].name} حتى ${lv[lv.length-1].name}</h2>
    <p>${ready.length?`${lvNames(ready)} مفتوحين دابا بمحتوى مكتوب كامل.`:'مازال ما فتحناش حتى مستوى.'}${soon.length?` ${lvNames(soon)} الوحدات ديالهم مبنية والدروس كتزاد.`:''}</p></div>
  <div class="level-ladder">
    ${lv.map(x=>`<div class="level-card ${x.status==='ready'?'ready':''}">
      <div class="lvl">${x.name}<em>${x.status==='ready'?`مفتوح · ${x.readyLessons} درس`:'قادم'}</em></div>
      <div class="h4">${esc(x.title)}</div>
      <p class="small" style="margin:0">${esc(x.desc)}</p>
      <ul><li>${x.modules} وحدة</li><li>${x.lessons} درس</li><li>${x.hours} ساعة تقديرية</li></ul>
      <div class="lc-foot">
        ${x.status==='ready'?`<a class="btn btn-sm btn-navy" href="#/learn/${x.id}">دخل للمسار</a>`:`<span class="chip chip-soon">قيد التحضير</span>`}
      </div>
    </div>`).join('')}
  </div>
</div></section>

<section class="sect"><div class="wrap">
  <div class="sect-head"><div class="kicker">جرّب دابا</div><h2 class="h2">سمع جملة من الدرس الأول</h2>
    <p>هادي جمل حقيقية من الوحدة الأولى، بصوت ألماني مسجّل. اضغط على الزر وسمع.</p></div>
  <div class="demo">
    ${demo.map((d,i)=>`<div class="demo-row">
      <button class="audio-btn" data-say="${esc(d.de)}" aria-label="اسمع">${ICON.speaker}</button>
      <div style="flex:1;min-width:0">
        <div class="de">${esc(d.de)}</div>
        <div class="ar">${esc(d.ar)}</div>
      </div>
      <div class="r"><button class="btn btn-sm btn-ghost" data-reveal="${i}">الترجمة</button></div>
    </div>`).join('')}
    <div class="row" style="margin-top:1rem;justify-content:space-between;flex-wrap:wrap;gap:.6rem">
      <span class="tiny">هادو ${demo.length} جمل من ${st.lessons} درس. الباقي فالمسار.</span>
      <a class="btn btn-sm btn-primary" href="#/lesson/a1-m01-l1">افتح الدرس كامل ${ICON.arrow}</a>
    </div>
  </div>
</div></section>

<section class="sect sect-alt"><div class="wrap">
  <div class="sect-head"><div class="kicker">داخل المنصة</div><h2 class="h2">كلشي محتاجو فبلاصة وحدة</h2></div>
  <div class="feature-grid">
    ${[
      ['book','دروس مكتوبة بالتفصيل','مفردات، قاعدة مشروحة بجدول، حوار، وتمارين كتصحح راسها.'],
      ['dict','قاموس بالنطق','كل كلمة معاها الجنس (der/die/das)، الجمع، والترجمة، وصوت ألماني.'],
      ['cards','بطاقات المفردات','مراجعة ذكية: الكلمة اللي غلطتي فيها كترجع ليك بكري.'],
      ['exam','امتحان بمؤقت','نماذج telc: قراءة، سمع، قواعد، كتابة، ومحادثة بنماذج جواب.'],
      ['calendar','خطة دراسة','دخل الهدف ديالك ووقتك، والمنصة كتقسم ليك الوحدات على الأيام.'],
      ['chart','تتبع التقدم','نقط، شارات، أيام متتالية، ونتائج الامتحانات فبلاصة وحدة.']
    ].map(([ic,t,p])=>`<div class="feat"><div class="ic">${ICON[ic]||ICON.star}</div><b>${t}</b><p>${p}</p></div>`).join('')}
  </div>
</div></section>

<section class="sect"><div class="wrap">
  <div class="sect-head"><div class="kicker">بصراحة</div><h2 class="h2">شنو كاين دابا، وشنو مازال</h2>
    <p>ما غانبيعكش شي حاجة ماشي موجودة. هادا اللي كيخدم اليوم، وهاد اللي غادي يتزاد.</p></div>
  <div class="honest">
    <div class="honest-card now"><h3>${ICON.check} متوفر دابا، مجاناً</h3><ul>
      <li>${st.lessons} درس كاملين فـ ${ready.length} مستويات: مفردات، قواعد، حوارات، وتمارين</li>
      <li>قاموس ${st.words} كلمة بالنطق الألماني</li>
      <li>بطاقات مفردات بمراجعة متباعدة</li>
      <li>${st.exams} ${st.exams===1?'امتحان تجريبي':(st.exams===2?'امتحانين تجريبيين':'امتحانات تجريبية')} بمؤقت${examLevels.length?` (${examLevels.join(' و ')})`:''} بنماذج جواب</li>
      <li>خطة دراسة حسب هدفك ووقتك</li>
      <li>شهادة إتمام داخلية لكل مستوى (من ألمانيتي، ماشي من telc)</li>
    </ul></div>
    <div class="honest-card soon"><h3>${ICON.lock} مازال ما جاهزش</h3><ul>
      ${soon.length?`<li>محتوى ${lvNames(soon)} (${soon.reduce((n,x)=>n+x.lessons,0)} درس مخطط، الدروس كتزاد)</li>`:''}
      <li>تصحيح الكتابة والمحادثة — دابا كتقارن راسك بنموذج جواب</li>
      <li>تصحيح بشري من أستاذ</li>
      <li>جلسات مباشرة أسبوعية</li>
      <li>شهادة معتمدة من telc (ما كاينش شي منصة كتعطيها بلا امتحان رسمي)</li>
      <li>الدفع أونلاين وتطبيق الموبايل</li>
    </ul></div>
  </div>
</div></section>

<section class="sect sect-alt" id="pricing"><div class="wrap">
  <div class="sect-head"><div class="kicker">الثمن</div><h2 class="h2">مجاني دابا. والنسخة الكاملة قيد الإطلاق.</h2>
    <p>ما كاينش بوابة دفع مفتوحة دابا، حيت النسخة الكاملة مازال ما كملاتش. اللي كاين اليوم مفتوح بلا فلوس.</p></div>
  <div class="plans">
    <div class="plan">
      <div class="row-between"><div class="h3">المجاني</div><span class="chip chip-ok">مفتوح دابا</span></div>
      <div class="price">0 <small>درهم</small></div>
      <ul><li>كل الدروس المتوفرة (${st.lessons} درس فـ ${ready.length} مستويات)</li><li>القاموس كامل (${st.words} كلمة)</li><li>بطاقات المفردات بلا حدود</li><li>${st.exams} ${st.exams===1?'امتحان تجريبي':(st.exams===2?'امتحانين تجريبيين':'امتحانات تجريبية')}${examLevels.length?` (${examLevels.join(' و ')})`:''}</li><li>خطة دراسة وشهادة إتمام داخلية</li></ul>
      <a class="btn btn-navy btn-block" href="#/learn">ابدأ دابا</a>
      <div class="note">بلا تسجيل: التقدم كيتسجل فالمتصفح ديالك.</div>
    </div>
    <div class="plan hot">
      <div class="row-between"><div class="h3" style="color:#F7F4EC">النسخة الكاملة</div><span class="chip chip-gold">قيد الإطلاق</span></div>
      <div class="price">${site.premium.price} <small>${site.premium.currency} / ${site.premium.period}</small></div>
      <ul>${soon.length?`<li>${lvNames(soon)} كاملين</li>`:`<li>كل المستويات ${lv[0].name} → ${lv[lv.length-1].name}</li>`}<li>تصحيح الكتابة بالذكاء الاصطناعي</li><li>محادثة صوتية للتمرين 24/7</li><li>جلسة مباشرة أسبوعية مع أستاذ</li><li>شهادة إتمام لكل مستوى</li><li>تحديثات شهرية</li></ul>
      <a class="btn btn-primary btn-block" href="${wa}" target="_blank" rel="noopener">سجّل اهتمامك على واتساب</a>
      <div class="note">${site.premium.price} ${site.premium.currency} فالسنة. ما غانطلبوش منك فلوس قبل ما تكون الخدمة واجدة.</div>
    </div>
  </div>
</div></section>

<section class="sect"><div class="wrap" style="max-width:820px">
  <div class="sect-head"><div class="kicker">أسئلة</div><h2 class="h2">أسئلة كيتسولو عليها الناس</h2></div>
  <div class="faq">
    ${[
      ['واش المحتوى كامل من A1 حتى B2؟',`${ready.length?`${lvNames(ready)} مكتوبين كاملين ودابا مفتوحين: ${ready.reduce((n,x)=>n+x.readyLessons,0)} درس فـ ${ready.reduce((n,x)=>n+x.readyModules,0)} وحدة.`:'مازال ما فتحناش محتوى.'}${soon.length?` ${lvNames(soon)} الوحدات ديالهم مبنية، ولكن الدروس مازال كتزاد.`:''} ما غانقولوش ليك عندنا 600 درس واحنا ما عندناش.`],
      ['واش الشهادة معتمدة؟','لا. الشهادة اللي كتعطيها ألمانيتي هي شهادة إتمام داخلية كتوري التقدم ديالك، ماشي شهادة telc رسمية. الشهادة الرسمية كتاخدها غير من امتحان telc فمركز معتمد.'],
      ['واش خاصني نخلص باش نبدا؟','لا. كل اللي كاين اليوم مفتوح ومجاني. النسخة الكاملة (A2-B2 + تصحيح + جلسات) مازال ما طلقتش، ووقتها غادي نعلنو على الثمن وطريقة الدفع.'],
      ['واش كيخدم بلا إنترنت؟','إلا حملتي الصفحة مرة، كتخدم بلا إنترنت: الدروس والقواعد والتمارين محفوظين. الملفات الصوتية كتحفظ من بعد أول مرة كتسمعها.'],
      ['واش كاين أستاذ كيصحح ليا؟','دابا لا. الكتابة والمحادثة عندهم نموذج جواب ومعايير تصحيح كتقارن بيهم راسك. التصحيح البشري داخل فالنسخة الكاملة.'],
      ['شحال ديال الوقت خاصني؟','15 دقيقة فالنهار كافيين. 24 درس A1 كيتقسمو على 6 أسابيع إلا كنت كدير درس كل جوج أيام.']
    ].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
  </div>
</div></section>

<footer class="foot"><div class="wrap">
  <div class="foot-in">
    <div>
      <div class="brand"><svg viewBox="0 0 64 64" style="width:28px;height:28px"><path d="M14 46 32 16l18 30" fill="none" stroke="#D8A62B" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M23 46h18" stroke="#D8A62B" stroke-width="4.5" stroke-linecap="round"/></svg><span style="color:#F7F4EC">ألمانيتي<small>ALMANITI</small></span></div>
      <p style="max-width:34ch">${site.tagline}</p>
      <p class="tiny" style="margin-top:.6rem">مبني على منهج CEFR وبنية امتحانات telc. ماشي تابع لـ telc.</p>
    </div>
    <div><h4>المنصة</h4><ul>
      <li><a href="#/learn">المسار والدروس</a></li><li><a href="#/dict">القاموس</a></li>
      <li><a href="#/cards">البطاقات</a></li><li><a href="#/exam">الامتحانات</a></li>
    </ul></div>
    <div><h4>تواصل</h4><ul>
      <li><a href="${wa}" target="_blank" rel="noopener">واتساب</a></li>
      <li><a href="#/placement">اختبار المستوى</a></li>
      <li><a href="#/plan">خطة الدراسة</a></li>
      <li><a href="#/premium">الثمن</a></li>
      <li><a href="#/sources">المصادر والتراخيص</a></li>
    </ul></div>
  </div>
  <div class="foot-bottom"><span>© ${new Date().getFullYear()} ألمانيتي · Almaniti</span><span>صُنع للمتعلمين العرب فألمانيا</span></div>
</div></footer>
`,{bare:true});
}
