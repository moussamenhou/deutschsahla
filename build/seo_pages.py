#!/usr/bin/env python3
"""DeutschSahla — generates the static, crawlable side of the site.

The app is one hash-routed page (#/learn/a1 and so on), and a fragment is never a URL a search
engine indexes. So the routes that carry search intent get a real file at a real path:

    /learn/            the whole path, A1 -> B2
    /learn/a1/ ... /b2/  one page per level: outline, modules, lesson titles, JSON-LD Course
    /exam/             the four telc mock exams and their format

It also writes sitemap.xml and robots.txt, refreshes the JSON-LD graph in index.html between the
<!-- seo:jsonld --> markers, and stamps a content hash into sw.js so a deploy gets a fresh cache.

    python3 build/seo_pages.py                 # write everything, production URLs
    python3 build/seo_pages.py --base http://localhost:8101/ --out /tmp/preview
    python3 build/seo_pages.py --dry-run

Only reads data/*.json. Never touches data/lessons, the German content, or the app's CSS.
"""

import argparse
import hashlib
import html
import json
import os
import re
import sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROD_BASE = 'https://moussamenhou.github.io/deutschsahla/'

LEVEL_DE = {
    'a1': 'Deutsch A1 für Arabischsprachige — Wortschatz, Grammatik, Dialoge und Übungen mit Audio, auf Arabisch erklärt.',
    'a2': 'Deutsch A2 für Arabischsprachige — Alltag, Behörden, Gesundheit und Reisen, auf Arabisch erklärt.',
    'b1': 'Deutsch B1 für Arabischsprachige — Meinung, Argumentation und die Themen der telc B1 Sprechen-Prüfung.',
    'b2': 'Deutsch B2 für Arabischsprachige — Diskussion, Beruf und Stil, mit telc-B2-Testmodellen.',
}

LEVEL_SEARCH = {
    'a1': ['تعلّم الألمانية من الصفر', 'الألمانية للمبتدئين بالعربية', 'Deutsch A1 lernen', 'telc A1 تحضير'],
    'a2': ['الألمانية A2 بالعربية', 'الألمانية للحياة اليومية', 'Deutsch A2 lernen', 'telc A2 تحضير'],
    'b1': ['تحضير telc B1', 'telc B1 Sprechen بالعربية', 'الألمانية B1 للمحادثة', 'Deutsch B1 lernen'],
    'b2': ['تحضير telc B2', 'الألمانية للعمل في ألمانيا', 'النقاش باللغة الألمانية B2', 'Deutsch B2 lernen'],
}

LOGO = ('<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'
        '<rect width="64" height="64" rx="14" fill="#0A1730"/>'
        '<path d="M14 46 32 16l18 30" fill="none" stroke="#D8A62B" stroke-width="4.5" '
        'stroke-linejoin="round" stroke-linecap="round"/>'
        '<path d="M23 46h18" stroke="#F5F1E6" stroke-width="4.5" stroke-linecap="round"/></svg>')

def fmtn(n):
    """A quantity as text, grouped with dots: 1307 -> 1.307.

    A plain space between digit groups is a bidi trap in an RTL line: the two
    groups can render in the wrong order. The dot has no direction, so it holds.
    """
    if isinstance(n, str):
        return n
    return f'{int(n):,}'.replace(',', '.')


def esc(s):
    return html.escape(str(s if s is not None else ''), quote=True)


def load(name, site='de'):
    """Each site carries its own data/ next to its page: de/data, en/data, fr/data."""
    with open(os.path.join(ROOT, site, 'data', name), encoding='utf-8') as f:
        return json.load(f)


def levels_view(course):
    """Level rows with the numbers that are actually in the data (same rule as assets/js/data.js)."""
    out = []
    for lv in course.get('levels', []):
        mods = [m for m in course.get('modules', []) if m.get('level') == lv['id']]
        ready = [m for m in mods if m.get('status') == 'ready']
        lessons = [l for m in mods for l in m.get('lessons', [])]
        ready_lessons = [l for m in ready for l in m.get('lessons', [])]
        minutes = sum(int(l.get('minutes') or 12) for l in lessons)
        out.append({
            'id': lv['id'], 'name': lv['name'], 'title': lv.get('title', ''), 'desc': lv.get('desc', ''),
            'modules': mods, 'ready_modules': ready, 'lesson_count': len(lessons),
            'ready_lesson_count': len(ready_lessons), 'hours': round(minutes / 60.0, 1),
            'status': 'ready' if ready else 'soon',
        })
    return out


def root_of(base):
    """Assets live once at the Pages root while the pages sit in /de/, /en/, /fr/.
    Every stylesheet, font, icon and manifest link has to resolve from the language
    folder back to the root, or the page loads with no CSS at all."""
    m = re.match(r'^(.*/)(?:de|en|fr)/$', base)
    return m.group(1) if m else base


def head(*, base, title, desc, path, jsonld=None, og_type='article'):
    url = base + path
    root = root_of(base)
    image = root + 'assets/img/og-cover.png'
    blocks = [
        '<!doctype html>',
        '<html lang="ar" dir="rtl" data-theme="light">',
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
        f'<title>{esc(title)}</title>',
        f'<meta name="description" content="{esc(desc)}">',
        '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">',
        f'<link rel="canonical" href="{esc(url)}">',
        '<meta name="theme-color" content="#0A1730">',
        '<meta name="color-scheme" content="light dark">',
        f'<link rel="icon" href="{esc(root)}favicon.ico" sizes="any">',
        f'<link rel="icon" href="{esc(root)}assets/img/favicon-32.png" type="image/png" sizes="32x32">',
        f'<link rel="apple-touch-icon" href="{esc(root)}assets/img/apple-touch-icon.png" sizes="180x180">',
        f'<link rel="manifest" href="{esc(root)}manifest.webmanifest">',
        f'<meta property="og:type" content="{esc(og_type)}">',
        '<meta property="og:site_name" content="DeutschSahla">',
        '<meta property="og:locale" content="ar_MA">',
        f'<meta property="og:url" content="{esc(url)}">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(desc)}">',
        f'<meta property="og:image" content="{esc(image)}">',
        '<meta property="og:image:type" content="image/png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="DeutschSahla — الألمانية من الصفر إلى C1 بالعربية، بمنهج telc">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{esc(title)}">',
        f'<meta name="twitter:description" content="{esc(desc)}">',
        f'<meta name="twitter:image" content="{esc(image)}">',
        '<meta name="twitter:image:alt" content="DeutschSahla — الألمانية من الصفر إلى C1 بالعربية، بمنهج telc">',
        f'<link rel="stylesheet" href="{esc(root)}assets/fonts/fonts.css">',
        f'<link rel="stylesheet" href="{esc(root)}assets/css/prerender.css">',
    ]
    if jsonld:
        blocks.append('<script type="application/ld+json">' +
                      json.dumps(jsonld, ensure_ascii=False, separators=(',', ':')) + '</script>')
    blocks.append('</head>')
    return '\n'.join(blocks)


def chrome_top(base, crumb, current, flat=False):
    links = ([('learn', 'المسار', base + '#/learn'), ('exam', 'الامتحان', base + '#/exam')] if flat
             else [('learn', 'المسار', base + 'learn/'), ('exam', 'الامتحان', base + 'exam/')])
    nav = ''.join(
        '<a href="%s"%s>%s</a>' % (esc(href), ' aria-current="page"' if k == current else '', esc(label))
        for k, label, href in links)
    trail = ''.join(
        (f'<a href="{esc(href)}">{esc(label)}</a>' if href else f'<span>{esc(label)}</span>') +
        ('<span class="sep">/</span>' if i < len(crumb) - 1 else '')
        for i, (label, href) in enumerate(crumb))
    return f'''<header class="top"><div class="wrap">
  <a class="brand" href="{esc(base)}">{LOGO}<span class="brand-name">DeutschSahla</span></a>
  <nav>{nav}<a class="btn" href="{esc(base)}#/learn">افتح التطبيق</a></nav>
</div></header>
<main class="wrap">
  <nav class="crumb" aria-label="مسار التصفح">{trail}</nav>'''


def chrome_bottom(base, SWBASE=None, flat=False, visits=''):
    # the one worker sits at the Pages root; each site's pages point up at it
    SWBASE = SWBASE or re.sub(r'(de|en|fr)/$', '', base)
    return f'''</main>
<footer><div class="wrap">
  <span>DeutschSahla — الألمانية من الصفر إلى C1، بالعربية وبمنهج telc.</span>
  <a href="{esc(base)}{'#/learn' if flat else 'learn/'}">المسار</a>
  <a href="{esc(base)}{'#/exam' if flat else 'exam/'}">الامتحان</a>
  <a href="{esc(base)}#/sources">المصادر</a>
  {visits}
</div></footer>
<script>
if ('serviceWorker' in navigator) {{
  window.addEventListener('load', function () {{
    navigator.serviceWorker.register('{SWBASE}sw.js', {{ scope: '{SWBASE}', updateViaCache: 'none' }}).catch(function () {{}});
  }});
}}
</script>
</body>
</html>
'''


def sw_script(base):
    return base


def level_jsonld(base, lv, course):
    url = base + 'learn/' + lv['id'] + '/'
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Course',
                '@id': url + '#course',
                'name': f"الألمانية {lv['name']} — {lv['title']} (Deutsch {lv['name']})",
                'alternateName': f"Deutsch {lv['name']} für Arabischsprachige",
                'description': lv['desc'] + ' ' + LEVEL_DE.get(lv['id'], ''),
                'url': url,
                'inLanguage': 'ar',
                'educationalLevel': lv['name'],
                'teaches': ['الألمانية ' + lv['name'], 'Wortschatz ' + lv['name'], 'Grammatik ' + lv['name'],
                            'Hören', 'Lesen', 'Schreiben', 'Sprechen'],
                'isAccessibleForFree': True,
                'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base},
                'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'MAD',
                           'availability': 'https://schema.org/InStock', 'url': url},
                'hasCourseInstance': {
                    '@type': 'CourseInstance', 'courseMode': 'online',
                    'courseWorkload': 'PT%dH' % max(1, round(lv['hours'])),
                    'location': {'@type': 'VirtualLocation', 'url': url},
                },
                'isPartOf': {'@id': base + '#course'},
                'numberOfCredits': None,
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                    {'@type': 'ListItem', 'position': 2, 'name': 'المسار', 'item': base + 'learn/'},
                    {'@type': 'ListItem', 'position': 3, 'name': lv['name'], 'item': url},
                ],
            },
        ],
    }


def strip_none(obj):
    if isinstance(obj, dict):
        return {k: strip_none(v) for k, v in obj.items() if v is not None}
    if isinstance(obj, list):
        return [strip_none(v) for v in obj]
    return obj


def learn_index(base, levels, course, exams, words):
    total_lessons = sum(l['lesson_count'] for l in levels)
    total_mods = sum(len(l['modules']) for l in levels)
    total_hours = round(sum(l['hours'] for l in levels))
    title = f'المسار الكامل: دروس الألمانية من A1 إلى C1 ({fmtn(total_lessons)} درس) | DeutschSahla'
    desc = (f'مسار DeutschSahla كامل: {fmtn(total_lessons)} درساً في {fmtn(total_mods)} وحدة من A1 إلى C1، بالعربية وعلى منهج telc — '
            'مفردات بالنطق، وقواعد مشروحة، وحوارات، وتمارين تصحح نفسها. اختر المستوى الذي تبحث عنه.')
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'CollectionPage',
                '@id': base + 'learn/#page',
                'name': title,
                'description': desc,
                'url': base + 'learn/',
                'inLanguage': 'ar',
                'isPartOf': {'@id': base + '#website'},
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                    {'@type': 'ListItem', 'position': 2, 'name': 'المسار', 'item': base + 'learn/'},
                ],
            },
        ],
    }
    cards = []
    for lv in levels:
        cards.append(f'''<li>
  <span class="tag">{esc(lv['name'])}</span>
  <h2>{esc(lv['title'])}</h2>
  <p>{esc(lv['desc'])}</p>
  <span class="meta">{fmtn(lv['lesson_count'])} درس · {len(lv['modules'])} وحدة · {lv['hours']} ساعة</span>
  <a class="more" href="{esc(base)}learn/{esc(lv['id'])}/">شاهد دروس {esc(lv['name'])} ←</a>
</li>''')
    body = chrome_top(base, [('الرئيسية', base), ('المسار', None)], 'learn')
    body += f'''
  <h1>المسار الكامل: من A1 إلى C1</h1>
  <p class="lead">{esc(desc)}</p>
  <p class="de">Deutsch lernen auf Arabisch — A1 bis C1, telc-Vorbereitung, mit Wortschatz, Grammatik und Dialogen.</p>
  <ul class="facts">
    <li><b>{fmtn(total_lessons)}</b><span>درس مكتوب</span></li>
    <li><b>{fmtn(total_mods)}</b><span>وحدة</span></li>
    <li><b>{len(levels)}</b><span>مستويات</span></li>
    <li><b>{len(exams)}</b><span>نماذج امتحان</span></li>
    <li><b>{fmtn(words)}</b><span>كلمة في القاموس</span></li>
    <li><b>{fmtn(total_hours)}</b><span>ساعة تقديرية</span></li>
  </ul>
  <h2 class="sect">المستويات</h2>
  <ul class="levels">{''.join(cards)}</ul>
  <h2 class="sect">كيف تعمل</h2>
  <div class="mod">
    <p class="mdesc">كل درس فيه مفردات بالنطق الألماني، قاعدة مشروحة بالعربية، حوار مسجّل، وتمارين تصحح نفسها.
    التقدم يُسجل في هاتفك وحده، بلا تسجيل وبلا حساب. التطبيق يُثبَّت على الشاشة الرئيسية ويعمل بلا إنترنت،
    والدروس التي فتحتها تُسجل لتجدها أوفلاين.</p>
    <p><a href="{esc(base)}#/placement">اختبار تحديد المستوى</a> · <a href="{esc(base)}#/dict">القاموس</a> ·
    <a href="{esc(base)}#/exam">الامتحانات التجريبية</a></p>
  </div>
  <div class="note">المحتوى كامل مكتوب عند DeutschSahla. النماذج كتبنى على بنية امتحانات telc الرسمية (الأجزاء، الوقت، النقط، ومعدل النجاح)،
  وبلا أي نص ولا سؤال ولا صوت من telc. <a href="{esc(base)}#/sources">المصادر والتراخيص</a>.</div>
'''
    body += chrome_bottom(base)
    return head(base=base, title=title, desc=desc, path='learn/', jsonld=jsonld, og_type='website') + '\n<body>\n' + body


def level_page(base, lv, course):
    name = lv['name']
    title = f"{name}: {lv['title']} — دروس الألمانية بالعربية ({fmtn(lv['lesson_count'])} درس) | DeutschSahla"
    desc = (f"مستوى {name} من DeutschSahla: {lv['desc']} {fmtn(lv['lesson_count'])} درساً في {len(lv['modules'])} وحدة، "
            'بمفردات بالنطق وقواعد مشروحة وحوارات وتمارين. تحضير telc ' + name + ' بالعربية.')
    mods_html = []
    for m in lv['modules']:
        lessons = ''.join(
            f'<li><a href="{esc(base)}#/lesson/{esc(l["id"])}">{esc(l["title"])}'
            f'<span class="de">{esc(l.get("de", ""))}</span>'
            f'<span class="min">{esc(l.get("minutes", 12))} د</span></a></li>'
            for l in m.get('lessons', []))
        mods_html.append(f'''<div class="mod">
  <h3><span class="n">{int(m.get('n', 0)):02d}</span>{esc(m.get('title', ''))}<em>{esc(m.get('titleDe', ''))}</em></h3>
  <p class="mdesc">{esc(m.get('desc', ''))}</p>
  <ul class="lessons">{lessons}</ul>
</div>''')
    first = (lv['modules'][0]['lessons'][0]['id'] if lv['modules'] and lv['modules'][0].get('lessons') else '')
    others = [l for l in levels_cache if l['id'] != lv['id']]
    other_links = ' · '.join(f'<a href="{esc(base)}learn/{esc(o["id"])}/">{esc(o["name"])}</a>' for o in others)
    body = chrome_top(base, [('الرئيسية', base), ('المسار', base + 'learn/'), (name, None)], 'learn')
    body += f'''
  <h1><span class="lvl">{esc(name)}</span> — {esc(lv['title'])}</h1>
  <p class="lead">{esc(lv['desc'])} كل درس فيه مفردات بالنطق الألماني، قاعدة مشروحة بالعربية، حوار، وتمارين تصحح نفسها.</p>
  <p class="de">{esc(LEVEL_DE.get(lv['id'], ''))}</p>
  <div class="cta">
    <a class="btn" href="{esc(base)}#/learn/{esc(lv['id'])}">افتح مستوى {esc(name)} فالتطبيق</a>
    {f'<a class="btn alt" href="{esc(base)}#/lesson/{esc(first)}">جرّب أول درس</a>' if first else ''}
  </div>
  <ul class="facts">
    <li><b>{fmtn(lv['lesson_count'])}</b><span>درس</span></li>
    <li><b>{len(lv['modules'])}</b><span>وحدة</span></li>
    <li><b>{lv['hours']}</b><span>ساعة تقديرية</span></li>
    <li><b>{esc(name)}</b><span>المستوى (CEFR)</span></li>
  </ul>
  <h2 class="sect">الوحدات والدروس</h2>
  {''.join(mods_html)}
  <div class="note">كتقلب على مستوى آخر؟ {other_links}</div>
'''
    body += chrome_bottom(base)
    return head(base=base, title=title, desc=desc, path=f"learn/{lv['id']}/",
                jsonld=strip_none(level_jsonld(base, lv, course))) + '\n<body>\n' + body


def exam_page(base, exams, levels):
    lv_names = ' '.join(l['name'] for l in levels)
    title = f"امتحانات telc تجريبية {lv_names} بمؤقت ({len(exams)} نماذج) | DeutschSahla"
    desc = (f'{len(exams)} نماذج امتحان telc تجريبية بمؤقت وتصحيح مع شرح: Hören، Lesen، Schreiben، Sprechen — '
            'بنفس بنية الامتحان الرسمية: الأجزاء، وعدد الأسئلة، والوقت، والنقاط، ومعدل النجاح.')
    items = []
    rows = []
    for i, ex in enumerate(exams, 1):
        parts = ''.join(
            f"<li>{esc(p.get('name', ''))} — {esc(p.get('minutes', ''))} دقيقة · {esc(p.get('points', ''))} نقطة</li>"
            for p in ex.get('parts', []))
        rows.append(f'''<div class="exam">
  <h3>{esc(ex.get('title', ''))}</h3>
  <p class="sub">{esc(ex.get('sub', ''))}</p>
  <p>{esc(ex.get('desc', ''))}</p>
  <ul>{parts}
    <li>المجموع: {esc(ex.get('total', ''))} نقطة · النجاح من {esc(ex.get('pass', ''))} · {esc(ex.get('duration', ''))} دقيقة</li>
  </ul>
  <p style="margin-top:.5rem"><a href="{esc(base)}#/exam/{esc(ex.get('id', ''))}">افتح النموذج بمؤقت ←</a></p>
</div>''')
        items.append({
            '@type': 'LearningResource',
            'name': ex.get('title', ''),
            'description': ex.get('desc', ''),
            'learningResourceType': 'exam',
            'educationalLevel': str(ex.get('level', '')).upper(),
            'inLanguage': 'ar',
            'isAccessibleForFree': True,
            'url': base + 'exam/',
            'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base},
        })
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {'@type': 'CollectionPage', '@id': base + 'exam/#page', 'name': title, 'description': desc,
             'url': base + 'exam/', 'inLanguage': 'ar', 'isPartOf': {'@id': base + '#website'}},
            {'@type': 'ItemList', 'name': title, 'itemListElement': items},
            {'@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                {'@type': 'ListItem', 'position': 2, 'name': 'الامتحان', 'item': base + 'exam/'}]},
        ],
    }
    body = chrome_top(base, [('الرئيسية', base), ('الامتحان', None)], 'exam')
    body += f'''
  <h1>امتحانات telc تجريبية بمؤقت</h1>
  <p class="lead">{esc(desc)}</p>
  <p class="de">telc Prüfungstraining A1 bis C1 — Testmodelle mit Timer, auf Arabisch erklärt.</p>
  <div class="cta"><a class="btn" href="{esc(base)}#/exam">افتح الامتحانات فالتطبيق</a></div>
  {''.join(rows)}
  <div class="note">النماذج كتبنى على بنية امتحانات telc الرسمية (الأجزاء، الوقت، النقط، ومعدل النجاح)، وبلا أي نص ولا سؤال ولا صوت من telc.
  <a href="{esc(base)}#/sources">المصادر والتراخيص</a>.</div>
'''
    body += chrome_bottom(base)
    return head(base=base, title=title, desc=desc, path='exam/', jsonld=jsonld, og_type='website') + '\n<body>\n' + body


def home_jsonld(base, course, levels, exams, words, lessons_total):
    parts = [{
        '@type': 'Course',
        '@id': base + 'learn/' + lv['id'] + '/#course',
        'name': f"الألمانية {lv['name']} — {lv['title']}",
        'url': base + 'learn/' + lv['id'] + '/',
        'educationalLevel': lv['name'],
    } for lv in levels]
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': base + '#website',
                'url': base,
                'name': 'DeutschSahla',
                'alternateName': ['Deutsch lernen auf Arabisch', 'تعلم الألمانية بالعربية'],
                'inLanguage': 'ar',
                'description': ('دروس ألمانية مكتوبة بالعربية من A1 إلى C1 على منهج telc: مفردات بالنطق، قواعد، '
                                'حوارات، وامتحانات telc تجريبية بمؤقت.'),
                'publisher': {'@id': base + '#org'},
            },
            {
                '@type': 'EducationalOrganization',
                '@id': base + '#org',
                'name': 'DeutschSahla',
                'url': base,
                'logo': {'@type': 'ImageObject', 'url': root_of(base) + 'assets/img/icon-512.png',
                         'width': 512, 'height': 512},
            },
            {
                '@type': 'Course',
                '@id': base + '#course',
                'name': 'الألمانية من الصفر إلى C1 — بالعربية، بمنهج telc',
                'alternateName': 'Deutsch A1 bis C1 für Arabischsprachige',
                'description': (f'{fmtn(lessons_total)} درس مكتوب بالعربية من A1 إلى C1: مفردات بالنطق الألماني، قواعد مشروحة، '
                                f'حوارات، وتمارين تصحح نفسها، وقاموس من {fmtn(words)} كلمة، وخمسة نماذج امتحان telc بمؤقت.'),
                'url': base,
                'inLanguage': 'ar',
                'teaches': [f'الألمانية {lv["name"]}' for lv in levels] +
                            ['Hören', 'Lesen', 'Schreiben', 'Sprechen'],
                'educationalLevel': [lv['name'] for lv in levels],
                'isAccessibleForFree': True,
                'provider': {'@id': base + '#org'},
                'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'MAD',
                           'availability': 'https://schema.org/InStock', 'url': base},
                'hasCourseInstance': {
                    '@type': 'CourseInstance', 'courseMode': 'online',
                    'courseWorkload': 'PT%dH' % max(1, round(sum(lv['hours'] for lv in levels))),
                    'location': {'@type': 'VirtualLocation', 'url': base},
                },
                'hasPart': parts,
            },
        ],
    }


# ---------------------------------------------------------------- English site pages
# Same shape as the French pair, but the English course has three levels, so the home page
# lists them and each level gets its own page under en/learn/<id>/.

def en_home_page(base, course, words):
    levels = course['levels']
    mods = course['modules']
    lessons_total = sum(len(m.get('lessons', [])) for m in mods)
    first_name = levels[0]['name'] if levels else 'A1'
    last_name = levels[-1]['name'] if levels else 'B1'
    title = f"مسار الإنجليزية — {fmtn(lessons_total)} درساً بالعربية من {first_name} إلى {last_name} | DeutschSahla"
    desc = (f"مسار الإنجليزية من {first_name} إلى {last_name}: {fmtn(lessons_total)} درساً في {fmtn(len(mods))} وحدة، "
            'بمفردات بالنطق الإنجليزي، وقواعد مشروحة بالعربية، وحوارات، وتمارين تصحح نفسها. '
            f'وقاموس من {fmtn(words)} كلمة. مجاناً وبلا تسجيل.')
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Course',
                '@id': base + '#course',
                'name': f'الإنجليزية من {first_name} إلى {last_name} — بالعربية',
                'alternateName': 'English A1 to B1 for Arabic speakers',
                'description': desc,
                'url': base,
                'inLanguage': 'ar',
                'teaches': [f'الإنجليزية {l["name"]}' for l in levels],
                'educationalLevel': first_name,
                'isAccessibleForFree': True,
                'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base},
                'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'MAD',
                           'availability': 'https://schema.org/InStock', 'url': base},
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                    {'@type': 'ListItem', 'position': 2, 'name': 'المسار', 'item': base + 'learn/'},
                ],
            },
        ],
    }
    cards = ''.join(f"""<div class="lvlcard">
  <h3><span class="lvl">{esc(l['name'])}</span> {esc(l.get('title', ''))}</h3>
  <p>{esc(l.get('desc', ''))}</p>
  <p class="meta">{esc(l.get('lessons', 0))} درس · {esc(l.get('hours', 0))} ساعة</p>
  <a class="more" href="{esc(base)}learn/{esc(l['id'])}/">شاهد دروس {esc(l['name'])} ←</a>
</div>""" for l in levels)
    body = chrome_top(base, [('الرئيسية', base), ('المسار', None)], 'learn', flat=True)
    body += f'''
  <h1><span class="lvl">{esc(first_name)} – {esc(last_name)}</span> — الإنجليزية بالعربية</h1>
  <p class="lead">{esc(desc)}</p>
  <p class="de">English A1 to B1 for Arabic speakers — vocabulary with audio, grammar explained in Arabic, dialogues and self-correcting exercises.</p>
  <div class="cta">
    <a class="btn" href="{esc(base)}#/learn">افتح الإنجليزية في التطبيق</a>
  </div>
  <ul class="facts">
    <li><b>{fmtn(lessons_total)}</b><span>درس</span></li>
    <li><b>{fmtn(len(mods))}</b><span>وحدة</span></li>
    <li><b>{fmtn(words)}</b><span>كلمة في القاموس</span></li>
    <li><b>{len(levels)}</b><span>مستويات</span></li>
  </ul>
  <h2 class="sect">المستويات</h2>
  {cards}
'''
    body += chrome_bottom(base, flat=True)
    return head(base=base, title=title, desc=desc, path='learn/', jsonld=jsonld, og_type='website') + '\n<body>\n' + body


def en_level_page(base, course, words, lv):
    name = lv['name']
    # each level owns its modules: en-a1 has its own twelve, and so on
    mods = [m for m in course['modules'] if m.get('level') == lv['id']] or course['modules']
    lessons = [l for m in mods for l in m.get('lessons', [])]
    title = f"{name}: {lv.get('title', '')} — دروس الإنجليزية بالعربية ({fmtn(len(lessons))} درس) | DeutschSahla"
    desc = (f"مستوى الإنجليزية {name} من DeutschSahla: {esc(lv.get('desc', ''))} "
            f"{fmtn(len(lessons))} درساً في {fmtn(len(mods))} وحدة، بمفردات بالنطق الإنجليزي، وقواعد مشروحة بالعربية، "
            'وحوارات، وتمارين تصحح نفسها.')
    mods_html = ''.join(f"""<div class="mod">
  <h3><span class="n">{i:02d}</span>{esc(m.get('title', ''))}<em>{esc(m.get('titleDe', ''))}</em></h3>
  <p class="mdesc">{esc(m.get('desc', ''))}</p>
  <ul class="lessons">{''.join(
      f'<li><a href="{esc(base)}#/lesson/{esc(l["id"])}">{esc(l["title"])}<span class="de">{esc(l.get("de", ""))}</span>'
      f'<span class="min">{esc(l.get("minutes", 12))} د</span></a></li>' for l in m.get('lessons', []))}</ul>
</div>""" for i, m in enumerate(mods, 1))
    first = lessons[0]['id'] if lessons else ''
    others = [l for l in course['levels'] if l['id'] != lv['id']]
    other_links = ' · '.join(f'<a href="{esc(base)}learn/{esc(o["id"])}/">{esc(o["name"])}</a>' for o in others)
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Course',
                '@id': base + f'learn/{lv["id"]}/#course',
                'name': f'الإنجليزية {name} — بالعربية',
                'alternateName': f'English {name} for Arabic speakers',
                'description': desc,
                'url': base + f'learn/{lv["id"]}/',
                'inLanguage': 'ar',
                'educationalLevel': name,
                'teaches': [f'الإنجليزية {name}', f'Vocabulary {name}', f'Grammar {name}'],
                'isAccessibleForFree': True,
                'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base},
                'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'MAD',
                           'availability': 'https://schema.org/InStock', 'url': base + f'learn/{lv["id"]}/'},
                'isPartOf': {'@id': base + '#course'},
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                    {'@type': 'ListItem', 'position': 2, 'name': 'المسار', 'item': base + 'learn/'},
                    {'@type': 'ListItem', 'position': 3, 'name': name, 'item': base + f'learn/{lv["id"]}/'},
                ],
            },
        ],
    }
    body = chrome_top(base, [('الرئيسية', base), ('الإنجليزية', base + 'learn/'), (name, None)], 'learn', flat=True)
    body += f'''
  <h1><span class="lvl">{esc(name)}</span> — {esc(lv.get('title', ''))}</h1>
  <p class="lead">{esc(lv.get('desc', ''))} كل درس فيه مفردات بالنطق الإنجليزي، قاعدة مشروحة بالعربية، حوار، وتمارين تصحح نفسها.</p>
  <p class="de">English {esc(name)} — vocabulary with audio, grammar explained in Arabic, dialogues and self-correcting exercises.</p>
  <div class="cta">
    <a class="btn" href="{esc(base)}#/learn/{esc(lv['id'])}">افتح مستوى {esc(name)} في التطبيق</a>
    {f'<a class="btn alt" href="{esc(base)}#/lesson/{esc(first)}">جرّب أول درس</a>' if first else ''}
  </div>
  <ul class="facts">
    <li><b>{fmtn(len(lessons))}</b><span>درس</span></li>
    <li><b>{fmtn(len(mods))}</b><span>وحدة</span></li>
    <li><b>{fmtn(words)}</b><span>كلمة في القاموس</span></li>
    <li><b>{esc(name)}</b><span>المستوى (CEFR)</span></li>
  </ul>
  <h2 class="sect">الوحدات والدروس</h2>
  {mods_html}
  <div class="note">{'هل تبحث عن مستوى آخر؟ ' + other_links if other_links else ''}</div>
'''
    body += chrome_bottom(base, flat=True)
    return head(base=base, title=title, desc=desc, path=f'learn/{lv["id"]}/',
                jsonld=strip_none(jsonld)) + '\n<body>\n' + body


def load_en():
    """English course + dictionary, from en/data with the same file names."""
    course = load('course.json', 'en')
    words = len(load('dict.json', 'en'))
    return course, words


def load_fr():
    """French course + dictionary. French lives in data/fr/ with the same file names as German."""
    course = load('course.json', 'fr')
    words = len(load('dict.json', 'fr'))
    return course, words


def fr_home_page(base, course, words):
    lv = course['levels'][0]
    mods = course['modules']
    lessons = [l for m in mods for l in m.get('lessons', [])]
    title = f"الفرنسية A1 — {fmtn(len(lessons))} درس بالعربية من الصفر | DeutschSahla"
    desc = ('الفرنسية A1 كاملة بالعربية: التحيات، الأرقام والحروف، الأدوات والجنس، être و avoir، أفعال -er، '
            'النفي والسؤال، الوقت، العائلة، الطعام، الاتجاهات، والتسوق — '
            f'{fmtn(len(lessons))} درساً في {fmtn(len(mods))} وحدات، وقاموس من {fmtn(words)} كلمة بالنطق الفرنسي.')
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Course',
                '@id': base + 'fr/#course',
                'name': 'الفرنسية A1 — بالعربية، من الصفر',
                'alternateName': 'Français A1 pour arabophones',
                'description': desc,
                'url': base + 'fr/',
                'inLanguage': 'ar',
                'teaches': ['الفرنسية A1', 'Vocabulaire A1', 'Grammaire A1', 'Compréhension orale'],
                'educationalLevel': 'A1',
                'isAccessibleForFree': True,
                'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base},
                'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'MAD',
                           'availability': 'https://schema.org/InStock', 'url': base + 'fr/'},
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                    {'@type': 'ListItem', 'position': 2, 'name': 'الفرنسية A1', 'item': base + 'fr/'},
                ],
            },
        ],
    }
    cards = ''.join(f"""<div class="mod">
  <h3><span class="n">{int(m.get('n', 0)):02d}</span>{esc(m.get('title', ''))}<em>{esc(m.get('titleDe', ''))}</em></h3>
  <p class="mdesc">{esc(m.get('desc', ''))}</p>
  <ul class="lessons">{''.join(
      f'<li><a href="{esc(base)}#/lesson/{esc(l["id"])}">{esc(l["title"])}<span class="de">{esc(l.get("de", ""))}</span>'
      f'<span class="min">{esc(l.get("minutes", 12))} د</span></a></li>' for l in m.get('lessons', []))}</ul>
</div>""" for m in mods)
    body = chrome_top(base, [('الرئيسية', base), ('الفرنسية A1', None)], 'learn', flat=True)
    body += f'''
  <h1><span class="lvl">A1</span> — الفرنسية من الصفر</h1>
  <p class="lead">{esc(desc)}</p>
  <p class="de">Français A1 pour arabophones — salutations, nombres, articles et genre, être et avoir, verbes en -er, négation, heure, famille, nourriture, directions, achats.</p>
  <div class="cta">
    <a class="btn" href="{esc(base)}#/learn/fr-a1">افتح الفرنسية فالتطبيق</a>
    <a class="btn alt" href="{esc(base)}#/lesson/fr-a1-m01-l1">جرّب أول درس</a>
  </div>
  <ul class="facts">
    <li><b>{fmtn(len(lessons))}</b><span>درس</span></li>
    <li><b>{fmtn(len(mods))}</b><span>وحدة</span></li>
    <li><b>{fmtn(words)}</b><span>كلمة في القاموس</span></li>
    <li><b>{lv.get('hours', '')}</b><span>ساعة تقديرية</span></li>
  </ul>
  <h2 class="sect">الوحدات والدروس</h2>
  {cards}
  <div class="note">الفرنسية مفتوحة الآن في مستوى A1. المفردات كلها بالنطق الفرنسي، والقواعد مشروحة بالعربية،
  والحوارات مسجلة. <a href="{esc(base)}#/sources">المصادر والتراخيص</a>.</div>
'''
    body += chrome_bottom(base, flat=True)
    return head(base=base, title=title, desc=desc, path='learn/', jsonld=jsonld, og_type='website') + '\n<body>\n' + body


def fr_level_page(base, course, words):
    lv = course['levels'][0]
    mods = course['modules']
    lessons = [l for m in mods for l in m.get('lessons', [])]
    title = f"A1: البداية — دروس الفرنسية بالعربية ({fmtn(len(lessons))} درس) | DeutschSahla"
    desc = (f"مستوى الفرنسية A1 من DeutschSahla: {fmtn(len(lessons))} درس ف{fmtn(len(mods))} وحدات، "
            'بمفردات بالنطق الفرنسي وقواعد مشروحة بالعربية وحوارات وتمارين تصحح نفسها.')
    mods_html = ''.join(f"""<div class="mod">
  <h3><span class="n">{int(m.get('n', 0)):02d}</span>{esc(m.get('title', ''))}<em>{esc(m.get('titleDe', ''))}</em></h3>
  <p class="mdesc">{esc(m.get('desc', ''))}</p>
  <ul class="lessons">{''.join(
      f'<li><a href="{esc(base)}#/lesson/{esc(l["id"])}">{esc(l["title"])}<span class="de">{esc(l.get("de", ""))}</span>'
      f'<span class="min">{esc(l.get("minutes", 12))} د</span></a></li>' for l in m.get('lessons', []))}</ul>
</div>""" for m in mods)
    first = lessons[0]['id'] if lessons else ''
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Course',
                '@id': base + 'learn/fr-a1/#course',
                'name': 'الفرنسية A1 — البداية',
                'alternateName': 'Français A1 pour arabophones',
                'description': desc,
                'url': base + 'learn/fr-a1/',
                'inLanguage': 'ar',
                'educationalLevel': 'A1',
                'teaches': ['الفرنسية A1', 'Vocabulaire A1', 'Grammaire A1'],
                'isAccessibleForFree': True,
                'provider': {'@type': 'EducationalOrganization', 'name': 'DeutschSahla', 'url': base},
                'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'MAD',
                           'availability': 'https://schema.org/InStock', 'url': base + 'learn/fr-a1/'},
                'isPartOf': {'@id': base + 'fr/#course'},
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                    {'@type': 'ListItem', 'position': 2, 'name': 'المسار', 'item': base + 'learn/'},
                    {'@type': 'ListItem', 'position': 3, 'name': 'A1', 'item': base + 'learn/fr-a1/'},
                ],
            },
        ],
    }
    body = chrome_top(base, [('الرئيسية', base), ('الفرنسية A1', base + 'learn/'), ('A1', None)], 'learn', flat=True)
    body += f'''
  <h1><span class="lvl">A1</span> — الفرنسية · البداية</h1>
  <p class="lead">{esc(lv.get('desc', ''))} كل درس فيه مفردات بالنطق الفرنسي، قاعدة مشروحة بالعربية، حوار، وتمارين تصحح نفسها.</p>
  <p class="de">Français A1 — Wortschatz, Grammatik, Dialoge und Übungen mit Audio, auf Arabisch erklärt.</p>
  <div class="cta">
    <a class="btn" href="{esc(base)}#/learn/fr-a1">افتح مستوى A1 فالتطبيق</a>
    {f'<a class="btn alt" href="{esc(base)}#/lesson/{esc(first)}">جرّب أول درس</a>' if first else ''}
  </div>
  <ul class="facts">
    <li><b>{fmtn(len(lessons))}</b><span>درس</span></li>
    <li><b>{fmtn(len(mods))}</b><span>وحدة</span></li>
    <li><b>{fmtn(words)}</b><span>كلمة في القاموس</span></li>
    <li><b>A1</b><span>المستوى (CEFR)</span></li>
  </ul>
  <h2 class="sect">الوحدات والدروس</h2>
  {mods_html}
  <div class="note">هل تبحث عن الألمانية؟ <a href="{esc(base)}learn/">المسار الكامل من A1 إلى C1</a>.</div>
'''
    body += chrome_bottom(base, flat=True)
    return head(base=base, title=title, desc=desc, path='learn/fr-a1/', jsonld=jsonld) + '\n<body>\n' + body


def sitemap(base, paths, lastmod):
    rows = []
    for p, prio in paths:
        rows.append(f'  <url>\n    <loc>{esc(base + p)}</loc>\n    <lastmod>{lastmod}</lastmod>\n'
                    f'    <changefreq>weekly</changefreq>\n    <priority>{prio}</priority>\n  </url>')
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(rows) + '\n</urlset>\n')


def robots(base):
    return ('# DeutschSahla\n'
            'User-agent: *\n'
            'Allow: /\n'
            '\n'
            f'Sitemap: {base}sitemap.xml\n')


def patch_index_jsonld(out_root, jsonld):
    path = os.path.join(out_root, 'index.html')
    if not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as f:
        src = f.read()
    start = '<!-- seo:jsonld:start -->'
    end = '<!-- seo:jsonld:end -->'
    if start not in src or end not in src:
        raise SystemExit('index.html is missing the seo:jsonld markers')
    block = (start + '\n<script type="application/ld+json">\n' +
             json.dumps(jsonld, ensure_ascii=False, indent=1) + '\n</script>\n' + end)
    new = re.sub(re.escape(start) + r'.*?' + re.escape(end), lambda m: block, src, flags=re.S)
    if new != src:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new)
        return True
    return False


# The shell list lives in build/shell/*.json, one file per workshop, and sw.js carries
# the union of them as a plain static array (build/stamp_sw.py writes it). A workshop
# adds a file to its own manifest and never touches this list or sw.js.
import stamp_sw as shell_manifests  # noqa: E402  (build/ is on the path when this runs)
SHELL_FILES = shell_manifests.shell_paths() + shell_manifests.STAMP_EXTRA


def stamp_sw(out_root):
    """sw.js carries a short hash of the shell files, so a deploy lands in a fresh cache.
    The shell list itself comes from build/shell/*.json; both halves are done in one place."""
    shell_manifests.write_shell(out_root)
    shell_manifests.stamp(out_root)
    return shell_manifests.digest(out_root)


def write(out_root, rel, content):
    path = os.path.join(out_root, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    return rel


def road_page(base):
    """The road, as a page a crawler and a no-JS visitor can read.

    Same five stages as assets/js/spine.js, read through build/road_data.py so the copy
    exists once. It says what the app says and nothing more: the stage names, what each
    one unlocks, the sourced facts with the day they were checked, and the note that the
    lessons issue no certificate. build/check_road.py fails if this page and spine.js
    disagree, which is the failure that would matter: two versions of the same five
    stages, and the wrong one is the one a stranger reads first.
    """
    import road_data as R
    st, lv, src, chk = R.stages(), R.levels(), R.sources(), R.checked()

    title = 'الطريق إلى ألمانيا: خمس مراحل من تعلّم الألمانية حتى العمل | DeutschSahla'
    desc = ('خمس مراحل من أول درس ألمانية حتى العمل في ألمانيا: تعلّم اللغة، أثبت المستوى، '
            'ابنِ الملف، تحضّر المقابلة، وتوصل وتخدم. كل شرط بمصدره الرسمي وتاريخ تحققه، '
            'وما لم نتحقق منه لا نكتبه.')
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {'@type': 'CollectionPage', '@id': base + 'road/#page', 'name': title,
             'description': desc, 'url': base + 'road/', 'inLanguage': 'ar',
             'isPartOf': {'@id': base + '#website'}},
            {'@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
                {'@type': 'ListItem', 'position': 2, 'name': 'الطريق', 'item': base + 'road/'}]},
        ],
    }

    def absu(href):
        return href if href.startswith('http') else base + href

    def srcline(key):
        d = src.get(key)
        if not d:
            return ''
        return ('<br><small>المصدر: <a href="%s" rel="noopener">%s</a> · تحقق %s</small>'
                % (esc(d['url']), esc(d['label']), esc(chk)))

    parts = ['<article class="prose">']
    parts.append('<h1 class="h1">الطريق إلى ألمانيا: خمس مراحل من أول درس حتى الخدمة</h1>')
    parts.append('<p>هذا ماشي غير كورس ألمانية. المواقع الأخرى كتوقف عند الامتحان؛ هنا '
                 'الطريق كامل، وكل مرحلة كتقول ليك شنو غادي تعرف دير فيها وشنو كتفتح ليك '
                 'اللي من بعدها. الألمانية مرحلة وحدة من خمس، وهي اللي كتفتح الباقي.</p>')
    parts.append('<div class="callout"><p>كل شرط وكل رقم فهاد الصفحة معاه المصدر الرسمي '
                 'ديالو وتاريخ التحقق (%s). شنو ما لقيناش ليه مصدر، ما كتبناهش.</p></div>' % esc(chk))

    for x in st:
        parts.append('<h2 id="rd-%s" data-stage="%s">%s · %s <span class="more">%s</span></h2>'
                     % (esc(x['id']), esc(x['id']), esc(x['n']), esc(x['title']), esc(x['range'])))
        parts.append('<p>%s</p>' % esc(x['lead']))
        parts.append('<h3>شنو كتعرف دير هنا</h3><ul>%s</ul>'
                     % ''.join('<li>%s</li>' % esc(i) for i in x['can']))
        parts.append('<h3>شنو كتفتح ليك</h3><ul>%s</ul>'
                     % ''.join('<li>%s</li>' % esc(i) for i in x['opens']))
        if x['facts']:
            parts.append('<div class="tbl"><table><tbody>%s</tbody></table></div>'
                         % ''.join('<tr><th>%s</th><td>%s%s</td></tr>'
                                   % (esc(f['k']), esc(f['v']), srcline(f['src'])) for f in x['facts']))
        if x['links']:
            first, rest = x['links'][0], x['links'][1:]
            parts.append('<p><a class="btn" href="%s"%s>%s</a></p>'
                         % (esc(absu(first['href'])),
                            ' target="_blank" rel="noopener"' if first['ext'] else '',
                            esc(first['label'])))
            if rest:
                parts.append('<p><small>%s</small></p>'
                             % ' · '.join('<a href="%s"%s>%s</a>'
                                          % (esc(absu(l['href'])),
                                             ' target="_blank" rel="noopener"' if l['ext'] else '',
                                             esc(l['label'])) for l in rest))
        if x['note']:
            parts.append('<p><small>%s</small></p>' % esc(x['note']))

    parts.append('<h2>المستويات، وشنو كتسوى بيه كل واحد</h2>')
    parts.append('<p>المستوى ماشي غير رقم كتزيدو: كل مستوى كيسدّ حاجة معينة ف الملف. '
                 'وهاد الجدول كيقول شنو كيسدّ بالضبط، ومنين جبنا الخبر.</p>')
    parts.append('<div class="tbl"><table><thead><tr><th>المستوى</th><th>شنو كتعرف دير</th>'
                 '<th>شنو كتسوى بيه</th></tr></thead><tbody>%s</tbody></table></div>'
                 % ''.join('<tr><td>%s</td><td>%s</td><td>%s%s</td></tr>'
                           % (esc(l['code']), esc(l['can']), esc(l['buys']), srcline(l['src']))
                           for l in lv))
    parts.append('<h2>كيف كنكتبو</h2><ul>'
                 '<li>كل شرط وكل رقم معاه المصدر الرسمي ديالو والتاريخ اللي تحققنا فيه.</li>'
                 '<li>ما كاينش هنا وعد بفيزا ولا ضمان بعقد: القرار ديال السفارة والمشغّل.</li>'
                 '<li>ما كاينش شهادة معتمدة كندّعيوها، ولا أرقام طلبة، ولا شهادات مزيفة.</li>'
                 '<li>اللي ما لقيناش ليه مصدر، كنقولو إننا ما لقيناهش، وكنسكتو عليه.</li></ul>')
    parts.append('<p><a class="btn" href="%s#/road">افتح الطريق فالتطبيق</a> '
                 '<a class="btn" href="%slearn/">ابدا من المرحلة 01</a></p>' % (esc(base), esc(base)))
    parts.append('</article>')

    return (head(base=base, title=title, desc=desc, path='road/', jsonld=jsonld)
            + chrome_top(base, [('الرئيسية', base), ('الطريق', '')], '')
            + '\n'.join(parts)
            + chrome_bottom(base))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=PROD_BASE, help='absolute base URL, ending with /')
    ap.add_argument('--out', default=ROOT, help='output root (default: the repo)')
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    base = args.base if args.base.endswith('/') else args.base + '/'
    out_root = os.path.abspath(args.out)

    course = load('course.json')
    exams = load('exams.json').get('exams', [])
    words = len(load('dict.json'))
    global levels_cache
    levels_cache = levels_view(course)
    levels = levels_cache
    lessons_total = sum(l['lesson_count'] for l in levels)

    lastmod = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    files = {}

    # German pages live under de/, French under fr/. Every link inside a page is built
    # from its own site's base, so moving a page one directory deeper changes nothing.
    de_base = base + 'de/'
    files['de/learn/index.html'] = learn_index(de_base, levels, course, exams, words)
    for lv in levels:
        files[f"de/learn/{lv['id']}/index.html"] = level_page(de_base, lv, course)
    files['de/exam/index.html'] = exam_page(de_base, exams, levels)
    files['de/road/index.html'] = road_page(de_base)

    fr_course, fr_words = load_fr()
    fr_base = base + 'fr/'
    files['fr/learn/index.html'] = fr_home_page(fr_base, fr_course, fr_words)
    files['fr/learn/fr-a1/index.html'] = fr_level_page(fr_base, fr_course, fr_words)

    en_course, en_words = load_en()
    en_base = base + 'en/'
    files['en/learn/index.html'] = en_home_page(en_base, en_course, en_words)
    for lv in en_course['levels']:
        files[f"en/learn/{lv['id']}/index.html"] = en_level_page(en_base, en_course, en_words, lv)

    # only the German site is public: en and fr stay in the repo, unlinked and
    # noindexed, so they are not advertised to a crawler
    paths = [('de/', '1.0'), ('de/learn/', '0.9')]
    paths += [(f"de/learn/{lv['id']}/", '0.9') for lv in levels]
    paths += [('de/exam/', '0.8')]
    paths += [('de/guides/sprachniveau-visum/', '0.8'), ('de/guides/telc-maroc/', '0.8')]
    files['sitemap.xml'] = sitemap(base, paths, lastmod)
    files['robots.txt'] = robots(base)

    for rel, content in files.items():
        if not args.dry_run:
            write(out_root, rel, content)
        print(('would write ' if args.dry_run else 'wrote ') + rel)

    if not args.dry_run:
        for site in ('de', 'en', 'fr'):
            pass  # each site index.html carries its own JSON-LD; the root is the chooser
        changed = patch_index_jsonld(os.path.join(out_root, 'de'), home_jsonld(base + 'de/', course, levels, exams, words, lessons_total))
        print('de/index.html JSON-LD: ' + ('updated' if changed else 'skipped' if changed is None else 'unchanged'))
        digest = stamp_sw(out_root)
        print('sw.js stamped v2-' + digest)


if __name__ == '__main__':
    main()
