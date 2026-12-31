#!/usr/bin/env python3
"""DeutschSahla — the drift guard for the road.

The app describes five stages in assets/js/spine.js. The static page at de/road/index.html
describes the same five. If they disagree, the wrong one is the one a stranger reads
first, so this fails the build rather than shipping a page that has quietly fallen behind.

It checks the things that can actually drift:
  1. every stage id in spine.js appears on the page, in the same order, exactly once
  2. every stage title appears next to its id
  3. the stage count is five on both sides
  4. every source spine.js cites appears on the page, with the check date
  5. the page does not claim a certificate, a visa or a guarantee that the app does not

    python3 build/check_road.py          # exit 1 on any disagreement
"""
import io
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import road_data as R

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'de/road/index.html')

problems = []
notes = []


def read(p):
    with io.open(p, encoding='utf-8') as f:
        return f.read()


if not os.path.exists(PAGE):
    print('FAIL: %s does not exist — run python3 build/seo_pages.py' % PAGE)
    sys.exit(1)

stages = R.stages()
src = R.sources()
chk = R.checked()
html = read(PAGE)

# 1 + 2 + 3 — ids, order, titles
found = re.findall(r'data-stage="([a-z0-9-]+)"', html)
want = [s['id'] for s in stages]
if len(want) != 5:
    problems.append('spine.js has %d stages, expected 5' % len(want))
if found != want:
    problems.append('stage ids on the page are %s, spine.js says %s' % (found, want))

for s in stages:
    # the heading for this stage must carry its number and its title
    m = re.search(r'data-stage="%s">(.*?)</h2>' % re.escape(s['id']), html, re.S)
    if not m:
        problems.append('%s: no heading carrying data-stage' % s['id'])
        continue
    head = re.sub(r'<[^>]+>', '', m.group(1))
    if s['title'] not in head:
        problems.append('%s: heading does not carry the title "%s"' % (s['id'], s['title']))
    if s['n'] not in head:
        problems.append('%s: heading does not carry the stage number "%s"' % (s['id'], s['n']))
    for line in s['opens'][:1]:
        if line not in html:
            problems.append('%s: the first thing it unlocks is missing from the page' % s['id'])
    notes.append('  %s %s · heading ok · %d facts · %d links'
                 % (s['n'], s['id'], len(s['facts']), len(s['links'])))

# 4 — every source, and the date it was checked
for key, d in src.items():
    if d['url'] not in html:
        problems.append('source "%s" (%s) is cited in spine.js but absent from the page' % (key, d['url']))
    elif d['label'] not in html:
        problems.append('source "%s" appears as a URL but without its label' % key)
if chk not in html:
    problems.append('the check date "%s" does not appear on the page' % chk)

# 5 — nothing the app does not claim
for bad in ('شهادة معتمدة من', 'معتمدة من telc', 'نضمن لك الفيزا', 'نضمن لك العمل'):
    if bad in html:
        problems.append('the page contains a claim the app does not make: "%s"' % bad)

print('check_road: %d stages in spine.js, %d on the page' % (len(stages), len(found)))
for n in notes:
    print(n)
print('  sources: %s · checked %s' % (', '.join(sorted(src)), chk))

if problems:
    print('\nFAIL — the static page and the app disagree:')
    for p in problems:
        print('  - ' + p)
    sys.exit(1)
print('\nOK — de/road/index.html says the same five stages as assets/js/spine.js')
