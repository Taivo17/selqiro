"""Exact original source plus a sealed non-application overlay and one commit."""
import hashlib
import os
import stat

from selqiro_profile_announcements_continue_support import (
    Stop, require, read_regular, fingerprint, source_path, non_app_delta,
    sha, blob, canonical, BASE, BASE_TREE, SUBJECT, OLD_PREFIX, now,
)


def tree_hash(files):
    root = {}
    for path, row in sorted(files.items()):
        cursor = root
        parts = path.split('/')
        for part in parts[:-1]:
            cursor = cursor.setdefault(part, {})
            require(type(cursor) is dict, 'SOURCE_TREE_COLLISION')
        require(parts[-1] not in cursor, 'SOURCE_TREE_COLLISION')
        cursor[parts[-1]] = (row['mode'], row['blob'])

    def digest(node):
        rows = []
        for name, value in node.items():
            mode, oid = ('40000', digest(value)) if type(value) is dict else value
            rows.append((name.encode('utf-8'), mode, oid))
        rows.sort(key=lambda item: item[0] + (b'/' if item[1] == '40000' else b''))
        raw = b''.join(mode.encode() + b' ' + name + b'\0' + bytes.fromhex(oid)
                       for name, mode, oid in rows)
        return hashlib.sha1(b'tree ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()
    return digest(root)


def original_source(package):
    files = {path: dict(row) for path, row in package['inventory']['files'].items()}
    require(tree_hash(files) == BASE_TREE, 'ORIGINAL_BASE_TREE_CHANGED')
    for row, raw in package['rows']:
        before = files.get(row['path'])
        require(row['old_sha256'] == [before['sha256'] if before else None],
                'ORIGINAL_PAYLOAD_BASE_CHANGED')
        if raw is None:
            require(row['new_sha256'] is None and before is not None, 'ORIGINAL_DELETION_INVALID')
            files.pop(row['path'])
        else:
            require(sha(raw) == row['new_sha256'], 'ORIGINAL_PAYLOAD_CHANGED')
            files[row['path']] = {'mode': '100644', 'blob': blob(raw), 'sha256': sha(raw)}
    require(tree_hash(files) == package['target_tree'], 'ORIGINAL_INSTALLED_TREE_CHANGED')
    return files


def plan_for(original, rows):
    base = original['inventory']['files']
    before = original_source(original)
    after = {path: dict(row) for path, row in before.items()}
    names = set()
    for row, raw in rows:
        require(type(row) is dict and set(row) == {'path', 'old_sha256', 'new_sha256', 'mode'},
                'CONTINUATION_ROW_INVALID')
        name = row['path']
        require(non_app_delta(name) and name not in names and type(raw) is bytes
                and 0 < len(raw) <= 32 * 1024 * 1024 and row['mode'] == 0o644,
                'CONTINUATION_NON_APP_SCOPE_REQUIRED')
        names.add(name)
        previous = before.get(name)
        require(not previous or previous['mode'] == '100644', 'CONTINUATION_MODE_CHANGED')
        require(row['old_sha256'] == [previous['sha256'] if previous else None]
                and row['new_sha256'] == sha(raw) and row['new_sha256'] not in row['old_sha256'],
                'CONTINUATION_OVERLAY_BASE_CHANGED')
        after[name] = {'mode': '100644', 'blob': blob(raw), 'sha256': sha(raw)}
    require(names and len(names) <= 200, 'CONTINUATION_DELTA_SCOPE_INVALID')
    scope = sorted(name for name in set(base) | set(after) if base.get(name) != after.get(name))
    require(len(scope) <= 500, 'CONTINUATION_COMMIT_SCOPE_INVALID')
    return {'base': base, 'before': before, 'after': after, 'delta_paths': sorted(names),
            'commit_scope': scope, 'target_tree': tree_hash(after),
            'unchanged_source_sha256': sha(canonical({path: row for path, row in before.items()
                                                    if path not in names}))}


class SourceGuard:
    def __init__(self, target, env, journal, prior, package):
        self.target, self.env, self.journal, self.prior = target, env, journal, prior
        self.plan = plan_for(prior.original.package, package['rows'])
        self.rows = package['rows']
        require(package['target_tree'] == self.plan['target_tree']
                and package['commit_scope'] == self.plan['commit_scope'], 'SEALED_SOURCE_PLAN_CHANGED')
        self.base_entries = {p: [r['mode'], r['blob']] for p, r in self.plan['base'].items()}
        self.final_entries = {p: [r['mode'], r['blob']] for p, r in self.plan['after'].items()}
        self.initial_hashes = {r['path']: r['old_sha256'][0] for r, _ in self.rows}

    def git(self, *args, **kwargs):
        return self.prior.modules[OLD_PREFIX + 'git_command'].git(
            self.journal, self.target, self.env, *args, **kwargs)

    def _files(self, complete):
        actual = {}
        for name, final in self.plan['after'].items():
            path = source_path(self.target, name)
            prior = self.plan['before'].get(name)
            if not path.exists():
                require(not complete and name in self.initial_hashes and prior is None,
                        'CONTINUATION_SOURCE_MISSING')
                actual[name] = None
                continue
            pin = fingerprint(path, 32 * 1024 * 1024, code='CONTINUATION_SOURCE_INVALID')
            mode = '100755' if path.stat().st_mode & 0o111 else '100644'
            allowed = {final['sha256']}
            if not complete and prior:
                allowed.add(prior['sha256'])
            require(pin['sha256'] in allowed and mode == final['mode'],
                    'CONTINUATION_SOURCE_CHANGED')
            actual[name] = {'sha256': pin['sha256'], 'mode': mode}
            if name in self.initial_hashes and pin['sha256'] == final['sha256'] and prior:
                backup = source_path(self.journal.directory / 'before', name)
                require(sha(read_regular(backup, 32 * 1024 * 1024)) == prior['sha256'],
                        'CONTINUATION_BACKUP_CHANGED')
        # Original deleted paths must remain absent even if ignored by Git.
        for row, raw in self.prior.original.package['rows']:
            if raw is None and row['path'] not in self.plan['after']:
                path = source_path(self.target, row['path'])
                require(not path.exists(), 'ORIGINAL_DELETED_SOURCE_REAPPEARED')
        return actual

    def verify(self, complete=False):
        require(not self.journal.save_failed, 'CONTINUATION_REPORT_SAVE_FAILED')
        self.prior.check_unchanged()
        self.prior.modules[OLD_PREFIX + 'transport'].require_command_cleanup(self.journal)
        data = self.journal.data
        require(data.get('initial_hashes') == self.initial_hashes, 'CONTINUATION_INITIAL_SOURCE_CHANGED')
        git_dir = self.target / '.git'
        require(git_dir.is_dir() and not git_dir.is_symlink(), 'EXISTING_MAIN_REPOSITORY_REQUIRED')
        require(read_regular(git_dir / 'HEAD', 256) == b'ref: refs/heads/main\n', 'MAIN_REQUIRED')
        for marker in ('index.lock', 'HEAD.lock', 'refs/heads/main.lock', 'MERGE_HEAD',
                       'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer'):
            value = git_dir / marker
            require(not value.exists() and not value.is_symlink(), 'GIT_OPERATION_IN_PROGRESS')
        head = self.git('rev-parse', '--verify', 'HEAD^{commit}')
        tree = self.git('rev-parse', '--verify', 'HEAD^{tree}')
        helpers = self.prior.modules[OLD_PREFIX + 'git_checks']
        index = helpers.full_index(self.target, self.env, self.journal)
        actual = self._files(complete or head != BASE)
        dirty, staged = helpers.changes(self.target, self.env, self.journal)
        expected_dirty = {name for name, value in actual.items()
            if value != ({'sha256': self.plan['base'][name]['sha256'],
                          'mode': self.plan['base'][name]['mode']} if name in self.plan['base'] else None)}
        expected_dirty |= set(self.plan['base']) - set(self.plan['after'])
        require(dirty <= set(self.plan['commit_scope']), 'UNRELATED_WORK_PRESERVED')
        if head == BASE:
            require(data.get('commit') is None and tree == BASE_TREE, 'BASE_COMMIT_CHANGED')
            require(dirty == expected_dirty, 'CONTINUATION_DIRTY_SCOPE_MISMATCH')
            if not data.get('stage_intent'):
                require(index['entries'] == self.base_entries and not staged
                        and index['sha256'] == self.prior.original.report['initial_index']['sha256'],
                        'ORIGINAL_INDEX_CHANGED')
            else:
                require(data['stage_intent'] == {'tree': self.plan['target_tree'],
                        'paths': self.plan['commit_scope']}, 'STAGE_INTENT_CHANGED')
                require(index['entries'] in (self.base_entries, self.final_entries),
                        'UNRELATED_INDEX_CHANGED')
                if index['entries'] == self.base_entries:
                    require(not data.get('staged_index_sha256') and not staged
                            and index['sha256'] == self.prior.original.report['initial_index']['sha256'],
                            'ORIGINAL_INDEX_CHANGED')
                else:
                    require(staged == set(self.plan['commit_scope']) and dirty == staged,
                            'STAGED_SCOPE_CHANGED')
                    pinned = data.get('staged_index_sha256')
                    require(pinned in (None, index['sha256']), 'STAGED_INDEX_BYTES_CHANGED')
                    data['staged_index_sha256'] = index['sha256']
                    self.journal.save()
            return 'applied' if all(actual[name] == {'sha256': row['sha256'], 'mode': row['mode']}
                                    for name, row in self.plan['after'].items()) else 'partial'
        require(data.get('commit_intent') == {'base': BASE, 'tree': self.plan['target_tree'],
                'subject': SUBJECT}, 'UNEXPECTED_LOCAL_COMMIT')
        require(data.get('commit') in (None, head) and tree == self.plan['target_tree']
                and index['entries'] == self.final_entries and not dirty and not staged,
                'COMMITTED_TREE_CHANGED')
        require(self.git('rev-list', '--parents', '-n', '1', head).split() == [head, BASE]
                and self.git('show', '-s', '--format=%s', head) == SUBJECT,
                'COMMIT_PARENT_OR_SUBJECT_CHANGED')
        scope = self.git('diff-tree', '--no-commit-id', '--name-only', '--no-renames', '-r', '-z', head)
        require(set(scope.rstrip('\0').split('\0')) == set(self.plan['commit_scope']), 'COMMIT_SCOPE_CHANGED')
        require(data.get('committed_index_sha256') in (None, index['sha256']), 'COMMITTED_INDEX_BYTES_CHANGED')
        data.update(commit=head, committed_index_sha256=index['sha256'])
        self.journal.save()
        return 'committed'

    def remote(self):
        return self.prior.modules[OLD_PREFIX + 'git_checks'].remote_head(
            self.target, self.env, self.journal)

    def commit(self, proof_guard):
        state = self.verify(complete=True)
        if state == 'committed':
            return
        require(state == 'applied', 'SOURCE_NOT_READY_TO_COMMIT')
        require(self.remote() == BASE, 'REMOTE_MAIN_CHANGED')
        require(self.journal.data.get('commit_intent') is None,
                'COMMIT_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        proof_guard()
        self.journal.data.update(stage='staging', stage_intent={
            'tree': self.plan['target_tree'], 'paths': self.plan['commit_scope']})
        self.journal.save()
        self.verify(complete=True)
        if not self.journal.data.get('staged_index_sha256'):
            self.git('add', '--', *self.plan['commit_scope'])
        require(self.verify(complete=True) == 'applied'
                and self.journal.data.get('staged_index_sha256'), 'STAGED_INDEX_NOT_CONFIRMED')
        proof_guard()
        self.journal.data.update(stage='committing', commit_intent={
            'base': BASE, 'tree': self.plan['target_tree'], 'subject': SUBJECT})
        self.journal.save()
        self.verify(complete=True)
        self.git('commit', '-m', SUBJECT, timeout=120)
        require(self.verify(complete=True) == 'committed', 'COMMIT_NOT_CONFIRMED')

    def publish(self, proof_guard):
        require(self.verify(complete=True) == 'committed', 'COMMIT_REQUIRED')
        proof_guard()
        data = self.journal.data
        head = data['commit']
        remote = self.remote()
        if remote == head:
            require(data.get('push_intent') == {'base': BASE, 'commit': head},
                    'PUSH_INTENT_REQUIRED_FOR_RECOVERY')
            data.update(push='verified', stage='source_published')
            self.journal.save()
            return
        require(remote == BASE, 'REMOTE_MAIN_CHANGED')
        require(data.get('push_intent') is None and data.get('push') == 'not_run',
                'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        data.update(stage='pushing', push='attempted', push_intent={'base': BASE, 'commit': head})
        self.journal.save()
        self.verify(complete=True)
        try:
            self.git('push', '--porcelain', '--no-follow-tags', 'origin',
                     head + ':refs/heads/main', timeout=180)
        except BaseException as error:
            if self.journal.save_failed or getattr(error, 'report_is_stale', False):
                raise
            self.prior.modules[OLD_PREFIX + 'transport'].require_command_cleanup(self.journal)
            data['push_error_code'] = getattr(error, 'code', 'PUSH_RESPONSE_UNCONFIRMED')
            self.journal.save()
        require(self.remote() == head, 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        data.update(stage='source_published', push='verified', source_published_at_utc=now())
        self.journal.save()
