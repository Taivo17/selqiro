"""Remove only the verified-image receipt at the last live pre-grant barrier."""
from contextlib import redirect_stdout
import io
import os
from pathlib import Path
from unittest.mock import patch

from cleanup_checks import CLEAN, trace_directory
from cleanup_run import tagged
from driver import Trial
from image_gate import Stop, TICKET, need, require_ticket
from log_audit import audit_logs
from trace_trials import close_ungranted, finish_ungranted


PASS = (b'A2_LIVE roles=4 rights_checked=4 receipt_lost=1 grants=0 packets=0 '
        b'tcp=0 tls=0 requests=0 drops=0 clean=1\n')


def verify(image,env):
    with patch.dict(os.environ,env), redirect_stdout(io.StringIO()) as private:
        with trace_directory() as tmp:
            t = Trial(tmp,'image_receipt')
            try:
                t.start(image)
                t.begin('image_receipt')
                require_ticket(image)
                need(t.watch.roots_verified and t.verified_image==image and not t.stopped,'start')
                del os.environ[TICKET]
                try:
                    t.advance(b'G')
                except Stop as exc:
                    need(str(exc)=='image_receipt' and t.stopped and t.grants==0,'receipt')
                else:
                    raise Stop('unverified_grant')
                close_ungranted(t,True)
                finish_ungranted(t,2)
                audit_logs(t,'image_receipt')
            finally:
                t.remove()
        rows = private.getvalue().splitlines()
        need(rows[-1]==CLEAN and rows.count('ALL_LOCKED roles=4 traffic_before_grant=0')==1
             and t.boundaries==['pre','post'] and t.watch.complete
             and not tagged(env['SELQIRO_TRIAL_LABEL']) and not list(Path(env['TMPDIR']).iterdir()),
             'receipt_cleanup')
    return PASS
