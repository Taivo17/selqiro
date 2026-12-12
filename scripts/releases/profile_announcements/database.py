"""One guarded installation, independently read back; unknown writes never retry."""
import os
import secrets
from selqiro_profile_announcements_support import Stop, require, now, sha, regular, strict_json
from selqiro_profile_announcements_cli import PROJECT, pinned_cli, project_link, clean_environment
from selqiro_profile_announcements_transport import process, require_command_cleanup
from selqiro_profile_announcements_database_protocol import contract, parse_response

MAX_REQUESTS = 16
MAX_SQL_BYTES = 2 * 1024 * 1024


def release_binding(package):
    blobs = package['database_files']
    expected = contract(blobs['expected-contract.json'])
    require(set(blobs) == {'preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json',
                           'cli-pin.json'}, 'DATABASE_FILES_SCOPE_INVALID')
    declared = strict_json(blobs['expected-contract.json']).get('sql_sha256')
    require(type(declared) is dict and all(declared.get(name) == sha(blobs[name])
            for name in ('preflight.sql', 'apply.sql', 'verify.sql')),
            'DATABASE_SQL_CONTRACT_MISMATCH')
    return {'project_ref': PROJECT, 'contract': expected,
            'files_sha256': {name: sha(raw) for name, raw in blobs.items()}}


def sql_file(journal, stage, template, nonce, sequence):
    require(type(template) is bytes and 0 < len(template) <= MAX_SQL_BYTES
            and b'__RUN_NONCE__' in template and b'\0' not in template,
            'DATABASE_SQL_TEMPLATE_INVALID')
    executed = template.replace(b'__RUN_NONCE__', nonce.encode('ascii'))
    # A crash can leave this file before the request intent is journaled. A new
    # nonce keeps read-only recovery independent of such preserved orphan files.
    path = journal.directory / ('sql-%02d-%s-%s.sql' % (sequence, stage, nonce))
    descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(descriptor, 'wb') as stream:
        stream.write(executed)
        stream.flush()
        os.fsync(stream.fileno())
    require(regular(path, MAX_SQL_BYTES) == executed, 'DATABASE_SQL_FILE_CHANGED')
    return path, {'template_sha256': sha(template), 'executed_sql_sha256': sha(executed),
                  'executed_sql_bytes': len(executed)}


def query(journal, home, target, package, stage, guard):
    require(stage in ('preflight', 'apply', 'verify'), 'DATABASE_QUERY_STAGE_INVALID')
    guard()
    require_command_cleanup(journal)
    requests = journal.data['database_requests']
    require(len(requests) < MAX_REQUESTS, 'DATABASE_REQUEST_LIMIT')
    binding = release_binding(package)
    require(journal.data.get('database_release') == binding, 'DATABASE_RELEASE_CHANGED')
    project_link(target)
    pin = pinned_cli(home, package['database_files']['cli-pin.json'])
    journal.data['cli_pin'] = {'version': pin['version'], 'files': pin['files']}
    nonce = secrets.token_hex(16)
    path, evidence = sql_file(journal, stage, package['database_files'][stage + '.sql'],
                              nonce, len(requests) + 1)
    request = {'stage': stage, 'run_nonce': nonce, 'project_ref': PROJECT,
               'read_only': stage != 'apply', 'status': 'intent_recorded',
               'started_at_utc': now(), **evidence}
    requests.append(request)
    journal.save()
    argv = [str(pin['entrypoint']), '--workdir', str(target), '--profile', 'supabase',
            '--agent', 'no', '--output', 'json', '--output-format', 'json', 'db', 'query',
            '--linked', '--project-ref', PROJECT, '--file', str(path)]
    try:
        raw = process(journal, 'database_' + stage, argv, target,
                      clean_environment(home, pin['sidecar']), timeout=50, maximum=64 * 1024)
        project_link(target)
        guard()
        response = parse_response(raw, nonce, stage, binding['contract'])
        del raw
        request.update(status='response_confirmed', finished_at_utc=now(), response=response)
        journal.save()
        return response
    except BaseException as error:
        code = error.code if isinstance(error, Stop) else 'INTERRUPTED' if isinstance(error, KeyboardInterrupt) else 'DATABASE_LOCAL_ERROR'
        request.update(status='not_confirmed', finished_at_utc=now(), error_code=code)
        journal.save()
        raise


def require_verified(journal, package):
    binding = release_binding(package)
    confirmation = journal.data.get('database_commit_confirmation')
    require(journal.data.get('database_release') == binding and journal.data.get('database') == 'verified'
            and type(confirmation) is dict, 'DATABASE_READBACK_REQUIRED')
    response = confirmation.get('response')
    require(type(response) is dict and response.get('stage') == 'verify'
            and response.get('state') == 'after' and response.get('recognized') is True
            and response.get('announcements_verified') is True and response.get('media_policy_verified') is True
            and response.get('read_only') is True
            and response.get('baseline_sha256') == binding['contract']['baseline_sha256']
            and response.get('installed_sha256') == binding['contract']['installed_sha256'],
            'DATABASE_READBACK_REQUIRED')
    requests = journal.data['database_requests']
    require(any(row.get('stage') == 'verify' and row.get('status') == 'response_confirmed'
                and row.get('response') == response for row in requests), 'DATABASE_READBACK_EVIDENCE_MISSING')


def install_and_verify(journal, home, target, package, guard):
    """Recover a possibly committed apply by reading, never replaying its SQL.

    This is also run after a local commit/push interruption, before publication
    continues. Every invocation requires a new independent database readback.
    """
    require(journal.data.get('publish_requested') is True, 'EXPLICIT_PUBLISH_REQUIRED')
    guard()
    require_command_cleanup(journal)
    binding = release_binding(package)
    previous = journal.data.get('database_release')
    require(previous is None or previous == binding, 'DATABASE_RELEASE_CHANGED')
    journal.data['database_release'] = binding
    journal.save()
    count = journal.data.get('database_apply_count')
    require(type(count) is int and count in (0, 1), 'DATABASE_APPLY_COUNT_INVALID')
    intent = journal.data.get('database_apply_intent')
    require((count == 0 and intent is None) or
            (count == 1 and type(intent) is dict and intent.get('binding') == binding),
            'DATABASE_APPLY_JOURNAL_INVALID')
    if count == 0 and journal.data.get('database') != 'verified':
        print('Kontrollin profiiliteadete andmebaasi täpset lähteolukorda…', flush=True)
        before = query(journal, home, target, package, 'preflight', guard)
        require(before['state'] in ('before', 'after'), 'DATABASE_BASELINE_NOT_RECOGNIZED')
        if before['state'] == 'before':
            guard()
            journal.data.update(database='apply_intent', database_apply_count=1,
                database_apply_intent={'binding': binding, 'recorded_at_utc': now(), 'status': 'outcome_unverified'})
            journal.save()
            print('Paigaldan profiiliteated ja piiratud pildiligipääsu…', flush=True)
            try:
                applied = query(journal, home, target, package, 'apply', guard)
                journal.data['database_apply_intent'].update(status='response_confirmed', response=applied)
                journal.data['database'] = 'apply_returned'
                journal.save()
            except Stop as error:
                # Local timeout/nonzero/malformed response does not prove rollback.
                # The next operation is the separate read-only verification only.
                if error.report_is_stale:
                    raise
                require_command_cleanup(journal)
                journal.data['database_apply_intent']['response_error_code'] = error.code
                journal.data['database'] = 'verify_pending'
                journal.save()
    journal.data['database'] = 'verify_pending'
    journal.save()
    print('Kinnitan profiiliteadete paigalduse eraldi ainult lugemise päringuga…', flush=True)
    after = query(journal, home, target, package, 'verify', guard)
    require(after['state'] == 'after', 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
    journal.data.update(database='verified', database_commit_confirmation={
        'response': after, 'verified_at_utc': now(), 'separate_read_only_request': True})
    journal.save()
    require_verified(journal, package)
