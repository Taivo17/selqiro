"""Neither an ambiguous decision nor an incomplete network audit passes C5."""
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parent))
import admin_trial as admin
from log_guard import approved
from test_log_guard import sample


class AdminEvidenceTests(unittest.TestCase):
    def setUp(self):
        self.report = sample()
        self.blocks = {name: self.report.split(('CASE '+name+'\n').encode())[1].split(b'CASE ')[0]
                       for name in admin.CASES}

    def reject(self, case, original, changed):
        block = self.blocks[case]
        self.assertIn(original, block)
        mutated = self.report.replace(block, block.replace(original, changed, 1), 1)
        with self.assertRaises(ValueError):
            approved(mutated, b'', 0)

    def test_missing_duplicate_and_out_of_order_receipts(self):
        for name, block in self.blocks.items():
            for row in block.splitlines(keepends=True):
                with self.subTest(case=name, kind=row.split()[0]):
                    self.reject(name, row, b'')
                    self.reject(name, row, row*2)
            lost = (admin.LOST+'\n').encode()
            read = (admin.readback(admin.CASES[name])+'\n').encode()
            self.reject(name, lost+read, read+lost)

    def test_positive_and_negative_controls_required(self):
        for name in admin.CASES:
            for field in ('users', 'queue_denied', 'detail_denied', 'photo_denied',
                          'ai_denied', 'link_denied', 'approval_denied'):
                self.reject(name, (field+'=2').encode(), (field+'=1').encode())
            for field in ('owner_limited', 'peer_empty', 'admin_control'):
                self.reject(name, (field+'=1').encode(), (field+'=0').encode())

    def test_saved_and_unsaved_must_be_distinguishable(self):
        self.reject('admin_saved', b'ADMIN_READ state=APPROVED', b'ADMIN_READ state=PENDING')
        self.reject('admin_aborted', b'ADMIN_READ state=PENDING', b'ADMIN_READ state=APPROVED')
        self.reject('admin_saved', b'saved=1', b'saved=0')
        self.reject('admin_aborted', b'saved=0', b'saved=1')
        for name in admin.CASES:
            for before, after in [(b'reply=0', b'reply=1'), (b'exit=137', b'exit=0'),
                                  (b'fresh_clients=2', b'fresh_clients=1'),
                                  (b'exact_version=1', b'exact_version=0'),
                                  (b'readonly_audit=1', b'readonly_audit=0')]:
                self.reject(name, before, after)

    def test_no_retry_grant_traffic_or_partial_meter(self):
        for name in admin.CASES:
            for field in ('retries', 'grants', 'requests', 'published', 'tcp', 'tls',
                          'http', 'packets', 'gaps', 'drops', 'arrivals_in_window'):
                self.reject(name, (field+'=0').encode(), (field+'=1').encode())
            self.reject(name, b'admin_calls=1', b'admin_calls=2')
            self.reject(name, b'allowed=1', b'allowed=0')
            self.reject(name, b'packets=6', b'packets=0')

    def test_no_c5_receipts_outside_c5(self):
        row = ('CASE normal\n'+admin.ACCESS+'\n').encode()
        with self.assertRaises(ValueError):
            approved(self.report.replace(b'CASE normal\n', row), b'', 0)
        with self.assertRaises(ValueError):
            approved(self.report.replace(b'admin_cases=2', b'admin_cases=1'), b'', 0)


if __name__ == '__main__':
    unittest.main()
