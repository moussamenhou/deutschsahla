#!/usr/bin/env python3
"""Handover gate: nothing leaves without this passing.

Every .js in the delta must parse (node --check), every .json must load.
A duplicate const is invisible in a screenshot and fatal on every page;
this catches it in a second, every time.

  python3 gate_delta.py almaniti-delta-*.zip
  python3 gate_delta.py --dir /workspace/almaniti
"""
import json, os, subprocess, sys, tempfile, zipfile

def check_js(name, data):
    with tempfile.NamedTemporaryFile('wb', suffix='.js', delete=False) as f:
        f.write(data); path = f.name
    try:
        r = subprocess.run(['node', '--check', path], capture_output=True, text=True)
        return None if r.returncode == 0 else (r.stderr.strip().splitlines() or ['parse error'])[-1]
    finally:
        os.unlink(path)

def check_json(name, data):
    try:
        json.loads(data.decode('utf-8'))
        return None
    except Exception as e:
        return str(e)

def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__); return 2
    items = []
    if args[0] == '--dir':
        root = args[1]
        for dp, dn, fn in os.walk(root):
            if any(x in dp for x in ('.git', 'node_modules', 'assets/audio', 'assets/img', 'assets/fonts')): continue
            for f in fn:
                p = os.path.join(dp, f)
                items.append((os.path.relpath(p, root), open(p, 'rb').read()))
    else:
        for z in args:
            with zipfile.ZipFile(z) as zf:
                for n in zf.namelist():
                    if n == 'MANIFEST.json': continue
                    items.append((n, zf.read(n)))
    js = [(n, d) for n, d in items if n.endswith('.js')]
    jsn = [(n, d) for n, d in items if n.endswith('.json')]
    fails = []
    for n, d in js:
        e = check_js(n, d)
        if e: fails.append(('js', n, e))
    for n, d in jsn:
        e = check_json(n, d)
        if e: fails.append(('json', n, e))
    print(f'gate: {len(js)} js parsed, {len(jsn)} json parsed, {len(fails)} failures')
    for kind, n, e in fails:
        print(f'  FAIL {kind} {n}: {e}')
    return 1 if fails else 0

if __name__ == '__main__':
    sys.exit(main())
