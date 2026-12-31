#!/usr/bin/env python3
"""Write <site>/data/stats.json: the numbers the home screen shows, computed here
from the same files data.js's stats() reads, so the page does not have to fetch the
dictionary, every exam paper and all lesson files to print a count.

  python3 build/build_stats.py de en fr

Every field mirrors assets/js/data.js stats() exactly; if that function changes,
this file changes with it. Nothing is invented: the same sources, counted once.
"""
import json, os, re, sys

def norm(t):
    t = str(t or '').lower()
    t = re.sub(r'[.,!?;:„“"\'’()\[\]]', '', t)
    return re.sub(r'\s+', ' ', t).strip()

def load(p, default=None):
    try:
        with open(p, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default

def build(site):
    root = os.path.join(site, 'data')
    course = load(os.path.join(root, 'course.json'), {}) or {}
    d = load(os.path.join(root, 'dict.json'), []) or []
    exams = load(os.path.join(root, 'exams.json'), {}) or {}
    placement = load(os.path.join(root, 'placement.json'), {}) or {}
    audio = load(os.path.join(root, 'audio.json'), {}) or {}

    # one file per module, several lessons inside it: data.js's allLessons()
    # walks the ready modules and spreads l.lessons, so this does the same
    lessons = []
    ldir = os.path.join(root, 'lessons')
    for m in (course.get('modules') or []):
        if m.get('status') != 'ready':
            continue
        one = load(os.path.join(ldir, str(m.get('id')) + '.json'))
        if isinstance(one, dict):
            lessons.extend([x for x in (one.get('lessons') or []) if isinstance(x, dict)])

    ex = q = 0
    seen = set()
    for x in lessons:
        for v in (x.get('vocab') or []):
            if isinstance(v, dict) and v.get('de'):
                seen.add(norm(v['de']))
        ex += len(x.get('exercises') or [])
        q += len(x.get('quiz') or [])
    for w in d:
        if isinstance(w, dict) and w.get('de'):
            seen.add(norm(w['de']))

    eq = sum(int(x.get('items') or 0) for x in (exams.get('exams') or []))
    modules = [m for m in (course.get('modules') or []) if m.get('status') == 'ready']
    levels = course.get('levels') or []
    # hours of content are the hours the lessons actually carry: that is the number a
    # visitor can add up from the level cards (6.5 + 7.2 + 7.4 + 7.8 + 9.7), so it has to
    # be the same number here. The exam papers used to be folded in as round(items * 0.8),
    # a made-up 48 seconds a question: it added 203 minutes nobody could trace to anything,
    # and the papers publish their own durations, which is the only honest figure.
    minutes = sum(int(x.get('minutes') or 12) for x in lessons)
    exam_minutes = sum(int(x.get('duration') or 0) for x in (exams.get('exams') or []))

    # what actually exists on THIS site, per skill, so a section card can say how much
    # is behind it instead of promising a lab that opens on an empty shelf
    stories = load(os.path.join(root, 'stories.json'), {}) or {}
    trainer = load(os.path.join(root, 'trainer.json'), {}) or {}
    reading = load(os.path.join(root, 'reading.json'), {}) or {}
    writing = load(os.path.join(root, 'writing.json'), {}) or {}
    story_read = [f for f in (stories.get('films') or []) if isinstance(f, dict) and f.get('transcript_de')]
    written_read = [t for t in (reading.get('texts') or []) if isinstance(t, dict) and t.get('transcript_de') and t.get('beats')]
    read_n = len(story_read) + len(written_read)
    write_n = 0
    for lv in (trainer.get('levels') or {}).values():
        for part in (lv.get('parts') or []):
            if part.get('type') == 'write':
                write_n += len([it for it in (part.get('items') or part.get('tasks') or [])
                                if isinstance(it, dict) and it.get('prompt')])
    write_n += len([t for t in (writing.get('tasks') or []) if isinstance(t, dict) and t.get('prompt') and t.get('model')])
    listening = load(os.path.join(root, 'listening.json'), {}) or {}
    sent = (listening.get('sent') if isinstance(listening, dict) else None) or []
    speak_n = len([r for r in sent if isinstance(r, list) and r and r[0]])

    # per-level counts, so a level page can count ITS OWN level instead of the site.
    # A story labelled A2-B1 belongs to both levels; nothing is invented to fill a gap.
    lvls = [x.get('name') for x in levels if x.get('name')]
    by = {lv: {'listen': 0, 'speak': 0, 'read': 0, 'write': 0} for lv in lvls}
    sbl = (listening.get('counts') or {}).get('sentByLevel') or {}
    for k, v in sbl.items():
        key = str(k).upper()
        if key in by:
            by[key]['listen'] += int(v or 0)
            by[key]['speak'] += int(v or 0)
    for f in story_read:
        for part in re.split(r'[\u2013\u2014\-/]', str(f.get('level') or '')):
            key = part.strip().upper()
            if key in by:
                by[key]['read'] += 1
    for t in written_read:
        key = str(t.get('level') or '').upper()
        if key in by:
            by[key]['read'] += 1
    for lid, lv in (trainer.get('levels') or {}).items():
        key = str(lid).upper()
        if key not in by:
            continue
        for part in (lv.get('parts') or []):
            if part.get('type') == 'write':
                by[key]['write'] += len([it for it in (part.get('items') or part.get('tasks') or [])
                                         if isinstance(it, dict) and it.get('prompt')])
    for t in (writing.get('tasks') or []):
        if isinstance(t, dict) and t.get('prompt') and t.get('model'):
            key = str(t.get('level') or '').upper()
            if key in by:
                by[key]['write'] += 1

    out = {
        'lessons': len(lessons),
        'modules': len(modules),
        'vocab': len(seen),
        'exercises': ex + q + eq + len(placement.get('questions') or []),
        'words': len(d),
        'examMinutes': exam_minutes,
        'examItems': eq,
        'exams': len(exams.get('exams') or []),
        'questions': eq + len(placement.get('questions') or []),
        'minutes': minutes,
        'levels': len(levels),
        'readyLevels': [x.get('name') for x in levels if x.get('status') == 'ready'],
        'soonLevels': [x.get('name') for x in levels if x.get('status') != 'ready'],
        'examLevels': sorted({str(x.get('level')).upper() for x in (exams.get('exams') or []) if x.get('level')}),
        'audioFiles': len(audio) if isinstance(audio, dict) else 0,
        'skills': {'listen': speak_n, 'speak': speak_n, 'read': read_n, 'write': write_n},
        'byLevel': by,
        'built': 'generated by build/build_stats.py — do not edit by hand',
    }
    path = os.path.join(root, 'stats.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f"{site}: {out['lessons']} lessons, {out['words']} words, {out['exercises']} exercises, "
          f"{out['minutes']} minutes, {out['exams']} exams, {out['audioFiles']} audio files -> {path}")

if __name__ == '__main__':
    for s in (sys.argv[1:] or ['de', 'en', 'fr']):
        build(s)
