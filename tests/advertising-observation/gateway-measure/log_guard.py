"""The driver is private. Release a complete, validated report or a fixed stop."""
import os
from pathlib import Path
import re
import subprocess as sp
import sys

sys.path.append(str(Path(__file__).resolve().parent))
from driver import REGRESSION, REVIEWS, EDITS, REDIRECTS, INTERRUPTIONS
from log_schema import SHAPES, ENUMS
from cleanup_checks import CLEAN
from cleanup_run import supervised

CASES = (*REGRESSION, *REVIEWS)
RECOVERED = {*INTERRUPTIONS, *REVIEWS}
SEEDED = {'normal', *EDITS, *REDIRECTS, *RECOVERED}


def check(condition):
    if not condition:
        raise ValueError('unapproved output')


def validate_row(row):
    check(0 < len(row) <= 512 and row.isascii() and row.isprintable())
    kind, *args = row.split(' ')
    check(re.fullmatch(r'[A-Z][A-Z_0-9]+', kind))
    if kind == 'CASE':
        check(len(args) == 1 and args[0] in CASES)
        return
    shape = [kind]
    for token in args:
        key, sep, value = token.partition('=')
        if not sep:
            shape.append('@'+token)
            continue
        check(re.fullmatch('[a-z_]+', key))
        if key in ENUMS:
            check(value in ENUMS[key])
        else:
            check(re.fullmatch(r'0|[1-9][0-9]{0,4}', value))
        shape.append(key)
    check(' '.join(shape) in SHAPES)


def receipt(case):
    probes = 5 * ((case in SEEDED) + (case in RECOVERED))
    traces = 0 if case=='missing_pre' else 1 if case=='duplicate' else 4
    return (f'LOG_PASS db=1 restart={int(case in RECOVERED)} error_probes={probes} '
            f'traces={traces} docker_logs_disabled=3 extra_output=0')


def approved(stdout, stderr, status):
    check(status == 0 and stderr == b'' and 0 < len(stdout) <= 262144)
    check(stdout.endswith(b'\n'))
    rows = stdout[:-1].decode('ascii').split('\n')
    for row in rows:
        validate_row(row)
    indexes = [i for i,row in enumerate(rows) if row.startswith('CASE ')]
    check(len(indexes)==len(CASES)==30 and indexes[0]==0)
    check(rows[-1].startswith('MEASURE_PASS ') and
          sum(row.startswith('MEASURE_PASS ') for row in rows)==1)
    for name,i,end in zip(CASES,indexes,indexes[1:]+[len(rows)-1]):
        block = rows[i:end]
        check(block[0]=='CASE '+name and block[-2:]==[receipt(name),CLEAN])
        check(sum(row.startswith('LOG_PASS ') for row in block)==1)
        check(sum(row.startswith('CLEAN ') for row in block)==1)
        check(sum(row.startswith('PG_RECOVERY ') for row in block)==int(name in RECOVERED))
        check(sum(row.startswith('APPROVAL_CHECK index=0 ') for row in block)==int(name in SEEDED))
    return stdout


def run(image,env=None):
    check(re.fullmatch(r'sha256:[a-f0-9]{64}',image))
    result = sp.run([sys.executable,'-IB',str(Path(__file__).with_name('driver.py')),image],
                    stdin=sp.DEVNULL, capture_output=True, env=env)
    if result.returncode or result.stderr:
        # Only known source locations. No raw exception, command, argument,
        # reflected input, trace or rejected output reaches the action log.
        frames = re.findall(rb'/([a-z_]+)\.py", line ([1-9][0-9]{0,2}), in ',result.stderr)
        allowed = {b'driver',b'driver_io',b'log_audit',b'review_trial',b'fixture_owners',
                   b'cleanup_checks',b'approval_probe',b'interruption',b'role_trace',b'calibration',b'restart_owner'}
        for name,number in frames[-6:]:
            if name in allowed:
                print('LOG_STOP source='+name.decode()+' line='+number.decode())
        raise ValueError('driver')
    return approved(result.stdout, result.stderr, result.returncode)


if __name__=='__main__':
    os.umask(0o077)
    try:
        check(len(sys.argv)==2)
        report = supervised(sys.argv[1],run)
    except Exception as error:
        # Keep all exception messages private, including Docker diagnostics.
        tb = error.__traceback__
        while tb:
            source = Path(tb.tb_frame.f_code.co_filename).stem
            if source in {'cleanup_checks','storage_restart','cleanup_run','fixture_owners'}:
                print(f'LOG_STOP source={source} line={tb.tb_lineno}')
            tb = tb.tb_next
        print('LOG_STOP report_withheld=1')
        sys.exit(1)
    sys.stdout.buffer.write(report)
