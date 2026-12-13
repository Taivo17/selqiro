"""Use observed process completion without altering historical release evidence."""
import sys

from selqiro_profile_announcements_support import require
from selqiro_profile_announcements_transport import MAX_STDOUT, process
from selqiro_profile_announcements_runtime_check import check_current_runtime


def command(journal, stage, argv, cwd, env, timeout=60, allowed=(0,)):
    """Adapt new supervisor records to the original verification proof format.

    Prior release records keep their original cleanup claim. Only a command
    newly recorded by the mature supervisor receives the compatibility field.
    """
    commands = journal.data['commands']
    for row in commands:
        if 'cleanup_status' not in row:
            require(row.get('cleanup') == 'confirmed'
                    and row.get('status') not in ('starting', 'running'),
                    'CLI_PREVIOUS_TERMINATION_UNCONFIRMED')
    first_new = len(commands)
    try:
        return process(journal, stage, argv, cwd, env, timeout=timeout,
                       maximum=MAX_STDOUT, ok=allowed)
    finally:
        updated = False
        for row in journal.data['commands'][first_new:]:
            if 'cleanup_status' in row:
                row['cleanup'] = row['cleanup_status']
                updated = True
        if updated and not journal.save_failed:
            journal.save()


def install_bindings():
    """Bind every original release command consumer before continuing work."""
    names = ('selqiro_announcement_readability_support',
             'selqiro_announcement_readability_git_guard',
             'selqiro_announcement_readability_verification')
    modules = [sys.modules.get(name) for name in names]
    require(all(module is not None for module in modules),
            'SUPERVISOR_BINDING_MODULE_MISSING')
    for module in modules:
        module.command = command
