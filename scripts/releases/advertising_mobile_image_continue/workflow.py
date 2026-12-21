"""Continue one known handoff check stop without altering its saved evidence."""
from pathlib import Path
import re
import sys

from selqiro_my_area_management_support import Stop, directory, environment, now, require
from selqiro_my_area_management_reporting import publish_report
from selqiro_my_area_management_supervision import check_current_runtime, require_command_cleanup
from selqiro_profile_news_journal import Journal
from selqiro_profile_news_verification import Verification
from selqiro_profile_news_database import install_and_verify, require_verified
from selqiro_advertising_mobile_image_continue_settings import PREFIX, REMOTE_BASE
from selqiro_advertising_mobile_image_continue_prior import PriorRelease
from selqiro_advertising_mobile_image_continue_source import RecoveryGuard


def main(manifest, release_id, database_files, original_manifest):
    journal, prior, result = None, None, 1
    try:
        require(sys.platform == 'darwin', 'MAC_REQUIRED')
        require(sys.argv[1:] == ['--publish'], 'USE_PUBLISH_ARGUMENT')
        home, target = Path.home(), Path.home() / 'selqiro'
        directory(home)
        directory(target)
        journal = Journal(home, release_id, target, manifest)
        prior = PriorRelease(home, manifest, original_manifest)
        prior.bind(journal)
        require_command_cleanup(journal)
        package = {'database_files': database_files}
        if (journal.data.get('stage') == 'complete' and journal.data.get('push') == 'verified'
                and journal.data.get('commit') == manifest['candidate_commit']):
            require_verified(journal, package)
            print('See jätkupaigaldus on lõpetatud. Saadan sama jooksu kontrollitud raporti.', flush=True)
            return 0
        journal.data['publish_requested'] = True
        journal.save()
        guard = RecoveryGuard(target, environment(home), journal, manifest, prior)

        def runtime(phase):
            prior.require_bound(journal)
            require(len(journal.data.get('runtime_observations', [])) < 24, 'RUNTIME_OBSERVATION_LIMIT')
            journal.data['runtime_check_phase'] = phase
            observation = check_current_runtime(journal, target, home)
            observation['phase'] = phase
            journal.save()

        runtime('before_source_install')
        print('Jätkan reklaami telefonipildi paigaldust; varasem pakett ja raport säilivad muutmata…', flush=True)
        guard.install()
        verification = Verification(guard)
        remote = guard.remote()
        if remote == manifest['candidate_commit']:
            verification.require_all()
        else:
            require(remote == REMOTE_BASE, 'REMOTE_MAIN_CHANGED')
            runtime('before_local_checks')
            print('Parandatud tööüleandmisega versioon saab oma 220 testi, tööüleandmise kontrolli ja ühe värske ehituse.', flush=True)
            verification.run()

        def current_proof():
            prior.require_bound(journal)
            verification.require_all()
            require(journal.data.get('source') == journal.data['inputs']['source'],
                    'RECOVERY_SOURCE_PROOF_CHANGED')
            prior.require_bound(journal)

        runtime('before_database_release')
        install_and_verify(journal, home, target, package, current_proof)

        def ready():
            current_proof()
            require_verified(journal, package)

        runtime('before_publish')
        ready()
        guard.publish(ready)
        prior.require_bound(journal)
        journal.data.update(finished_at=now(), last_stop=None, original_evidence_unchanged=True)
        journal.save()
        print('VALMIS: parandatud versiooni testid, ehitus, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.', flush=True)
        print('Commit: ' + manifest['candidate_commit'], flush=True)
        print('Verceli Ready / Production ning reklaami telefonipildi tegelik kasutus kinnitatakse selle commit’i järel.', flush=True)
        result = 0
    except BaseException as error:
        known = isinstance(error, Stop) and re.fullmatch(r'[A-Z][A-Z0-9_]{0,127}', str(error))
        code = str(error) if known else 'INTERRUPTED' if isinstance(error, KeyboardInterrupt) else 'RECOVERY_LOCAL_ERROR'
        print('STOP: ' + code, flush=True)
        if journal is not None and not journal.save_failed:
            journal.data['last_stop'] = code
            try:
                journal.save()
            except BaseException:
                pass
    finally:
        if prior is not None:
            prior.close()
        if journal is not None:
            try:
                if journal.saved is not None:
                    publish_report(journal.saved, Path.home() / 'Downloads', PREFIX + '-raport',
                                   possibly_stale=journal.save_failed)
                else:
                    print('Raportit ei loodud. Saada STOP-rida.', flush=True)
            except BaseException:
                print('Raporti kättesaadavust ei õnnestunud kinnitada. Saada STOP-rida.', flush=True)
            finally:
                journal.close()
        else:
            print('Raportit ei loodud. Saada STOP-rida.', flush=True)
    return result
