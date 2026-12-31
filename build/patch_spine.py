#!/usr/bin/env python3
"""DeutschSahla — apply the «الطريق» spine as a delta, with assertions.

Based on queue/6-band (tip 88b5a52). Every replacement asserts its anchor exists
exactly once, so this either applies cleanly or stops and names the anchor that
moved — which is what it did when the build workshop took over the hero CTA.

    python3 build/patch_spine.py .            # apply
    python3 build/patch_spine.py . --check    # report anchors, write nothing

The new files (spine.js, pages/road.js, road.css, build/shell/40-road.json) are
authored separately.
"""
import sys, os, io, re

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
ROOT = ARGS[0] if ARGS else '.'
CHECK_ONLY = '--check' in sys.argv
fails = []


def read(p):
    with io.open(p, encoding='utf-8') as f:
        return f.read()


def write(p, s):
    if CHECK_ONLY:
        return
    with io.open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)


def sub(text, old, new, label, count=1):
    n = text.count(old)
    if n != count:
        fails.append('%s: expected %d occurrence(s), found %d' % (label, count, n))
        return text
    return text.replace(old, new)


# ============================================================ app.js — the routes
p = os.path.join(ROOT, 'assets/js/app.js')
s = read(p)
s = sub(s, "  home:      ()=>import('./pages/home.js').then(m=>m.default),",
        "  home:      ()=>import('./pages/home.js').then(m=>m.default),\n"
        "  roadIndex: ()=>import('./pages/road.js').then(m=>m.roadIndex),\n"
        "  stagePage: ()=>import('./pages/road.js').then(m=>m.stagePage),",
        'app.js P map')
s = sub(s, "  [/^\\/?$/,'home'],",
        "  [/^\\/?$/,'home'],\n"
        "  [/^\\/road\\/?$/,'roadIndex'],\n"
        "  [/^\\/road\\/([a-z0-9-]+)\\/?$/,'stagePage'],",
        'app.js routes')
write(p, s)

# ============================================================ ui.js — one nav slot
p = os.path.join(ROOT, 'assets/js/ui.js')
s = read(p)
s = sub(s, "'work','contact'];", "'work','road','contact'];", 'ui.js MORE_IDS')
write(p, s)

# ============================================================ meta.js — honest tab
p = os.path.join(ROOT, 'assets/js/meta.js')
s = read(p)
s = sub(s, "const OTHER = {\n",
        "const OTHER = {\n"
        "  road: {\n"
        "    title: 'الطريق إلى ألمانيا، من أول درس حتى الخدمة',\n"
        "    desc: 'خمس مراحل: تعلّم الألمانية، أثبت المستوى، ابنِ الملف، تحضّر المقابلة، وتوصل وتخدم. كل مرحلة بمعناها، وكل شرط بمصدره الرسمي وتاريخ تحققه.'\n"
        "  },\n",
        'meta.js OTHER.road')
write(p, s)

# ============================================================ the three shells
# road.css goes into all three: the route table is shared, so /en/ and /fr/ can reach
# #/road and must not render it unstyled. Only /de/ links to it, which is where it belongs.
for site in ('de', 'en', 'fr'):
    p = os.path.join(ROOT, site, 'index.html')
    s = read(p)
    s = sub(s, '<link rel="stylesheet" href="../assets/css/landing.css">',
            '<link rel="stylesheet" href="../assets/css/landing.css">\n<link rel="stylesheet" href="../assets/css/road.css">',
            site + '/index.html road.css')
    write(p, s)

# ============================================================ home.js — the landing
HP = os.path.join(ROOT, 'assets/js/pages/home.js')
h = read(HP)

h = sub(h, "import {paintVisits} from '../counter.js';",
        "import {paintVisits} from '../counter.js';\nimport {STAGES} from '../spine.js';\nimport {roadRows, levelReasons} from './road.js';",
        'home.js imports')

# 1. the hero copy. The quick-start block under it belongs to the build workshop and
#    is left exactly as it is: it opens the lesson the reader is actually on.
HERO_OLD = '''      <div class="kicker">${mix(esc('منهج '))}<span class="k-brand">telc</span>${mix(esc(' · A1 → C1 · بالعربية'))}</div>
      <h1 class="disp">الألمانية من الصفر،<br><em>إلى C1</em> بالعربية.</h1>
      <p class="lead">دروس مكتوبة كاملة، قاموس بالنطق الألماني، بطاقات مفردات، وامتحانات تجريبية بمؤقت — كل ذلك في مكان واحد، ويعمل على الهاتف حتى بلا إنترنت.</p>'''
HERO_NEW = '''      <div class="kicker">${mix(esc('الطريق إلى ألمانيا · خمس مراحل'))}</div>
      <h1 class="disp">من «بغيت نتعلم الألمانية»<br><em>حتى «وصلت لألمانيا وخدمت»</em></h1>
      <p class="lead">ماشي غير كورس ألمانية: تتعلم اللغة، تثبت المستوى، تبني الملف، تحضّر المقابلة، وتوصل وتخدم. الألمانية مرحلة وحدة من خمس، وهي اللي كتفتح الباقي.</p>'''
h = sub(h, HERO_OLD, HERO_NEW, 'home.js hero copy')

# 2. the four-skill strip leaves the hero for one road door. The component is untouched
#    and still used on the level pages (learn.js).
SKILL_OLD = '''      <!-- the four skills named the way telc names them, each one a direct way in -->
      ${skillStrip()}
    </div>'''
SKILL_NEW = '''      <!-- the road is the second door out of the first screen: the quick start opens
           the lesson you are on, this opens the whole path -->
      <div class="hero-cta" style="margin-top:1.15rem">
        <a class="btn btn-ghost btn-lg" href="#/road">شوف الطريق كامل · خمس مراحل ${ICON.arrow}</a>
      </div>
      <!-- the four skills stay, named the way telc names them and in exam order: they were
           asked for by name, and a launch is the wrong place to quietly drop them -->
      ${skillStrip()}
    </div>'''
h = sub(h, SKILL_OLD, SKILL_NEW, 'home.js skill strip -> road door')

# 3. the demo panel leaves the hero so the road can take the first screen; it moves down
#    into «جرّب الآن», where a working exercise belongs. Defined once, used once.
PANEL = '''    <div class="demo-panel" aria-label="عيّنة من الدرس الأول">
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
    </div>'''
RAIL = '''    <div class="rd-panel" aria-label="مراحل الطريق الخمس">
      <div class="rd-panel-h">
        <div class="t">الطريق إلى ألمانيا<span>THE ROAD</span></div>
        <div class="c">05 · مراحل</div>
      </div>
      ${STAGES.map(s=>`<a class="rd-item" href="#/road/${s.id}">
        <span class="n">${s.n}</span>
        <span class="t"><b>${esc(s.title)}</b><i>${esc(s.oneline)}</i></span>
        <span class="go">${ICON.arrow}</span>
      </a>`).join('')}
    </div>'''
h = sub(h, PANEL, RAIL, 'home.js hero rail')

h = sub(h, "  const html=`", "  const demoPanel=`" + PANEL + "`;\n\n  const html=`", 'home.js demoPanel const')

# 4. the nav row gains the road as its first entry
h = sub(h, '<a href="#/learn">المسار</a><a href="#/dict">القاموس</a>',
        '<a href="#/road">الطريق</a><a href="#/learn">المسار</a><a href="#/dict">القاموس</a>',
        'home.js nav')

# 5. the four generic study steps were the old shape of the same idea: replaced, not added
STEPS_OLD = '''<section class="sect"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">كيف يعمل</div><h2 class="h2">أربع خطوات، وبلا تعقيد</h2>
    <p>لا تسجيل ولا التزام. حدّد مستواك، واتبع المسار، وتدرّب كل يوم نحو 15 دقيقة.</p></div>
  <div class="steps rv">
    <div class="step"><div class="n">01</div><b>حدد مستواك</b><p>اختبار من 34 سؤالاً من A1 إلى C1، يحدد لك المستوى الذي تبدأ منه.</p></div>
    <div class="step"><div class="n">02</div><b>تبع المسار</b><p>وحدات مرتبة: مفردات، وقاعدة، وحوار، وتمارين في كل درس.</p></div>
    <div class="step"><div class="n">03</div><b>تمرن كل نهار</b><p>بطاقات المفردات تعيد عليك الكلمات في الوقت المناسب.</p></div>
    <div class="step"><div class="n">04</div><b>جرب الامتحان</b><p>نماذج telc بمؤقت، وتصحيح مع شرح كل جواب.</p></div>
  </div>
</div></section>'''
STEPS_NEW = '''<section class="sect" id="road"><div class="wrap">
  <div class="sect-head rv"><div class="kicker">الطريق</div><h2 class="h2">خمس مراحل، من أول درس حتى الخدمة</h2>
    <p>هنا الفرق. المواقع الأخرى كتوقف عند الامتحان. هنا كتكمل معاك حتى الملف والمقابلة والوصول. وكل مرحلة كتقول ليك شنو غادي تعرف دير فيها، وشنو كتفتح ليك اللي من بعدها.</p></div>
  <div class="rv">${roadRows()}</div>
  <div class="row rv" style="margin-top:1.3rem;gap:.5rem;flex-wrap:wrap">
    <a class="btn btn-navy" href="#/road">شوف الطريق كامل ${ICON.arrow}</a>
    <a class="btn btn-ghost" href="#/road/learn">ابدا من المرحلة 01</a>
  </div>
</div></section>'''
h = sub(h, STEPS_OLD, STEPS_NEW, 'home.js steps -> road')

# 6. the levels get a reason to exist, under the cards that already show them
LEVELS_OLD = '''  <div class="rv">
    ${levelCards(lv,homeProg)}
  </div>
</div></section>'''
LEVELS_NEW = '''  <div class="rv">
    ${levelCards(lv,homeProg)}
  </div>
  <div class="rd-sec rv">
    <div class="kicker">وعلاش هاد المستويات</div>
    <h3 class="h3">كل مستوى، وشنو كتسوى بيه ف الملف</h3>
    <p class="small">المستوى ماشي غير رقم كتزيدو. كل مستوى كيسدّ حاجة معينة ف الطريق، وهاد الجدول كيقول شنو كيسدّ بالضبط، ومنين جبنا الخبر.</p>
    ${levelReasons()}
  </div>
</div></section>'''
h = sub(h, LEVELS_OLD, LEVELS_NEW, 'home.js level reasons')

# 7. the try-it section: the working exercise, next to the real dialogue
h = sub(h, '  <div class="demo rv">', '  <div class="rd-try rv">\n    ${demoPanel}\n    <div class="demo">', 'home.js try-it open')
h = sub(h, '''      <a class="btn btn-sm btn-primary" href="#/lesson/a1-m01-l1">افتح الدرس كامل ${ICON.arrow}</a>
    </div>
  </div>''', '''      <a class="btn btn-sm btn-primary" href="#/lesson/a1-m01-l1">افتح الدرس كامل ${ICON.arrow}</a>
    </div>
    </div>
  </div>''', 'home.js try-it close')

# 8. the footer: the road is a place you can go back to
h = sub(h, '<li><a href="#/learn">المسار والدروس</a></li>',
        '<li><a href="#/road">الطريق إلى ألمانيا</a></li><li><a href="#/learn">المسار والدروس</a></li>',
        'home.js footer')

write(HP, h)

# ============================================================ seo_lessons.py — the static home block
# The visible landing is home.js. This is the crawler-facing and no-JS line, and it has
# to tell the same story: if only one changes, Google keeps advertising the old one.
SP = os.path.join(ROOT, 'build/seo_lessons.py')
sp = read(SP)

NEW_BLOCK = """HOME_BLOCK = '''<section id="seo-home" dir="rtl" lang="ar">
<style>
#seo-home{{max-width:44rem;margin:0 auto;padding:1.4rem 1.15rem 2.2rem;font-family:'Cairo',system-ui,sans-serif;
color:#0C1526;background:#FAF8F2;line-height:1.8}}
#seo-home h1{{font-family:'Tajawal','Cairo',system-ui,sans-serif;font-weight:800;font-size:clamp(1.35rem,5.6vw,1.9rem);
line-height:1.35;margin:0 0 .7rem}}
#seo-home p{{font-size:1rem;color:#2A3448;margin:.6rem 0}}
#seo-home ul{{list-style:none;padding:0;margin:.9rem 0;display:grid;gap:.45rem}}
#seo-home li a{{display:block;padding:.62rem .8rem;border:1px solid rgba(12,21,38,.12);border-radius:12px;
background:#fff;color:#0F2142;text-decoration:none;font-weight:700;font-size:.97rem}}
#seo-home li span{{display:block;font-weight:400;font-size:.85rem;color:#5C6679;margin-top:.15rem}}
#seo-home .lvl{{display:flex;flex-wrap:wrap;gap:.4rem;margin:.6rem 0 0}}
#seo-home .lvl a{{padding:.35rem .7rem;border:1px solid rgba(216,166,43,.5);border-radius:999px;
color:#0F2142;text-decoration:none;font-size:.9rem;font-weight:700;background:#FBF1D6}}
#seo-home .more{{font-size:.88rem;color:#5C6679;margin:1rem 0 0;line-height:2.1}}
#seo-home .more a{{color:#0F2142;text-decoration:underline;text-underline-offset:2px}}
</style>
<h1>تعلّم الألمانية بالعربية، والطريق كامل حتى العمل في ألمانيا</h1>
<p>هذا ماشي غير كورس ألمانية. {n} درساً من A1 إلى C1، ثم امتحان تجريبي، ثم سيرة ورسالة بالألمانية،
ثم تحضير المقابلة، ثم الوصول والعمل: خمس مراحل، كل واحدة كتقول ليك شنو كتعرف دير فيها وشنو كتفتح ليك
اللي من بعدها. كل شيء مفتوح، ويعمل على الهاتف حتى بلا إنترنت.</p>
<ul>
<li><a href="learn/">01 · تعلّم الألمانية ({n} درساً)<span>مفردات بالنطق، قواعد مشروحة، حوارات، وتمارين</span></a></li>
<li><a href="exam/">02 · أثبت المستوى<span>امتحانات telc تجريبية بمؤقت، وتصحيح مع الشرح</span></a></li>
<li><a href="https://moussamenhou.github.io/bewerbung-sahla/">03 · ابنِ الملف بالألمانية<span>سيرة مجانية، ورسالة على قياس الإعلان</span></a></li>
<li><a href="https://moussamenhou.github.io/sahla/">04 · تحضّر المقابلة<span>33 سؤالاً بجواب ألماني، وتمرين بصوتك</span></a></li>
<li><a href="guides/sprachniveau-visum/">05 · توصل وتخدم<span>شحال من الألمانية كتطلب الفيزا، وشنو كيتسنى منك</span></a></li>
</ul>
<div class="lvl"><a href="learn/a1/">A1</a><a href="learn/a2/">A2</a><a href="learn/b1/">B1</a>
<a href="learn/b2/">B2</a><a href="learn/c1/">C1</a></div>
<p class="more"><a href="start/">خطة {a1} يوماً</a> · <a href="lessons/">كل الدروس ({n})</a> ·
<a href="grammatik/">القواعد ({g})</a> · <a href="wortschatz/">القاموس ({w} كلمة)</a> ·
<a href="stories/">القصص والأفلام ({f})</a></p>
</section>'''"""

m = re.search(r"HOME_BLOCK = '''<section id=\"seo-home\".*?</section>'''", sp, re.S)
if not m:
    fails.append('seo_lessons.py: HOME_BLOCK literal not found')
else:
    sp = sp[:m.start()] + NEW_BLOCK + sp[m.end():]
write(SP, sp)

# ============================================================ de/index.html — the block itself
# inject_home() returns 'already' when the block is present, so the template above only
# takes effect on a fresh build. The served file is replaced here with the same text.
DP = os.path.join(ROOT, 'de/index.html')
d = read(DP)
m = re.search(r'<section id="seo-home".*?</section>', d, re.S)
if not m:
    fails.append('de/index.html: seo-home block not found')
else:
    old_block = m.group(0)
    nums = {
        'n': re.search(r'(\d+) درساً من A1 إلى C1', old_block),
        'a1': re.search(r'خطة (\d+) يوماً', old_block),
        'g': re.search(r'القواعد \((\d+)\)', old_block),
        'w': re.search(r'القاموس \((\d+) كلمة\)', old_block),
        'f': re.search(r'القصص والأفلام \((\d+)\)', old_block),
    }
    missing = [k for k, v in nums.items() if not v]
    if missing:
        fails.append('de/index.html: could not read stats %s from the current block' % missing)
    else:
        stats = {k: v.group(1) for k, v in nums.items()}
        body = NEW_BLOCK.split("HOME_BLOCK = '''", 1)[1].rsplit("'''", 1)[0]
        d = d[:m.start()] + body.format(**stats) + d[m.end():]
        write(DP, d)

# ============================================================ the sixth manifest
MAN = os.path.join(ROOT, 'build/shell/40-road.json')
manifest = '''{
 "owner": "road",
 "note": "The «الطريق» spine: the stages data, its renderer and its stylesheet. road.css is loaded by de/, en/ and fr/index.html because the route table is shared; only /de/ links to it. No worker and no VERSION here: build/stamp_sw.py unions this into the shell list.",
 "paths": [
  "assets/css/road.css",
  "assets/js/spine.js",
  "assets/js/pages/road.js"
 ]
}
'''
if not os.path.exists(MAN):
    write(MAN, manifest)
else:
    fails.append('build/shell/40-road.json already exists')

# ============================================================ report
if fails:
    print('FAILED%s:' % (' (check only, nothing written)' if CHECK_ONLY else ''))
    for f in fails:
        print('  -', f)
    sys.exit(1)
print('ok%s: app.js ui.js meta.js de|en|fr/index.html home.js seo_lessons.py de/index.html build/shell/40-road.json'
      % (' (check only, nothing written)' if CHECK_ONLY else ''))
