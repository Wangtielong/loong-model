"""Build the two redistributable packages from explicit files only."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent
out = root / 'dist'
out.mkdir(exist_ok=True)
subprocess.run(['node', 'freeze.mjs'], cwd=root, check=True)
subprocess.run(['node', 'build.mjs', 'app'], cwd=root, check=True)
common = ['LICENSE', 'NOTICE.md', 'THREE-LICENSE.txt']
data = json.loads((root / 'models.lock.json').read_text())
scripts = ('kinematics casework atelier units home-units service-units modules wet '
           'geometry options bed-set collection-cabinets collection-special').split()
runtime = [*common, 'AGENTS.md', 'SKILL.md', 'RUNTIME.md', 'lookup.mjs', 'freeze.mjs',
           'open.mjs', 'viewer.mjs', 'viewer.tpl', 'pack.mjs',
           'models.lock.json', *data['files'], *(s + '.js' for s in scripts)]
for name in scripts:
    for dep in re.findall(r"""from\s*['"]\./([^'"]+)['"]""", (root / (name + '.js')).read_text()):
        if dep not in runtime:
            raise ValueError('Missing import: ' + dep)

def package(name, entries):
    target = out / (name + '.zip')
    temp = target.with_suffix('.tmp')
    with ZipFile(temp, 'w') as z:
        if name == 'loong-model':
            meta = json.loads((root / 'package.json').read_text())
            runtime_meta = {k: meta[k] for k in ['name', 'version', 'type', 'private', 'dependencies']}
            entries = [*entries, 'package.json']
        for path in sorted(entries):
            f = (out if path == 'viewer.tpl' else root) / path
            if f.is_symlink() or not f.resolve().is_relative_to(root):
                raise ValueError(path)
            info = ZipInfo(name + '/' + path)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            payload = (json.dumps(runtime_meta, indent=2) + '\n').encode() if path == 'package.json' else f.read_bytes()
            z.writestr(info, payload, compress_type=ZIP_DEFLATED, compresslevel=6)
    with ZipFile(temp) as z:
        if z.testzip() or len(set(z.namelist())) != len(entries):
            raise ValueError('Archive check failed')
    if name == 'loong-model' and temp.stat().st_size >= 20_000_000:
        raise ValueError('Skill archive must be under 20 MB')
    temp.replace(target)
    print(name, target.stat().st_size, 'bytes')
    return target

archives = [package('loong-model', runtime),
            package('loong-model-viewer', [*common, 'index.html'])]
card = out / 'loong-model.png'
card.write_bytes((root / 'images/loong-model.png').read_bytes())
(out / 'SHA256SUMS.txt').write_text(''.join(
    hashlib.sha256(p.read_bytes()).hexdigest() + '  ' + p.name + '\n'
    for p in [*archives, card]), encoding='ascii')
