#!/usr/bin/env python3
"""Merge an DeutschSahla content pack (A2/B1/B2) into the site.

Usage:  python3 build/merge_pack.py <pack_dir> [--dry-run] [--site <site_dir>]

A pack may contain, in any folder layout:
  lessons/<module>.json     {"id":"m01","lessons":[ ... ]}   (or one file per lesson)
  exams*.json               {"exams":[ ... ]}
  dict*.json                [ {"de","ar","pl","theme"} ... ]
  audio.json                { "<normalised text>": "<file>.mp3" }
  audio/**/*.mp3            audio files
  course*.json              level/module metadata (status, titles, descriptions)
  sources*/**.{json,md}     licence + attribution records

Everything is merged by id / normalised key, then course.json is recomputed so a
level turns "ready" as soon as its lessons exist. Nothing is deleted.
"""
import json, os, re, shutil, sys, glob

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRY = '--dry-run' in sys.argv
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if '--site' in sys.argv:
    SITE = sys.argv[sys.argv.index('--site') + 1]
    args = [a for a in args if a != SITE]
if not args:
    print(__doc__); sys.exit(1)
PACK = os.path.abspath(args[0])
if not os.path.isdir(PACK):
    print('pack dir not found:', PACK); sys.exit(1)

def jload(p, default=None):
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except Exception as e:
        print('  ! cannot read', p, e); return default

def jsave(p, data):
    if DRY: return
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)

def norm(t):
    t = str(t or '').lower()
    t = re.sub(r'[.,!?;:„“"\'’()\[\]]', '', t)
    return re.sub(r'\s+', ' ', t).strip()

report = {'lessons': [], 'exams': [], 'words': 0, 'audio_added': 0, 'audio_missing': [],
          'sources': 0, 'modules_ready': [], 'warnings': []}

# ---------- 1. collect pack files ----------
files = []
for root, _, names in os.walk(PACK):
    for n in names:
        files.append(os.path.join(root, n))

lesson_files, exam_files, dict_files, audio_manifests, audio_files, course_files, source_files = [], [], [], [], [], [], []
for f in files:
    low = f.lower()
    if low.endswith('.mp3'): audio_files.append(f); continue
    if low.endswith(('.json',)):
        d = jload(f)
        if d is None: continue
        base = os.path.basename(low)
        if isinstance(d, dict) and 'lessons' in d and 'id' in d: lesson_files.append((f, d))
        elif isinstance(d, dict) and 'exams' in d: exam_files.append((f, d))
        elif isinstance(d, dict) and 'modules' in d and ('levels' in d or 'level' in d): course_files.append((f, d))
        elif isinstance(d, dict) and d and all(isinstance(v, str) and v.endswith('.mp3') for v in list(d.values())[:3]): audio_manifests.append((f, d))
        elif isinstance(d, list) and d and isinstance(d[0], dict) and 'de' in d[0]: dict_files.append((f, d))
        elif isinstance(d, dict) and ('sources' in d or 'licences' in d or 'licenses' in d): source_files.append((f, d))
        else: report['warnings'].append('unrecognised json: ' + os.path.relpath(f, PACK))
    elif low.endswith(('.md', '.txt')) and 'readme' not in low:
        source_files.append((f, None))

# single-lesson files (one lesson object per file)
for f in files:
    if f.lower().endswith('.json'):
        d = jload(f)
        if isinstance(d, dict) and 'goals' in d and 'vocab' in d and 'dialog' in d:
            lid = d.get('id', '')
            mid = re.sub(r'^[a-z0-9]+-(m\d+)-l\d+$', r'\1', lid) or None
            if mid:
                lesson_files.append((f, {'id': mid, 'lessons': [d]}))

# ---------- 2. lessons ----------
course_path = os.path.join(SITE, 'data', 'course.json')
course = jload(course_path)
mod_index = {m['id']: m for m in course['modules']}
course_by_level = {}
for m in course['modules']:
    course_by_level.setdefault(m['level'], []).append(m)

def resolve_module(raw_id, pack_level=None, lessons=None):
    """Module ids are namespaced per level: a2-m01. Accept m01 / a2-m01 / anything
    and derive the level from the lesson ids when needed."""
    ids = [l.get('id', '') for l in (lessons or [])]
    for lid in ids:
        mm = re.match(r'^([a-z0-9]+)-(m\d+)-l\d+$', lid)
        if mm:
            return f'{mm.group(1)}-{mm.group(2)}', mm.group(1)
    if re.match(r'^[a-z0-9]+-m\d+$', raw_id):
        return raw_id, raw_id.split('-')[0]
    mm = re.match(r'^(m\d+)$', raw_id)
    if mm:
        level = pack_level or (ids and re.match(r'^([a-z0-9]+)-', ids[0]).group(1)) or None
        if level:
            return f'{level}-{raw_id}', level
    return raw_id, pack_level

for f, d in lesson_files:
    mid, level = resolve_module(d.get('id', ''), d.get('level'), d.get('lessons', []))
    for i, l in enumerate(d.get('lessons', [])):
        lid = l.get('id', '')
        if not re.match(r'^[a-z0-9]+-m\d+-l\d+$', lid) and level:
            l['id'] = f'{mid}-l{i+1}'
    d['id'] = mid
    target = os.path.join(SITE, 'data', 'lessons', mid + '.json')
    existing = jload(target, {'id': mid, 'lessons': []})
    by_id = {l['id']: l for l in existing.get('lessons', [])}
    added = 0
    for l in d.get('lessons', []):
        if l.get('id') in by_id:
            by_id[l['id']].update(l)
        else:
            by_id[l['id']] = l; added += 1
    merged = {'id': mid, 'lessons': list(by_id.values())}
    jsave(target, merged)
    if mid not in mod_index and level:
        n = int(re.match(r'^[a-z0-9]+-m(\d+)$', mid).group(1))
        stub = {'id': mid, 'level': level, 'n': n, 'title': f'وحدة {n}', 'titleDe': '',
                'desc': '', 'status': 'soon', 'lessons': []}
        course['modules'].append(stub)
        mod_index[mid] = stub
        course_by_level.setdefault(level, []).append(stub)
        report['warnings'].append(f'created missing module {mid} from the pack')
    if mid in mod_index:
        mod_index[mid]['status'] = 'ready'
        mod_index[mid]['lessons'] = [{'id': l['id'], 'title': l.get('title', ''), 'de': l.get('de', ''),
                                      'minutes': l.get('minutes', 15)} for l in merged['lessons']]
        mod_index[mid].setdefault('level', mid.split('-')[0])
        report['modules_ready'].append(mid)
    report['lessons'].append({'module': mid, 'lessons': len(merged['lessons']), 'new': added})

# ---------- 3. exams ----------
exams_path = os.path.join(SITE, 'data', 'exams.json')
exams = jload(exams_path, {'exams': [], 'notice': ''})
by_id = {e['id']: e for e in exams.get('exams', [])}
for f, d in exam_files:
    for e in d.get('exams', []):
        if 'items' not in e:
            e['items'] = sum(len(p.get('questions', [])) for p in e.get('parts', []) if p.get('type') in ('mcq', 'listen'))
        by_id[e['id']] = e
        report['exams'].append(e['id'])
exams['exams'] = list(by_id.values())
if any('notice' in d for _, d in exam_files):
    exams['notice'] = [d for _, d in exam_files if 'notice' in d][-1]['notice']
jsave(exams_path, exams)

# ---------- 4. dictionary ----------
dict_path = os.path.join(SITE, 'data', 'dict.json')
words = jload(dict_path, [])
seen = {w['de'] for w in words}
new_words = 0
for f, d in dict_files:
    for w in d:
        if not isinstance(w, dict) or 'de' not in w: continue
        if w['de'] in seen: continue
        w.setdefault('pos', 'n' if w['de'].split()[0] in ('der', 'die', 'das') else 'x')
        w.setdefault('pl', ''); w.setdefault('theme', 'other')
        words.append(w); seen.add(w['de']); new_words += 1
report['words'] = new_words
jsave(dict_path, words)

# ---------- 5. audio ----------
audio_manifest_path = os.path.join(SITE, 'data', 'audio.json')
manifest = jload(audio_manifest_path, {})
audio_dir = os.path.join(SITE, 'assets', 'audio', 'v')
os.makedirs(audio_dir, exist_ok=True)
for f, d in audio_manifests:
    for k, v in d.items():
        manifest[norm(k)] = v
copied = 0
for f in audio_files:
    dst = os.path.join(audio_dir, os.path.basename(f))
    if not os.path.exists(dst) or os.path.getsize(f) != os.path.getsize(dst):
        if not DRY: shutil.copy2(f, dst)
        copied += 1
report['audio_added'] = copied
jsave(audio_manifest_path, manifest)

# ---------- 6. sources / licences ----------
sources_path = os.path.join(SITE, 'data', 'sources.json')
sources = jload(sources_path, {'sources': []})
have = {(s.get('id') or s.get('title') or '') for s in sources['sources']}
for f, d in source_files:
    if d is not None:
        items = d.get('sources') or d.get('licences') or d.get('licenses') or []
        for s in items:
            key = s.get('id') or s.get('title') or ''
            if key and key not in have:
                sources['sources'].append(s); have.add(key); report['sources'] += 1
    else:
        text = open(f, encoding='utf-8', errors='replace').read().strip()
        if text:
            import hashlib
            digest = hashlib.md5(text.encode('utf-8')).hexdigest()[:6]
            key = 'file:' + os.path.relpath(f, PACK) + ':' + digest
            if key not in have:
                # ship the licence file with the site, not just its text
                lic_dir = os.path.join(SITE, 'data', 'licences')
                os.makedirs(lic_dir, exist_ok=True)
                safe = re.sub(r'[^a-z0-9]+', '-', (os.path.basename(PACK) + '-' + os.path.relpath(f, PACK)).lower()).strip('-')
                rel = f'data/licences/{safe}.md'
                if not DRY:
                    with open(os.path.join(SITE, rel), 'w', encoding='utf-8') as out:
                        out.write(text)
                sources['sources'].append({'id': key, 'title': os.path.basename(f), 'file': rel, 'note': text[:1200]})
                have.add(key); report['sources'] += 1
jsave(sources_path, sources)

# ---------- 7. course metadata ----------
for f, d in course_files:
    for m in d.get('modules', []):
        if m['id'] in mod_index:
            tgt = mod_index[m['id']]
            for k in ('title', 'titleDe', 'desc'):
                if m.get(k): tgt[k] = m[k]
            if m.get('status') == 'ready' and os.path.exists(os.path.join(SITE, 'data', 'lessons', m['id'] + '.json')):
                tgt['status'] = 'ready'
    lvs = d.get('levels') or ([d['level']] if isinstance(d.get('level'), dict) else [])
    for lv in lvs:
        for tgt in course['levels']:
            if tgt['id'] == lv['id']:
                for k in ('name', 'title', 'desc'):
                    if lv.get(k): tgt[k] = lv[k]

order = {lv['id']: i for i, lv in enumerate(course['levels'])}
course['modules'].sort(key=lambda m: (order.get(m.get('level'), 99), int(m.get('n') or 0)))

# recompute level metadata from modules (single source of truth)
for lv in course['levels']:
    ms = [m for m in course['modules'] if m['level'] == lv['id']]
    ready = [m for m in ms if m['status'] == 'ready' and os.path.exists(os.path.join(SITE, 'data', 'lessons', m['id'] + '.json'))]
    lv['modules'] = len(ms)
    lv['lessons'] = sum(len(m['lessons']) for m in ms)
    lv['hours'] = round(sum(l.get('minutes', 12) for m in ms for l in m['lessons']) / 60, 1)
    lv['status'] = 'ready' if ready else 'soon'
jsave(course_path, course)

# ---------- 7b. exam structure vs telc format ----------
fmt_path = os.path.join(SITE, 'data', 'exam-format.json')
fmt = jload(fmt_path, {'levels': {}})
SKILLS = {'hoeren', 'lesen', 'sprachbausteine', 'schreiben', 'sprechen'}
structure = []
for e in exams['exams']:
    lv = fmt['levels'].get(e.get('level') or e.get('format') or '')
    if not lv:
        structure.append(f"{e['id']}: no telc format for level {e.get('level')}"); continue
    e.setdefault('format', e.get('level'))
    e.setdefault('total', lv['total'])
    # a pack may send the pass mark as a percentage (60) instead of points (180)
    if e.get('pass') is None or (e.get('total') or 0) > 100 and (e.get('pass') or 0) <= 100:
        e['pass'] = lv['pass']
    e.setdefault('items', sum(len(p.get('questions', [])) for p in e.get('parts', []) if p.get('type') in ('mcq', 'listen')))
    want = {p['id']: p for p in lv['parts']}
    got = {p['id']: p for p in e.get('parts', [])}
    for pid in got:
        base = re.sub(r'[-_]?[123]$', '', pid)
        if base not in SKILLS:
            structure.append(f"{e['id']}: part id «{pid}» is not a telc skill id")
        if base not in want:
            structure.append(f"{e['id']}: part «{pid}» not in the {e['level']} telc format")
        elif base in want:
            gp = got[pid]
            if 'points' not in gp: gp['points'] = want[base]['points']
            n = len(gp.get('questions', []) or gp.get('tasks', []))
            if base in ('hoeren', 'lesen', 'sprachbausteine') and n and n != want[base]['items']:
                structure.append(f"{e['id']}/{pid}: {n} items, telc {e['level']} has {want[base]['items']}")
    for pid in want:
        if pid not in got and not any(re.sub(r'[-_]?[123]$', '', g) == pid for g in got):
            structure.append(f"{e['id']}: missing telc part {pid} for {e['level']}")
jsave(exams_path, exams)

# ---------- 8. validation ----------
problems = []
for m in course['modules']:
    if m['status'] != 'ready': continue
    lf = os.path.join(SITE, 'data', 'lessons', m['id'] + '.json')
    if not os.path.exists(lf):
        problems.append(f"{m['id']}: marked ready but no lesson file"); continue
    data = jload(lf, {'lessons': []})
    for l in data.get('lessons', []):
        for field in ('id', 'title', 'goals', 'vocab', 'grammar', 'dialog', 'exercises', 'quiz'):
            if field not in l: problems.append(f"{l.get('id')}: missing {field}")
        for x in (l.get('exercises', []) + l.get('quiz', [])):
            if x.get('type') in ('mcq', 'listen'):
                if not isinstance(x.get('a'), int) or not (0 <= x['a'] < len(x.get('opts', []))):
                    problems.append(f"{l.get('id')}: bad answer index in «{x.get('q','')[:40]}»")
        for t in [v.get('de') for v in l.get('vocab', [])] + [d.get('de') for d in l.get('dialog', [])]:
            if t and norm(t) not in manifest: report['audio_missing'].append(t)
for e in exams['exams']:
    for p in e.get('parts', []):
        for q in p.get('questions', []):
            if q.get('say') and norm(q['say']) not in manifest: report['audio_missing'].append(q['say'])

print(json.dumps({
    'pack': os.path.relpath(PACK),
    'dry_run': DRY,
    'lesson_files': report['lessons'],
    'exams': sorted(set(report['exams'])),
    'new_words': report['words'],
    'audio_files_copied': report['audio_added'],
    'audio_missing_unique': len(set(report['audio_missing'])),
    'sources_added': report['sources'],
    'levels': {lv['id']: {'status': lv['status'], 'lessons': lv['lessons'], 'modules': lv['modules']} for lv in course['levels']},
    'problems': problems[:20],
    'telc_structure': structure[:20],
    'warnings': report['warnings'][:20]
}, ensure_ascii=False, indent=1))
