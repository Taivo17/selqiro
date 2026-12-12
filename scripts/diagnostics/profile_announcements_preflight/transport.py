"""Bounded commands with observed completion; never signal a reaped group."""
import datetime
import hashlib
import json
import math
import os
import re
import selectors
import signal
import subprocess
import threading
import time

from selqiro_announcement_diagnostic_support import Stop, require
from selqiro_announcement_diagnostic_process_snapshot import defer_spawn_interrupt, errno_record
from selqiro_announcement_diagnostic_process_cleanup import finish

MAX_OUTPUT = 256 * 1024
MAX_STDOUT = 8 * 1024 * 1024
MAX_STDERR = 128 * 1024
PROGRESS_SECONDS = 10
POLL_SECONDS = 0.2

from selqiro_announcement_diagnostic_error_summary import safe_error_summary


def utc_now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds")


def progress(elapsed, timeout):
    """Only fixed wording and numeric duration; never a command or its output."""
    try:
        print("Ootan käsu tulemust… {} / {:g} s.".format(int(elapsed), timeout), flush=True)
    except OSError:
        # A closed terminal must not change the captured command's outcome.
        pass


def save(journal):
    try:
        journal.save()
    except OSError:
        raise Stop("COMMAND_JOURNAL_WRITE_FAILED") from None


def terminate(child):
    """Compatibility helper; detailed evidence is recorded by process()."""
    return finish(child)[0]


def require_command_cleanup(journal):
    """No later command after unknown cleanup, failed close or cleanup errors."""
    commands = journal.data.get('commands')
    require(type(commands) is list and all(type(row) is dict for row in commands),
            'COMMANDS_INVALID')
    require(not journal.data.get('process_cleanup_unconfirmed'),
            'CLI_PREVIOUS_TERMINATION_UNCONFIRMED')
    for row in commands:
        evidence = row.get('process_completion', {})
        require(type(evidence) is dict and row.get('status') != 'running'
                and row.get('cleanup_status') != 'unconfirmed'
                and evidence.get('stream_close') != 'failed' and not evidence.get('errors'),
                'CLI_PREVIOUS_TERMINATION_UNCONFIRMED')


def process(journal, label, argv, cwd, env, *, timeout, maximum=MAX_OUTPUT, ok=(0,)):
    """Return bounded stdout only after confirmed local process-group cleanup.

    The caller must strictly parse the return value. No argv, environment or raw
    output is written to the journal. No request is retried; callers own independent read sequencing.
    Stream hashes cover observed bytes, including the one-byte overflow sentinel.
    A stream is complete only after observed EOF; otherwise its hash is a prefix.
    """
    require(type(timeout) in (int, float) and math.isfinite(timeout) and timeout > 0,
            "CLI_DEADLINE_INVALID")
    require(type(maximum) is int and 0 < maximum <= MAX_STDOUT, "CLI_OUTPUT_BOUND_INVALID")
    require(type(label) is str and re.fullmatch("[a-z][a-z0-9_]{0,63}", label),
            "CLI_STAGE_INVALID")
    require(threading.current_thread() is threading.main_thread(), "CLI_MAIN_THREAD_REQUIRED")
    require_command_cleanup(journal)
    started = time.monotonic()
    deadline = started + timeout
    row = {"stage": label, "status": "running", "exit_code": None,
           "started_at_utc": utc_now(), "finished_at_utc": None,
           "elapsed_seconds": 0.0, "timeout_seconds": timeout, "error_code": None,
           "stdout_bytes": 0, "stderr_bytes": 0, "cleanup_status": "not_started",
           "stdout_limit_bytes": maximum, "stderr_limit_bytes": MAX_STDERR}
    journal.data["commands"].append(row)
    save(journal)  # A command cannot start without its durable intent.
    buffers = {"stdout": bytearray(), "stderr": bytearray()}
    counts = {"stdout": 0, "stderr": 0}
    limits = {"stdout": maximum, "stderr": MAX_STDERR}
    hashes = {stream: hashlib.sha256() for stream in buffers}
    complete = {"stdout": False, "stderr": False}
    child, error, interrupted = None, None, False
    operation = 'spawn'
    next_progress = started + PROGRESS_SECONDS

    def remaining():
        nonlocal next_progress
        current = time.monotonic()
        require(current < deadline, "CLI_TIMEOUT")
        if current >= next_progress:
            progress(current - started, timeout)
            next_progress = current + PROGRESS_SECONDS
        return deadline - current

    try:
        remaining()
        # The context exits only after this local assignment is complete.
        with defer_spawn_interrupt():
            child = subprocess.Popen(argv, cwd=str(cwd), env=env, stdin=subprocess.DEVNULL,
                                     stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                     start_new_session=True, close_fds=True)
        row['spawn'] = {'pid': child.pid, 'expected_pgid': child.pid, 'new_session_requested': True}
        save(journal)
        operation = 'stream_capture'
        with selectors.DefaultSelector() as selector:
            selector.register(child.stdout, selectors.EVENT_READ, "stdout")
            selector.register(child.stderr, selectors.EVENT_READ, "stderr")
            while selector.get_map():
                events = selector.select(min(POLL_SECONDS, remaining()))
                remaining()
                for key, _ in events:
                    stream = key.data
                    # One excess byte detects overflow without retaining a large block.
                    block = os.read(key.fileobj.fileno(), min(65536, limits[stream] - counts[stream] + 1))
                    if not block:
                        complete[stream] = True
                        selector.unregister(key.fileobj)
                        continue
                    counts[stream] += len(block)
                    hashes[stream].update(block)
                    room = limits[stream] - len(buffers[stream])
                    buffers[stream].extend(block[:room])
                    require(counts[stream] <= limits[stream], "CLI_OUTPUT_LIMIT")
            # Closed pipes do not mean the launcher has exited. Keep progress and
            # the same deadline while waiting; no unbounded wait or new deadline.
            operation = 'child_wait'
            while True:
                wait_for = min(POLL_SECONDS, remaining())
                try:
                    child.wait(timeout=wait_for)
                    remaining()
                    break
                except subprocess.TimeoutExpired:
                    pass
        require(child.returncode in ok, "CLI_EXECUTION_FAILED")
    except KeyboardInterrupt:
        interrupted = True
        error = "INTERRUPTED"
    except Stop as failure:
        error = failure.code
    except subprocess.TimeoutExpired:
        error = "CLI_TIMEOUT"
    except (OSError, subprocess.SubprocessError) as failure:
        row["local_error"] = errno_record(operation, failure)
        error = "CLI_LOCAL_EXECUTION_FAILED"
    except Exception:
        # Do not label an unexpected local transport failure as a successful command.
        error = "CLI_LOCAL_EXECUTION_FAILED"
    finally:
        # Cleanup precedes both the final report and any returned bytes/error.
        cleanup, cleanup_evidence = finish(child)
        row["process_completion"] = cleanup_evidence
        if cleanup == "unconfirmed":
            if error is not None:
                row["primary_error_code"] = error
            error = "CLI_TERMINATION_NOT_CONFIRMED"
        if cleanup == "confirmed" and cleanup_evidence['stream_close'] == 'failed':
            error = error or 'CLI_STREAM_CLOSE_FAILED'
        if cleanup == "confirmed" and cleanup_evidence.get('errors'):
            error = error or 'CLI_PROCESS_CLEANUP_ERRORS'
        row.update(status="ok" if error is None else "failed_no_raw_output_exported",
                   exit_code=child.returncode if child is not None else None,
                   finished_at_utc=utc_now(),
                   elapsed_seconds=round(max(0.0, time.monotonic() - started), 3),
                   error_code=error, stdout_bytes=counts["stdout"], stderr_bytes=counts["stderr"],
                   cleanup_status=cleanup)
        for stream in buffers:
            row[stream + "_sha256"] = hashes[stream].hexdigest()
            row[stream + "_complete"] = complete[stream]
        if error is not None:
            row.update(safe_error_summary(buffers, complete))
        save(journal)
    if error is not None:
        if interrupted and error == "INTERRUPTED":
            raise KeyboardInterrupt
        raise Stop(error) from None
    return bytes(buffers["stdout"])
