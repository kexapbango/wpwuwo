#!/usr/bin/env python3
"""Release diff: the exact upload list. Compares the new project folder with the previous build (a .zip or a folder) by file hash and prints
  CHANGED (upload, replaces the old file), NEW (upload), DELETED (delete in the repo) and UNCHANGED (do not upload; counted per folder).
usage (from the project root):
  python3 tools/release_diff.py <previous build .zip or folder> [--new <new folder, default: the project root>] [--full]
  --full            also list every unchanged file
The previous zip may have the project inside one top-level folder (it is detected and stripped). Junk (.git, __pycache__, .pyc, .DS_Store) is ignored."""
import sys, os, hashlib, zipfile, collections

ARGS = sys.argv[1:]
if not ARGS or ARGS[0].startswith('--'):
    print(__doc__); sys.exit(2)
PREV = ARGS[0]
NEW = os.path.abspath(ARGS[ARGS.index('--new') + 1]) if '--new' in ARGS else os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FULL = '--full' in ARGS
JUNK = ('.git/', '__pycache__/', '.DS_Store')

def junk(p): return p.endswith('.pyc') or any(j in p + ('/' if not p.endswith('/') else '') for j in JUNK)
def h(b): return hashlib.sha256(b).hexdigest()

def read_zip(path):
    z = zipfile.ZipFile(path); names = [n for n in z.namelist() if not n.endswith('/') and not junk(n)]
    tops = {n.split('/')[0] for n in names}
    strip = (list(tops)[0] + '/') if len(tops) == 1 and all('/' in n for n in names) and 'index.html' not in tops else ''      # a single wrapper folder: strip it
    return {n[len(strip):]: h(z.read(n)) for n in names if n.startswith(strip)}

def read_dir(root):
    out = {}
    for d, _, fs in os.walk(root):
        for f in fs:
            full = os.path.join(d, f); rel = os.path.relpath(full, root).replace(os.sep, '/')
            if not junk(rel): out[rel] = h(open(full, 'rb').read())
    return out

old = read_zip(PREV) if PREV.lower().endswith('.zip') else read_dir(os.path.abspath(PREV))
new = read_dir(NEW)
changed = sorted(p for p in new if p in old and new[p] != old[p])
added = sorted(p for p in new if p not in old)
deleted = sorted(p for p in old if p not in new)
same = sorted(p for p in new if p in old and new[p] == old[p])

def show(title, lst, note=''):
    print('\n%s (%d)%s' % (title, len(lst), note))
    for p in lst: print('  ' + p)

show('CHANGED', changed, '  upload, replaces the old file')
show('NEW', added, '  upload')
show('DELETED', deleted, '  delete in the repo')
print('\nUNCHANGED (%d)  do not upload' % len(same))
if FULL:
    for p in same: print('  ' + p)
else:
    by = collections.Counter(p.rsplit('/', 1)[0] if '/' in p else '(root)' for p in same)
    for d in sorted(by): print('  %-28s %d files' % (d + '/', by[d]) if d != '(root)' else '  %-28s %d files' % (d, by[d]))
    print('  (add --full to list every file)')
if not (changed or added or deleted): print('\nNothing differs from the previous build.')
