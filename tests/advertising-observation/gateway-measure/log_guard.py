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
from review_diagnostics import ReviewStop, review_failure
import image_gate
import image_probe
import route_probe
import inheritance_probe
import route_policy
import review_probe
import identity_probe
import interface_probe
import management_probe
import c2_cases as c2
import permit_trial as permit
import permit_evidence
import final_trial as final
import final_evidence
import admin_trial as admin
import admin_evidence

CASES = (*REGRESSION, *REVIEWS)
RECOVERED = {*INTERRUPTIONS, *REVIEWS, *permit.CUTS}
SEEDED = {'normal', *admin.CASES, *final.CASES, *permit.CASES, *EDITS, *REDIRECTS, *RECOVERED}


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


def check_c2(name, block):
    # A generic failure, a different TLS reason, or a zero inferred from a
    # missing server observation cannot be published as a successful stop.
    markers = ('PRECHECK_REJECT ', 'TLS_REJECT ', 'TLS_ORIGIN ', 'ORIGIN_EMPTY ',
               'METER_EMPTY ', 'C2_STOP ')
    special = [row for row in block if row.startswith(markers)]
    if name not in c2.CASES:
        check(not special)
        return
    tls = name in c2.TLS_ERRORS
    evidence = [c2.TLS_SERVER] if tls else [c2.EMPTY_SERVER, c2.EMPTY_METER]
    check(special == [c2.rejection(name), *evidence, c2.result(name)])
    check(block[-3] == c2.result(name))
    check(not any(row.startswith(('ORIGIN_PASS ', 'SPLIT_PASS ', 'ROLES_PASS ',
                                  'METER_STOP ', 'CAL_STOP ', 'CAL_UNAVAILABLE ')) for row in block))
    def one(prefix):
        matches = [i for i,row in enumerate(block) if row.startswith(prefix)]
        check(len(matches) == 1)
        return matches[0]
    order = [one('CAL_PASS phase=pre allowed=1 denied=1 '), one(c2.rejection(name)),
             one('TREE_PASS roots=4 children=4 '), one(evidence[0])]
    if tls:
        order.append(one('COUNT_CHECK live=1 '))
    else:
        check(not any(row.startswith(('COUNT_CHECK ', 'METER_PASS ', 'ALL_LOCKED ')) for row in block))
    order.extend([one('CAL_PASS phase=post allowed=1 denied=1 '),
                  one('METER_PASS syn=1 forbidden=0 unexpected=0 ' if tls else c2.EMPTY_METER),
                  one('CANARY_PASS targets=8 controls=16 arrivals_in_window=0 ')])
    check(order == sorted(order))


def check_identity(name, block):
    markers = [row for row in block if row.startswith('IDENTITY_PASS ')]
    if name != 'normal':
        check(not markers)
        return
    trees = [row for row in block if row.startswith('TREE_PASS ')]
    check(len(trees) == len(markers) == 1 and block.index(trees[0]) < block.index(markers[0]))
    tree = re.fullmatch(r'TREE_PASS roots=4 children=4 threads=([0-9]+) exits=([0-9]+) child_denied=4 gaps=0', trees[0])
    ids = re.fullmatch(r'IDENTITY_PASS roots=4 children=4 tasks=([0-9]+) events=([0-9]+) independent_roots=4 missing=0 conflicts=0', markers[0])
    check(tree and ids and 12 <= int(ids[1]) == int(tree[2]) == 8 + int(tree[1]) <= 256
          and 8 <= int(ids[2]) <= 32768)


def approved(stdout, stderr, status):
    check(status == 0 and stderr == b'' and 0 < len(stdout) <= 262144)
    check(stdout.endswith(b'\n'))
    rows = stdout[:-1].decode('ascii').split('\n')
    for row in rows:
        validate_row(row)
    indexes = [i for i,row in enumerate(rows) if row.startswith('CASE ')]
    check(len(indexes)==len(CASES)==44 and indexes[0]==0)
    check(rows[-1].startswith('MEASURE_PASS ') and rows[-1].endswith(' startup_stop=3 tls_stop=2 permit_cases=5 final_cases=2 admin_cases=2') and
          sum(row.startswith('MEASURE_PASS ') for row in rows)==1)
    for name,i,end in zip(CASES,indexes,indexes[1:]+[len(rows)-1]):
        block = rows[i:end]
        check(block[0]=='CASE '+name and block[-2:]==[receipt(name),CLEAN])
        check_identity(name, block)
        check_c2(name, block)
        permit_evidence.validate(name,block,check)
        final_evidence.validate(name,block,check)
        admin_evidence.validate(name,block,check)
        check(sum(row.startswith('LOG_PASS ') for row in block)==1)
        check(sum(row.startswith('CLEAN ') for row in block)==1)
        check(sum(row.startswith('PG_RECOVERY ') for row in block)==int(name in RECOVERED))
        check(sum(row.startswith('APPROVAL_CHECK index=0 ') for row in block)==int(name in SEEDED))
    return stdout


def run(image,env=None):
    check(re.fullmatch(r'sha256:[a-f0-9]{64}',image))
    result = sp.run([sys.executable,'-IB',str(Path(__file__).with_name('driver.py')),image],
                    stdin=sp.DEVNULL, capture_output=True, env=env)
    return release(result)


def release(result):
    review_failure(result)
    if result.returncode or result.stderr:
        # Only known source locations. No raw exception, command, argument,
        # reflected input, trace or rejected output reaches the action log.
        frames = re.findall(rb'/([a-z_0-9]+)\.py", line ([1-9][0-9]{0,2}), in ',result.stderr)
        allowed = {b'route_policy',b'image_gate',b'runtime_rights',b'admin_trial',b'final_trial',b'permit_trial',b'handoff_trial',b'c2_trial',b'ledger',b'measurement_evidence',b'driver',b'driver_io',b'log_audit',b'review_trial',b'fixture_owners',
                   b'cleanup_checks',b'approval_probe',b'interruption',b'role_trace',b'interface_ledger',b'calibration',b'restart_owner'}
        for name,number in frames[-6:]:
            if name in allowed:
                print('LOG_STOP source='+name.decode()+' line='+number.decode())
        # A fixed source location is safe to release even if the driver
        # rejected a SQL owner reply. Never include SQL strings or values.
        receipt = re.search(rb'^RuntimeError: AUTH_STOP stage=(owner|approval|receipt|close) '
                            rb'sqlstate=([A-Z0-9]{5}|none) line=([0-9]{1,5})$',result.stderr,re.M)
        if receipt:
            print('LOG_STOP source=owner line='+receipt[3].decode())
        raise ValueError('driver')
    return approved(result.stdout, result.stderr, result.returncode)


def run_with_probe(image, env):
    receipt = review_probe.verify(image, env)
    check(receipt == review_probe.PASS)
    identity = identity_probe.verify(image, env)
    check(identity == identity_probe.PASS)
    interfaces = interface_probe.verify(image, env)
    check(interfaces == interface_probe.PASS)
    management = management_probe.validate(management_probe.verify(image, env))
    return receipt + identity + interfaces + management + run(image, env)


def publish(operation):
    try:
        report = operation()
    except ReviewStop as stop:
        sys.stdout.buffer.write(stop.public_line())
        return 1
    except Exception as error:
        if isinstance(error,route_policy.RouteStop) and str(error) in (
                *route_policy.COMMANDS,'setup','fields','state','namespace','binding',
                'replay','target','read','filter_namespace',*('setup_'+str(n) for n in range(70,105))):
            print('A3_STOP section='+str(error)+' report_withheld=1')
        # Keep all exception messages private, including Docker diagnostics.
        tb = error.__traceback__
        while tb:
            source = Path(tb.tb_frame.f_code.co_filename).stem
            if source in {'log_guard','launch_binding','builder_receipt','inheritance','inheritance_probe','route_policy','route_probe','image_probe','runtime_rights','trace_trials','driver_io','fixture_owners','calibration','role_trace','driver','admin_evidence','final_evidence','permit_evidence','cleanup_checks','storage_restart','cleanup_run','fixture_owners'}:
                print(f'LOG_STOP source={source} line={tb.tb_lineno}')
            tb = tb.tb_next
        print('LOG_STOP report_withheld=1')
        return 1
    sys.stdout.buffer.write(report)
    return 0


def _verified_trial(selected,receipt):
    def checked_run(image,env):
        check(image==selected and image_gate.TICKET not in env)
        env[image_gate.TICKET] = image_gate.ticket(image)
        check_live = image_probe.verify(image,env)
        check(check_live == image_probe.PASS)
        routes = route_probe.verify(image,env)
        check(routes == route_probe.PASS)
        inherited = inheritance_probe.verify(image,env)
        check(inherited == inheritance_probe.PASS)
        return check_live + routes + inherited + run_with_probe(image,env)

    return receipt + supervised(selected,checked_run)


def main():
    import launch_binding
    check(sys.argv[1:]==['--measure'])
    return launch_binding.execute(_verified_trial)


if __name__=='__main__':
    os.umask(0o077)
    sys.exit(publish(main))
