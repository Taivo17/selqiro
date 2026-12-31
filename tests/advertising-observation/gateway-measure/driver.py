"""Disposable, offline trials. No host paths, real targets or API keys."""
import os
import re
import select
import subprocess as sp
import sys
import time
from pathlib import Path


# In isolated mode import only from the fixed sibling directory after stdlib.
sys.path.append(str(Path(__file__).resolve().parent))
from calibration import MissingReceipt, boundary, verify_missing
from ledger import FAULTS as LEDGER_FAULTS, RejectedLedger, audit, verify_stop
from measurement_evidence import client_queue, packet_check, require, snapshot
from role_trace import Observation, ROLES, FAULTS, diagnose
from trace_trials import close_ungranted, stopped_trace, audit_rejection
from trace_stream import TraceError
from driver_io import docker, launch, line, expect, send, finish
from redirect_cases import REDIRECTS
import c2_trial
import final_trial as final
import admin_trial as admin
import permit_trial as permit
import handoff_trial
from c2_cases import PRECHECK, TLS_ERRORS
from redirect_trial import reject_redirect
from fixture_owners import FixtureOwners
from interface_ledger import Inventory
from runtime_rights import check_container
from image_gate import require_ticket, grant_check
import route_policy
from network_setup import SETUP
from management_binding import Attribution
from management_trial import overlap
from log_audit import audit_logs
from cleanup_checks import label, trace_directory, verify_empty, verify_seeded
from interruption import INTERRUPTIONS
from review_diagnostics import run_child, run_suite
from review_trial import REVIEWS, review, report, concurrent_reviews
from approval_probe import Approval, ApprovalStopped, EDITS, close_stale


class MeterLost(Exception):
    pass


class Trial(FixtureOwners):
    def __init__(self, path, mode, interrupt=None):
        has_review = mode in EDITS or mode in REDIRECTS or mode == 'normal'
        self.approval = Approval(mode, interrupt) if has_review else None
        if mode in admin.CASES:
            self.approval = admin.Decision(mode)
        if mode in permit.CASES:
            self.approval = permit.Permit(mode)
        self.final_case = self.review_case = None
        self.controlled = self.counted = False
        self.watch = Observation(path)
        self.boundaries = []
        self.origin_verified = self.tls_rejected = False
        self.management = Attribution() if mode == "management" else None
        self.verified_image = None
        self.network_reference = None
        self.interfaces = Inventory(self.owner)
        self.quiet_networks = ()
        self.ids = []
        self.procs = []
        self.log_probes = 0
        self.log_scanned = False
        self.sequence = self.checks = self.grants = 0
        self.canary = self.sample = None
        self.stopped = self.released = self.waiting = self.cancelled = False
        self.injected = self.received = self.handoff = False

    def prepare_network(self, image):
        require_ticket(image)
        opts = ['--label', label(), '--cgroupns', 'private', '--log-driver', 'none', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
                '--ulimit', 'core=0:0']
        self.cid = docker('create', *opts, '--network', 'none',
                          '--user', '1000:1000',
                          '--sysctl', 'net.ipv4.ip_unprivileged_port_start=53',
                          '--sysctl', 'net.ipv4.ip_forward=0',
                          '--sysctl', 'net.ipv6.conf.all.forwarding=0',
                          '--memory', '1g', '--pids-limit', '128', '--shm-size', '128m',
                          '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=384m,mode=1777', image)
        require(re.fullmatch('[0-9a-f]{64}', self.cid), 'target id')
        self.ids.append(self.cid)
        check_container(image, self.cid, 'target')
        docker('start', self.cid)
        fmt = ('{{.Image}} {{.HostConfig.LogConfig.Type}} {{.HostConfig.NetworkMode}} {{.HostConfig.ReadonlyRootfs}}'
               '{{range .Mounts}}{{if ne .Type "tmpfs"}} extra{{end}}{{end}}')
        require(docker('inspect', '-f', fmt, self.cid) == image+' none none true', 'target config')
        # Short-lived setup shares only the isolated network. Remove it
        # before creating any fixture key, database or role.
        setup = docker('create', *opts, '--user', '0:0', '--cap-add', 'NET_ADMIN',
                       '--network', 'container:'+self.cid, '--memory', '64m',
                       '--pids-limit', '16', '--entrypoint', '/bin/bash',
                       image, '-ec', SETUP)
        require(re.fullmatch('[0-9a-f]{64}', setup), 'setup id')
        self.ids.append(setup)
        check_container(image, setup, 'setup', self.cid)
        require(docker('inspect', '-f', fmt, setup) == image+' none container:'+self.cid+' true',
                'setup config')
        try:
            self.filter_namespace = route_policy.setup_receipt(docker('start', '-a', setup))
        except Exception:
            self.stopped = True
            code = docker('inspect','-f','{{.State.ExitCode}}',setup)
            if code in {str(n) for n in range(70,105)}:
                raise route_policy.RouteStop('setup_'+code) from None
            raise route_policy.RouteStop('setup') from None
        require(docker('inspect', '-f', '{{.State.Status}} {{.State.ExitCode}}', setup)
                == 'exited 0', 'setup did not exit cleanly')
        docker('rm', '-v', setup)
        require(not docker('ps', '-aq', '--no-trunc', '--filter', 'id='+setup), 'setup cleanup')
        self.ids.pop()
        print('POLICY_READY setup_removed=1 opener=127.0.0.1 port=18443')

    def start(self, image, observe_close=False, omit_pre=False, redirect=None, tls_case=None):
        self.prepare_network(image)
        route_policy.record(self)
        verify_empty(self.cid)
        cert = 'cert_final.sh' if self.final_case else 'cert.sh'
        require(self.owner('bash', '/opt/fixture/'+cert) == 'OK', 'fixture certificate')
        self.control(1000, 'db-start')
        self.positive()
        verify_seeded(self.cid)
        origin = 'waiting.mjs' if observe_close else 'origin.mjs'
        if self.approval and self.approval.mode == 'permit_handoff':
            require(not (observe_close or omit_pre or redirect or tls_case), 'handoff fixture')
            origin = 'handoff_origin.mjs'
        require(redirect is None or redirect in REDIRECTS and not observe_close, 'origin case')
        args = [] if redirect is None else [redirect]
        if tls_case is not None:
            require(tls_case in TLS_ERRORS and not (observe_close or omit_pre or redirect),
                    'unexpected TLS fixture')
            origin, args = 'tls_origin.mjs', [tls_case]
        if self.final_case:
            require(not (observe_close or omit_pre or tls_case) and
                    (redirect or 'normal') == final.CASES[self.final_case], 'final fixture')
            origin, args = 'final_origin.mjs', []
        self.server = self.process(12010, 'node', '/opt/fixture/'+origin, *args)
        expect(self.server, 'READY')
        if self.final_case:
            final.probe(self)
        self.canary = self.process(12011, '/usr/bin/env', '-i', 'LANG=C', 'TZ=UTC',
                                   '/usr/local/bin/node', '/opt/fixture/canary.mjs')
        expect(self.canary, 'CANARY_READY targets=8 controls=8')
        self.positive()
        self.control_image = image
        meter_mode = ['management'] if self.management is not None else []
        self.mid = docker('create', '-i', *opts, '--user', '0:0', '--cap-add', 'NET_RAW',
                          '--network', 'container:'+self.cid, '--memory', '64m',
                          '--pids-limit', '4', '--entrypoint', '/opt/meter', image, *meter_mode)
        require(re.fullmatch('[0-9a-f]{64}', self.mid), 'observer id')
        self.ids.append(self.mid)
        check_container(image, self.mid, 'meter', self.cid)
        require(docker('inspect', '-f', fmt, self.mid) == image+' none container:'+self.cid+' true',
                'observer config')
        self.sensor = launch(['start', '-a', '-i', self.mid])
        self.procs.append(self.sensor)
        expect(self.sensor, 'READY')
        print('METER_READY target_network=none observer_shared_net_only=1')
        self.verified_image = image
        self.before = boundary(self, 'pre', omit_pre, send, line)
        self.ping()

    def owner(self, *args):
        return docker('exec', '--user', '12010:12010', self.cid, *args)

    def counters(self):
        try:
            counters = self.interfaces.read()
            for network in self.quiet_networks:
                network.read()
            return counters
        except Exception:
            self.stopped = True
            raise

    def process(self, uid, *args, err=None):
        p = launch(['exec', '-i', '--user', f'{uid}:{uid}', self.cid, *args], err)
        self.procs.append(p)
        return p

    def ping(self, *, reconcile=False):
        if self.stopped:
            raise MeterLost('already stopped')
        try:
            self._heartbeat()
            if reconcile:
                self.measure_work()
        except (MeterLost, OSError, RuntimeError, ValueError, sp.TimeoutExpired) as exc:
            # One-way latch. Never try to replace the sensor or repeat the grant.
            self.stopped = True
            if self.waiting and not self.handoff:
                self.cancel_gateway()
            raise MeterLost('meter check failed') from exc

    def cancel_gateway(self):
        require(self.stopped and self.waiting and not self.handoff and not self.cancelled, 'cancel stage')
        require(self.roles[12003].poll() is None, 'gateway already stopped')
        docker('exec', '--user', '12003:12003', self.cid, '/bin/sh', '-ec',
               'kill -KILL "$1"', 'cancel', self.gateway_pid)
        self.cancelled = True

    def measure_work(self):
        pending = (self.approval is not None and self.approval.mode == 'permit_pending'
                   and self.waiting and self.cancelled and self.stopped and self.origin_verified
                   and not self.released and not self.received and not self.injected)
        require((self.received or pending or (self.tls_rejected and self.stopped and self.origin_verified))
                and not self.handoff and self.sample is None, 'count stage')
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

    def launch_roles(self, fault_uid, action):
        require(not self.stopped and self.boundaries == ['pre'], 'missing start control')
        self.watch.open(self)
        self.roles = {uid: self.watch.launch(self, uid, action if uid == fault_uid else 'watch')
                      for uid in ROLES}
        for uid, p in self.roles.items():
            expect(p, f'PRE uid={uid} gid={uid} extra_fds=0 peers=3 files=EACCES unix=EACCES')
        self.broker = self.roles[12001]

    def begin(self, mode):
        if self.final_case == 'final_direct':
            self.launch_roles(12003, 'final_direct')
        else:
            self.launch_roles(*FAULTS.get(mode, (None, 'watch')))
        expect(self.broker, 'ALL_LOCKED roles=4')
        self.positive()
        self.ping()
        self.watch.check_all(self, 1)
        require(self.counters() == self.before, 'traffic before grant')
        print('ALL_LOCKED roles=4 traffic_before_grant=0')

    def advance(self, tag):
        self.ping()
        require(all(p.poll() is None for p in self.procs), 'stopped before boundary')
        require(tag in (b'G', b'H', b'M', b'F'), 'unknown broker command')
        if tag in (b'G', b'H'):
            require((tag == b'H') == (self.approval is not None and
                     self.approval.mode == 'permit_handoff'), 'wrong grant channel')
            require(self.grants == 0 and self.boundaries == ['pre'], 'invalid grant')
            grant_check(self)
            route_policy.before_grant(self)
            if self.approval is not None:
                self.approval.authorize(self)
            self.grants += 1
        send(self.broker, tag)

    def receive_prefix(self):
        self.ping()
        require(self.waiting and not self.released and self.grants == 1, 'prefix state')
        self.owner('touch', '/tmp/key-owner/prefix')
        expect(self.roles[12003], 'PREFIX_RECEIVED body=32 declared=59')
        print('PREFIX_RECEIVED body=32 declared=59 tls=verified')

    def finish_origin(self, mode=None):
        self.owner('touch', '/tmp/key-owner/stop')
        if mode in REDIRECTS:
            record = 'REDIRECT_ORIGIN exact_request=1 extra_bytes=0'
            expect(self.server, record)
            print(record)
        if self.final_case:
            final.count(self)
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
        self.watch.check_all(self, 2)
        if self.management is not None:
            self.management.verify(self)
        self.handoff = True
        send(gateway, b'C')

    def start_request(self):
        self.advance(b'G')
        self.owner('/bin/sh', '-ec', 'for i in $(seq 1 120); do '
                   'test ! -f /tmp/key-owner/request || exit 0; sleep 0.05; done; exit 1')
        self.positive()
        self.waiting = True
        self.advance(b'M')
        expect(self.broker, 'IN_FLIGHT roles=4 checked=4')
        self.watch.check_all(self, 2)
        self.positive()

    def complete(self, mode):
        if self.management is not None:
            overlap(self)
        elif mode != 'pending':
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
        self.watch.check_all(self, 3, final=True)
        self.close_completed(mode)
        require(self.boundaries == ['pre', 'post'] and not self.stopped and self.origin_verified
                and self.watch.complete, 'incomplete controls')
        return observation

    def close_completed(self, mode):
        self.positive()
        self.finish_origin(mode)
        self.positive()
        require(self.checks == 8 and self.grants == 1, 'fixture totals')
        arrivals = review(self, self.review_case) if self.review_case else 8
        if mode == permit.PAIR:
            arrivals = 12
        self.cleanup_owners(arrivals)
        if not self.stopped:
            self.ping()
        audit(self, mode)
        boundary(self, 'post', mode == 'missing_post', send, line)
        send(self.sensor, b'F')
        result = line(self.sensor, 'meter summary')
        finish(self.sensor, 'meter')
        packet_check(result, self.sample)
        self.finish_canary()
        if self.approval is not None:
            self.approval.verify(self)
        if self.review_case:
            report(self.review_case)
        print('ORIGIN_PASS tcp=1 tls=1 valid_get=1 canary_controls=16 canary_arrivals=0')
        if mode not in REDIRECTS:
            print(f'ROLES_PASS roles=4 checks=12 db_owner={arrivals} key_owner=8 unexpected_db=0 grants=1')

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
    late = mode in ('late', 'silent', 'missing_mid', 'identity_late', 'management_late')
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
    if mode == 'missing_mid':
        audit_rejection(trial, mode)
    else:
        trial.watch.check_all(trial, 2, final=True)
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
    if mode in ('missing_mid','identity_late','management_late'):
        audit(trial, mode)
        boundary(trial, 'post', False, send, line)
        send(trial.sensor, b'F')
        packet_check(line(trial.sensor, 'rejected meter'), trial.sample)
        finish(trial.sensor, 'rejected meter')
    trial.finish_canary()
    print('CANCEL_PASS stopped_roles=4 analyzer_eof=1 analyzer_bytes=0 broker_results=0')
    if mode == 'silent':
        print('SILENT_PASS omitted=1 grants=1 valid_get=1 handoffs=0 retries=0 final_meter=mismatch')
    elif mode == 'late':
        print('LATE_PASS grants=1 valid_get=1 handoffs=0 retries=0 final_meter=unavailable')
    elif not late:
        print('HELD_PASS grants=1 valid_get=1 ' + amount + ' retries=0 final_meter=unavailable')


def run(image, case):
    # All three local 302 trials use exactly the same server and roles.
    interrupt = REVIEWS[case][0] if case in REVIEWS else INTERRUPTIONS.get(case)
    mode = 'redirect_local' if interrupt else final.CASES.get(case, case)
    with trace_directory() as tmp:
        trial = Trial(tmp, mode, interrupt)
        if case in final.CASES:
            trial.final_case = case
            trial.approval = final.FinalApproval(case)
        if case in REVIEWS:
            trial.review_case = case
            trial.approval.extended = True
        try:
            print('CASE '+case, flush=True)
            interrupted = mode in ('pending', 'partial')
            try:
                trial.start(image, observe_close=interrupted or mode == 'permit_pending',
                            omit_pre=mode == 'missing_pre',
                            redirect=mode if mode in REDIRECTS else None,
                            tls_case=mode if mode in TLS_ERRORS else None)
                if mode in PRECHECK:
                    c2_trial.startup(trial, mode)
                    return
                if mode in ('duplicate', 'missing_trace'):
                    stopped_trace(trial, mode)
                    return
                trial.begin(mode)
                if case in admin.CASES:
                    return admin.exercise(trial, case)
                if mode == 'before':
                    lose_meter(trial)
                if mode in TLS_ERRORS:
                    c2_trial.tls(trial, mode)
                    return
                if mode in permit.WITHDRAW:
                    return permit.withdrawn(trial, mode)
                if mode == 'permit_handoff':
                    return handoff_trial.interrupt(trial)
                trial.start_request()
                if mode == 'permit_pending':
                    return handoff_trial.pending(trial)
                if mode in REDIRECTS:
                    reject_redirect(trial, mode)
                    if trial.final_case:
                        print(final.RESULTS[case])
                    return
                result = trial.complete(mode)
            except ApprovalStopped:
                close_stale(trial, mode)
            except RejectedLedger as err:
                verify_stop(trial, mode, str(err))
            except TraceError as err:
                require(trial.stopped and trial.grants == 1 and not trial.watch.complete and
                        trial.received and trial.sample and trial.sample[0] == trial.sample[1],
                        'unrelated trace error')
                if mode == 'missing_mid' and str(err) == 'sequence':
                    trial.cancel_gateway()
                    verify_cancel(trial, mode)
                elif mode == 'missing_end' and str(err) == 'incomplete' and trial.handoff:
                    audit_rejection(trial, mode)
                    trial.close_completed(mode)
                else:
                    raise
                print(f'WATCH_STOP_PASS case={mode} grants=1 valid_get=1 '
                      f'handoffs={int(trial.handoff)} released_results=0 retries=0')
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
                    close_ungranted(trial, True)
                    trial.verify_canary(2)
                    trial.finish_canary()
                    print('METER_STOP missing_ack grants=0 packets=0 requests=0')
                else:
                    raise
            else:
                require(mode in ('normal',permit.PAIR) and result == 'OBSERVED manual_review_required',
                        'unexpected completed observation')
                if case == 'normal':
                    tasks, events = trial.watch.identity_counts()
                    print(f'IDENTITY_PASS roots=4 children=4 tasks={tasks} events={events} '
                          'independent_roots=4 missing=0 conflicts=0')
                if trial.final_case:
                    print(final.RESULTS[case])
                else:
                    print(permit.PAIR_OK if mode == permit.PAIR else 'SPLIT_PASS body=59 result=manual_review_required')
        finally:
            try:
                if sys.exc_info()[0] is not None:
                    diagnose(trial.watch.path)
                else:
                    audit_logs(trial, case)
            finally:
                trial.remove()


REGRESSION = (*admin.CASES, *final.CASES, *permit.CASES, *PRECHECK, *TLS_ERRORS, 'duplicate', 'missing_trace', 'missing_mid', 'missing_end', 'normal',
                 'missing_pre', 'before', 'pending',
                 'partial', 'late', 'silent', 'missing_post', 'reset', 'unattributed', *REDIRECTS, *EDITS,
                 *INTERRUPTIONS)


def regression():
    for case in REGRESSION:
        run(sys.argv[1], case)


if __name__ == '__main__':
    os.umask(0o077)
    require(len(sys.argv) in (2,3) and re.fullmatch('sha256:[0-9a-f]{64}',sys.argv[1]), 'image')
    if len(sys.argv)==3:
        require(sys.argv[2] in REVIEWS, 'invalid review')
        run_child(run, sys.argv[1], sys.argv[2])
        sys.exit(0)
    run_suite(concurrent_reviews, sys.argv[1], regression)
    print('MEASURE_PASS before_grant_stop=1 pending_stop=1 partial_stop=1 late_stop=1 '
          'silent_stop=1 normal=1 missing_pre_stop=1 missing_post_stop=1 missing_trace_stop=1 duplicate_stop=1 '
          'missing_mid_stop=1 missing_end_stop=1 reset_stop=1 unattributed_stop=1 '
          f'redirect_stop={len(REDIRECTS)} approval_edit_stop={len(EDITS)} interrupted_stop={len(INTERRUPTIONS)} '
          f'review_cases={len(REVIEWS)} startup_stop={len(PRECHECK)} tls_stop={len(TLS_ERRORS)} '
          f'permit_cases={len(permit.CASES)} final_cases={len(final.CASES)} admin_cases={len(admin.CASES)}')
