"""One adapter over the unchanged, Mac-proven process supervisor."""
from selqiro_profile_announcements_transport import MAX_STDOUT, process as observed_process, require_command_cleanup
from selqiro_profile_announcements_runtime_check import check_current_runtime


def process(journal, stage, argv, cwd, env, timeout=60, maximum=MAX_STDOUT, ok=(0,)):
    first = len(journal.data['commands'])
    try:
        return observed_process(journal, stage, argv, cwd, env, timeout=timeout, maximum=maximum, ok=ok)
    finally:
        for row in journal.data['commands'][first:]:
            if 'cleanup_status' in row:
                row['cleanup'] = row['cleanup_status']
        if not journal.save_failed:
            journal.save()
