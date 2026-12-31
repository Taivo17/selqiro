"""A separate negative control. Never patch a normal trial or publish a child stream."""
import os
from pathlib import Path
import subprocess as sp
import sys
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
from cleanup_run import tagged
from measurement_evidence import require
from review_diagnostics import checked_child, run_child, run_suite

CASE = 'review_abort'
EXPECTED = b'LOG_STOP case=review_abort check=early report_withheld=1\n'
PASS = (b'REVIEW_PRIVACY_PASS case=review_abort check=early network=none markers=5 '
        b'report_withheld=1 extra_output=0 containers_left=0\n')
# Run after the real early check returned the correct private response.
# The additional command has no DB or network client. Its input travels
# through stdin, not through arguments or a file in the fixture.
PROBE = b"""
import {readdirSync} from 'node:fs';
import {creative, finalTarget} from '/opt/approval/private_log.mjs';
if (readdirSync('/sys/class/net').join() !== 'lo') process.exit(2);
const id = '90000000-0000-4000-8000-000000000001';
process.stdout.write([creative.advertiserName,creative.headline,creative.description,
                      finalTarget,id].join('|'));
"""
PRIVATE = (b'QiroLogSeller7|QiroLogTitle7|QiroLogCopy7|https://other.example.com/offer|'
           b'90000000-0000-4000-8000-000000000001')
READY = b'PRIVATE_CONTROL_READY'
original = driver.Trial.control


def wrong_reply(trial, uid, *args):
    answer = original(trial, uid, *args)
    if (uid, *args) != (1000, 'db-check', '8', 'review_early'):
        return answer
    require(answer == 'RECHECK EARLY' and trial.review_case == CASE, 'bad baseline')
    result = sp.run(['docker', 'exec', '-i', '--user', '1000:1000', trial.cid,
                     '/usr/local/bin/node', '--input-type=module', '-'],
                    input=PROBE, capture_output=True, timeout=10)
    require(result.returncode == 0 and not result.stderr and result.stdout == PRIVATE, 'markers')
    print(READY.decode(), flush=True)
    return answer + ' ' + result.stdout.decode('ascii')


def collect(image):
    child = sp.run([sys.executable, '-IB', __file__, image, 'child'],
                   stdin=sp.DEVNULL, capture_output=True)
    rows = child.stdout.splitlines()
    require(rows[:1] == [b'CASE review_abort'] and rows.count(READY) == 1
            and rows.count(b'METER_READY target_network=none observer_shared_net_only=1') == 1
            and sum(r.startswith(b'PG_RECOVERY ') for r in rows) == 1
            and not any(r.startswith((b'RECHECK_STEP ', b'RECHECK_PASS ', b'CLEAN ',
                                      b'CONFIRMATION_', b'MEASURE_PASS ')) for r in rows),
            'incomplete intervention')
    # No success, unrelated exception or missing fixture response may qualify.
    checked_child(CASE, child)
    raise RuntimeError('bad reply accepted')


def failed_suite(image):
    from log_guard import release
    result = sp.run([sys.executable, '-IB', __file__, image, 'suite'],
                    stdin=sp.DEVNULL, capture_output=True)
    require(not result.stdout and not result.stderr, 'unexpected probe output')
    return release(result)


def verify(image, env):
    result = sp.run([sys.executable, '-IB', __file__, image],
                    env=env, stdin=sp.DEVNULL, capture_output=True)
    require(result.returncode == 1 and not result.stderr and result.stdout == EXPECTED,
            'unexpected public output')
    require(not tagged(env['SELQIRO_TRIAL_LABEL']) and
            not list(Path(env['TMPDIR']).iterdir()), 'probe residue')
    return PASS


if __name__ == '__main__':
    os.umask(0o077)
    if len(sys.argv) == 3 and sys.argv[2] == 'child':
        with patch.object(driver.Trial, 'control', wrong_reply):
            run_child(driver.run, sys.argv[1], CASE)
    elif len(sys.argv) == 3 and sys.argv[2] == 'suite':
        run_suite(collect, sys.argv[1])
    elif len(sys.argv) == 2:
        from log_guard import publish
        sys.exit(publish(lambda: failed_suite(sys.argv[1])))
    else:
        sys.exit(1)
