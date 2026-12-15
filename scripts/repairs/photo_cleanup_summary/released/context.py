"""Read-only Mac guard adapted from the accepted 7480366 diagnostic.

The platform and Git inspection functions are retained; no app/Git writes.
"""
import hashlib
import os
from pathlib import Path
import platform
import pwd
import sys

from selqiro_my_area_management_support import Stop, require, directory, regular, now, ORIGINS
from selqiro_my_area_management_cli import clean_environment, pinned_cli, project_link, PROJECT
from selqiro_profile_announcements_transport import process, require_command_cleanup

BASE = '6f10bd2e1a4e6058451f693d84cb0c373069a8fb'

def inspect_platform():
    require(sys.version_info >= (3, 9) and sys.flags.isolated and sys.dont_write_bytecode,
            'PYTHON_ISOLATED_MODE_REQUIRED')
    require(platform.system() == 'Darwin' and platform.machine().lower() == 'arm64', 'MAC_ARM64_REQUIRED')
    require(os.getuid() == os.geteuid(), 'LOCAL_ACCOUNT_MISMATCH')
    home = Path(pwd.getpwuid(os.getuid()).pw_dir)
    require(home == Path('/Users/taivo'), 'LOCAL_HOME_MISMATCH')
    directory(home)
    return home


def local_state(journal, home, target, phase, sidecar):
    directory(target)
    project_link(target)
    env = clean_environment(home, sidecar)

    def git(stage, args, maximum=16384):
        return process(journal, phase + '_' + stage,
            ['/usr/bin/git', '--no-pager', '-C', str(target), '-c', 'core.hooksPath=/dev/null',
             '-c', 'core.fsmonitor=false'] + args, target, env, timeout=15, maximum=maximum)

    root = git('root', ['rev-parse', '--show-toplevel']).decode('utf-8').strip()
    require(root == str(target), 'REPOSITORY_PATH_MISMATCH')
    branch = git('branch', ['symbolic-ref', '--quiet', 'HEAD']).decode('ascii').strip()
    head = git('head', ['rev-parse', '--verify', 'HEAD']).decode('ascii').strip()
    require(branch == 'refs/heads/main' and head == BASE, 'ACCEPTED_MAIN_REQUIRED')
    remote = git('origin', ['config', '--get-all', 'remote.origin.url']).decode('utf-8').splitlines()
    require(len(remote) == 1 and remote[0] in ORIGINS, 'REMOTE_MISMATCH')
    status = git('status', ['status', '--porcelain=v1', '-z', '--untracked-files=normal'], maximum=256 * 1024)
    # This reader preserves even an existing dirty tree. It never writes to the repository.
    return {'branch': 'main', 'head': head, 'origin_verified': True,
            'worktree_clean': not bool(status), 'status_bytes': len(status),
            'status_sha256': hashlib.sha256(status).hexdigest()}


