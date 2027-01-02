import {ICON,esc,mix,store, arN, arNP, grp} from '../core.js';
import {skillStrip,tabbar,levelCards} from '../ui.js';
import * as D from '../data.js';
import {SUPPORT_AMOUNTS,waSupport,CHANNEL_URL} from '../support.js';
import {paintVisits} from '../counter.js';
import {STAGES} from '../spine.js';
import {roadRows, levelReasons} from './road.js';
import {nextLesson} from '../progress.js';
import {quickStartHTML,mountQuickStart} from '../quickstart.js';

const MARK=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 47 32 15l19 32" fill="none" stroke="#C99B2E" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M22.5 47h19" stroke="#C99B2E" stroke-width="4.2" stroke-linecap="round"/></svg>`;

export default async function home(){
  /* critical path: the course and the site only. stats() alone pulls the whole
     dictionary, every exam paper and all 120 lesson files, and the audio manifest
     is another 412KB - none of that belongs in the way of the first screen. */
  const [c,site,l1]=await Promise.all([D.course(),D.site(),D.lessons('a1-m01')]);
  const st={lessons:'…',vocab:'…',exercises:'…',words:'…',exams:'…',minutes:0};
  const examLevels=[];
  const lv=c.levels;
  /* how far into each level the reader is, from the same store the level page reads */
  const homeProg={};
  for(const x of lv){
    const ids=c.modules.filter(m=>m.level===x.id&&m.status==='ready').flatMap(m=>m.lessons.map(l=>l.id));
    if(ids.length)homeProg[x.id]={done:ids.filter(id=>store.s.lessons[id]).length,total:ids.length};
  }
  const ready=lv.filter(x=>x.status==='ready');
  const soon=lv.filter(x=>x.status!=='ready');
  const lvNames=a=>a.map(x=>x.name).join(' · ');
  /* the exam count and its level list are filled after the first paint */
  const examsLabel=n=>n==='…'?'…':(n===1?'امتحان تجريبي':(n===2?'امتحانين تجريبيين':'امتحانات تجريبية'));
  const levelsLabel=()=>examLevels.length?' ('+examLevels.join(' · ')+')':'';
  const les=l1.lessons[0];
  /* the front door opens the lesson the reader is actually on, not a level picker:
     a stranger should not have to decide what level they are before they see one */
  const nl=nextLesson(c);
  /* the thirteenth lesson of A1 is the second door in: someone who already has a few words */
  const a1=c.modules.filter(m=>m.status==='ready'&&m.level==='a1').flatMap(m=>m.lessons);
  const lesson13=a1[12]||nl.lesson;
  const anyDone=Object.keys(store.s.lessons||{}).length>0;
  const startHref=`#/lesson/${nl.lesson.id}`;
  const demo=les.dialog.slice(0,3);
  const audioCount='…';
  const wa=`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}`;
  /* the number as he writes it: international form, shown, not only behind the link */
  const NUM=`+${site.whatsapp}`;
  /* the hero shows a real exercise from lesson 1 — same data the lesson page uses */
  const pool=[...(les.exercises||[]),...(les.quiz||[])];
  const heroQ=pool.find(x=>(x.type==='mcq'||x.type==='listen')&&x.opts&&x.opts.length)||null;
  const heroLine=les.dialog[0];
  const mod=c.modules.find(m=>m.id==='a1-m01')||{};

  const demoPanel=`    <div class="demo-panel" aria-label="عيّنة من الدرس الأول">
      <div class="dp-top">
        <div class="t">الوحدة 1 · الدرس 1<span>${esc(mod.titleDe||'A1')}</span></div>
        <span class="chip">${arNP(les.minutes,'minute')}</span>
      </div>
      <div class="dp-sentence">
        <div class="say">
          <div class="de">${esc(heroLine.de)}</div>
          <div class="ar">${esc(heroLine.ar)}</div>
        </div>
        <button class="audio-btn" data-say="${esc(heroLine.de)}" aria-label="اسمع الجملة">${ICON.speaker}</button>
      </div>
      ${heroQ?`<div class="dp-q" id="dpq" data-a="${heroQ.a}">
        <div class="q">${mix(esc(heroQ.q))}</div>
        <div class="opts">${heroQ.opts.map((o,j)=>`<button class="dp-opt" data-pick="${j}"><span class="k">${'ABCD'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div>
        <div class="dp-why" id="dpwhy" hidden>${heroQ.why?mix(esc(heroQ.why)):''}</div>
      </div>`:''}
      <div class="dp-foot">
        <span class="pip"></span>
        <span><span data-st="lessons">${st.lessons}</span> درس · <span data-st="audio">${grp(audioCount)}</span> ملف صوتي</span>
        <a class="go" href="#/lesson/a1-m01-l1">افتح الدرس ${ICON.arrow}</a>
      </div>
    </div>`;

  const html=`
<header class="lp-nav"><div class="wrap">
  <a href="#/" class="brand brand-dark" aria-label="DeutschSahla">
    ${MARK}
    <span class="brand-name">DeutschSahla</span>
  </a>
  <nav class="lp-links" aria-label="أقسام الصفحة">
    <a href="#/road">الطريق</a><a href="#/learn">المسار</a><a href="#/dict">القاموس</a><a href="#/stories">قصص</a><a href="#/play">الألعاب</a><a href="#/listen">مختبر السمع</a><a href="#/exam">الامتحان</a>
    <a href="#pricing" data-scroll="#pricing">الدعم</a>
  </nav>
  <div class="lp-nav-cta">
    <a class="btn btn-sm btn-ghost" href="#/me">تقدمي</a>
    <a class="btn btn-sm btn-primary" href="${startHref}">${anyDone?'واصل':'ابدأ الدرس'}</a>
  </div>
</div></header>

<section class="hero">
  <div class="hero-art" aria-hidden="true"></div>
  <div class="wrap hero-in">
    <div>
      <div class="flagline"></div>
      <div class="kicker">${mix(esc('الطريق إلى ألمانيا · خمس مراحل'))}</div>
      <h1 class="disp">من «بغيت نتعلم الألمانية»<br><em>حتى «وصلت لألمانيا وخدمت»</em></h1>
      <p class="lead">ماشي غير كورس ألمانية: تتعلم اللغة، تثبت المستوى، تبني الملف، تحضّر المقابلة، وتوصل وتخدم. الألمانية مرحلة وحدة من خمس، وهي اللي كتفتح الباقي.</p>
      ${quickStartHTML({lesson:nl.lesson,lesson13,done:anyDone?{
        id:nl.lesson.id,title:nl.lesson.title,module:nl.module.title,minutes:nl.lesson.minutes,
        solved:((store.s.exProgress&&store.s.exProgress[nl.lesson.id]||{}).ids||[]).length
      }:null})}
      <div class="hero-note">
        <a href="#/download" class="hero-dl">${ICON.download} ثبّت التطبيق</a>
        <span>${ICON.check} بلا تسجيل</span>
        <span>${ICON.check} بلا بطاقة بنكية</span>
        <span>${ICON.check} كل المحتوى مفتوح الآن</span>
      </div>
      <!-- the road is the second door out of the first screen: the quick start opens
           the lesson you are on, this opens the whole path -->
      <div class="hero-cta" style="margin-top:1.15rem">
        <a class="btn btn-ghost btn-lg" href="#/road">شوف الطريق كامل · خمس مراحل ${ICON.arrow}</a>
      </div>
      <!-- the four skills stay, named the way telc names them and in exam order: they were
           asked for by name, and a launch is the wrong place to quietly drop them -->
      ${skillStrip()}
    </div>

    <div class="rd-panel" aria-label="مراحل الطريق الخمس">
      <div class="rd-panel-h">
        <div class="t">الطريق إلى ألمانيا<span>THE ROAD</span></div>
        <div class="c">05 · مراحل</div>
      </div>
      ${STAGES.map(s=>`<a class="rd-item" href="#/road/${s.id}">
        <span class="n">${s.n}</span>
        <span class="t"><b>${esc(s.title)}</b><i>${esc(s.oneline)}</i></span>
        <span class="go">${ICON.arrow}</span>
      </a>`).join('')}
    </div>
  </div>
</section>

<div class="stats-strip"><div class="wrap">
  <div><b class="num" data-st="lessons">${grp(st.lessons)}</b><span>درس مكتوب كامل</span></div>
  <div><b class="num" data-st="vocab">${grp(st.vocab)}</b><span>كلمة بالنطق الألماني</span></div>
  <div><b class="num" data-st="exercises">${grp(st.exercises)}</b><span>سؤال وتمرين</span></div>
  <div><b class="num" data-st="hours">${grp(Math.floor(st.minutes/60))}</b><span>ساعة دروس مكتوبة</span></div>
</div></div>

<section class="sect" id="road"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">الطريق</div><h2 class="h2">خمس مراحل، من أول درس حتى الخدمة</h2>
    <p>هنا الفرق. المواقع الأخرى كتوقف عند الامتحان. هنا كتكمل معاك حتى الملف والمقابلة والوصول. وكل مرحلة كتقول ليك شنو غادي تعرف دير فيها، وشنو كتفتح ليك اللي من بعدها.</p></div>
  <div class="rv">${roadRows()}</div>
  <div class="row rv" style="margin-top:1.3rem;gap:.5rem;flex-wrap:wrap">
    <a class="btn btn-navy" href="#/road">شوف الطريق كامل ${ICON.arrow}</a>
    <a class="btn btn-ghost" href="#/road/learn">ابدا من المرحلة 01</a>
  </div>
</div></section>

<section class="sect sect-alt"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">المسار</div><h2 class="h2">${lv.length} مستويات، من ${lv[0].name} إلى ${lv[lv.length-1].name}</h2>
    <p>${ready.length?`${lvNames(ready)} مفتوحة الآن بمحتوى مكتوب كامل.`:'لم نفتح أي مستوى بعد.'}${soon.length?` ${lvNames(soon)}: وحداتها مبنية ودروسها تُضاف تدريجياً.`:''}</p></div>
  <div class="rv">
    ${levelCards(lv,homeProg)}
  </div>
  <div class="rd-sec rv">
    <div class="kicker">وعلاش هاد المستويات</div>
    <h3 class="h3">كل مستوى، وشنو كتسوى بيه ف الملف</h3>
    <p class="small">المستوى ماشي غير رقم كتزيدو. كل مستوى كيسدّ حاجة معينة ف الطريق، وهاد الجدول كيقول شنو كيسدّ بالضبط، ومنين جبنا الخبر.</p>
    ${levelReasons()}
  </div>
</div></section>

<section class="sect"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">جرّب الآن</div><h2 class="h2">سمع جملة من الدرس الأول</h2>
    <p>هذه جمل حقيقية من الوحدة الأولى، بصوت ألماني مسجّل. اضغط على الزر واستمع.</p></div>
  <div class="rd-try rv">
    ${demoPanel}
    <div class="demo">
    ${demo.map((d,i)=>`<div class="demo-row">
      <button class="audio-btn" data-say="${esc(d.de)}" aria-label="اسمع">${ICON.speaker}</button>
      <div class="say">
        <div class="de">${esc(d.de)}</div>
        <div class="ar">${esc(d.ar)}</div>
      </div>
      <div class="r"><button class="btn btn-sm btn-ghost" data-reveal="${i}">الترجمة</button></div>
    </div>`).join('')}
    <div class="row-between" style="margin-top:var(--sp-5);flex-wrap:wrap;gap:.6rem">
      <span class="tiny">هذه ${demo.length} ${arN(demo.length,'sentence')} من أصل <span data-st="lessons">${st.lessons}</span> درساً. والباقي في المسار.</span>
      <a class="btn btn-sm btn-primary" href="#/lesson/a1-m01-l1">افتح الدرس كامل ${ICON.arrow}</a>
    </div>
    </div>
  </div>
</div></section>

<section class="sect sect-alt"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">داخل المنصة</div><h2 class="h2">كل ما تحتاجه في مكان واحد</h2></div>
  <div class="features rv">
    ${[
      ['book','دروس مكتوبة بالتفصيل','مفردات، وقاعدة مشروحة بجدول، وحوار، وتمارين تصحح نفسها.'],
      ['dict','قاموس بالنطق','كل كلمة معها الجنس (der/die/das)، والجمع، والترجمة، وصوت ألماني.'],
      ['cards','بطاقات المفردات','مراجعة ذكية: الكلمة التي أخطأت فيها تعود إليك أبكر.'],
      ['exam','امتحان بمؤقت','نماذج telc: قراءة، سمع، قواعد، كتابة، ومحادثة بنماذج جواب.'],
      ['calendar','خطة دراسة','أدخل هدفك ووقتك، وتقسم المنصة الوحدات على الأيام.'],
      ['chart','تتبع التقدم','نقاط، وشارات، وأيام متتالية، ونتائج الامتحانات في مكان واحد.']
    ].map(([ic,t,p])=>`<div class="feat"><div class="ic">${ICON[ic]||ICON.star}</div><b>${t}</b><p>${p}</p></div>`).join('')}
  </div>
</div></section>

<section class="sect"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">بصراحة</div><h2 class="h2">ما هو متوفر الآن، وما هو قادم</h2>
    <p>لن نبيعك شيئاً غير موجود. هذا ما يعمل اليوم، وهذا ما سيُضاف.</p></div>
  <div class="honest rv">
    <div class="honest-card now"><h3>${ICON.check} متوفر الآن، مجاناً</h3><ul>
      <li><span data-st="lessons">${st.lessons}</span> درساً كاملاً في ${ready.length} مستويات: مفردات، قواعد، حوارات، وتمارين</li>
      <li>قاموس <span data-st="words">${grp(st.words)}</span> كلمة بالنطق الألماني</li>
      <li>بطاقات مفردات بمراجعة متباعدة</li>
      <li><span data-st="exams">${st.exams}</span> <span data-st="examsLabel">${examsLabel(st.exams)}</span> بمؤقت<span data-st="examLevels">${levelsLabel()}</span> بنماذج جواب</li>
      <li>خطة دراسة حسب هدفك ووقتك</li>
      <li>شهادة إتمام داخلية لكل مستوى (من DeutschSahla، وليست من telc)</li>
    </ul></div>
    <div class="honest-card soon"><h3>${ICON.lock} ما زال غير جاهز</h3><ul>
      ${soon.length?`<li>محتوى ${lvNames(soon)} (${soon.reduce((n,x)=>n+x.lessons,0)} ${arN(soon.reduce((n,x)=>n+x.lessons,0),'lesson')}اً مخططاً، والدروس تُضاف)</li>`:''}
      <li>تصحيح الكتابة والمحادثة — الآن تقارن إجابتك بنموذج جواب</li>
      <li>تصحيح بشري من أستاذ</li>
      <li>جلسات مباشرة أسبوعية</li>
      <li>شهادة معتمدة من telc (لا توجد منصة تمنحها دون امتحان رسمي)</li>
      <li>الدفع أونلاين وتطبيق الموبايل</li>
    </ul></div>
  </div>
</div></section>

<section class="sect sect-alt" id="pricing"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">الدعم</div><h2 class="h2">كل شيء مفتوح. ومن أراد أن يدعمه، فله ذلك.</h2>
    <p>لا اشتراك، ولا بوابة دفع، ولا محتوى مقفل: كل ما على الموقع مفتوح بلا مقابل. والدعم اختياري، ويُتفق عليه في واتساب.</p></div>
  <div class="plans rv">
    <div class="plan">
      <div class="row-between"><div class="h3">المجاني</div><span class="chip chip-ok">مفتوح الآن</span></div>
      <div class="price">0 <small>درهم</small></div>
      <ul><li>كل الدروس المتوفرة (<span data-st="lessons">${st.lessons}</span> درساً في ${ready.length} مستويات)</li><li>القاموس كامل (<span data-st="words">${grp(st.words)}</span> كلمة)</li><li>بطاقات المفردات بلا حدود</li><li><span data-st="exams">${st.exams}</span> <span data-st="examsLabel">${examsLabel(st.exams)}</span> بمؤقت<span data-st="examLevels">${levelsLabel()}</span></li><li>خطة دراسة وشهادة إتمام داخلية</li></ul>
      <a class="btn btn-navy btn-block" href="#/learn">ابدأ الآن</a>
      <div class="note">بلا تسجيل: يُحفظ تقدمك في متصفحك.</div>
    </div>
    <div class="plan hot">
      <div class="row-between"><div class="h3" style="color:#F8F6EF">دعم الموقع</div><span class="chip chip-gold">اختياري</span></div>
      <p class="small" style="color:rgba(247,244,236,.75);margin:.55rem 0 .8rem">${SUPPORT_AMOUNTS.join(' أو ')} درهم، أو مبلغ آخر تكتبه. والدعم لا يفتح شيئاً مقفلاً: الموقع يبقى مفتوحاً للجميع.</p>
      <div class="sup-amts">
        ${SUPPORT_AMOUNTS.map(n=>`<a class="sup-amt" href="${waSupport(site.whatsapp,n)}" target="_blank" rel="noopener"><b>${n}</b><small>درهم</small></a>`).join('')}
        <a class="sup-amt sup-amt-other" href="#/premium">مبلغ آخر</a>
      </div>
      <a class="btn btn-primary btn-block" style="margin-top:.8rem" href="${wa}" target="_blank" rel="noopener">تواصل على واتساب</a>
      <div class="note">الدفع يُتفق عليه في واتساب: تحويل بنكي إلى CIH أو بطاقة Mastercard. ولا يُخصم أي مبلغ على الموقع.</div>
    </div>
  </div>
</div></section>

<section class="sect"><div class="wrap" style="max-width:820px">
  <div class="sect-head rv"><div class="kicker">أسئلة</div><h2 class="h2">أسئلة يطرحها الناس</h2></div>
  <div class="faq rv">
    ${[
      ['هل المحتوى كامل من A1 إلى C1؟',`${ready.length?`${lvNames(ready)} مكتوبة كاملة ومفتوحة الآن: ${ready.reduce((n,x)=>n+x.readyLessons,0)} ${arN(ready.reduce((n,x)=>n+x.readyLessons,0),'lesson')}اً في ${ready.reduce((n,x)=>n+x.readyModules,0)} ${arN(ready.reduce((n,x)=>n+x.readyModules,0),'module')}.`:'لم نفتح أي محتوى بعد.'}${soon.length?` ${lvNames(soon)}: وحداتها مبنية، لكن الدروس تُضاف تدريجياً.`:''} ولن نقول لك إن لدينا 600 درس ونحن لا نملكها.`],
      ['هل الشهادة معتمدة؟','لا. الشهادة التي تمنحها DeutschSahla هي شهادة إتمام داخلية تُظهر تقدمك، وليست شهادة telc رسمية. والشهادة الرسمية لا تُؤخذ إلا من امتحان telc في مركز معتمد.'],
      ['هل يجب أن أدفع لأبدأ؟','لا. كل ما على الموقع مفتوح ومجاني: الدروس، القاموس، البطاقات، والامتحانات التجريبية. ولا يوجد اشتراك ولا محتوى مقفل.'],
      ['هل يعمل بلا إنترنت؟','إذا حمّلت الصفحة مرة، يعمل بلا إنترنت: الدروس والقواعد والتمارين محفوظة. والملفات الصوتية تُحفظ بعد أول استماع.'],
      ['هل يوجد أستاذ يصحح لي؟','الآن لا. الكتابة والمحادثة لهما نموذج جواب ومعايير تصحيح تقارن بها إجابتك، ولا نبيع تصحيحاً بشرياً.'],
      ['كم من الوقت أحتاج؟','15 دقيقة في اليوم كافية. و24 درساً في A1 تُوزَّع على 6 أسابيع إذا درست درساً كل يومين.']
    ].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
  </div>
</div></section>

<footer class="foot"><div class="wrap">
  <div class="foot-in">
    <div>
      <div class="brand">${MARK}<span class="brand-name" style="color:#F8F6EF">DeutschSahla</span></div>
      <p style="max-width:34ch">${site.tagline}</p>
      <p class="tiny" style="margin-top:.6rem">مبني على منهج CEFR وبنية امتحانات telc. وليس تابعاً لـ telc.</p>
    </div>
    <div><h4>المنصة</h4><ul>
      <li><a href="#/road">الطريق إلى ألمانيا</a></li><li><a href="#/learn">المسار والدروس</a></li><li><a href="#/dict">القاموس</a></li>
      <li><a href="#/cards">البطاقات</a></li><li><a href="#/exam">الامتحانات</a></li>
    </ul></div>
    <div><h4>تواصل</h4><ul>
      <li><a href="#/contact">تواصل مع المطوّر</a></li>
      <li><a href="${CHANNEL_URL}" target="_blank" rel="noopener">قناة واتساب</a></li>
      <li><a href="${wa}" target="_blank" rel="noopener">واتساب</a></li>
      <li><a href="#/placement">اختبار المستوى</a></li>
      <li><a href="#/plan">خطة الدراسة</a></li>
      <li><a href="#/premium">الدعم والشكر</a></li>
      <li><a href="#/download">ثبّت التطبيق</a></li>
      <li><a href="#/sources">المصادر والتراخيص</a></li>
    </ul></div>
  </div>
  <p class="foot-support">الموقع مجاني: بلا تسجيل، وبلا إعلانات، وكل المحتوى مفتوح. ومن أراد أن يدعمه كان شريكاً في نفعه وأجره — <a href="${wa}" target="_blank" rel="noopener">واتساب <bdi dir="ltr">${NUM}</bdi></a>.</p>
  <div class="foot-bottom"><span>© ${new Date().getFullYear()} DeutschSahla</span>
    <span class="visits" data-visits hidden></span>
    <span>صُنع للمتعلمين العرب في ألمانيا</span></div>
</div></footer>`;

  /* the landing page is the screen he opens first, so it carries the same bar:
     without it the entry screen has no navigation at all */
  return {html:`<main id="main">${html}</main>${tabbar('home')}`,mount:(el)=>{
    /* the count is the last thing on the page and the last thing fetched */
    paintVisits(el);
    /* the numbers the first screen does not need are fetched after it is painted:
       dictionary, exam papers, audio manifest - about 800KB that used to sit in
       front of the hero */
    const fill=()=>{
      /* one small file, computed at build time from the same sources: no dictionary,
         no exam papers, no audio manifest and no 120 lesson files on this screen */
      D.statsFile().then(s2=>{
        const set=(k,v)=>{el.querySelectorAll(`[data-st="${k}"]`).forEach(n=>{n.textContent=typeof v==='number'?grp(v):v;});};
        set('lessons',s2.lessons);set('vocab',s2.vocab);set('exercises',s2.exercises);
        /* the hours are the lessons' own minutes, never rounded up: 38.6 hours is 38 */
        set('hours',Math.floor(s2.minutes/60));set('words',s2.words);
        const n=s2.exams||0;
        set('exams',n);
        set('examsLabel',n===1?'امتحان تجريبي':(n===2?'امتحانين تجريبيين':'امتحانات تجريبية'));
        set('audio',s2.audioFiles||0);
        const lvls=s2.examLevels||[];
        set('examLevels',lvls.length?' ('+lvls.join(' · ')+')':'');
      }).catch(()=>{});
    };
    if('requestIdleCallback' in window)requestIdleCallback(fill,{timeout:1200});else setTimeout(fill,300);
    /* the hero exercise answers itself — the product, working */
    mountQuickStart(el,{lesson:nl.lesson,lesson13});
    const q=el.querySelector('#dpq');
    if(!q)return;
    const a=+q.dataset.a, why=el.querySelector('#dpwhy'), rule=why?why.innerHTML:'';
    q.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{
      if(q.dataset.done)return;
      q.dataset.done='1';
      const j=+b.dataset.pick;
      q.querySelectorAll('[data-pick]').forEach(x=>{x.disabled=true;});
      b.classList.add(j===a?'right':'wrong');
      if(j!==a)q.querySelector(`[data-pick="${a}"]`).classList.add('right');
      /* a wrong pick says in words what it was and what the right one is, before the rule */
      if(why&&rule.trim()){
        const txt=n=>n.querySelector('span:last-child').textContent.trim();
        why.innerHTML=(j!==a?`<span class="ex-say-t">إجابتك «${esc(txt(b))}» غير صحيحة — الصحيح «${esc(txt(q.querySelector('[data-pick="'+a+'"]')))}».</span> `:'')+rule;
        why.hidden=false;
      }
    }));
  }};
}
