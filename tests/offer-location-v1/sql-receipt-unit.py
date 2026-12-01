"""Strict receipt parser boundary. No database or updater execution."""
from pathlib import Path
import importlib.util
import json
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('offer_sql_contract', ROOT / 'supabase/releases/offer-location-v1/sql_contract.py')
parser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(parser)

def result(stage='after', **changes):
    return dict(format=parser.FORMAT, stage=stage, baseline_sha256=parser.BASELINE_SHA256,
                release_sha256=parser.RELEASE_SHA256, contract_sha256=parser.CONTRACT_SHA256,
                no_user_rows_exported=True, **changes)

def raw(value):
    return json.dumps([{'result': value}]).encode()

class ReceiptTests(unittest.TestCase):
    def test_exact_stages_and_before_absence(self):
        for stage in ('before', 'applied', 'after'):
            self.assertEqual(parser.parse_result(raw(result(stage)), stage), result(stage))
        value=result('before');value['contract_sha256']=None
        self.assertEqual(parser.parse_result(raw(value),'before'),value)

    def test_wrong_stage_and_missing_after_contract(self):
        for stage in ('applied','after'):
            value=result(stage);value['contract_sha256']=None
            with self.assertRaises(ValueError):parser.parse_result(raw(value),stage)
        with self.assertRaises(ValueError):parser.parse_result(raw(result('after')),'applied')
        with self.assertRaises(ValueError):parser.parse_result(raw(result()),'unknown')

    def test_fixed_hashes_and_real_boolean(self):
        for key in ('baseline_sha256','release_sha256','contract_sha256'):
            value=result();value[key]='0'*64
            with self.assertRaises(ValueError):parser.parse_result(raw(value),'after')
        for false in (False,1,'true',None):
            value=result();value['no_user_rows_exported']=false
            with self.assertRaises(ValueError):parser.parse_result(raw(value),'after')

    def test_exact_envelope_and_closed_keys(self):
        value=result()
        for envelope in (value,[],[{'result':value}]*2,[{'result':value,'other':True}],
                         [{'result':{**value,'user_rows':[]}}],[{'result':{k:v for k,v in value.items() if k!='stage'}}]):
            with self.assertRaises(ValueError):parser.parse_result(json.dumps(envelope).encode(),'after')

    def test_duplicate_keys_and_non_json_numbers(self):
        valid=raw(result())
        for malformed in (valid.replace(b'"stage": "after"',b'"stage": "after", "stage": "after"'),
                          valid.replace(b'"no_user_rows_exported": true',b'"no_user_rows_exported": NaN')):
            with self.assertRaises(ValueError):parser.parse_result(malformed,'after')

    def test_size_and_utf8_bounds(self):
        for malformed in (b'',b'x'*16385,b'\xff',raw(result()).decode()):
            with self.assertRaises((ValueError,UnicodeError)):parser.parse_result(malformed,'after')

if __name__=='__main__':unittest.main(verbosity=2)
