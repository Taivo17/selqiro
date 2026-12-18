#!/usr/bin/env python3
"""Seal featured management with the accepted guards and display-only text changes."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

BASE = 'f60de21fc14d504c861c144edb7857a81dbe6174'
BRANCH = 'work/esiletostmine-minu-alas-20261218'
PREFIX = 'selqiro-esiletostmine-minu-alas-20261218'
FORMAT = 'selqiro-profile-news-release-v1'
DIRECTORY = 'scripts/releases/featured_management/'
ACCEPTED_DIRECTORY = 'scripts/releases/profile_news/'
DATABASE = 'supabase/releases/featured-management-v1/'
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')
TEST_FILES = ('tests/featured-discovery-v1/frontend.test.cjs',
              'tests/featured-discovery/return.test.cjs',
              'tests/featured-discovery/read-scope.test.cjs',
              'tests/discovery-location-v1/frontend.test.cjs',
              'tests/discovery-location-v1/frontend-hooks.test.cjs',
              'tests/job-search-purpose.test.cjs',
              'tests/direct-discovery/entry.test.cjs',
              'tests/featured-management/server.test.cjs',
              'tests/featured-management-ui/frontend.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/listing/[id]/page', '/v2/horse-offer/[id]/page',
          '/v2/service/[id]/page', '/v2/job/[id]/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page',
          '/api/v2/featured-management/[action]/route')

# These exact literals are presentation only. The source must first match the
# accepted base byte-for-byte; the inverse adaptation must restore its full AST.
# No protocol names, imports, guards, calls, journal keys or SQL are adapted.
DISPLAY_TEXT = {
    'workflow': (
        ('Paigaldan aktiivse profiili Uudiste vaate…',
         'Paigaldan lihtsa esiletõstmise Minu alas…'),
        ('VALMIS: Uudiste kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.',
         'VALMIS: esiletõstmise kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.'),
        ('Verceli Ready / Production ja Uudiste tegelik kasutus kinnitatakse selle commit’i järel.',
         'Verceli Ready / Production ja Minu ala esiletõstmise tegelik kasutus kinnitatakse selle commit’i järel.'),
    ),
    'database': (
        ('Kontrollin Uudiste andmebaasiosa lähteolukorda…',
         'Kontrollin esiletõstmise andmebaasiosa lähteolukorda…'),
        ('Paigaldan Uudiste andmebaasiosa…',
         'Paigaldan esiletõstmise andmebaasiosa…'),
        ('Kinnitan Uudiste andmebaasiosa eraldi ainult lugemise päringuga…',
         'Kinnitan esiletõstmise andmebaasiosa eraldi ainult lugemise päringuga…'),
    ),
    'verification': (
        ('Kontrollin Uudiste vaadet ja aktiivse profiili sisu…',
         'Kontrollin Minu ala esiletõstmist, otsingut ja lehtede vahel liikumist…'),
    ),
}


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


def adapt_display_text(module, raw):
    """Change only seven known display literals; fail closed if the source differs."""
    changes = DISPLAY_TEXT.get(module, ())
    if not changes:
        return raw
    original = ast.parse(raw.decode('utf-8'))
    result = raw
    for before, after in changes:
        before_raw, after_raw = repr(before).encode('utf-8'), repr(after).encode('utf-8')
        literals = [node for node in ast.walk(original)
                    if isinstance(node, ast.Constant) and node.value == before]
        if len(literals) != 1 or result.count(before_raw) != 1 or after_raw in raw:
            raise ValueError('PACKAGE_DISPLAY_TEXT_SOURCE_INVALID')
        result = result.replace(before_raw, after_raw)
    restored = ast.parse(result.decode('utf-8'))
    inverse = {after: before for before, after in changes}
    for node in ast.walk(restored):
        if isinstance(node, ast.Constant) and type(node.value) is str and node.value in inverse:
            node.value = inverse[node.value]
    if ast.dump(restored, include_attributes=False) != ast.dump(original, include_attributes=False):
        raise ValueError('PACKAGE_DISPLAY_TEXT_CHANGED_LOGIC')
    return result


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
        files[name + '.py'] = adapt_display_text(name, unchanged(ACCEPTED_DIRECTORY + name + '.py'))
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
            info = zipfile.ZipInfo(PREFIX + '/' + name, date_time=(2026, 12, 18, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, value)
    verified = len(MODULES[1:]) + 1 + len(REUSED) + len(SUPERVISOR)
    return {'file': str(destination), 'bytes': destination.stat().st_size,
        'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(), 'manifest_sha256': digest,
        'candidate_commit': commit, 'candidate_tree': tree, 'test_count': count,
        'archive_files': len(files), 'verified_accepted_runtime_sources': verified,
        'unchanged_runtime_sources': verified - len(DISPLAY_TEXT),
        'display_only_runtime_sources': len(DISPLAY_TEXT),
        'display_only_string_changes': sum(len(changes) for changes in DISPLAY_TEXT.values()),
        'verification_files': len(TEST_FILES), 'route_count': len(ROUTES),
        'database_write_limit': 1, 'independent_readback_required': True,
        'test_activation': 'not_performed', 'paid_activation': 'closed',
        'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
