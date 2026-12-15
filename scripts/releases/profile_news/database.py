"""One guarded installation, independently read back; unknown writes never retry."""
import json
import os
import re
import secrets
from selqiro_my_area_management_support import Stop, require, now, sha, regular, strict_json
from selqiro_my_area_management_cli import PROJECT, pinned_cli, project_link, clean_environment
from selqiro_my_area_management_supervision import process, require_command_cleanup
from selqiro_profile_news_database_protocol import contract, parse_response
from selqiro_profile_news_journal import validate_state

MAX_REQUESTS = 5
STAGE_LIMITS = {'preflight': 2, 'apply': 1, 'verify': 2}
MAX_SQL_BYTES = 2 * 1024 * 1024


def release_binding(package):
    blobs = package['database_files']
    expected = contract(blobs['expected-contract.json'])
    require(set(blobs) == {'preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json',
                           'cli-pin.json'}, 'DATABASE_FILES_SCOPE_INVALID')
    declared = strict_json(blobs['expected-contract.json']).get('sql_sha256')
    require(type(declared) is dict and set(declared) == {'preflight.sql', 'apply.sql', 'verify.sql'}
            and all(declared.get(name) == sha(blobs[name])
            for name in ('preflight.sql', 'apply.sql', 'verify.sql')),
            'DATABASE_SQL_CONTRACT_MISMATCH')
    return {'project_ref': PROJECT, 'contract': expected,
            'files_sha256': {name: sha(raw) for name, raw in blobs.items()}}


def sql_file(journal, stage, template, nonce, sequence):
    require(stage in STAGE_LIMITS and type(nonce) is str and re.fullmatch('[0-9a-f]{32}', nonce),
            'DATABASE_SQL_REQUEST_INVALID')
    require(type(template) is bytes and 0 < len(template) <= MAX_SQL_BYTES
            and template.count(b'__RUN_NONCE__') == 1 and b'\0' not in template,
            'DATABASE_SQL_TEMPLATE_INVALID')
    require(stage == 'apply' or (b'READ ONLY;' in template and template.rstrip().endswith(b'ROLLBACK;')),
            'DATABASE_READ_ONLY_TEMPLATE_REQUIRED')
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
    require(len(requests) < MAX_REQUESTS and sum(row['stage'] == stage for row in requests)
            < STAGE_LIMITS[stage], 'DATABASE_REQUEST_LIMIT')
    if stage == 'apply':
        require(journal.data.get('database_apply_count') == 1
                and type(journal.data.get('database_apply_intent')) is dict,
                'DURABLE_DATABASE_APPLY_INTENT_REQUIRED')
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
            and response.get('news_verified') is True and response.get('authority_verified') is True
            and response.get('read_only') is True
            and response.get('baseline_sha256') == binding['contract']['baseline_sha256']
            and response.get('installed_sha256') == binding['contract']['installed_sha256'],
            'DATABASE_READBACK_REQUIRED')
    requests = journal.data['database_requests']
    matching = [row for row in requests if row.get('stage') == 'verify'
                and row.get('status') == 'response_confirmed' and row.get('response') == response]
    require(len(matching) == 1, 'DATABASE_READBACK_EVIDENCE_MISSING')
    row = matching[0]
    parse_response(json.dumps([{'result': response}]).encode(), row['run_nonce'], 'verify', binding['contract'])
    template = package['database_files']['verify.sql']
    executed = template.replace(b'__RUN_NONCE__', row['run_nonce'].encode('ascii'))
    require(row['read_only'] is True and row['project_ref'] == PROJECT
            and row['template_sha256'] == sha(template)
            and row['executed_sql_sha256'] == sha(executed)
            and row['executed_sql_bytes'] == len(executed), 'DATABASE_READBACK_QUERY_CHANGED')


def install_and_verify(journal, home, target, package, guard):
    """Recover a possibly committed apply by reading, never replaying its SQL.

    This is also run after a local commit/push interruption, before publication
    continues. Every invocation requires a new independent database readback.
    """
    require(journal.data.get('publish_requested') is True, 'EXPLICIT_PUBLISH_REQUIRED')
    validate_state(journal.data)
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
        print('Kontrollin Uudiste andmebaasiosa lähteolukorda…', flush=True)
        before = query(journal, home, target, package, 'preflight', guard)
        require(before['state'] in ('before', 'after'), 'DATABASE_BASELINE_NOT_RECOGNIZED')
        if before['state'] == 'before':
            guard()
            journal.data.update(database='apply_intent', database_apply_count=1,
                database_apply_intent={'binding': binding, 'recorded_at_utc': now(), 'status': 'outcome_unverified'})
            journal.save()
            print('Paigaldan Uudiste andmebaasiosa…', flush=True)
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
    print('Kinnitan Uudiste andmebaasiosa eraldi ainult lugemise päringuga…', flush=True)
    after = query(journal, home, target, package, 'verify', guard)
    require(after['state'] == 'after', 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
    journal.data.update(database='verified', database_commit_confirmation={
        'response': after, 'verified_at_utc': now(), 'separate_read_only_request': True})
    journal.save()
    require_verified(journal, package)
