"""Fixture-only tests for the host supervisor evidence reader."""
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parent))
from role_trace import Observation, ROLES
from trace_stream import Snapshot, TraceError, read_events, read_rejected, validate_tree


CGROUP = 404
ACTIVE = [(100, 10, 'START', 0), (100, 10, 'FORK', 11), (101, 11, 'THREAD', 12),
          (102, 12, 'DENIED_TCP', 1)]
END = [(103, 11, 'EXIT', 0), (104, 12, 'EXIT', 0), (105, 10, 'EXIT', 137),
       (106, 10, 'DONE', 3)]
# The child and its thread start in the same clock tick. The child exits first.
ROWS = [
    b'1 100 987 12001 10 31 404 0 START 0\n',
    b'2 100 987 12001 10 31 404 32 FORK 11\n',
    b'3 101 987 12001 11 32 404 32 THREAD 12\n',
    b'4 102 987 12001 12 32 404 0 DENIED_TCP 1\n',
    b'5 103 987 12001 11 32 404 0 EXIT 0\n',
    b'6 104 987 12001 12 32 404 0 EXIT 0\n',
    b'7 105 987 12001 10 31 404 0 EXIT 137\n',
    b'8 106 987 12001 10 31 404 0 DONE 3\n',
]
START, SECOND = ROWS[:2]


def changed(index, field, value):
    rows = ROWS.copy()
    fields = rows[index].split()
    if value is None:
        del fields[field]
    else:
        fields[field] = value
    rows[index] = b' '.join(fields) + b'\n'
    return rows


class StreamTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / '12001'

    def read(self, data, cgroup=CGROUP):
        self.path.write_bytes(data)
        return read_events(self.path, 12001, 987, cgroup)

    def rejected(self):
        return read_rejected(self.path, 12001, 987, CGROUP)

    def test_partial_and_final(self):
        first = self.read(START + SECOND)
        final = self.read(b''.join(ROWS))
        self.assertEqual(first, ACTIVE[:2])
        self.assertEqual(final, ACTIVE + END)
        self.assertTrue(final.extends(first))
        self.assertFalse(first.extends(final))
        # A re-labelled prefix must not pass even if every later row agrees.
        replaced = self.read(b''.join(ROWS).replace(b' 31 ', b' 30 '))
        self.assertEqual(replaced, final)
        self.assertFalse(replaced.extends(first))
        wrong_child = self.read(START + SECOND.replace(b'32 FORK', b'33 FORK'))
        self.assertFalse(final.extends(wrong_child))
        validate_tree(ACTIVE, False)
        validate_tree(ACTIVE + END, True)

    def test_missing_and_invalid_task_identity(self):
        for index in (0, 2, 3):
            for field in (5, 6):
                for invalid in (None, b'0', b'-1', b'01', b'bad'):
                    with self.subTest(index=index, field=field), self.assertRaises(TraceError):
                        self.read(b''.join(changed(index, field, invalid)))
        for index in (1, 2):
            for invalid in (None, b'0', b'33'):
                with self.assertRaises(TraceError):
                    self.read(b''.join(changed(index, 7, invalid)))
        with self.assertRaises(TraceError):
            self.read(b''.join(changed(3, 7, b'32')))

    def test_identity_change_at_start_network_or_exit(self):
        for index in range(len(ROWS)):
            for field in (5, 6):
                with self.subTest(index=index, field=field), self.assertRaises(TraceError):
                    self.read(b''.join(changed(index, field, b'501')))
        # A self-consistent trace from the wrong cgroup must also fail.
        with self.assertRaises(TraceError):
            self.read(b''.join(ROWS), CGROUP + 1)

    def test_root_and_child_network_events_use_their_own_birth(self):
        prefix = START + SECOND
        probe = b'3 101 987 12001 11 32 404 0 PROBE 13\n'
        root = b'4 102 987 12001 10 31 404 0 TCP 1\n'
        events = self.read(prefix + probe + root)
        validate_tree(events, False)
        for rows in (probe.replace(b'11 32', b'11 31') + root,
                     probe + root.replace(b'10 31', b'10 32'),
                     probe + root.replace(b'10 31', b'15 31'),
                     probe.replace(b'404', b'405') + root,
                     probe + root.replace(b'404', b'405')):
            with self.assertRaises(TraceError):
                self.read(prefix + rows)

    def test_audit_reports_only_real_rows_after_rejection(self):
        full = ACTIVE + END
        for index in range(1, len(full) - 1):
            with self.assertRaises(TraceError):
                self.read(b''.join(ROWS[:index] + ROWS[index + 1:]))
            if index in (1, 2):
                with self.assertRaises(TraceError):
                    self.rejected()
            elif index == 3:
                actual, missing = self.rejected()
                self.assertEqual(missing, index)
                self.assertEqual(actual, full[:index] + full[index + 1:])
                validate_tree(actual, True)
            else:
                with self.assertRaises(TraceError):
                    validate_tree(self.rejected()[0], True)

    def test_audit_rechecks_identity_even_after_valid_gap(self):
        for index in (1, 2, 4, 5, 6):
            for field in (5, 6):
                rows = changed(index, field, b'501')
                del rows[3]
                self.path.write_bytes(b''.join(rows))
                with self.assertRaises(TraceError):
                    self.rejected()

    def test_audit_rejects_any_other_loss_or_corruption(self):
        third = b'3 101 987 12001 10 31 404 0 X 0\n'
        fourth = b'4' + third[1:]
        fifth = b'5' + third[1:]
        for data in [b'', START, START + SECOND, SECOND + third,
                     START.replace(b'START', b'X') + third, START + fourth,
                     START + third + fifth, START + third + third, START + third + SECOND,
                     START + third[:-1], START + third.replace(b'987', b'1'),
                     START + third.replace(b'12001', b'12004'), START + third.replace(b'101', b'99')]:
            self.path.write_bytes(data)
            with self.assertRaises(TraceError):
                self.rejected()

    def test_invalid_stream(self):
        with self.assertRaisesRegex(TraceError, '^source$'):
            read_events(self.path, 12001, 987, CGROUP)
        for data, key in [
                (b'', 'missing'), (START + b'1' + SECOND[1:], 'sequence'),
                (b'2' + START[1:], 'sequence'), (START + b'3' + SECOND[1:], 'sequence'),
                (START + SECOND.replace(b'100 ', b'99 '), 'timestamp'),
                (START + SECOND.replace(b'987', b'988'), 'namespace'),
                (START + SECOND.replace(b'12001', b'12002'), 'uid'),
                (b'x' * 161, 'limit'),
                (START + b''.join(f'{i} 100 987 12001 10 31 404 0 X 0\n'.encode()
                                  for i in range(2, 8194)), 'limit')]:
            with self.subTest(key=key), self.assertRaisesRegex(TraceError, '^' + key + '$'):
                self.read(data)

    def test_strict_format_and_private_errors(self):
        for invalid in [START[:-1], START[:-1] + b'\r\n', START + b'PRIVATE\xff\n',
                        b'0' + START, START.replace(b'10 31', b'0 31'),
                        START.replace(b'START', b'Bad'), START.replace(b' 0\n', b' -1\n'),
                        START.replace(b' 0\n', b' 00\n'), START.replace(b' ', b'  ')]:
            with self.assertRaisesRegex(TraceError, '^format$'):
                self.read(invalid)

    def test_absent_or_invalid_reference_latches_stop(self):
        for responses in (['net:[5]', '', '0::/'], ['net:[5]', '44', '0::/other'],
                          ['net:[5]', '0', '0::/'], [OSError('private')]):
            t = Mock(stopped=False)
            t.owner.side_effect = responses
            with self.assertRaisesRegex(TraceError, '^identity reference$'):
                Observation(self.path.parent).open(t)
            self.assertTrue(t.stopped)

    def test_four_roots_must_match_independent_read_before_grant(self):
        for result in ('31\n31\n32', '32\n31\n31\n31', OSError('private')):
            t = Mock(stopped=False, grants=0, roles={uid: Mock() for uid in ROLES})
            t.owner.side_effect = [result]
            observer = Observation(self.path.parent)
            def stream(uid):
                events = Snapshot()
                events.births[uid] = 31
                return events
            with patch.object(observer, 'read', side_effect=stream), \
                 patch('role_trace.verify_role', side_effect=lambda events, uid, *args: uid), \
                 patch('builtins.print'), self.assertRaises(TraceError):
                for proc in t.roles.values():
                    proc.poll.return_value = None
                observer.check_all(t, 1)
            t.owner.assert_called_once()
            self.assertTrue(t.stopped)
            self.assertFalse(observer.roots_verified or observer.complete)

    def test_bad_lifecycles(self):
        for events, final in [
                ([], False), (ACTIVE[1:], False), (ACTIVE + ACTIVE[:1], False),
                (ACTIVE + [(102, 99, 'CONNECT', 1)], False),
                (ACTIVE + [(102, 12, 'FORK', 0)], False),
                (ACTIVE + [(102, 11, 'THREAD', 10)], False),
                (ACTIVE + END[:1] + [(104, 10, 'FORK', 11)], False),
                (ACTIVE + END[:1] + [(104, 11, 'CONNECT', 1)], False),
                (ACTIVE + END[:1] * 2, False), (ACTIVE + END[:-1], False),
                (ACTIVE + END, False), (ACTIVE + END[:-1], True),
                (ACTIVE + END[1:], True), (ACTIVE + END + [(107, 10, 'X', 1)], True),
                (ACTIVE + END[:-1] + [(106, 12, 'DONE', 3)], True),
                (ACTIVE + END[:-1] + [(106, 10, 'DONE', 2)], True),
                (ACTIVE + [(103, 10, 'EXIT', 256)], False)]:
            with self.assertRaises(TraceError):
                validate_tree(events, final)


if __name__ == '__main__':
    unittest.main()
