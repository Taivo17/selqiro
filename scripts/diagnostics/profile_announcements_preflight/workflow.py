"""Preserve the stopped installation and obtain one bounded, read-only explanation."""
import hashlib
import os
from pathlib import Path
import platform
import pwd
import re
import secrets
import sys

from selqiro_announcement_diagnostic_support import Stop, require, read_regular, directory
from selqiro_announcement_diagnostic_reporting import publish_report
from selqiro_announcement_diagnostic_transport import process, require_command_cleanup, utc_now
from selqiro_announcement_diagnostic_journal import Journal
from selqiro_announcement_diagnostic_binding import bind_original
from selqiro_announcement_diagnostic_parser import load_contract, parse_response, summarize

PREFIX = 'selqiro-profiili-teadete-eelkontroll-20261212-raport'
PROJECT = 'vyjletlmwoiwxsnsunlm'
QUERY_TIMEOUT = 50


def inspect_platform():
    require(sys.version_info >= (3, 9) and sys.flags.isolated and sys.dont_write_bytecode,
            'PYTHON_ISOLATED_MODE_REQUIRED')
    require(platform.system() == 'Darwin' and platform.machine().lower() == 'arm64', 'MAC_ARM64_REQUIRED')
    require(os.getuid() == os.geteuid(), 'LOCAL_ACCOUNT_MISMATCH')
    home = Path(pwd.getpwuid(os.getuid()).pw_dir)
    require(home == Path('/Users/taivo'), 'LOCAL_HOME_MISMATCH')
    directory(home)
    return home


def prepare_query(raw, journal, nonce):
    require(type(raw) is bytes and 0 < len(raw) < 128 * 1024 and raw.count(b'__RUN_NONCE__') == 3,
            'DIAGNOSTIC_QUERY_INVALID')
    require(b'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;' in raw
            and raw.rstrip().endswith(b'ROLLBACK;'), 'READ_ONLY_QUERY_REQUIRED')
    executed = raw.replace(b'__RUN_NONCE__', nonce.encode('ascii'))
    require(type(nonce) is str and re.fullmatch('[0-9a-f]{32}', nonce), 'DIAGNOSTIC_NONCE_INVALID')
    path = journal.directory / ('read-only-preflight-' + nonce + '.sql')
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'wb') as stream:
        stream.write(executed)
        stream.flush()
        os.fsync(stream.fileno())
    require(read_regular(path, 128 * 1024) == executed, 'DIAGNOSTIC_QUERY_CHANGED')
    return path, {'executed_sql_bytes': len(executed),
                  'executed_sql_sha256': hashlib.sha256(executed).hexdigest(),
                  'template_sha256': hashlib.sha256(raw).hexdigest()}


def perform_read(home, journal, files):
    contract = load_contract(files['expected-contract.json'], files['diagnostic.sql'])
    target = home / 'selqiro'
    print('Kontrollin säilinud paigaldust, algset päevikut ja läbitud kontrolle…', flush=True)
    with bind_original(home) as original:
        require(original.package['release_id'] == contract['source']['manifest_sha256']
                and hashlib.sha256(original.package['database_files']['preflight.sql']).hexdigest()
                == contract['source']['preflight_sha256'], 'ORIGINAL_PREFLIGHT_BINDING_CHANGED')
        journal.data['local_before'] = original.verify_local()
        cli = original.modules['selqiro_profile_announcements_cli']
        cli.project_link(target)
        pin = cli.pinned_cli(home, original.package['database_files']['cli-pin.json'])
        journal.data['cli_pin'] = {'version': pin['version'], 'files': pin['files']}
        journal.save()
        nonce = secrets.token_hex(16)
        sql_path, sql_evidence = prepare_query(files['diagnostic.sql'], journal, nonce)
        original.check_unchanged()
        cli.project_link(target)
        journal.begin_request({'run_nonce': nonce, 'project_ref': PROJECT, 'read_only': True,
                               'status': 'intent_recorded', 'started_at_utc': utc_now(),
                               'timeout_seconds': QUERY_TIMEOUT, 'stdout_limit_bytes': 65536,
                               **sql_evidence})
        argv = [str(pin['entrypoint']), '--workdir', str(target), '--profile', 'supabase',
                '--agent', 'no', '--output', 'json', '--output-format', 'json', 'db', 'query',
                '--linked', '--project-ref', PROJECT, '--file', str(sql_path)]
        print('Loen ühe ainult lugemise päringuga eelkontrolli täpse tulemuse…', flush=True)
        try:
            raw = process(journal, 'preflight_diagnostic', argv, target,
                          cli.clean_environment(home, pin['sidecar']), timeout=QUERY_TIMEOUT, maximum=65536)
            journal.data['request']['status'] = 'returned_with_confirmed_process_completion'
            result = parse_response(raw, nonce, contract)
            del raw
            journal.data.update(result=result, result_summary=summarize(result))
        except BaseException as error:
            journal.data['request']['status'] = 'not_confirmed'
            journal.data['request']['error_code'] = getattr(error, 'code', 'LOCAL_DIAGNOSTIC_ERROR')
            raise
        finally:
            journal.data['request']['finished_at_utc'] = utc_now()
            # File reads only. Even a failed CLI response cannot justify changing
            # the original report, build, source, release guard or installation.
            original.check_unchanged()
            journal.data['local_after'] = original.verify_local()
            require(journal.data['local_after'] == journal.data['local_before'], 'LOCAL_EVIDENCE_CHANGED')
            cli.project_link(target)
            after_pin = cli.pinned_cli(home, original.package['database_files']['cli-pin.json'])
            require(after_pin == pin, 'CLI_PIN_CHANGED_DURING_DIAGNOSTIC')
            journal.data['original_evidence_unchanged'] = True
            journal.save()
        journal.data['status'] = 'READ_ONLY_DIAGNOSTIC_CAPTURED'


def run(root, files):
    home, journal, error, previous = None, None, None, False
    stale = False
    try:
        require(len(sys.argv) == 1, 'ARGUMENTS_NOT_ALLOWED')
        home = inspect_platform()
        journal = Journal(home, hashlib.sha256(files['manifest.json']).hexdigest())
        # A recorded intent counts as the sole attempt even if its response was
        # interrupted. A repeated command hands back that same run's report.
        if journal.data['request_count'] == 1:
            previous = True
            print('See kontroll on juba käivitatud. Saadan sama jooksu raporti; uut päringut ei tee.', flush=True)
        else:
            perform_read(home, journal, files)
            journal.data.update(error_code=None, finished_at_utc=utc_now())
            journal.save()
    except KeyboardInterrupt:
        error = 'INTERRUPTED'
    except Exception as failure:
        code = getattr(failure, 'code', None)
        error = code if type(code) is str and re.fullmatch('[A-Z][A-Z0-9_]{0,127}', code) else 'LOCAL_DIAGNOSTIC_ERROR'
    if error is not None:
        print('STOP: ' + error, flush=True)
        if journal is not None:
            journal.data.update(status='STOPPED', error_code=error, finished_at_utc=utc_now())
            try:
                journal.save()
            except Exception:
                stale = True
    if journal is None or journal.saved is None:
        print('Kontrolli raportit ei loodud. Saada ülal olev STOP-rida.', flush=True)
        if journal is not None:
            journal.close()
        return 1
    try:
        try:
            require_command_cleanup(journal)
            reveal = True
        except Stop:
            reveal = False
        if error is None and not previous:
            print('VALMIS: eelkontrolli diagnostika on salvestatud. Varasem paigaldus ja kontrollitõendid on säilinud.', flush=True)
        publish_report(journal.saved, home / 'Downloads', PREFIX, possibly_stale=stale, reveal=reveal)
    except Exception:
        print('STOP: DIAGNOSTIC_REPORT_HANDOFF_FAILED', flush=True)
        error = error or 'DIAGNOSTIC_REPORT_HANDOFF_FAILED'
    finally:
        journal.close()
    return 1 if error is not None or journal.data['status'] != 'READ_ONLY_DIAGNOSTIC_CAPTURED' else 0
