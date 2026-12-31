"""A3. Exact Linux policy routing and local-only addresses, read without NET_ADMIN."""
import json
import re


class RouteStop(RuntimeError):
    """Only a static section code is safe to disclose."""


def need(ok, section):
    if not ok:
        raise RouteStop(section)


def number(value, section):
    match = re.fullmatch(r'net:\[([1-9][0-9]{0,19})\]',value)
    need(match and int(match[1]) < 2**64,section)
    return int(match[1])


def setup_receipt(raw):
    parts = raw.split('\n')
    need(len(parts)==2 and parts[0]=='LOOPBACK_READY' and
         parts[1].startswith('FILTER_EMPTY '),'setup')
    return number(parts[1][len('FILTER_EMPTY '):],'setup')


# Neither ip nor the shell can report a failed read as an empty table.
# Family and record boundaries are defined by the controller. No filtering by
# device, prefix or routing table is permitted. Preserve rule priority order.
COMMANDS = {
    'first': 'readlink /proc/self/ns/net',
    'devices': 'ls -1 /sys/class/net',
    'forward': 'cat /proc/sys/net/ipv4/ip_forward /proc/sys/net/ipv4/conf/lo/forwarding '
               '/proc/sys/net/ipv6/conf/all/forwarding /proc/sys/net/ipv6/conf/lo/forwarding',
    'v4_addresses': 'ip -j -4 address show',
    'v6_addresses': 'ip -j -6 address show',
    'v4_routes': 'ip -j -4 route show table all',
    'v6_routes': 'ip -j -6 route show table all',
    'v4_rules': 'ip -j -4 rule show',
    'v6_rules': 'ip -j -6 rule show',
    'last': 'readlink /proc/self/ns/net',
}
SCRIPT = 'export LC_ALL=C\n' + ''.join(
    "echo '@"+name+"'\n"+command+"\n" for name,command in COMMANDS.items()
) + "echo '@end'\n"


def read_tables(trial):
    raw = trial.owner('/bin/bash','-ec',SCRIPT)
    need(isinstance(raw,str) and raw.isascii() and len(raw)<=32768,'read')
    fields = raw.split('@')
    need(fields[0]=='' and fields[-1]=='end' and len(fields)==len(COMMANDS)+2,'read')
    result = {}
    for expected,record in zip(COMMANDS,fields[1:-1]):
        name,_,value = record.partition('\n')
        need(name==expected and value.endswith('\n') and value.strip(),expected)
        result[name] = value[:-1]
    return result


# The kernel's local table holds the loopback subnet, loopback host,
# broadcast and one synthetic host-only test address. No route to a peer.
LOCAL = '127.0.0.1'
CANARY = '169.254.77.77'


def v4(dst):
    broadcast = dst=='127.255.255.255'
    return dict(type='broadcast' if broadcast else 'local',dst=dst,dev='lo',flags=[],
                protocol='kernel',scope='link' if broadcast else 'host',table='local',
                prefsrc=CANARY if dst==CANARY else LOCAL)


def address(local,prefix):
    extra = dict(protocol='kernel_lo') if local=='::1' else dict(label='lo')
    return dict(family='inet6' if local=='::1' else 'inet',local=local,prefixlen=prefix,
                scope='host',valid_life_time=4294967295,preferred_life_time=4294967295,**extra)


def rule(priority,**kw):
    return dict(priority=priority,src='all',**kw)


def prohibit():
    return [rule(20,uid_start=12001,uid_end=12004,action='prohibit'),
            rule(40,uid_start=12012,uid_end=12012,action='prohibit')]


def destinations():
    return [rule(100,table='local'),rule(32766,table='main')]


EXPECTED = {
    'v4_addresses':[address(LOCAL,8),address(CANARY,32)],
    'v6_addresses':[address('::1',128)],
    'v4_routes':[v4(dst) for dst in ('127.0.0.0/8',LOCAL,'127.255.255.255',CANARY)],
    'v6_routes':[dict(type='local',dst='::1',dev='lo',flags=[],table='local',protocol='kernel',
                      metric=0,pref='medium')],
    'v4_rules':[
        rule(10,dst=LOCAL,uid_start=12002,uid_end=12002,table='local'), prohibit()[0],
        rule(30,dst=LOCAL,uid_start=12012,uid_end=12012,table='local'), prohibit()[1],
        *destinations(),rule(32767,table='default')],
    'v6_rules':[*prohibit(),*destinations()],
}


def unique(pairs):
    values = dict(pairs)
    if len(values)!=len(pairs):
        raise ValueError('duplicate')
    return values


def encode(value):
    # Reject type substitutions, including false for an integer zero.
    return json.dumps(value,sort_keys=True,allow_nan=False)


def validate(tables):
    need(type(tables) is dict,'read')
    for section in COMMANDS:
        need(type(tables.get(section)) is str and tables[section],section)
    need(tables.keys()==COMMANDS.keys(),'fields')
    ns = number(tables['first'],'first')
    need(number(tables['last'],'last')==ns,'namespace')
    need(tables['devices']=='lo','devices')
    need(tables['forward']=='0\n0\n0\n0','forward')
    for name,want in EXPECTED.items():
        try:
            rows = json.loads(tables[name],object_pairs_hook=unique)
            need(type(rows) is list,name)
            if name.endswith('_addresses'):
                need(len(rows)==1 and rows[0]['ifname']=='lo' and type(rows[0]['ifindex']) is int
                     and rows[0]['ifindex']==1 and 'master' not in rows[0]
                     and 'link_index' not in rows[0]
                     and sorted(rows[0]['flags'])==['LOOPBACK','LOWER_UP','UP'],name)
                rows = rows[0]['addr_info']
            # No subset test. Reject extra or missing fields, rules, routes,
            # attributes, alternate tables and reordered priorities.
            need(encode(rows)==encode(want),name)
        except Exception:
            raise RouteStop(name) from None
    return ns


def inspect(trial, *, initial):
    try:
        need(not trial.stopped and trial.grants==0,'state')
        need(re.fullmatch('[a-f0-9]{64}',trial.cid),'target')
        ns = validate(read_tables(trial))
        need(type(trial.filter_namespace) is int and trial.filter_namespace==ns,'filter_namespace')
        if initial:
            need(trial.network_reference is None,'replay')
            trial.network_reference = (trial.cid,ns)
        else:
            need(trial.network_reference==(trial.cid,ns) and trial.watch.roots_verified
                 and trial.watch.namespace==ns,'binding')
    except RouteStop:
        trial.stopped = True
        raise
    except Exception:
        trial.stopped = True
        raise RouteStop('read') from None


def record(trial):
    inspect(trial,initial=True)


def before_grant(trial):
    inspect(trial,initial=False)
