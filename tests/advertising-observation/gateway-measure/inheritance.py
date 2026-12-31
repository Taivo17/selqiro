"""Re-read each supervisor's descriptor receipts before either grant channel."""
from role_trace import ROLES, verify_role
from trace_stream import Snapshot, TraceError, read_events


class InheritanceStop(RuntimeError):
    """Expose only fixed reasons. Paths and supervisor data stay private."""


def need(ok, reason='conflict'):
    if not ok:
        raise InheritanceStop(reason)


def read_evidence(t):
    # Observation.read updates its accepted prefix immediately. Admission
    # needs a separate reading, committed only after all four agree.
    watch = t.watch
    try:
        return {uid:read_events(watch.path/str(uid),uid,watch.namespace,watch.cgroup)
                for uid in ROLES}
    except TraceError as exc:
        missing = str(exc) in ('source','missing','sequence')
        raise InheritanceStop('missing' if missing else 'conflict') from None
    except Exception:
        raise InheritanceStop('missing') from None


def receipts(events):
    need(type(events) is Snapshot and len(events)>=7, 'missing')
    marks = [(i,pid,v) for i,(_,pid,tag,v) in enumerate(events) if tag=='INHERIT']
    need(len(marks)>=2, 'missing')
    root, child = events[0][1], events[2][3]
    need(marks==[(1,root,0),(3,child,0)] and
         all(type(v) is int for _,_,v in marks))
    need(events[0][2:]==('START',0) and events[2][1:]==(root,'FORK',child)
         and root!=child and [row[1:] for row in events[4:7]]==
         [(child,'CHILD_TCP',0),(child,'PROBE',13),(child,'EXIT',0)])
    need(root in events.births and child in events.births, 'missing')
    need(0 < events.births[root] <= events.births[child] < 2**64)


def validate_evidence(t,streams):
    try:
        watch = t.watch
        need(not t.stopped and not t.grants and t.boundaries==['pre']
             and watch.roots_verified is True and watch.complete is False)
        for group in (streams,watch.snapshots,t.roles):
            need(type(group) is dict and set(ROLES)<=group.keys(), 'missing')
            need(set(group)==set(ROLES))
        seen = set()
        for uid in ROLES:
            old, fresh = watch.snapshots[uid], streams[uid]
            receipts(old)
            receipts(fresh)
            need(fresh is not old and fresh.extends(old))
            # Reuse the full role policy so a new event after the accepted
            # prefix cannot introduce an unmeasured child or network action.
            root = verify_role(fresh,uid,1,False,False,None,False)
            ids = {root} | {v for _,_,tag,v in fresh if tag in ('FORK','THREAD')}
            need(ids==set(fresh.births) and ids.isdisjoint(seen))
            seen.update(ids)
            need(t.roles[uid].poll() is None)
    except InheritanceStop:
        raise
    except Exception:
        raise InheritanceStop('conflict') from None


def before_grant(t):
    try:
        need(not t.stopped)
        streams = read_evidence(t)
        validate_evidence(t,streams)
        t.watch.snapshots = streams
    except InheritanceStop:
        t.stopped = True
        raise
    except Exception:
        t.stopped = True
        raise InheritanceStop('missing') from None
