#!/usr/bin/env python3
"""DeutschSahla — read the road's stage data out of assets/js/spine.js.

The app and the generated static page must describe the same five stages, and the app's
copy is the source of truth because that is the one the visitor reads first. A Python
generator cannot import an ES module, so this reads the module's own literals.

It is deliberately strict: it fails with a clear message rather than returning a partial
list, because a half-parsed stage list would produce a static page that silently says
less than the app. build/check_road.py compares what this returns against the generated
HTML, so a change to spine.js that is not regenerated fails the check instead of shipping.
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPINE = os.path.join(ROOT, 'assets/js/spine.js')


class SpineError(Exception):
    pass


def _read():
    with open(SPINE, encoding='utf-8') as fh:
        return fh.read()


def _match(src, start, open_ch='[', close_ch=']'):
    """index just past the bracket that closes the one at `start`"""
    depth = 0
    i = start
    quote = None
    while i < len(src):
        c = src[i]
        if quote:
            if c == '\\':
                i += 2
                continue
            if c == quote:
                quote = None
        elif c in "'\"`":
            quote = c
        elif c == open_ch:
            depth += 1
        elif c == close_ch:
            depth -= 1
            if depth == 0:
                return i + 1
        i += 1
    raise SpineError('unbalanced %s at offset %d' % (open_ch, start))


def _array(src, key, required=True):
    m = re.search(r'\b' + key + r'\s*[:=]\s*\[', src)
    if not m:
        if required:
            raise SpineError('no "%s: [...]" in %s' % (key, os.path.basename(SPINE)))
        return None
    return src[m.end() - 1:_match(src, m.end() - 1)]


def _objects(src):
    """every top-level {...} inside an array literal, as source text"""
    out, i, quote, depth, start = [], 0, None, 0, None
    while i < len(src):
        c = src[i]
        if quote:
            if c == '\\':
                i += 2
                continue
            if c == quote:
                quote = None
        elif c in "'\"`":
            quote = c
        elif c == '{':
            if depth == 0:
                start = i
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0 and start is not None:
                out.append(src[start:i + 1])
                start = None
        i += 1
    return out


def _str(src, key, required=True):
    m = re.search(r'\b' + key + r'\s*:\s*[\'"]([^\'"]*)[\'"]', src)
    if not m:
        if required:
            raise SpineError('no "%s: ..." in a stage block' % key)
        return None
    return m.group(1)


def _const(name):
    """`href: BEWERBUNG` in spine.js is a reference, not a literal: resolve it."""
    m = re.search(r"export const " + re.escape(name) + r"\s*=\s*'([^']*)'", _read())
    if not m:
        raise SpineError('href refers to %s, which spine.js does not define' % name)
    return m.group(1)


def _href(obj):
    m = re.search(r"\bhref\s*:\s*['\"]([^'\"]*)['\"]", obj)
    if m:
        return m.group(1)
    m = re.search(r'\bhref\s*:\s*([A-Za-z_$][\w$]*)', obj)
    if m:
        return _const(m.group(1))
    raise SpineError('a link has no href: %s' % obj[:80])


def _strings(src, key):
    arr = _array(src, key, required=False)
    if arr is None:
        return []
    return re.findall(r"[\'\"]([^\'\"]*)[\'\"]", arr)


def stages():
    src = _read()
    arr = _array(src, 'STAGES')
    blocks = _objects(arr)
    if len(blocks) != 5:
        raise SpineError('expected 5 stages in STAGES, parsed %d' % len(blocks))
    out = []
    for b in blocks:
        links = []
        links_arr = _array(b, 'links', required=False)
        if links_arr:
            for lb in _objects(links_arr):
                links.append({
                    'href': _href(lb),
                    'label': _str(lb, 'label'),
                    'ext': 'ext: true' in lb,
                })
        facts = []
        facts_arr = _array(b, 'facts', required=False)
        if facts_arr:
            for fb in _objects(facts_arr):
                facts.append({
                    'k': _str(fb, 'k'),
                    'v': _str(fb, 'v'),
                    'src': _str(fb, 'src', required=False),
                })
        out.append({
            'id': _str(b, 'id'),
            'n': _str(b, 'n'),
            'title': _str(b, 'title'),
            'tag': _str(b, 'tag'),
            'range': _str(b, 'range', required=False) or '',
            'lead': _str(b, 'lead'),
            'can': _strings(b, 'can'),
            'opens': _strings(b, 'opens'),
            'facts': facts,
            'links': links,
            'note': _str(b, 'note', required=False) or '',
            'free': 'free: true' in b,
        })
    ids = [s['id'] for s in out]
    if len(set(ids)) != 5:
        raise SpineError('stage ids are not unique: %s' % ids)
    return out


def levels():
    src = _read()
    arr = _array(src, 'LEVELS')
    out = []
    for b in _objects(arr):
        out.append({
            'code': _str(b, 'code'),
            'name': _str(b, 'name'),
            'can': _str(b, 'can'),
            'buys': _str(b, 'buys'),
            'src': _str(b, 'src', required=False),
        })
    return out


def sources():
    src = _read()
    m = re.search(r'export const SRC\s*=\s*\{', src)
    if not m:
        raise SpineError('no SRC object in spine.js')
    end = _match(src, m.end() - 1, '{', '}')
    body = src[m.end() - 1:end]
    out = {}
    for key in re.findall(r'\n\s*(\w+)\s*:\s*\{', body):
        blk = re.search(r'\b' + key + r'\s*:\s*\{(.*?)\}', body, re.S)
        out[key] = {'label': _str(blk.group(1), 'label'), 'url': _str(blk.group(1), 'url')}
    if not out:
        raise SpineError('SRC parsed empty')
    return out


def checked():
    m = re.search(r"export const CHECKED\s*=\s*'([^']*)'", _read())
    if not m:
        raise SpineError('no CHECKED date in spine.js')
    return m.group(1)


if __name__ == '__main__':
    for s in stages():
        print(s['n'], s['id'], s['title'], '·', len(s['can']), 'can /', len(s['opens']), 'opens /',
              len(s['facts']), 'facts')
    print('levels:', [l['code'] for l in levels()])
    print('sources:', sorted(sources()))
    print('checked:', checked())
