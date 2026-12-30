"""Independent runner checks. The label is private and unique to a single run."""
import os
from pathlib import Path
import re
import secrets
import tempfile

from cleanup_checks import require_absent
from driver_io import docker
from measurement_evidence import require
from storage_restart import verify_restart


SUMMARY = (b'STORAGE_PASS forced_exit=137 same_container=1 fresh_storage=1 '
           b'volume_control=1 volume_delta=0 containers_left=0 trace_roots_left=0\n')


def volumes():
    # Compare in memory only. Unrelated volumes are never touched.
    return frozenset(docker('volume','ls','-q').splitlines())


def tagged(label, volume=False):
    require(re.fullmatch(r'selqiro\.offline=[a-f0-9]{32}',label), 'scope')
    args = ('volume','ls','-q') if volume else ('ps','-aq','--no-trunc')
    ids = docker(*args,'--filter','label='+label).splitlines()
    require(all(re.fullmatch('[a-f0-9]{64}',item) for item in ids), 'invalid resource')
    return set(ids)


def volume_control(label, initial):
    # A real, empty, unmounted control verifies the inventory can detect a
    # leftover. No volume is attached to any gateway, owner or observer.
    item = docker('volume','create','--driver','local','--label',label)
    require(re.fullmatch('[a-f0-9]{64}',item) and item not in initial, 'control identity')
    require(tagged(label,True)=={item} and volumes()==initial|{item}, 'control missing')
    require(docker('volume','rm',item)==item, 'control removal')
    require(not tagged(label,True) and volumes()==initial, 'control remains')


def verify_final(label, initial):
    require(not tagged(label), 'container remains')
    require(not tagged(label,True) and volumes()==initial, 'volume change')


def discard_owned(label, initial):
    # Failure handling is never treated as evidence of success. Keep trying
    # the remaining owned resources even if one Docker removal fails.
    failed = False
    for volume in (False,True):
        try:
            items = tagged(label,volume)
        except Exception:
            failed = True
            continue
        for item in items:
            try:
                if volume:
                    require(item not in initial, 'protected volume')
                    docker('volume','rm',item)
                else:
                    docker('rm','-fv',item)
            except Exception:
                failed = True
    require(not failed, 'incomplete emergency cleanup')


def supervised(image, run):
    require(re.fullmatch('sha256:[0-9a-f]{64}',image), 'image')
    label = 'selqiro.offline='+secrets.token_hex(16)
    initial = volumes()
    verify_final(label,initial)
    try:
        volume_control(label,initial)
        require(verify_restart(image,label) is True, 'restart control')
        verify_final(label,initial)
        with tempfile.TemporaryDirectory(dir='/dev/shm') as tmp:
            root = Path(tmp)
            env = dict(os.environ, TMPDIR=tmp, SELQIRO_TRIAL_LABEL=label)
            report = run(image,env)
            require(not list(root.iterdir()), 'trace root not empty')
        require_absent(root)
        verify_final(label,initial)
    except BaseException:
        discard_owned(label,initial)
        raise
    # Fixed receipt generated only after the two controls and the last
    # independent inventory. A partial driver transcript is never released.
    return SUMMARY + report
