#!/usr/bin/env python3
"""DeutschSahla — the offline shell, assembled from one file per workshop.

A workshop never edits sw.js. It writes its own `build/shell/<name>.json`:

    {"owner": "games",
     "note": "what this group of files is",
     "paths": ["assets/js/games/spell.js", "assets/css/games.css", ...]}

and runs `python3 build/stamp_sw.py`. That unions every manifest into the static
`const SHARED = [...]` list inside sw.js and restamps `VERSION` over the union.

The worker stays a plain static file: the list is written into it, never fetched at
install time, because a worker that goes to the network during install has added a
network dependency to the one moment it has to work without one.

A manifest is a promise; the import graph is a fact. After the union, the generator
walks the static import graph from assets/js/app.js and adds every module it reaches
that no manifest named, then refuses to pass while any of those is still undeclared:
a module that app.js imports and the worker does not cache breaks a cold offline start,
and nothing fails loudly when it happens.

    python3 build/stamp_sw.py            # rewrite the shell block + restamp
    python3 build/stamp_sw.py --check    # exit 1 if sw.js is stale or a manifest is short
"""

import glob
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFESTS = os.path.join(ROOT, 'build', 'shell')
SW = os.path.join(ROOT, 'sw.js')

START = '/* shell:start'
END = '/* shell:end */'

# files that move the stamp but are not part of the shell list: the course data a
# returning visitor has cached, and the generated static pages
STAMP_EXTRA = [
    'de/data/reading.json', 'de/data/writing.json',
    'en/data/reading.json', 'en/data/writing.json',
    'fr/data/reading.json', 'fr/data/writing.json',
]
STAMP_GLOBS = [
    'de/data/lessons/*.json', 'de/data/course.json', 'de/data/dict.json',
    'de/index.html', 'en/index.html', 'fr/index.html',
    'learn/index.html', 'learn/*/index.html', 'learn/*/*/index.html',
    'exam/index.html', 'exam/*/index.html',
]


def manifests():
    """every manifest, in filename order, so the list is stable across machines"""
    out = []
    for path in sorted(glob.glob(os.path.join(MANIFESTS, '*.json'))):
        with open(path, encoding='utf-8') as f:
            data = json.load(f)
        # two shapes are accepted: {"owner": "...", "paths": [...]} or a bare ["...", ...]
        if isinstance(data, list):
            data = {'paths': data}
        if not isinstance(data, dict):
            raise SystemExit(f'{os.path.basename(path)}: expected an object with "paths" or a bare array')
        paths = data.get('paths') or []
        if not isinstance(paths, list):
            raise SystemExit(f'{os.path.basename(path)}: "paths" must be a list of strings')
        out.append((os.path.basename(path), data.get('owner') or os.path.basename(path), paths))
    if not out:
        raise SystemExit('no manifests in build/shell/')
    return out


ENTRY = 'assets/js/app.js'


SPEC = re.compile(r"""(?:^|[;}\s])(?:import|export)\s+(?:[^;'\"`]*?\sfrom\s*)?(['\"])(\.{1,2}/[^'\"\n]+)\1""", re.M)


def _specs(src):
    """the static import/export specifiers in one module. Only a statement that starts with
    import or export counts, and only a relative path: a bare specifier is not a file in this
    repo, and a dynamic import() is deliberately not a shell dependency."""
    return [m.group(2) for m in SPEC.finditer(src)]


def graph(root=ROOT):
    """everything assets/js/app.js reaches through static imports, and what could not be found"""
    seen, missing, stack = set(), [], [ENTRY]
    while stack:
        rel = stack.pop()
        if rel in seen:
            continue
        path = os.path.join(root, rel)
        if not os.path.exists(path):
            missing.append(rel)
            continue
        seen.add(rel)
        with open(path, encoding='utf-8') as f:
            src = f.read()
        for spec in _specs(src):
            if not spec.startswith('.'):
                continue          # a bare specifier is not a file in this repo
            target = os.path.normpath(os.path.join(os.path.dirname(rel), spec)).replace(os.sep, '/')
            if not target.endswith('.js'):
                target += '.js'
            stack.append(target)
    return seen, missing


def declared():
    """the paths the manifests name, in manifest order"""
    out = []
    for name, owner, paths in manifests():
        for p in paths:
            p = p.strip().lstrip('./')
            if p and p not in out:
                out.append(p)
    return out


def undeclared(root=ROOT):
    """reached from app.js but named by no manifest: the worker would cache them, the
    manifests would not admit it, and the next reader would not know why they are there"""
    reached, _ = graph(root)
    have = set(declared())
    return sorted(reached - have)


def shell_paths(root=ROOT):
    """the union: what the manifests name, then whatever app.js reaches that they missed"""
    out = declared()
    reached, _ = graph(root)
    for p in sorted(reached):
        if p not in out:
            out.append(p)
    return out


def missing(root=ROOT):
    return [p for p in shell_paths() if not os.path.exists(os.path.join(root, p))]


def block():
    lines = [f'{START} — generated from build/shell/*.json by build/stamp_sw.py; do not edit by hand */',
             'const SHARED = [']
    groups = manifests()
    for i, (name, owner, paths) in enumerate(groups):
        lines.append(f'  /* {owner} · build/shell/{name} */')
        clean = []
        for p in paths:
            p = p.strip().lstrip('./')
            if p and p not in clean:
                clean.append(p)
        lines.append(',\n'.join("  './" + p + "'" for p in clean) + (',' if i < len(groups) - 1 else ''))
    lines.append('];')
    lines.append(END)
    return '\n'.join(lines)


def write_shell(root=ROOT):
    path = os.path.join(root, 'sw.js')
    with open(path, encoding='utf-8') as f:
        src = f.read()
    if START not in src or END not in src:
        raise SystemExit('sw.js has no shell:start / shell:end markers')
    new = re.sub(re.escape(START) + r'.*?' + re.escape(END), lambda m: block(), src, flags=re.S)
    if new != src:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new)
        return True
    return False


def digest(root=ROOT):
    h = hashlib.sha256()
    for rel in shell_paths() + STAMP_EXTRA:
        p = os.path.join(root, rel)
        if os.path.exists(p):
            h.update(rel.encode())
            with open(p, 'rb') as f:
                h.update(f.read())
    for pat in STAMP_GLOBS:
        for p in sorted(glob.glob(os.path.join(root, pat))):
            h.update(os.path.relpath(p, root).encode())
            with open(p, 'rb') as f:
                h.update(f.read())
    return h.hexdigest()[:10]


def stamp(root=ROOT):
    path = os.path.join(root, 'sw.js')
    with open(path, encoding='utf-8') as f:
        src = f.read()
    new = re.sub(r"const VERSION = '[^']*'; /\* seo:stamp \*/",
                 f"const VERSION = 'v2-{digest(root)}'; /* seo:stamp */", src)
    if new != src:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new)
        return True
    return False


def main():
    check = '--check' in sys.argv
    miss = missing()
    if miss:
        print('missing files named in build/shell/*.json:', ', '.join(miss), file=sys.stderr)
        return 1
    _, broken = graph()
    if broken:
        print('app.js imports a module that does not exist: ' + ', '.join(broken), file=sys.stderr)
        return 1
    short = undeclared()
    if short:
        print('NOT IN ANY MANIFEST but reached from assets/js/app.js:\n  ' + '\n  '.join(short) +
              '\nThe worker caches them (they are in the list below), but the manifests do not '
              'name them.\nAdd them to the manifest of whoever owns them.', file=sys.stderr)
    if check:
        with open(SW, encoding='utf-8') as f:
            src = f.read()
        want = re.sub(re.escape(START) + r'.*?' + re.escape(END), lambda m: block(), src, flags=re.S)
        want = re.sub(r"const VERSION = '[^']*'; /\* seo:stamp \*/",
                      f"const VERSION = 'v2-{digest()}'; /* seo:stamp */", want)
        if want != src:
            print('sw.js is out of date: run python3 build/stamp_sw.py', file=sys.stderr)
            return 1
        if short:
            return 1
        print(f'sw.js is current ({len(shell_paths())} shell files, v2-{digest()})')
        return 0
    changed = write_shell()
    stamped = stamp()
    print(f'{len(shell_paths())} shell files from {len(manifests())} manifests · '
          f'v2-{digest()} · shell {"rewritten" if changed else "unchanged"}, '
          f'stamp {"updated" if stamped else "unchanged"}')
    return 1 if short else 0


if __name__ == '__main__':
    sys.exit(main())
