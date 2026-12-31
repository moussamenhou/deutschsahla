#!/usr/bin/env python3
"""DeutschSahla — the pages that make what already exists legible.

build/seo_pages.py gave the site ten crawlable URLs (home, the path, five levels, the exam
hub, two guides). Everything else the platform holds — 130 written lessons, 25 short films,
1.307 dictionary words, 130 grammar topics, five telc mock exams — lives behind `#/…`
fragments, and a fragment is not a URL a search engine indexes.

This script writes those pages as real files:

    /de/start/              the A1 30-day plan (one page for the biggest query)
    /de/lessons/            every lesson, by level and module, with its real title
    /de/lesson/<id>/        130 lesson pages: goals, vocabulary, grammar, dialogue, exercises
    /de/grammatik/          the 130 grammar topics, by level, each pointing at its lesson
    /de/wortschatz/         the dictionary hub, one page per first letter
    /de/wortschatz/<l>/     the words under that letter, each pointing at the lesson that teaches it
    /de/stories/            the 25 films
    /de/story/<slug>/       one page per film, with its German transcript
    /de/exam/<level>/       one page per telc mock: parts, minutes, points, pass mark
    /de/feed.xml            RSS for the films, so a new one is discoverable the day it lands

It also rewrites sitemap.xml to carry all of them, repoints the lesson links in the level
pages from `#/lesson/…` to the real pages, adds a section nav to every generated page, and
puts a readable, crawlable block inside the app shell at /de/ (which today ships an empty
<div id="app">, so a crawler sees a blank page at the site's strongest URL).

    python3 build/seo_pages.py && python3 build/seo_lessons.py
    python3 build/seo_lessons.py --base http://localhost:8101/ --out /tmp/preview
    python3 build/seo_lessons.py --check            # every internal link resolves to a file

Only reads de/data/*.json. Never touches the German content, the app's JS, or its CSS.
"""
import argparse
import json
import os
import re
import sys
from datetime import datetime, timezone
from urllib.parse import urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seo_pages as S  # head, chrome_top, chrome_bottom, load, write, sitemap, esc, fmtn

ROOT = S.ROOT
esc = S.esc
fmtn = S.fmtn
load = S.load

LEVEL_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1']
LEVEL_WORD = {'a1': 'A1', 'a2': 'A2', 'b1': 'B1', 'b2': 'B2', 'c1': 'C1'}
LETTERS = list('abcdefghijklmnopqrstuvwxyz')
LETTER_FOLD = {'ä': 'a', 'ö': 'o', 'ü': 'u', 'ß': 's', 'é': 'e', 'è': 'e', 'à': 'a', 'ç': 'c'}


# ---------------------------------------------------------------- helpers

def ltr(s):
    """German text inside an Arabic line: its own direction, its own font."""
    return f'<span class="ltr" lang="de">{esc(s)}</span>'


def ltr_block(s):
    return f'<p class="ltrb" dir="ltr" lang="de">{esc(s)}</p>'



LATIN_RUN = re.compile(r'([A-Za-z\u00c0-\u024f0-9_\'"„“”][A-Za-z\u00c0-\u024f0-9_\'"„“” \t\.,;:!?\-–—/()]*)')


def mix(s):
    """Arabic text with German words inside it. Each Latin run gets its own direction,
    or the bidi algorithm moves the punctuation to the wrong end of the line."""
    s = s or ''
    out, pos = [], 0
    for m in LATIN_RUN.finditer(s):
        run = m.group(1)
        core = run.rstrip()
        tail = run[len(core):]
        out.append(esc(s[pos:m.start()]))
        out.append(f'<bdi dir="ltr" lang="de">{esc(core)}</bdi>')
        out.append(esc(tail))
        pos = m.end()
    out.append(esc(s[pos:]))
    return ''.join(out)


def tbl(cols, rows):
    head = ''.join(f'<th>{esc(c)}</th>' for c in cols)
    body = []
    for row in rows:
        cells = ''.join(f'<td data-label="{esc(c)}">{v}</td>' for c, v in zip(cols, row))
        body.append(f'<tr>{cells}</tr>')
    return ('<div class="tbl"><table><thead><tr>' + head + '</tr></thead><tbody>'
            + ''.join(body) + '</tbody></table></div>')


def minutes_label(m):
    return f'{int(m)} دقيقة' if m else ''


def mmss(seconds):
    s = int(round(float(seconds or 0)))
    return f'{s // 60}:{s % 60:02d}'


def page(base, *, title, desc, path, jsonld, crumb, current, body, extra_head='', nav='top'):
    """nav='top' on hub pages, where the section row is the only cross-section navigation.
    nav='bottom' on leaf pages: the breadcrumb already says where you are, and two stacked
    rows of chrome before the first line of content is a lot on a phone. The links still
    exist for a crawler, at the end of the page."""
    html = S.head(base=base, title=title, desc=desc, path=path, jsonld=jsonld)
    if extra_head:
        html = html.replace('</head>', extra_head + '\n</head>')
    top = S.chrome_top(base, crumb, current) + (XNAV(base, current) if nav == 'top' else '')
    tail = (XNAV(base, current) if nav == 'bottom' else '') + S.chrome_bottom(base)
    return html + '\n<body>\n' + top + body + tail


def XNAV(base, current=''):
    items = [('start', 'ابدأ من هنا', base + 'start/'),
             ('lessons', 'كل الدروس', base + 'lessons/'),
             ('grammatik', 'القواعد', base + 'grammatik/'),
             ('wortschatz', 'القاموس', base + 'wortschatz/'),
             ('stories', 'القصص', base + 'stories/'),
             ('exam', 'الامتحان', base + 'exam/')]
    links = ''.join(
        '<a href="%s"%s>%s</a>' % (esc(href), ' aria-current="page"' if k == current else '', esc(label))
        for k, label, href in items)
    return f'<nav class="xnav" aria-label="أقسام الموقع">{links}</nav>'


def crumb_jsonld(base, trail):
    return {'@type': 'BreadcrumbList',
            'itemListElement': [{'@type': 'ListItem', 'position': i, 'name': name, 'item': url}
                                for i, (name, url) in enumerate(trail, 1)]}


# ---------------------------------------------------------------- data

def load_course():
    course = load('course.json')
    mods = sorted(course['modules'], key=lambda m: (LEVEL_ORDER.index(m['level']), int(m.get('n', 0))))
    return course, mods


def load_lessons(mods):
    """Full content for every lesson, keyed by lesson id, plus its module and level."""
    out = []
    for m in mods:
        f = os.path.join(ROOT, 'de', 'data', 'lessons', m['id'] + '.json')
        full = {}
        if os.path.exists(f):
            with open(f, encoding='utf-8') as fh:
                full = {l['id']: l for l in json.load(fh).get('lessons', [])}
        for i, l in enumerate(m.get('lessons', [])):
            out.append({'mod': m, 'lesson': l, 'full': full.get(l['id'], {}), 'level': m['level'],
                        'idx': i, 'module_lesson_count': len(m.get('lessons', []))})
    return out


def lesson_url(base, lid):
    return f'{base}lesson/{lid}/'


# ---------------------------------------------------------------- start page

def start_page(base, mods, lessons, exams, words):
    a1 = [x for x in lessons if x['level'] == 'a1']
    a1_mods = [m for m in mods if m['level'] == 'a1']
    total_min = sum(int(x['lesson'].get('minutes') or 12) for x in a1)
    title = f'تعلّم الألمانية من الصفر: خطة {len(a1)} يوماً لمستوى A1 بالعربية | DeutschSahla'
    desc = (f'خطة عملية لتعلّم الألمانية من الصفر: {len(a1)} درساً مكتوباً بالعربية، درس واحد كل يوم '
            f'بـ15 دقيقة، مع المفردات والقواعد والتمارين. كل درس مفتوح ومجاني وبلا تسجيل.')
    trail = [('الرئيسية', base), ('ابدأ من هنا', None)]
    jsonld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'HowTo',
         '@id': base + 'start/#howto',
         'name': 'كيف تتعلم الألمانية من الصفر في 30 يوماً',
         'description': desc,
         'inLanguage': 'ar',
         'totalTime': 'PT30D',
         'estimatedCost': {'@type': 'MonetaryAmount', 'currency': 'MAD', 'value': '0'},
         'step': [{'@type': 'HowToStep', 'position': i, 'name': m['title'],
                   'url': lesson_url(base, m['lessons'][0]['id'])}
                  for i, m in enumerate(a1_mods, 1)],
         'isPartOf': {'@id': base + 'learn/a1/#course'}},
        crumb_jsonld(base, trail),
    ]}
    rows = []
    day = 1
    for m in a1_mods:
        for l in m['lessons']:
            rows.append([
                str(day),
                f'<a href="{esc(lesson_url(base, l["id"]))}">{esc(l["title"])}</a><br>'
                f'<span class="ltr" lang="de">{esc(l.get("de", ""))}</span>',
                f'{int(l.get("minutes") or 12)} د'])
            day += 1
    body = f'''<article class="prose">
<h1 class="h1">تعلّم الألمانية من الصفر: خطة {len(a1)} يوماً</h1>
<p>أكثر سؤال يوقف الناس في البداية هو: من أين أبدأ؟ والجواب هنا ليس كلاماً عاماً، بل جدول:
{len(a1)} درساً مكتوباً بالعربية، درس واحد كل يوم، حوالي 15 دقيقة. بعد {len(a1)} يوماً تكون قد
أكملت مستوى A1 كاملاً: تعرّف بنفسك، وتشتري، وتسأل عن الطريق، وتحكي ما فعلته أمس.</p>
<div class="callout"><p><strong>ما تحتاجه:</strong> هاتف، و15 دقيقة في اليوم، ولا شيء آخر. بلا تسجيل،
بلا حساب، وبلا إنترنت بعد أول فتح. <a href="{esc(base)}lessons/">كل الدروس مفتوحة هنا</a>.</p></div>
<h2>كيف تشتغل الخطة</h2>
<ol>
<li><strong>الدرس (15 دقيقة):</strong> اقرأ الأهداف، ثم المفردات بالنطق، ثم القاعدة، ثم الحوار، ثم حل التمارين.</li>
<li><strong>البطاقات (5 دقائق):</strong> راجع مفردات الأمس واليوم في التطبيق. الكلمة التي تخطئ فيها تعود إليك.</li>
<li><strong>يوم المراجعة:</strong> كل أسبوع، عاود درساً قديماً بدل درس جديد، أو اجتز <a href="{esc(base)}exam/">امتحاناً تجريبياً</a>.</li>
</ol>
<h2>الجدول: {len(a1)} درساً، يوم بيوم</h2>
{tbl(['اليوم', 'الدرس', 'الوقت'], rows)}
<h2>وبعد A1؟</h2>
<p>تمشي على نفس الطريقة في <a href="{esc(base)}learn/a2/">A2</a> ثم <a href="{esc(base)}learn/b1/">B1</a>
ثم <a href="{esc(base)}learn/b2/">B2</a> ثم <a href="{esc(base)}learn/c1/">C1</a>. ومجموع الدروس
{fmtn(len(lessons))} درساً في {fmtn(len(mods))} وحدة. وإن أردت أن تعرف من أين تبدأ بالضبط،
اجتز <a href="{esc(base)}#/placement">اختبار تحديد المستوى</a> (34 سؤالاً من A1 إلى C1).</p>
<h2>أسئلة يتكرر سؤالها</h2>
<p><strong>هل هذا مجاني فعلاً؟</strong> نعم. كل درس، وكل تمرين، وكل امتحان تجريبي مفتوح بلا تسجيل وبلا دفع.</p>
<p><strong>كم أحتاج من الوقت في اليوم؟</strong> 15 دقيقة للدرس، و5 للمراجعة. {fmtn(round(total_min / 60))} ساعة في المجموع لمستوى A1.</p>
<p><strong>هل أحتاج معلم؟</strong> لا للبداية. القاعدة مشروحة بالعربية، والنطق مسجّل بصوت ألماني، والتمارين تصحح نفسها وتشرح لماذا الجواب كذلك.</p>
<p><strong>ماذا بعد أن أكمل؟</strong> امتحان <a href="{esc(base)}exam/">telc تجريبي</a> لتعرف أين تخطئ بالضبط، ودليل <a href="{esc(base)}guides/telc-maroc/">امتحان telc في المغرب</a> إن كنت تريد الشهادة.</p>
</article>'''
    return page(base, title=title, desc=desc, path='start/', jsonld=jsonld, crumb=trail,
                current='start', body=body)


# ---------------------------------------------------------------- lessons index

def lessons_index(base, mods, lessons):
    n = len(lessons)
    title = f'كل دروس الألمانية بالعربية: {fmtn(n)} درساً من A1 إلى C1 | DeutschSahla'
    desc = (f'لائحة {fmtn(n)} درساً كاملة: عنوان كل درس، والألمانية التي يعلّمها، ومستواه، ووقته. '
            'كل درس بشرح عربي، ومفردات بالنطق، وقاعدة، وحوار، وتمارين مع الجواب.')
    trail = [('الرئيسية', base), ('كل الدروس', None)]
    jsonld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', '@id': base + 'lessons/#page', 'name': title, 'description': desc,
         'url': base + 'lessons/', 'inLanguage': 'ar',
         'isPartOf': {'@id': base + '#website'}},
        crumb_jsonld(base, trail)]}
    blocks = []
    for lv in LEVEL_ORDER:
        lv_mods = [m for m in mods if m['level'] == lv]
        if not lv_mods:
            continue
        lv_lessons = [x for x in lessons if x['level'] == lv]
        parts = [f'<h2 id="{lv}">{LEVEL_WORD[lv]} — {fmtn(len(lv_lessons))} درساً '
                 f'<a class="more" href="{esc(base)}learn/{lv}/">صفحة المستوى</a></h2>']
        for m in lv_mods:
            items = ''.join(
                f'<li><a href="{esc(lesson_url(base, l["id"]))}">{esc(l["title"])}'
                f'<span class="de">{esc(l.get("de", ""))}</span>'
                f'<span class="min">{int(l.get("minutes") or 12)} د</span></a></li>'
                for l in m['lessons'])
            parts.append(f'''<div class="mod">
  <h3><span class="n">{int(m.get('n', 0)):02d}</span>{esc(m.get('title', ''))}<em>{esc(m.get('titleDe', ''))}</em></h3>
  <p class="mdesc">{esc(m.get('desc', ''))}</p>
  <ul class="lessons">{items}</ul>
</div>''')
        blocks.append('\n'.join(parts))
    body = f'''<article class="prose">
<h1 class="h1">كل الدروس: {fmtn(n)} درساً من A1 إلى C1</h1>
<p>هذه اللائحة كاملة، بلا تطبيق وبلا تسجيل. اضغط على أي درس لتقرأه في صفحته: الأهداف، والمفردات
بالنطق الألماني، والقاعدة مشروحة، والحوار، والتمارين مع الجواب وسببه. وهذا كله مكتوب، لا فيديو
ولا صوت فقط.</p>
<div class="callout"><p>جديد هنا؟ ابدأ بـ<a href="{esc(base)}start/">خطة {len([x for x in lessons if x['level'] == 'a1'])} يوماً</a>،
أو شوف <a href="{esc(base)}grammatik/">فهرس القواعد</a>، أو <a href="{esc(base)}wortschatz/">القاموس</a>.</p></div>
{''.join(blocks)}
</article>'''
    return page(base, title=title, desc=desc, path='lessons/', jsonld=jsonld, crumb=trail,
                current='lessons', body=body)


# ---------------------------------------------------------------- one lesson

def lesson_page(base, x, prev, nxt):
    m, l, full = x['mod'], x['lesson'], x['full']
    lv = x['level']
    lv_word = LEVEL_WORD[lv]
    url = lesson_url(base, l['id'])
    title = f"{l['title']} — درس ألمانية {lv_word} بالعربية مع التمارين | DeutschSahla"
    goals = full.get('goals') or []
    g = full.get('grammar') or {}
    vocab = full.get('vocab') or []
    dialog = full.get('dialog') or []
    exercises = full.get('exercises') or []
    quiz = full.get('quiz') or []
    desc = (f"{goals[0]}." if goals else f"درس {lv_word} بالعربية: {l['title']}.")
    desc += f" مفردات {fmtn(len(vocab))} كلمة بالنطق، و{g.get('title', 'قاعدة')} مشروحة، وحوار، و{fmtn(len(exercises))} تمارين مع الجواب."
    desc = desc[:300]
    trail = [('الرئيسية', base), ('كل الدروس', base + 'lessons/'),
             (lv_word, base + f'learn/{lv}/'), (l['title'], None)]
    teaches = [g['title']] if g.get('title') else []
    teaches += [v['de'] for v in vocab[:8]]
    jsonld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'LearningResource', '@id': url + '#lesson',
         'name': f"{l['title']} — ألمانية {lv_word}",
         'description': desc, 'url': url, 'inLanguage': 'ar',
         'learningResourceType': 'درس', 'educationalLevel': lv_word,
         'teaches': teaches,
         'timeRequired': 'PT%dM' % int(l.get('minutes') or 12),
         'isAccessibleForFree': True,
         'isPartOf': {'@id': base + f'learn/{lv}/#course'},
         'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base}},
        crumb_jsonld(base, [(n, u) for n, u in trail if u]),
    ]}
    parts = [f'''<article class="prose">
<h1 class="h1">{esc(l['title'])}</h1>
<p class="lead-de">{ltr(l.get('de', ''))}</p>
<p class="meta-line">{lv_word} · الوحدة {int(m.get('n', 0)):02d} {esc(m.get('title', ''))} · {minutes_label(l.get('minutes'))} ·
{fmtn(len(vocab))} كلمة · {fmtn(len(exercises) + len(quiz))} تمرين</p>
<div class="cta"><a class="btn" href="{esc(base)}#/lesson/{esc(l['id'])}">افتح الدرس في التطبيق</a>
<span class="cta-note">الصوت والتمارين التفاعلية والبطاقات</span></div>''']
    if goals:
        parts.append('<h2 id="goals">أهداف الدرس</h2><ul>' +
                     ''.join(f'<li>{mix(t)}</li>' for t in goals) + '</ul>')
    if vocab:
        rows = []
        for v in vocab:
            ex = v.get('ex') or ''
            exar = v.get('exAr') or ''
            ex_html = f'{ltr(ex)}' + (f'<br><span class="exar">{esc(exar)}</span>' if exar else '')
            rows.append([ltr(v.get('de', '')), mix(v.get('ar', '')),
                         ltr(v.get('pl', '')) if v.get('pl') else '—', ex_html])
        parts.append('<h2 id="vocab">المفردات</h2>' +
                     tbl(['الألمانية', 'المعنى', 'الجمع', 'مثال'], rows))
    if g:
        parts.append(f'<h2 id="q">{esc(g.get("title", "القاعدة"))}</h2>')
        if g.get('body'):
            parts.append(f'<p>{mix(g["body"])}</p>')
        if g.get('table'):
            t = g['table']
            parts.append(tbl(t.get('cols', []), t.get('rows', [])))
        if g.get('tip'):
            parts.append(f'<div class="callout"><p><strong>تذكر:</strong> {mix(g["tip"])}</p></div>')
        exs = g.get('examples') or []
        if exs:
            items = []
            for e in exs:
                if isinstance(e, dict):
                    line = ltr(e.get('de', ''))
                    if e.get('ar'):
                        line += f' — {esc(e["ar"])}'
                    items.append(f'<li>{line}</li>')
                else:
                    items.append(f'<li>{ltr(e)}</li>')
            parts.append('<ul>' + ''.join(items) + '</ul>')
    if dialog:
        rows = [[esc(d.get('who', '')), ltr(d.get('de', '')), esc(d.get('ar', ''))] for d in dialog]
        parts.append('<h2 id="dialog">الحوار</h2>' + tbl(['المتكلم', 'الألمانية', 'العربية'], rows))
    if exercises or quiz:
        out = ['<h2 id="uebungen">التمارين</h2>']
        for i, q in enumerate(exercises + quiz, 1):
            out.append(f'<p class="q">{i}. {esc(q.get("q", ""))}</p>')
            opts = q.get('opts') or []
            if opts:
                out.append('<ol class="opts" type="A">' +
                           ''.join(f'<li>{mix(o)}</li>' for o in opts) + '</ol>')
            a = q.get('a')
            if isinstance(a, int) and opts and 0 <= a < len(opts):
                a_txt = opts[a]
            else:
                a_txt = a if isinstance(a, str) else ''
            why = q.get('why') or ''
            out.append(f'<details class="ans"><summary>الجواب</summary><p>{mix(a_txt)}'
                       + (f' — {mix(why)}' if why else '') + '</p></details>')
        parts.append('\n'.join(out))
    nav = []
    if prev:
        nav.append(f'<a href="{esc(lesson_url(base, prev["lesson"]["id"]))}">→ الدرس السابق: {esc(prev["lesson"]["title"])}</a>')
    if nxt:
        nav.append(f'<a href="{esc(lesson_url(base, nxt["lesson"]["id"]))}">الدرس الموالي: {esc(nxt["lesson"]["title"])} ←</a>')
    parts.append('<hr><p>' + ' · '.join(nav) + '</p>')
    parts.append(f'''<div class="note">هذا الدرس جزء من <a href="{esc(base)}learn/{lv}/">{lv_word}</a>.
كل دروس المستوى في <a href="{esc(base)}lessons/#{lv}">اللائحة الكاملة</a>.
وإن أردت أن تعرف أين وصلت، <a href="{esc(base)}exam/">امتحان تجريبي بمؤقت</a>.</div></article>''')
    body = '\n'.join(parts)
    return page(base, title=title, desc=desc, path=f'lesson/{l["id"]}/', jsonld=jsonld,
                crumb=trail, current='lessons', body=body, nav='bottom')


# ---------------------------------------------------------------- grammar index

def grammar_page(base, mods, lessons):
    topics = [x for x in lessons if (x['full'].get('grammar') or {}).get('title')]
    n = len(topics)
    title = f'قواعد الألمانية بالعربية من A1 إلى C1 ({fmtn(n)} قاعدة مشروحة) | DeutschSahla'
    desc = (f'{fmtn(n)} قاعدة ألمانية مشروحة بالعربية، مرتبة من A1 إلى C1: الأفعال، والحالات، والضمائر، '
            'والأزمنة، وبناء الجملة. كل قاعدة في درسها مع جدول وأمثلة وتمارين.')
    trail = [('الرئيسية', base), ('القواعد', None)]
    jsonld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', '@id': base + 'grammatik/#page', 'name': title,
         'description': desc, 'url': base + 'grammatik/', 'inLanguage': 'ar',
         'isPartOf': {'@id': base + '#website'}},
        crumb_jsonld(base, trail)]}
    blocks = []
    for lv in LEVEL_ORDER:
        rows = []
        for x in topics:
            if x['level'] != lv:
                continue
            g = x['full']['grammar']
            rows.append([f'<a href="{esc(lesson_url(base, x["lesson"]["id"]))}#q">{esc(g["title"])}</a>',
                         f'<a href="{esc(lesson_url(base, x["lesson"]["id"]))}">{esc(x["lesson"]["title"])}</a>',
                         ltr(x['lesson'].get('de', ''))])
        if not rows:
            continue
        blocks.append(f'<h2 id="{lv}">{LEVEL_WORD[lv]} — {fmtn(len(rows))} قاعدة</h2>'
                      + tbl(['القاعدة', 'الدرس', 'الجملة الألمانية'], rows))
    body = f'''<article class="prose">
<h1 class="h1">قواعد الألمانية: {fmtn(n)} قاعدة بالعربية</h1>
<p>القواعد مرتبة كما تُدرَّس فعلاً: من A1 إلى C1. كل سطر هنا يقودك إلى الدرس الذي يشرح القاعدة،
بجدول وأمثلة وتمارين. لا تحتاج أن تقرأها بالترتيب إن كنت تبحث عن قاعدة واحدة.</p>
{''.join(blocks)}
<div class="note">تبحث عن كلمة لا عن قاعدة؟ <a href="{esc(base)}wortschatz/">القاموس</a> فيه 1.307 كلمة بالنطق.</div>
</article>'''
    return page(base, title=title, desc=desc, path='grammatik/', jsonld=jsonld, crumb=trail,
                current='grammatik', body=body)


# ---------------------------------------------------------------- dictionary

def dict_letter(word):
    w = (word or '').strip()
    w = re.sub(r'^(der|die|das)\s+', '', w, flags=re.I).strip()
    if not w:
        return None
    c = w[0].lower()
    c = LETTER_FOLD.get(c, c)
    return c if c in LETTERS else None


MIN_LETTER = 30   # below this a letter page would be a shell with a handful of rows;
                  # those letters' words are printed on the hub instead


def dict_pages(base, words, lesson_of_word):
    groups = {}
    for w in words:
        c = dict_letter(w.get('de'))
        if c:
            groups.setdefault(c, []).append(w)
    for c in groups:
        groups[c].sort(key=lambda w: re.sub(r'^(der|die|das)\s+', '', w['de'], flags=re.I).lower())
    n = sum(len(v) for v in groups.values())
    out = {}
    trail = [('الرئيسية', base), ('القاموس', None)]
    title = f'قاموس ألماني عربي بالنطق: {fmtn(n)} كلمة من A1 إلى C1 | DeutschSahla'
    desc = (f'قاموس DeutschSahla: {fmtn(n)} كلمة ألمانية بالمعنى العربي، والجمع، ومستوى الكلمة، '
            'والدرس الذي تعلّمتها فيه. مرتبة بالحروف، وبلا تسجيل.')
    jsonld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', '@id': base + 'wortschatz/#page', 'name': title,
         'description': desc, 'url': base + 'wortschatz/', 'inLanguage': 'ar',
         'isPartOf': {'@id': base + '#website'}},
        crumb_jsonld(base, trail)]}
    cards, thin = [], []
    for c in LETTERS:
        cnt = len(groups.get(c, []))
        if not cnt:
            continue
        if cnt < MIN_LETTER:
            thin.append(c)
            continue
        cards.append(f'<li><a href="{esc(base)}wortschatz/{c}/"><b>{c.upper()}</b>'
                     f'<span>{fmtn(cnt)} كلمة</span></a></li>')
    thin_items = []
    for c in thin:
        for w in groups.get(c, []):
            lid = lesson_of_word.get(w.get('de'))
            lesson_cell = (f'<a href="{esc(lesson_url(base, lid))}">{esc(w.get("taughtIn", "الدرس"))}</a>'
                           if lid else esc(w.get('taughtIn', '')))
            plural = (f'الجمع: <span dir="ltr" lang="de">{esc(w["pl"])}</span> · '
                      if w.get('pl') else '')
            lv_badge = f'<span class="lv">{esc(w["level"])}</span>' if w.get('level') else ''
            thin_items.append(f'<li><span class="w" dir="ltr" lang="de">{esc(w.get("de", ""))}</span>'
                              f'{lv_badge}<span class="ar">{mix(w.get("ar", ""))}</span>'
                              f'<span class="sub">{plural}{lesson_cell}</span></li>')
    body = f'''<article class="prose">
<h1 class="h1">قاموس ألماني عربي: {fmtn(n)} كلمة</h1>
<p>كل كلمة هنا بالمعنى العربي، ومعها الجمع إن كانت اسماً، والمستوى الذي تُدرَّس فيه، والدرس الذي
تعلّمتها منه. الحروف <span class="ltr" lang="de">ä ö ü</span> مجموعة مع <span class="ltr" lang="de">a o u</span>.</p>
<ul class="letters">{''.join(cards)}</ul>
{('<h2 class="sect">حروف قليلة الكلمات</h2><p>هذه الحروف فيها أقل من ' + str(MIN_LETTER) + ' كلمة، فلا تستحق صفحة وحدها. '
      'كلماتها كلها هنا، بنفس التفصيل: المعنى، والجمع، والمستوى، والدرس.</p>'
      + '<ul class="words">' + ''.join(thin_items) + '</ul>') if thin_items else ''}
<div class="note">النطق الألماني لكل كلمة، وبطاقات المراجعة، في التطبيق: <a href="{esc(base)}#/dict">القاموس بالنطق</a>.
والقاموس كامل ({fmtn(n)} كلمة، من A1 إلى C1) في التطبيق، وبلا إنترنت.</div>
</article>'''
    out['wortschatz/index.html'] = page(base, title=title, desc=desc, path='wortschatz/',
                                        jsonld=jsonld, crumb=trail, current='wortschatz', body=body)
    for c in LETTERS:
        ws = groups.get(c, [])
        if len(ws) < MIN_LETTER:
            continue
        ctitle = f'كلمات ألمانية بحرف {c.upper()}: المعنى بالعربية ({fmtn(len(ws))} كلمة) | DeutschSahla'
        cdesc = (f'{fmtn(len(ws))} كلمة ألمانية تبدأ بحرف {c.upper()}، بالمعنى العربي والجمع والمستوى، '
                 'وكل كلمة تقودك إلى الدرس الذي تعلّمتها فيه.')
        ctrail = [('الرئيسية', base), ('القاموس', base + 'wortschatz/'), (c.upper(), None)]
        items = []
        for w in ws:
            lid = lesson_of_word.get(w.get('de'))
            lesson_cell = (f'<a href="{esc(lesson_url(base, lid))}">{esc(w.get("taughtIn", "الدرس"))}</a>'
                           if lid else esc(w.get('taughtIn', '')))
            plural = (f'الجمع: <span dir="ltr" lang="de">{esc(w["pl"])}</span>'
                      if w.get('pl') else '')
            lv_badge = f'<span class="lv">{esc(w["level"])}</span>' if w.get('level') else ''
            items.append(f'<li><span class="w" dir="ltr" lang="de">{esc(w.get("de", ""))}</span>'
                         f'{lv_badge}<span class="ar">{esc(w.get("ar", ""))}</span>'
                         f'<span class="sub">{plural + " · " if plural else ""}{lesson_cell}</span></li>')
        cjson = {'@context': 'https://schema.org', '@graph': [
            {'@type': 'DefinedTermSet', '@id': base + f'wortschatz/{c}/#set',
             'name': f'كلمات ألمانية بحرف {c.upper()}', 'url': base + f'wortschatz/{c}/',
             'inLanguage': 'de',
             'hasDefinedTerm': [{'@type': 'DefinedTerm', 'name': w.get('de', ''),
                                 'description': w.get('ar', ''),
                                 'inDefinedTermSet': base + 'wortschatz/'} for w in ws]},
            crumb_jsonld(base, ctrail)]}
        cbody = f'''<article class="prose">
<h1 class="h1">كلمات ألمانية بحرف {c.upper()}</h1>
<p>{fmtn(len(ws))} كلمة تبدأ بحرف <span class="ltr" lang="de">{c.upper()}</span>، بمعناها العربي.
العمود الأخير يقودك إلى الدرس الذي تعلّمتها فيه، وإن أردت النطق فهو في
<a href="{esc(base)}#/dict">القاموس الصوتي</a>.</p>
<ul class="words">{''.join(items)}</ul>
<p><a href="{esc(base)}wortschatz/">كل الحروف</a> · <a href="{esc(base)}grammatik/">القواعد</a> · <a href="{esc(base)}lessons/">كل الدروس</a></p>
</article>'''
        out[f'wortschatz/{c}/index.html'] = page(base, title=ctitle, desc=cdesc,
                                                 path=f'wortschatz/{c}/', jsonld=cjson,
                                                 crumb=ctrail, current='wortschatz', body=cbody)
    return out, groups


# ---------------------------------------------------------------- films

def stories_pages(base, films):
    n = len(films)
    films_sorted = sorted(films, key=lambda f: (LEVEL_ORDER.index((f.get('level') or 'a1').lower())
                                                if (f.get('level') or '').lower() in LEVEL_ORDER else 9,
                                                f.get('title_de', '')))
    trail = [('الرئيسية', base), ('القصص', None)]
    title = f'قصص ألمانية قصيرة بالترجمة العربية: {fmtn(n)} فيلماً قصيراً | DeutschSahla'
    desc = (f'{fmtn(n)} قصة ألمانية قصيرة، كل واحدة فيلم بنص ألماني وترجمة عربية، من A1 إلى B2. '
            'تسمع الألمانية الحقيقية، وتقرأ النص كاملاً، وتتعلم الكلمات في سياقها.')
    jsonld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', '@id': base + 'stories/#page', 'name': title, 'description': desc,
         'url': base + 'stories/', 'inLanguage': 'ar', 'isPartOf': {'@id': base + '#website'}},
        {'@type': 'ItemList', 'name': 'قصص ألمانية قصيرة',
         'itemListElement': [{'@type': 'ListItem', 'position': i,
                              'url': base + f'story/{f["id"]}/',
                              'name': f.get('title_ar', f.get('title_de', ''))}
                             for i, f in enumerate(films_sorted, 1)]},
        crumb_jsonld(base, trail)]}
    cards = []
    for f in films_sorted:
        cards.append(f'''<li>
  <span class="tag">{esc(f.get('level', ''))}</span>
  <h2>{esc(f.get('title_ar', ''))}</h2>
  <p class="de">{esc(f.get('title_de', ''))}</p>
  <span class="meta">{mmss(f.get('duration_s'))} دقيقة · ترجمة عربية</span>
  <a class="more" href="{esc(base)}story/{esc(f['id'])}/">اقرأ القصة ←</a>
</li>''')
    body = f'''<h1>قصص ألمانية قصيرة: {fmtn(n)} فيلماً</h1>
<p class="lead">قصة قصيرة، ألمانية حقيقية، وترجمة عربية. كل قصة عندها صفحة هنا بالنص الألماني كامل،
فتقرأها قبل أن تسمعها أو بعد. وهذه طريقة عملية لتعلم الكلمات في سياقها بدل قائمة مفردات.</p>
<ul class="levels">{''.join(cards)}</ul>
<div class="note">الترجمة والنص مكتوبان في كل صفحة. الفيلم نفسه في التطبيق: <a href="{esc(base)}#/watch">شاهد القصص</a>.
وإن أردت النص فقط للقراءة، <a href="{esc(base)}lessons/">الدروس</a> فيها حوارات كاملة.</div>'''
    out = {'stories/index.html': page(base, title=title, desc=desc, path='stories/', jsonld=jsonld,
                                      crumb=trail, current='stories', body=body,
                                      extra_head=f'<link rel="alternate" type="application/rss+xml" '
                                                 f'title="قصص DeutschSahla" href="{esc(base)}feed.xml">')}
    for f in films_sorted:
        out[f'story/{f["id"]}/index.html'] = story_page(base, f, films_sorted)
    return out, films_sorted


def story_page(base, f, all_films):
    url = base + f'story/{f["id"]}/'
    lv = (f.get('level') or '').lower()
    title = f"{f.get('title_ar', '')} — قصة ألمانية قصيرة {f.get('level', '')} بالترجمة العربية | DeutschSahla"
    transcript = (f.get('transcript_de') or '').strip()
    desc = (f"قصة {f.get('title_de', '')} بالعربية: النص الألماني كامل ({fmtn(len(transcript.split()))} كلمة) "
            f"وترجمتها، لمستوى {f.get('level', '')}. اقرأ، ثم اسمع الألمانية في الفيلم.")
    trail = [('الرئيسية', base), ('القصص', base + 'stories/'), (f.get('title_ar', ''), None)]
    jsonld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'VideoObject', '@id': url + '#video',
         'name': f"{f.get('title_ar', '')} ({f.get('title_de', '')})",
         'description': desc,
         'url': url,
         'thumbnailUrl': base.replace('/de/', '/') + (f.get('cover') or '').lstrip('/'),
         'uploadDate': (f.get('added') or '2026-12-31') + 'T00:00:00+00:00',
         'duration': 'PT%dS' % int(round(float(f.get('duration_s') or 0))),
         'contentUrl': base.replace('/de/', '/') + (f.get('video') or '').lstrip('/'),
         'inLanguage': 'de',
         'isFamilyFriendly': True,
         'learningResourceType': 'قصة قصيرة',
         'educationalLevel': f.get('level', ''),
         'isPartOf': {'@id': base + 'stories/#page'}},
        crumb_jsonld(base, trail)]}
    same_level = [x for x in all_films if (x.get('level') or '').lower() == lv and x['id'] != f['id']][:6]
    others = ''.join(f'<li><a href="{esc(base)}story/{esc(x["id"])}/">{esc(x.get("title_ar", ""))}'
                     f'<span class="de">{esc(x.get("title_de", ""))}</span></a></li>' for x in same_level)
    body = f'''<article class="prose">
<h1 class="h1">{esc(f.get('title_ar', ''))}</h1>
<p class="lead-de">{ltr(f.get('title_de', ''))}</p>
<p class="meta-line">{esc(f.get('level', ''))} · {mmss(f.get('duration_s'))} دقيقة · ترجمة عربية ·
{fmtn(len(transcript.split()))} كلمة ألمانية</p>
<h2 id="text">النص الألماني</h2>
{ltr_block(transcript) if transcript else '<p>النص في الفيلم داخل التطبيق.</p>'}
<h2>كيف تستعمل القصة</h2>
<ol>
<li>اقرأ النص مرة بلا ترجمة، ولو فهمت الفكرة العامة فقط.</li>
<li>اسمع الفيلم في <a href="{esc(base)}#/watch/{esc(f['id'])}">التطبيق</a> وأنت تتبع السطور.</li>
<li>ارجع إلى <a href="{esc(base)}lessons/">دروس {esc(f.get('level', ''))}</a> للكلمات التي توقفت عندها.</li>
</ol>
{'<h2>قصص أخرى في نفس المستوى</h2><ul class="lessons">' + others + '</ul>' if others else ''}
<div class="note">كل القصص: <a href="{esc(base)}stories/">{fmtn(len(all_films))} قصة</a> ·
<a href="{esc(base)}lessons/">الدروس</a> · <a href="{esc(base)}wortschatz/">القاموس</a></div>
</article>'''
    return page(base, title=title, desc=desc, path=f'story/{f["id"]}/', jsonld=jsonld,
                crumb=trail, current='stories', body=body, nav='bottom')


def feed_xml(base, films):
    def item(f):
        return (f'<item><title>{esc(f.get("title_ar", ""))} — {esc(f.get("title_de", ""))}</title>'
                f'<link>{esc(base)}story/{esc(f["id"])}/</link>'
                f'<guid isPermaLink="true">{esc(base)}story/{esc(f["id"])}/</guid>'
                f'<pubDate>{rfc822(f.get("added"))}</pubDate>'
                f'<category>{esc(f.get("level", ""))}</category>'
                f'<description>{esc((f.get("title_ar") or "") + ": " + (f.get("transcript_de") or "")[:220])}</description>'
                f'<enclosure url="{esc(base.replace("/de/", "/") + (f.get("video") or "").lstrip("/"))}" '
                f'type="video/mp4" length="0"/></item>')
    items = ''.join(item(f) for f in sorted(films, key=lambda f: f.get('added') or '', reverse=True))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n'
            f'<title>قصص DeutschSahla — قصص ألمانية قصيرة بالترجمة العربية</title>\n'
            f'<link>{esc(base)}stories/</link>\n'
            f'<atom:link href="{esc(base)}feed.xml" rel="self" type="application/rss+xml"/>\n'
            '<description>قصة ألمانية قصيرة كل مرة: النص الألماني كامل والترجمة العربية، من A1 إلى B2.</description>\n'
            '<language>ar</language>\n'
            f'<lastBuildDate>{rfc822(None)}</lastBuildDate>\n'
            + items + '\n</channel>\n</rss>\n')


def rfc822(date_str):
    from email.utils import format_datetime
    dt = datetime.now(timezone.utc)
    if date_str:
        try:
            dt = datetime.strptime(date_str, '%Y-%m-%d').replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    return format_datetime(dt)


# ---------------------------------------------------------------- exams

def exam_level_pages(base, exams, lessons):
    out = {}
    for ex in exams:
        lv = ex.get('level', '')
        lv_word = LEVEL_WORD.get(lv, lv.upper())
        url = base + f'exam/{lv}/'
        parts = ex.get('parts') or []
        title = f"امتحان telc {lv_word} تجريبي بالعربية: البنية، الوقت، والنقط | DeutschSahla"
        desc = (f"نموذج امتحان telc {lv_word} بمؤقت: {len(parts)} أجزاء، {fmtn(ex.get('items', 0))} سؤالاً، "
                f"{fmtn(ex.get('total', 0))} نقطة والنجاح من {fmtn(ex.get('pass', 0))}. "
                f"المدة {fmtn(ex.get('duration', 0))} دقيقة، مع التصحيح وشرح كل جواب.")
        trail = [('الرئيسية', base), ('الامتحان', base + 'exam/'), (lv_word, None)]
        jsonld = {'@context': 'https://schema.org', '@graph': [
            {'@type': 'LearningResource', '@id': url + '#exam', 'name': f'امتحان telc {lv_word} تجريبي',
             'description': desc, 'url': url, 'inLanguage': 'ar', 'learningResourceType': 'امتحان تجريبي',
             'educationalLevel': lv_word, 'timeRequired': 'PT%dM' % int(ex.get('duration') or 60),
             'isAccessibleForFree': True, 'isPartOf': {'@id': base + 'exam/#page'},
             'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base}},
            {'@type': 'FAQPage', '@id': url + '#faq',
             'mainEntity': [
                 {'@type': 'Question', 'name': f'كم نقطة يحتاج النجاح في telc {lv_word}؟',
                  'acceptedAnswer': {'@type': 'Answer', 'text':
                                     f"في هذا النموذج {fmtn(ex.get('total', 0))} نقطة، والنجاح من {fmtn(ex.get('pass', 0))}."}},
                 {'@type': 'Question', 'name': f'كم تستغرق مدة امتحان telc {lv_word}؟',
                  'acceptedAnswer': {'@type': 'Answer', 'text': f"{fmtn(ex.get('duration', 0))} دقيقة في هذا النموذج."}},
                 {'@type': 'Question', 'name': 'هل النموذج رسمي من telc؟',
                  'acceptedAnswer': {'@type': 'Answer', 'text':
                                     'لا. هو نموذج كتبناه على بنية امتحان telc الرسمية (الأجزاء، الوقت، النقط، ومعدل النجاح)، '
                                     'وبلا أي نص أو سؤال من telc.'}},
             ]},
            crumb_jsonld(base, trail)]}
        rows = [[esc(p.get('name', '')), fmtn(p.get('minutes', '')), fmtn(p.get('points', '')),
                 mix(p.get('intro', ''))] for p in parts]
        lv_lessons = [x for x in lessons if x['level'] == lv][:6]
        lesson_links = ' · '.join(f'<a href="{esc(lesson_url(base, x["lesson"]["id"]))}">{esc(x["lesson"]["title"])}</a>'
                                  for x in lv_lessons)
        body = f'''<article class="prose">
<h1 class="h1">امتحان telc {lv_word} تجريبي</h1>
<p>{esc(ex.get('desc', ''))}</p>
<div class="callout"><p><strong>هذا نموذج DeutschSahla، لا ورقة رسمية من telc.</strong> البنية مطابقة
(الأجزاء، الوقت، عدد الأسئلة، النقط، ومعدل النجاح)، والنص كله مكتوب عندنا.</p></div>
<h2>الأجزاء</h2>
{tbl(['الجزء', 'الدقائق', 'النقط', 'ما فيه'], rows)}
<h2>كيف تجتازه</h2>
<ol>
<li>اجلس بلا هاتف، وشغّل المؤقت من <a href="{esc(base)}#/exam/{esc(ex.get('id', ''))}">التطبيق</a>.</li>
<li>حل كل جزء في وقته، ولا ترجع لتصحيح جواب قبل النهاية.</li>
<li>بعد التصحيح، اقرأ سبب كل جواب أخطأت فيه، وارجع إلى الدرس الذي يشرحه.</li>
</ol>
<h2>قبل الامتحان: الدروس التي تحتاجها</h2>
<p>{lesson_links} · <a href="{esc(base)}learn/{lv}/">كل دروس {lv_word}</a></p>
<h2>أسئلة شائعة</h2>
<p><strong>كم نقطة يحتاج النجاح؟</strong> من {fmtn(ex.get('pass', 0))} من {fmtn(ex.get('total', 0))} في هذا النموذج.</p>
<p><strong>كم المدة؟</strong> {fmtn(ex.get('duration', 0))} دقيقة.</p>
<p><strong>هل هذا امتحان telc الرسمي؟</strong> لا، هو نموذج على نفس البنية. الشهادة الرسمية تؤخذ فقط في مركز معتمد.</p>
<div class="note">تريد الشهادة فعلاً؟ دليل <a href="{esc(base)}guides/telc-maroc/">امتحان telc في المغرب</a>:
المراكز، الأثمنة، وكيف تسجل.</div>
</article>'''
        out[f'exam/{lv}/index.html'] = page(base, title=title, desc=desc, path=f'exam/{lv}/',
                                            jsonld=jsonld, crumb=trail, current='exam', body=body,
                                            nav='bottom')
    return out


# ---------------------------------------------------------------- injection

SECTION_NAV_RE = re.compile(r'<nav class="crumb"[^>]*>.*?</nav>', re.S)
LESSON_HASH_RE = re.compile(r'(https?://[^"\']*?/de/)#/lesson/([A-Za-z0-9-]+)')


def inject(out_root, base):
    """Repoint lesson links in the generated level pages, and give every generated page
    the section nav. Idempotent: run it as often as you like."""
    changed = []
    for dirpath, _dirs, files in os.walk(os.path.join(out_root, 'de')):
        for name in files:
            if not name.endswith('.html'):
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, out_root)
            with open(path, encoding='utf-8') as fh:
                src = fh.read()
            # only the level pages carry `#/lesson/…` links that should become real pages.
            # Never touch the ones this script writes: their app links are deliberate.
            new = (LESSON_HASH_RE.sub(lambda m: f'{m.group(1)}lesson/{m.group(2)}/', src)
                   if rel.startswith('de/learn/') else src)
            if 'class="xnav"' not in new:
                m = SECTION_NAV_RE.search(new)
                if m:
                    cur = ''
                    for k in ('start', 'lessons', 'grammatik', 'wortschatz', 'stories', 'exam'):
                        if f'/{k}/' in rel:
                            cur = k
                    new = new[:m.end()] + XNAV(base, cur) + new[m.end():]
            if new != src:
                with open(path, 'w', encoding='utf-8') as fh:
                    fh.write(new)
                changed.append(rel)
    return changed


HOME_BLOCK = '''<section id="seo-home" dir="rtl" lang="ar">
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
</section>'''


def inject_home(out_root, stats):
    """One narrow edit to de/index.html: the static block inside the empty #app div.

    de/index.html is the most contested file on the site. This reads whatever is there and
    changes exactly one region, so a <link> another workshop put in the head survives. It
    reports what happened instead of returning a boolean, because "already there" and "could
    not insert" are different facts and only one of them is fine."""
    path = os.path.join(out_root, 'de', 'index.html')
    if not os.path.exists(path):
        return 'missing'
    with open(path, encoding='utf-8') as fh:
        src = fh.read()
    if 'id="seo-home"' in src:
        return 'already'
    block = HOME_BLOCK.format(**stats)
    new, n = re.subn(r'<div id="app" aria-live="polite">\s*</div>',
                     '<div id="app" aria-live="polite">' + block + '</div>', src)
    if not n:
        return 'blocked'
    # the head must come out byte-identical: this script has no business in it
    if src.split('</head>')[0] != new.split('</head>')[0]:
        return 'head-changed'
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(new)
    return 'inserted'



HUBS = ['de/start/index.html', 'de/lessons/index.html', 'de/grammatik/index.html',
        'de/wortschatz/index.html', 'de/stories/index.html', 'de/exam/index.html',
        'de/feed.xml', 'assets/css/prerender.css']


def write_manifest(out_root, generated):
    """build/shell/seo.json: a plain JSON list of the paths this workshop owns, for
    build/stamp_sw.py to union into the worker's static SHELL at land time.

    Everything this script writes is listed, not just the hubs. The app promises to work on a
    phone with no connection, and the failure this manifest exists to prevent is a page that
    is correct, exists, and never reaches the shell because nobody added it to a list. These
    are text pages of about 25 KB, which gzip to a few KB each. The eight hubs come first, so
    a lander that wants a lighter install can slice a prefix of the list instead of filtering.
    """
    paths = [p for p in HUBS if p in generated or os.path.exists(os.path.join(out_root, p))]
    paths += sorted(p for p in generated if p not in paths)
    S.write(out_root, os.path.join('build', 'shell', 'seo.json'),
            json.dumps(paths, ensure_ascii=False, indent=1) + '\n')
    return paths


# ---------------------------------------------------------------- check

def check_links(out_root, base):
    """Every internal link on every generated page must resolve to a file on disk."""
    root_host = urlparse(base).netloc
    bad = []
    for dirpath, _d, files in os.walk(os.path.join(out_root, 'de')):
        for name in files:
            if not name.endswith('.html'):
                continue
            path = os.path.join(dirpath, name)
            with open(path, encoding='utf-8') as fh:
                src = fh.read()
            for href in re.findall(r'href="([^"]+)"', src):
                href = href.split('#')[0]
                if not href or href.startswith('mailto:') or href.startswith('javascript'):
                    continue
                if href.startswith('http'):
                    if urlparse(href).netloc != root_host:
                        continue
                    target = urlparse(href).path
                    site_path = urlparse(base).path.rsplit('de/', 1)[0]
                    if target.startswith(urlparse(base).path):
                        rel = target[len(urlparse(base).path):]
                    elif target.startswith(site_path):
                        rel = target[len(site_path):]
                    else:
                        continue
                else:
                    rel = os.path.normpath(os.path.join(os.path.dirname(os.path.relpath(path, out_root)), href)).replace('\\', '/')
                if not rel or rel.endswith('/'):
                    rel = (rel or '') + 'index.html'
                if not os.path.exists(os.path.join(out_root, rel)):
                    bad.append((os.path.relpath(path, out_root), href))
    return bad



def inject_verification(out_root, google=None, bing=None):
    """The one edit that follows the day he sends a verification line. Idempotent: the tag is
    replaced if it is there, inserted after the canonical if it is not. Written to both the
    Pages root index.html (which the URL-prefix property is verified against) and de/index.html
    (the site itself), so either property type he picks will verify."""
    if not google and not bing:
        return []
    tags = []
    if google:
        tags.append(('google-site-verification', google))
    if bing:
        tags.append(('msvalidate.01', bing))
    changed = []
    for rel in ('index.html', os.path.join('de', 'index.html')):
        path = os.path.join(out_root, rel)
        if not os.path.exists(path):
            continue
        with open(path, encoding='utf-8') as fh:
            src = fh.read()
        new = src
        for name, code in tags:
            new = re.sub(r'\n?<meta name="%s"[^>]*>' % re.escape(name), '', new)
            tag = f'<meta name="{name}" content="{esc(code)}">'
            m = re.search(r'<link rel="canonical"[^>]*>', new)
            new = (new[:m.end()] + '\n' + tag + new[m.end():]) if m else new.replace('</head>', tag + '\n</head>')
        if new != src:
            with open(path, 'w', encoding='utf-8') as fh:
                fh.write(new)
            changed.append(rel)
    return changed


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=S.PROD_BASE)
    ap.add_argument('--out', default=ROOT)
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--check', action='store_true', help='verify every internal link resolves')
    ap.add_argument('--no-inject', action='store_true')
    ap.add_argument('--google-verification', default='', help='the content value from his Search Console HTML tag')
    ap.add_argument('--bing-verification', default='', help='the content value from his Bing msvalidate.01 tag')
    args = ap.parse_args()
    base = args.base if args.base.endswith('/') else args.base + '/'
    out_root = os.path.abspath(args.out)
    de_base = base + 'de/'

    if args.check:
        done = inject_verification(out_root, args.google_verification, args.bing_verification)
        if done:
            print('verification tag written to: ' + ', '.join(done))
        elif args.google_verification or args.bing_verification:
            print('verification tag already in place, nothing changed')
        bad = check_links(out_root, base)
        print(f'link check: {len(bad)} broken')
        for rel, href in bad[:40]:
            print(f'  {rel} -> {href}')
        return 1 if bad else 0

    course, mods = load_course()
    lessons = load_lessons(mods)
    words = load('dict.json')
    films = load('stories.json').get('films', [])
    exams = load('exams.json').get('exams', [])

    # word -> the lesson that teaches it (its vocabulary list), else the module's first lesson
    lesson_of_word = {}
    for x in lessons:
        for v in (x['full'].get('vocab') or []):
            lesson_of_word.setdefault(v.get('de'), x['lesson']['id'])
    for x in lessons:
        for v in (x['full'].get('vocab') or []):
            lesson_of_word.setdefault(v.get('de'), x['lesson']['id'])

    files = {}
    files['de/start/index.html'] = start_page(de_base, mods, lessons, exams, len(words))
    files['de/lessons/index.html'] = lessons_index(de_base, mods, lessons)
    for i, x in enumerate(lessons):
        prev = lessons[i - 1] if i > 0 and lessons[i - 1]['level'] == x['level'] else None
        nxt = lessons[i + 1] if i + 1 < len(lessons) and lessons[i + 1]['level'] == x['level'] else None
        files[f'de/lesson/{x["lesson"]["id"]}/index.html'] = lesson_page(de_base, x, prev, nxt)
    files['de/grammatik/index.html'] = grammar_page(de_base, mods, lessons)
    dict_files, groups = dict_pages(de_base, words, lesson_of_word)
    files.update({'de/' + k: v for k, v in dict_files.items()})
    story_files, films_sorted = stories_pages(de_base, films)
    files.update({'de/' + k: v for k, v in story_files.items()})
    files.update({'de/' + k: v for k, v in exam_level_pages(de_base, exams, lessons).items()})
    files['de/feed.xml'] = feed_xml(de_base, films)

    # sitemap: everything the two generators write
    lastmod = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    paths = [('de/', '1.0'), ('de/start/', '0.9'), ('de/lessons/', '0.9'), ('de/learn/', '0.9')]
    paths += [(f'de/learn/{lv}/', '0.9') for lv in LEVEL_ORDER]
    paths += [('de/road/', '0.9')]
    paths += [('de/grammatik/', '0.8'), ('de/wortschatz/', '0.8'), ('de/stories/', '0.8'),
              ('de/exam/', '0.8'),
              ('de/guides/sprachniveau-visum/', '0.8'), ('de/guides/telc-maroc/', '0.8')]
    paths += [(f'de/lesson/{x["lesson"]["id"]}/', '0.7') for x in lessons]
    paths += [(f'de/wortschatz/{c}/', '0.6') for c in LETTERS if len(groups.get(c, [])) >= MIN_LETTER]
    paths += [(f'de/story/{f["id"]}/', '0.6') for f in films_sorted]
    paths += [(f'de/exam/{e.get("level")}/', '0.7') for e in exams]
    files['sitemap.xml'] = S.sitemap(base, paths, lastmod)

    for rel, content in files.items():
        if not args.dry_run:
            S.write(out_root, rel, content)
    print(('would write ' if args.dry_run else 'wrote ') + f'{len(files)} files '
          f'({len(lessons)} lessons, {len(films)} stories, {len(words)} words, '
          f'{len(exams)} exams, {sum(1 for c in LETTERS if len(groups.get(c, [])) >= MIN_LETTER)} letter pages)')

    if not args.dry_run:
        man = write_manifest(out_root, list(files.keys()))
        print('build/shell/seo.json: %d paths for the worker shell' % len(man))

    if not args.dry_run and not args.no_inject:
        changed = inject(out_root, de_base)
        print(f'injected nav + lesson links into {len(changed)} existing pages')
        stats = {'n': len(lessons), 'a1': len([x for x in lessons if x['level'] == 'a1']),
                 'g': len([x for x in lessons if (x['full'].get('grammar') or {}).get('title')]),
                 'w': len(words), 'f': len(films)}
        home = inject_home(out_root, stats)
        print({'inserted': 'de/index.html static block: inserted',
               'already': 'de/index.html static block: already there',
               'missing': 'WARNING de/index.html not found',
               'blocked': 'WARNING de/index.html: #app is not empty, block NOT inserted (someone else put content there)',
               'head-changed': 'WARNING de/index.html: head changed, nothing written'}[home])
        done = inject_verification(out_root, args.google_verification, args.bing_verification)
        if done:
            print('verification tag written to: ' + ', '.join(done))
        elif args.google_verification or args.bing_verification:
            print('verification tag already in place, nothing changed')
        bad = check_links(out_root, base)
        print(f'link check: {len(bad)} broken')
        for rel, href in bad[:20]:
            print(f'  {rel} -> {href}')


if __name__ == '__main__':
    sys.exit(main() or 0)
