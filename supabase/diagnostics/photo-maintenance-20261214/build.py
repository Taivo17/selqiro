"""Compose a bounded READ ONLY diagnostic from retained source, without a DB."""
import hashlib
import importlib.util
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE = 'supabase/releases/listing-publication-hosted-preview-v1/'
ADD = 'supabase/repairs/20261106_published_photo_addition/modules/'
TERMINAL = 'supabase/repairs/20261204_terminal_upload_cleanup/'
SPECS = [
 ('public.get_my_listing_cleanup_summary_v1(uuid,uuid)', BASE+'30_multipart_and_journey.sql'),
 ('listing_publication_private.require_actor(uuid,uuid)', BASE+'20_publication_core.sql'),
 ('public.lock_listing_creation_actor_v1(uuid)', BASE+'10_price_core.sql'),
 ('listing_publication_private.assert_hosted_preview_actor(uuid)', BASE+'00_preconditions.sql'),
 ('listing_publication_private.hosted_storage_contract_ready()', BASE+'00_preconditions.sql'),
 ('public.get_selqiro_hosted_preview_readiness_v1(text,text,uuid,uuid)', BASE+'60_preview_authority.sql'),
 ('listing_publication_private.multipart_object_fully_deleted(uuid)', TERMINAL+'01_terminal_proof.sql'),
 ('listing_publication_private.hosted_terminal_web_deleted_v1(uuid)', TERMINAL+'01_terminal_proof.sql'),
 ('listing_publication_private.terminal_upload_lineage_v1(uuid)', TERMINAL+'01_terminal_proof.sql'),
 ('listing_publication_private.terminal_upload_absent_v1(uuid)', TERMINAL+'01_terminal_proof.sql'),
 ('listing_publication_private.hosted_completed_source_deleted_v1(uuid)', 'supabase/repairs/20261104_hosted_completed_source_cleanup/changes.sql'),
 ('listing_publication_private.hosted_retired_web_deleted_v1(uuid)', ADD+'10_retired_cleanup.sql'),
 ('listing_publication_private.managed_image_root_v1(uuid)', ADD+'01_binding.sql'),
 ('listing_publication_private.managed_image_origins_v1(uuid)', ADD+'01_binding.sql'),
 ('horse_publication_private.retired_web_deleted(uuid)', 'supabase/repairs/20261108_horse_publication/04_media_bridge.sql'),
 ('service_publication_private.retired_web_deleted(uuid)', 'supabase/repairs/20261108_service_publication/05_media_bridge.sql'),
]


def sha(value):
    return hashlib.sha256(value if isinstance(value, bytes) else value.encode()).hexdigest()


def declarations():
    spec = importlib.util.spec_from_file_location('diagnostic_retained_sql', ROOT/TERMINAL/'source_pins.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    result = []
    for signature, source in SPECS:
        raw = (ROOT/source).read_bytes()
        found = [x for x in module.declarations(raw.decode()) if x['name'] == signature.split('(')[0]]
        if not found:
            raise ValueError('Missing source: '+signature)
        result.append(dict(found[-1], signature=signature, source=source, source_sha256=sha(raw)))
    return result


def literal(value):
    return "'"+str(value).replace("'", "''")+"'"


def obj(properties):
    return {'type':'object','properties':properties,'required':list(properties),'additionalProperties':False}


def arr(items, maximum, minimum=0):
    return {'type':'array','items':items,'minItems':minimum,'maxItems':maximum}


def nullable(schema):
    result=dict(schema, type=[schema['type'],'null'])
    if 'enum' in schema:
        result['enum']=[*schema['enum'],None]
    return result


def schema(signatures, views):
    boolean={'type':'boolean'}
    count={'type':'integer','minimum':0,'maximum':9007199254740991}
    elapsed={'type':'integer','minimum':0,'maximum':60000}
    digest={'type':'string','pattern':'^[0-9a-f]{64}$'}
    sqlstate=nullable({'type':'string','pattern':'^[0-9A-Z]{5}$'})
    role={'type':'string','enum':['PUBLIC','postgres','anon','authenticated','service_role','authenticator',
       'selqiro_listing_final_writer_v1','selqiro_listing_contact_writer_v1','selqiro_listing_price_writer_v1','other']}
    summary=obj({k:count for k in ['schema_version','pending','blocked','needs_attention','oldest_pending_seconds','reserved_bytes']})
    summary['properties']['schema_version']={'type':'integer','enum':[1]}
    function=obj({'signature':{'type':'string','enum':signatures},'exists':boolean,
       'owner':nullable(role),'language':nullable({'type':'string','enum':['sql','plpgsql','other']}),
       'security_definer':nullable(boolean),'volatility':nullable({'type':'string','enum':['s','v','i']}),
       'body_sha256':nullable(digest),'configuration_sha256':nullable(digest),
       'definition_matches':boolean,'configuration_matches':boolean,
       'acl':arr(obj({'grantee':role,'grantor':role,'grantable':boolean}),64),
       'effective_execute':obj({k:nullable(boolean) for k in ['anon','authenticated','service_role','selqiro_listing_final_writer_v1']})})
    view=obj({'name':{'type':'string','enum':views},'exists':boolean,'definition_matches':boolean,
              'definition_sha256':nullable(digest),'owner_is_postgres':boolean})
    value={'type':'string','pattern':'^(?:[0-9]{1,10}(?:ms|s|min|h|d)?|on|off|unrecognized)$'}
    return obj({'format':{'type':'string','enum':['selqiro-photo-maintenance-diagnostic-v1']},
      'run_nonce':{'type':'string','pattern':'^[0-9a-f]{32}$'},
      'target':obj({k:boolean for k in ['project_matches','release_matches','instance_matches']}),
      'transaction':obj({'read_only':{'type':'boolean','enum':[True]},
        'isolation':{'type':'string','enum':['read committed']},'observer_is_postgres':boolean}),
      'settings':obj({'metadata_status':{'type':'string','enum':['ok','error','query_canceled']},'metadata_sqlstate':sqlstate,
        'postgres_version_num':nullable({'type':'integer','minimum':100000,'maximum':999999}),
        'session':obj({k:nullable(value) for k in ['statement_timeout','lock_timeout','join_collapse_limit','from_collapse_limit','jit']}),
        'role_overrides':arr(obj({'role':role,'database_scope':{'type':'string','enum':['all','current']},
             'name':{'type':'string','enum':['statement_timeout','lock_timeout','join_collapse_limit','from_collapse_limit','jit']},'value':value}),64),
        'hosted':obj({k:nullable(boolean) for k in ['enabled','release_ready','storage_authority_matches','bucket_contract_matches']})}),
      'catalog':obj({'functions':arr(function,len(signatures)), 'views':arr(view,len(views))}),
      'scope':obj({'allowed_actor_count':count,'selected_profile_count':{'type':'integer','minimum':0,'maximum':3},
        'limit_exceeded':boolean,'definitions_match':boolean,'authorization_tested':{'type':'boolean','enum':[False]},
        'gateway_tested':{'type':'boolean','enum':[False]},'storage_actions_performed':{'type':'boolean','enum':[False]}}),
      'observations':arr(obj({'slot':{'type':'integer','minimum':1,'maximum':3},
         'status':{'type':'string','enum':['ok','error','query_canceled','skipped','not_selected']},
         'sqlstate':sqlstate,'elapsed_ms':elapsed,'summary':nullable(summary)}),3,3)})


def main():
    items=declarations()
    stored=json.loads((ROOT/TERMINAL/'database-contract.json').read_text())
    views=stored['manifest']['target']['metadata_views']
    functions=','.join('('+','.join([literal(x['signature']),literal(x['prosrc_sha256']),literal(x['language']),
          'true' if x['security_definer'] else 'false',literal(x['volatility']),literal(json.dumps(x['configuration']))+'::jsonb'])+')' for x in items)
    view_values=','.join('('+literal(v['name'])+','+literal(v['definition_sha256'])+')' for v in views)
    summary=items[0]['body']
    prefix='\nBEGIN\n PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);\n RETURN ('
    suffix=';\nEND '
    if not summary.startswith(prefix) or not summary.endswith(';\nEND '):
        raise ValueError('Summary declaration shape changed')
    inner=summary[len(prefix):-len(suffix)]
    if not inner.endswith(')'):raise ValueError('Missing summary close')
    inner=inner[:-1].replace('p_expected_user_id','$1').replace('p_expected_identity_id','$2')
    if not inner.lstrip().startswith('SELECT jsonb_build_object') or inner.count('$1')!=1 or inner.count('$2')!=1:
        raise ValueError('Unexpected inner aggregate scope')
    metadata=(HERE/'metadata.sql').read_text().replace('__FUNCTION_VALUES__',functions).replace('__VIEW_VALUES__',view_values)
    observe=(HERE/'observe.sql').read_text().replace('__SUMMARY_QUERY__',inner)
    sql=metadata+''.join(observe.replace('__SLOT__',str(i)) for i in range(1,4))+"\nSELECT current_setting('selqiro.photo_diagnostic_result')::jsonb AS result;\nROLLBACK;\n"
    sql='\n'.join(line for line in sql.splitlines() if line.strip())+'\n'
    if sql.count('__RUN_NONCE__') != 1:raise ValueError('Nonce shape changed')
    (HERE/'diagnostic.sql').write_text(sql)
    contract={'format':'selqiro-photo-maintenance-diagnostic-contract-v1','result_format':'selqiro-photo-maintenance-diagnostic-v1',
      'sql_sha256':sha(sql),'nonce_occurrences':1,'project_ref':'vyjletlmwoiwxsnsunlm',
      'instance_id':'2d088814-0900-448a-a9d1-7b05470cb1d2','maximum_accounts':3,
      'statement_timeout_ms':7000,'metadata_timeout_ms':5000,'maximum_response_bytes':65536,
      'inner_aggregate_sha256':sha(inner),'functions':[{k:x[k] for k in ['signature','source','source_sha256','prosrc_sha256','configuration']} for x in items],
      'views':views,'result_schema':schema([x['signature'] for x in items],[x['name'] for x in views]),
      'limits':['SQL inner aggregate only; not application Auth, caller authorization, readiness HTTP, identity locks, or provider deletion.',
                'At most three existing pilot accounts current active profiles; no identities or content exported.',
                'READ ONLY transaction; no temporary/persistent DDL, state mutation, worker invocation, Storage API or retry.']}
    (HERE/'expected-contract.json').write_text(json.dumps(contract,indent=2)+'\n')
    print(json.dumps({'sql_sha256':sha(sql),'functions':len(items),'views':len(views)}))


if __name__=='__main__':main()
