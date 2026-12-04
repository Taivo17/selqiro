"""Read exact retained SQL declarations; no database, network or credentials."""
import hashlib
import json
from pathlib import Path
import re

COMMIT = 'd1ac589ea697df36f607d4d21e03a81e8dded271'
BASE = 'supabase/releases/listing-publication-hosted-preview-v1/'
ADD = 'supabase/repairs/20261106_published_photo_addition/modules/'
CAP = 'supabase/repairs/20261108_upload_capacity/'
SERVICE = 'supabase/repairs/20261108_service_publication/'
HORSE = 'supabase/repairs/20261108_horse_publication/'
DEPS = [
 ('public.listing_actor_uid_hosted_v1()', BASE+'00_preconditions.sql'),
 ('listing_publication_private.hosted_storage_contract_ready()', BASE+'00_preconditions.sql'),
 ('listing_publication_private.assert_hosted_preview_actor(uuid)', BASE+'00_preconditions.sql'),
 ('public.current_user_has_identity_access(uuid)', 'supabase/migrations/20260722173530_baseline_20260722.sql'),
 ('public.lock_listing_creation_actor_v1(uuid)', BASE+'10_price_core.sql'),
 ('listing_publication_private.require_actor(uuid,uuid)', BASE+'20_publication_core.sql'),
 ('listing_publication_private.require_upload_service()', BASE+'20_publication_core.sql'),
 ('listing_publication_private.lock_upload_service_actor(uuid,uuid)', BASE+'20_publication_core.sql'),
 ('listing_publication_private.lock_account_upload_actor_v1(uuid,uuid)', CAP+'02_account_source_cleanup.sql'),
 ('listing_publication_private.lock_account_upload_identity_v1(uuid,uuid)', CAP+'02_account_source_cleanup.sql'),
 ('jobs_private.require_available_accounts_v1(uuid,uuid)', 'supabase/releases/account-job-write-fence-v1/account-availability.sql'),
 ('listing_publication_private.managed_image_root_v1(uuid)', ADD+'01_binding.sql'),
 ('listing_publication_private.managed_image_origins_v1(uuid)', ADD+'01_binding.sql'),
 ('listing_publication_private.legacy_cleanup_state_before_multipart_v2(uuid)', BASE+'30_multipart_and_journey.sql'),
 ('listing_publication_private.object_cleanup_state(uuid)', BASE+'30_multipart_and_journey.sql'),
 ('listing_publication_private.protect_cleanup()', BASE+'30_multipart_and_journey.sql'),
 ('listing_publication_private.protect_slot()', BASE+'20_publication_core.sql'),
 ('listing_publication_private.protect_object()', BASE+'20_publication_core.sql'),
 ('listing_publication_private.protect_web_image()', BASE+'20_publication_core.sql'),
 ('listing_publication_private.protect_publication()', BASE+'20_publication_core.sql'),
 ('listing_publication_private.protect_attempt()', SERVICE+'05_media_bridge.sql'),
 ('listing_publication_private.protect_multipart_session()', BASE+'30_multipart_and_journey.sql'),
 ('listing_publication_private.protect_managed_image_addition_v1()', ADD+'01_binding.sql'),
 ('public.record_listing_cleanup_v1(uuid,uuid,text)', BASE+'20_publication_core.sql'),
 ('listing_publication_private.hosted_completed_source_deleted_v1(uuid)', 'supabase/repairs/20261104_hosted_completed_source_cleanup/changes.sql'),
 ('service_publication_private.retired_web_deleted(uuid)', SERVICE+'05_media_bridge.sql'),
 ('horse_publication_private.retired_web_deleted(uuid)', HORSE+'04_media_bridge.sql'),
 ('listing_publication_private.hosted_retired_web_deleted_v1(uuid)', ADD+'10_retired_cleanup.sql'),
 ('listing_publication_private.multipart_object_fully_deleted(uuid)', SERVICE+'05_media_bridge.sql'),
 ('listing_publication_private.upload_object_is_published_web_v1(uuid)', SERVICE+'05_media_bridge.sql'),
 ('listing_publication_private.pending_upload_reserved_bytes_v1(uuid)', CAP+'01_capacity.sql'),
]
FUNCTION = re.compile(r'^CREATE(?: OR REPLACE)? FUNCTION\s+([\w".]+)\s*\((.*?)\)\s*'
                      r'(.*?)\bAS\s+(\$\w*\$)(.*?)\4;', re.M|re.S|re.I)


def sha(value):
    return hashlib.sha256(value if isinstance(value, bytes) else value.encode()).hexdigest()


def declarations(text):
    for m in FUNCTION.finditer(text):
        header = m[3]
        config = []
        for item in re.finditer(r'\bSET\s+"?(\w+)"?\s*(?:=|TO)\s*(.*?)(?=\s+SET\s|$)', header, re.S|re.I):
            value = ', '.join(x.strip().strip("'").strip('"') for x in item[2].strip().split(','))
            config.append(item[1]+'='+value)
        language = re.search(r'\bLANGUAGE\s+"?(\w+)', header, re.I)[1].lower()
        yield {'name':m[1].replace('"',''), 'args':m[2], 'definition':m[0],
            'body':m[5], 'prosrc_sha256':sha(m[5]), 'language':language,
            'security_definer':bool(re.search(r'\bSECURITY\s+DEFINER\b',header,re.I)),
            'volatility':'i' if re.search(r'\bIMMUTABLE\b',header,re.I) else 's' if re.search(r'\bSTABLE\b',header,re.I) else 'v',
            'configuration':config, 'source_start_line':text.count('\n',0,m.start())+1}


def retained(source_root):
    result=[]
    for signature, path in DEPS:
        raw=(Path(source_root)/path).read_bytes()
        candidates=[d for d in declarations(raw.decode()) if d['name']==signature.split('(')[0]]
        if not candidates:
            raise ValueError('Missing retained declaration: '+signature)
        item=candidates[-1]
        item.update(signature=signature,source=path,source_sha256=sha(raw),
                    owner='selqiro_listing_final_writer_v1' if signature.startswith('public.record_listing_cleanup_v1') else 'postgres')
        result.append(item)
    return result


def public_manifest(items):
    return [{k:v for k,v in x.items() if k not in ('definition','body','args','name')} for x in items]


def retained_views(source_root):
    result=[]
    for name,file in [('hosted_storage_objects','20_publication_core.sql'),
                      ('hosted_s3_multipart_uploads','30_multipart_and_journey.sql'),
                      ('hosted_s3_multipart_uploads_parts','30_multipart_and_journey.sql')]:
        path=BASE+file
        raw=(Path(source_root)/path).read_bytes()
        match=re.search(r'^CREATE VIEW listing_publication_private\.'+name+r'\b.*?;',raw.decode(),re.M|re.S)
        if not match:
            raise ValueError('Missing retained view: '+name)
        result.append({'name':'listing_publication_private.'+name,'source':path,'source_sha256':sha(raw),
            'definition':match[0],'definition_sha256':sha(match[0])})
    return result


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('source_root',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    result=retained(args.source_root)
    args.output.write_text(json.dumps({'source_commit':COMMIT,'functions':public_manifest(result)},indent=2)+'\n')
    print(json.dumps({'functions':len(result),'output':str(args.output)}))
