"""Verify a rejected HTTPS response. Never send C or F to a worker here."""
from driver_io import expect
from measurement_evidence import require
from redirect_cases import REDIRECTS, REDIRECT_EXITS


def verify_exits(trial):
    require(set(trial.roles) == set(REDIRECT_EXITS), 'wrong redirect roles')
    for uid, code in REDIRECT_EXITS.items():
        p = trial.roles[uid]
        actual = p.wait(timeout=8)
        require(actual == code and not p.stdout.read(1),
                f'unexpected redirect exit or output uid={uid} code={actual}')


def reject_redirect(trial, mode):
    code, _, reason = REDIRECTS[mode]
    trial.ping()
    require(trial.grants == 1 and trial.waiting and not trial.released and not trial.handoff
            and not trial.received and trial.boundaries == ['pre']
            and all(p.poll() is None for p in trial.procs), 'not waiting for redirect')
    trial.released = True
    trial.owner('touch', '/tmp/key-owner/release')
    # One independent origin receipt, then the exact decrypted gateway receipt.
    # An EOF or generic transport error cannot pass this gate.
    sent = f'REDIRECT_SENT case={mode} status={code} body=59'
    rejected = (f'REDIRECT_REJECT case={mode} status={code} reason={reason} '
                'publishable=0 can_navigate=0')
    expect(trial.server, sent)
    print(sent)
    expect(trial.roles[12003], rejected)
    trial.received = True
    trial.stopped = True
    print(rejected)

    # The origin remains available until all callers and descendants have
    # exited. The analyzer must report EOF before the first document byte.
    verify_exits(trial)
    trial.watch.check_all(trial, 2, final=True)
    # Read-only V, L and K after rejection. A measurement can never revive it.
    trial.measure_work()
    trial.approval.redirect(trial, mode, reason)
    trial.positive()
    trial.close_completed(mode)
    require(trial.stopped and not trial.cancelled and not trial.handoff and trial.watch.complete
            and trial.origin_verified and trial.boundaries == ['pre', 'post']
            and trial.grants == 1 and trial.sample and trial.sample[0] == trial.sample[1],
            'missing redirect evidence')
    print(f'REDIRECT_STOP case={mode} status={code} reason={reason} grants=1 '
          'tcp=1 tls=1 valid_get=1 extra_connections=0 extra_requests=0 '
          'analyzer_bytes=0 broker_results=0 approvals=0 retries=0')
