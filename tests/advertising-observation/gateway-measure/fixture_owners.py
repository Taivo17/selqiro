"""Paired owner and canary checks on the disposable fixtures only."""
from driver_io import docker, send, expect, finish
from measurement_evidence import require


class FixtureOwners:
    def control(self, uid, *args):
        # Paired setup observes the real per-destination cooldown before arming.
        timeout = 105 if uid == 1000 and args == ('db-check', '0', 'prepare_review') else 45
        result = docker('exec', '--user', f'{uid}:{uid}', self.cid, '/usr/bin/env', '-i',
                        'PATH=/usr/local/bin:/usr/bin:/bin', 'LANG=C', 'TZ=UTC', 'HOME=/tmp',
                        '/usr/local/bin/node', '/opt/fixture/owner.mjs', *args, timeout=timeout)
        if uid == 1000 and len(args) == 3 and args[0] == 'db-stop':
            require(result == 'LOG_DB_CLEAN', 'missing log evidence')
            return
        if uid == 1000 and len(args) == 3 and args[0] == 'db-check':
            if args[2] in ('prepare', 'prepare_review', 'prepare_pair', 'prepare_final', 'prepare_distinct', 'prepare_admin', 'recover'):
                require(result.endswith(' PROBED'), 'missing privacy probe')
                self.log_probes += 1
                return result.removesuffix(' PROBED')
            return result
        require(result == 'OK', 'owner check')

    def positive(self):
        # The first owner check precedes the listener. Pair every subsequent
        # denial with live owner access before accepting it as evidence.
        if self.canary is not None:
            send(self.canary, b'P')
            expect(self.canary, f'CANARY_DENIED {self.checks}')
        self.control(12010, 'key-check')
        if self.approval is None:
            self.control(1000, 'db-check', str(self.checks))
        else:
            self.approval.check(self)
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

    def stop_database(self, arrivals):
        require(not self.log_scanned, 'duplicate log scan')
        recovered = bool(self.approval and self.approval.interrupt)
        self.control(1000, 'db-stop', str(arrivals), str(int(recovered)))
        self.log_scanned = True

    def stop_keys(self):
        self.owner('rm', '/tmp/fixture-ca.pem')
        self.control(12010, 'key-stop')
        self.owner('/bin/sh', '-ec', 'test ! -e /tmp/key-owner && test ! -e /tmp/db-owner '
                   '&& test ! -e /tmp/fixture-ca.pem')

    def cleanup_owners(self, arrivals=8):
        require(self.checks == 8, 'owner totals')
        require(arrivals in (8, 12, 14), 'owner arrivals')
        self.stop_database(arrivals)
        self.stop_keys()
        self.verify_canary(7)
