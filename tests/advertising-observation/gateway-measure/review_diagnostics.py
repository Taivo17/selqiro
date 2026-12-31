"""Private subprocess protocol. Only local constants can become review diagnostics."""
from contextlib import contextmanager
from itertools import product
from pathlib import Path
import sys

from cleanup_checks import CLEAN

REVIEWS = {
    'review_confirmed': ('before_commit', 'clean', 'CONFIRMED'),
    'review_abort': ('before_write', 'clean', 'UNPROVEN'),
    'review_threat': ('before_commit', 'threat', 'THREAT'),
    'review_failure': ('before_write', 'failure', 'FAILED'),
}

# One short-lived driver per case. Both driver levels use this same table,
# independent of output bytes, exception messages and database replies.
CHECKS = (
    'setup', 'roles', 'request', 'redirect', 'approval', 'recovery', 'interruption',
    'meter', 'traffic', 'early', 'window', 'start_check', 'finish', 'inspect_check',
    'confirmation', 'read_receipt', 'final_controls', 'log_audit', 'cleanup',
    'launch', 'exit', 'stderr', 'header', 'trailer', 'encoding', 'unexpected',
)
CODES = dict(enumerate(product(REVIEWS, CHECKS), start=10))
STATUS = {pair: code for code, pair in CODES.items()}
if len(STATUS) != len(CODES) or max(CODES) >= 125:
    raise RuntimeError('invalid review protocol')


class FailedCheck(RuntimeError):
    pass


@contextmanager
def checking(check):
    try:
        yield
    except FailedCheck:
        raise
    except Exception:
        raise FailedCheck(check) from None


# Outside the recheck steps use actual local frames, never parse apparent
# filenames, line numbers or codes in an exception message.
SITES = {
    ('driver', 'start'): 'setup', ('driver', 'begin'): 'roles',
    ('driver', 'start_request'): 'request', ('redirect_trial', 'reject_redirect'): 'redirect',
    ('interruption', 'settle'): 'recovery', ('approval_probe', 'check'): 'approval',
    ('driver', 'measure_work'): 'meter',
    ('driver', 'close_completed'): 'final_controls', ('log_audit', 'audit_logs'): 'log_audit',
    ('driver', 'remove'): 'cleanup', ('cleanup_checks', 'trace_directory'): 'cleanup',
}


def failed_check(error):
    if isinstance(error, FailedCheck) and len(error.args) == 1 and error.args[0] in CHECKS:
        return error.args[0]
    check = 'unexpected'
    tb = error.__traceback__
    while tb:
        code = tb.tb_frame.f_code
        site = (Path(code.co_filename).stem, code.co_name)
        check = SITES.get(site, check)
        tb = tb.tb_next
    return check


def run_child(run, image, case):
    try:
        run(image, case)
    except Exception as error:
        sys.exit(STATUS[case, failed_check(error)])


class ReviewStop(ValueError):
    def __init__(self, status):
        self.status = status
        super().__init__('review stopped')

    def public_line(self):
        case, check = CODES[self.status]
        return f'LOG_STOP case={case} check={check} report_withheld=1\n'.encode('ascii')


def checked_child(case, result):
    def stop(check):
        raise ReviewStop(STATUS[case, check])

    if result.stderr:
        stop('stderr')
    if result.returncode:
        # A child cannot attribute its own failure to another case.
        if CODES.get(result.returncode, (None,))[0] != case:
            stop('exit')
        raise ReviewStop(result.returncode)
    if not result.stdout.startswith(('CASE '+case+'\n').encode()):
        stop('header')
    if not result.stdout.endswith((CLEAN+'\n').encode()):
        stop('trailer')
    try:
        return result.stdout.decode('ascii')
    except UnicodeError:
        stop('encoding')


def run_suite(run, *args):
    try:
        run(*args)
    except ReviewStop as stop:
        sys.exit(stop.status)


def review_failure(result):
    if result.returncode in CODES:
        if result.stderr:
            raise ValueError('invalid review channel')
        raise ReviewStop(result.returncode)
