"""The C4 gate requires complete origin, network, denial and peer evidence."""
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parent))
import final_trial as final
from log_guard import approved
from test_log_guard import sample


class FinalEvidenceTests(unittest.TestCase):
    def setUp(self):
        self.report = sample()
        self.blocks = {name: self.report.split(('CASE '+name+'\n').encode())[1].split(b'CASE ')[0]
                       for name in final.CASES}

    def reject(self, case, original, changed):
        block = self.blocks[case]
        self.assertIn(original, block)
        mutated = self.report.replace(block, block.replace(original, changed, 1), 1)
        with self.assertRaises(ValueError):
            approved(mutated, b'', 0)

    def test_missing_and_duplicate_receipts(self):
        for name, block in self.blocks.items():
            for row in block.splitlines(keepends=True):
                with self.subTest(case=name, kind=row.split()[0]):
                    self.reject(name, row, b'')
                    self.reject(name, row, row*2)

    def test_control_and_work_counts_cannot_replace_each_other(self):
        for name in final.CASES:
            self.reject(name, b'baseline=1', b'baseline=0')
            self.reject(name, b'tls=1 final_get=1', b'tls=1 final_get=0')
            self.reject(name, b'METER_PASS syn=1', b'METER_PASS syn=2')
            self.reject(name, b'kernel=17', b'kernel=16')
        self.reject('final_direct', b'total=2', b'total=1')
        self.reject('final_direct', b'source_get=0 final_get=1', b'source_get=1 final_get=0')
        self.reject('final_blocked', b'total=1 source_get=1 final_get=0', b'total=2 source_get=1 final_get=1')

    def test_block_applies_only_to_the_changed_origin(self):
        for before, after in [(b'index=4 distinct=1', b'index=0 distinct=1'),
                              (b'index=7 distinct=1', b'index=7 distinct=0'),
                              (b'unchanged=1', b'unchanged=0'),
                              (b'unchanged=1 state=CURRENT', b'unchanged=1 state=HELD'),
                              (b'check_distinct state=HELD', b'check_distinct state=CURRENT'),
                              (b'decisions=2', b'decisions=1'),
                              (b'can_navigate=0', b'can_navigate=1'),
                              (b'approvals=0', b'approvals=1'),
                              (b'extra_requests=0', b'extra_requests=1')]:
            self.reject('final_blocked', before, after)

    def test_no_c4_receipts_in_an_unrelated_trial(self):
        row = ('CASE normal\n'+final.CONTROL+'\n').encode()
        with self.assertRaises(ValueError):
            approved(self.report.replace(b'CASE normal\n', row), b'', 0)


if __name__ == '__main__':
    unittest.main()
