"""SQL-only repair on the accepted Mac revision; expose the exact durable report."""
import re
import sys

from selqiro_my_area_management_support import Stop, require, now
from selqiro_my_area_management_cli import pinned_cli
from selqiro_my_area_management_reporting import publish_report
from selqiro_profile_announcements_transport import require_command_cleanup
from selqiro_photo_cleanup_summary_context import BASE, inspect_platform, local_state
from selqiro_photo_cleanup_summary_journal import Journal
from selqiro_photo_cleanup_summary_database import install_and_verify

PREFIX = 'selqiro-pildihoolduse-parandus-20261214-raport'
TERMINAL = ('database_installed_and_observed', 'installed_observation_incomplete')


def perform_repair(home, journal, files):
    require_command_cleanup(journal)
    pin = pinned_cli(home, files['cli-pin.json'])
    target = home / 'selqiro'
    initial = local_state(journal, home, target, 'before', pin['sidecar'])
    require(journal.data.get('local_before') in (None, initial), 'LOCAL_STATE_CHANGED')
    journal.data['local_before'] = initial
    journal.save()
    sequence = 0

    def guard():
        nonlocal sequence
        sequence += 1
        require_command_cleanup(journal)
        current = local_state(journal, home, target, 'guard_%02d' % sequence, pin['sidecar'])
        require(current == initial, 'LOCAL_STATE_CHANGED')
        require(pinned_cli(home, files['cli-pin.json']) == pin, 'CLI_PIN_CHANGED_DURING_REPAIR')

    completed = install_and_verify(home, journal, files, guard)
    guard()
    journal.data['local_after'] = local_state(journal, home, target, 'after', pin['sidecar'])
    require(journal.data['local_after'] == initial, 'LOCAL_STATE_CHANGED')
    return completed


def main(manifest, manifest_sha256, files):
    home, journal, error, reused, stale = None, None, None, False, False
    try:
        require(sys.argv[1:] == ['--apply'], 'EXPLICIT_APPLY_REQUIRED')
        require(manifest.get('production_commit') == BASE, 'PRODUCTION_BINDING_INVALID')
        home = inspect_platform()
        journal = Journal(home, manifest_sha256)
        if journal.data['status'] in TERMINAL:
            reused = True
            print('See paigalduskontroll on lõpetatud. Saadan sama jooksu raporti.', flush=True)
            error = journal.data.get('error_code')
        else:
            completed = perform_repair(home, journal, files)
            error = None if completed else 'PHOTO_SUMMARY_OBSERVATION_INCOMPLETE'
            journal.data.update(error_code=error, finished_at_utc=now(),
                status='database_installed_and_observed' if completed else 'installed_observation_incomplete')
            journal.save()
    except KeyboardInterrupt:
        error = 'INTERRUPTED'
    except Exception as failure:
        code = getattr(failure, 'code', None)
        error = code if type(code) is str and re.fullmatch('[A-Z][A-Z0-9_]{0,127}', code) else 'SUMMARY_LOCAL_ERROR'
    if error is not None:
        print('STOP: ' + error, flush=True)
        if journal is not None and not reused:
            if journal.data['status'] not in TERMINAL:
                journal.data['status'] = 'stopped'
            journal.data.update(error_code=error, finished_at_utc=now())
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
        if error is None:
            print('VALMIS: paranduse paigaldus ja profiilide kokkuvõtete lugemine on kinnitatud.', flush=True)
            print('Ava portaalis Minu ala uuesti, et kontrollida tegelikku kasutusteed.', flush=True)
        elif journal.data['database_verified']:
            print('Andmebaasiparandus on paigaldatud; lõppkontroll jäi osaliselt kinnitamata.', flush=True)
        publish_report(journal.saved, home / 'Downloads', PREFIX, possibly_stale=stale, reveal=reveal)
    except Exception:
        print('STOP: SUMMARY_REPORT_HANDOFF_FAILED', flush=True)
        error = error or 'SUMMARY_REPORT_HANDOFF_FAILED'
    finally:
        journal.close()
    return 0 if error is None and journal.data['status'] == 'database_installed_and_observed' else 1
