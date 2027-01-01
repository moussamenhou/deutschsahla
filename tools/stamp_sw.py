#!/usr/bin/env python3
"""Move sw.js VERSION, and nothing else.

The restamp is one function inside build/seo_pages.py, but that file's main() also
regenerates the SEO pages, sitemap.xml, robots.txt and the JSON-LD in de/index.html. A
counter fix needs the first and none of the rest, so this runner imports the one function
and calls it alone: same hash, same files, one effect.

  python3 tools/stamp_sw.py --check    # say whether VERSION would move, write nothing
  python3 tools/stamp_sw.py            # stamp sw.js
"""
import argparse, importlib.util, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SW = os.path.join(ROOT, 'sw.js')


def load_seo_pages():
    """Import build/seo_pages.py without running its main()."""
    path = os.path.join(ROOT, 'build', 'seo_pages.py')
    sys.path.insert(0, os.path.join(ROOT, 'build'))
    spec = importlib.util.spec_from_file_location('seo_pages', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def current_version():
    with open(SW, encoding='utf-8') as f:
        m = re.search(r"const VERSION = '([^']+)'", f.read())
    return m.group(1) if m else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='report, do not write')
    a = ap.parse_args()
    before = current_version()
    if before is None:
        print('sw.js has no VERSION line; refusing to guess')
        return 2
    mod = load_seo_pages()
    if a.check:
        with open(SW, 'rb') as f:
            saved = f.read()
        digest = mod.stamp_sw(ROOT)
        with open(SW, 'wb') as f:
            f.write(saved)
        after = 'v2-' + digest
        print('VERSION now   %s' % before)
        print('VERSION would %s%s' % (after, '  (no change)' if after == before else '  (moves)'))
        return 0 if after != before else 1
    digest = mod.stamp_sw(ROOT)
    after = current_version()
    print('sw.js stamped %s (was %s)' % (after, before))
    return 0


if __name__ == '__main__':
    sys.exit(main())
