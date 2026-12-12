"""Current owned-process cleanup. A reaped PID/PGID is never signalled."""
import os
import signal
import subprocess
import time

from selqiro_announcement_diagnostic_support import Stop
from selqiro_announcement_diagnostic_process_snapshot import errno_record, group_snapshot

REAP_SECONDS = 5
GROUP_GRACE_SECONDS = 2


def finish(child):
    evidence = {'child_reaped': child is None, 'group_check': 'not_started',
                'signal': 'not_sent', 'stream_close': 'not_started', 'errors': [], 'probes': []}
    if child is None:
        return 'not_started', evidence
    evidence.update(pid=child.pid, expected_pgid=child.pid)
    previous = signal.signal(signal.SIGINT, signal.SIG_IGN)
    try:
        if child.returncode is None:
            # An unreaped own child keeps its PID reserved. Verify the isolated group
            # before sending any signal; never signal an old/reused/reaped PGID.
            operation = 'group_identity_read'
            try:
                pgid = os.getpgid(child.pid)
                if pgid != child.pid or pgid == os.getpgrp():
                    evidence['errors'].append({'stage': 'group_identity', 'errno': None, 'type': 'identity_mismatch'})
                else:
                    operation = 'own_group_signal'
                    os.killpg(pgid, signal.SIGKILL)
                    evidence['signal'] = 'own_unreaped_group_sigkill'
            except ProcessLookupError:
                evidence['signal'] = 'child_already_absent'
            except OSError as error:
                evidence['errors'].append(errno_record(operation, error))
            try:
                child.wait(timeout=REAP_SECONDS)
            except (OSError, subprocess.SubprocessError) as error:
                evidence['errors'].append(errno_record('child_reap', error))
        evidence['child_reaped'] = child.returncode is not None
        if evidence['child_reaped']:
            deadline = time.monotonic() + GROUP_GRACE_SECONDS
            while True:
                try:
                    rows = group_snapshot(child.pid, evidence['probes'])
                except Stop as error:
                    evidence['errors'].append({'stage': 'group_probe', 'code': error.code})
                    if hasattr(error, 'probe_evidence'):
                        evidence['probes'].append(error.probe_evidence)
                    evidence['group_check'] = 'unavailable'
                    break
                alive = [r for r in rows.values() if not r['stat'].startswith('Z')]
                evidence['group_live_count'] = len(alive)
                evidence['group_zombie_count'] = len(rows) - len(alive)
                if not alive:
                    evidence['group_check'] = 'no_live_members_observed'
                    break
                if time.monotonic() >= deadline:
                    evidence['group_check'] = 'live_members_remain'
                    break
                time.sleep(min(0.1, max(0, deadline - time.monotonic())))
    finally:
        closed = True
        for name in ('stdout', 'stderr'):
            try:
                stream = getattr(child, name)
                if stream is not None:
                    stream.close()
            except OSError as error:
                closed = False
                evidence['errors'].append(errno_record(name + '_close', error))
        evidence['stream_close'] = 'confirmed' if closed else 'failed'
        signal.signal(signal.SIGINT, previous)
    confirmed = evidence['child_reaped'] and evidence['group_check'] == 'no_live_members_observed'
    # A failed group signal remains material even if a later read happens to be quiet.
    confirmed = confirmed and not any(e.get('stage') in ('group_identity', 'group_identity_read', 'own_group_signal', 'child_reap')
                                      for e in evidence['errors'])
    return ('confirmed' if confirmed else 'unconfirmed'), evidence
