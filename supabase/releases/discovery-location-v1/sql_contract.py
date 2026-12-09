"""Strict bounded country-discovery deployment receipts (Python 3.9+).

Before pins the accepted complete catalogue. After pins the atomically stored
catalogue and verifies the unchanged authority plus exact new object inventory.
An application offer count/index bootstrap is explicitly distinguished from
account rows and no application/account row payload is exported.
"""
import json
import re
FORMAT='selqiro-discovery-location-v1'
BASE='e1612dade0a5bf7a99ce2f725faa9e2fb130beea1163b5999198db91445d5167'
PRIOR='1d7f986e84b2748fe7ddfb168643ddd720eb89a2820530c50f88dc52ebd8e5a5'
_KEYS=frozenset({'format','stage','state','recognized','read_only','context_verified',
 'authority_verified','base_fingerprint','target_fingerprint','authority_fingerprint',
 'account_rows_read','account_rows_exported','offer_rows_read','offer_rows_exported',
 'apply_committed','run_nonce','provider_managed_defaults','cube_version','bootstrap_limit','visibility_contract','cube_installation'})
_SHA=re.compile(r'^[0-9a-f]{64}$')
_NONCE=re.compile(r'^[0-9a-f]{32}$')
_ROLE=re.compile(r'^[a-z_][a-z0-9_]{0,62}$')
_CUBE_KEYS=frozenset({'mode','extension_owner','extension_owner_oid','member_owner_oid','configuration_fingerprint'})
def _pairs(pairs):
 value={}
 for key,item in pairs:
  if key in value: raise ValueError('duplicate_json_key')
  value[key]=item
 return value

def _constant(_): raise ValueError('non_json_constant')

def _cube_valid(value):
 if type(value) is not dict or frozenset(value)!=_CUBE_KEYS: return False
 if value['mode'] not in ('caller','supautils_bootstrap'): return False
 if type(value['extension_owner']) is not str or not _ROLE.fullmatch(value['extension_owner']): return False
 if type(value['extension_owner_oid']) is not int or not 1<=value['extension_owner_oid']<=4294967295: return False
 if type(value['member_owner_oid']) is not int or value['member_owner_oid']!=10: return False
 if type(value['configuration_fingerprint']) is not str or not _SHA.fullmatch(value['configuration_fingerprint']): return False
 if value['mode']=='caller' and value['extension_owner']!='postgres': return False
 if value['mode']=='supautils_bootstrap' and value['extension_owner_oid']!=10: return False
 return True

def _valid(report):
 if type(report) is not dict or frozenset(report)!=_KEYS: return False
 if report['format']!=FORMAT or report['stage'] not in ('preflight','apply','verify'): return False
 if type(report['run_nonce']) is not str or not _NONCE.fullmatch(report['run_nonce']): return False
 for key in ('recognized','read_only','context_verified','authority_verified','account_rows_read',
             'account_rows_exported','offer_rows_read','offer_rows_exported','apply_committed'):
  if type(report[key]) is not bool: return False
 for key in ('base_fingerprint','target_fingerprint','authority_fingerprint'):
  if type(report[key]) is not str or not _SHA.fullmatch(report[key]): return False
 if report['state'] not in ('before','after') or report['recognized'] is not True: return False
 if report['stage']!='preflight' and report['state']!='after': return False
 if report['read_only'] is not (report['stage']!='apply'): return False
 if report['apply_committed'] is not (report['stage']=='apply'): return False
 if report['offer_rows_read'] is not (report['state']=='before' or report['stage']=='apply'): return False
 if report['account_rows_read'] or report['account_rows_exported'] or report['offer_rows_exported']: return False
 if not report['context_verified'] or not report['authority_verified'] or report['base_fingerprint']!=BASE: return False
 if report['provider_managed_defaults']!='unchanged' or report['visibility_contract']!='retained': return False
 if report['cube_version']!='1.5' or type(report['bootstrap_limit']) is not int or report['bootstrap_limit']!=10000: return False
 if report['state']=='before' and report['target_fingerprint']!=PRIOR: return False
 if not _cube_valid(report['cube_installation']): return False
 return True

def read_result(raw,stage):
 if stage not in ('preflight','apply','verify'): raise ValueError('invalid_stage')
 if type(raw) is not bytes or not 1<=len(raw)<=8192: raise ValueError('invalid_result_size_or_type')
 try:
  envelope=json.loads(raw.decode('utf-8','strict'),object_pairs_hook=_pairs,parse_constant=_constant)
 except (ValueError,UnicodeError,RecursionError) as error: raise ValueError('invalid_json_result') from error
 if type(envelope) is not list or len(envelope)!=1 or type(envelope[0]) is not dict or set(envelope[0])!={'result'}:
  raise ValueError('invalid_result_envelope')
 report=envelope[0]['result']
 if not _valid(report) or report['stage']!=stage: raise ValueError('invalid_result_contract')
 return report

def trusted(report,state=None):
 return state in (None,'before','after') and _valid(report) and (state is None or report['state']==state)

def unchanged_contract(current,original):
 if not trusted(current) or not trusted(original): raise ValueError('discovery_location_untrusted_contract')
 keys=['base_fingerprint','authority_fingerprint','cube_installation']
 if current['state']==original['state']: keys.append('target_fingerprint')
 for key in keys:
  if current[key]!=original[key]: raise ValueError('discovery_location_contract_changed')
 return True
