"""Receipt validation uses results emitted by the actual SQL fixture run."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('repair_contract', ROOT / 'sql_contract.py')
contract = importlib.util.module_from_spec(spec)
spec.loader.exec_module(contract)
proof = json.loads((ROOT / 'tests/sql-proof.json').read_text())
assert proof['passed'] is True
receipts = proof['receipts']


def encoded(value):
    return json.dumps([{'result': value}], separators=(',', ':')).encode()


class ContractTests(unittest.TestCase):
    def test_real_receipts_and_allowed_state_progression(self):
        for name, value in receipts.items():
            with self.subTest(name=name):
                self.assertEqual(contract.read_result(encoded(value), value['stage']), value)
                self.assertTrue(contract.trusted(value, value['state']))
                self.assertTrue(contract.unchanged_contract(value, receipts['before']))
        self.assertTrue(contract.unchanged_contract(receipts['verify'], receipts['apply']))
        with self.assertRaises(ValueError):
            contract.unchanged_contract(receipts['before'], receipts['verify'])

    def test_forged_and_overclaimed_receipts_refused(self):
        changes = [('apply_committed', True), ('account_rows_read', True), ('account_rows_exported', True),
                   ('read_only', True), ('state', 'before'), ('recognized', False),
                   ('context_verified', False), ('authority_verified', False),
                   ('base_fingerprint', '0'*64), ('target_fingerprint', '0'*64),
                   ('authority_fingerprint', 'not-a-hash'), ('run_nonce', 'bad'),
                   ('changed_policy_count', 1), ('changed_policy_count', True), ('extra', 'unbounded')]
        for key, value in changes:
            with self.subTest(key=key, value=value):
                candidate = copy.deepcopy(receipts['apply'])
                candidate[key] = value
                self.assertFalse(contract.trusted(candidate))
                with self.assertRaises(ValueError):
                    contract.read_result(encoded(candidate), 'apply')
        candidate = {**receipts['verify'], 'authority_fingerprint': '0'*64}
        self.assertTrue(contract.trusted(candidate))
        with self.assertRaises(ValueError):
            contract.unchanged_contract(candidate, receipts['before'])

    def test_strict_envelope_and_operation(self):
        raw = encoded(receipts['before'])
        with self.assertRaises(ValueError):
            contract.read_result(raw, 'verify')
        candidates = [b'[]', b'{}', b'not-json', b'\xff', b'x'*8193,
            json.dumps([{'result': receipts['before']}, {'result': receipts['before']}]).encode(),
            raw.replace(b'"recognized":true', b'"recognized":true,"recognized":true'),
            raw.replace(b'"changed_policy_count":0', b'"changed_policy_count":NaN')]
        for raw in candidates:
            with self.subTest(raw_prefix=raw[:30]):
                with self.assertRaises(ValueError):
                    contract.read_result(raw, 'preflight')


if __name__ == '__main__':
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(ContractTests))
    evidence = {'passed': result.wasSuccessful(), 'tests': result.testsRun,
        'failures': len(result.failures), 'errors': len(result.errors),
        'inputs': {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
                   for name in ('sql_contract.py', 'tests/sql-proof.json', 'tests/test_contract.py')}}
    (ROOT / 'tests/contract-proof.json').write_text(json.dumps(evidence, indent=2) + '\n')
    sys.exit(0 if result.wasSuccessful() else 1)
