"""Check the mobile release, build it once and publish that exact source commit."""
from pathlib import Path
import sys

from selqiro_my_area_management_support import PREFIX, Stop, directory, environment, now, require
from selqiro_my_area_management_git_guard import GitGuard
from selqiro_my_area_management_reporting import publish_report
from selqiro_my_area_management_supervision import check_current_runtime, require_command_cleanup
from selqiro_mobile_layout_journal import Journal
from selqiro_mobile_layout_verification import Verification


def main(manifest, release_id):
    journal, result = None, 1
    try:
        require(sys.platform == 'darwin', 'MAC_REQUIRED')
        require(sys.argv[1:] == ['--publish'], 'USE_PUBLISH_ARGUMENT')
        home, target = Path.home(), Path.home() / 'selqiro'
        directory(home)
        directory(target)
        journal = Journal(home, release_id, target, manifest)
        require_command_cleanup(journal)
        if (journal.data.get('stage') == 'complete' and journal.data.get('push') == 'verified'
                and journal.data.get('commit') == manifest['candidate_commit']):
            print('See paigaldus on lõpetatud. Saadan sama jooksu kontrollitud raporti.', flush=True)
            result = 0
        else:
            journal.data['publish_requested'] = True
            journal.save()
            guard = GitGuard(target, environment(home), journal, manifest)

            def runtime(phase):
                require(len(journal.data.get('runtime_observations', [])) < 24, 'RUNTIME_OBSERVATION_LIMIT')
                journal.data['runtime_check_phase'] = phase
                observation = check_current_runtime(journal, target, home)
                observation['phase'] = phase
                journal.save()

            runtime('before_source_install')
            print('Paigaldan telefoni kompaktse päise, keritavad uudisteread ja lühema teate eelvaate…', flush=True)
            guard.install()
            verification = Verification(guard)
            remote = guard.remote()
            if remote == manifest['candidate_commit']:
                verification.require_all()
            else:
                require(remote == manifest['base_commit'], 'REMOTE_MAIN_CHANGED')
                runtime('before_local_checks')
                verification.run()
            runtime('before_publish')
            verification.require_all()
            guard.publish(verification.require_all)
            journal.data.update(finished_at=now(), last_stop=None)
            journal.save()
            print('VALMIS: telefoni vaate kontrollid, värske build ja täpse commit’i push on kinnitatud.', flush=True)
            print('Commit: ' + manifest['candidate_commit'], flush=True)
            print('Verceli Ready / Production ja telefoni vaadete tegelik kasutus kinnitatakse selle commit’i järel.', flush=True)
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
                    publish_report(journal.saved, Path.home() / 'Downloads', PREFIX + '-raport',
                                   possibly_stale=journal.save_failed)
                except BaseException:
                    result = 1
                    print('STOP: REPORT_HANDOFF_NOT_CONFIRMED', flush=True)
                    print('Paigaldus võib olla juba lõpetatud. Senine päevik säilib; paigaldust ei korrata raportitõrke tõttu.', flush=True)
                    print('Raporti kättesaadavust ei õnnestunud kinnitada. Saada see STOP-rida.', flush=True)
            else:
                print('Raportit ei loodud. Saada STOP-rida.', flush=True)
            journal.close()
        else:
            print('Raportit ei loodud. Saada STOP-rida.', flush=True)
    return result
