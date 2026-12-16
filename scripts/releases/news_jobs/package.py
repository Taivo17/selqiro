#!/usr/bin/env python3
"""Seal News jobs and publisher logos with the unchanged accepted release runtime."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

BASE = '6fa50f80dd0f6ecb6221c08d3cc081eca3c189fc'
BRANCH = 'work/uudiste-logod-too-20261216'
PREFIX = 'selqiro-uudiste-logod-too-20261216'
FORMAT = 'selqiro-profile-news-release-v1'
DIRECTORY = 'scripts/releases/news_jobs/'
ACCEPTED_DIRECTORY = 'scripts/releases/profile_news/'
DATABASE = 'supabase/releases/profile-news-jobs-v1/'
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')
TEST_FILES = ('tests/news/server.test.cjs',
              'tests/news/protocol-services.test.cjs',
              'tests/news/protocol-jobs.test.cjs',
              'tests/news/client-follow-events.test.cjs',
              'tests/news/client-transport.test.cjs',
              'tests/news/client-session.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/news/client-hook.test.cjs',
              'tests/mobile-layout/header-scroll.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs')
ROUTES = ('/v2/news/page', '/api/v2/news/route', '/v2/page', '/v2/products/page',
          '/v2/services/page', '/v2/service/[id]/page', '/v2/jobs/page', '/v2/job/[id]/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '--no-replace-objects',
        '--literal-pathspecs', '-C', str(repo), '-c', 'core.hooksPath=/dev/null',
        '-c', 'core.fsmonitor=false', *args], stdin=subprocess.DEVNULL,
        capture_output=True, timeout=30, check=False)
    if result.returncode != 0:
        raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
    return result.stdout


def unique_object(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise ValueError('PACKAGE_DUPLICATE_JSON_KEY')
        value[key] = item
    return value


def build(repo, candidate, count, destination):
    repo, destination = Path(repo).resolve(), Path(destination).absolute()
    if destination.exists() or destination.is_symlink() or destination.parent.resolve() != destination.parent:
        raise ValueError('PACKAGE_OUTPUT_INVALID')
    if type(count) is not int or not 1 <= count <= 500:
        raise ValueError('PACKAGE_TEST_COUNT_INVALID')
    commit = git(repo, 'rev-parse', '--verify', '--end-of-options', candidate + '^{commit}').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}', commit):
        raise ValueError('PACKAGE_COMMIT_INVALID')
    if git(repo, 'rev-list', '--parents', '-n', '1', commit).decode().split() != [commit, BASE]:
        raise ValueError('PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED')
    tree = git(repo, 'rev-parse', '--verify', commit + '^{tree}').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}', tree):
        raise ValueError('PACKAGE_TREE_INVALID')

    def unchanged(path):
        value = git(repo, 'show', commit + ':' + path)
        if value != git(repo, 'show', BASE + ':' + path):
            raise ValueError('ACCEPTED_RUNTIME_CHANGED')
        return value

    files = {'settings.py': git(repo, 'show', commit + ':' + DIRECTORY + 'settings.py'),
             'README.txt': git(repo, 'show', commit + ':' + DIRECTORY + 'README.txt')}
    settings = {node.targets[0].id: ast.literal_eval(node.value)
                for node in ast.parse(files['settings.py']).body
                if isinstance(node, ast.Assign) and len(node.targets) == 1
                and isinstance(node.targets[0], ast.Name)}
    if any(settings.get(key) != globals()[key] for key in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT')):
        raise ValueError('PACKAGE_SETTINGS_BINDING_INVALID')
    if settings.get('TEST_FILES') != TEST_FILES or settings.get('ROUTES') != ROUTES:
        raise ValueError('PACKAGE_VERIFICATION_SCOPE_INVALID')
    for name in TEST_FILES:
        try:
            git(repo, 'cat-file', '-e', commit + ':' + name)
        except ValueError:
            raise ValueError('PACKAGE_TEST_FILE_MISSING') from None

    for name in MODULES[1:]:
        files[name + '.py'] = unchanged(ACCEPTED_DIRECTORY + name + '.py')
    for names, source, target in ((REUSED, 'scripts/releases/my_area_management/', 'runtime/'),
            (SUPERVISOR, 'scripts/releases/profile_announcements/', 'supervisor_runtime/')):
        for name in names:
            files[target + name + '.py'] = unchanged(source + name + '.py')
    entry = unchanged(ACCEPTED_DIRECTORY + 'bootstrap.py')
    if entry.count(b'@MANIFEST_SHA256@') != 1:
        raise ValueError('PACKAGE_ENTRY_TEMPLATE_INVALID')

    for name in DATABASE_FILES:
        files['database/' + name] = git(repo, 'show', commit + ':' + DATABASE + name)
    contract = json.loads(files['database/expected-contract.json'], object_pairs_hook=unique_object)
    if (type(contract) is not dict or contract.get('format') != 'selqiro-profile-news-release-contract-v1'
            or contract.get('source_base_commit') != BASE
            or any(type(contract.get(key)) is not str or not re.fullmatch('[0-9a-f]{64}', contract[key])
                   for key in ('baseline_sha256', 'installed_sha256'))):
        raise ValueError('DATABASE_CONTRACT_INVALID')
    declared = contract.get('sql_sha256')
    if type(declared) is not dict or set(declared) != {'preflight.sql', 'apply.sql', 'verify.sql'}:
        raise ValueError('DATABASE_SQL_SCOPE_INVALID')
    for name in ('preflight.sql', 'apply.sql', 'verify.sql'):
        template = files['database/' + name]
        if declared[name] != hashlib.sha256(template).hexdigest():
            raise ValueError('DATABASE_FILE_CHANGED')
        if not template or template.count(b'__RUN_NONCE__') != 1 or b'\0' in template:
            raise ValueError('DATABASE_SQL_TEMPLATE_INVALID')
        if name != 'apply.sql' and (b'READ ONLY;' not in template or not template.rstrip().endswith(b'ROLLBACK;')):
            raise ValueError('DATABASE_READ_ONLY_TEMPLATE_REQUIRED')
    if files['database/cli-pin.json'] != git(repo, 'show', BASE + ':supabase/releases/owner-content-removal-v1/cli-pin.json'):
        raise ValueError('ACCEPTED_CLI_PIN_CHANGED')

    manifest = {'format': 'selqiro-profile-news-package-v1', 'base_commit': BASE,
        'candidate_commit': commit, 'candidate_tree': tree, 'candidate_branch': BRANCH, 'test_count': count,
        'files': {name: hashlib.sha256(raw).hexdigest() for name, raw in sorted(files.items())}}
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
    digest = hashlib.sha256(raw).hexdigest()
    files.update({'manifest.json': raw, 'uuenda.py': entry.replace(b'@MANIFEST_SHA256@', digest.encode())})
    for name, value in files.items():
        if len(value) > 2 * 1024 * 1024:
            raise ValueError('PACKAGE_FILE_TOO_LARGE')
        if name.endswith('.py'):
            ast.parse(value.decode(), filename=name, feature_version=(3, 9))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, value in sorted(files.items()):
            info = zipfile.ZipInfo(PREFIX + '/' + name, date_time=(2026, 12, 16, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, value)
    return {'file': str(destination), 'bytes': destination.stat().st_size,
        'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(), 'manifest_sha256': digest,
        'candidate_commit': commit, 'candidate_tree': tree, 'test_count': count,
        'archive_files': len(files),
        'unchanged_runtime_sources': len(MODULES[1:]) + 1 + len(REUSED) + len(SUPERVISOR),
        'verification_files': len(TEST_FILES), 'route_count': len(ROUTES),
        'database_write_limit': 1, 'independent_readback_required': True,
        'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
