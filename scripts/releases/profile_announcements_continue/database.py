"""One corrected guarded apply; every resume reconciles with an independent read."""
from selqiro_profile_announcements_continue_support import (
    Stop, require, normalized, now, OLD_PREFIX, BASELINE_SQL_SHA256, INSTALLED_SQL_SHA256,
)


def validate_intent(journal, binding):
    count = journal.data.get('database_apply_count')
    intent = journal.data.get('database_apply_intent')
    requests = journal.data.get('database_requests')
    require(type(count) is int and count in (0, 1) and type(requests) is list
            and len(requests) <= 16 and all(type(row) is dict and row.get('stage')
                in ('preflight', 'apply', 'verify') for row in requests), 'DATABASE_INTENT_INVALID')
    applies = [row for row in requests if row.get('stage') == 'apply']
    require(len(applies) <= 1, 'DATABASE_APPLY_LIMIT_EXCEEDED')
    if count == 0:
        require(intent is None and not applies and journal.data.get('database') in
                ('not_performed', 'preflight_pending'), 'DATABASE_ZERO_APPLY_STATE_INVALID')
    else:
        require(type(intent) is dict and intent.get('binding') == binding
                and type(intent.get('recorded_at_utc')) is str
                and intent.get('status') in ('outcome_unverified', 'response_confirmed'),
                'DATABASE_APPLY_INTENT_CHANGED')
        before_nonce = intent.get('preflight_nonce')
        require(any(row.get('stage') == 'preflight' and row.get('status') == 'response_confirmed'
                    and row.get('run_nonce') == before_nonce
                    and row.get('response', {}).get('state') == 'before' for row in requests),
                'DATABASE_BEFORE_RECEIPT_REQUIRED')
    return count


def install_and_verify(journal, home, target, package, modules, guard):
    db, transport = modules[OLD_PREFIX + 'database'], modules[OLD_PREFIX + 'transport']
    require(package.get('publish_requested') is True
            and journal.data.get('publish_requested') is True, 'EXPLICIT_PUBLISH_REQUIRED')
    guard()
    transport.require_command_cleanup(journal)
    binding = db.release_binding(package)
    require(binding['contract']['baseline_sha256'] == BASELINE_SQL_SHA256
            and binding['contract']['installed_sha256'] == INSTALLED_SQL_SHA256,
            'UNCHANGED_DATABASE_STATE_CONTRACT_REQUIRED')
    require(journal.data.get('database_release') in (None, binding), 'DATABASE_RELEASE_CHANGED')
    journal.data['database_release'] = binding
    count = validate_intent(journal, binding)
    journal.save()
    if count == 0:
        journal.data['database'] = 'preflight_pending'
        journal.save()
        print('Kontrollin parandatud eeltingimusi ja andmebaasi täpset lähteolukorda…', flush=True)
        before = db.query(journal, home, target, package, 'preflight', guard)
        # A first run cannot claim someone else's after-state as this install.
        require(before.get('state') == 'before', 'DATABASE_EXACT_BEFORE_REQUIRED')
        guard()
        journal.data.update(database='apply_intent', database_apply_count=1,
            database_apply_intent={'binding': binding, 'recorded_at_utc': now(),
                'preflight_nonce': before['run_nonce'], 'status': 'outcome_unverified'})
        journal.save()  # Permanent intent must be durable before query can run.
        print('Paigaldan profiiliteadete kontrollitud SQL-i…', flush=True)
        try:
            result = db.query(journal, home, target, package, 'apply', guard)
            journal.data['database_apply_intent'].update(status='response_confirmed', response=result)
            journal.data['database'] = 'apply_returned'
            journal.save()
        except BaseException as error:
            failure = normalized(error)
            if journal.save_failed or failure.report_is_stale:
                raise failure from None
            transport.require_command_cleanup(journal)
            journal.data['database_apply_intent']['response_error_code'] = failure.code
            journal.data['database'] = 'verify_pending'
            journal.save()
    # A recorded intent always consumes this package's only apply, even if a
    # crash occurred before the command began. No path above runs for count 1.
    validate_intent(journal, binding)
    journal.data['database'] = 'verify_pending'
    journal.save()
    print('Kinnitan tulemuse eraldi ainult lugemise päringuga…', flush=True)
    after = db.query(journal, home, target, package, 'verify', guard)
    require(after.get('state') == 'after', 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
    journal.data.update(database='verified', database_commit_confirmation={
        'response': after, 'verified_at_utc': now(), 'separate_read_only_request': True})
    journal.save()
    db.require_verified(journal, package)
