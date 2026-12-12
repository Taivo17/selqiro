"""Current own-UID runtime/cwd observations; never reconstruct historical cleanup."""
import os
from pathlib import Path
import re
import time

from selqiro_profile_announcements_support import Stop, require, now
from selqiro_profile_announcements_process_snapshot import PS, LSOF, metadata, parse_ps

MAX_RUNTIME_PIDS = 128
RUNTIME_PS_FIELDS = 'pid=,ppid=,pgid=,ruid=,uid=,stat=,ucomm='
RUNTIME = re.compile(r'^(node(?:js)?|npm|npx|next|bun|deno)(?:$|[ ._(+\-])', re.I)


def candidates(rows):
    return {pid: row for pid, row in rows.items()
            if not row['stat'].startswith('Z') and RUNTIME.match(row['ucomm'].rsplit('/', 1)[-1])}


def own_snapshot(uid, probes):
    raw, stderr, proof = metadata([PS, '-x', '-U', str(uid), '-o', RUNTIME_PS_FIELDS])
    probes.append(proof)
    require(not stderr and proof['exit_code'] == 0, 'CURRENT_RUNTIME_PS_FAILED')
    rows = parse_ps(raw, names=True, real_uid=True)
    # Apple -U selects real UID; uid is effective UID and may differ for
    # legitimate non-runtime processes. Preserve the complete real-UID map.
    proof['uid_scope'] = {'selector': 'real_uid', 'row_count': len(rows),
        'matching_real_uid_count': sum(row['ruid'] == uid for row in rows.values()),
        'different_effective_uid_count': sum(row['uid'] != uid for row in rows.values())}
    require(rows and all(row['ruid'] == uid for row in rows.values()), 'CURRENT_RUNTIME_UID_SCOPE_FAILED')
    selected = candidates(rows)
    require(all(row['uid'] == uid for row in selected.values()), 'CURRENT_RUNTIME_EFFECTIVE_UID_MISMATCH')
    require(len(selected) <= MAX_RUNTIME_PIDS, 'CURRENT_RUNTIME_CANDIDATE_LIMIT')
    return rows


def parse_cwds(raw, selected):
    """Parse only NUL fields with lsof's newline process/file set terminators."""
    require(not raw or raw.endswith(b'\0\n'), 'CURRENT_RUNTIME_CWD_FORMAT_INVALID')
    found, pid, file_open = {}, None, False
    try:
        for field in raw.split(b'\0'):
            field = field.lstrip(b'\n')
            if not field:
                continue
            tag, value = field[:1], field[1:]
            if tag == b'p':
                require(value.isdigit(), 'CURRENT_RUNTIME_CWD_FORMAT_INVALID')
                pid = int(value)
                require(pid in selected and pid not in found, 'CURRENT_RUNTIME_CWD_SCOPE_FAILED')
                found[pid] = None
                file_open = False
            elif tag == b'f':
                require(pid is not None and value == b'cwd' and not file_open,
                        'CURRENT_RUNTIME_CWD_FORMAT_INVALID')
                file_open = True
            elif tag == b'n':
                require(pid is not None and file_open and found[pid] is None,
                        'CURRENT_RUNTIME_CWD_FORMAT_INVALID')
                path = value.decode('utf-8', errors='strict')
                require(path.startswith('/') and len(path) <= 8192 and '\\' not in path
                        and all(ord(ch) >= 32 and ord(ch) != 127 for ch in path)
                        and not path.endswith((' (deleted)', ' (revoked)')),
                        'CURRENT_RUNTIME_CWD_UNAVAILABLE')
                require('..' not in Path(path).parts and '.' not in path.split('/'),
                        'CURRENT_RUNTIME_CWD_FORMAT_INVALID')
                found[pid] = path
            else:
                raise Stop('CURRENT_RUNTIME_CWD_FORMAT_INVALID')
    except (ValueError, UnicodeError):
        raise Stop('CURRENT_RUNTIME_CWD_FORMAT_INVALID') from None
    require(all(path is not None for path in found.values()), 'CURRENT_RUNTIME_CWD_UNAVAILABLE')
    return found


def within_repository(cwd, target):
    # Darwin can report the APFS data-volume alias. Treat both forms as related;
    # this read check never follows paths outside the already verified repository.
    alias = '/System/Volumes/Data'
    normalized = cwd[len(alias):] if cwd.startswith(alias + '/') else cwd
    expected = str(target)
    if expected.startswith(alias + '/'):
        expected = expected[len(alias):]
    return normalized == expected or normalized.startswith(expected + '/')


def fingerprint(row):
    return tuple(row[key] for key in ('pid', 'ppid', 'pgid', 'ruid', 'uid', 'ucomm'))



def lsof_read_options(probes):
    # -D is compile-time optional. Complete help describes this binary's
    # capabilities; no device cache exists when -D is not advertised.
    raw, stderr, item = metadata([LSOF, '-h', '-O'], maximum=64 * 1024)
    probes.append(item)
    help_text = raw + b'\n' + stderr
    require(item['exit_code'] in (0, 1) and re.search(rb'(?m)^lsof[ \t]+4\.[0-9]', help_text)
            and b'usage:' in help_text.lower()
            and all(option in help_text for option in (b'-O', b'-d', b'-F', b'-p')),
            'CURRENT_RUNTIME_LSOF_CAPABILITY_UNAVAILABLE')
    cache = re.search(rb'(?<![A-Za-z0-9])-D(?:[ \t]|$)', help_text) is not None
    return (['-Di'], 'disabled_by_option') if cache else ([], 'not_built_in_per_help')


def observe(target, uid, probes, observation=None):
    observation = {} if observation is None else observation
    before = candidates(own_snapshot(uid, probes))
    observation.update(status='checking', before_candidate_count=len(before))
    paths = {}
    if before:
        cache_options, cache_state = lsof_read_options(probes)
        observation['device_cache'] = cache_state
        argv = [LSOF, '-n', '-P', '-O'] + cache_options + ['-a', '-p', ','.join(map(str, sorted(before))),
                '-d', 'cwd', '-F0pfn']
        raw, stderr, proof = metadata(argv, timeout=4.0)
        probes.append(proof)
        require(not stderr and proof['exit_code'] in (0, 1), 'CURRENT_RUNTIME_LSOF_FAILED')
        paths = parse_cwds(raw, before)
        require(proof['exit_code'] == 0 or not paths, 'CURRENT_RUNTIME_LSOF_FAILED')
    after_all = own_snapshot(uid, probes)
    after = candidates(after_all)
    observation.update(after_candidate_count=len(after),
                       vanished_candidate_count=len(set(before) - set(after_all)))
    # Missing cwd is accepted only for a PID absent from a fresh own-UID snapshot.
    # A new/changing candidate is ambiguous and stops this continuation.
    require(not (set(after) - set(before)), 'CURRENT_RUNTIME_CHANGED_DURING_CHECK')
    for pid in set(before) & set(after_all):
        require(fingerprint(after_all[pid]) == fingerprint(before[pid]), 'CURRENT_RUNTIME_CHANGED_DURING_CHECK')
        require(pid in paths, 'CURRENT_RUNTIME_CWD_UNAVAILABLE')
    related = []
    for pid, path in paths.items():
        if within_repository(path, target):
            value = {key: before[pid][key] for key in ('pid', 'ppid', 'pgid')}
            kind = RUNTIME.match(before[pid]['ucomm'].rsplit('/', 1)[-1]).group(1).lower()
            value['runtime_kind'] = 'node' if kind == 'nodejs' else kind
            related.append(value)
    observation.update(related_runtime_count=len(related), related_runtimes=related)
    require(not related, 'CURRENT_REPOSITORY_RUNTIME_PRESENT')
    observation['status'] = 'no_related_runtime_observed'
    return observation


def check_current_runtime(journal, target, home):
    target, home = Path(target), Path(home)
    require(target.is_absolute() and home.is_absolute() and target == home / 'selqiro',
            'CURRENT_RUNTIME_TARGET_INVALID')
    require(os.getuid() == os.geteuid(), 'CURRENT_RUNTIME_UID_MISMATCH')
    result = {'status': 'checking', 'checked_at_utc': now(),
              'scope': 'current_own_real_uid_javascript_runtime_cwd', 'observations': [], 'probes': [],
              'old_cleanup_reconstructed': False, 'raw_process_output_exported': False,
              'runtime_signals_sent': False, 'probe_cleanup_scope': 'own_probe_child_only', 'error_code': None}
    journal.data.setdefault('runtime_observations', []).append(result)
    journal.save()
    try:
        for index in range(2):
            if index:
                time.sleep(0.1)
            observation = {'status': 'checking'}
            result['observations'].append(observation)
            observe(target, os.getuid(), result['probes'], observation)
        result['status'] = 'no_related_runtime_observed'
    except Stop as error:
        result.update(status='not_confirmed', error_code=error.code)
        if result['observations']:
            result['observations'][-1].update(status='not_confirmed', error_code=error.code)
        if hasattr(error, 'probe_evidence'):
            result['probes'].append(error.probe_evidence)
        raise
    except (OSError, ValueError):
        result.update(status='not_confirmed', error_code='CURRENT_RUNTIME_LOCAL_CHECK_FAILED')
        raise Stop('CURRENT_RUNTIME_LOCAL_CHECK_FAILED') from None
    finally:
        result['finished_at_utc'] = now()
        journal.save()
    return result
