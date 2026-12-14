"""Observe the accepted local revision and make one bounded read-only SQL request."""
import hashlib
import os
from pathlib import Path
import platform
import pwd
import re
import secrets
import sys

from selqiro_my_area_management_support import Stop, require, directory, regular, now, ORIGINS
from selqiro_my_area_management_cli import clean_environment, pinned_cli, project_link, PROJECT
from selqiro_my_area_management_reporting import publish_report
from selqiro_profile_announcements_transport import process, require_command_cleanup
from selqiro_photo_maintenance_probe_journal import Journal
from selqiro_photo_maintenance_probe_parser import contract, parse_response

BASE = '6f10bd2e1a4e6058451f693d84cb0c373069a8fb'
PREFIX = 'selqiro-pildihoolduse-kontroll-20261214-raport'


def inspect_platform():
    require(sys.version_info >= (3, 9) and sys.flags.isolated and sys.dont_write_bytecode,
            'PYTHON_ISOLATED_MODE_REQUIRED')
    require(platform.system() == 'Darwin' and platform.machine().lower() == 'arm64', 'MAC_ARM64_REQUIRED')
    require(os.getuid() == os.geteuid(), 'LOCAL_ACCOUNT_MISMATCH')
    home = Path(pwd.getpwuid(os.getuid()).pw_dir)
    require(home == Path('/Users/taivo'), 'LOCAL_HOME_MISMATCH')
    directory(home)
    return home


def local_state(journal, home, target, phase, sidecar):
    directory(target)
    project_link(target)
    env = clean_environment(home, sidecar)

    def git(stage, args, maximum=16384):
        return process(journal, phase + '_' + stage,
            ['/usr/bin/git', '--no-pager', '-C', str(target), '-c', 'core.hooksPath=/dev/null',
             '-c', 'core.fsmonitor=false'] + args, target, env, timeout=15, maximum=maximum)

    root = git('root', ['rev-parse', '--show-toplevel']).decode('utf-8').strip()
    require(root == str(target), 'REPOSITORY_PATH_MISMATCH')
    branch = git('branch', ['symbolic-ref', '--quiet', 'HEAD']).decode('ascii').strip()
    head = git('head', ['rev-parse', '--verify', 'HEAD']).decode('ascii').strip()
    require(branch == 'refs/heads/main' and head == BASE, 'ACCEPTED_MAIN_REQUIRED')
    remote = git('origin', ['config', '--get-all', 'remote.origin.url']).decode('utf-8').splitlines()
    require(len(remote) == 1 and remote[0] in ORIGINS, 'REMOTE_MISMATCH')
    status = git('status', ['status', '--porcelain=v1', '-z', '--untracked-files=normal'], maximum=256 * 1024)
    # This reader preserves even an existing dirty tree. It never writes to the repository.
    return {'branch': 'main', 'head': head, 'origin_verified': True,
            'worktree_clean': not bool(status), 'status_bytes': len(status),
            'status_sha256': hashlib.sha256(status).hexdigest()}


def prepare_query(raw, journal, nonce):
    require(type(raw) is bytes and 0 < len(raw) <= 128 * 1024
            and raw.count(b'__RUN_NONCE__') == 1 and b'\0' not in raw,
            'DIAGNOSTIC_QUERY_INVALID')
    require(b'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;' in raw
            and raw.rstrip().endswith(b'ROLLBACK;'), 'READ_ONLY_QUERY_REQUIRED')
    require(type(nonce) is str and re.fullmatch('[0-9a-f]{32}', nonce), 'DIAGNOSTIC_NONCE_INVALID')
    executed = raw.replace(b'__RUN_NONCE__', nonce.encode('ascii'))
    path = journal.directory / ('read-' + nonce + '.sql')
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'wb') as stream:
        stream.write(executed)
        stream.flush()
        os.fsync(stream.fileno())
    require(regular(path, 128 * 1024) == executed, 'DIAGNOSTIC_QUERY_CHANGED')
    return path, {'template_sha256': hashlib.sha256(raw).hexdigest(),
                  'executed_sql_sha256': hashlib.sha256(executed).hexdigest(),
                  'executed_sql_bytes': len(executed)}


def perform_read(home, journal, files):
    target = home / 'selqiro'
    expected = contract(files['expected-contract.json'], files['diagnostic.sql'])
    print('Kontrollin olemasolevat projekti ja fikseeritud andmebaasilugejat…', flush=True)
    pin = pinned_cli(home, files['cli-pin.json'])
    journal.data['cli_pin'] = {'version': pin['version'], 'files': pin['files']}
    journal.data['local_before'] = local_state(journal, home, target, 'before', pin['sidecar'])
    nonce = secrets.token_hex(16)
    query, evidence = prepare_query(files['diagnostic.sql'], journal, nonce)
    journal.data.update(status='read_intent_recorded', request_count=1, request={
        'run_nonce': nonce, 'project_ref': PROJECT, 'read_only': True,
        'started_at_utc': now(), 'finished_at_utc': None,
        'timeout_seconds': 50, 'stdout_limit_bytes': 64 * 1024,
        'status': 'intent_recorded', **evidence})
    journal.save()  # A repeated command returns this run, even after an interrupted request.
    argv = [str(pin['entrypoint']), '--workdir', str(target), '--profile', 'supabase',
            '--agent', 'no', '--output', 'json', '--output-format', 'json', 'db', 'query',
            '--linked', '--project-ref', PROJECT, '--file', str(query)]
    print('Loen ühe päringuga pildihoolduse õigused ja piiratud seisu-arvutuse tulemuse…', flush=True)
    try:
        raw = process(journal, 'photo_maintenance_read', argv, target,
                      clean_environment(home, pin['sidecar']), timeout=50, maximum=64 * 1024)
        journal.data['request']['status'] = 'returned_with_confirmed_process_completion'
        journal.data['result'] = parse_response(raw, nonce, expected)
        del raw
    except BaseException as error:
        journal.data['request']['status'] = 'result_not_confirmed'
        journal.data['request']['error_code'] = getattr(error, 'code', 'LOCAL_DIAGNOSTIC_ERROR')
        raise
    finally:
        journal.data['request']['finished_at_utc'] = now()
        if not journal.save_failed:
            journal.save()
    # No later subprocess is started if the read's process completion is uncertain.
    require_command_cleanup(journal)
    journal.data['local_after'] = local_state(journal, home, target, 'after', pin['sidecar'])
    require(journal.data['local_after'] == journal.data['local_before'], 'LOCAL_STATE_CHANGED')
    require(pinned_cli(home, files['cli-pin.json']) == pin, 'CLI_PIN_CHANGED_DURING_READ')
    journal.data['status'] = 'read_only_diagnostic_captured'


def main(manifest, manifest_sha256, files):
    home, journal, error, reused, stale = None, None, None, False, False
    try:
        require(len(sys.argv) == 1, 'ARGUMENTS_NOT_ALLOWED')
        require(manifest.get('production_commit') == BASE, 'PRODUCTION_BINDING_INVALID')
        home = inspect_platform()
        journal = Journal(home, manifest_sha256)
        if journal.data['request_count'] == 1:
            reused = True
            print('See kontroll on juba käivitatud. Saadan sama jooksu raporti; uut päringut ei tee.', flush=True)
        else:
            perform_read(home, journal, files)
            journal.data.update(error_code=None, finished_at_utc=now())
            journal.save()
    except KeyboardInterrupt:
        error = 'INTERRUPTED'
    except Exception as failure:
        code = getattr(failure, 'code', None)
        error = code if type(code) is str and re.fullmatch('[A-Z][A-Z0-9_]{0,127}', code) else 'LOCAL_DIAGNOSTIC_ERROR'
    if error is not None:
        print('STOP: ' + error, flush=True)
        if journal is not None:
            journal.data.update(status='stopped', error_code=error, finished_at_utc=now())
            try:
                journal.save()
            except Exception:
                stale = True
    if journal is None or journal.saved is None:
        print('Raportit ei loodud. Saada ülal olev STOP-rida.', flush=True)
        if journal is not None:
            journal.close()
        return 1
    try:
        try:
            require_command_cleanup(journal)
            reveal = True
        except Stop:
            reveal = False
        if error is None and not reused:
            print('VALMIS: ainult lugemise kontroll on salvestatud. Projekti ega andmebaasi sisu ei muudetud.', flush=True)
        publish_report(journal.saved, home / 'Downloads', PREFIX, possibly_stale=stale, reveal=reveal)
    except Exception:
        print('STOP: DIAGNOSTIC_REPORT_HANDOFF_FAILED', flush=True)
        error = error or 'DIAGNOSTIC_REPORT_HANDOFF_FAILED'
    finally:
        journal.close()
    return 0 if error is None and journal.data['status'] == 'read_only_diagnostic_captured' else 1
