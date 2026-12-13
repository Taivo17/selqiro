"""Exact local fast-forward, focused checks, guarded SQL/readback, then push."""
from pathlib import Path
import sys

from selqiro_my_area_management_support import PREFIX, Stop, directory, environment, now, require
from selqiro_my_area_management_journal import Journal
from selqiro_my_area_management_git_guard import GitGuard
from selqiro_my_area_management_verification import Verification
from selqiro_my_area_management_reporting import publish_report
from selqiro_my_area_management_supervision import check_current_runtime, require_command_cleanup
from selqiro_my_area_management_database import install_and_verify, require_verified


def main(manifest, release_id, database_files):
    journal, result = None, 1
    try:
        require(sys.platform == 'darwin', 'MAC_REQUIRED')
        require(sys.argv[1:] == ['--publish'], 'USE_PUBLISH_ARGUMENT')
        home, target = Path.home(), Path.home() / 'selqiro'
        directory(home)
        directory(target)
        journal = Journal(home, release_id, target, manifest)
        journal.data['publish_requested'] = True
        journal.save()
        require_command_cleanup(journal)
        guard = GitGuard(target, environment(home), journal, manifest)

        def runtime(phase):
            require(len(journal.data.get('runtime_observations', [])) < 24, 'RUNTIME_OBSERVATION_LIMIT')
            journal.data['runtime_check_phase'] = phase
            observation = check_current_runtime(journal, target, home)
            observation['phase'] = phase
            journal.save()

        runtime('before_source_install')
        print('Paigaldan Minu ala lühivaated ja lihtsa kustutamise…', flush=True)
        guard.install()
        verification = Verification(guard)
        remote = guard.remote()
        if remote == manifest['candidate_commit']:
            verification.require_all()
        else:
            require(remote == manifest['base_commit'], 'REMOTE_MAIN_CHANGED')
            runtime('before_local_checks')
            verification.run()
        package = {'database_files': database_files}
        runtime('before_database_release')
        install_and_verify(journal, home, target, package, verification.require_all)

        def ready():
            verification.require_all()
            require_verified(journal, package)

        runtime('before_publish')
        ready()
        guard.publish(ready)
        journal.data.update(finished_at=now(), last_stop=None)
        journal.save()
        print('VALMIS: kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.', flush=True)
        print('Commit: ' + manifest['candidate_commit'], flush=True)
        print('Verceli Ready / Production ja Minu ala päris kasutus kinnitatakse selle commit’i järel.', flush=True)
        result = 0
    except BaseException as error:
        code = str(error) if isinstance(error, Stop) else 'INTERRUPTED' if isinstance(error, KeyboardInterrupt) else 'LOCAL_ERROR'
        print('STOP: ' + code, flush=True)
        if journal is not None and not journal.save_failed:
            journal.data['last_stop'] = code
            try:
                journal.save()
            except BaseException:
                pass
    finally:
        if journal is not None:
            if journal.saved is not None:
                try:
                    publish_report(journal.saved, Path.home() / 'Downloads', PREFIX + '-raport', possibly_stale=journal.save_failed)
                except BaseException:
                    print('Raporti kättesaadavust ei õnnestunud kinnitada. Saada STOP-rida.', flush=True)
            else:
                print('Raportit ei loodud. Saada STOP-rida.', flush=True)
            journal.close()
        else:
            print('Raportit ei loodud. Saada STOP-rida.', flush=True)
    return result
