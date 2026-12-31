#!/usr/bin/env python3
"""Build a delta zip for DeutschSahla from an explicit list of new/changed files.

Scanning the whole tree is slow (2200+ audio files), so this takes the list of
paths that actually changed and hashes only those.

  python3 build/make_delta.py --site . --tag films --note "cinema page + films" \
      --files /tmp/changed.txt --delete /tmp/deleted.txt --out /tmp/almaniti-delta-films.zip

/tmp/changed.txt: one repo-relative path per line (no blanks).
Output: a zip with those files at their real paths plus MANIFEST.json carrying
sha256 and size per file and the list of paths to delete.
"""
import argparse, hashlib, json, os, zipfile, datetime

def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()

def read_list(p):
    if not p or not os.path.exists(p):
        return []
    return [l.strip() for l in open(p, encoding='utf-8') if l.strip() and not l.startswith('#')]

ap = argparse.ArgumentParser()
ap.add_argument('--site', default='.')
ap.add_argument('--out', required=True)
ap.add_argument('--tag', required=True)
ap.add_argument('--note', default='')
ap.add_argument('--files', required=True, help='file listing changed/added repo-relative paths')
ap.add_argument('--delete', default='', help='optional file listing paths to delete')
ap.add_argument('--base-sha', default='', help='sha256 of the zip this delta applies to')
a = ap.parse_args()

paths = read_list(a.files)
missing = [p for p in paths if not os.path.exists(os.path.join(a.site, p))]
paths = [p for p in paths if p not in missing]
delete = read_list(a.delete)

files = [{'path': p, 'sha256': sha(os.path.join(a.site, p)),
          'bytes': os.path.getsize(os.path.join(a.site, p))} for p in paths]

manifest = {
    'tag': a.tag,
    'note': a.note,
    'generated': datetime.datetime.utcnow().replace(microsecond=0).isoformat() + 'Z',
    'applies_to': 'the build live at https://moussamenhou.github.io/deutschsahla/',
    'base_build_sha256': a.base_sha or None,
    'apply': 'unzip -o <this zip> over the site root, then delete every path in "delete"',
    'counts': {'files': len(files), 'delete': len(delete),
               'bytes_in_patch': sum(f['bytes'] for f in files)},
    'files': files,
    'delete': delete,
    'missing_from_site': missing,
}
os.makedirs(os.path.dirname(os.path.abspath(a.out)) or '.', exist_ok=True)
with zipfile.ZipFile(a.out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    z.writestr('MANIFEST.json', json.dumps(manifest, ensure_ascii=False, indent=1))
    for f in files:
        z.write(os.path.join(a.site, f['path']), f['path'])
print(json.dumps({'zip': a.out, 'bytes': os.path.getsize(a.out), **manifest['counts'],
                  'files': [f['path'] for f in files][:10], 'missing': missing[:5]}, ensure_ascii=False, indent=1))
