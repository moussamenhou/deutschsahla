#!/usr/bin/env python3
"""Find counts printed with a hardcoded Arabic noun instead of core.js arN().

Every count on the site changes the Arabic noun it carries: 1 (one), 2 (dual),
3-10 (few), 11+ (many). A template that prints a number and then a fixed noun is
wrong at some value of that number, even when the value it happens to show today
is right. core.js arN(n,'word'|'lesson'|'question'|...) is the only correct way,
and grp() is the only correct way to print the digits.

    python3 build/check_counts.py          # exit 1 if anything is found
    python3 build/check_counts.py --list   # same, with the matched text

Exit code 1 means at least one count bypasses arN().
"""
import re, sys, glob, os

NOUNS = ['كلمة','كلمات','درس','دروس','سؤال','أسئلة','دقيقة','دقائق','ساعة','ساعات',
         'مفردة','مفردات','بطاقة','بطاقات','تمرين','تمارين','نقطة','نقاط','جملة','جمل',
         'وحدة','وحدات','نص','نصوص','مهمة','مهام','عنصر','عناصر','محاولة','محاولات','ملف']

# an interpolation that does NOT already go through arN, immediately followed by a noun
PAT = re.compile(r'\$\{([^{}]*)\}\s*(' + '|'.join(NOUNS) + r')\b')

def scan(root='assets/js'):
    hits = []
    for path in sorted(glob.glob(os.path.join(root, '**', '*.js'), recursive=True)):
        for i, line in enumerate(open(path, encoding='utf-8'), 1):
            for m in PAT.finditer(line):
                expr, noun = m.group(1), m.group(2)
                if 'arN(' in expr or 'arNP(' in expr or 'arNGen(' in expr:
                    continue
                if re.fullmatch(r'\s*esc\([^()]*\)\s*', expr):
                    continue
                hits.append((path, i, noun, expr.strip()[:70], line.strip()[:110]))
    return hits

if __name__ == '__main__':
    hits = scan()
    verbose = '--list' in sys.argv
    for path, line, noun, expr, text in hits:
        print(f'{path}:{line}: count with fixed noun «{noun}» -> {expr}')
        if verbose:
            print(f'    {text}')
    print(f'{len(hits)} count(s) print a fixed Arabic noun instead of arN()')
    sys.exit(1 if hits else 0)
