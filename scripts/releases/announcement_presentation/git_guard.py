"""One exact, clean main tree, one approved origin and one pinned feature commit."""
import hashlib
import os
from pathlib import Path
import re

from selqiro_announcement_presentation_support import (
    ORIGINS, command, read_file, require, canonical, sha,
)


class GitGuard:
    def __init__(self, target, env, journal, manifest, allowed_origins=ORIGINS):
        self.target, self.env, self.journal, self.manifest = Path(target), env, journal, manifest
        self.allowed_origins = allowed_origins

    def git(self, *args, timeout=60, allowed=(0,)):
        return command(self.journal, 'git_' + args[0].replace('-', '_'),
            ['/usr/bin/git', '--no-pager', '--literal-pathspecs', '-C', str(self.target),
             '-c', 'core.fsmonitor=false',
             '-c', 'core.untrackedCache=false', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false',
             '-c', 'submodule.recurse=false', '-c', 'fetch.recurseSubmodules=false',
             '-c', 'fetch.fsckObjects=true', *args], self.target, self.env, timeout, allowed)

    def text(self, *args, **kwargs):
        return self.git(*args, **kwargs).decode('utf-8').strip()

    def remote(self):
        require(self.text('remote') == 'origin', 'SINGLE_ORIGIN_REQUIRED')
        for mode in ([], ['--push']):
            values = self.text('remote', 'get-url', *mode, '--all', 'origin').splitlines()
            require(len(values) == 1 and values[0] in self.allowed_origins, 'ORIGIN_MISMATCH')
        require(self.text('config', '--bool', '--get', 'remote.origin.mirror', allowed=(0, 1)) != 'true',
                'MIRROR_REMOTE_REFUSED')
        rows = self.text('ls-remote', '--refs', 'origin', 'refs/heads/main').splitlines()
        require(len(rows) == 1 and re.fullmatch(r'[0-9a-f]{40}\s+refs/heads/main', rows[0]),
                'REMOTE_MAIN_INVALID')
        return rows[0].split()[0]

    def verify_candidate(self):
        commit, base = self.manifest['candidate_commit'], self.manifest['base_commit']
        require(self.text('rev-list', '--parents', '-n', '1', commit).split() == [commit, base],
                'CANDIDATE_PARENT_CHANGED')
        require(self.text('rev-parse', '--verify', commit + '^{tree}') == self.manifest['candidate_tree'],
                'CANDIDATE_TREE_CHANGED')

    def snapshot(self):
        target, git_dir = self.target, self.target / '.git'
        require(target.is_dir() and target.resolve() == target and git_dir.is_dir()
                and not git_dir.is_symlink(), 'CANONICAL_MAIN_REPOSITORY_REQUIRED')
        require(self.text('rev-parse', '--show-toplevel') == str(target)
                and self.text('symbolic-ref', '--short', 'HEAD') == 'main', 'MAIN_REQUIRED')
        for marker in ('index.lock', 'HEAD.lock', 'refs/heads/main.lock', 'MERGE_HEAD',
                       'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer'):
            path = git_dir / marker
            require(not path.exists() and not path.is_symlink(), 'GIT_OPERATION_IN_PROGRESS')
        require(self.text('rev-parse', '--show-object-format') == 'sha1', 'SHA1_REPOSITORY_REQUIRED')
        require(self.text('config', '--bool', '--get', 'core.sparseCheckout', allowed=(0, 1)) != 'true',
                'SPARSE_CHECKOUT_REFUSED')
        head = self.text('rev-parse', '--verify', 'HEAD^{commit}')
        require(head in (self.manifest['base_commit'], self.manifest['candidate_commit']), 'UNEXPECTED_LOCAL_HEAD')
        index_before = sha(read_file(git_dir / 'index'))
        require(all(row.startswith(b'H ') for row in self.git('ls-files', '-v', '-z').split(b'\0') if row),
                'HIDDEN_INDEX_FLAGS_PRESERVED')
        require(not self.git('status', '--porcelain=v1', '-z', '--untracked-files=all'),
                'UNCOMMITTED_WORK_PRESERVED')
        entries = {}
        for row in self.git('ls-tree', '-r', '-z', '--full-tree', head).split(b'\0'):
            if not row:
                continue
            info, raw_name = row.split(b'\t', 1)
            mode, kind, oid = info.decode().split()
            name = raw_name.decode('utf-8')
            require(kind == 'blob' and mode in ('100644', '100755') and not name.startswith('/')
                    and all(part not in ('', '.', '..') for part in name.split('/')), 'UNSUPPORTED_TREE_ENTRY')
            entries[name] = (mode, oid)
        index_entries = {}
        for row in self.git('ls-files', '--stage', '-z').split(b'\0'):
            if row:
                info, name = row.split(b'\t', 1)
                mode, oid, stage = info.decode().split()
                require(stage == '0', 'UNMERGED_INDEX_PRESERVED')
                index_entries[name.decode()] = (mode, oid)
        require(entries and entries == index_entries, 'INDEX_DIFFERS_FROM_COMMIT')
        rows = []
        for name, (mode, oid) in sorted(entries.items()):
            path = target / name
            require(path.resolve() == path, 'SOURCE_SYMLINK_REFUSED')
            raw = read_file(path)
            actual_mode = '100755' if path.stat().st_mode & 0o111 else '100644'
            actual_oid = hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()
            require(actual_mode == mode and actual_oid == oid, 'SOURCE_BYTES_DIFFER_FROM_COMMIT')
            rows.append([name, mode, sha(raw)])
        require(sha(read_file(git_dir / 'index')) == index_before
                and self.text('rev-parse', '--verify', 'HEAD^{commit}') == head,
                'SOURCE_OR_INDEX_CHANGED_DURING_CHECK')
        tree = self.text('rev-parse', '--verify', 'HEAD^{tree}')
        if head == self.manifest['candidate_commit']:
            self.verify_candidate()
        return {'head': head, 'tree': tree, 'files': len(rows),
                'source_sha256': sha(canonical(rows)), 'index_sha256': index_before}

    def install(self):
        data, manifest = self.journal.data, self.manifest
        current = self.snapshot()
        remote = self.remote()
        require(remote in (manifest['base_commit'], manifest['candidate_commit']), 'REMOTE_MAIN_CHANGED')
        if current['head'] == manifest['candidate_commit']:
            require(data.get('source_intent') == manifest['candidate_commit'], 'UNRELATED_LOCAL_UPDATE_PRESERVED')
            return current
        require(remote == manifest['base_commit'], 'REMOTE_MOVED_BEFORE_LOCAL_INSTALL')
        if not data['fetch_attempted']:
            branch = 'refs/heads/' + manifest['candidate_branch']
            rows = self.text('ls-remote', '--refs', 'origin', branch).splitlines()
            require(rows == [manifest['candidate_commit'] + '\t' + branch], 'FEATURE_BRANCH_MOVED')
            data.update(stage='fetching', fetch_attempted=True)
            self.journal.save()
            self.git('fetch', '--no-tags', '--no-recurse-submodules', 'origin', branch, timeout=120)
        # A failed/uncertain fetch is never automatically repeated. An existing exact
        # FETCH_HEAD and full verified object are sufficient to recover a lost ACK.
        require(self.text('rev-parse', '--verify', 'FETCH_HEAD^{commit}') == manifest['candidate_commit'],
                'FETCH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.verify_candidate()
        require(self.snapshot() == current and self.remote() == manifest['base_commit'],
                'BASE_CHANGED_BEFORE_SOURCE_UPDATE')
        data.update(stage='installing_source', source_intent=manifest['candidate_commit'])
        self.journal.save()
        self.git('merge', '--ff-only', '--no-edit', '--no-stat', manifest['candidate_commit'])
        after = self.snapshot()
        require(after['head'] == manifest['candidate_commit'], 'FAST_FORWARD_NOT_CONFIRMED')
        data.update(stage='source_installed', source=after)
        self.journal.save()
        return after

    def publish(self, verify):
        data, manifest = self.journal.data, self.manifest
        verify()
        remote = self.remote()
        if remote == manifest['candidate_commit']:
            require(data.get('push_attempted') is True, 'REMOTE_CANDIDATE_WITHOUT_LOCAL_PROOF')
        else:
            require(remote == manifest['base_commit'], 'REMOTE_MAIN_CHANGED')
            require(not data['push_attempted'], 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
            data.update(stage='pushing', push_attempted=True, push='attempted')
            self.journal.save()
            verify()
            try:
                self.git('push', '--porcelain', '--no-follow-tags', 'origin',
                         manifest['candidate_commit'] + ':refs/heads/main', timeout=180)
            except Exception:
                require(not self.journal.save_failed, 'REPORT_SAVE_FAILED')
                # Resolve an uncertain network response by reading, never retrying.
            require(self.remote() == manifest['candidate_commit'], 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        verify()
        data.update(stage='complete', push='verified', commit=manifest['candidate_commit'])
        self.journal.save()
