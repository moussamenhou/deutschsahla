/* DeutschSahla — the road page and the five stage pages
   ============================================================================
   One renderer for the road, used twice: as the section on the landing (compact
   rows) and as the full page at #/road. The stage pages reuse the same block with
   its facts and its source lines, so a stage is never described two ways.
   ============================================================================ */
import {ICON, esc, mix} from '../core.js';
import {shell} from '../ui.js';
import {STAGES, LEVELS, SRC, CHECKED, stage, nextStage, prevStage} from '../spine.js';

/* one source line: the name, the link, and the day we read it */
const srcLine = key => {
  const s = SRC[key];
  if (!s) return '';
  return `<span class="rd-src">المصدر: <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a> · تحقق ${esc(CHECKED)}</span>`;
};

/* A stage offers one action, not a wall of them. The first link is the thing that does
   the stage, so it is the button; everything else is a plain text link beside it. Five
   equal-weight buttons with the same arrow is not a choice. */
const primaryLink = a => `<a class="btn btn-navy" href="${esc(a.href)}"${
  a.ext ? ' target="_blank" rel="noopener"' : ''
}>${mix(esc(a.label))}${a.ext ? ' <span aria-hidden="true">↗</span>' : ICON.arrow}</a>`;

const textLink = a => `<a class="rd-tlink" href="${esc(a.href)}"${
  a.ext ? ' target="_blank" rel="noopener"' : ''
}>${mix(esc(a.label))}${a.ext ? ' <span aria-hidden="true">↗</span>' : ''}</a>`;

const acts = (s, {full = false} = {}) => {
  const [first, ...rest] = s.links;
  if (!first) return '';
  const more = rest.map(textLink);
  if (!full) more.push(`<a class="rd-tlink" href="#/road/${esc(s.id)}">تفاصيل المرحلة</a>`);
  return `<div class="rd-acts">${primaryLink(first)}${
    more.length ? `<span class="rd-tlinks">${more.join('<span class="rd-dot" aria-hidden="true">·</span>')}</span>` : ''}</div>`;
};

const chips = s => `<span class="rd-chips"><span class="chip">${mix(esc(s.range))}</span>${
  s.free ? '<span class="chip chip-ok">مجاني</span>' : '<span class="chip chip-gold">فيه جزء مؤدى</span>'}</span>`;

const facts = list => (list && list.length)
  ? `<div class="rd-facts">${list.map(f => `<div class="rd-fact">
      <div class="k">${mix(esc(f.k))}</div>
      <div class="v">${mix(esc(f.v))}${f.src ? srcLine(f.src) : ''}</div>
    </div>`).join('')}</div>`
  : '';

/* ---------- one stage ----------
   heading: the road page gives every stage an h2; a stage page already has its h1
   in the page head, so it passes heading:false and does not repeat it. */
function block(s, {heading = true, full = false} = {}) {
  return `<article class="rd-stage${heading ? '' : ' rd-stage-solo'}" id="rd-${esc(s.id)}">
    ${heading ? `<div class="rd-num" aria-hidden="true">${esc(s.n)}</div>` : ''}
    <div class="rd-body">
      ${heading ? `<div class="rd-h"><h2 class="h3">${esc(s.title)}</h2>${chips(s)}</div>` : ''}
      ${heading ? `<div class="rd-tag">${esc(s.tag)}</div>` : ''}
      ${heading ? `<p class="rd-lead">${esc(s.lead)}</p>` : ''}
      <div class="rd-pair">
        <div class="rd-col"><h3>شنو كتعرف دير هنا</h3><ul>${s.can.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="rd-col rd-col-next"><h3>شنو كتفتح ليك</h3><ul>${s.opens.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </div>
      ${full ? facts(s.facts) : ''}
      ${acts(s, {full})}
      ${full ? `<p class="rd-note">${esc(s.note)}</p>` : ''}
    </div>
  </article>`;
}

/* ---------- the compact rows the landing carries ----------
   The landing must not become a second road page: one line of what the stage does,
   one line of what it unlocks, and the door. */
export function roadRows() {
  return `<div class="rd-list">${STAGES.map(s => `<article class="rd-stage" id="rd-${esc(s.id)}">
    <div class="rd-num" aria-hidden="true">${esc(s.n)}</div>
    <div class="rd-body">
      <div class="rd-h"><h3 class="h4">${esc(s.title)}</h3>${chips(s)}</div>
      <p class="rd-lead">${esc(s.oneline)}</p>
      <div class="rd-pair" style="margin-top:.7rem">
        <div class="rd-col"><ul><li>${esc(s.can[0])}</li></ul></div>
        <div class="rd-col rd-col-next"><ul><li>${esc(s.opens[0])}</li></ul></div>
      </div>
      ${acts(s)}
    </div>
  </article>`).join('')}</div>`;
}

/* ---------- what each level is worth ---------- */
export function levelReasons() {
  return `<div class="rd-levels">${LEVELS.map(l => `<div class="rd-lv${l.none ? ' none' : ''}">
    <div><span class="code">${esc(l.code)}</span><span class="nm">${esc(l.name)}</span></div>
    <div class="can">${esc(l.can)}</div>
    <div class="buys">${esc(l.buys)}${l.src ? srcLine(l.src) : ''}</div>
  </div>`).join('')}</div>`;
}

/* ---------- #/road ---------- */
export async function roadIndex() {
  return shell(`<div class="page page-narrow">
    <div class="page-head">
      <div class="kicker">الطريق · خمس مراحل</div>
      <h1 class="h2">من «بغيت نتعلم الألمانية» حتى «وصلت لألمانيا وخدمت»</h1>
      <p class="lead" style="margin:0">هذا ماشي غير كورس ألمانية. هاد الموقع كيمشي معاك مرحلة بمرحلة، وكل مرحلة كتقول ليك شنو غادي تعرف دير فيها، وشنو كتفتح ليك اللي من بعدها. الألمانية مرحلة وحدة من خمس — وهي اللي كتفتح الباقي.</p>
    </div>

    <nav class="rd-map" aria-label="مراحل الطريق">${STAGES.map(s =>
      `<a href="#rd-${esc(s.id)}"><span class="n">${esc(s.n)}</span>${esc(s.title)}</a>`).join('')}</nav>

    <div class="rd-list">${STAGES.map(s => block(s)).join('')}</div>

    <section class="rd-sec">
      <div class="kicker">المستويات</div>
      <h2 class="h3">كل مستوى، وشنو كتسوى بيه ف الملف</h2>
      <p class="small">المستوى ماشي غير رقم كتزيدو. كل مستوى كيسدّ حاجة معينة، وهاد الجدول كيقول شنو كيسدّ بالضبط، ومنين جبنا الخبر. الأرقام والشروط اللي ما لقيناش ليها مصدر رسمي، ما كتبناهش.</p>
      ${levelReasons()}
      <p class="rd-note">آخر تحقق من الشروط والرسوم: ${esc(CHECKED)}. هاد الشروط كتتبدل: قبل ما تخلص ولا تسجل فامتحان، ارجع للرابط اللي فكل سطر.</p>
    </section>

    <section class="rd-sec">
      <div class="kicker">الطريقة</div>
      <h2 class="h3">كيفاش كنختارو شنو كنكتبو</h2>
      <ul class="rd-col" style="margin-top:.6rem">
        <li>كل شرط وكل رقم معاه المصدر الرسمي ديالو والتاريخ اللي تحققنا فيه.</li>
        <li>ما كاينش هنا وعد بفيزا ولا ضمان بعقد: القرار ديال السفارة والمشغّل.</li>
        <li>ما كاينش شهادة «معتمدة» كندّعيوها، ولا أرقام طلبة، ولا شهادات مزيفة.</li>
        <li>اللي ما لقيناش ليه مصدر، كنقولو إننا ما لقيناهش، وكنسكتو عليه.</li>
      </ul>
      <div class="rd-acts">
        <a class="btn btn-navy" href="#/learn">ابدا من المرحلة 01 ${ICON.arrow}</a>
        <a class="btn btn-ghost" href="#/">ارجع للرئيسية</a>
      </div>
    </section>
  </div>`, {active: 'road'});
}

/* ---------- #/road/<stage> ---------- */
export async function stagePage(id) {
  const s = stage(id);
  if (!s) {
    return shell(`<div class="page page-narrow">
      <div class="page-head"><div class="kicker">404</div><h1 class="h2">هاد المرحلة ما كايناش</h1>
        <p class="lead" style="margin:0">الطريق فيه خمس مراحل، وهاد الرابط ما كيمشي لحتى وحدة فيهم.</p></div>
      <div class="rd-acts"><a class="btn btn-navy" href="#/road">شوف الطريق كامل</a><a class="btn btn-ghost" href="#/">الرئيسية</a></div>
    </div>`, {active: 'road'});
  }
  const n = nextStage(s.id), p = prevStage(s.id);
  return shell(`<div class="page page-narrow">
    <div class="page-head">
      <div class="kicker">الطريق · المرحلة ${esc(s.n)} من 05</div>
      <h1 class="h2">${esc(s.title)}</h1>
      <div class="row" style="gap:.4rem;flex-wrap:wrap;margin-top:.2rem">${chips(s)}</div>
      <div class="rd-tag">${esc(s.tag)}</div>
      <p class="lead" style="margin:.4rem 0 0">${esc(s.lead)}</p>
    </div>

    ${block(s, {heading: false, full: true})}

    ${s.id === 'learn' ? `<section class="rd-sec">
      <div class="kicker">وعلاش هاد المستويات</div>
      <h2 class="h3">شنو كتعرف دير بكل مستوى، وشنو كتسوى بيه</h2>
      <p class="small">الدروس كتوصل بك حتى B2. وهاد الجدول كيقول ليك علاش كل مستوى كاين: شنو كتعرف دير بيه، وشنو كيسدّ ليك ف الملف — بمصدره.</p>
      ${levelReasons()}
    </section>` : ''}

    <nav class="rd-nav" aria-label="باقي المراحل">
      ${p ? `<a href="#/road/${esc(p.id)}"><span class="k">المرحلة اللي قبل</span><span class="t">${esc(p.n)} · ${esc(p.title)}</span></a>` : '<span></span>'}
      ${n ? `<a href="#/road/${esc(n.id)}"><span class="k">المرحلة اللي من بعد</span><span class="t">${esc(n.n)} · ${esc(n.title)}</span></a>`
           : `<a href="#/road"><span class="k">الطريق كامل</span><span class="t">شوف الخمس مراحل</span></a>`}
    </nav>
  </div>`, {active: 'road'});
}
