"""One profile-announcements database release; unrelated service mutations stay absent."""
from selqiro_profile_announcements_support import require


def require_release_scope(journal):
    value = journal.data
    require(all(value.get(key) == 'not_performed' for key in (
        'storage_operations', 'storage_state', 'storage_object_operations',
        'api_operations', 'keychain_operations', 'application_row_deletion',
        'account_closure_deletion', 'smtp_auth_configuration', 'dependency_install',
        'provider_configuration', 'legacy_ad_backfill')), 'ANNOUNCEMENTS_OPERATION_SCOPE_REFUSED')
    for key in ('storage_update_count', 'api_request_count', 'keychain_read_count'):
        require(type(value.get(key)) is int and value[key] == 0, 'ANNOUNCEMENTS_OPERATION_COUNT_INVALID')
    for key in ('storage_requests', 'api_requests'):
        require(type(value.get(key)) is list and value[key] == [], 'ANNOUNCEMENTS_REQUEST_SCOPE_INVALID')
    require(type(value.get('database_apply_count')) is int and value['database_apply_count'] in (0, 1)
            and value.get('database') in ('not_performed', 'apply_intent', 'apply_returned',
                                         'verify_pending', 'verified'), 'ANNOUNCEMENTS_DATABASE_STATE_INVALID')
    requests = value.get('database_requests')
    require(type(requests) is list and len(requests) <= 16
            and all(type(row) is dict and row.get('stage') in ('preflight', 'apply', 'verify')
                    and row.get('read_only') == (row['stage'] != 'apply') for row in requests)
            and sum(row['stage'] == 'apply' for row in requests) <= value['database_apply_count'],
            'ANNOUNCEMENTS_DATABASE_REQUEST_SCOPE_INVALID')
    require(all(key not in value for key in (
        'storage_release', 'storage_update_intent', 'storage_confirmation',
        'storage_private_confirmation', 'storage_commit_confirmation',
        'credential', 'api_worker', 'worker_file')), 'ANNOUNCEMENTS_FOREIGN_STATE_REFUSED')
