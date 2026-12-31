"""A3. Alter a private readout once, with four live roles waiting for permission."""
from contextlib import redirect_stdout
import io
import json
import os
from pathlib import Path
from unittest.mock import patch

import driver
import route_policy
from cleanup_checks import CLEAN, trace_directory
from cleanup_run import tagged
from log_audit import audit_logs
from measurement_evidence import require
from trace_trials import close_ungranted, finish_ungranted


CASES = ('v4_routes', 'v6_routes', 'v4_rules', 'v6_rules', 'omit_v4_rules', 'omit_v6_rules')
PASS = (b'A3_LIVE roles=4 controls=6 ipv4_routes=4 ipv6_routes=1 ipv4_rules=7 ipv6_rules=4 '
        b'forward=0 nft_tables=0 legacy_tables=0 v4_route_stop=1 v6_route_stop=1 '
        b'v4_rule_stop=1 v6_rule_stop=1 missing_v4_stop=1 missing_v6_stop=1 '
        b'grants=0 packets=0 tcp=0 tls=0 requests=0 drops=0 clean=6\n')


def damage(tables, case):
    # No link or route is ever created. Even the synthetic destination
    # exists only in this private in-memory copy, never in the namespace.
    changed = tables.copy()
    if case.startswith('omit_'):
        del changed[case.removeprefix('omit_')]
        return changed
    rows = json.loads(tables[case])
    if case == 'v4_routes':
        rows.append({'dst':'default','dev':'dummy0','gateway':'192.0.2.1','flags':[]})
        changed[case] = json.dumps(rows)
    elif case == 'v6_routes':
        rows.append({'dst':'2001:db8:900::/48', 'table':'900', 'dev':'dummy0',
                     'protocol':'static', 'metric':10, 'flags':[], 'pref':'medium'})
        changed[case] = json.dumps(rows)
    elif case in ('v4_rules','v6_rules'):
        rows.insert(0, {'priority':5, 'src':'all', 'table':'local'})
        changed[case] = json.dumps(rows)
    else:
        raise ValueError('unknown control')
    return changed


def reject(t, case):
    read = route_policy.read_tables
    send = driver.send
    injected = False

    def snapshot(trial):
        nonlocal injected
        require(trial is t and not injected and not t.grants and not t.stopped, 'route barrier')
        original = read(trial)
        route_policy.validate(original)
        changed = damage(original, case)
        injected = True
        return changed

    def guarded_send(process, tag):
        # Even a regression skipping the reader must not issue a real grant.
        require(process is not t.broker, 'broker reached during negative control')
        send(process, tag)

    with patch.object(route_policy, 'read_tables', snapshot), patch.object(driver, 'send', guarded_send):
        try:
            t.advance(b'G')
        except route_policy.RouteStop as exc:
            require(injected and str(exc) == case.removeprefix('omit_') and t.stopped and not t.grants and not t.handoff,
                    'wrong route failure')
        else:
            raise RuntimeError('invalid route evidence accepted')
    close_ungranted(t, True)
    finish_ungranted(t, 2)
    require(t.watch.complete and t.boundaries == ['pre','post'] and t.stopped
            and not t.grants and not t.handoff, 'route rejection not latched')


def verify(image, env):
    with patch.dict(os.environ, env):
        for case in CASES:
            with redirect_stdout(io.StringIO()) as private, trace_directory() as tmp:
                t = driver.Trial(tmp, 'routes')
                try:
                    t.start(image)
                    t.begin('routes')
                    require(t.watch.roots_verified and len(t.roles) == 4 and t.verified_image == image
                            and t.boundaries == ['pre'] and not t.stopped, 'route control startup')
                    reject(t, case)
                    audit_logs(t, 'routes')
                finally:
                    t.remove()
            rows = private.getvalue().splitlines()
            label = env['SELQIRO_TRIAL_LABEL']
            require(rows[-1] == CLEAN and rows.count('ALL_LOCKED roles=4 traffic_before_grant=0') == 1
                    and sum(row.startswith('LOG_PASS ') for row in rows) == 1
                    and not tagged(label) and not tagged(label, True)
                    and not list(Path(env['TMPDIR']).iterdir()), 'route cleanup')
    return PASS
