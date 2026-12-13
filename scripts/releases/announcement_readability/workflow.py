"""Single UI-only release: verified fast-forward, focused checks, build and exact push."""
import os
from pathlib import Path
import sys

from selqiro_announcement_readability_support import PREFIX, Stop, directory, environment, now, require
from selqiro_announcement_readability_journal import Journal
from selqiro_announcement_readability_git_guard import GitGuard
from selqiro_announcement_readability_verification import Verification
from selqiro_announcement_readability_reporting import publish_report


def main(manifest, release_id):
    journal, result = None, 1
    try:
        require(sys.platform == 'darwin', 'MAC_REQUIRED')
        require(sys.argv[1:] == ['--publish'], 'USE_PUBLISH_ARGUMENT')
        home = Path.home()
        directory(home)
        target = home / 'selqiro'
        directory(target)
        journal = Journal(home, release_id, target, manifest)
        require(all(row.get('status') not in ('starting', 'running') and row.get('cleanup') == 'confirmed'
                    for row in journal.data['commands']), 'PREVIOUS_PROCESS_NOT_CONFIRMED')
        guard = GitGuard(target, environment(home), journal, manifest)
        print('Paigaldan teadete eristuva värvi, teksti avamise ja piltide olekute paranduse…', flush=True)
        guard.install()
        verification = Verification(guard)
        remote = guard.remote()
        if remote == manifest['candidate_commit']:
            # A completed release never reruns a build. Missing/changed evidence
            # stops instead of treating somebody else's push as local success.
            verification.require_all()
        else:
            require(remote == manifest['base_commit'], 'REMOTE_MAIN_CHANGED')
            verification.run()
        guard.publish(verification.require_all)
        journal.data['finished_at'] = now()
        journal.save()
        print('VALMIS: sihitud testid, värske build ning täpse commit’i push on kinnitatud.', flush=True)
        print('Commit: ' + manifest['candidate_commit'], flush=True)
        print('Verceli Ready / Production ja päris kasutus kinnitatakse selle commit’i järel.', flush=True)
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
        if journal is not None:
            if journal.saved is not None:
                try:
                    publish_report(journal.saved, Path.home() / 'Downloads', PREFIX + '-raport',
                                   possibly_stale=journal.save_failed)
                except Exception:
                    print('Raporti kättesaadavust ei õnnestunud kinnitada. Saada STOP-rida.', flush=True)
            else:
                print('Raportit ei loodud. Saada STOP-rida.', flush=True)
            journal.close()
        else:
            print('Raportit ei loodud. Saada STOP-rida.', flush=True)
    return result
