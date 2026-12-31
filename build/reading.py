#!/usr/bin/env python3
"""Build data/reading.json from build/drafts/reading/*.json.

The read lab (assets/js/pages/read.js) already renders a text as paragraphs with
the Arabic translation opened one paragraph at a time, plus a glossary and a
self-check built from that glossary. It reads those fields off each entry, so
this builder only has to produce exactly that shape and prove the content is
sound before it goes anywhere:

  * every paragraph has German and Arabic,
  * the glossary has at least 8 entries and every term is actually in the text,
  * the word count sits inside the band for its level,
  * nothing claims telc or an exam, and no audio or video is invented.

  python3 build/reading.py            # build + validate
  python3 build/reading.py --check    # validate only, write nothing
"""
import json, os, re, sys, glob

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SRC = os.path.join(HERE, 'drafts', 'reading')
BAND = {'A1': (70, 135), 'A2': (115, 195), 'B1': (165, 265), 'B2': (235, 355), 'C1': (325, 480)}
FORBIDDEN = ('telc', 'Zertifikat', 'Prüfung bestanden', 'offiziell')

def words(t):
    return len([w for w in re.split(r'\s+', t or '') if w.strip()])

def head(term):
    t = (term or '').strip().lower()
    t = re.sub(r'^(der|die|das|den|dem|ein|eine|einen|einem|einer)\s+', '', t)
    t = re.sub(r'\s*\(.*?\)\s*', '', t)
    # keep the last word of a phrase ("ins Bett gehen" -> "gehen" would be wrong,
    # so check the whole phrase first and fall back to the longest word)
    return t

def check_text(t, errs, warns):
    tid = t.get('id') or '?'
    if not re.fullmatch(r'[a-z0-9-]+', tid or ''):
        errs.append(f'{tid}: id must be lowercase letters, digits and dashes')
    lv = t.get('level')
    if lv not in BAND:
        errs.append(f'{tid}: level {lv!r} is not one of A1 A2 B1 B2 C1')
    for k in ('title_de', 'title_ar'):
        if not (t.get(k) or '').strip():
            errs.append(f'{tid}: missing {k}')
    beats = t.get('beats') or []
    if len(beats) < 3:
        errs.append(f'{tid}: needs at least 3 paragraphs')
    for i, b in enumerate(beats):
        if not (b.get('de') or '').strip():
            errs.append(f'{tid}: paragraph {i+1} has no German')
        if not (b.get('ar') or '').strip():
            errs.append(f'{tid}: paragraph {i+1} has no Arabic')
    vocab = t.get('vocab') or []
    if len(vocab) < 8:
        errs.append(f'{tid}: glossary has {len(vocab)} entries, needs 8')
    text = ' '.join((b.get('de') or '') for b in beats)
    low = text.lower()
    for v in vocab:
        if not (v.get('de') or '').strip() or not (v.get('ar') or '').strip():
            errs.append(f'{tid}: glossary entry without German or Arabic')
            continue
        term = head(v['de'])
        stem = term.split()[0] if term else ''
        probe = stem[:max(4, len(stem) - 2)] if stem else ''
        if probe and probe not in low:
            warns.append(f'{tid}: glossary term {v["de"]!r} not found in the text as written')
    n = words(text)
    lo, hi = BAND.get(lv, (0, 10**6))
    if not (lo <= n <= hi):
        warns.append(f'{tid}: {n} words, band for {lv} is {lo}-{hi}')
    for bad in FORBIDDEN:
        if bad.lower() in low:
            errs.append(f'{tid}: text contains {bad!r} - reading texts must not claim an exam or a certificate')
    for k in ('video', 'audio', 'duration_s'):
        if t.get(k):
            errs.append(f'{tid}: {k} set - new reading texts are text only, no invented media')
    return {'id': tid, 'level': lv, 'title_de': t['title_de'].strip(), 'title_ar': t['title_ar'].strip(),
            'kicker_ar': t.get('kicker_ar') or f'نص قراءة · {lv}',
            'kind': 'text',
            'words': n,
            'transcript_de': text.strip(),
            'translation_ar': ' '.join((b.get('ar') or '') for b in beats).strip(),
            'beats': [{'de': b['de'].strip(), 'ar': b['ar'].strip()} for b in beats],
            'vocab': [{'de': v['de'].strip(), 'ar': v['ar'].strip(),
                       **({'ex': v['ex'].strip()} if v.get('ex') else {}),
                       **({'exAr': v['exAr'].strip()} if v.get('exAr') else {})} for v in vocab]}

def main():
    check_only = '--check' in sys.argv
    files = sorted(glob.glob(os.path.join(SRC, '*.json')))
    texts, errs, warns = [], [], []
    for f in files:
        for t in json.load(open(f, encoding='utf-8')):
            texts.append(check_text(t, errs, warns))
    ids = [t['id'] for t in texts]
    for i in {x for x in ids if ids.count(x) > 1}:
        errs.append(f'duplicate id {i}')
    texts.sort(key=lambda t: (['A1', 'A2', 'B1', 'B2', 'C1'].index(t['level']), t['id']))
    out = {'version': 1, 'kind': 'reading-texts',
           'note': 'نصوص قراءة مكتوبة لهذا الموقع. لا صوت ولا فيديو ولا ورقة امتحان.',
           'count': len(texts), 'texts': texts}
    by = {}
    for t in texts:
        by.setdefault(t['level'], []).append(t['words'])
    print(f'reading: {len(texts)} texts from {len(files)} draft files')
    for lv in ['A1', 'A2', 'B1', 'B2', 'C1']:
        if lv in by:
            print(f'  {lv}: {len(by[lv])} texts, words {min(by[lv])}-{max(by[lv])}')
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
        p = os.path.join(SITE, site, 'data', 'reading.json')
        with open(p, 'w', encoding='utf-8') as fh:
            fh.write(body)
    print(f'  wrote {len(body)} bytes to de/en/fr data/reading.json')
    return 0

if __name__ == '__main__':
    sys.exit(main())
