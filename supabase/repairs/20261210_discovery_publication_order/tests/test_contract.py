"""Offline receipt and exact-template checks; never opens a database or writes proof files."""
import copy
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import sys
import unittest

HERE = Path(__file__).resolve()
ROOT = HERE.parents[1]
REPO = HERE.parents[4]


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, ROOT / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


adapter = load('publication_order_receipt', 'sql_contract.py')
builder = load('publication_order_builder', 'build_release.py')


def receipt(stage='preflight', state='before', count=0):
    return dict(format=adapter.FORMAT, stage=stage, state=state, run_nonce='a' * 32,
                recognized=True, read_only=stage != 'apply', context_verified=True,
                authority_verified=True, base_fingerprint=adapter.BASE,
                target_fingerprint=adapter.AFTER if state == 'after' else adapter.BEFORE,
                authority_fingerprint='b' * 64, account_rows_read=False,
                account_rows_exported=False, offer_rows_read=True, offer_rows_exported=False,
                apply_committed=False, changed_sort_count=count)


def encoded(value):
    return json.dumps([{'result': value}], separators=(',', ':')).encode()


def declaration(text, name):
    start = re.search(r'CREATE (?:OR REPLACE )?FUNCTION ' + re.escape(name) + r'\(', text)
    tail = text[start.start():]
    tag = re.search(r'\bAS\s+(\$[a-zA-Z_0-9]*\$)', tail, re.I)
    end = tail.index(tag[1] + ';', tag.end()) + len(tag[1]) + 1
    return re.sub('^CREATE FUNCTION ', 'CREATE OR REPLACE FUNCTION ', tail[:end])


class ReceiptContract(unittest.TestCase):
    def rejected(self, value, operation='preflight'):
        with self.assertRaises(ValueError):
            adapter.read_result(encoded(value), operation)

    def test_01_generated_templates_match_exact_inputs(self):
        for name, value in builder.outputs().items():
            self.assertEqual(value, (ROOT / name).read_text(), name)

    def test_02_only_intended_function_changes(self):
        candidate = (ROOT / 'changes.sql').read_text()
        old = REPO / 'supabase/releases/discovery-location-v1'
        refresh = declaration((old / '03_projection.sql').read_text(), 'discovery_private.refresh')
        search = declaration((old / '05_search.sql').read_text(), 'discovery_private.search')
        self.assertEqual(declaration(candidate, 'discovery_private.refresh'), refresh.replace(
            "SELECT h.identity_id,h.created_at,'EE'", "SELECT h.identity_id,coalesce(h.published_at,h.created_at),'EE'"))
        self.assertEqual(declaration(candidate, 'discovery_private.search'), search.replace(
            "jsonb_build_object('version',1,'scope',p_scope",
            "jsonb_build_object('version',CASE WHEN p_scope='marketplace' THEN 2 ELSE 1 END,'scope',p_scope"))
        self.assertEqual(len(re.findall('CREATE OR REPLACE FUNCTION ', candidate)), 2)

    def test_03_read_only_and_bounded_apply_templates(self):
        for stage in ('preflight', 'verify'):
            text = (ROOT / (stage + '.sql')).read_text()
            self.assertIn('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;', text)
            self.assertNotRegex(text, r'(?m)^\s*(CREATE|ALTER|DROP|INSERT|UPDATE|DELETE|TRUNCATE)\s')
        text = (ROOT / 'apply.sql').read_text()
        self.assertEqual(text.count('__SELQIRO_QUERY_NONCE__'), 1)
        self.assertEqual(text.count('__SELQIRO_AUTHORITY_FINGERPRINT__'), 1)
        self.assertEqual(text.count('__SELQIRO_TARGET_FINGERPRINT__'), 1)
        self.assertIn("SET LOCAL lock_timeout='2s';", text)
        self.assertIn("SET LOCAL transaction_timeout='25s';", text)
        self.assertLess(text.index('LOCK TABLE public.horse_offers'), text.index('LOCK TABLE offer_location_private.horse_locations'))
        self.assertLess(text.index('LOCK TABLE offer_location_private.horse_locations'), text.index('LOCK TABLE discovery_private.offers'))
        self.assertLess(text.index('LOCK TABLE discovery_private.offers'), text.index('IF observed->\'settings\''))
        self.assertIn((ROOT / 'backfill.sql').read_text(), text)
        self.assertNotRegex(text, r'(?im)^\s*(?:UPDATE|DELETE FROM|INSERT INTO)\s+(?:public\.|discovery_private\.installation)')

    def test_04_valid_before_after_apply_and_verify(self):
        for stage, state, count in [('preflight', 'before', 0), ('preflight', 'after', 0),
                                    ('apply', 'after', 0), ('apply', 'after', 10000), ('verify', 'after', 0)]:
            value = receipt(stage, state, count)
            self.assertEqual(adapter.read_result(encoded(value), stage), value)

    def test_05_envelope_duplicates_and_non_json_are_rejected(self):
        raw = encoded(receipt())
        bad = [b'[]', b'{}', raw + raw, b'prefix' + raw, raw.replace(b'"recognized":true',
               b'"recognized":true,"recognized":true'), raw.replace(b'"changed_sort_count":0',
               b'"changed_sort_count":NaN'), b'\xff', b'x' * 8193]
        for value in bad:
            with self.subTest(value=value[:40]), self.assertRaises(ValueError):
                adapter.read_result(value, 'preflight')
        value = receipt(); value['unexpected'] = True; self.rejected(value)
        value = receipt(); del value['state']; self.rejected(value)

    def test_06_stage_state_nonce_and_fingerprints_are_bound(self):
        for key, wrong in [('format', 'other'), ('state', 'after'), ('run_nonce', 'a' * 31),
                           ('base_fingerprint', 'c' * 64), ('target_fingerprint', 'c' * 64),
                           ('authority_fingerprint', 'bad'), ('stage', 'unknown')]:
            with self.subTest(key=key):
                value = receipt(); value[key] = wrong; self.rejected(value)
        self.rejected(receipt(), 'apply')
        self.rejected(receipt('verify', 'before'), 'verify')

    def test_07_boolean_types_and_private_export_flags_are_strict(self):
        for key in ('recognized', 'read_only', 'context_verified', 'authority_verified',
                    'account_rows_read', 'account_rows_exported', 'offer_rows_read',
                    'offer_rows_exported', 'apply_committed'):
            for wrong in (0, 1, None, 'false', not receipt()[key]):
                with self.subTest(key=key, wrong=wrong):
                    value = receipt(); value[key] = wrong; self.rejected(value)

    def test_08_changed_count_is_an_apply_only_bounded_integer(self):
        for wrong in (-1, 10001, True, 1.0, '1', None):
            value = receipt('apply', 'after'); value['changed_sort_count'] = wrong
            self.rejected(value, 'apply')
        self.rejected(receipt(count=1))
        self.rejected(receipt('verify', 'after', 1), 'verify')

    def test_09_authority_continuity_and_no_state_regression(self):
        before, after = receipt(), receipt('verify', 'after')
        self.assertTrue(adapter.unchanged_contract(after, before))
        changed = copy.deepcopy(after); changed['authority_fingerprint'] = 'c' * 64
        with self.assertRaises(ValueError): adapter.unchanged_contract(changed, before)
        with self.assertRaises(ValueError): adapter.unchanged_contract(before, after)
        self.assertFalse(adapter.trusted(after, 'before'))
        self.assertTrue(adapter.trusted(after, 'after'))


def inputs():
    paths = [ROOT / name for name in ('changes.sql', 'backfill.sql', 'catalog.sql', 'guards.sql',
             'row_checks.sql', 'build_release.py', 'expected-contract.json', 'preflight.sql',
             'apply.sql', 'verify.sql', 'receipt-pins.json', 'sql_contract.py.in', 'sql_contract.py')]
    paths += [HERE, REPO / 'supabase/releases/discovery-location-v1/03_projection.sql',
              REPO / 'supabase/releases/discovery-location-v1/05_search.sql',
              REPO / 'supabase/releases/discovery-location-v1/target-manifest.json']
    return {str(p.relative_to(REPO)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(paths)}


if __name__ == '__main__':
    if sys.argv[1:] not in ([], ['--report-stdout']):
        raise SystemExit('Use --report-stdout or no arguments.')
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(ReceiptContract)
    names = [case.id().split('.', 1)[1] for case in suite]
    output = io.StringIO()
    result = unittest.TextTestRunner(stream=output, verbosity=2).run(suite)
    if sys.argv[1:] == ['--report-stdout']:
        print(json.dumps(dict(passed=result.wasSuccessful(), tests=result.testsRun,
              failures=len(result.failures), errors=len(result.errors), skipped=len(result.skipped),
              test_names=names, input_sha256=inputs()), sort_keys=True))
        if not result.wasSuccessful(): print(output.getvalue(), file=sys.stderr)
    else:
        print(output.getvalue(), end='')
    raise SystemExit(0 if result.wasSuccessful() else 1)
