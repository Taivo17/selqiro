"""One disposable, networkless storage control. No application request is made."""
import re

from cleanup_checks import verify_empty, verify_seeded
from runtime_rights import check_container
from driver_io import docker
from fixture_owners import FixtureOwners
from measurement_evidence import require


def _start(cid, image, label):
    docker('start', cid)
    fmt = ('{{.Id}} {{.Image}} {{index .Config.Labels "selqiro.offline"}} '
           '{{.Config.User}} {{.HostConfig.NetworkMode}} {{.HostConfig.LogConfig.Type}} '
           '{{.HostConfig.ReadonlyRootfs}} {{.State.Status}} {{.State.Pid}} {{.State.StartedAt}}'
           '{{range .Mounts}}{{if ne .Type "tmpfs"}} extra{{end}}{{end}}')
    row = docker('inspect', '--type', 'container', '-f', fmt, cid).split()
    require(len(row)==10 and row[:8]==[cid, image, label.partition('=')[2], '1000:1000',
                                      'none', 'none', 'true', 'running']
            and re.fullmatch('[1-9][0-9]*', row[8])
            and re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z', row[9]),
            'storage control identity')
    return row[8], row[9]


def verify_restart(image, label):
    require(re.fullmatch('sha256:[0-9a-f]{64}', image)
            and re.fullmatch(r'selqiro\.offline=[0-9a-f]{32}', label), 'storage control scope')
    cid = docker('create', '--label', label, '--log-driver', 'none', '--read-only',
                 '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--ulimit', 'core=0:0',
                 '--network', 'none', '--cgroupns', 'private', '--user', '1000:1000',
                 '--sysctl', 'net.ipv4.ip_unprivileged_port_start=53',
                 '--memory', '1g', '--pids-limit', '128', '--shm-size', '128m',
                 '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=384m,mode=1777',
                 '--entrypoint', '/bin/sleep', image, '180')
    require(re.fullmatch('[0-9a-f]{64}', cid), 'storage control id')
    try:
        check_container(image, cid, 'storage')
        pid, started = _start(cid, image, label)
        verify_empty(cid)
        owner = FixtureOwners()
        owner.cid = cid
        require(docker('exec', '--user', '12010:12010', cid,
                       'bash', '/opt/fixture/cert.sh') == 'OK', 'storage certificate')
        owner.control(1000, 'db-start')
        owner.control(12010, 'key-check')
        owner.control(1000, 'db-check', '0')
        verify_seeded(cid)

        # No fixture stop, unlink, or new container between the two observations.
        docker('kill', '--signal', 'KILL', cid)
        require(docker('wait', cid)=='137', 'storage control exit')
        fmt = '{{.Id}} {{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}} {{.State.StartedAt}}'
        require(docker('inspect', '--type', 'container', '-f', fmt, cid)
                == f'{cid} exited 137 false {started}', 'storage control kill')
        new_pid, new_start = _start(cid, image, label)
        require(new_pid != pid and new_start != started, 'storage control restart')
        verify_empty(cid)
    finally:
        docker('rm', '-fv', cid)
        require(not docker('ps', '-aq', '--no-trunc', '--filter', 'id='+cid),
                'storage control removal')
    return True
