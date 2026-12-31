"""B2 controls. The role network stays loopback-only even in fault cases."""
from contextlib import contextmanager, redirect_stdout
import io
import os
from pathlib import Path
import re
import subprocess as sp
import sys
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import ledger
from calibration import boundary
from cleanup_checks import CLEAN, label, trace_directory
from cleanup_run import tagged
from runtime_rights import check_container
from driver_io import docker, finish, line, send
from interface_ledger import InterfaceStop, Inventory
from log_audit import audit_logs
from measurement_evidence import packet_check, require


CASES = ('clean', 'missing', 'reset', 'traffic')
PASS = (b'INTERFACE_PASS networks=2 links=1+3 samples_clean=8 roles_exit_zero=4 '
        b'accepted=1 removed_pair_stop=1 reset_copy_stop=1 extra_local_stop=1 '
        b'rejected_results=0 retries=0 clean=4\n')

CREATE = """
test "$(ls /sys/class/net)" = lo
test -z "$(ip -4 route show default)"
test -z "$(ip -6 route show default)"
ip link add b2a type veth peer name b2b
for dev in b2a b2b; do
    test "$(cat /sys/class/net/$dev/operstate)" = down
    test -z "$(ip -o addr show dev "$dev")"
done
"""
REMOVE = """
ip link del b2a
test "$(ls /sys/class/net)" = lo
"""
# Both endpoints are inside the separate control namespace. No application data.
LOCAL = """
const net = require('node:net');
const host = '127.0.0.1';
const server = net.createServer(s => { server.close(); s.end(); });
server.listen(0, host, () => {
    const client = net.connect(server.address().port, host);
    client.resume();
    client.on('end', () => process.stdout.write('CLOSED'));
});
"""


@contextmanager
def isolated(image):
    opts = ('--label', label(), '--cgroupns', 'private', '--log-driver', 'none', '--read-only', '--cap-drop', 'ALL',
            '--security-opt', 'no-new-privileges', '--ulimit', 'core=0:0', '--memory', '128m',
            '--pids-limit', '32')
    cid = docker('create', *opts, '--network', 'none', '--user', '1000:1000', image)
    require(re.fullmatch('[a-f0-9]{64}', cid), 'control id')
    try:
        check_container(image, cid, 'interface')
        docker('start', cid)
        fmt = ('{{.Image}} {{.HostConfig.NetworkMode}} {{.HostConfig.LogConfig.Type}} '
               '{{.HostConfig.ReadonlyRootfs}} {{len .Mounts}}')
        require(docker('inspect', '-f', fmt, cid) == image+' none none true 0', 'control config')

        def setup(script):
            # No privileged process survives setup. This helper never joins the role network.
            require(script in (CREATE, REMOVE), 'control script')
            helper = docker('create', *opts, '--network', 'container:'+cid, '--user', '0:0',
                            '--cap-add', 'NET_ADMIN', '--entrypoint', '/bin/sh', image,
                            '-eu', '-c', script + '\nprintf OK')
            require(re.fullmatch('[a-f0-9]{64}', helper), 'control helper id')
            try:
                role = 'link_create' if script == CREATE else 'link_remove'
                check_container(image, helper, role, cid)
                require(docker('start', '-a', helper) == 'OK', 'control setup')
                require(docker('inspect', '-f', '{{.State.Status}} {{.State.ExitCode}}', helper)
                        == 'exited 0', 'control exit')
            finally:
                docker('rm', '-fv', helper)
                require(not docker('ps', '-aq', '--no-trunc', '--filter', 'id='+helper),
                        'control helper cleanup')

        def execute(*args):
            return docker('exec', '--user', '1000:1000', cid, *args)

        setup(CREATE)
        quiet = Inventory(execute, ('lo', 'b2a', 'b2b'), active=None)
        start = quiet.collect()
        a, b = start['b2a'], start['b2b']
        require(a.index == b.peer and b.index == a.peer and not any(a.counters+b.counters),
                'unpaired control')
        # Give the reset control a genuinely nonzero local baseline.
        require(execute('node', '-e', LOCAL) == 'CLOSED', 'control baseline')
        yield quiet, setup
    finally:
        docker('rm', '-fv', cid)
        require(not docker('ps', '-aq', '--no-trunc', '--filter', 'id='+cid), 'control cleanup')


def exits(t):
    require(len(t.roles) == 4 and all(p.poll() == 0 for p in t.roles.values())
            and t.watch.complete and t.origin_verified and t.grants == 1
            and t.received and t.handoff and not t.cancelled, 'incomplete work')


def close_rejected(t, quiet):
    require(quiet.failed and t.stopped and t.boundaries == ['pre'], 'stop not latched')
    # Only the intact role network can be used for diagnostics. Never retry
    # a failed inventory, return the internal observation or grant more work.
    t.quiet_networks = ()
    boundary(t, 'post', False, send, line)
    send(t.sensor, b'F')
    packet_check(line(t.sensor, 'rejected meter'), t.sample)
    finish(t.sensor, 'rejected meter')
    t.finish_canary()
    try:
        t.ping()
    except driver.MeterLost:
        require(t.stopped and quiet.failed, 'revived after post')
    else:
        raise RuntimeError('revived after rejection')


def exercise(t, quiet, setup, case):
    t.begin('interfaces')
    t.start_request()
    armed = injected = False
    collect = quiet.collect

    def final_row(sensor, name, timeout):
        nonlocal armed
        row = line(sensor, name, timeout)
        if name == 'final work count':
            exits(t)
            require(not armed and not t.stopped and quiet.samples == t.interfaces.samples == 5,
                    'wrong barrier')
            ledger.reconcile(row, t.sequence, t.sample, t.before,
                             list(t.interfaces.last['lo'].counters))
            armed = True
        return row

    def control_read():
        nonlocal injected
        if not armed or injected:
            return collect()
        injected = True
        prior = quiet.last
        require(collect() == prior and prior['lo'].counters[1] > 0, 'unstable baseline')
        if case == 'missing':
            setup(REMOVE)
            now = collect()
            require(now == {'lo': prior['lo']}, 'wrong removal')
        elif case == 'traffic':
            require(quiet.owner('node', '-e', LOCAL) == 'CLOSED', 'local probe')
            now = collect()
            require(now['lo'].counters[1] > prior['lo'].counters[1]
                    and now['lo'].counters[9] > prior['lo'].counters[9]
                    and all(now[k] == prior[k] for k in ('b2a','b2b')), 'no local traffic')
        else:
            now = collect()
            require(now == prior, 'changed baseline')
            if case == 'reset':
                # Change one private decoded reading, never a kernel counter.
                now['lo'] = prior['lo']._replace(counters=(0,)*16)
        return now

    with patch.object(ledger, 'line', final_row), patch.object(quiet, 'collect', control_read):
        try:
            result = t.complete('interfaces')
        except InterfaceStop as exc:
            require(case != 'clean' and str(exc) == case and armed and injected
                    and quiet.samples == 5 and t.interfaces.samples == 6, 'unrelated stop')
            close_rejected(t, quiet)
        else:
            require(case == 'clean' and result == 'OBSERVED manual_review_required'
                    and not t.stopped and not quiet.failed and quiet.samples == 8,
                    'unexpected approval')
    exits(t)
    require(armed and injected and t.interfaces.samples == 8
            and t.boundaries == ['pre','post'] and t.stopped == (case != 'clean'), 'bad outcome')


def trial(image, case):
    with redirect_stdout(io.StringIO()) as private, isolated(image) as (quiet, setup), trace_directory() as tmp:
        t = driver.Trial(tmp, 'interfaces')
        t.quiet_networks = (quiet,)
        try:
            t.start(image)
            exercise(t, quiet, setup, case)
            audit_logs(t, 'interfaces')
        finally:
            t.remove()
    rows = private.getvalue().splitlines()
    require(rows[-1] == CLEAN and sum(x.startswith('LOG_PASS ') for x in rows) == 1
            and not tagged(label()), 'missing cleanup')


STEPS = ('isolated','setup','start','begin','start_request','complete','read_tail',
         'audit','exercise','final_row','control_read','collect','decode','compare',
         'close_rejected','audit_logs','remove','trial','unexpected')


def verify(image, env):
    result = sp.run([sys.executable, '-IB', __file__, image], env=env,
                    stdin=sp.DEVNULL, capture_output=True)
    index, step = divmod(result.returncode-10, len(STEPS))
    if 0 <= index < len(CASES) and not result.stdout and not result.stderr:
        print(f'INTERFACE_STOP control={index+1} check={STEPS[step]}')
    require(result.returncode == 0 and result.stdout == PASS and not result.stderr
            and not tagged(env['SELQIRO_TRIAL_LABEL'])
            and not list(Path(env['TMPDIR']).iterdir()), 'interface controls')
    return PASS


if __name__ == '__main__':
    os.umask(0o077)
    require(len(sys.argv) == 2 and len(CASES) == 4, 'interface plan')
    for index, case in enumerate(CASES):
        try:
            trial(sys.argv[1], case)
        except Exception as exc:
            step = 'unexpected'
            tb = exc.__traceback__
            while tb:
                name = tb.tb_frame.f_code.co_name
                if name in STEPS:
                    step = name
                tb = tb.tb_next
            sys.exit(10 + index * len(STEPS) + STEPS.index(step))
    sys.stdout.buffer.write(PASS)
