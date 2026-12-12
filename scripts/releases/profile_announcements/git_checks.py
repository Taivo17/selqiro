"""Fresh complete index, source, commit scope and approved remote checks."""
import re
import stat
from pathlib import Path
from selqiro_profile_announcements_support import (Stop, require, sha, no_symlinks, read_regular, safe_path,
    file_hash, paths_from, blob_id, ORIGINS, BASE_INDEX_ENTRIES, SUBJECT)

from selqiro_profile_announcements_git_command import git

def changes(target, env, journal):
    unstaged = paths_from(git(journal, target, env, 'diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z'))
    staged = paths_from(git(journal, target, env, 'diff', '--cached', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z'))
    untracked = paths_from(git(journal, target, env, 'ls-files', '--others', '--exclude-standard', '-z'))
    return unstaged | staged | untracked, staged

def remote_head(target, env, journal):
    for mode in ([], ['--push']):
        values = git(journal, target, env, 'remote', 'get-url', *mode, '--all', 'origin').splitlines()
        require(len(values) == 1 and values[0] in ORIGINS, 'ORIGIN_MISMATCH')
    require(git(journal, target, env, 'config', '--bool', '--get', 'remote.origin.mirror', ok=(0, 1)) != 'true', 'MIRROR_REMOTE_REFUSED')
    output = git(journal, target, env, 'ls-remote', '--refs', 'origin', 'refs/heads/main').splitlines()
    require(len(output) == 1, 'REMOTE_MAIN_INVALID')
    parts = output[0].split()
    require(len(parts) == 2 and re.fullmatch('[0-9a-f]{40}', parts[0])
            and parts[1] == 'refs/heads/main', 'REMOTE_MAIN_INVALID')
    return parts[0]

def reject_source(journal, code, path, phase, expected, actual, head):
    # Paths and hashes are sufficient to diagnose a stopped source check. Never
    # export source contents, environment variables, Git stderr or credentials.
    journal.data['source_check_failure'] = {
        'path': path, 'phase': phase, 'expected_sha256': expected,
        'actual_sha256': actual, 'observed_head': head,
    }
    journal.save()
    raise Stop(code)

def full_index(target, env, journal):
    """Observe the actual complete index, including linked-worktree indexes.

    Commands do not refresh or rewrite it. Preserve its raw-byte SHA separately
    from entries so an unrelated index rewrite is noticed before the next write.
    """
    name = Path(git(journal, target, env, 'rev-parse', '--git-path', 'index'))
    location = name if name.is_absolute() else target / name
    no_symlinks(location.absolute())
    before = sha(read_regular(location, 32 * 1024 * 1024))
    raw = git(journal, target, env, 'ls-files', '--stage', '-z', binary=True)
    flags = git(journal, target, env, 'ls-files', '-v', '-z', binary=True)
    entries = {}
    for item in raw.split(b'\0'):
        if not item:
            continue
        info, path = item.split(b'\t', 1)
        mode, oid, stage = info.decode('ascii').split()
        require(stage == '0' and re.fullmatch('[0-9a-f]{40}', oid), 'UNMERGED_OR_UNSUPPORTED_INDEX')
        name = path.decode('utf-8', errors='surrogateescape')
        require(name not in entries, 'DUPLICATE_INDEX_PATH')
        entries[name] = [mode, oid]
    require(0 < len(entries) <= 20000, 'FULL_INDEX_SIZE_INVALID')
    # These flags can hide a dirty worktree from ordinary diff/status output.
    require(all(item[:1] == b'H' for item in flags.split(b'\0') if item), 'HIDDEN_WORKTREE_FLAGS_PRESERVED')
    after = sha(read_regular(location, 32 * 1024 * 1024))
    require(before == after, 'INDEX_CHANGED_DURING_READ')
    return {'sha256': after, 'entries_sha256': sha(raw), 'entries': entries}

def head_entries(target, env, head, journal):
    result = {}
    raw = git(journal, target, env, 'ls-tree', '-r', '-z', '--full-tree', head, binary=True)
    for item in raw.split(b'\0'):
        if not item:
            continue
        info, name = item.split(b'\t', 1)
        mode, kind, oid = info.decode('ascii').split()
        require(kind == 'blob' and mode in ('100644', '100755'), 'UNSUPPORTED_TREE_ENTRY')
        result[name.decode('utf-8', errors='surrogateescape')] = [mode, oid]
    return result

def expected_index(journal, rows):
    result = dict(journal.data['initial_index']['entries'])
    for row, data in rows:
        if row['new_sha256'] is None:
            result.pop(row['path'], None)
        else:
            result[row['path']] = ['100644', blob_id(data)]
    return result

def check_repository(target, env, rows, guards, journal, previous):
    journal.data.pop('source_check_failure', None)
    require(target.is_dir() and not target.is_symlink(), 'EXISTING_REPOSITORY_REQUIRED')
    no_symlinks(target.absolute())
    require(git(journal, target, env, 'rev-parse', '--show-toplevel') == str(target), 'REPOSITORY_ROOT_MISMATCH')
    require(git(journal, target, env, 'symbolic-ref', '--short', 'HEAD') == 'main', 'MAIN_REQUIRED')
    for marker in ('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer'):
        path = Path(git(journal, target, env, 'rev-parse', '--git-path', marker))
        require(not (path if path.is_absolute() else target / path).exists(), 'GIT_OPERATION_IN_PROGRESS')
    no_symlinks(target.absolute())
    require(git(journal, target, env, 'rev-parse', '--show-object-format') == 'sha1', 'SHA1_REPOSITORY_REQUIRED')
    accepted = git(journal, target, env, 'rev-parse', '--verify', previous['commit'] + '^{commit}')
    git(journal, target, env, 'merge-base', '--is-ancestor', accepted, 'HEAD')
    head = git(journal, target, env, 'rev-parse', 'HEAD')
    index = full_index(target, env, journal)
    tree = head_entries(target, env, head, journal)
    for name, digest in guards.items():
        actual = file_hash(target, name)
        if actual != digest:
            reject_source(journal, 'SOURCE_GUARD_CHANGED', name, 'working_tree_guard', digest, actual, head)
        data = read_regular(safe_path(target, name))
        entry = tree.get(name)
        working_mode = '100755' if safe_path(target, name).stat().st_mode & 0o111 else '100644'
        require(entry is not None and entry[0] in ('100644', '100755')
                and entry[0] == working_mode and entry[1] == blob_id(data) and index['entries'].get(name) == entry,
                'COMMITTED_SOURCE_GUARD_CHANGED')
    current = {row['path']: file_hash(target, row['path']) for row, _ in rows}
    patch_paths = set(current)
    require(set(previous['tree']) <= set(guards) | patch_paths
            and set(guards) <= set(previous['tree']), 'BASE_SOURCE_COVERAGE_MISMATCH')
    dirty, staged = changes(target, env, journal)
    base = journal.data.get('base')
    if base is None:
        require(head == previous['commit'], 'EXACT_PREVIOUS_RELEASE_COMMIT_REQUIRED')
        require(len(tree) == BASE_INDEX_ENTRIES and tree == previous['tree'], 'BASE_COMPLETE_TREE_MISMATCH')
        require(not dirty, 'UNCOMMITTED_WORK_PRESERVED')
        require(index['entries'] == tree, 'INITIAL_INDEX_DIFFERS_FROM_HEAD')
        for row, _ in rows:
            if current[row['path']] not in row['old_sha256']:
                reject_source(journal, 'SOURCE_BASELINE_MISMATCH', row['path'], 'payload_baseline',
                              row['old_sha256'], current[row['path']], head)
            entry = tree.get(row['path'])
            if current[row['path']] is None:
                require(entry is None, 'COMMITTED_SOURCE_BASELINE_MISMATCH')
            else:
                require(entry == ['100644', blob_id(read_regular(safe_path(target, row['path'])))],
                        'COMMITTED_SOURCE_BASELINE_MISMATCH')
                require(not safe_path(target, row['path']).stat().st_mode & 0o111,
                        'SOURCE_BASELINE_MODE_CHANGED')
        require(remote_head(target, env, journal) == head, 'REMOTE_MAIN_CHANGED')
        require(full_index(target, env, journal) == index and git(journal, target, env, 'rev-parse', 'HEAD') == head,
                'REPOSITORY_CHANGED_DURING_PREFLIGHT')
        journal.data.update(base=head, initial_hashes=current, initial_index=index, stage='baseline_verified')
        journal.save()
        return 'before'
    require(base == previous['commit'], 'JOURNAL_BASE_MISMATCH')
    require(set(journal.data.get('initial_hashes', {})) == patch_paths, 'JOURNAL_SCOPE_INVALID')
    initial = journal.data.get('initial_index')
    require(type(initial) is dict and initial.get('entries') == previous['tree'], 'JOURNAL_INDEX_INVALID')
    expected = expected_index(journal, rows)
    if head != base:
        require(journal.data.get('commit_intent') is True, 'HEAD_CHANGED')
        require(git(journal, target, env, 'rev-list', '--parents', '-n', '1', head).split() == [head, base], 'COMMIT_PARENT_MISMATCH')
        require(git(journal, target, env, 'show', '-s', '--format=%s', head) == SUBJECT, 'COMMIT_SUBJECT_MISMATCH')
        committed = paths_from(git(journal, target, env, 'diff-tree', '--no-commit-id', '--name-only', '--no-renames', '-r', '-z', head))
        require(committed == patch_paths and not dirty, 'COMMIT_SCOPE_MISMATCH')
        require(all(current[r['path']] == r['new_sha256'] for r, _ in rows), 'COMMITTED_FILES_CHANGED')
        require(tree == expected and index['entries'] == expected, 'COMMITTED_FULL_INDEX_CHANGED')
        prior_index = journal.data.get('committed_index_sha256')
        require(prior_index is None or prior_index == index['sha256'], 'COMMITTED_INDEX_BYTES_CHANGED')
        journal.data['commit'] = head
        journal.data['committed_index_sha256'] = index['sha256']
        journal.save()
        require(remote_head(target, env, journal) in (base, head), 'REMOTE_MAIN_CHANGED')
        return 'committed'
    require(tree == initial['entries'], 'BASE_TREE_CHANGED')
    require(dirty <= patch_paths, 'UNRELATED_WORK_PRESERVED')
    if journal.data.get('stage_intent'):
        require(index['entries'] in (initial['entries'], expected), 'UNRELATED_INDEX_CHANGED')
        if index['entries'] == expected:
            observed = journal.data.get('staged_index_sha256')
            require(observed is None or observed == index['sha256'], 'STAGED_INDEX_BYTES_CHANGED')
            journal.data['staged_index_sha256'] = index['sha256']
            journal.save()
        else:
            require(index['sha256'] == initial['sha256'], 'INDEX_BYTES_CHANGED')
    else:
        require(index == initial, 'INDEX_CHANGED_SINCE_START')
    for r, _ in rows:
        name = r['path']
        original = journal.data['initial_hashes'][name]
        require(original in r['old_sha256'] and current[name] in (original, r['new_sha256']), 'SOURCE_CHANGED_SINCE_START')
        if name in staged:
            expected_entry = None if r['new_sha256'] is None else ['100644', blob_id(_)]
            require(index['entries'].get(name) == expected_entry, 'STAGED_BYTES_CHANGED')
        if r['new_sha256'] is not None and current[name] == r['new_sha256']:
            require(stat.S_IMODE(safe_path(target, name).stat().st_mode) == r['mode'], 'FILE_MODE_CHANGED')
    require(remote_head(target, env, journal) == base, 'REMOTE_MAIN_CHANGED')
    require(full_index(target, env, journal) == index and git(journal, target, env, 'rev-parse', 'HEAD') == head,
            'REPOSITORY_CHANGED_DURING_CHECK')
    return 'applied' if all(current[r['path']] == r['new_sha256'] for r, _ in rows) else 'partial'
