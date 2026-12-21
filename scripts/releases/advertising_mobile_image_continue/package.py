#!/usr/bin/env python3
"""Seal one exact child commit and the immutable handoff-stop continuation."""
import argparse
import ast
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('selqiro_mobile_image_continue_seal_settings', HERE / 'settings.py')
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
DIRECTORY = 'scripts/releases/advertising_mobile_image_continue/'
DATABASE = 'supabase/releases/advertising-mobile-image-v1/'
OWN = ('settings', 'prior', 'source', 'workflow')
ACCEPTED = ('journal', 'verification', 'database_protocol', 'database')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def require(condition, code):
    if not condition:
        raise ValueError(code)


def unique(pairs):
    value = {}
    for key, item in pairs:
        require(key not in value, 'PACKAGE_DUPLICATE_JSON_KEY')
        value[key] = item
    return value


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '--no-replace-objects',
        '--literal-pathspecs', '-C', str(repo), '-c', 'core.hooksPath=/dev/null',
        '-c', 'core.fsmonitor=false', *args], stdin=subprocess.DEVNULL,
        capture_output=True, timeout=30, check=False)
    require(result.returncode == 0, 'PACKAGE_READ_ONLY_GIT_FAILED')
    return result.stdout


def delta(repo, commit):
    raw = git(repo, 'diff-tree', '--no-commit-id', '--raw', '--no-renames',
              '--abbrev=40', '-r', '-z', S.BASE, commit)
    parts, rows = raw.split(b'\0'), []
    require(parts[-1] == b'' and (len(parts) - 1) % 2 == 0, 'RECOVERY_DIFF_INVALID')
    for offset in range(0, len(parts) - 1, 2):
        fields = parts[offset].decode('ascii').split()
        require(len(fields) == 5 and fields[0].startswith(':') and fields[4] in ('A', 'M'),
                'RECOVERY_DIFF_KIND_REFUSED')
        old_mode, new_mode, old_blob, new_blob, status = fields
        name = parts[offset + 1].decode('utf-8')
        require(name in S.ALLOWED_DELTA and new_mode == '100644'
                and (status == 'A' or old_mode == ':100644'), 'UNREVIEWED_RECOVERY_PATH')
        new = git(repo, 'show', commit + ':' + name)
        old = None if status == 'A' else git(repo, 'show', S.BASE + ':' + name)
        rows.append({'path': name, 'old_mode': None if old is None else old_mode[1:],
            'new_mode': new_mode, 'old_blob': None if old is None else old_blob,
            'new_blob': new_blob, 'old_sha256': None if old is None else sha(old),
            'new_sha256': sha(new)})
    rows.sort(key=lambda row: row['path'])
    names = [row['path'] for row in rows]
    require(names and len(names) == len(set(names)) and S.REQUIRED_CORRECTION <= set(names),
            'RECOVERY_HANDOFF_CORRECTION_REQUIRED')
    return rows


def verify_handoff(repo, commit):
    """Render committed state with the unchanged accepted checker, without writes."""
    path = 'scripts/continuity/render_current_handoff.py'
    renderer = git(repo, 'show', commit + ':' + path)
    require(renderer == git(repo, 'show', S.BASE + ':' + path),
            'ACCEPTED_HANDOFF_RENDERER_CHANGED')
    namespace = {'__name__': 'selqiro_mobile_image_continue_handoff', '__file__': path}
    exec(compile(renderer, path, 'exec'), namespace)
    try:
        state = json.loads(git(repo, 'show', commit + ':' + namespace['STATE']),
                           object_pairs_hook=unique)
        expected = namespace['render'](state).encode('utf-8')
    except (ValueError, KeyError, TypeError, UnicodeError):
        raise ValueError('PACKAGE_HANDOFF_STATE_INVALID') from None
    require(git(repo, 'show', commit + ':' + namespace['TARGET']) == expected,
            'PACKAGE_HANDOFF_RENDER_CHANGED')
    return {'state_sha256': sha(git(repo, 'show', commit + ':' + namespace['STATE'])),
            'handoff_sha256': sha(expected), 'renderer_sha256': sha(renderer)}


def build(repo, candidate, report, destination):
    repo, destination = Path(repo).resolve(), Path(destination).absolute()
    require(not destination.exists() and not destination.is_symlink()
            and destination.parent.resolve() == destination.parent, 'PACKAGE_OUTPUT_INVALID')
    report_path = Path(report)
    require(report_path.is_file() and not report_path.is_symlink()
            and report_path.stat().st_size == S.ORIGINAL_BYTES, 'EXACT_ORIGINAL_REPORT_REQUIRED')
    raw_report = report_path.read_bytes()
    require(sha(raw_report) == S.ORIGINAL_REPORT, 'ORIGINAL_REPORT_CHANGED')
    prior = json.loads(raw_report, object_pairs_hook=unique)
    require(prior.get('stage') == 'handoff' and prior.get('last_stop') == 'CLI_EXECUTION_FAILED'
            and prior.get('database') == 'not_run' and prior.get('database_requests') == []
            and prior.get('database_apply_count') == 0 and prior.get('push_attempted') is False
            and prior.get('push') == 'not_run' and prior.get('build_attempted') is None
            and prior.get('build_outputs') is None and set(prior.get('checks', {})) == {'tests'},
            'ORIGINAL_STOP_STATE_CHANGED')
    original_manifest = prior['manifest']
    original_raw = json.dumps(original_manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
    require(sha(original_raw) == S.ORIGINAL_MANIFEST, 'ORIGINAL_MANIFEST_CHANGED')
    require(original_manifest['candidate_commit'] == S.BASE
            and original_manifest['candidate_tree'] == S.BASE_TREE
            and original_manifest['base_commit'] == S.REMOTE_BASE
            and original_manifest['test_count'] == S.TEST_COUNT, 'ORIGINAL_LINEAGE_CHANGED')
    commit = git(repo, 'rev-parse', '--verify', '--end-of-options', candidate + '^{commit}').decode().strip()
    require(re.fullmatch('[0-9a-f]{40}', commit), 'PACKAGE_COMMIT_INVALID')
    require(git(repo, 'rev-list', '--parents', '-n', '1', commit).decode().split() == [commit, S.BASE]
            and git(repo, 'rev-list', '--parents', '-n', '1', S.BASE).decode().split() == [S.BASE, S.REMOTE_BASE],
            'PACKAGE_EXACT_TWO_COMMIT_LINEAGE_REQUIRED')
    require(git(repo, 'rev-parse', '--verify', S.BASE + '^{tree}').decode().strip() == S.BASE_TREE,
            'ORIGINAL_TREE_CHANGED')
    tree = git(repo, 'rev-parse', '--verify', commit + '^{tree}').decode().strip()
    require(re.fullmatch('[0-9a-f]{40}', tree), 'PACKAGE_TREE_INVALID')
    inventory = delta(repo, commit)
    handoff = verify_handoff(repo, commit)

    def unchanged(path):
        raw = git(repo, 'show', commit + ':' + path)
        require(raw == git(repo, 'show', S.BASE + ':' + path), 'ACCEPTED_RUNTIME_CHANGED')
        return raw

    # The previously accepted sealer's exact display-only adapter reconstructs
    # the same database/verification bytes already pinned in the original ZIP.
    old_sealer_path = 'scripts/releases/advertising_server/package.py'
    old_sealer = unchanged(old_sealer_path)
    namespace = {'__name__': 'selqiro_mobile_image_continue_old_sealer'}
    exec(compile(old_sealer, old_sealer_path, 'exec'), namespace)
    adapter_path = 'scripts/releases/advertising_mobile_image/package.py'
    adapter = unchanged(adapter_path)
    adapter_namespace = {'__name__': 'selqiro_mobile_image_continue_old_adapter',
                         '__file__': adapter_path}
    exec(compile(adapter, adapter_path, 'exec'), adapter_namespace)
    namespace['DISPLAY_TEXT'] = adapter_namespace['DISPLAY_TEXT']
    require(adapter_namespace['BASE'] == S.REMOTE_BASE
            and adapter_namespace['PREFIX'] == S.ORIGINAL_PREFIX
            and adapter_namespace['TEST_FILES'] == S.TEST_FILES
            and adapter_namespace['ROUTES'] == S.ROUTES,
            'ORIGINAL_VERIFICATION_SCOPE_CHANGED')
    files = {name + '.py': git(repo, 'show', commit + ':' + DIRECTORY + name + '.py') for name in OWN}
    require(files['settings.py'] == (HERE / 'settings.py').read_bytes(), 'PACKAGE_SETTINGS_CHANGED')
    files['README.txt'] = git(repo, 'show', commit + ':' + DIRECTORY + 'README.txt')
    files['original-manifest.json'] = original_raw
    # Check the original settings and all seven display adaptations, including
    # the original workflow whose implementation is replaced by this wrapper.
    original_settings = unchanged('scripts/releases/advertising_mobile_image/settings.py')
    require(sha(original_settings) == original_manifest['files']['settings.py'],
            'ORIGINAL_SETTINGS_CHANGED')
    original_workflow = namespace['adapt_display_text'](
        'workflow', unchanged('scripts/releases/profile_news/workflow.py'))
    require(sha(original_workflow) == original_manifest['files']['workflow.py'],
            'ORIGINAL_ACCEPTED_RUNTIME_CHANGED')
    for name in ACCEPTED:
        raw = namespace['adapt_display_text'](name, unchanged('scripts/releases/profile_news/' + name + '.py'))
        require(sha(raw) == original_manifest['files'][name + '.py'], 'ORIGINAL_ACCEPTED_RUNTIME_CHANGED')
        files['accepted/' + name + '.py'] = raw
    for names, source, target in ((REUSED, 'scripts/releases/my_area_management/', 'runtime/'),
            (SUPERVISOR, 'scripts/releases/profile_announcements/', 'supervisor_runtime/')):
        for name in names:
            raw = unchanged(source + name + '.py')
            require(sha(raw) == original_manifest['files'][target + name + '.py'],
                    'ORIGINAL_ACCEPTED_RUNTIME_CHANGED')
            files[target + name + '.py'] = raw
    original_entry = unchanged('scripts/releases/profile_news/bootstrap.py')
    require(original_entry.count(b'@MANIFEST_SHA256@') == 1, 'ORIGINAL_ENTRY_TEMPLATE_INVALID')
    original_entry = original_entry.replace(b'@MANIFEST_SHA256@', S.ORIGINAL_MANIFEST.encode())
    for name in S.TEST_FILES:
        unchanged(name)
    for name in DATABASE_FILES:
        raw = unchanged(DATABASE + name)
        require(sha(raw) == original_manifest['files']['database/' + name],
                'ORIGINAL_DATABASE_RELEASE_CHANGED')
        files['database/' + name] = raw
    contract = json.loads(files['database/expected-contract.json'], object_pairs_hook=unique)
    require(type(contract) is dict and contract.get('format') == 'selqiro-profile-news-release-contract-v1'
            and contract.get('source_base_commit') == S.REMOTE_BASE
            and all(type(contract.get(key)) is str and re.fullmatch('[0-9a-f]{64}', contract[key])
                    for key in ('baseline_sha256', 'installed_sha256')), 'DATABASE_CONTRACT_INVALID')
    declared = contract.get('sql_sha256')
    require(type(declared) is dict and set(declared) == {'preflight.sql', 'apply.sql', 'verify.sql'},
            'DATABASE_SQL_SCOPE_INVALID')
    for name in ('preflight.sql', 'apply.sql', 'verify.sql'):
        raw = files['database/' + name]
        require(declared[name] == sha(raw), 'DATABASE_FILE_CHANGED')
        require(raw and raw.count(b'__RUN_NONCE__') == 1 and b'\0' not in raw,
                'DATABASE_SQL_TEMPLATE_INVALID')
        require(name == 'apply.sql' or (b'READ ONLY;' in raw and raw.rstrip().endswith(b'ROLLBACK;')),
                'DATABASE_READ_ONLY_TEMPLATE_REQUIRED')
    require(sha(files['database/cli-pin.json']) == original_manifest['files']['database/cli-pin.json'],
            'ACCEPTED_CLI_PIN_CHANGED')
    entry = git(repo, 'show', commit + ':' + DIRECTORY + 'bootstrap.py')
    require(entry.count(b'@MANIFEST_SHA256@') == 1, 'PACKAGE_ENTRY_TEMPLATE_INVALID')
    manifest = {'format': 'selqiro-advertising-mobile-image-continuation-package-v1',
        'base_commit': S.BASE, 'remote_base_commit': S.REMOTE_BASE,
        'candidate_commit': commit, 'candidate_tree': tree, 'candidate_branch': S.BRANCH,
        'test_count': S.TEST_COUNT, 'original_manifest_sha256': S.ORIGINAL_MANIFEST,
        'original_report_sha256': S.ORIGINAL_REPORT, 'original_report_bytes': S.ORIGINAL_BYTES,
        'original_entry_sha256': sha(original_entry), 'delta': inventory,
        'files': {name: sha(raw) for name, raw in sorted(files.items())}}
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
    digest = sha(raw)
    files.update({'manifest.json': raw, 'jatka.py': entry.replace(b'@MANIFEST_SHA256@', digest.encode())})
    for name, value in files.items():
        require(len(value) <= 2 * 1024 * 1024, 'PACKAGE_FILE_TOO_LARGE')
        if name.endswith('.py'):
            ast.parse(value.decode(), filename=name, feature_version=(3, 9))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, value in sorted(files.items()):
            info = zipfile.ZipInfo(S.PREFIX + '/' + name, date_time=(2026, 12, 21, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, value)
    return {'file': str(destination), 'bytes': destination.stat().st_size,
        'sha256': sha(destination.read_bytes()), 'manifest_sha256': digest,
        'candidate_commit': commit, 'candidate_tree': tree, 'base_commit': S.BASE,
        'remote_base_commit': S.REMOTE_BASE, 'delta_paths': len(inventory), 'archive_files': len(files),
        'original_report_sha256': S.ORIGINAL_REPORT, 'original_journal_writes': 0,
        'verified_original_runtime_sources': len(ACCEPTED) + len(REUSED) + len(SUPERVISOR),
        'original_display_string_changes_verified': sum(len(rows) for rows in namespace['DISPLAY_TEXT'].values()),
        'original_database_files_unchanged': len(DATABASE_FILES), 'committed_handoff': handoff,
        'new_candidate_tests': S.TEST_COUNT, 'new_candidate_build_limit': 1,
        'database_write_limit': 1, 'independent_readback_required': True,
        'release_scope': 'advertising_optional_mobile_image_handoff_continuation',
        'public_activation': 'closed', 'paid_activation': 'closed', 'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--prior-report', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.prior_report, args.output), indent=2))
