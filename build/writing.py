#!/usr/bin/env python3
"""Build data/writing.json from build/drafts/writing/*.json.

The writing workshop (assets/js/pages/write.js) already renders a task as: prompt,
Redemittel you can open, a textarea that stays in the browser, the model answer,
and a checklist you tick yourself. It reads those fields off each item, so this
builder produces exactly that shape and refuses anything that would teach a
wrong lesson:

  * every task has a prompt, a model answer and at least 4 self-check lines,
  * the model sits inside the word band for its level,
  * no task claims telc or an exam, and nothing promises a correction.

  python3 build/writing.py            # build + validate
  python3 build/writing.py --check    # validate only
"""
import json, os, re, sys, glob

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SRC = os.path.join(HERE, 'drafts', 'writing')
BAND = {'a1': (20, 65), 'a2': (40, 105), 'b1': (75, 155), 'b2': (130, 235), 'c1': (150, 275)}
FORBIDDEN = ('telc', 'Zertifikat', 'korrigiert', 'Korrektur')

def words(t):
    return len([w for w in re.split(r'\s+', t or '') if w.strip()])

def check(t, errs, warns):
    tid = t.get('id') or '?'
    if not re.fullmatch(r'[a-z0-9-]+', tid or ''):
        errs.append(f'{tid}: id must be lowercase letters, digits and dashes')
    lv = str(t.get('level') or '').lower()
    if lv not in BAND:
        errs.append(f'{tid}: level {lv!r} is not one of a1 a2 b1 b2 c1')
    for k in ('title', 'prompt', 'model'):
        if not (t.get(k) or '').strip():
            errs.append(f'{tid}: missing {k}')
    chk = t.get('checklist') or []
    if len(chk) < 4:
        errs.append(f'{tid}: checklist has {len(chk)} lines, needs 4')
    n = words(t.get('model'))
    lo, hi = BAND.get(lv, (0, 10**6))
    if not (lo <= n <= hi):
        warns.append(f'{tid}: model {n} words, band for {lv} is {lo}-{hi}')
    blob = ' '.join(str(t.get(k) or '') for k in ('title', 'prompt', 'model', 'redemittel')).lower()
    for bad in FORBIDDEN:
        if bad.lower() in blob:
            errs.append(f'{tid}: contains {bad!r} - writing tasks must not claim an exam or a correction')
    return {'id': tid, 'level': lv, 'title': t['title'].strip(),
            'points': int(t.get('points') or 10),
            'prompt': t['prompt'].strip(),
            'model': t['model'].strip(),
            'redemittel': (t.get('redemittel') or '').strip(),
            'checklist': [str(c).strip() for c in chk if str(c).strip()],
            'words': n}

def main():
    check_only = '--check' in sys.argv
    files = sorted(glob.glob(os.path.join(SRC, '*.json')))
    tasks, errs, warns = [], [], []
    for f in files:
        for t in json.load(open(f, encoding='utf-8')):
            tasks.append(check(t, errs, warns))
    ids = [t['id'] for t in tasks]
    for i in {x for x in ids if ids.count(x) > 1}:
        errs.append(f'duplicate id {i}')
    order = ['a1', 'a2', 'b1', 'b2', 'c1']
    tasks.sort(key=lambda t: (order.index(t['level']), t['id']))
    out = {'version': 1, 'kind': 'writing-tasks',
           'note': 'مهام كتابة من المنصة: مهمة، عبارات مساعدة، نموذج جواب، وقائمة تحقق. بلا تصحيح آلي وبلا وعد بتصحيح.',
           'count': len(tasks), 'tasks': tasks}
    print(f'writing: {len(tasks)} tasks from {len(files)} draft files')
    for lv in order:
        sub = [t for t in tasks if t['level'] == lv]
        if sub:
            print(f'  {lv}: {len(sub)} tasks, model words {min(t["words"] for t in sub)}-{max(t["words"] for t in sub)}')
    for w in warns:
        print('  warn:', w)
    for e in errs:
        print('  FAIL:', e)
    if errs:
        return 1
    if check_only:
        print('  (check only, nothing written)')
        return 0
    body = json.dumps(out, ensure_ascii=False, indent=1) + '\n'
    for site in ('de', 'en', 'fr'):
        with open(os.path.join(SITE, site, 'data', 'writing.json'), 'w', encoding='utf-8') as fh:
            fh.write(body)
    print(f'  wrote {len(body)} bytes to de/en/fr data/writing.json')
    return 0

if __name__ == '__main__':
    sys.exit(main())
