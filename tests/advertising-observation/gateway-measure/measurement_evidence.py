"""Read-only evidence checks for the isolated gateway trial."""
import re


def require(ok, label):
    if not ok:
        raise RuntimeError(label)


def trace_check(trace):
    # Require the opener guard's startup UDP refusal AND a distinct one
    # after the TCP DNS denial. A JS error alone could be a failed bind.
    udp = []
    events = []
    for row in trace.read_text().splitlines():
        if 'socket(AF_INET, SOCK_DGRAM' in row:
            require(re.search(r'socket\(AF_INET, SOCK_DGRAM(?:\|SOCK_(?:CLOEXEC|NONBLOCK))*, '
                              r'(?:IPPROTO_IP|IPPROTO_UDP|0)\)\s+= -1 EPERM\b', row),
                    'UDP socket not refused')
            udp.append(len(events))
        if 'connect(' not in row:
            continue
        if 'sa_family=AF_UNIX' in row:
            continue
        match = re.search(r'connect\(\d+, \{sa_family=AF_INET, sin_port=htons\((\d+)\), '
                          r'sin_addr=inet_addr\("(127\.0\.0\.[12]|169\.254\.77\.77)"\)\}, 16\)\s+= (0|-1 [A-Z]+)\b', row)
        require(match, 'unexpected opener connect')
        events.append(match.groups())
    denied = [('18443', '127.0.0.2', '-1 EACCES')]
    denied += [(port, '127.0.0.1', '-1 EACCES') for port in ('443', '5432', '6543', '53')]
    require(udp == [0, len(denied)], 'UDP startup and DNS socket order')
    denied += [(port, '169.254.77.77', '-1 EACCES') for port in ('80', '18443')]
    require(events[:-1] == denied, 'denied endpoint sequence')
    require(events[-1][:2] == ('18443', '127.0.0.1') and
            events[-1][2] in ('-1 EINPROGRESS', '0'), 'allowed endpoint')
    print('TRACE_PASS tcp_attempts=8 denied=7 errno=EACCES allowed=1 '
          'dns_tcp=53 dns_udp_socket=EPERM metadata_tcp=80,18443')


def packet_check(record):
    m = re.fullmatch(r'METER_PASS syn=1 forbidden=0 unexpected=0 packets=(\d+) '
                     r'rx=(\d+) tx=(\d+) drops=0', record)
    require(m and len(set(m.groups())) == 1 and int(m[1]) > 3, 'packet ledger')
    print(record)


def client_queue(table):
    # The disposable namespace has a single client for our fixed endpoint.
    # rx_queue is encrypted TCP data and may include FIN, never a body length.
    rows = (line.split() for line in table.splitlines()[1:])
    matches = [row for row in rows if row[2] == '0100007F:480B']
    require(len(matches) == 1, 'unique origin connection')
    row = matches[0]
    require(re.fullmatch(r'0100007F:[0-9A-F]{4}', row[1]) and int(row[9]) > 0, 'client identity')
    return (row[1], row[9]), row[3], int(row[4].split(':')[1], 16)


def snapshot(record, sequence, before, after):
    """Only accept a fresh sample with complete independent kernel evidence."""
    m = re.fullmatch(rf'COUNT {sequence} packets=([1-9]\d*) kernel=([1-9]\d*) '
                     r'rx=([1-9]\d*) tx=([1-9]\d*) drops=0', record)
    require(m and len(before) == len(after) == 16, 'invalid packet sample')
    counted, kernel, rx, tx = map(int, m.groups())
    require(all(before[i] == after[i] == 0 for i in (2, 3, 10, 11)), 'interface loss')
    received = after[1] - before[1]
    sent = after[9] - before[9]
    require(3 < kernel <= 2048 and kernel == rx == tx == received == sent,
            'kernel and interface counters disagree')
    return counted, kernel
