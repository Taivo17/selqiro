"""Private negative controls on real role events at two authorization barriers."""
from contextlib import redirect_stdout
import io
import os
from pathlib import Path
import subprocess as sp
import sys
import tempfile
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import role_trace
from cleanup_checks import CLEAN, trace_directory
from cleanup_run import tagged
from log_audit import audit_logs
from measurement_evidence import require
from trace_stream import TraceError, read_events
from trace_trials import close_ungranted, finish_ungranted

# Role, event, column, remove vs change, expected rejection, after request.
CASES = (
    (12001, 'PROBE', 5, True, 'format', False),
    (12004, 'DB', 6, True, 'format', False),
    (12002, 'ALLOW', 5, False, 'birth', True),
    (12003, 'WIRE_CLOSE', 6, False, 'cgroup', True),
)
PASS = (b'IDENTITY_STOP_PASS missing_birth=1 missing_group=1 changed_birth=1 changed_group=1 '
        b'before_grant=2 before_handoff=2 handoffs=0 retries=0 clean=4\n')


def damage(data, tag, field, remove):
    rows = data.splitlines(keepends=True)
    matches = [i for i, row in enumerate(rows) if row.split()[8] == tag.encode()]
    require(len(matches) == 1, 'target count')
    index = matches[0]
    parts = rows[index].split()
    if remove:
        del parts[field]
    else:
        parts[field] = str(int(parts[field])+1).encode()
    rows[index] = b' '.join(parts) + b'\n'
    return b''.join(rows)


def reject(t, case):
    uid, tag, field, remove, reason, late = case
    injected = False

    def snapshot(path, owner, namespace, group):
        nonlocal injected
        # The only change is in one private reader input. Never rewrite a
        # supervisor's file or use the intact copy to resume a stopped trial.
        baseline = read_events(path, owner, namespace, group)
        if owner != uid:
            return baseline
        require(not injected and baseline, 'duplicate injection')
        with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
            copy = Path(tmp)/'snapshot'
            copy.write_bytes(damage(path.read_bytes(), tag, field, remove))
            injected = True
            return read_events(copy, owner, namespace, group)

    if late:
        t.begin('identity')
        t.start_request()
        t.receive_prefix()
    with patch.object(role_trace, 'read_events', snapshot):
        try:
            if late:
                t.read_tail('identity_late')
            else:
                t.begin('identity')
        except TraceError as exc:
            require(injected and str(exc) == reason and t.stopped and not t.watch.complete
                    and t.grants == int(late) and not t.handoff, 'unexpected failure')
        else:
            raise RuntimeError('identity accepted')

    # The original streams are used solely to audit exit and cleanup.
    if late:
        t.cancel_gateway()
        driver.verify_cancel(t, 'identity_late')
    else:
        close_ungranted(t, True)
        finish_ungranted(t, 2)
    require(t.stopped and not t.handoff and t.grants == int(late) and t.watch.complete
            and t.boundaries == ['pre','post'] and t.cancelled == late, 'failure not latched')


def exercise(image, case):
    with redirect_stdout(io.StringIO()) as private, trace_directory() as tmp:
        t = driver.Trial(tmp, 'identity')
        try:
            t.start(image)
            reject(t, case)
            audit_logs(t, 'identity')
        finally:
            t.remove()
    rows = private.getvalue().splitlines()
    require(rows[-1] == CLEAN and sum(row.startswith('WATCH_REJECT ') for row in rows) == 1
            and sum(row.startswith('LOG_PASS ') for row in rows) == 1, 'missing evidence')


# Only an index into this fixed list can cross the private failure channel.
STEPS = ('start', 'open', 'launch_roles', 'verify_roots', 'begin', 'damage',
         'reject', 'close_ungranted', 'finish_ungranted', 'verify_cancel',
         'check_all', 'audit_logs', 'remove', 'unexpected')


def fault_status(index, error):
    step = 'unexpected'
    tb = error.__traceback__
    while tb:
        name = tb.tb_frame.f_code.co_name
        if name in STEPS:
            step = name
        tb = tb.tb_next
    return 10 + index * len(STEPS) + STEPS.index(step)


def verify(image, env):
    result = sp.run([sys.executable, '-IB', __file__, image],
                    env=env, stdin=sp.DEVNULL, capture_output=True)
    index, step = divmod(result.returncode-10, len(STEPS))
    if 0 <= index < len(CASES) and not result.stdout and not result.stderr:
        print(f'IDENTITY_STOP control={index+1} check={STEPS[step]}')
    require(result.returncode == 0 and result.stdout == PASS and not result.stderr,
            'identity controls')
    require(not tagged(env['SELQIRO_TRIAL_LABEL']) and
            not list(Path(env['TMPDIR']).iterdir()), 'identity residue')
    return PASS


if __name__ == '__main__':
    os.umask(0o077)
    require(len(sys.argv) == 2 and len(CASES) == 4, 'identity plan')
    for index, fault in enumerate(CASES):
        try:
            exercise(sys.argv[1], fault)
        except Exception as error:
            sys.exit(fault_status(index, error))
    sys.stdout.buffer.write(PASS)
