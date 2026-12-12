"""Guarded exact-source commit and push after fresh tests, build and source-preservation checks."""
import os
import tempfile
from selqiro_profile_announcements_support import (Stop, require, now, sha, read_regular,
    safe_path, file_hash, SUBJECT)
from selqiro_profile_announcements_git_checks import check_repository, remote_head, changes

from selqiro_profile_announcements_git_command import git
from selqiro_profile_announcements_transport import require_command_cleanup

PROCESS_FATAL = {'CLI_TERMINATION_NOT_CONFIRMED', 'CLI_PREVIOUS_TERMINATION_UNCONFIRMED',
                 'CLI_STREAM_CLOSE_FAILED', 'CLI_PROCESS_CLEANUP_ERRORS',
                 'PREVIOUS_PROCESS_CLEANUP_UNCONFIRMED',
                 'GIT_TERMINATION_NOT_CONFIRMED', 'BUILD_TERMINATION_NOT_CONFIRMED',
                 'TESTS_TERMINATION_NOT_CONFIRMED',
                 'DEPLOYMENT_PROCESS_TERMINATION_NOT_CONFIRMED'}

def apply_files(target, rows, journal, prior_guard, source_guard):
    source_guard()
    prior_guard()
    journal.data['stage'] = 'source_installing'
    journal.save()
    for row, data in rows:
        name = row['path']
        if file_hash(target, name) == row['new_sha256']:
            original = journal.data['initial_hashes'][name]
            if original is not None:
                backup = safe_path(journal.directory / 'before', name)
                require(backup.exists() and sha(read_regular(backup, 32 * 1024 * 1024)) == original,
                        'SOURCE_BACKUP_MISSING_OR_CHANGED')
            continue
        original = journal.data['initial_hashes'][name]
        require(file_hash(target, name) == original, 'SOURCE_CHANGED_DURING_APPLY')
        path = safe_path(target, name)
        prior_guard()
        if original is not None:
            backup = safe_path(journal.directory / 'before', name)
            backup.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            if backup.exists():
                require(sha(read_regular(backup)) == original, 'BACKUP_CHANGED')
            else:
                raw = read_regular(path)
                require(sha(raw) == original, 'SOURCE_CHANGED_DURING_BACKUP')
                with os.fdopen(os.open(backup, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600), 'wb') as out:
                    out.write(raw); out.flush(); os.fsync(out.fileno())
        if row['new_sha256'] is None:
            require(data is None and original is not None, 'SOURCE_DELETION_INVALID')
            require(file_hash(target, name) == original, 'SOURCE_CHANGED_DURING_DELETE')
            prior_guard()
            # The exact former file was copied to the private journal above.
            # No directory, glob, untracked path or replacement file is removed.
            path.unlink()
            directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
            try:
                os.fsync(directory)
            finally:
                os.close(directory)
            require(file_hash(target, name) is None, 'DELETED_SOURCE_REAPPEARED')
            journal.data.setdefault('installed_paths', []).append(name)
            journal.save()
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        fd, temporary = tempfile.mkstemp(prefix='.selqiro-profile-announcements-', dir=path.parent)
        try:
            with os.fdopen(fd, 'wb') as out:
                out.write(data); out.flush(); os.fsync(out.fileno())
            os.chmod(temporary, row['mode'])
            require(file_hash(target, name) == original, 'SOURCE_CHANGED_DURING_APPLY')
            prior_guard()
            os.replace(temporary, path)
            directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
            try:
                os.fsync(directory)
            finally:
                os.close(directory)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)
        require(file_hash(target, name) == row['new_sha256'], 'INSTALLED_SOURCE_CHANGED')
        journal.data.setdefault('installed_paths', []).append(name)
        journal.save()
    source_guard()

def stage_commit(target, env, rows, guards, journal, previous, prior_guard):
    from selqiro_profile_announcements_local_checks import require_local_verification
    require(journal.data.get('publish_requested') is True
            and journal.data.get('database') == 'verified', 'DATABASE_READBACK_REQUIRED_BEFORE_COMMIT')
    require_local_verification(journal, target, env)
    prior_guard()
    require(check_repository(target, env, rows, guards, journal, previous) == 'applied', 'SOURCE_NOT_READY_TO_COMMIT')
    require(not journal.data.get('commit_intent'), 'COMMIT_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
    paths = [r['path'] for r, _ in rows]
    journal.data.update(stage='staging', stage_intent=True)
    journal.save()
    prior_guard()
    git(journal, target, env, 'add', '--', *paths)
    require(check_repository(target, env, rows, guards, journal, previous) == 'applied', 'STAGED_FULL_INDEX_NOT_VERIFIED')
    dirty, staged = changes(target, env, journal)
    require(dirty == set(paths) and staged == set(paths), 'STAGED_SCOPE_MISMATCH')
    for row, _ in rows:
        if row['new_sha256'] is not None:
            require(sha(git(journal, target, env, 'show', ':' + row['path'], binary=True)) == row['new_sha256'], 'STAGED_BYTES_CHANGED')
    entries = git(journal, target, env, 'ls-files', '--stage', '-z', '--', *paths).split('\0')
    require(all(e.startswith('100644 ') for e in entries if e), 'STAGED_MODES_CHANGED')
    journal.data.update(stage='committing', commit_intent=True)
    journal.save()
    prior_guard()
    require(check_repository(target, env, rows, guards, journal, previous) == 'applied', 'SOURCE_CHANGED_BEFORE_COMMIT')
    git(journal, target, env, 'commit', '-m', SUBJECT, timeout=120)
    require(check_repository(target, env, rows, guards, journal, previous) == 'committed', 'COMMIT_NOT_VERIFIED')

def publish_commit(target, env, rows, guards, journal, previous, prior_guard):
    from selqiro_profile_announcements_local_checks import require_local_verification
    require(journal.data.get('publish_requested') is True
            and journal.data.get('database') == 'verified', 'DATABASE_READBACK_REQUIRED_BEFORE_PUSH')
    require_local_verification(journal, target, env)
    prior_guard()
    require(check_repository(target, env, rows, guards, journal, previous) == 'committed', 'COMMIT_NOT_READY')
    head = journal.data['commit']
    if remote_head(target, env, journal) == head:
        journal.data.update(stage='source_published', push='verified', source_published_at_utc=now(), vercel='READY_NOT_CHECKED')
        journal.save()
        return
    require(journal.data.get('push') != 'verified', 'REMOTE_CHANGED_AFTER_VERIFIED_PUSH')
    require(journal.data.get('push') != 'attempted', 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
    require(remote_head(target, env, journal) == journal.data['base'], 'REMOTE_CHANGED_BEFORE_PUSH')
    journal.data.update(stage='pushing', push='attempted')
    journal.save()
    prior_guard()
    require(check_repository(target, env, rows, guards, journal, previous) == 'committed', 'SOURCE_CHANGED_BEFORE_PUSH')
    try:
        git(journal, target, env, 'push', '--porcelain', '--no-follow-tags', 'origin', head + ':refs/heads/main', timeout=180)
    except Stop as error:
        journal.data['push_command_error'] = str(error)
        journal.save()
        require_command_cleanup(journal)
        if str(error) in PROCESS_FATAL:
            raise
    require(remote_head(target, env, journal) == head, 'PUSH_NOT_CONFIRMED')
    journal.data.update(stage='source_published', push='verified', source_published_at_utc=now(), vercel='READY_NOT_CHECKED')
    journal.save()
