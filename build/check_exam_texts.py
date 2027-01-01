#!/usr/bin/env python3
"""Fail the build when a question cannot be answered from what the page shows.

The defect this exists for: telc-b1 Lesen Teil 2 shipped five questions that
asked about a long text that was never in the data. The key-driven pass scored
the paper 100%, because a key-driven pass never reads the question. A learner
had no way to answer, and nothing in the build noticed.

Two failing rules, both naming the paper, the part and the question number.

  A. a Lesen Teil 2 with no passage.  Teil 2 of a reading part is the long-text
     task at every level: one text, questions about it. Every question of that
     Teil must reach a text - its own q.text, a text carried by another question
     of the same Teil (the first question carries the passage for the group), or
     a part intro that carries German prose. If none of those exists, the Teil is
     a set of questions about nothing and the build fails.

  B. nothing to read at all.  A question with no German anywhere the learner can
     see - no q.text, no q.say, no German in the question, no German options, no
     shared passage - fails whatever part it is in.

One reporting-only rule, printed but never fatal:

  C. unseen evidence.  The why quotes German that does not appear anywhere on
     the page. Often this is a grammar rule quoted from outside the item, which
     is fine; sometimes it is a why written for a text or an option that was
     never shipped. It is printed for a human to read, not to fail a build.

  python3 build/check_exam_texts.py            # every site, exits 1 on a failure
  python3 build/check_exam_texts.py de --verbose
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
GERMAN = re.compile(r"[A-Za-zÄÖÜäöüß]{4,}")
PASSAGE_MIN_WORDS = 12


def words(t):
    return GERMAN.findall(str(t or ''))


def seen(hay, w):
    """True when a why word is visible in the haystack, allowing inflection."""
    if w.lower() in hay:
        return True
    stem = w[:5].lower()
    return any(x.startswith(stem) for x in hay.split())


def offers_text(part):
    """The advertisements or offers of a part, as one string. They are their own
    field now, drawn as a list above the questions, so a why that quotes one of
    them is quoting something the learner can see."""
    boards = list(part.get('offers') or [])
    for b in (part.get('offersByTeil') or {}).values():
        boards += list(b or [])
    return ' '.join(str(o.get('de') or '') for o in boards)


def intro_text(part):
    """A part intro as one string: the Arabic instruction plus every German block.

    The intro stopped being one string when the German left the Arabic paragraph
    (build/intro_blocks.py): it is now a list of layers, {ar:…} and {src:[…]}. Every
    reader that wants its words goes through here, so the passage a Teil leans on is
    still found."""
    intro = part.get('intro')
    if not isinstance(intro, list):
        return str(intro or '')
    out = []
    for seg in intro:
        if not isinstance(seg, dict):
            continue
        if seg.get('ar'):
            out.append(str(seg['ar']))
        for b in seg.get('src') or []:
            kind = b.get('kind')
            if kind in ('sections', 'items'):
                out += [str(x.get('text') or x) if isinstance(x, dict) else str(x)
                        for x in b.get('items') or []]
            else:
                out.append(str(b.get('text') or ''))
    return ' '.join(out)


def shared_passage(part, teil, q):
    """The text a question of this Teil may lean on, or ''."""
    intro = intro_text(part)
    if len(words(intro)) >= PASSAGE_MIN_WORDS:
        return intro
    for other in part.get('questions') or []:
        if other is q or other.get('teil') != teil:
            continue
        t = str(other.get('text') or '')
        if len(t) >= 40:
            return t
    return ''



def quote_text(q):
    """A question's German quote as one string.

    The German left the question's `q` when it moved onto its own sheet
    (build/question_blocks.py), so a check that wants the words the learner can read
    has to look in `quote` as well. `src` is not it: that is the pool, "exam" or
    "trainer"."""
    out = []
    for b in q.get('quote') or []:
        if not isinstance(b, dict):
            continue
        if b.get('kind') in ('sections', 'items'):
            out += [str(x.get('text') or x) if isinstance(x, dict) else str(x)
                    for x in b.get('items') or []]
        else:
            out.append(str(b.get('text') or ''))
    return ' '.join(out)


def check_exam(exam, verbose=False):
    fails, warnings = [], []
    for part in exam.get('parts') or []:
        for i, q in enumerate(part.get('questions') or [], 1):
            teil = q.get('teil')
            own = ' '.join([str(q.get('text') or ''), str(q.get('say') or ''),
                            str(q.get('q') or ''), ' '.join(q.get('opts') or []),
                            quote_text(q)])
            shared = shared_passage(part, teil, q)
            visible = own + ' ' + shared + ' ' + offers_text(part)
            hay = ' ' + visible.lower() + ' '

            # A0. a reading Teil 2 that is not one passage for the group. The real
            # task is one text and five questions about it; five questions that each
            # carry their own short text are a different exercise wearing its name.
            # A1 is the exception: its Teil 2 really is five short texts, each with
            # its own question, so the rule starts at A2.
            if (part.get('id') == 'lesen' and teil == 2
                    and str(exam.get('level') or '').lower() != 'a1'):
                own_texts = {str(o.get('text')).strip() for o in (part.get('questions') or [])
                             if o.get('teil') == 2 and str(o.get('text') or '').strip()}
                intro_passage = len(words(intro_text(part))) >= PASSAGE_MIN_WORDS
                if len(own_texts) > 1 and not intro_passage:
                    fails.append((exam['id'], part['id'], i, q.get('id'),
                                  'Teil 2 carries %d different texts, not one passage for the group' % len(own_texts)))

            # A. a reading Teil 2 that carries no passage
            if (part.get('id') == 'lesen' and teil == 2
                    and not str(q.get('text') or '').strip() and not shared):
                fails.append((exam['id'], part['id'], i, q.get('id'),
                              'Teil 2 carries no passage: no question text, no part passage'))

            # B. nothing to read anywhere
            elif (not words(own) and not shared):
                fails.append((exam['id'], part['id'], i, q.get('id'),
                              'no text: nothing on the page carries the answer'))

            # C. why cites text the learner cannot see (report only)
            why_words = words(q.get('why'))
            if len(why_words) >= 3:
                hit = sum(1 for w in why_words if seen(hay, w))
                if hit / len(why_words) < 0.40:
                    warnings.append((exam['id'], part['id'], i, q.get('id'),
                                     'why cites %d German words, %d visible' % (len(why_words), hit)))
    return fails, warnings


def main(argv):
    verbose = '--verbose' in argv
    sites = [a for a in argv if not a.startswith('-')] or ['de']
    total = warn_total = 0
    for site in sites:
        p = os.path.join(SITE, site, 'data', 'exams.json')
        if not os.path.exists(p):
            continue
        with open(p, encoding='utf-8') as f:
            data = json.load(f)
        exams = data.get('exams') or []
        print('%s: %d papers, %d items' % (site, len(exams),
              sum(len(pa.get('questions') or []) for e in exams for pa in e.get('parts') or [])))
        for exam in exams:
            fails, warnings = check_exam(exam, verbose)
            for f in fails:
                total += 1
                print('FAIL %s / %s / question %d (%s)\n     %s' % (f[0], f[1], f[2], f[3] or '?', f[4]))
            if fails:
                print('  -> %s: %d unanswerable items' % (exam['id'], len(fails)))
            for w in warnings:
                warn_total += 1
                if verbose:
                    print('WARN %s / %s / question %d (%s)\n     %s' % (w[0], w[1], w[2], w[3] or '?', w[4]))
    if warn_total:
        print('\n%d why(s) quote German not on the page - read them, not fatal (--verbose lists them).' % warn_total)
    if total:
        print('%d unanswerable item(s). Build fails.' % total)
        return 1
    print('Every question reaches its text, and every Lesen Teil 2 carries a passage.')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
