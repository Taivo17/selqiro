#!/usr/bin/env python3
"""Seal the News strip fix using the unchanged, accepted mobile packager/runtime."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import types

BASE = 'e5c45c870483dd6808df5437da87c56cdcce1d7c'
BRANCH = 'work/uudiste-kerimine-20261215'
PREFIX = 'selqiro-uudiste-kerimine-20261215'
DIRECTORY = 'scripts/releases/news_mobile_strip/'
ACCEPTED_DIRECTORY = 'scripts/releases/mobile_layout/'
MOBILE_RUNTIME = ('bootstrap', 'journal', 'verification', 'workflow')
TEST_FILES = ('tests/mobile-layout/header-scroll.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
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


def build(repo, candidate, count, destination):
    repo = Path(repo).resolve()
    commit = git(repo, 'rev-parse', '--verify', '--end-of-options', candidate + '^{commit}').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}', commit):
        raise ValueError('PACKAGE_COMMIT_INVALID')

    def unchanged(path):
        value = git(repo, 'show', commit + ':' + path)
        if value != git(repo, 'show', BASE + ':' + path):
            raise ValueError('ACCEPTED_MOBILE_SOURCE_CHANGED')
        return value

    # Verify the existing sealer before loading it. Only explicit constants and
    # four payload read paths change; its sealing, parent and runtime guards do not.
    packager_path = ACCEPTED_DIRECTORY + 'package.py'
    source = unchanged(packager_path)
    accepted = types.ModuleType('selqiro_news_mobile_strip_package_core')
    accepted.__file__ = str(repo / packager_path)
    exec(compile(source, accepted.__file__, 'exec'), accepted.__dict__)
    for name in ('BASE', 'BRANCH', 'PREFIX', 'DIRECTORY', 'TEST_FILES', 'ROUTES'):
        setattr(accepted, name, globals()[name])
    mobile_sources = {name + '.py': unchanged(ACCEPTED_DIRECTORY + name + '.py')
                      for name in MOBILE_RUNTIME}

    def source_read(target, *args):
        if len(args) == 2 and args[0] == 'show':
            prefix = commit + ':' + DIRECTORY
            if args[1].startswith(prefix):
                filename = args[1][len(prefix):]
                if filename in mobile_sources:
                    return mobile_sources[filename]
        return git(target, *args)

    accepted.git = source_read
    proof = accepted.build(repo, commit, count, destination)
    proof.update(unchanged_runtime_sources=proof['unchanged_runtime_sources'] + len(MOBILE_RUNTIME),
                 accepted_mobile_base=BASE,
                 accepted_packager_sha256=hashlib.sha256(source).hexdigest(),
                 accepted_mobile_runtime_sha256={name: hashlib.sha256(raw).hexdigest()
                                                for name, raw in sorted(mobile_sources.items())})
    return proof


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
