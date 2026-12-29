"""Fixture-only tests for the host supervisor evidence reader."""
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parent))
from trace_stream import TraceError, read_events, read_rejected, validate_tree


START = b'1 100 987 12001 10 START 0\n'
SECOND = b'2 100 987 12001 10 FORK 11\n'
ACTIVE = [(100, 10, 'START', 0), (100, 10, 'FORK', 11), (101, 11, 'THREAD', 12),
          (102, 12, 'DENIED_TCP', 1)]
END = [(103, 11, 'EXIT', 0), (104, 12, 'EXIT', 0), (105, 10, 'EXIT', 137),
       (106, 10, 'DONE', 3)]


class StreamTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / '12001'

    def read(self, data):
        self.path.write_bytes(data)
        return read_events(self.path, 12001, 987)

    def test_partial_and_final(self):
        self.assertEqual(self.read(START + SECOND), ACTIVE[:2])
        validate_tree(ACTIVE, False)
        validate_tree(ACTIVE + END, True)

    def test_audit_reports_only_real_rows_after_rejection(self):
        full = ACTIVE + END
        rows = [f'{i} {t} 987 12001 {pid} {tag} {value}\n'.encode()
                for i, (t, pid, tag, value) in enumerate(full, 1)]
        for index in range(1, len(full) - 1):
            with self.assertRaisesRegex(TraceError, '^sequence$'):
                self.read(b''.join(rows[:index] + rows[index + 1:]))
            actual, missing = read_rejected(self.path, 12001, 987)
            self.assertEqual(missing, index)
            self.assertEqual(actual, full[:index] + full[index + 1:])
            if index == 3:
                validate_tree(actual, True)

    def test_audit_rejects_any_other_loss_or_corruption(self):
        third = b'3 101 987 12001 11 EXIT 0\n'
        fourth = b'4' + third[1:]
        fifth = b'5' + third[1:]
        for data in [b'', START, START + SECOND, SECOND + third,
                     START.replace(b'START', b'X') + third, START + fourth,
                     START + third + fifth, START + third + third, START + third + SECOND,
                     START + third[:-1], START + third.replace(b'987', b'1'),
                     START + third.replace(b'12001', b'12004'), START + third.replace(b'101', b'99')]:
            self.path.write_bytes(data)
            with self.assertRaises(TraceError):
                read_rejected(self.path, 12001, 987)

    def test_invalid_stream(self):
        with self.assertRaisesRegex(TraceError, '^source$'):
            read_events(self.path, 12001, 987)
        for data, key in [
                (b'', 'missing'), (START + START, 'sequence'), (SECOND + START, 'sequence'),
                (START + b'3' + SECOND[1:], 'sequence'),
                (START + SECOND.replace(b'100 ', b'99 '), 'timestamp'),
                (START + SECOND.replace(b'987', b'988'), 'namespace'),
                (START + SECOND.replace(b'12001', b'12002'), 'uid'),
                (b'x' * 121, 'limit'),
                (b''.join(f'{i} 1 987 12001 10 X 0\n'.encode() for i in range(1, 8194)), 'limit')]:
            with self.subTest(key=key), self.assertRaisesRegex(TraceError, '^' + key + '$'):
                self.read(data)

    def test_strict_format_and_private_errors(self):
        for invalid in [START[:-1], START[:-1] + b'\r\n', START + b'PRIVATE\xff\n',
                        b'0' + START, START.replace(b'10 START', b'0 START'),
                        START.replace(b'START', b'Bad'), START.replace(b' 0\n', b' -1\n'),
                        START.replace(b' 0\n', b' 00\n'), START.replace(b' ', b'  ')]:
            with self.assertRaisesRegex(TraceError, '^format$'):
                self.read(invalid)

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
