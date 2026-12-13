"""Continue the frozen application commit with current process and build evidence."""
from pathlib import Path
import re
import sys

from selqiro_announcement_readability_support import Stop, directory, environment, now, require
from selqiro_announcement_readability_journal import Journal
from selqiro_announcement_readability_git_guard import GitGuard
from selqiro_announcement_readability_reporting import publish_report
from selqiro_announcement_readability_continue_prior import PriorRelease
from selqiro_announcement_readability_continue_verification import ContinuationVerification
from selqiro_announcement_readability_continue_supervision import check_current_runtime

PREFIX = 'selqiro-teadete-loetavuse-jatk-20261213'
SAFE_ERROR_TYPES = frozenset({
    'OSError', 'PermissionError', 'FileNotFoundError', 'FileExistsError', 'NotADirectoryError',
    'IsADirectoryError', 'InterruptedError', 'BlockingIOError', 'TimeoutError', 'BrokenPipeError',
    'ConnectionError', 'ConnectionAbortedError', 'ConnectionRefusedError', 'ConnectionResetError',
    'ChildProcessError', 'ProcessLookupError', 'ValueError', 'TypeError', 'KeyError', 'IndexError',
    'RuntimeError', 'RecursionError', 'UnicodeError', 'UnicodeDecodeError', 'JSONDecodeError',
    'SubprocessError', 'TimeoutExpired', 'CalledProcessError', 'MemoryError', 'OverflowError',
})


def safe_local_error(error):
    name = type(error).__name__
    number = getattr(error, 'errno', None)
    return {'type': name if name in SAFE_ERROR_TYPES else 'local_error',
            'errno': number if type(number) is int else None,
            'message_exported': False}


def record_stop(journal, code, error=None):
    if journal is None or journal.save_failed:
        return
    journal.data.update(last_stop=code, last_stop_at=now())
    if error is not None:
        journal.data['local_error'] = safe_local_error(error)
    try:
        journal.save()
    except Exception:
        pass  # The last durable checkpoint is reported as possibly stale.


def main(manifest, release_id, original_manifest):
    journal, prior, result = None, None, 1
    try:
        require(sys.platform == 'darwin', 'MAC_REQUIRED')
        require(sys.argv[1:] == ['--publish'], 'USE_PUBLISH_ARGUMENT')
        home = Path.home()
        directory(home)
        target = home / 'selqiro'
        directory(target)
        # Reuse journal format and target contract in a distinct release-id directory.
        journal = Journal(home, release_id, target, original_manifest)
        runtime = {'runtime_package_manifest_sha256': release_id,
                   'runtime_package_format': manifest['format'],
                   'runtime_source_tree': manifest['runtime_source_tree']}
        require(all(journal.data.get(key, value) == value for key, value in runtime.items()),
                'CONTINUATION_PACKAGE_CHANGED')
        journal.data.update(runtime)
        journal.save()
        prior = PriorRelease(home, manifest, original_manifest)
        prior.seed(journal)
        require(all(row.get('status') not in ('starting', 'running') and row.get('cleanup') == 'confirmed'
                    for row in journal.data['commands']), 'PREVIOUS_PROCESS_NOT_CONFIRMED')
        print('Jätkan teadete loetavuse parandust; kontrollin säilinud tõendeid ja praegusi protsesse…', flush=True)
        journal.data['runtime_check_phase'] = 'before_repository_use'
        check_current_runtime(journal, target, home)
        guard = GitGuard(target, environment(home), journal, original_manifest)
        verification = ContinuationVerification(guard, prior)
        verification.guard_inputs()
        remote = guard.remote()
        if remote == original_manifest['candidate_commit']:
            verification.require_all()
        else:
            require(remote == original_manifest['base_commit'], 'REMOTE_MAIN_CHANGED')
            verification.run()

        def verify_publish():
            verification.require_all()
            journal.data['runtime_check_phase'] = 'before_publish_or_readback_acceptance'
            check_current_runtime(journal, target, home)

        guard.publish(verify_publish)
        prior.require_imported(journal)
        journal.data.update(finished_at=now(), original_evidence_unchanged=True, last_stop=None)
        journal.save()
        print('VALMIS: varasemad 78 testi säilivad; uus build ja täpse commit’i push on kinnitatud.', flush=True)
        print('Commit: ' + original_manifest['candidate_commit'], flush=True)
        print('Verceli Ready / Production ja teate tegelik kasutus kinnitatakse selle commit’i järel.', flush=True)
        result = 0
    except KeyboardInterrupt:
        print('STOP: INTERRUPTED', flush=True)
        record_stop(journal, 'INTERRUPTED')
    except Exception as error:
        known = isinstance(error, Stop) and re.fullmatch(r'[A-Z][A-Z0-9_]{0,127}', str(error))
        code = str(error) if known else 'CONTINUATION_LOCAL_ERROR'
        print('STOP: ' + code, flush=True)
        record_stop(journal, code, None if known else error)
    finally:
        if prior is not None:
            prior.close()
        if journal is not None:
            try:
                if journal.saved is None:
                    print('Raportit ei loodud. Saada STOP-rida.', flush=True)
                else:
                    publish_report(journal.saved, Path.home() / 'Downloads', PREFIX + '-raport',
                                   possibly_stale=journal.save_failed)
            except Exception:
                print('Raporti kättesaadavust ei õnnestunud kinnitada. Saada STOP-rida.', flush=True)
            finally:
                journal.close()
        else:
            print('Raportit ei loodud. Saada STOP-rida.', flush=True)
    return result
