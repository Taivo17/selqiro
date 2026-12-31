"""Close and inspect every local sink before publishing a case receipt."""
from driver_io import expect, finish
from measurement_evidence import require
from trace_stream import Snapshot, _decode
from role_trace import ROLES
from cleanup_checks import check_trace_files, verify_empty


def audit_logs(trial, case):
    # These two injected stops precede the request. Close the otherwise
    # idle origin explicitly so no diagnostic channel is left unread.
    if case in ('before', 'missing_pre'):
        require(trial.grants == 0, 'idle server state')
        trial.owner('touch', '/tmp/key-owner/idle')
        expect(trial.server, 'ORIGIN_EMPTY tcp=0 tls=0 valid_get=0')
        finish(trial.server, 'idle origin')
    if not trial.log_scanned:
        require(trial.approval is None and trial.checks in (2,3,6), 'missing database audit')
        trial.stop_database(trial.checks)
        trial.stop_keys()
    restart = int(bool(trial.approval and trial.approval.interrupt))
    expected = int(trial.approval is not None) + restart
    require(trial.log_scanned and trial.log_probes == expected, 'missing private log checks')

    # All protocols have already consumed their fixed receipts and expected
    # fault diagnostics. Any remaining output, including stderr, is a failure.
    for p in trial.procs:
        require(p.wait(timeout=8) is not None and not p.stdout.read(1), 'unconsumed output')
        require(p.stderr is None or not p.stderr.read(1), 'unconsumed diagnostics')

    # Read the final files even on a deliberately incomplete trace. Enforce
    # the numeric-only event grammar separately from the sequence checks.
    uids = set() if case=='missing_pre' else {12004} if case=='duplicate' else set(ROLES)
    path = trial.watch.path
    check_trace_files(path, uids)
    for uid in uids:
        seen = Snapshot()
        seen.extend(event for _, event in _decode(path/str(uid), uid, trial.watch.namespace,
                                                  trial.watch.cgroup, seen.births))
        old = trial.watch.snapshots.get(uid)
        require(seen and (old is None or seen.extends(old)), 'inconsistent final trace')
    verify_empty(trial.cid)
    print(f'LOG_PASS db=1 restart={restart} error_probes={5*expected} '
          f'traces={len(uids)} docker_logs_disabled=3 extra_output=0')
