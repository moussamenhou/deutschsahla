#!/usr/bin/env python3
"""DeutschSahla — the two guide pages, built from the approved drafts.

    python3 build/guides.py                      # write into the repo, production URLs
    python3 build/guides.py --base http://localhost:8128/almaniti/de/ --out /tmp/preview

Reads the two approved markdown drafts, converts them to the site's own static page
shell (same header, footer and stylesheet as /de/learn/ and /de/exam/), keeps every
table, callout, internal link and source exactly as drafted, and adds the JSON-LD the
drafts specify (FAQPage + BreadcrumbList). It also writes the hreflang links between
/de/, /fr/ and /en/ (x-default on /de/) and adds both guide URLs to sitemap.xml.

Nothing here invents a fact: the numbers, dates and links are the drafts'.
"""
import argparse, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seo_pages import head, chrome_top, chrome_bottom, esc, write, PROD_BASE, ROOT

VISIT_SNIPPET = '''
<span class="visits" data-visits hidden></span>
<script>
/* the same count as the app's footer: one per session (sessionStorage, no cookie),
   fetched after the page is up, and if the service does not answer nothing shows */
(function(){var el=document.querySelector('[data-visits]');if(!el)return;
var F='almaniti.counted',c=false;try{c=sessionStorage.getItem(F)==='1';}catch(e){}
var run=function(){var ctl=new AbortController();var t=setTimeout(function(){ctl.abort();},4000);
fetch('https://abacus.jasoncameron.dev/'+(c?'get':'hit')+'/almaniti/visits',{cache:'no-store',credentials:'omit',signal:ctl.signal})
.then(function(r){return r.ok?r.json():null;})
.then(function(j){if(!j||typeof j.value!=='number')return;try{sessionStorage.setItem(F,'1');}catch(e){}
var n=String(j.value).replace(/\\B(?=(\\d{3})+(?!\\d))/g,'.');el.textContent='زيارات: '+n;el.hidden=false;})
.catch(function(){}).then(function(){clearTimeout(t);});};
if('requestIdleCallback' in window)requestIdleCallback(run,{timeout:3000});else setTimeout(run,1200);})();
</script>'''

DRAFTS = {
    'sprachniveau-visum': '/downloads/01-sprachniveau-visum-0fa7d6e5.md',
    'telc-maroc': '/downloads/02-telc-maroc-feb.md',
}
# the drafts live in the workspace box; the repo keeps its own copy so a rebuild is
# reproducible without that file
DRAFTS = {
    'sprachniveau-visum': 'build/drafts/sprachniveau-visum.md',
    'telc-maroc': 'build/drafts/telc-maroc.md',
}

TITLES = {
    'sprachniveau-visum': ('كم من الألمانية تطلب الفيزا؟ B1 أو B2 حسب الطريق',
        'المستوى الذي تطلبه الفيزا الألمانية يتغير حسب الطريق: Ausbildung، بطاقة الفرص، لم الشمل. المستويات والمصادر الرسمية، وكل رقم متحقق منه.'),
    'telc-maroc': ('امتحان telc في المغرب: المراكز، الثمن، وكيف تسجل',
        'أين تجتاز telc في المغرب، وكم يكلف، وما الذي عليك أن تسأل عنه قبل أن تدفع. لائحة المراكز والأثمنة بمصادرها وتاريخ التحقق.'),
}
FAQ = {
    'sprachniveau-visum': [
        ('كم من مستوى ألمانية تطلب فيزا Ausbildung؟',
         'B1 على الأقل، ويجب أن تكون الشهادة من Goethe أو telc أو ÖSD أو TestDaF (B2) أو ECL، وألا يتجاوز عمرها 12 شهراً يوم تقديم الطلب. المصدر: سفارة ألمانيا في الرباط.'),
        ('هل تطلب بطاقة الفرص B1؟',
         'لا. الحد الأدنى A1 في الألمانية أو B2 في الإنجليزية، ولكن تحتاج 6 نقاط، واللغة تعطي 3 نقاط لـB2 ونقطتين لـB1 ونقطة لـA2. المصدر: الوكالة الفدرالية للعمل.'),
        ('كم تعطي شهادة B1 من النقط في بطاقة الفرص؟',
         'نقطتين من ستة. والباقي من التكوين المهني والخبرة والعمر والمهنة المطلوبة.'),
    ],
    'telc-maroc': [
        ('أين تجتاز telc في المغرب؟',
         'في نسخة نوفمبر 2026، تسمي telc خمسة مواقع: الدار البيضاء (Atlas Bildungs Center وPrisma Bildungsplattform)، والرباط (KSI Bochum GmbH في مقر IBC)، ومكناس (Sprachenakademie Aachen GmbH)، وطنجة (IIK).'),
        ('كم يكلف امتحان telc B1 في المغرب؟',
         'IBC في الرباط: 230 يورو لـB1 وB2 منذ أغسطس 2026، والتحضير 80 يورو وحدها. Institut Global: 3.000 درهم (2.200 الامتحان + 800 تحضير إلزامي).'),
        ('هل تصلح الشهادة إذا اجتزت جزءاً واحداً فقط؟',
         'نعم، يمكنك اجتياز الكتابي والشفوي وحدهما، بشرط ألا يمضي عام على أول جزء نجحت فيه. المصدر: IBC FAQ.'),
        ('كم تبقى الشهادة مقبولة في الملف؟',
         'سفارة الرباط تطلب ألا يتجاوز عمر شهادة اللغة 12 شهراً يوم تقديم طلب الفيزا.'),
    ],
}

def inline(t):
    t = esc(t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'<a href="\2">\1</a>', t)
    t = re.sub(r'(?<![\w*])\*([^*]+)\*(?![\w*])', r'<em>\1</em>', t)
    return t

def fix_links(html, base):
    """internal /de/... links become the real URLs of this site"""
    def rep(m):
        href = m.group(1)
        if href.startswith('/de/'):
            return 'href="' + esc(base + href[len('/de/'):]) + '"'
        if href.startswith('/'):
            return 'href="' + esc(base.rstrip('/') + href) + '"'
        return m.group(0)
    return re.sub(r'href="([^"]+)"', rep, html)

def convert(md, base):
    out = []
    lines = md.split('\n')
    i = 0
    while i < len(lines):
        ln = lines[i]
        s = ln.strip()
        if not s:
            i += 1; continue
        if s.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')])
                i += 1
            head_row = rows[0]
            body = [r for r in rows[1:] if not re.match(r'^[-: ]+$', ''.join(r))]
            tbl = ['<div class="tbl"><table>', '<thead><tr>' +
                   ''.join(f'<th>{inline(c)}</th>' for c in head_row) + '</tr></thead>', '<tbody>']
            for r in body:
                cells = []
                for ci, c in enumerate(r):
                    label = head_row[ci] if ci < len(head_row) else ''
                    cells.append(f'<td data-label="{esc(label)}">{inline(c)}</td>')
                tbl.append('<tr>' + ''.join(cells) + '</tr>')
            tbl += ['</tbody></table></div>']
            out.append('\n'.join(tbl))
            continue
        if s.startswith('### '):
            out.append(f'<h3>{inline(s[4:])}</h3>'); i += 1; continue
        if s.startswith('## '):
            out.append(f'<h2>{inline(s[3:])}</h2>'); i += 1; continue
        if s.startswith('# '):
            out.append(f'<h1 class="h1">{inline(s[2:])}</h1>'); i += 1; continue
        if s == '---':
            out.append('<hr>'); i += 1; continue
        if s.startswith('> '):
            buf = []
            while i < len(lines) and lines[i].strip().startswith('>'):
                buf.append(lines[i].strip().lstrip('>').strip()); i += 1
            out.append('<div class="callout">' + ''.join(f'<p>{inline(x)}</p>' for x in buf if x) + '</div>')
            continue
        if re.match(r'^- ', s):
            items = []
            while i < len(lines) and re.match(r'^- ', lines[i].strip()):
                items.append(lines[i].strip()[2:]); i += 1
            out.append('<ul>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ul>')
            continue
        if re.match(r'^\d+\. ', s):
            items = []
            while i < len(lines) and re.match(r'^\d+\. ', lines[i].strip()):
                items.append(re.sub(r'^\d+\. ', '', lines[i].strip())); i += 1
            out.append('<ol>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ol>')
            continue
        # a paragraph runs until a blank line or a block marker
        buf = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#|\||>|- |\d+\. |---$)', lines[i].strip()):
            buf.append(lines[i].strip()); i += 1
        out.append(f'<p>{inline(" ".join(buf))}</p>')
    return fix_links('\n'.join(out), base)

def jsonld(slug, base):
    url = base + 'guides/' + slug + '/'
    faq = {'@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': q,
         'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ[slug]]}
    crumb = {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': base},
        {'@type': 'ListItem', 'position': 2, 'name': 'الأدلة', 'item': base + 'guides/sprachniveau-visum/'},
        {'@type': 'ListItem', 'position': 3, 'name': TITLES[slug][0], 'item': url}]}
    return {'@context': 'https://schema.org', '@graph': [faq, crumb]}

def page(slug, base):
    raw = open(os.path.join(ROOT, DRAFTS[slug]), encoding='utf-8').read()
    # drop the draft's own front matter: everything before the first '---' separator line
    parts = raw.split('\n---\n', 1)
    body_md = parts[1] if len(parts) == 2 else raw
    title, desc = TITLES[slug]
    # no /guides/ index page exists, so the middle crumb is a label, not a link:
    # a breadcrumb that 404s is worse than one that does not pretend to be a page
    trail = [('الرئيسية', base), ('الأدلة', ''), (title, '')]
    html = head(base=base, title=title, desc=desc, path='guides/' + slug + '/', jsonld=jsonld(slug, base))
    html += chrome_top(base, trail, 'guides')
    html += '<article class="prose">' + convert(body_md, base) + '</article>'
    html += chrome_bottom(base, visits=VISIT_SNIPPET)
    return html

def hreflang_unused(out_root, base):
    """Kept only as a record of what was removed and why: the three sites are the same
    Arabic interface with a different course behind it, not translations of one page,
    so hreflang between them would state something untrue. Each page is self-canonical."""
    """one alternate set per language site, x-default on /de/. Marker-guarded so a
    rebuild replaces the block instead of stacking another one."""
    root = re.sub(r'(de|en|fr)/$', '', base)
    block = ('<!-- seo:hreflang:start -->\n'
             f'<link rel="alternate" hreflang="de" href="{esc(root)}de/">\n'
             f'<link rel="alternate" hreflang="fr" href="{esc(root)}fr/">\n'
             f'<link rel="alternate" hreflang="en" href="{esc(root)}en/">\n'
             f'<link rel="alternate" hreflang="x-default" href="{esc(root)}de/">\n'
             '<!-- seo:hreflang:end -->')
    changed = []
    for site in ('de', 'en', 'fr'):
        p = os.path.join(out_root, site, 'index.html')
        if not os.path.exists(p):
            continue
        src = open(p, encoding='utf-8').read()
        if '<!-- seo:hreflang:start -->' in src:
            new = re.sub(r'<!-- seo:hreflang:start -->.*?<!-- seo:hreflang:end -->', lambda m: block, src, flags=re.S)
        else:
            new = src.replace('</head>', block + '\n</head>', 1)
        if new != src:
            open(p, 'w', encoding='utf-8').write(new)
            changed.append(site)
    return changed

def sitemap_add(out_root, base):
    p = os.path.join(out_root, 'sitemap.xml')
    if not os.path.exists(p):
        return []
    src = open(p, encoding='utf-8').read()
    added = []
    for slug in DRAFTS:
        loc = base + 'guides/' + slug + '/'
        if loc in src:
            continue
        row = (f'  <url>\n    <loc>{esc(loc)}</loc>\n    <lastmod>{__import__("datetime").date.today().isoformat()}</lastmod>\n'
               f'    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>\n')
        src = src.replace('</urlset>', row + '</urlset>')
        added.append(slug)
    if added:
        open(p, 'w', encoding='utf-8').write(src)
    return added

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=PROD_BASE + 'de/')
    ap.add_argument('--out', default=ROOT)
    args = ap.parse_args()
    base = args.base if args.base.endswith('/') else args.base + '/'
    out = os.path.abspath(args.out)
    for slug in DRAFTS:
        write(out, f'de/guides/{slug}/index.html', page(slug, base))
        print('wrote de/guides/' + slug + '/index.html')
    print('sitemap: ' + (', '.join(sitemap_add(out, base)) or 'already had both'))

if __name__ == '__main__':
    main()
