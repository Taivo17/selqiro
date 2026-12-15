#!/usr/bin/env python3
"""Build the sealed reader from reviewed sources, never execute a service request."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile

BASE = '6f10bd2e1a4e6058451f693d84cb0c373069a8fb'
NAME = 'selqiro-pildihoolduse-kontroll-20261214'
MODULES = ('parser', 'journal', 'workflow')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport')


def build(output):
    source = Path(__file__).resolve().parent
    repo = source.parents[2]
    sql = repo / 'supabase/diagnostics/photo-maintenance-20261214'
    files = {name + '.py': (source / (name + '.py')).read_bytes() for name in MODULES}
    files['README.txt'] = (source / 'README.txt').read_bytes()
    reused = {}
    paths = {'runtime/' + name + '.py': 'scripts/releases/profile_announcements/' + name + '.py'
             for name in SUPERVISOR}
    paths.update({'runtime/' + name + '.py': 'scripts/releases/my_area_management/' + name + '.py'
                  for name in ('support', 'reporting', 'cli')})
    paths['cli-pin.json'] = 'supabase/releases/owner-content-removal-v1/cli-pin.json'
    for target, path in paths.items():
        value = (repo / path).read_bytes()
        read = subprocess.run(['/usr/bin/git', '--no-pager', '-C', str(repo),
            '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', 'show', BASE + ':' + path],
            stdin=subprocess.DEVNULL, capture_output=True, timeout=20, check=False)
        if read.returncode != 0 or read.stdout != value:
            raise ValueError('ACCEPTED_RUNTIME_CHANGED')
        files[target] = value
        reused[target] = {'source': path, 'commit': BASE,
                          'sha256': hashlib.sha256(value).hexdigest()}
    files['reused-helpers.json'] = (json.dumps(reused, indent=2, sort_keys=True) + '\n').encode()
    for name in ('diagnostic.sql', 'expected-contract.json'):
        files[name] = (sql / name).read_bytes()
    contract = json.loads(files['expected-contract.json'])
    if contract['sql_sha256'] != hashlib.sha256(files['diagnostic.sql']).hexdigest():
        raise ValueError('SQL_CONTRACT_CHANGED')
    manifest = {'format': 'selqiro-photo-maintenance-diagnostic-package-v1',
        'production_commit': BASE, 'files': {name: hashlib.sha256(raw).hexdigest()
        for name, raw in sorted(files.items())}}
    raw = (json.dumps(manifest, sort_keys=True, indent=2) + '\n').encode()
    digest = hashlib.sha256(raw).hexdigest()
    entry = (source / 'bootstrap.py').read_bytes()
    if entry.count(b'@MANIFEST_SHA256@') != 1:
        raise ValueError('ENTRY_SEAL_PLACEHOLDER_INVALID')
    files['loe_seis.py'] = entry.replace(b'@MANIFEST_SHA256@', digest.encode())
    files['manifest.json'] = raw
    for name, value in files.items():
        if name.endswith('.py'):
            ast.parse(value.decode(), filename=name, feature_version=(3, 9))
    output = Path(output).absolute()
    if output.exists() or output.is_symlink():
        raise ValueError('OUTPUT_ALREADY_EXISTS')
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.parent.resolve() != output.parent:
        raise ValueError('OUTPUT_PATH_INVALID')
    with zipfile.ZipFile(output, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, value in sorted(files.items()):
            info = zipfile.ZipInfo(NAME + '/' + name, (2026, 12, 14, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, value)
    return {'file': str(output), 'bytes': output.stat().st_size,
            'sha256': hashlib.sha256(output.read_bytes()).hexdigest(), 'manifest_sha256': digest,
            'production_commit': BASE, 'archive_files': len(files),
            'database_request_limit': 1, 'read_only': True, 'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    print(json.dumps(build(parser.parse_args().output), indent=2))
