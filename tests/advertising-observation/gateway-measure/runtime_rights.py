"""Read-only checks on the actual Docker configuration and live role roots."""
import hashlib
import json
import re

from driver_io import docker


class RightsError(RuntimeError):
    """Fixed diagnostic only. Never include Docker data or process status."""


def check(ok, reason):
    if not ok:
        raise RightsError(reason)


# Inspect the created container by immutable ID before its entrypoint runs.
# Leave environment variables, labels and raw command text out of diagnostics.
FORMAT = ('[{{json .Id}},{{json .Image}},{{json .State.Status}},{{json .Config.User}},'
          '{{json .Path}},{{json .Args}},{{json .Mounts}},{{json .HostConfig}}]')
STANDALONE = ('target','storage','interface')
# The only two shell bodies allowed on the short-lived B2 setup container.
SETUP_HASH = {
    'link_create': '01f716d0a1bbf3219fc20c8b07d1c6c19cf8f18e873f21282fd02fdd1a8229c2',
    'link_remove': '006df988667b15b8f9d07cf7b72c9063b60c26066b6d212aa813d81bf494ed68',
}
PROFILES = {
    # Initial user, executable, permitted arguments, additional capabilities, MiB, PID limit.
    'target': ('1000:1000','/usr/bin/sleep', (['300'],), [], 1024,128),
    'storage': ('1000:1000','/bin/sleep', (['180'],), [],1024,128),
    'interface': ('1000:1000','/usr/bin/sleep', (['300'],), [],128,32),
    'management': ('12012:12012','/opt/calibration', (['management'],), [],64,16),
    **{kind: ('0:0','/bin/sh', (['-eu','-c',digest],), ['NET_ADMIN'],128,32)
       for kind,digest in SETUP_HASH.items()},
    'setup': ('0:0','/bin/bash', (['-ec','6c51074ccb6ed48df5c3c170e2d17ddeef4e2f6485cc8c68f97d5fae25f7f80b'],), ['NET_ADMIN'],64,16),
    'meter': ('0:0','/opt/meter', ([],['management']), ['NET_RAW'],64,4),
}


def _container(record, image, cid, role, target):
    ident, digest, state, user, path, args, mounts, host = record
    expected, executable, allowed, caps, mib, pids = PROFILES[role]
    check((ident,digest,state) == (cid,image,'created'), 'container identity')
    if role == 'setup':
        check(isinstance(args,list) and len(args)==2,'namespace setup')
        args = [args[0],hashlib.sha256(args[1].encode()).hexdigest()]
    if role in SETUP_HASH:
        check(isinstance(args,list) and len(args)==3,'setup arguments')
        args = [*args[:2],hashlib.sha256(args[2].encode()).hexdigest()]
    check(user == expected and path == executable and
          ([] if args is None else args) in allowed, 'entrypoint')
    check(host['NetworkMode'] == ('none' if role in STANDALONE else 'container:'+target)
          and host['LogConfig']['Type'] == 'none' and host['ReadonlyRootfs'] is True
          and host['Privileged'] is False and host['PublishAllPorts'] is False,
          'container isolation')
    check(host['PidMode'] == host['UTSMode'] == host['UsernsMode'] == ''
          and host['IpcMode'] in ('private','none')
          and host['CgroupnsMode'] == 'private', 'namespaces')
    for key in ('Binds','Mounts','VolumesFrom','Devices','DeviceRequests','DeviceCgroupRules',
                'GroupAdd','PortBindings','Links','ExtraHosts'):
        check(not host.get(key), 'extra access')
    check(host['CapDrop'] == ['ALL'] and
          [c.removeprefix('CAP_') for c in (host['CapAdd'] or [])] == caps
          and host['SecurityOpt'] in (['no-new-privileges'],['no-new-privileges=true']),
          'capabilities')
    check(host['Memory'] == mib*1024*1024 and host['PidsLimit'] == pids
          and [u for u in host['Ulimits'] if u['Name'] == 'core']
          == [{'Name':'core','Soft':0,'Hard':0}], 'limits')
    # Docker can show the /tmp tmpfs under HostConfig only until start.
    if mounts is None:
        mounts = []
    check(isinstance(mounts,list) and len(mounts) <= int(role in ('target','storage'))
          and all(m['Type']=='tmpfs' and m['Destination']=='/tmp' for m in mounts), 'mounts')
    tmp = host.get('Tmpfs')
    if role in ('target','storage'):
        sysctls = {'net.ipv4.ip_unprivileged_port_start':'53'}
        if role=='target':
            sysctls.update({'net.ipv4.ip_forward':'0','net.ipv6.conf.all.forwarding':'0'})
        check(host['ShmSize'] == 128*1024*1024
              and host['Sysctls'] == sysctls
              and set(tmp) == {'/tmp'} and sorted(tmp['/tmp'].split(',')) ==
              sorted('rw,noexec,nosuid,nodev,size=384m,mode=1777'.split(',')), 'temporary storage')
    else:
        check(not tmp and not host.get('Sysctls'), 'unexpected override')


def check_container(image, cid, role, target=None):
    try:
        check(role in PROFILES and re.fullmatch('sha256:[a-f0-9]{64}',image)
              and re.fullmatch('[a-f0-9]{64}',cid), 'container reference')
        check(target is None if role in STANDALONE else
              target != cid and re.fullmatch('[a-f0-9]{64}',target), 'network reference')
        raw = docker('inspect','--type','container','-f',FORMAT,cid)
        _container(json.loads(raw),image,cid,role,target)
    except RightsError:
        raise
    except Exception:
        raise RightsError('container inspection') from None


# A separate non-role process reads status, then rechecks each start tick.
# Only selected numeric fields leave the container. Each application root
# must have a filter in addition to the reader's Docker seccomp baseline.
STATUS = r"""
    FNR == 1 {file++}
    file == 1 {
        if ($1 == "Seccomp_filters:" && NF == 2) print "baseline", $2
        next
    }
    file % 2 == 1 {
        if (FNR != 1 || !sub(/^.*[)] /,"") || $20 !~ /^[1-9][0-9]*$/) exit 1
        print file-1, "Birth:", $20
        next
    }
    $1 ~ /^(Pid|Tgid|Uid|Gid|Groups|NoNewPrivs|Seccomp|Seccomp_filters|CapInh|CapPrm|CapEff|CapBnd|CapAmb):$/ {
        print file, $0
    }
    END {if (file != 9) exit 1}
"""
ROLES = (12001,12002,12003,12004)


def _roles(data, roots, snapshots):
    baseline, *rows = data.splitlines()
    m = re.fullmatch(r'baseline ([1-9][0-9]{0,3})',baseline)
    check(m, 'seccomp baseline')
    groups = {str(2*i):{} for i in range(1,5)}
    for row in rows:
        number, name, *values = row.split()
        group = groups[number]
        check(name not in group, 'duplicate evidence')
        group[name] = values
    for index,uid in enumerate(ROLES,1):
        pid = roots[uid]
        expected = {
            'Pid:':[str(pid)],'Tgid:':[str(pid)],'Birth:':[str(snapshots[uid].births[pid])],
            'Uid:':[str(uid)]*4,'Gid:':[str(uid)]*4,'NoNewPrivs:':['1'],'Seccomp:':['2'],
            **{name+':':['0'*16] for name in ('CapInh','CapPrm','CapEff','CapBnd','CapAmb')}
        }
        got = groups[str(2*index)]
        check(got.pop('Groups:') in ([],[str(uid)]), 'role groups')
        filters, = got.pop('Seccomp_filters:')
        check(re.fullmatch('[1-9][0-9]{0,3}',filters) and int(filters) > int(m[1]), 'role filter')
        check(got == expected, 'role status')


def verify_roles(trial, roots):
    try:
        check(not trial.stopped and trial.grants == 0 and set(roots) == set(ROLES)
              and len(set(roots.values())) == 4 and
              all(type(p) is int and 1 < p < 2**31 for p in roots.values()), 'role reference')
        files = [f'/proc/{roots[uid]}/{field}' for uid in ROLES for field in ('status','stat')]
        data = trial.owner('awk',STATUS,'/proc/self/status',*files)
        _roles(data,roots,trial.watch.snapshots)
    except RightsError:
        trial.stopped = True
        raise
    except Exception:
        trial.stopped = True
        raise RightsError('role inspection') from None
