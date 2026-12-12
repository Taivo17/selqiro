"""One read-only catalog request and one exact, private report for this run."""
import datetime
import hashlib
import os
from pathlib import Path
import secrets
import sys

from selqiro_follow_catalog_support import Stop, require, directory
from selqiro_follow_catalog_environment import inspect_platform, clean_environment, read_local_state, pinned_cli, EXPECTED_PROJECT
from selqiro_follow_catalog_transport import process, require_command_cleanup
from selqiro_follow_catalog_reporting import save_json, publish_report
from selqiro_follow_catalog_parser import parse_catalog, summarize_catalog

REPORT_PREFIX = 'selqiro-jalgimise-kontroll-20261212-raport'
MAX_CATALOG_STDOUT = 1200000
QUERY_TIMEOUT = 50


def utc_now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds')


class Journal:
    def __init__(self, run_dir, run_id):
        self.directory, self.sequence, self.saved = run_dir, 0, None
        self.data = {'format': 'selqiro-legacy-following-catalog-report-20261212-v1',
                     'run_id': run_id, 'started_at_utc': utc_now(), 'finished_at_utc': None,
                     'status': 'LOCAL_CHECKS_PENDING', 'error_code': None, 'commands': [],
                     'scope': {'catalog_metadata_only': True, 'database_write_requested': False,
                               'application_rows_requested': False, 'raw_command_output_exported': False,
                               'environment_exported': False, 'retry_allowed': False},
                     'request': None, 'catalog': None, 'catalog_summary': None}

    def save(self):
        # A failed later replacement cannot destroy the last successfully saved
        # report: every checkpoint has a new name inside this run's private folder.
        self.sequence += 1
        path = self.directory / ('report-{:04d}.json'.format(self.sequence))
        try:
            require(not path.exists() and not path.is_symlink(), 'REPORT_PATH_ALREADY_EXISTS')
            saved = save_json(path, self.data)
        except (OSError, ValueError, Stop):
            raise OSError('REPORT_SAVE_FAILED') from None
        self.saved = saved


def create_journal(home):
    parent = home
    for part in ('Library', 'Application Support', 'Selqiro', 'legacy-following-audit'):
        parent = parent / part
        try:
            parent.mkdir(mode=0o700)
        except FileExistsError:
            pass
        else:
            _sync_directory(parent.parent)
        directory(parent, 'REPORT_DIRECTORY_INVALID')
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%SZ')
    run_id = 'run-' + stamp + '-' + secrets.token_hex(8)
    run_dir = parent / run_id
    try:
        run_dir.mkdir(mode=0o700)
    except OSError:
        raise Stop('REPORT_DIRECTORY_CREATE_FAILED') from None
    _sync_directory(parent)
    directory(run_dir, 'REPORT_DIRECTORY_INVALID')
    return Journal(run_dir, run_id)


def _sync_directory(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def prepare_query(template, journal, nonce):
    require(type(template) is bytes and len(template) <= 128 * 1024, 'CATALOG_QUERY_TEMPLATE_INVALID')
    require(template.count(b'__RUN_NONCE__') == 2 and b'\0' not in template, 'CATALOG_QUERY_TEMPLATE_INVALID')
    statement = template.replace(b'__RUN_NONCE__', nonce.encode('ascii'))
    executed = (b"BEGIN READ ONLY;\nSET LOCAL statement_timeout='15s';\n"
                b"SET LOCAL lock_timeout='3s';\nSET LOCAL search_path=pg_catalog;\n"
                + statement.rstrip() + b'\nROLLBACK;\n')
    path = journal.directory / 'read-only-catalog.sql'
    fd = None
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, 'wb') as stream:
            fd = None
            stream.write(executed)
            stream.flush()
            os.fsync(stream.fileno())
    except OSError:
        raise Stop('CATALOG_QUERY_WRITE_FAILED') from None
    finally:
        if fd is not None:
            os.close(fd)
    return path, {'template_sha256': hashlib.sha256(template).hexdigest(),
                  'executed_sql_sha256': hashlib.sha256(executed).hexdigest(),
                  'executed_sql_bytes': len(executed)}


def _may_reveal(journal):
    try:
        require_command_cleanup(journal)
        return True
    except Stop:
        return False


def run(root_dir, verified_files):
    journal, context, error = None, None, None
    try:
        context = inspect_platform()
        journal = create_journal(context['home'])
        journal.save()
        require(len(sys.argv) == 1, 'ARGUMENTS_NOT_SUPPORTED')
        root_dir = directory(Path(root_dir), 'PACKAGE_DIRECTORY_INVALID')
        require(type(verified_files) is dict and all(type(verified_files.get(name)) is bytes
                for name in ('catalog-query.sql', 'cli-pin.json', 'manifest.json')),
                'SEALED_PACKAGE_BYTES_REQUIRED')
        journal.data['package_manifest_sha256'] = hashlib.sha256(verified_files['manifest.json']).hexdigest()
        repository, home = context['repository'], context['home']
        local_env = clean_environment(home)
        print('Kontrollin olemasolevat projekti ja fikseeritud kataloogilugejat.', flush=True)
        journal.data['local_before'] = read_local_state(journal, repository, local_env, 'before')
        pin = pinned_cli(home, verified_files['cli-pin.json'])
        journal.data['cli_pin'] = {'version': pin['version'], 'files': pin['files']}
        nonce = secrets.token_hex(16)
        sql_path, sql_evidence = prepare_query(verified_files['catalog-query.sql'], journal, nonce)
        journal.data.update(status='READ_ONLY_REQUEST_INTENT_RECORDED', request={
            'run_nonce': nonce, 'project_ref': EXPECTED_PROJECT, 'read_only': True,
            'intent_recorded_at_utc': utc_now(), 'timeout_seconds': QUERY_TIMEOUT,
            'stdout_limit_bytes': MAX_CATALOG_STDOUT, 'status': 'intent_recorded', **sql_evidence})
        journal.save()
        argv = [str(pin['entrypoint']), '--workdir', str(repository), '--profile', 'supabase',
                '--agent', 'no', '--output', 'json', '--output-format', 'json', 'db', 'query',
                '--linked', '--project-ref', EXPECTED_PROJECT, '--file', str(sql_path)]
        print('Loen ühe piiratud päringuga jälgimise serverikataloogi.', flush=True)
        raw = process(journal, 'catalog_read', argv, repository,
                      clean_environment(home, pin['sidecar']), timeout=QUERY_TIMEOUT,
                      maximum=MAX_CATALOG_STDOUT)
        journal.data['request']['status'] = 'returned_with_confirmed_process_completion'
        journal.data['local_after'] = read_local_state(journal, repository, local_env, 'after')
        require(journal.data['local_after'] == journal.data['local_before'], 'LOCAL_STATE_CHANGED')
        catalog = parse_catalog(raw, nonce)
        del raw
        summary = summarize_catalog(catalog)
        require(type(summary) is dict and type(summary.get('complete')) is bool
                and type(summary.get('limitations')) is list, 'CATALOG_SUMMARY_INVALID')
        journal.data.update(catalog=catalog, catalog_summary=summary)
        journal.save()
        journal.data['status'] = ('READ_ONLY_CATALOG_CAPTURED' if summary['complete']
                                  else 'PARTIAL_CATALOG_CAPTURED')
    except KeyboardInterrupt:
        error = 'INTERRUPTED'
    except Stop as failure:
        error = failure.code
    except OSError:
        error = 'LOCAL_IO_OR_REPORT_SAVE_FAILED'
    except Exception:
        error = 'LOCAL_CHECK_FAILED'

    if error is not None:
        print('STOP: ' + error, flush=True)
    if journal is None:
        print('Raportit ei loodud. Saada ülal olev STOP-rida.', flush=True)
        return 1

    if error is not None:
        journal.data.update(status='STOPPED', error_code=error)
    journal.data['finished_at_utc'] = utc_now()
    possibly_stale = False
    try:
        journal.save()
    except OSError:
        possibly_stale = True
        if error is None:
            error = 'FINAL_REPORT_SAVE_FAILED'
            print('STOP: ' + error, flush=True)
    if journal.saved is None:
        print('Raportit ei salvestatud. Saada ülal olev STOP-rida.', flush=True)
        return 1
    try:
        publish_report(journal.saved, context['home'] / 'Downloads', REPORT_PREFIX,
                       possibly_stale=possibly_stale, reveal=_may_reveal(journal))
    except Exception:
        print('STOP: REPORT_HANDOFF_FAILED', flush=True)
        print('Kontrollitud raportit ei saanud väljastada. Saada STOP-rida.', flush=True)
        return 1
    if error is not None:
        return 1
    if journal.data['status'] == 'PARTIAL_CATALOG_CAPTURED':
        print('Piiratud kataloog on salvestatud. Puuduvad või üle piiri osad vajavad ülevaatust.', flush=True)
        return 2
    print('Kirjutusvaba kataloog on salvestatud. Andmebaasi muudatusi ei tehtud.', flush=True)
    return 0
