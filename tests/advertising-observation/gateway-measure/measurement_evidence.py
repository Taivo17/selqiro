"""Read-only evidence checks for the isolated gateway trial."""
import re


def require(ok, label):
    if not ok:
        raise RuntimeError(label)


def packet_check(record, sample):
    m = re.fullmatch(r'METER_PASS syn=1 forbidden=0 unexpected=0 packets=(\d+) '
                     r'rx=(\d+) tx=(\d+) drops=0', record)
    require(m and len(set(m.groups())) == 1 and 3 < int(m[1]) <= 2048 and
            sample == (int(m[1]), int(m[1])), 'packet ledger')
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
