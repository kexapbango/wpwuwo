"""Writes art-files.json, the list the offline copy (sw.js) reads. Run from the project root after any change to assets/:
     python3 tools/artlist.py          add and update what is here (a partial assets/ folder keeps the other entries)
     python3 tools/artlist.py --full   assets/ is complete: also drop entries of deleted files"""
import glob, hashlib, json, os, sys

def main():
    try:
        with open('art-files.json', encoding='utf-8') as f:
            art = json.load(f)['art']
    except FileNotFoundError:
        art = {}
    if '--full' in sys.argv:
        art = {}
    for p in glob.glob('assets/**/*', recursive=True):
        if os.path.isfile(p):
            with open(p, 'rb') as f:
                art[p.replace(os.sep, '/')] = hashlib.sha1(f.read()).hexdigest()[:10]
    code = ['index.html', 'manifest.webmanifest', 'art-files.json']
    code += sorted(p.replace(os.sep, '/') for d in ('css', 'js') for p in glob.glob(d + '/**/*', recursive=True) if os.path.isfile(p))
    with open('art-files.json', 'w', encoding='utf-8') as f:
        json.dump({'code': code, 'art': dict(sorted(art.items()))}, f, indent=0)
    print(f'art-files.json: {len(code)} code files, {len(art)} art files')

main()
