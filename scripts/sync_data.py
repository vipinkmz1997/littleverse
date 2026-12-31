"""Copy the curriculum JSON into the app and write data/manifest.json.
Usage: python3 scripts/sync_data.py [curriculum_data_dir]"""
import json, os, shutil, sys, datetime
SRC = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/littleverse/data'
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
SKIP = {'littleverse_curriculum.json', 'progress_indicators.json', 'parent_guidance.json'}  # whole-book export and duplicates of stages/paths
files = {}
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.json') or f in SKIP: continue
    p = os.path.join(SRC, f)
    try: d = json.load(open(p, encoding='utf-8'))
    except Exception as e: print('skip', f, e); continue
    shutil.copyfile(p, os.path.join(DST, f))
    files[f[:-5]] = {'file': f, 'count': len(d) if isinstance(d, (list, dict)) else 1}
json.dump({'synced': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'files': files},
          open(os.path.join(DST, 'manifest.json'), 'w'), indent=1)
print(json.dumps(files))
