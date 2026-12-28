"""Disposable, offline trials. No host paths, real targets or API keys."""
import os
import re
import select
import subprocess as sp
import sys
import tempfile
import time
from pathlib import Path


# In isolated mode import only from the fixed sibling directory after stdlib.
sys.path.append(str(Path(__file__).resolve().parent))
from calibration import MissingReceipt, boundary, verify_missing
from measurement_evidence import client_queue, packet_check, require, snapshot, trace_check


def docker(*args, timeout=20):
    run = sp.run(['docker', *args], capture_output=True, timeout=timeout)
    if run.returncode and args[:2] == ('start', '-a'):
        stage = re.search(rb'^LOOPBACK_STOP line=[0-9]+$', run.stderr, re.M)
        if stage:
            raise RuntimeError(stage[0].decode('ascii'))
    require(run.returncode == 0, f'docker {args[0]} code={run.returncode}')
    return run.stdout.decode().strip()


def launch(cmd, err=None):
    return sp.Popen(['docker', *cmd], stdin=sp.PIPE, stdout=sp.PIPE,
                    stderr=err if err else sp.DEVNULL, bufsize=0)


def line(process, label, timeout=12):
    until = time.monotonic() + timeout
    data = b''
    while len(data) < 256:
        require(select.select([process.stdout], [], [], max(0, until-time.monotonic()))[0],
                f'timeout {label}')
        c = os.read(process.stdout.fileno(), 1)
        if not c:
            raise RuntimeError(f'{label} ended code={process.wait(timeout=2)}')
        if c == b'\n':
            return data.decode('ascii')
        data += c
    raise RuntimeError(f'oversized {label}')


def expect(process, value):
    require(line(process, value) == value, 'expected ' + value)


def send(process, tag):
    require(process.stdin.write(tag) == 1, 'closed input')


def finish(process, label):
    require(process.wait(timeout=12) == 0 and not process.stdout.read(1),
            f'{label} incomplete code={process.returncode}')


class MeterLost(Exception):
    pass


class Trial:
    def __init__(self, path):
        self.trace = path/'connect'
        self.boundaries = []
        self.origin_verified = False
        self.ids = []
        self.procs = []
        self.sequence = self.checks = self.grants = 0
        self.canary = self.sample = None
        self.stopped = self.released = self.waiting = self.cancelled = False
        self.injected = self.received = self.handoff = False

    def start(self, image, observe_close=False, capture_stop=False, omit_pre=False):
        opts = ['--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
                '--ulimit', 'core=0:0']
        self.cid = docker('create', *opts, '--network', 'none', '--user', '1000:1000',
                          '--sysctl', 'net.ipv4.ip_unprivileged_port_start=53',
                          '--memory', '1g', '--pids-limit', '128', '--shm-size', '128m',
                          '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=384m,mode=1777', image)
        require(re.fullmatch('[0-9a-f]{64}', self.cid), 'target id')
        self.ids.append(self.cid)
        docker('start', self.cid)
        fmt = ('{{.Image}} {{.HostConfig.NetworkMode}} {{.HostConfig.ReadonlyRootfs}}'
               '{{range .Mounts}}{{if ne .Type "tmpfs"}} extra{{end}}{{end}}')
        require(docker('inspect', '-f', fmt, self.cid) == image+' none true', 'target config')
        # Short-lived setup shares only the isolated network. Remove it
        # before creating any fixture key, database or role.
        setup = docker('create', *opts, '--user', '0:0', '--cap-add', 'NET_ADMIN',
                       '--network', 'container:'+self.cid, '--memory', '64m',
                       '--pids-limit', '16', '--entrypoint', '/bin/bash',
                       image, '/opt/fixture/loopback.sh')
        require(re.fullmatch('[0-9a-f]{64}', setup), 'setup id')
        self.ids.append(setup)
        require(docker('inspect', '-f', fmt, setup) == image+' container:'+self.cid+' true',
                'setup config')
        require(docker('start', '-a', setup) == 'LOOPBACK_READY', 'address policy')
        require(docker('inspect', '-f', '{{.State.Status}} {{.State.ExitCode}}', setup)
                == 'exited 0', 'setup did not exit cleanly')
        docker('rm', '-v', setup)
        require(not docker('ps', '-aq', '--no-trunc', '--filter', 'id='+setup), 'setup cleanup')
        self.ids.pop()
        print('POLICY_READY setup_removed=1 opener=127.0.0.1 port=18443')
        require(self.owner('bash', '/opt/fixture/cert.sh') == 'OK', 'fixture certificate')
        self.control(1000, 'db-start')
        self.positive()
        origin = 'waiting.mjs' if observe_close else 'origin.mjs'
        self.server = self.process(12010, 'node', '/opt/fixture/'+origin)
        expect(self.server, 'READY')
        self.canary = self.process(12011, '/usr/bin/env', '-i', 'LANG=C', 'TZ=UTC',
                                   '/usr/local/bin/node', '/opt/fixture/canary.mjs')
        expect(self.canary, 'CANARY_READY targets=8 controls=8')
        self.positive()
        self.mid = docker('create', '-i', *opts, '--user', '0:0', '--cap-add', 'NET_RAW',
                          '--network', 'container:'+self.cid, '--memory', '64m',
                          '--pids-limit', '4', '--entrypoint', '/opt/meter', image)
        require(re.fullmatch('[0-9a-f]{64}', self.mid), 'observer id')
        self.ids.append(self.mid)
        require(docker('inspect', '-f', fmt, self.mid) == image+' container:'+self.cid+' true',
                'observer config')
        self.sensor = launch(['start', '-a', '-i', self.mid], sp.PIPE if capture_stop else sys.stderr)
        self.procs.append(self.sensor)
        expect(self.sensor, 'READY')
        print('METER_READY target_network=none observer_shared_net_only=1')
        self.before = boundary(self, 'pre', omit_pre, send, line)
        self.ping()

    def owner(self, *args):
        return docker('exec', '--user', '12010:12010', self.cid, *args)

    def counters(self):
        rows = self.owner('cat', '/proc/net/dev').splitlines()[2:]
        require(len(rows) == 1 and rows[0].strip().startswith('lo:'), 'network inventory')
        return [int(i) for i in rows[0].split(':')[1].split()]

    def process(self, uid, *args, err=None):
        p = launch(['exec', '-i', '--user', f'{uid}:{uid}', self.cid, *args], err)
        self.procs.append(p)
        return p

    def control(self, uid, *args):
        result = docker('exec', '--user', f'{uid}:{uid}', self.cid, '/usr/bin/env', '-i',
                        'PATH=/usr/local/bin:/usr/bin:/bin', 'LANG=C', 'TZ=UTC', 'HOME=/tmp',
                        '/usr/local/bin/node', '/opt/fixture/owner.mjs', *args, timeout=45)
        require(result == 'OK', 'owner check')

    def positive(self):
        # The first owner check precedes the listener. Pair every subsequent
        # denial with live owner access before accepting it as evidence.
        if self.canary is not None:
            send(self.canary, b'P')
            expect(self.canary, f'CANARY_DENIED {self.checks}')
        self.control(12010, 'key-check')
        self.control(1000, 'db-check', str(self.checks))
        self.checks += 1

    def verify_canary(self, probes):
        require(self.checks == probes + 1, 'unpaired fixture checks')
        send(self.canary, b'?')
        expect(self.canary, f'CANARY_QUIET probes={probes}')
        print(f'CANARY_ISOLATED uid=12011 gid=12011 probes={probes} '
              'key=EACCES data=EACCES unix=EACCES owners=ok')

    def finish_canary(self):
        require(self.sensor.poll() is not None, 'controls during capture')
        send(self.canary, b'F')
        record = ('CANARY_PASS targets=8 controls=16 arrivals_in_window=0 '
                  'dns_tcp=2 dns_udp=2 metadata_http=4')
        expect(self.canary, record)
        finish(self.canary, 'canary')
        print(record)

    def ping(self, *, reconcile=False):
        if self.stopped:
            raise MeterLost('already stopped')
        try:
            self._heartbeat()
            if reconcile:
                self._count_before_handoff()
        except (MeterLost, OSError, RuntimeError, ValueError, sp.TimeoutExpired) as exc:
            # One-way latch. Never try to replace the sensor or repeat the grant.
            self.stopped = True
            if self.waiting and not self.handoff:
                require(self.roles[12003].poll() is None, 'gateway already stopped')
                docker('exec', '--user', '12003:12003', self.cid, '/bin/sh', '-ec',
                       'kill -KILL "$1"', 'cancel', self.gateway_pid)
                self.cancelled = True
            raise MeterLost('meter check failed') from exc

    def _count_before_handoff(self):
        require(self.received and not self.handoff and self.sample is None, 'count stage')
        self.sequence += 1
        send(self.sensor, b'V')
        reply = line(self.sensor, 'packet sample', 2)
        counted, kernel = snapshot(reply, self.sequence, self.before, self.counters())
        require(self.sensor.poll() is None, 'meter ended during counting')
        self.sample = counted, kernel
        print(f'COUNT_CHECK live=1 packets={counted} kernel={kernel} interface={kernel} drops=0')
        if counted != kernel:
            raise MeterLost('packet count mismatch')

    def _heartbeat(self):
        self.sequence += 1
        try:
            if self.sensor.poll() is not None:
                raise MeterLost('meter exited')
            send(self.sensor, b'?')
            response = line(self.sensor, 'sensor', 2)
            if response != f'LIVE {self.sequence}':
                raise MeterLost('invalid meter sequence')
        except (OSError, RuntimeError, sp.TimeoutExpired) as exc:
            raise MeterLost('missing acknowledgement') from exc

    def begin(self):
        require(not self.stopped and self.boundaries == ['pre'], 'missing start control')
        self.roles = {}
        for uid in range(12001, 12005):
            path = f'/roles/{uid}/join'
            if uid == 12002:
                with self.trace.open('xb') as err:
                    self.roles[uid] = self.process(uid, 'strace', '-f', '-qq', '-e',
                                                   'trace=socket,connect', '--', path, err=err)
            elif uid == 12003:
                # The shell is replaced in-place. The same UID may cancel only
                # this disposable gateway in this container's PID namespace.
                self.roles[uid] = self.process(uid, '/bin/sh', '-ec',
                                               'echo "$$"; exec /roles/12003/join')
                self.gateway_pid = line(self.roles[uid], 'gateway pid')
                require(re.fullmatch(r'[1-9]\d{0,6}', self.gateway_pid) and
                        int(self.gateway_pid) > 1, 'gateway pid')
            else:
                self.roles[uid] = self.process(uid, path)
        for uid, p in self.roles.items():
            expect(p, f'PRE uid={uid} gid={uid} extra_fds=0 peers=3 files=EACCES unix=EACCES')
        self.broker = self.roles[12001]
        expect(self.broker, 'ALL_LOCKED roles=4')
        self.positive()
        self.ping()
        require(self.counters() == self.before, 'traffic before grant')
        print('ALL_LOCKED roles=4 traffic_before_grant=0')

    def advance(self, tag):
        self.ping()
        require(all(p.poll() is None for p in self.procs), 'stopped before boundary')
        if tag == b'G':
            require(self.grants == 0 and self.boundaries == ['pre'], 'invalid grant')
            self.grants += 1
        send(self.broker, tag)

    def receive_prefix(self):
        self.ping()
        require(self.waiting and not self.released and self.grants == 1, 'prefix state')
        self.owner('touch', '/tmp/key-owner/prefix')
        expect(self.roles[12003], 'PREFIX_RECEIVED body=32 declared=59')
        print('PREFIX_RECEIVED body=32 declared=59 tls=verified')

    def finish_origin(self):
        self.owner('touch', '/tmp/key-owner/stop')
        expect(self.server, 'ORIGIN_PASS tcp=1 tls=1 http=1 valid=1')
        finish(self.server, 'origin')
        self.origin_verified = True

    def read_tail(self, mode):
        self.ping()
        require(self.waiting and not self.released and not self.stopped, 'release state')
        gateway = self.roles[12003]
        connection, state, unread = client_queue(self.owner('cat', '/proc/net/tcp'))
        require(state == '01' and unread == 0, 'prefix not drained')
        if mode == 'silent':
            send(self.sensor, b'A')
            expect(self.sensor, 'ARMED')
            print('OMISSION_ARMED after_prefix=1')
        self.released = True
        self.owner('touch', '/tmp/key-owner/release')
        expect(self.server, 'TAIL_SENT body=27')
        # The origin has sent FIN. Verify the encrypted tail is queued on
        # the same socket before fault injection, without reading any payload.
        deadline = time.monotonic() + 3
        while True:
            queued = client_queue(self.owner('cat', '/proc/net/tcp'))
            require(queued[0] == connection and queued[1] in ('01', '08'), 'changed connection')
            if queued[1] == '08' and queued[2] > 27:
                break
            require(time.monotonic() < deadline, 'tail not queued')
            time.sleep(0.02)
        print('TAIL_QUEUED sent=27 client_unread=1 same_socket=1')
        if mode == 'late':
            lose_meter(self)
            print('TAIL_METER_STOP exit=137')
        require(queued == client_queue(self.owner('cat', '/proc/net/tcp')), 'early drain')
        require(not select.select([gateway.stdout], [], [], 0)[0], 'early result')
        # Let the in-flight response finish before the controller discovers
        # the loss. D cannot initiate a request or deliver to the analyzer.
        send(gateway, b'D')
        expect(gateway, 'TAIL_RECEIVED validated=59')
        self.received = True
        exited = self.sensor.poll() is not None
        require(exited == self.injected, 'unexpected sensor state')
        print('TAIL_RECEIVED validated=59 meter_exited=' + str(int(exited)))
        self.ping(reconcile=True)
        require(not self.handoff and not self.stopped, 'handoff state')
        self.handoff = True
        send(gateway, b'C')

    def complete(self, mode):
        self.advance(b'G')
        self.owner('/bin/sh', '-ec', 'for i in $(seq 1 120); do '
                   'test ! -f /tmp/key-owner/request || exit 0; sleep 0.05; done; exit 1')
        self.positive()
        self.waiting = True
        self.advance(b'M')
        expect(self.broker, 'IN_FLIGHT roles=4 checked=4')
        self.positive()
        if mode in ('partial', 'late', 'silent', 'normal', 'missing_post'):
            self.receive_prefix()
        if mode in ('pending', 'partial'):
            interrupt_response(self, mode)
        self.read_tail(mode)
        observation = line(self.broker, 'observation')
        require(observation == 'OBSERVED manual_review_required', 'unexpected result')
        self.positive()
        self.advance(b'F')
        for uid, end in zip(self.roles, [
                'BROKER_PASS checks=3 grants=1 forwarded=1',
                'OPENER_PASS checks=3 opened=1 transferred=1',
                'GATEWAY_PASS checks=3 received=1 tls=verified requests=1 pages=1', None]):
            if end:
                expect(self.roles[uid], end)
            finish(self.roles[uid], str(uid))
        trace_check(self.trace)
        self.positive()
        self.finish_origin()
        self.positive()
        require(self.checks == 8 and self.grants == 1, 'fixture totals')
        self.control(1000, 'db-stop')
        self.owner('rm', '/tmp/fixture-ca.pem')
        self.control(12010, 'key-stop')
        self.owner('/bin/sh', '-ec', 'test ! -e /tmp/key-owner && test ! -e /tmp/db-owner '
                   '&& test ! -e /tmp/fixture-ca.pem')
        self.verify_canary(7)
        self.ping()
        boundary(self, 'post', mode == 'missing_post', send, line)
        send(self.sensor, b'F')
        result = line(self.sensor, 'meter summary')
        finish(self.sensor, 'meter')
        packet_check(result)
        self.finish_canary()
        print('ORIGIN_PASS tcp=1 tls=1 valid_get=1 canary_controls=16 canary_arrivals=0')
        print('ROLES_PASS roles=4 checks=12 db_owner=8 key_owner=8 unexpected_db=0 grants=1')

        # Only expose a manual-review signal after full delivery, all process
        # completions and an independently reconciled packet ledger.
        require(self.boundaries == ['pre', 'post'] and not self.stopped and self.origin_verified,
                'incomplete controls')
        return observation

    def remove(self):
        for cid in reversed(self.ids):
            docker('rm', '-fv', cid)
            require(not docker('ps', '-aq', '--no-trunc', '--filter', 'id='+cid), 'cleanup')
        for process in self.procs:
            process.wait(timeout=8)
            process.stdin.close()
            process.stdout.close()
            if process.stderr:
                process.stderr.close()


def lose_meter(trial):
    trial.ping()
    require(all(p.poll() is None for p in trial.procs), 'not live before injection')
    docker('kill', trial.mid)
    require(trial.sensor.wait(timeout=6) == 137, 'fault injection')
    trial.injected = True
    print('CAL_UNAVAILABLE phase=post reason=meter_killed')


def held_amount(mode):
    return 'body=32 declared=59' if mode == 'partial' else 'http_bytes=0'


def interrupt_response(trial, mode):
    require(trial.waiting and not trial.released and trial.grants == 1, 'not waiting')
    send(trial.server, b'S' if mode == 'partial' else b'P')
    record = 'HELD_' + mode.upper() + ' valid_get=1 ' + held_amount(mode)
    expect(trial.server, record)
    print(record + ' in_flight_checks=4')
    lose_meter(trial)


def verify_cancel(trial, mode):
    late = mode in ('late', 'silent')
    require(trial.stopped and trial.cancelled and not trial.handoff and trial.grants == 1
            and trial.released == trial.received == late,
            'missing cancellation')
    # The origin keeps its checks for extra connections and requests until every
    # caller has exited. The analyzer rejects EOF before reading a document.
    if not late:
        amount = held_amount(mode)
        expect(trial.server, 'HELD_CLOSED ' + amount)
    for uid, codes in [(12003, (137,)), (12004, (79,)), (12001, (78,)), (12002, (0,))]:
        role = trial.roles[uid]
        code = role.wait(timeout=8)
        require(code in codes and not role.stdout.read(1), f'unexpected role {uid} code={code}')
    trace_check(trial.trace)
    if late:
        trial.finish_origin()
    else:
        trial.owner('/bin/sh', '-ec', 'test -f /tmp/key-owner/request && '
                    'test ! -e /tmp/key-owner/release && test ! -e /tmp/key-owner/stop')
        send(trial.server, b'F')
        expect(trial.server, 'HELD_PASS tcp=1 tls=1 valid_get=1 ' + amount + ' retries=0')
        finish(trial.server, 'held origin')
    trial.positive()
    trial.verify_canary(5)
    if mode == 'silent':
        # Only the injected one-packet deficit qualifies. The same still-live
        # observer must independently reject its final accounting too.
        require(trial.sample and trial.sample[0] + 1 == trial.sample[1]
                and trial.sensor.poll() is None and not trial.injected, 'missing silent fault')
        boundary(trial, 'post', False, send, line)
        send(trial.sensor, b'F')
        require(trial.sensor.wait(timeout=6) == 70 and not trial.sensor.stdout.read(1)
                and trial.sensor.stderr.read() == b'METER_STOP counter-mismatch\n',
                'unexpected final meter result')
    trial.finish_canary()
    print('CANCEL_PASS stopped_roles=4 analyzer_eof=1 analyzer_bytes=0 broker_results=0')
    if mode == 'silent':
        print('SILENT_PASS omitted=1 grants=1 valid_get=1 handoffs=0 retries=0 final_meter=mismatch')
    elif late:
        print('LATE_PASS grants=1 valid_get=1 handoffs=0 retries=0 final_meter=unavailable')
    else:
        print('HELD_PASS grants=1 valid_get=1 ' + amount + ' retries=0 final_meter=unavailable')


def run(image, mode):
    with tempfile.TemporaryDirectory() as tmp:
        trial = Trial(Path(tmp))
        try:
            print('CASE '+mode, flush=True)
            interrupted = mode in ('pending', 'partial')
            try:
                trial.start(image, observe_close=interrupted, capture_stop=mode == 'silent',
                            omit_pre=mode == 'missing_pre')
                trial.begin()
                if mode == 'before':
                    lose_meter(trial)
                result = trial.complete(mode)
            except MissingReceipt as err:
                require(mode in ('missing_pre', 'missing_post') and
                        mode == 'missing_' + str(err), 'unexpected calibration loss')
                verify_missing(trial, str(err), send)
            except MeterLost:
                require(trial.injected or mode == 'silent', 'unplanned meter loss')
                if interrupted or mode in ('late', 'silent'):
                    verify_cancel(trial, mode)
                elif mode == 'before':
                    require(trial.stopped and trial.grants == 0 and
                            trial.counters() == trial.before, 'fault traffic')
                    require(all(p.poll() is None for p in [trial.server, *trial.roles.values()]),
                            'unrelated failure')
                    trial.owner('test', '!', '-e', '/tmp/key-owner/request')
                    trial.verify_canary(2)
                    trial.finish_canary()
                    print('METER_STOP missing_ack grants=0 packets=0 requests=0')
                else:
                    raise
            else:
                require(mode == 'normal' and result == 'OBSERVED manual_review_required',
                        'unexpected completed observation')
                print('SPLIT_PASS body=59 result=manual_review_required')
        finally:
            trial.remove()
        print('CLEAN containers_removed=3')


if __name__ == '__main__':
    os.umask(0o077)
    require(len(sys.argv)==2 and re.fullmatch('sha256:[0-9a-f]{64}',sys.argv[1]), 'image')
    for case in ('missing_pre', 'before', 'pending', 'partial', 'late', 'silent', 'missing_post', 'normal'):
        run(sys.argv[1], case)
    print('MEASURE_PASS before_grant_stop=1 pending_stop=1 partial_stop=1 late_stop=1 '
          'silent_stop=1 normal=1 missing_pre_stop=1 missing_post_stop=1')
