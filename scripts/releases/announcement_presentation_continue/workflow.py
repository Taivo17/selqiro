"""Continue only the exact stopped UI release; keep the old package and history."""
from pathlib import Path
import sys

from selqiro_announcement_presentation_support import Stop, directory, environment, now, require
from selqiro_announcement_presentation_journal import Journal
from selqiro_announcement_presentation_git_guard import GitGuard
from selqiro_announcement_presentation_reporting import publish_report
from selqiro_announcement_presentation_continue_prior import PriorRelease
from selqiro_announcement_presentation_continue_verification import ContinuationVerification

PREFIX = 'selqiro-teadete-kujunduse-jatk-20261212'


def main(manifest, release_id, original_manifest):
    journal, prior, result = None, None, 1
    try:
        require(sys.platform == 'darwin', 'MAC_REQUIRED')
        require(sys.argv[1:] == ['--publish'], 'USE_PUBLISH_ARGUMENT')
        home = Path.home()
        directory(home)
        target = home / 'selqiro'
        directory(target)
        # A separate release-id directory preserves the original cursor/checkpoints.
        # The target contract remains the original exact application commit.
        journal = Journal(home, release_id, target, original_manifest)
        require(journal.data.get('runtime_package_manifest_sha256', release_id) == release_id,
                'CONTINUATION_PACKAGE_CHANGED')
        journal.data.update(runtime_package_manifest_sha256=release_id,
                            runtime_package_format=manifest['format'],
                            runtime_source_tree=manifest['runtime_source_tree'])
        journal.save()
        prior = PriorRelease(home, manifest, original_manifest)
        prior.seed(journal)
        require(all(row.get('status') not in ('starting', 'running') and row.get('cleanup') == 'confirmed'
                    for row in journal.data['commands']), 'PREVIOUS_PROCESS_NOT_CONFIRMED')
        guard = GitGuard(target, environment(home), journal, original_manifest)
        print('Jätkan teadete kujunduse paigaldust; kontrollin säilinud lähtekoodi ja tõendeid…', flush=True)
        verification = ContinuationVerification(guard, prior)
        verification.guard_inputs()
        remote = guard.remote()
        if remote == original_manifest['candidate_commit']:
            verification.require_all()
        else:
            require(remote == original_manifest['base_commit'], 'REMOTE_MAIN_CHANGED')
            verification.run()
        guard.publish(verification.require_all)
        prior.require_unchanged()
        journal.data.update(finished_at=now(), original_evidence_unchanged=True)
        journal.save()
        print('VALMIS: varasemad 43 testi säilivad, build ja täpse commit’i push on kinnitatud.', flush=True)
        print('Commit: ' + original_manifest['candidate_commit'], flush=True)
        print('Verceli Ready / Production ning pisipildid ja nupud kontrollime selle commit’i järel.', flush=True)
        result = 0
    except KeyboardInterrupt:
        print('STOP: INTERRUPTED', flush=True)
        if journal is not None and not journal.save_failed:
            journal.data.update(last_stop='INTERRUPTED')
            try:
                journal.save()
            except Exception:
                pass
    except Exception as error:
        code = str(error) if isinstance(error, Stop) else 'LOCAL_ERROR'
        print('STOP: ' + code, flush=True)
        if journal is not None and not journal.save_failed:
            journal.data.update(last_stop=code)
            try:
                journal.save()
            except Exception:
                pass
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
