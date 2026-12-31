"""A synthetic, data-free management connection alongside the four roles."""
from contextlib import contextmanager
import re

from cleanup_checks import label
from runtime_rights import check_container
from driver_io import docker, expect, finish, launch, line, send
from management_binding import Evidence, Process, check, reference, tcp

# This reader runs unprivileged in the separate control container. PID 1
# there is the fixed helper. Never inspect a locked role's descriptor table.
READ = r'''
test "$(readlink /proc/1/exe)" = /opt/calibration
test "$(cat /proc/1/cgroup)" = "0::/"
test "$(stat -c %u /proc/1)" = 12012
readlink /proc/1/ns/net
stat -c %i /sys/fs/cgroup
awk '{if (!sub(/^.*[)] /,"") || $20 !~ /^[1-9][0-9]*$/) exit 1; print $20}' /proc/1/stat
readlink "/proc/1/fd/$1"
readlink "/proc/1/fd/$2"
'''


def descriptors(row):
    m = re.fullmatch(r'HOLD ([1-9]\d{0,3}) ([1-9]\d{0,3}) ([1-9]\d{0,19}) ([1-9]\d{0,19})',row)
    check(m and m[1] != m[2] and min(int(m[1]),int(m[2])) >= 3 and m[3] != m[4], 'helper')
    return m.groups()


def identity(row, fds):
    m = re.fullmatch(r'net:\[([1-9]\d{0,19})\]\n([1-9]\d{0,19})\n([1-9]\d{0,19})\n'
                     r'socket:\[([1-9]\d{0,19})\]\nsocket:\[([1-9]\d{0,19})\]',row)
    check(m and m.groups()[3:] == fds[2:], 'descriptor')
    return Process(*map(int,m.groups()))


def sample(t, cid, p, fds):
    check(p.poll() is None and t.sensor.poll() is None, 'lifetime')
    raw = docker('exec','--user','12012:12012',cid,'/bin/sh','-eu','-c',READ,'read',*fds[:2])
    helper = identity(raw,fds)
    sockets = tcp(t.owner('cat','/proc/net/tcp'))
    check(p.poll() is None, 'lifetime')
    t.management.observe(t, Evidence(helper,sockets))


@contextmanager
def helper(t):
    # No host interface, volume, port publication or added capability. The
    # only shared namespace is the already inspected network=none namespace.
    cid = docker('create','-i','--init=false','--label',label(),'--log-driver','none','--read-only',
                 '--cap-drop','ALL','--security-opt','no-new-privileges','--ulimit','core=0:0',
                 '--network','container:'+t.cid,'--cgroupns','private','--user','12012:12012',
                 '--pids-limit','16','--memory','64m','--entrypoint','/opt/calibration',
                 t.control_image,'management')
    check(re.fullmatch('[a-f0-9]{64}',cid), 'container')
    p = None
    try:
        check_container(t.control_image, cid, 'management', t.cid)
        fmt = ('{{.Image}} {{.HostConfig.NetworkMode}} {{.HostConfig.CgroupnsMode}} '
               '{{.HostConfig.LogConfig.Type}} {{.HostConfig.ReadonlyRootfs}} {{len .Mounts}}')
        check(docker('inspect','-f',fmt,cid) ==
              t.control_image+' container:'+t.cid+' private none true 0', 'container')
        p = launch(['start','-a','-i',cid])
        fds = descriptors(line(p,'management hold'))
        yield cid,p,fds
        send(p,b'C')
        expect(p,'PROBE management accepted=1 denied=0 bytes=0')
        finish(p,'management')
        check(not p.stderr.read(1), 'diagnostic')
    finally:
        docker('rm','-fv',cid)
        check(not docker('ps','-aq','--no-trunc','--filter','id='+cid), 'cleanup')
        if p is not None:
            p.wait(timeout=8)
            for stream in (p.stdin,p.stdout,p.stderr):
                stream.close()


def overlap(t):
    try:
        check(t.waiting and not t.stopped and not t.handoff and t.management.ref is None, 'order')
        t.sequence += 1
        send(t.sensor,b'J')
        m = re.fullmatch(rf'WINDOW {t.sequence} ([1-9][0-9]{{0,4}})',line(t.sensor,'window',2))
        check(m,'window')
        t.management.ref = reference(t,int(m[1]))
        with helper(t) as args:
            sample(t,*args)
            # Actual TLS response bytes cross the shared interface while
            # both management endpoints are still open and independently held.
            t.receive_prefix()
            sample(t,*args)
        t.sequence += 1
        send(t.sensor,b'Y')
        expect(t.sensor,f'CLOSED {t.sequence}')
    except Exception:
        t.stopped = True
        raise
