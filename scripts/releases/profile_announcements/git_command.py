"""Bounded fixed-protocol Git commands; never shell-evaluate an argument."""
import re

from selqiro_profile_announcements_support import require
from selqiro_profile_announcements_transport import process

GIT = '/usr/bin/git'
PROTOCOL_OPTIONS = ['-c', 'protocol.allow=never', '-c', 'protocol.https.allow=always']


def git(journal, target, env, *args, ok=(0,), binary=False, timeout=45):
    argv = [GIT, '--no-pager', '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null',
            '-c', 'diff.external=', '-c', 'credential.interactive=false',
            '-c', 'http.followRedirects=false'] + PROTOCOL_OPTIONS + ['-C', str(target)] + list(args)
    label = 'git_' + re.sub('[^a-z0-9_]', '_', args[0])
    raw = process(journal, label, argv, target, env, timeout=timeout,
                  maximum=4 * 1024 * 1024, ok=ok)
    if binary:
        return raw
    try:
        return raw.decode('utf-8', errors='strict').strip()
    except UnicodeError:
        require(False, 'GIT_RESPONSE_ENCODING_INVALID')
