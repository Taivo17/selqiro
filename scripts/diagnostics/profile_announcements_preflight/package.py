#!/usr/bin/env python3
"""Seal the separate read-only diagnostic; never modify the original installer."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

NAME = 'selqiro-profiili-teadete-eelkontroll-20261212'
INPUT_REPORT_SHA256 = '492f38c0575b0d0307df7b6eb9f9e3ebd1283cd93de1a4a01332928e980c7570'


def build(output):
    source = Path(__file__).resolve().parent
    repo = source.parents[2]
    sql_dir = repo / 'supabase/diagnostics/profile-announcements-preflight-v1'
    modules = ('support', 'reporting', 'process_snapshot', 'process_cleanup', 'error_summary',
               'transport', 'journal', 'parser', 'binding', 'workflow')
    files = {name + '.py': (source / (name + '.py')).read_bytes() for name in modules}
    for name in ('README.txt', 'reused-helpers.json'):
        files[name] = (source / name).read_bytes()
    for name in ('diagnostic.sql', 'expected-contract.json'):
        files[name] = (sql_dir / name).read_bytes()
    contract = json.loads(files['expected-contract.json'])
    if (contract['sql_sha256'] != hashlib.sha256(files['diagnostic.sql']).hexdigest()
            or contract['sql_bytes'] != len(files['diagnostic.sql'])):
        raise ValueError('DIAGNOSTIC_SQL_NOT_BOUND')
    manifest = {'format': 'selqiro-announcement-preflight-diagnostic-package-v1',
                'input_report_sha256': INPUT_REPORT_SHA256,
                'files': {name: {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}
                          for name, raw in sorted(files.items())}}
    raw = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()
    digest = hashlib.sha256(raw).hexdigest()
    entry = (source / 'bootstrap.py').read_bytes()
    if entry.count(b'@MANIFEST_SHA256@') != 1:
        raise ValueError('ENTRY_SEAL_PLACEHOLDER_INVALID')
    files['loe_seis.py'] = entry.replace(b'@MANIFEST_SHA256@', digest.encode())
    files['manifest.json'] = raw
    output = Path(output).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('xb') as stream:
        with zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for name, data in sorted(files.items()):
                item = zipfile.ZipInfo(NAME + '/' + name, (2026, 12, 12, 0, 0, 0))
                item.compress_type = zipfile.ZIP_DEFLATED
                item.external_attr = 0o100644 << 16
                archive.writestr(item, data)
    return {'format': 'selqiro-announcement-diagnostic-package-receipt-v1',
            'file': output.name, 'bytes': output.stat().st_size,
            'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
            'manifest_sha256': digest, 'entry_sha256': hashlib.sha256(files['loe_seis.py']).hexdigest(),
            'input_report_sha256': INPUT_REPORT_SHA256, 'file_count': len(files),
            'maximum_database_requests': 1, 'database_write_requested': False}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    print(json.dumps(build(args.output), indent=2))
