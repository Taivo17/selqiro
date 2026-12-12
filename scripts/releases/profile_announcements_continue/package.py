#!/usr/bin/env python3
"""Seal an explicit reviewed overlay; no app rebuild, services or Git mutation."""
import argparse
import ast
import hashlib
import io
import json
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
import types
import zipfile

ROOT = Path(__file__).resolve().parent
PREFIX = 'selqiro-profiili-teadete-jatk-20261212'
NAMESPACE = 'selqiro_profile_announcements_continue_'
MODULES = ('support', 'reporting', 'journal', 'prior', 'source', 'database', 'workflow')


def load_local(name):
    qualified = NAMESPACE + name
    module = types.ModuleType(qualified)
    module.__file__ = str(ROOT / (name + '.py'))
    sys.modules[qualified] = module
    exec(compile(Path(module.__file__).read_bytes(), module.__file__, 'exec'), module.__dict__)
    return module


S = load_local('support')
SOURCE = load_local('source')


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '-C', str(repo),
        '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', *args],
        stdin=subprocess.DEVNULL, capture_output=True, timeout=30, check=False)
    S.require(result.returncode == 0, 'READ_ONLY_GIT_FAILED')
    return result.stdout


def archive_files(path, expected, prefix, count):
    raw = S.read_regular(path, 8 * 1024 * 1024)
    S.require(S.sha(raw) == expected, 'PRIOR_ZIP_CHANGED')
    found = {}
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        S.require(len(archive.infolist()) == count, 'PRIOR_ARCHIVE_SCOPE_CHANGED')
        for item in archive.infolist():
            S.require(item.filename.startswith(prefix + '/') and not item.is_dir()
                      and item.external_attr >> 16 == 0o100644
                      and item.file_size <= 4 * 1024 * 1024, 'PRIOR_ARCHIVE_ENTRY_INVALID')
            name = item.filename.removeprefix(prefix + '/')
            S.require(name not in found and name and '\\' not in name
                      and all(p not in ('', '.', '..') for p in name.split('/')),
                      'PRIOR_ARCHIVE_PATH_INVALID')
            found[name] = archive.read(item)
    return found


def original_package(files, directory):
    for name, raw in files.items():
        path = directory / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
        path.chmod(0o644)
    entry = types.ModuleType('selqiro_profile_announcements_continue_build_original_entry')
    entry.__file__ = str(directory / 'uuenda.py')
    S.require(S.sha(files['uuenda.py']) == 'c5a858514795d3a9a8a59e4411e71148cdf7744e4576a755678606d46a0b2292',
              'ORIGINAL_ENTRY_CHANGED')
    exec(compile(files['uuenda.py'], entry.__file__, 'exec'), entry.__dict__)
    S.require(entry.MANIFEST_SHA256 == S.ORIGINAL_MANIFEST_SHA256, 'ORIGINAL_MANIFEST_CHANGED')
    modules, package = entry.load_verified(directory)
    return modules, package


def build(repo, original_zip, original_report, diagnostic_zip, diagnostic_report,
          delta_paths, css_proof_path, destination, candidate='HEAD'):
    repo, destination = repo.resolve(), destination.resolve()
    S.require(not destination.exists(), 'PACKAGE_OUTPUT_ALREADY_EXISTS')
    old_files = archive_files(original_zip.resolve(), S.ORIGINAL_ZIP_SHA256,
        'selqiro-profiili-teated-20261212', 146)
    diag_files = archive_files(diagnostic_zip.resolve(), S.DIAGNOSTIC_ZIP_SHA256,
        'selqiro-profiili-teadete-eelkontroll-20261212', 16)
    old_report = S.read_regular(original_report.resolve(), 1024 * 1024)
    diag_report = S.read_regular(diagnostic_report.resolve(), 16384)
    S.require(S.sha(old_report) == S.ORIGINAL_REPORT_SHA256
              and S.sha(diag_report) == S.DIAGNOSTIC_REPORT_SHA256, 'PRIOR_REPORT_CHANGED')
    S.require(S.sha(diag_files['manifest.json']) == S.DIAGNOSTIC_MANIFEST_SHA256
              and S.sha(diag_files['loe_seis.py']) == S.DIAGNOSTIC_ENTRY_SHA256,
              'DIAGNOSTIC_PACKAGE_CHANGED')
    diag_manifest = S.parse_json(diag_files['manifest.json'], 32768)
    S.require(set(diag_files) == set(diag_manifest['files']) | {'manifest.json', 'loe_seis.py'},
              'DIAGNOSTIC_ARCHIVE_SCOPE_CHANGED')
    for name, pin in diag_manifest['files'].items():
        S.require(pin == {'bytes': len(diag_files[name]), 'sha256': S.sha(diag_files[name])},
                  'DIAGNOSTIC_ARTIFACT_CHANGED')
    S.require(type(delta_paths) is list and delta_paths == sorted(set(delta_paths))
              and 1 <= len(delta_paths) <= 200 and all(S.non_app_delta(p) for p in delta_paths),
              'EXACT_NON_APP_DELTA_REQUIRED')
    revision = git(repo, 'rev-parse', '--verify', candidate + '^{commit}').decode().strip()
    candidate_tree = git(repo, 'rev-parse', '--verify', revision + '^{tree}').decode().strip()
    initial_modules = set(sys.modules)
    try:
        with tempfile.TemporaryDirectory(prefix='selqiro-continuation-build-') as name:
            old_modules, old = original_package(old_files, Path(name))
            before = SOURCE.original_source(old)
            rows, payload = [], {}
            for path in delta_paths:
                value = S.source_path(repo, path)
                raw = git(repo, 'show', revision + ':' + path)
                S.require(S.read_regular(value, 32 * 1024 * 1024) == raw
                          and stat.S_IMODE(value.stat().st_mode) == 0o644,
                          'SOURCE_NOT_FROZEN_AT_CANDIDATE')
                previous = before.get(path)
                row = {'path': path, 'old_sha256': [previous['sha256'] if previous else None],
                       'new_sha256': S.sha(raw), 'mode': 0o644}
                rows.append((row, raw))
                payload['payload/' + path] = raw
            plan = SOURCE.plan_for(old, rows)
            S.require(plan['target_tree'] == candidate_tree, 'DELTA_DOES_NOT_MATCH_FULL_CANDIDATE_TREE')
            for path, row in plan['after'].items():
                actual = S.fingerprint(S.source_path(repo, path), 32 * 1024 * 1024)
                S.require(actual['sha256'] == row['sha256'], 'CANDIDATE_SOURCE_CHANGED')
            selected = {row['path']: raw for row, raw in rows}
            release = 'supabase/releases/profile-announcements-v1/'
            fixed = {'database/' + leaf: selected[release + leaf]
                     for leaf in ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json')}
            fixed['database/cli-pin.json'] = old['database_files']['cli-pin.json']
            db_package = {'database_files': {p.removeprefix('database/'): raw for p, raw in fixed.items()}}
            binding = old_modules[S.OLD_PREFIX + 'database'].release_binding(db_package)
            S.require(binding['contract']['baseline_sha256'] == S.BASELINE_SQL_SHA256
                      and binding['contract']['installed_sha256'] == S.INSTALLED_SQL_SHA256,
                      'DATABASE_STATE_CONTRACT_CHANGED')
            contract = S.parse_json(fixed['database/expected-contract.json'], 65536)
            for path, expected in contract['sql_sha256'].items():
                raw = selected.get(release + path, old_files.get('payload/' + release + path))
                # The exact corrected helper is tracked and every unchanged
                # mutation module is tied to the immutable original payload.
                if raw is None:
                    raw = git(repo, 'show', revision + ':' + release + path)
                S.require(S.sha(raw) == expected, 'CORRECTED_SQL_SOURCE_PIN_MISMATCH')
            fixed['README.txt'] = git(repo, 'show', revision + ':scripts/releases/profile_announcements_continue/README.txt')
            fixed['css-equivalence.json'] = S.read_regular(css_proof_path.resolve(), 2 * 1024 * 1024)
            css = S.parse_json(fixed['css-equivalence.json'], 2 * 1024 * 1024)
            S.require(css.get('format') == 'selqiro-profile-announcements-continuation-css-v1'
                      and css.get('passed') is True and css.get('before_tree') == old['target_tree']
                      and css.get('after_tree') == plan['target_tree']
                      and re.fullmatch('[0-9a-f]{64}', css.get('original_css_sha256', ''))
                      and css.get('original_css_sha256') == css.get('continuation_css_sha256'),
                      'CSS_EQUIVALENCE_PROOF_REQUIRED')
            runtime = {name + '.py': git(repo, 'show', revision +
                ':scripts/releases/profile_announcements_continue/' + name + '.py') for name in MODULES}
            manifest = {'format': 'selqiro-profile-announcements-continuation-package-v1',
                'base': S.BASE, 'base_tree': S.BASE_TREE,
                'original_manifest_sha256': S.ORIGINAL_MANIFEST_SHA256,
                'original_report_sha256': S.ORIGINAL_REPORT_SHA256,
                'diagnostic_manifest_sha256': S.DIAGNOSTIC_MANIFEST_SHA256,
                'diagnostic_report_sha256': S.DIAGNOSTIC_REPORT_SHA256,
                'target_tree': plan['target_tree'], 'commit_scope': plan['commit_scope'],
                'runtime_sha256': {name: S.sha(raw) for name, raw in runtime.items()},
                'fixed_sha256': {name: S.sha(raw) for name, raw in fixed.items()},
                'payload': [row for row, _ in rows]}
            manifest_raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
            entry = git(repo, 'show', revision + ':scripts/releases/profile_announcements_continue/bootstrap.py')
            S.require(entry.count(b'@MANIFEST_SHA256@') == 1, 'BOOTSTRAP_TEMPLATE_INVALID')
            entry = entry.replace(b'@MANIFEST_SHA256@', S.sha(manifest_raw).encode('ascii'))
            files = {**runtime, **fixed, **payload, 'manifest.json': manifest_raw, 'jatka.py': entry}
            for name, raw in files.items():
                if name.endswith('.py'):
                    ast.parse(raw.decode('utf-8'), filename=name, feature_version=(3, 9))
            destination.parent.mkdir(parents=True, exist_ok=True)
            with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
                for name, raw in sorted(files.items()):
                    info = zipfile.ZipInfo(PREFIX + '/' + name, date_time=(2026, 12, 12, 0, 0, 0))
                    info.external_attr = 0o100644 << 16
                    info.compress_type = zipfile.ZIP_DEFLATED
                    archive.writestr(info, raw)
            return {'file': str(destination), 'bytes': destination.stat().st_size,
                'sha256': S.sha(destination.read_bytes()), 'manifest_sha256': S.sha(manifest_raw),
                'entry_sha256': S.sha(entry), 'candidate_commit': revision, 'target_tree': candidate_tree,
                'delta_files': len(rows), 'combined_commit_files': len(plan['commit_scope']),
                'source_count': len(plan['after']), 'archive_files': len(files),
                'reused_application_tests': 82, 'reused_build_artifacts': 77,
                'css_equivalence_sha256': S.sha(fixed['css-equivalence.json']),
                'mac_execution': 'not_performed', 'live_sql': 'not_performed'}
    finally:
        for name in set(sys.modules) - initial_modules:
            if name.startswith(S.OLD_PREFIX) and not name.startswith(NAMESPACE):
                del sys.modules[name]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--original-zip', required=True, type=Path)
    parser.add_argument('--original-report', required=True, type=Path)
    parser.add_argument('--diagnostic-zip', required=True, type=Path)
    parser.add_argument('--diagnostic-report', required=True, type=Path)
    parser.add_argument('--delta-paths-json', required=True, type=Path)
    parser.add_argument('--css-proof', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    result = build(args.repo, args.original_zip, args.original_report, args.diagnostic_zip,
        args.diagnostic_report, json.loads(args.delta_paths_json.read_bytes()), args.css_proof,
        args.output, candidate=args.candidate)
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
