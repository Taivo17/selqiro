"""Stop four live roles if fresh descriptor evidence disagrees or is incomplete."""
from contextlib import redirect_stdout
from copy import deepcopy
import io
import os
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

import driver
import inheritance
from cleanup_checks import CLEAN, trace_directory
from cleanup_run import tagged
from log_audit import audit_logs
from measurement_evidence import require
from trace_trials import close_ungranted, finish_ungranted


CASES = ('missing','conflict')
PASS = (b'INHERIT_LIVE roles=4 children=4 clean_fds=4 extra_files=4 extra_sockets=4 '
        b'controls=2 missing_child_stop=1 root_conflict_stop=1 '
        b'approvals=0 grants=0 packets=0 tcp=0 tls=0 requests=0 drops=0 clean=2\n')


def damage(streams, case):
    # Keep every supervisor stream and the original validated prefix intact.
    # Touch only one real observation in a private, disposable reading.
    require(case in CASES, 'unknown inheritance control')
    changed = deepcopy(streams)
    events = changed[12003 if case=='missing' else 12004]
    root = events[0][1]
    child, = [v for _,pid,tag,v in events if pid==root and tag=='FORK']
    subject = child if case=='missing' else root
    index, = [i for i,(_,pid,tag,_) in enumerate(events) if pid==subject and tag=='INHERIT']
    require(events[index][3]==0, 'inheritance baseline')
    if case=='missing':
        del events[index]
    else:
        events[index] = (*events[index][:3],1)
    return changed


def reject(t, case):
    read = inheritance.read_evidence
    send = driver.send
    injected = False

    def snapshot(trial):
        nonlocal injected
        require(trial is t and not injected and not t.grants and not t.stopped, 'inheritance barrier')
        original = read(trial)
        inheritance.validate_evidence(trial,original)
        changed = damage(original,case)
        injected = True
        return changed

    def guarded_send(process, tag):
        # Even if the admission check were skipped, only the meter can be pinged.
        require(process is t.sensor and tag==b'?', 'unexpected negative control send')
        send(process,tag)

    require(t.approval is None, 'unexpected owner')
    gate = SimpleNamespace(mode='inheritance',authorize=Mock(side_effect=RuntimeError('approval reached')))
    with patch.object(t,'approval',gate), patch.object(driver,'send',guarded_send), \
            patch.object(inheritance,'read_evidence',snapshot):
        try:
            t.advance(b'G')
        except inheritance.InheritanceStop as exc:
            require(injected and str(exc)==case and t.stopped and not t.grants and not t.handoff,
                    'wrong inheritance refusal')
        else:
            raise RuntimeError('invalid inheritance evidence accepted')
        gate.authorize.assert_not_called()
    close_ungranted(t,True)
    finish_ungranted(t,2)
    require(t.watch.complete and t.boundaries==['pre','post'] and t.stopped
            and not t.grants and not t.handoff, 'inheritance refusal not latched')


def verify(image, env):
    with patch.dict(os.environ,env):
        for case in CASES:
            with redirect_stdout(io.StringIO()) as private, trace_directory() as tmp:
                t = driver.Trial(tmp,'inheritance')
                try:
                    t.start(image)
                    if case==CASES[0]:
                        for uid in driver.ROLES:
                            receipt = driver.docker('exec','-i','--user',f'{uid}:{uid}',
                                                    t.cid,'/opt/watch','inheritance')
                            require(receipt=='INHERIT_CONTROL clean=1 file=1 socket=1',
                                    'inheritance controls')
                    t.begin('inheritance')
                    require(t.watch.roots_verified and len(t.roles)==4 and t.verified_image==image
                            and t.boundaries==['pre'] and not t.stopped, 'inheritance startup')
                    reject(t,case)
                    audit_logs(t,'inheritance')
                finally:
                    t.remove()
            rows = private.getvalue().splitlines()
            label = env['SELQIRO_TRIAL_LABEL']
            require(rows[-1]==CLEAN and rows.count('ALL_LOCKED roles=4 traffic_before_grant=0')==1
                    and sum(row.startswith('LOG_PASS ') for row in rows)==1
                    and not tagged(label) and not tagged(label,True)
                    and not list(Path(env['TMPDIR']).iterdir()), 'inheritance cleanup')
    return PASS
