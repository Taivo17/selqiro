"""Bounded controller I/O for the disposable Docker fixture."""
import os
import re
import select
import subprocess as sp
import time

from measurement_evidence import require


def docker(*args, timeout=20):
    if args[:1]==('create',):
        args = ('create','--pull=never',*args[1:])
    run = sp.run(['docker', *args], capture_output=True, timeout=timeout)
    if run.returncode and args[:2] == ('start', '-a'):
        stage = re.search(rb'^LOOPBACK_STOP line=[0-9]+$', run.stderr, re.M)
        if stage:
            raise RuntimeError(stage[0].decode('ascii'))
    if run.returncode and 'db-restart' in args and re.fullmatch(
            rb'RESTART_STOP line=\d{1,5}\n', run.stderr):
        raise RuntimeError(run.stderr.decode('ascii').strip())
    if run.returncode and 'db-check' in args:
        stage = re.fullmatch(rb'AUTH_STOP stage=(owner|approval|receipt|close) '
                             rb'sqlstate=([A-Z0-9]{5}|none) line=\d{1,5}\n', run.stderr)
        if stage:
            raise RuntimeError(stage[0].decode('ascii').strip())
    require(run.returncode == 0, f'docker {args[0]} code={run.returncode}')
    require(not run.stderr, 'unexpected command diagnostics')
    return run.stdout.decode().strip()


def launch(cmd, err=None):
    return sp.Popen(['docker', *cmd], stdin=sp.PIPE, stdout=sp.PIPE,
                    stderr=err if err is not None else sp.PIPE, bufsize=0)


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
