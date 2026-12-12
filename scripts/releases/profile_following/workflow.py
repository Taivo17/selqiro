"""Exact source -> fresh local proof -> guarded SQL/readback -> commit/push."""
from selqiro_v2_profile_following_support import Stop, require, now, git_environment
from selqiro_v2_profile_following_journal import Journal
from selqiro_v2_profile_following_git_checks import check_repository, remote_head
from selqiro_v2_profile_following_source_stage import apply_files, stage_commit, publish_commit, PROCESS_FATAL
from selqiro_v2_profile_following_local_checks import ensure_no_running_process, verify_and_build, require_local_verification, STAGES
from selqiro_v2_profile_following_runtime_check import check_current_runtime
from selqiro_v2_profile_following_dependencies import require_installed_unchanged
from selqiro_v2_profile_following_release_scope import require_release_scope
from selqiro_v2_profile_following_database import install_and_verify, require_verified


def run(home, package, release_id):
    target, journal = home / 'selqiro', None
    try:
        require(package.get('publish_requested') is True, 'EXPLICIT_PUBLISH_REQUIRED')
        journal = Journal(home, release_id, package['inventory'])
        journal.data['publish_requested'] = True
        ensure_no_running_process(journal)
        require_release_scope(journal)
        require(journal.data.get('process_cleanup_unconfirmed') is None, 'PREVIOUS_PROCESS_CLEANUP_UNCONFIRMED')
        require(all(journal.data.get(kind) in ('not_run', 'running', 'passed', 'failed_or_unconfirmed') for kind in STAGES),
                'APP_VERIFICATION_STATE_INVALID')
        env = git_environment()
        require(journal.data.get('installed_dependencies') in (None, package['dependencies']), 'DEPENDENCY_EVIDENCE_CHANGED')
        journal.data['installed_dependencies'] = package['dependencies']
        journal.data['accepted_input_report_sha256'] = package['inventory']['evidence_boundary']['execution_report_sha256']
        journal.save()
        inventory = package['inventory']
        previous = {'commit': inventory['commit_from_report'],
            'tree': {p: [r['mode'], r['blob']] for p, r in inventory['files'].items()}}
        rows, guards = package['rows'], package['guards']

        def scope_guard():
            require_release_scope(journal)

        def check():
            scope_guard()
            result = check_repository(target, env, rows, guards, journal, previous)
            scope_guard()
            return result

        def runtime_check(phase):
            require(len(journal.data.get('runtime_observations', [])) < 24, 'RUNTIME_OBSERVATION_LIMIT')
            journal.data['runtime_check_phase'] = phase
            journal.save()
            observation = check_current_runtime(journal, target, home)
            observation['phase'] = phase
            journal.save()

        state = check()
        require_installed_unchanged(target, env, journal)
        if state != 'committed':
            runtime_check('before_source_writes')
            print('Paigaldan V2 jälgimise lähtekoodi ja lõpetan vanad jälgimise rajad…', flush=True)
            apply_files(target, rows, journal, scope_guard, check)
            require(check() == 'applied', 'SOURCE_INSTALL_NOT_VERIFIED')

            def build_guard():
                require(check() == 'applied', 'SOURCE_CHANGED_DURING_LOCAL_VERIFICATION')

            if any(journal.data.get(kind) != 'passed' for kind in STAGES):
                runtime_check('before_fresh_build')
                verify_and_build(target, env, journal, build_guard, package['checks'], package['inputs_sha256'])
        require(journal.data.get('local_check_contract') == package['checks']
                and journal.data.get('verification_inputs_sha256') == package['inputs_sha256'], 'LOCAL_CHECK_INPUTS_CHANGED')
        require_local_verification(journal, target, env)
        def database_guard():
            require(check() in ('applied', 'committed'), 'SOURCE_CHANGED_BEFORE_DATABASE_QUERY')
            require_local_verification(journal, target, env)

        runtime_check('before_database_release')
        install_and_verify(journal, home, target, package, database_guard)
        require_verified(journal, package)
        runtime_check('before_commit_and_publish')
        require(check() in ('applied', 'committed'), 'SOURCE_NOT_READY_TO_PUBLISH')
        scope_guard()
        require_installed_unchanged(target, env, journal)
        if check() != 'committed':
            stage_commit(target, env, rows, guards, journal, previous, scope_guard)
        require(check() == 'committed', 'COMMIT_NOT_READY')
        publish_commit(target, env, rows, guards, journal, previous, scope_guard)
        require(check() == 'committed' and remote_head(target, env, journal) == journal.data['commit'],
                'PUBLISHED_SOURCE_NOT_VERIFIED')
        scope_guard()
        journal.data.pop('error_code', None)
        journal.data.pop('stopped_at', None)
        journal.data.update(stage='complete', finished_at_utc=now())
        journal.save()
        return dict(journal.export()), journal.saved
    except BaseException as error:
        code = error.code if isinstance(error, Stop) else 'INTERRUPTED' if isinstance(error, KeyboardInterrupt) else 'LOCAL_ERROR'
        stale = isinstance(error, Stop) and error.report_is_stale
        if journal is not None:
            journal.data.update(stopped_at=journal.data.get('stage'), stage='stopped_preserved', error_code=code)
            if code in PROCESS_FATAL:
                journal.data['process_cleanup_unconfirmed'] = code
            for kind in STAGES:
                if journal.data.get(kind) == 'running':
                    journal.data[kind] = 'failed_or_unconfirmed'
            if not stale:
                try:
                    journal.save()
                except BaseException:
                    stale = True
        failure = Stop(code, journal.path if journal is not None and journal.durable else getattr(error, 'report_path', None), report_is_stale=stale)
        failure.saved_report = journal.saved if journal is not None else None
        failure.reveal_report = not (journal is not None and journal.data.get('process_cleanup_unconfirmed'))
        raise failure from None
    finally:
        if journal is not None:
            try:
                journal.close()
            except BaseException:
                failure = Stop('JOURNAL_CLOSE_FAILED', journal.path, report_is_stale=True)
                failure.saved_report = journal.saved
                raise failure from None
