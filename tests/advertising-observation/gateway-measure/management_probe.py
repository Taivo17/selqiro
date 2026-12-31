"""Fail closed on damaged socket evidence even when all packet totals agree."""
from contextlib import redirect_stdout
import io
import os
from pathlib import Path
import re
import subprocess as sp
import sys
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
from calibration import boundary
from cleanup_checks import CLEAN, label, trace_directory
from cleanup_run import tagged
from driver_io import finish, line, send
from log_audit import audit_logs
from management_binding import CLIENT, Unbound, bind
from measurement_evidence import packet_check, require


CASES = ('clean','missing','group','descriptor')
PREFIX = b'MANAGEMENT_PASS interface=1 groups=2 live_checks=2 '
SUFFIX = (b' requests=1 management_bytes=0 missing_stop=1 group_stop=1 descriptor_stop=1 '
          b'before_handoff=2 after_clean_exits=1 rejected_results=0 retries=0 clean=4\n')


def receipt(gateway, management, total):
    require(3 < gateway and 5 <= management <= 32 and gateway+management == total <= 2048,
            'management totals')
    return PREFIX+f'gateway={gateway} management={management} total={total}'.encode()+SUFFIX


def validate(data):
    m = re.fullmatch(re.escape(PREFIX)+rb'gateway=([1-9]\d{0,3}) management=([1-9]\d?) '
                     rb'total=([1-9]\d{0,3})'+re.escape(SUFFIX), data)
    require(m and receipt(*map(int,m.groups())) == data, 'management report')
    return data


def close_late(t):
    require(t.watch.complete and t.origin_verified and t.handoff and not t.cancelled
            and len(t.roles) == 4 and all(p.poll() == 0 for p in t.roles.values()),
            'premature final stop')
    boundary(t,'post',False,send,line)
    send(t.sensor,b'F')
    packet_check(line(t.sensor,'rejected meter'),t.sample)
    finish(t.sensor,'rejected meter')
    t.finish_canary()


def exercise(t, case):
    t.begin('management')
    t.start_request()
    book = t.management
    injected = False
    late = case == 'descriptor'

    def evidence():
        nonlocal injected
        actual = book.second
        require(actual and actual == book.first and not injected, 'missing original binding')
        bind(book.ref,actual)
        if case == 'clean' or late != t.handoff:
            return actual
        require(book.counts and t.sample == (book.counts[2],)*2, 'unrelated count failure')
        injected = True
        if case == 'missing':
            return actual._replace(sockets=tuple(s for s in actual.sockets if s.local != CLIENT))
        if case == 'group':
            return actual._replace(helper=actual.helper._replace(group=book.ref.group))
        # Swap the process's descriptor identities only in the final private
        # reading. Keep every TCP row, UID, packet and port unchanged.
        h = actual.helper
        return actual._replace(helper=h._replace(client=h.server, server=h.client))

    with patch.object(book,'evidence',evidence):
        try:
            result = t.complete('management')
        except Unbound as exc:
            require(injected and str(exc) == case and t.stopped and book.rejected
                    and t.received and t.handoff == late and t.grants == 1
                    and book.audited == late and not book.confirmed, 'unrelated stop')
            if late:
                close_late(t)
            else:
                t.cancel_gateway()
                driver.verify_cancel(t,'management_late')
            try:
                t.ping()
            except driver.MeterLost:
                require(t.stopped and not book.confirmed, 'lost stop')
            else:
                raise RuntimeError('revived')
        else:
            require(case == 'clean' and result == 'OBSERVED manual_review_required'
                    and book.confirmed and not book.rejected and not t.stopped, 'unproved result')
    require(book.audited and t.watch.complete and t.origin_verified and t.grants == 1
            and t.boundaries == ['pre','post'] and t.stopped == injected == (case != 'clean')
            and t.cancelled == (case in ('missing','group')), 'final state')
    return book.counts


def trial(image, case):
    with redirect_stdout(io.StringIO()) as private, trace_directory() as tmp:
        t = driver.Trial(tmp,'management')
        try:
            t.start(image)
            totals = exercise(t,case)
            audit_logs(t,'management')
        finally:
            t.remove()
    rows = private.getvalue().splitlines()
    require(rows[-1] == CLEAN and sum(x.startswith('LOG_PASS ') for x in rows) == 1
            and not tagged(label()), 'missing cleanup')
    return totals


STEPS = ('start','begin','start_request','overlap','helper','descriptors','identity','sample',
         'tcp','reference','observe','bind','read_tail','measure_work','verify','split','evidence',
         'complete','audit','verify_cancel','close_late','exercise','audit_logs','remove','trial',
         'unexpected')


def verify(image, env):
    result = sp.run([sys.executable,'-IB',__file__,image], env=env,
                    stdin=sp.DEVNULL, capture_output=True)
    index, step = divmod(result.returncode-10,len(STEPS))
    if 0 <= index < len(CASES) and not result.stdout and not result.stderr:
        print(f'MANAGEMENT_STOP control={index+1} check={STEPS[step]}')
    require(result.returncode == 0 and not result.stderr and not tagged(env['SELQIRO_TRIAL_LABEL'])
            and not list(Path(env['TMPDIR']).iterdir()), 'management controls')
    return validate(result.stdout)


if __name__ == '__main__':
    os.umask(0o077)
    require(len(sys.argv) == 2 and len(CASES) == 4, 'management plan')
    counts = []
    for index, case in enumerate(CASES):
        try:
            counts.append(trial(sys.argv[1],case))
        except Exception as exc:
            step = 'unexpected'
            tb = exc.__traceback__
            while tb:
                name = tb.tb_frame.f_code.co_name
                if name in STEPS:
                    step = name
                tb = tb.tb_next
            sys.exit(10 + index * len(STEPS) + STEPS.index(step))
    # Packet counts are those of the clean case. Each rejection independently
    # requires matching kernel, interface and sensor totals in its own run.
    sys.stdout.buffer.write(receipt(*counts[0]))
