#!/usr/bin/env python3
"""Give every exam item a stable id and a provenance record.

The problem this fixes: four of the five papers were built out of the trainer
bank, and nothing in the data said so. The paper looked independent, the page
promised a measurement, and a learner who had worked through the trainer sat the
same questions again.

For every item in <site>/data/exams.json this writes:
  id       stable, derived from exam + part + teil + position, so it never moves
           when a neighbouring item changes
  src      'trainer' when the item is the same question as one in
           data/trainer.json, otherwise 'exam'
  srcId    the trainer item's id when src is 'trainer'

and prints what each paper actually contains. Nothing is dropped: a paper that
reuses trainer items keeps them and is labelled, because a 30-item paper that
says what it is beats a 20-item paper with a hole in it.

  python3 build/exams.py de en fr          # write
  python3 build/exams.py de --check        # report only
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)

def norm(t):
    t = str(t or '').lower()
    t = re.sub(r'[.,!?;:„“"\'’()\[\]–—-]', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def sig(q):
    """what makes two items 'the same question': the prompt and the source text
    (or the spoken sentence) together, normalised."""
    return norm(' | '.join(str(q.get(k) or '') for k in ('q', 'say', 'text')))[:300]

def load(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)

def trainer_index(root):
    t = load(os.path.join(root, 'data', 'trainer.json'))
    by = {}
    for lid, lv in (t.get('levels') or {}).items():
        for part in (lv.get('parts') or []):
            for it in (part.get('items') or part.get('tasks') or []):
                if not isinstance(it, dict):
                    continue
                s = sig(it)
                if s:
                    by.setdefault(s, it.get('id'))
    return by

def build(site, check_only=False):
    root = os.path.join(SITE, site)
    path = os.path.join(root, 'data', 'exams.json')
    data = load(path)
    idx = trainer_index(root)
    total = reused = 0
    report = []
    for ex in (data.get('exams') or []):
        exid = ex.get('id')
        fresh = seen = 0
        for part in (ex.get('parts') or []):
            pid = part.get('id')
            for i, q in enumerate(part.get('questions') or []):
                teil = q.get('teil')
                q['id'] = f'{exid}-{pid}-t{teil}-{i + 1}'
                s = sig(q)
                src_id = idx.get(s) if s else None
                q['src'] = 'trainer' if src_id else 'exam'
                if src_id:
                    q['srcId'] = src_id
                    seen += 1
                else:
                    q.pop('srcId', None)
                    fresh += 1
                total += 1
        reused += seen
        ex['content'] = {'objective': fresh + seen, 'fresh': fresh, 'fromTrainer': seen}
        report.append((exid, fresh + seen, fresh, seen))
    if not check_only:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
            f.write('\n')
    print(f'{site}: {total} objective items, {total - reused} fresh, {reused} taken from the trainer bank')
    for exid, n, fresh, seen in report:
        note = 'all fresh' if not seen else (f'{seen} of {n} are trainer items')
        print(f'  {exid:9s} {n:3d} items  {note}')
    return total - reused, reused

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    check = '--check' in sys.argv
    sites = args or ['de', 'en', 'fr']
    for s in sites:
        build(s, check)
    # The gate: an item nobody can answer fails the build here, where every data
    # build already passes, rather than in front of a learner.
    import check_exam_texts, conformance
    rc = check_exam_texts.main(sites)
    # the second gate: the shape of every part against the official structure, with the
    # rows we know about named in conformance.ALLOW and everything else failing
    sys.exit(conformance.main() or rc)
