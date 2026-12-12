"""Preserve the accepted application evidence; complete only this bound repair."""
import os
import sys

from selqiro_profile_announcements_continue_support import (
    Stop, require, normalized, directory, read_regular, sha, now, BASE, OLD_PREFIX,
)
from selqiro_profile_announcements_continue_journal import Journal
from selqiro_profile_announcements_continue_prior import bind_prior
from selqiro_profile_announcements_continue_source import SourceGuard
from selqiro_profile_announcements_continue_database import install_and_verify, validate_intent


def package_unchanged(package):
    for name, raw in package['files'].items():
        require(read_regular(package['root'] / name, max(len(raw), 1)) == raw,
                'CONTINUATION_PACKAGE_CHANGED')


def handoff_check(target, journal, modules, env, target_tree, guard):
    path = journal.directory / 'continuation-handoff-passed.log'
    current = journal.data.get('handoff')
    if current is not None:
        require(type(current) is dict and current.get('status') == 'passed'
                and current.get('target_tree') == target_tree
                and read_regular(path, 1024) == b'HANDOFF_CHECK=PASS\n'
                and current.get('sha256') == sha(b'HANDOFF_CHECK=PASS\n'),
                'CONTINUATION_HANDOFF_CHANGED')
        commands = [row for row in journal.data['commands'] if row.get('stage') == 'continuation_handoff']
        require(len(commands) == 1 and commands[0].get('status') == 'ok'
                and commands[0].get('cleanup_status') == 'confirmed'
                and commands[0].get('stdout_sha256') == current['sha256'],
                'CONTINUATION_HANDOFF_COMMAND_CHANGED')
        return
    require(not path.exists() and not any(row.get('stage') == 'continuation_handoff'
            for row in journal.data['commands']), 'HANDOFF_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
    guard()
    print('Kontrollin uue tööüleandmise kooskõla…', flush=True)
    child_env = dict(env)
    for name in tuple(child_env):
        if name.startswith(('SELQIRO_', 'SUPABASE_', 'GEOAPIFY_')):
            child_env.pop(name)
    raw = modules[OLD_PREFIX + 'transport'].process(journal, 'continuation_handoff',
        [sys.executable, '-I', '-B', 'scripts/continuity/render_current_handoff.py', '--check'],
        target, child_env, timeout=60, maximum=64 * 1024)
    require(raw == b'HANDOFF_CHECK=PASS\n', 'GENERATED_HANDOFF_CHECK_FAILED')
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600), 'wb') as out:
        out.write(raw)
        out.flush()
        os.fsync(out.fileno())
    require(read_regular(path, 1024) == raw, 'CONTINUATION_HANDOFF_LOG_CHANGED')
    journal.data['handoff'] = {'status': 'passed', 'sha256': sha(raw),
        'target_tree': target_tree, 'verified_at_utc': now()}
    journal.save()
    guard()


def run(home, package):
    home = directory(home)
    target = directory(home / 'selqiro')
    journal = Journal(home, package['release_id'])
    try:
        package_unchanged(package)
        with bind_prior(home) as prior:
            modules = prior.modules
            env = modules[OLD_PREFIX + 'support'].git_environment()
            source = SourceGuard(target, env, journal, prior, package)
            try:
                # The exact old full source/index validator runs only before our
                # own overlay exists. Later checks use the independent closure.
                if journal.data.get('local_proof') is None:
                    require(journal.data.get('initial_hashes') is None
                            and not journal.data.get('installed_paths')
                            and journal.data.get('database_apply_count') == 0,
                            'COLD_CONTINUATION_STATE_INVALID')
                    original = prior.verify_original_source()
                    proof = prior.verify_saved_proof(target)
                    journal.data.update(base=BASE, initial_hashes=source.initial_hashes,
                        local_proof=proof, original_local_check=original,
                        original_pending_file_count=len(prior.original.package['rows']),
                        continuation_delta_file_count=len(package['rows']),
                        target_tree=source.plan['target_tree'], commit_scope=source.plan['commit_scope'],
                        css_equivalence=package['css_proof'], stage='prior_evidence_verified')
                    journal.save()
                require(journal.data.get('target_tree') == package['target_tree']
                        and journal.data.get('commit_scope') == package['commit_scope']
                        and journal.data.get('css_equivalence') == package['css_proof'],
                        'CONTINUATION_EVIDENCE_BINDING_CHANGED')

                def retained_proof():
                    package_unchanged(package)
                    prior.check_unchanged()
                    require(prior.verify_saved_proof(target) == journal.data['local_proof'],
                            'RETAINED_APPLICATION_PROOF_CHANGED')
                    modules[OLD_PREFIX + 'local_checks'].ensure_no_running_process(journal)

                def guard():
                    retained_proof()
                    require(source.verify(complete=True) in ('applied', 'committed'),
                            'CONTINUATION_SOURCE_NOT_COMPLETE')

                retained_proof()
                state = source.verify()
                if journal.data.get('stage') == 'complete':
                    require(state == 'committed' and journal.data.get('push') == 'verified'
                            and source.remote() == journal.data['commit'], 'COMPLETED_CONTINUATION_CHANGED')
                    validate_intent(journal, modules[OLD_PREFIX + 'database'].release_binding(package))
                    modules[OLD_PREFIX + 'database'].require_verified(journal, package)
                    handoff_check(target, journal, modules, env, package['target_tree'], guard)
                    return journal.data, journal.saved
                require(source.remote() in (BASE, journal.data.get('commit')),
                        'REMOTE_MAIN_CHANGED')
                if state != 'committed':
                    modules[OLD_PREFIX + 'runtime_check'].check_current_runtime(journal, target, home)
                    print('Säilitan läbitud rakenduse testid ja build’i ning paigaldan seotud paranduse…', flush=True)
                    modules[OLD_PREFIX + 'source_stage'].apply_files(target, package['rows'], journal,
                        prior.check_unchanged, source.verify)
                guard()
                handoff_check(target, journal, modules, env, package['target_tree'], guard)
                modules[OLD_PREFIX + 'runtime_check'].check_current_runtime(journal, target, home)
                install_and_verify(journal, home, target, package, modules, guard)

                def publication_guard():
                    guard()
                    handoff_check(target, journal, modules, env, package['target_tree'], guard)
                    validate_intent(journal, modules[OLD_PREFIX + 'database'].release_binding(package))
                    modules[OLD_PREFIX + 'database'].require_verified(journal, package)

                modules[OLD_PREFIX + 'runtime_check'].check_current_runtime(journal, target, home)
                source.commit(publication_guard)
                source.publish(publication_guard)
                publication_guard()
                journal.data.update(stage='complete', finished_at_utc=now(),
                    original_evidence_unchanged=True, diagnostic_evidence_unchanged=True)
                journal.data.pop('error_code', None)
                journal.save()
                return journal.data, journal.saved
            finally:
                prior.check_unchanged()
    except BaseException as error:
        failure = normalized(error)
        if not journal.save_failed and not failure.report_is_stale:
            journal.data.update(stage='stopped_preserved', error_code=failure.code,
                                stopped_at_utc=now())
            try:
                journal.save()
            except BaseException as save_error:
                failure = normalized(save_error)
        failure.saved_report = journal.saved
        failure.report_is_stale = failure.report_is_stale or journal.save_failed
        raise failure from None
    finally:
        journal.close()
