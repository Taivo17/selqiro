#!/usr/bin/env python3
"""Build the sealed Mac package from a reviewed Git revision; no Git mutations."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parent
BASE = '22a9e04f7ce51d81cfaa0fe457c567945ac03148'
BASE_TREE = '721043a84053fc0f846d70b8f876ae5e88da1b9c'
PRIOR_ZIP_SHA = 'dbc36b29d6b80f7a4e4f25d07c2013144868aa955bb082973601de6caaab8a2a'
PRIOR_REPORT_SHA = 'bb41a730d6c9a50fe28ede37313b85684a1c891846f4afe99028b7abe65ba3cd'
PRIOR_PREFIX = 'selqiro-v2-jalgimine-20261212/'
PREFIX = 'selqiro-profiili-teated-20261212'
MODULES = ('support', 'reporting', 'process_snapshot', 'process_cleanup', 'error_summary',
    'transport', 'journal', 'runtime_check', 'git_command', 'git_checks', 'dependencies',
    'release_scope', 'local_checks', 'source_stage', 'cli', 'database_protocol', 'database', 'workflow')


def need(value, message):
    if not value:
        raise ValueError(message)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '-C', str(repo),
        '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', *args],
        stdin=subprocess.DEVNULL, capture_output=True, timeout=30, check=False)
    need(result.returncode == 0, 'READ_ONLY_GIT_FAILED')
    return result.stdout


def entries(repo, revision):
    found = {}
    for row in git(repo, 'ls-tree', '-r', '-z', '--full-tree', revision).split(b'\0'):
        if not row:
            continue
        meta, name = row.split(b'\t', 1)
        mode, kind, oid = meta.decode('ascii').split()
        need(kind == 'blob' and mode in ('100644', '100755'), 'SOURCE_TREE_KIND_INVALID')
        found[name.decode('utf-8')] = [mode, oid]
    return found


def accepted_inventory(repo, prior_zip, prior_report):
    need(sha(prior_zip.read_bytes()) == PRIOR_ZIP_SHA, 'PRIOR_PACKAGE_HASH_MISMATCH')
    report_raw = prior_report.read_bytes()
    need(sha(report_raw) == PRIOR_REPORT_SHA, 'PRIOR_REPORT_HASH_MISMATCH')
    report = json.loads(report_raw)
    need(report['stage'] == 'complete' and report['commit'] == BASE and report['push'] == 'verified'
         and report['target'] == '/Users/taivo/selqiro', 'PRIOR_REPORT_NOT_ACCEPTED')
    with zipfile.ZipFile(prior_zip) as archive:
        manifest_raw = archive.read(PRIOR_PREFIX + 'manifest.json')
        need(sha(manifest_raw) == report['package_sha256'], 'PRIOR_MANIFEST_MISMATCH')
        manifest = json.loads(manifest_raw)
        need(manifest['target_tree'] == BASE_TREE, 'PRIOR_INSTALLED_TREE_MISMATCH')
        inventory_raw = archive.read(PRIOR_PREFIX + 'accepted-inventory.json')
        need(sha(inventory_raw) == manifest['fixed_sha256']['accepted-inventory.json'], 'PRIOR_INVENTORY_MISMATCH')
        inventory = json.loads(inventory_raw)
        files = dict(inventory['files'])
        for row in manifest['payload']:
            old = files.get(row['path'])
            need(row['old_sha256'] == [old['sha256'] if old else None], 'PRIOR_PAYLOAD_BASELINE_MISMATCH')
            if row['new_sha256'] is None:
                need(old is not None, 'PRIOR_DELETION_NOT_OWNED')
                del files[row['path']]
                continue
            raw = archive.read(PRIOR_PREFIX + 'payload/' + row['path'])
            need(sha(raw) == row['new_sha256'], 'PRIOR_PAYLOAD_CHANGED')
            files[row['path']] = {'mode': '100644', 'blob': blob(raw), 'sha256': sha(raw)}
        dependency_raw = archive.read(PRIOR_PREFIX + 'accepted-dependencies.json')
        need(sha(dependency_raw) == manifest['fixed_sha256']['accepted-dependencies.json']
             and json.loads(dependency_raw) == report['installed_dependencies'], 'PRIOR_DEPENDENCIES_CHANGED')
    # The accepted Mac report binds BASE to the sealed previous target tree.
    # A checkout imported through the connector can have that exact tree without
    # the Mac-generated commit object, so local derivation reads the pinned tree.
    # The Mac runtime still requires the exact BASE commit on main.
    actual = entries(repo, BASE_TREE)
    need(actual == {name: [row['mode'], row['blob']] for name, row in files.items()}, 'ACCEPTED_FULL_BASE_TREE_MISMATCH')
    need(git(repo, 'rev-parse', BASE_TREE + '^{tree}').decode().strip() == BASE_TREE, 'BASE_TREE_MISMATCH')
    return {'format': 'selqiro-accepted-source-inventory-v1', 'commit_from_report': BASE,
        'tree_oid': BASE_TREE, 'source_count': len(files), 'files': files,
        'evidence_boundary': {'execution_report_sha256': PRIOR_REPORT_SHA,
            'previous_package_sha256': PRIOR_ZIP_SHA,
            'derivation': 'Accepted previous inventory plus its sealed installed additions, changes and deletions; exact full Git tree readback.'}}, dependency_raw


def checks_from(test_args, tap, routes):
    need(type(test_args) is list and 3 <= len(test_args) <= 128
         and test_args[:2] == ['--test', '--test-reporter=tap']
         and all(type(arg) is str and arg.startswith('tests/') and arg.endswith(('.cjs', '.mjs', '.js'))
                 for arg in test_args[2:]), 'TEST_COMMAND_SCOPE_INVALID')
    names = re.findall(r'^# Subtest: (.+)$', tap, re.M)
    verdicts = re.findall(r'^(ok|not ok) (\d+) - (.+)$', tap, re.M)
    need(names and len(set(names)) == len(names) and len(verdicts) == len(names), 'TEST_NAMES_INVALID')
    need(all(status == 'ok' and number == str(index) and label == names[index - 1]
         for index, (status, number, label) in enumerate(verdicts, 1)), 'TESTS_NOT_ALL_PASSED')
    for key, value in {'tests': len(names), 'suites': 0, 'pass': len(names), 'fail': 0,
                       'cancelled': 0, 'skipped': 0, 'todo': 0}.items():
        need(re.findall(r'^# ' + key + r' (\d+)\s*$', tap, re.M) == [str(value)], 'TEST_SUMMARY_INVALID')
    need(re.findall(r'^1\.\.(\d+)\s*$', tap, re.M) == [str(len(names))], 'TEST_PLAN_INVALID')
    need(type(routes) is dict and routes and all(type(name) is str and name.startswith('/')
         and type(value) is str for name, value in routes.items()), 'BUILD_ROUTES_INVALID')
    return {'app_tests_required': True, 'test_commands': {'profile_announcements': {
        'args': test_args, 'required_tests': names, 'all_tests': names}}, 'build_routes': sorted(routes)}


def build(repo, candidate, prior_zip, prior_report, checks, destination):
    repo, destination = repo.resolve(), destination.resolve()
    need(not destination.exists(), 'PACKAGE_OUTPUT_ALREADY_EXISTS')
    inventory, dependencies = accepted_inventory(repo, prior_zip, prior_report)
    candidate_commit = git(repo, 'rev-parse', '--verify', candidate + '^{commit}').decode().strip()
    candidate_tree = git(repo, 'rev-parse', candidate_commit + '^{tree}').decode().strip()
    before, after = entries(repo, BASE_TREE), entries(repo, candidate_commit)
    changed = sorted(name for name in set(before) | set(after) if before.get(name) != after.get(name))
    need(1 <= len(changed) <= 500, 'SOURCE_DIFF_SCOPE_INVALID')
    fixed = {'accepted-inventory.json': canonical(inventory), 'accepted-dependencies.json': dependencies,
             'local-checks.json': canonical(checks)}
    runtime = {}
    for name in MODULES:
        path = 'scripts/releases/profile_announcements/' + name + '.py'
        need(path in after, 'RUNNER_NOT_IN_CANDIDATE')
        runtime[name + '.py'] = git(repo, 'show', candidate_commit + ':' + path)
    for name in ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json'):
        path = 'supabase/releases/profile-announcements-v1/' + name
        need(path in after, 'DATABASE_RELEASE_NOT_IN_CANDIDATE')
        fixed['database/' + name] = git(repo, 'show', candidate_commit + ':' + path)
    fixed['database/cli-pin.json'] = git(repo, 'show', candidate_commit + ':scripts/diagnostics/legacy_following/cli-pin.json')
    rows, payload = [], {}
    for name in changed:
        need((name == 'next.config.ts' or name.startswith(('tests/', 'docs/', 'app/', 'src/', 'components/', 'scripts/', 'supabase/')))
             and not any(part in ('', '.', '..', '.git', 'node_modules', '.next') or part.startswith('.env')
                         for part in name.split('/')), 'PAYLOAD_PATH_OUTSIDE_RELEASE')
        need((name not in before or before[name][0] == '100644')
             and (name not in after or after[name][0] == '100644'), 'PAYLOAD_MODE_UNSUPPORTED')
        data = git(repo, 'show', candidate_commit + ':' + name) if name in after else None
        rows.append({'path': name, 'old_sha256': [inventory['files'][name]['sha256'] if name in before else None],
                     'new_sha256': sha(data) if data is not None else None, 'mode': 0o644})
        if data is not None:
            payload['payload/' + name] = data
    artifacts = {}
    for name in ('README.txt', 'reuse-provenance.json'):
        artifacts[name] = git(repo, 'show', candidate_commit + ':scripts/releases/profile_announcements/' + name)
    manifest = {'format': 'selqiro-profile-announcements-package-v1', 'target_tree': candidate_tree,
        'runtime_sha256': {name: sha(raw) for name, raw in runtime.items()},
        'fixed_sha256': {name: sha(raw) for name, raw in fixed.items()}, 'payload': rows,
        'artifacts_sha256': {name: sha(raw) for name, raw in artifacts.items()}}
    manifest_raw = canonical(manifest)
    config = {'target_tree': candidate_tree, 'source_count': inventory['source_count'],
              'payload_files': changed, 'checks': checks}
    entry = git(repo, 'show', candidate_commit + ':scripts/releases/profile_announcements/bootstrap.py').decode()
    need(entry.count("'__MANIFEST_SHA256__'") == 1 and entry.count("'__RELEASE_CONFIG__'") == 1,
         'BOOTSTRAP_TEMPLATE_INVALID')
    entry = entry.replace("'__MANIFEST_SHA256__'", repr(sha(manifest_raw))).replace("'__RELEASE_CONFIG__'", repr(config)).encode()
    files = {**runtime, **fixed, **payload, **artifacts, 'manifest.json': manifest_raw, 'uuenda.py': entry}
    for name, raw in files.items():
        if name.endswith('.py'):
            ast.parse(raw.decode(), filename=name, feature_version=(3, 9))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, raw in sorted(files.items()):
            info = zipfile.ZipInfo(PREFIX + '/' + name, date_time=(2026, 12, 12, 0, 0, 0))
            info.external_attr = (0o100644 << 16)
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, raw)
    return {'file': str(destination), 'bytes': destination.stat().st_size, 'sha256': sha(destination.read_bytes()),
        'manifest_sha256': sha(manifest_raw), 'entry_sha256': sha(entry), 'candidate_commit': candidate_commit,
        'target_tree': candidate_tree, 'payload_files': len(rows),
        'removed_files': [row['path'] for row in rows if row['new_sha256'] is None],
        'archive_files': len(files), 'mac_execution': 'not_performed'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', required=True)
    parser.add_argument('--prior-zip', required=True, type=Path)
    parser.add_argument('--prior-report', required=True, type=Path)
    parser.add_argument('--node-args', required=True, type=Path)
    parser.add_argument('--tap', required=True, type=Path)
    parser.add_argument('--routes', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    checks = checks_from(json.loads(args.node_args.read_bytes()), args.tap.read_text(), json.loads(args.routes.read_bytes()))
    print(json.dumps(build(args.repo, args.candidate, args.prior_zip, args.prior_report, checks, args.output), indent=2))


if __name__ == '__main__':
    main()
