"""One fixed DDL transaction, then a separate bounded read; never replay a write."""
import os
import secrets

from selqiro_my_area_management_support import Stop, require, now, sha, regular
from selqiro_my_area_management_cli import PROJECT, pinned_cli, project_link, clean_environment
from selqiro_profile_announcements_transport import process, require_command_cleanup
from selqiro_photo_cleanup_summary_parser import contract, parse_response

MAX_SQL_BYTES = 2 * 1024 * 1024
LIMITS = {'preflight': 2, 'apply': 1, 'verify': 2}


def prepare_query(raw, journal, family, nonce):
    require(type(raw) is bytes and 0 < len(raw) <= MAX_SQL_BYTES
            and raw.count(b'__RUN_NONCE__') == 1 and b'\0' not in raw,
            'SUMMARY_QUERY_INVALID')
    if family != 'apply':
        require(b'READ ONLY;' in raw and raw.rstrip().endswith(b'ROLLBACK;'),
                'SUMMARY_READ_ONLY_REQUIRED')
    path = journal.directory / ('%02d-%s-%s.sql' % (len(journal.data['database_requests']) + 1, family, nonce))
    executed = raw.replace(b'__RUN_NONCE__', nonce.encode('ascii'))
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'wb') as stream:
        stream.write(executed)
        stream.flush()
        os.fsync(stream.fileno())
    require(regular(path, MAX_SQL_BYTES) == executed, 'SUMMARY_QUERY_CHANGED')
    return path, {'template_sha256': sha(raw), 'executed_sql_sha256': sha(executed),
                  'executed_sql_bytes': len(executed)}


def query(home, journal, files, family, guard):
    require(family in LIMITS, 'SUMMARY_QUERY_FAMILY_INVALID')
    require_command_cleanup(journal)
    require(not journal.save_failed, 'REPORT_SAVE_FAILED')
    requests = journal.data['database_requests']
    require(len(requests) < 5 and sum(row['stage'] == family for row in requests) < LIMITS[family],
            'SUMMARY_REQUEST_LIMIT')
    require(family != 'apply' or journal.data['database_apply_count'] == 1,
            'SUMMARY_DURABLE_APPLY_INTENT_REQUIRED')
    guard()
    expected = contract(files)
    target = home / 'selqiro'
    project_link(target)
    pin = pinned_cli(home, files['cli-pin.json'])
    journal.data['cli_pin'] = {'version': pin['version'], 'files': pin['files']}
    nonce = secrets.token_hex(16)
    path, evidence = prepare_query(files[family + '.sql'], journal, family, nonce)
    request = {'stage': family, 'run_nonce': nonce, 'project_ref': PROJECT,
        'read_only': family != 'apply', 'status': 'intent_recorded',
        'started_at_utc': now(), 'finished_at_utc': None, **evidence}
    requests.append(request)
    journal.save()
    argv = [str(pin['entrypoint']), '--workdir', str(target), '--profile', 'supabase',
        '--agent', 'no', '--output', 'json', '--output-format', 'json', 'db', 'query',
        '--linked', '--project-ref', PROJECT, '--file', str(path)]
    try:
        raw = process(journal, 'photo_summary_' + family, argv, target,
                      clean_environment(home, pin['sidecar']), timeout=50, maximum=65536)
        result = parse_response(raw, nonce, family, expected)
        del raw
        request.update(status='response_confirmed', response=result, finished_at_utc=now())
        journal.save()
        return result
    except BaseException as error:
        code = (error.code if isinstance(error, Stop) else 'INTERRUPTED'
                if isinstance(error, KeyboardInterrupt) else 'SUMMARY_LOCAL_ERROR')
        request.update(status='result_not_confirmed', error_code=code, finished_at_utc=now())
        if not journal.save_failed:
            journal.save()
        raise


def install_and_verify(home, journal, files, guard):
    require_command_cleanup(journal)
    guard()
    expected = contract(files)
    binding = {'contract_sha256': expected['contract_sha256'],
               'sql_sha256': expected['sql_sha256']}
    require(journal.data.get('database_binding') in (None, binding), 'SUMMARY_BINDING_CHANGED')
    journal.data['database_binding'] = binding
    journal.save()
    if journal.data['database_apply_count'] == 0:
        print('Kontrollin pildihoolduse päringu täpset lähteversiooni ja õigusi…', flush=True)
        before = query(home, journal, files, 'preflight', guard)
        require(before['state'] in ('baseline', 'installed'), 'SUMMARY_BASELINE_NOT_RECOGNIZED')
        if before['state'] == 'baseline':
            scope = before['scope']
            require(not scope['limit_exceeded'] and 1 <= scope['allowed_actor_count'] <= 3
                    and scope['selected_profile_count'] == scope['allowed_actor_count'],
                    'SUMMARY_PROFILE_SCOPE_NOT_CONFIRMED')
            guard()
            journal.data.update(status='apply_intent_recorded', database_apply_count=1,
                database_apply_intent={'manifest_sha256': journal.data['manifest_sha256'],
                    'contract_sha256': expected['contract_sha256'], 'recorded_at_utc': now(),
                    'status': 'outcome_unverified'})
            journal.save()  # No possible path back to a second apply after this checkpoint.
            print('Paigaldan pildihoolduse kokkuvõtte arvutuse paranduse…', flush=True)
            try:
                applied = query(home, journal, files, 'apply', guard)
                journal.data['database_apply_intent'].update(status='response_confirmed', response=applied)
                journal.save()
            except Stop as error:
                if journal.save_failed or error.report_is_stale:
                    raise
                require_command_cleanup(journal)
                journal.data['database_apply_intent']['response_error_code'] = error.code
                journal.save()
    journal.data['status'] = 'verify_pending'
    journal.save()
    print('Kinnitan paigalduse ja loen profiilide pildihoolduse kokkuvõtted…', flush=True)
    after = query(home, journal, files, 'verify', guard)
    journal.data['result'] = after
    journal.save()
    require(after['state'] == 'installed', 'SUMMARY_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
    journal.data.update(database_verified=True, database_verified_at_utc=now())
    completed = (not after['scope']['limit_exceeded'] and 1 <= after['scope']['allowed_actor_count'] <= 3
                 and after['scope']['selected_profile_count'] == after['scope']['allowed_actor_count']
                 and all(row['status'] in ('ok', 'not_selected') for row in after['observations']))
    journal.data['observation_complete'] = completed
    journal.save()
    return completed
