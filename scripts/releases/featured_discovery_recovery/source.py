"""A corrective child of the local candidate, above the older remote main."""
import re

from selqiro_my_area_management_support import regular, require, sha
from selqiro_my_area_management_git_guard import GitGuard
from selqiro_featured_discovery_recovery_settings import (
    BASE, BASE_TREE, REMOTE_BASE, ORIGINAL_REPORT, ALLOWED_DELTA,
)


def validate_delta(rows):
    require(type(rows) is list and 0 < len(rows) <= len(ALLOWED_DELTA),
            'RECOVERY_DELTA_REQUIRED')
    names = []
    for row in rows:
        require(type(row) is dict and set(row) == {
            'path', 'old_mode', 'new_mode', 'old_blob', 'new_blob', 'old_sha256', 'new_sha256'},
            'RECOVERY_DELTA_INVALID')
        name = row['path']
        require(type(name) is str and name in ALLOWED_DELTA and name not in names,
                'UNREVIEWED_RECOVERY_PATH')
        names.append(name)
        require(row['new_mode'] == '100644'
                and re.fullmatch('[0-9a-f]{40}', row['new_blob'] or '')
                and re.fullmatch('[0-9a-f]{64}', row['new_sha256'] or ''),
                'RECOVERY_NEW_FILE_INVALID')
        if row['old_blob'] is None:
            require(row['old_mode'] is None and row['old_sha256'] is None,
                    'RECOVERY_ADDITION_INVALID')
        else:
            require(row['old_mode'] == '100644'
                    and re.fullmatch('[0-9a-f]{40}', row['old_blob'])
                    and re.fullmatch('[0-9a-f]{64}', row['old_sha256'] or '')
                    and row['old_blob'] != row['new_blob'], 'RECOVERY_EXISTING_FILE_INVALID')
    require(names == sorted(names), 'RECOVERY_DELTA_ORDER_INVALID')
    required = {'supabase/releases/featured-discovery-v1/' + name
                for name in ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json')}
    require(required <= set(names), 'RECOVERY_DATABASE_CORRECTION_REQUIRED')


class RecoveryGuard(GitGuard):
    def __init__(self, target, env, journal, manifest, prior, **kwargs):
        super().__init__(target, env, journal, manifest, **kwargs)
        self.prior = prior
        require(manifest.get('base_commit') == BASE
                and manifest.get('remote_base_commit') == REMOTE_BASE,
                'RECOVERY_BASE_BINDING_CHANGED')
        validate_delta(manifest.get('delta'))

    def verify_candidate(self):
        super().verify_candidate()
        require(self.text('rev-list', '--parents', '-n', '1', BASE).split() == [BASE, REMOTE_BASE]
                and self.text('rev-parse', '--verify', BASE + '^{tree}') == BASE_TREE,
                'ORIGINAL_LINEAGE_CHANGED')
        raw = self.git('diff-tree', '--no-commit-id', '--raw', '--no-renames',
                       '--abbrev=40', '-r', '-z', BASE, self.manifest['candidate_commit'])
        parts, observed = raw.split(b'\0'), []
        require(parts[-1] == b'' and (len(parts) - 1) % 2 == 0, 'RECOVERY_DIFF_INVALID')
        for offset in range(0, len(parts) - 1, 2):
            fields = parts[offset].decode('ascii').split()
            require(len(fields) == 5 and fields[0].startswith(':')
                    and fields[4] in ('A', 'M'), 'RECOVERY_DIFF_KIND_REFUSED')
            old_mode, new_mode, old_blob, new_blob, status = fields
            observed.append({'path': parts[offset + 1].decode('utf-8'),
                'old_mode': None if status == 'A' else old_mode[1:],
                'new_mode': new_mode, 'old_blob': None if status == 'A' else old_blob,
                'new_blob': new_blob})
        expected = [{key: row[key] for key in ('path', 'old_mode', 'new_mode', 'old_blob', 'new_blob')}
                    for row in self.manifest['delta']]
        require(sorted(observed, key=lambda row: row['path']) == expected,
                'RECOVERY_EXACT_DELTA_CHANGED')

    def snapshot(self):
        self.prior.require_bound(self.journal)
        value = super().snapshot()
        if value['head'] == self.manifest['candidate_commit']:
            for row in self.manifest['delta']:
                require(sha(regular(self.target / row['path'], 32 * 1024 * 1024)) == row['new_sha256'],
                        'RECOVERY_OVERLAY_BYTES_CHANGED')
        self.prior.require_bound(self.journal)
        return value

    def install(self):
        data, manifest = self.journal.data, self.manifest
        current, remote = self.snapshot(), self.remote()
        require(remote in (REMOTE_BASE, manifest['candidate_commit']), 'REMOTE_MAIN_CHANGED')
        if current['head'] == manifest['candidate_commit']:
            require(data.get('source_intent') == manifest['candidate_commit']
                    and data.get('original_local_verification', {}).get('report_sha256') == ORIGINAL_REPORT,
                    'UNRELATED_LOCAL_UPDATE_PRESERVED')
            require(data.get('source') in (None, current), 'RECOVERY_SOURCE_OR_INDEX_CHANGED')
            if data.get('source') is None:
                data.update(source=current, stage='source_installed')
                self.journal.save()
            return current
        require(current == self.prior.data['source'], 'ORIGINAL_SOURCE_OR_INDEX_CHANGED')
        require(remote == REMOTE_BASE, 'REMOTE_MOVED_BEFORE_LOCAL_INSTALL')
        self.prior.verify_original_local(self)
        if not data['fetch_attempted']:
            branch = 'refs/heads/' + manifest['candidate_branch']
            require(self.text('ls-remote', '--refs', 'origin', branch).splitlines()
                    == [manifest['candidate_commit'] + '\t' + branch], 'FEATURE_BRANCH_MOVED')
            data.update(stage='fetching', fetch_attempted=True)
            self.journal.save()
            self.git('fetch', '--no-tags', '--no-recurse-submodules', 'origin', branch, timeout=120)
        require(self.text('rev-parse', '--verify', 'FETCH_HEAD^{commit}') == manifest['candidate_commit'],
                'FETCH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.verify_candidate()
        require(self.snapshot() == current and self.remote() == REMOTE_BASE,
                'BASE_CHANGED_BEFORE_SOURCE_UPDATE')
        self.prior.verify_original_local(self)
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
            require(remote == REMOTE_BASE, 'REMOTE_MAIN_CHANGED')
            require(not data['push_attempted'], 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
            data.update(stage='pushing', push_attempted=True, push='attempted')
            self.journal.save()
            verify()
            try:
                self.git('push', '--porcelain', '--no-follow-tags', 'origin',
                         manifest['candidate_commit'] + ':refs/heads/main', timeout=180)
            except Exception:
                require(not self.journal.save_failed, 'REPORT_SAVE_FAILED')
            require(self.remote() == manifest['candidate_commit'],
                    'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        verify()
        data.update(stage='complete', push='verified', commit=manifest['candidate_commit'])
        self.journal.save()
