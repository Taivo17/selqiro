"""Build the exact guarded publication-status repair; never connect to a DB.

Two existing functions are replaced and one closed private helper is created.
The two independently reviewed SQL modules and native catalog are inputs. The
installed SQL accepts only the entire baseline or the entire verified target;
partial installation, authority drift, and dependency drift are refused.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
BASE_COMMIT = "752e7dd7622df7712ab04b9644cde4b3d02bea1d"
BASE_TREE = "cadb16f2883abf49674027f2ba0cae0e0fc98bb1"
INVENTORY_SHA256 = "67fdd798e25ce604deab2b03d233e77ad5aea5ecddc426430460a1d4761e723c"
PROJECT = "vyjletlmwoiwxsnsunlm"
INSTANCE = "2d088814-0900-448a-a9d1-7b05470cb1d2"
RELEASE = "publication-status-read-20261206"
SCOPE = "publication_status_read_and_receipt_only"
MAX_QUERY_BYTES = 131072
EXISTING = (
    "listing_publication_private.final_receipt(uuid)",
    "public.get_my_listing_publication_journey_v2(uuid,uuid,uuid)",
)
NEW_HELPER = "listing_publication_private.require_status_actor_v1(uuid,uuid)"
CHANGED = tuple(sorted((*EXISTING, NEW_HELPER)))
SOURCES = {
    EXISTING[0]: "supabase/repairs/20261106_published_photo_addition/modules/07_deletion_receipts.sql",
    EXISTING[1]: "supabase/repairs/20261108_horse_publication/04_media_bridge.sql",
    "listing_publication_private.require_actor(uuid,uuid)": "supabase/releases/listing-publication-hosted-preview-v1/20_publication_core.sql",
    "public.lock_listing_creation_actor_v1(uuid)": "supabase/releases/listing-publication-hosted-preview-v1/10_price_core.sql",
    "public.listing_actor_uid_hosted_v1()": "supabase/releases/listing-publication-hosted-preview-v1/00_preconditions.sql",
    "listing_publication_private.assert_hosted_preview_actor(uuid)": "supabase/releases/listing-publication-hosted-preview-v1/00_preconditions.sql",
    "listing_publication_private.hosted_storage_contract_ready()": "supabase/releases/listing-publication-hosted-preview-v1/00_preconditions.sql",
    "public.current_user_has_identity_access(uuid)": "supabase/migrations/20260722173530_baseline_20260722.sql",
    "listing_publication_private.snapshot(uuid)": "supabase/releases/listing-publication-hosted-preview-v1/20_publication_core.sql",
    "listing_publication_private.assert_non_horse_attempt_v1(uuid)": "supabase/repairs/20261108_service_publication/05_media_bridge.sql",
    "listing_publication_private.managed_image_family_v1(uuid)": "supabase/repairs/20261106_published_photo_addition/modules/01_binding.sql",
    "listing_publication_private.managed_image_root_v1(uuid)": "supabase/repairs/20261106_published_photo_addition/modules/01_binding.sql",
    "listing_publication_private.managed_image_origins_v1(uuid)": "supabase/repairs/20261106_published_photo_addition/modules/01_binding.sql",
    "listing_publication_private.multipart_object_fully_deleted(uuid)": "supabase/repairs/20261204_terminal_upload_cleanup/01_terminal_proof.sql",
    "listing_publication_private.hosted_terminal_web_deleted_v1(uuid)": "supabase/repairs/20261204_terminal_upload_cleanup/01_terminal_proof.sql",
    "listing_publication_private.terminal_upload_lineage_v1(uuid)": "supabase/repairs/20261204_terminal_upload_cleanup/01_terminal_proof.sql",
    "listing_publication_private.terminal_upload_absent_v1(uuid)": "supabase/repairs/20261204_terminal_upload_cleanup/01_terminal_proof.sql",
    "listing_publication_private.hosted_retired_web_deleted_v1(uuid)": "supabase/repairs/20261106_published_photo_addition/modules/10_retired_cleanup.sql",
    "listing_publication_private.hosted_completed_source_deleted_v1(uuid)": "supabase/repairs/20261104_hosted_completed_source_cleanup/changes.sql",
    "horse_publication_private.retired_web_deleted(uuid)": "supabase/repairs/20261108_horse_publication/04_media_bridge.sql",
    "service_publication_private.retired_web_deleted(uuid)": "supabase/repairs/20261108_service_publication/05_media_bridge.sql",
    "public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)": "supabase/releases/listing-offer-terms-v1/03_publication.sql",
    "listing_terms_private.enrich_snapshot(jsonb)": "supabase/releases/listing-offer-terms-v1/03_publication.sql",
    "listing_terms_private.project_terms(text,text)": "supabase/releases/listing-offer-terms-v1/01_terms.sql",
}
DEPENDENCIES = tuple(sorted(set(SOURCES) - set(EXISTING)))
# Source declarations alone do not describe the installed ACL: later release
# authority modules close the initially created functions and add dedicated
# writers. Keep this independently reviewed map separate from native fixtures.
HOSTED = "supabase/releases/listing-publication-hosted-preview-v1/"
PHOTO = "supabase/repairs/20261106_published_photo_addition/modules/"
TERMS = "supabase/releases/listing-offer-terms-v1/"
HORSE = "supabase/repairs/20261108_horse_publication/"
SERVICE = "supabase/repairs/20261108_service_publication/"
TERMINAL = "supabase/repairs/20261204_terminal_upload_cleanup/"
WRITER = "selqiro_listing_final_writer_v1"
CONTACT = "selqiro_listing_contact_writer_v1"
PRICE = "selqiro_listing_price_writer_v1"
AUTHORITY = {
    EXISTING[0]: ([WRITER], HOSTED + "20_publication_core.sql", [HOSTED + "20_publication_core.sql", HOSTED + "60_preview_authority.sql"]),
    EXISTING[1]: (["authenticated"], HOSTED + "30_multipart_and_journey.sql", [HOSTED + "release.sql", HOSTED + "60_preview_authority.sql"]),
    "listing_publication_private.require_actor(uuid,uuid)": ([WRITER, CONTACT], SOURCES["listing_publication_private.require_actor(uuid,uuid)"], [HOSTED + "20_publication_core.sql", HOSTED + "40_read_models_and_owner.sql", HOSTED + "60_preview_authority.sql"]),
    "public.lock_listing_creation_actor_v1(uuid)": ([CONTACT], SOURCES["public.lock_listing_creation_actor_v1(uuid)"], [HOSTED + "40_read_models_and_owner.sql", HOSTED + "release.sql"]),
    "public.listing_actor_uid_hosted_v1()": (["anon", "authenticated", "service_role", WRITER, PRICE, CONTACT], SOURCES["public.listing_actor_uid_hosted_v1()"], [HOSTED + "release.sql", HOSTED + "60_preview_authority.sql"]),
    "listing_publication_private.assert_hosted_preview_actor(uuid)": ([WRITER, CONTACT], SOURCES["listing_publication_private.assert_hosted_preview_actor(uuid)"], [HOSTED + "20_publication_core.sql", HOSTED + "60_preview_authority.sql"]),
    "listing_publication_private.hosted_storage_contract_ready()": ([WRITER], SOURCES["listing_publication_private.hosted_storage_contract_ready()"], [HOSTED + "20_publication_core.sql", HOSTED + "60_preview_authority.sql"]),
    "public.current_user_has_identity_access(uuid)": (["authenticated", "service_role", WRITER, PRICE, CONTACT], SOURCES["public.current_user_has_identity_access(uuid)"], [SOURCES["public.current_user_has_identity_access(uuid)"], HOSTED + "20_publication_core.sql", HOSTED + "40_read_models_and_owner.sql"]),
    "listing_publication_private.snapshot(uuid)": ([WRITER], SOURCES["listing_publication_private.snapshot(uuid)"], [HOSTED + "20_publication_core.sql", HOSTED + "60_preview_authority.sql"]),
    "listing_publication_private.assert_non_horse_attempt_v1(uuid)": ([WRITER], HORSE + "04_media_bridge.sql", [HORSE + "04_media_bridge.sql"]),
    "listing_publication_private.managed_image_family_v1(uuid)": ([WRITER], PHOTO + "01_binding.sql", [PHOTO + "99_authority.sql"]),
    "listing_publication_private.managed_image_root_v1(uuid)": ([WRITER], PHOTO + "01_binding.sql", [PHOTO + "99_authority.sql"]),
    "listing_publication_private.managed_image_origins_v1(uuid)": ([WRITER], PHOTO + "01_binding.sql", [PHOTO + "99_authority.sql"]),
    "listing_publication_private.multipart_object_fully_deleted(uuid)": ([WRITER], HOSTED + "30_multipart_and_journey.sql", [HOSTED + "30_multipart_and_journey.sql", HOSTED + "60_preview_authority.sql"]),
    "listing_publication_private.hosted_terminal_web_deleted_v1(uuid)": ([WRITER], TERMINAL + "01_terminal_proof.sql", [TERMINAL + "03_authority.sql"]),
    "listing_publication_private.terminal_upload_lineage_v1(uuid)": ([WRITER], TERMINAL + "01_terminal_proof.sql", [TERMINAL + "03_authority.sql"]),
    "listing_publication_private.terminal_upload_absent_v1(uuid)": ([WRITER], TERMINAL + "01_terminal_proof.sql", [TERMINAL + "03_authority.sql"]),
    "listing_publication_private.hosted_retired_web_deleted_v1(uuid)": ([WRITER], "supabase/repairs/20261106_retired_web_cleanup/changes.sql", ["supabase/repairs/20261106_retired_web_cleanup/changes.sql"]),
    "listing_publication_private.hosted_completed_source_deleted_v1(uuid)": ([WRITER], SOURCES["listing_publication_private.hosted_completed_source_deleted_v1(uuid)"], [SOURCES["listing_publication_private.hosted_completed_source_deleted_v1(uuid)"]]),
    "horse_publication_private.retired_web_deleted(uuid)": ([WRITER], HORSE + "04_media_bridge.sql", [HORSE + "04_media_bridge.sql", HORSE + "05_authority.sql"]),
    "service_publication_private.retired_web_deleted(uuid)": ([WRITER], SERVICE + "05_media_bridge.sql", [SERVICE + "08_authority.sql"]),
    "public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)": (["authenticated"], TERMS + "03_publication.sql", [TERMS + "11_privileges.sql"]),
    "listing_terms_private.enrich_snapshot(jsonb)": ([], TERMS + "03_publication.sql", [TERMS + "11_privileges.sql"]),
    "listing_terms_private.project_terms(text,text)": ([], TERMS + "01_terms.sql", [TERMS + "01_terms.sql", TERMS + "11_privileges.sql"]),
}
FUNCTION_KEYS = frozenset((
    "signature", "exists", "owner", "language", "body_sha256", "security_definer",
    "volatility", "configuration", "kind", "strict", "leakproof", "parallel",
    "arguments", "argument_types", "return_type", "returns_set", "cost", "rows",
    "default_count", "argument_modes", "support_function", "binary", "acl",
))


def sha(raw):
    return hashlib.sha256(raw if isinstance(raw, bytes) else raw.encode()).hexdigest()


def compact(value):
    return json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(",", ":"))


def literal(value):
    return "'" + value.replace("'", "''") + "'"


def declaration(source, name):
    """Extract the final exact dollar-quoted declaration in a retained file."""
    qualified = r"\s*\.\s*".join('"?' + re.escape(part) + '"?' for part in name.split("."))
    start = re.compile(r"\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+" + qualified + r"\s*\(", re.I)
    found = []
    for match in start.finditer(source):
        rest = source[match.end():]
        quoted = re.search(r"\bAS\s+(\$[A-Za-z_0-9]*\$)", rest, re.I)
        if quoted is None:
            raise ValueError("unsupported function declaration: " + name)
        begin = match.end() + quoted.end()
        end = source.find(quoted.group(1), begin)
        if end == -1:
            raise ValueError("unterminated function declaration: " + name)
        found.append((source[match.start():match.end() + quoted.start()], source[begin:end]))
    if not found:
        raise ValueError("retained declaration missing: " + name)
    return found[-1]


def declaration_body(source, name):
    return declaration(source, name)[1]


def declaration_metadata(source, name):
    header, _ = declaration(source, name)
    language = re.search(r'\bLANGUAGE\s+"?([a-z]+)"?', header, re.I)
    if language is None:
        raise ValueError("retained language missing: " + name)
    settings = []
    for match in re.finditer(r'\bSET\s+"?([a-z_]+)"?\s*(?:=|\bTO\b)\s*(.*?)(?=\bSET\b|\Z)', header, re.I | re.S):
        key, value = match.groups()
        values = [part.strip().strip("'\"") for part in value.strip().split(",")]
        settings.append(key.lower() + "=" + ", ".join(values))
    return {"language": language.group(1).lower(),
            "security_definer": bool(re.search(r"\bSECURITY\s+DEFINER\b", header, re.I)),
            "volatility": "i" if re.search(r"\bIMMUTABLE\b", header, re.I) else "s" if re.search(r"\bSTABLE\b", header, re.I) else "v",
            "configuration": settings or None}


def catalog_sql(signatures):
    names = ",".join("(" + literal(x) + ")" for x in signatures)
    return """WITH names(signature) AS (VALUES """ + names + """), facts AS (
 SELECT n.signature,CASE WHEN p.oid IS NULL THEN
  jsonb_build_object('signature',n.signature,'exists',false)
 ELSE jsonb_build_object(
  'signature',n.signature,'exists',true,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'security_definer',p.prosecdef,'volatility',p.provolatile,'configuration',p.proconfig,
  'kind',p.prokind,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'arguments',p.proargnames,
  'argument_types',ARRAY(SELECT x.type_id::regtype::text
    FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY AS x(type_id,pos) ORDER BY x.pos),
  'return_type',p.prorettype::regtype::text,'returns_set',p.proretset,
  'cost',p.procost,'rows',p.prorows,'default_count',p.pronargdefaults,
  'argument_modes',p.proargmodes,'support_function',p.prosupport::oid::bigint,'binary',p.probin,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
      a.privilege_type,pg_get_userbyid(a.grantor),a.is_grantable)
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) END AS fact
 FROM names n LEFT JOIN pg_proc p ON p.oid=to_regprocedure(n.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
)
SELECT jsonb_agg(fact ORDER BY signature) AS contract FROM facts"""


def authority_sql():
    return """SELECT current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')::integer>=170000
 AND current_setting('server_version_num')::integer<180000
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper AND rolcreaterole AND rolbypassrls)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
  AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole
  AND NOT rolinherit AND NOT rolreplication AND NOT rolbypassrls)
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','USAGE')
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','SET')
 AND NOT has_schema_privilege('selqiro_listing_final_writer_v1','public','CREATE')
 AND has_schema_privilege('selqiro_listing_final_writer_v1','listing_publication_private','USAGE')
 AND (SELECT count(*)=4 FROM pg_roles WHERE rolname IN('anon','authenticated','service_role','authenticator'))
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
  AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')
  AND (has_schema_privilege(r.oid,'listing_publication_private','USAGE')
   OR has_schema_privilege(r.oid,'listing_publication_private','CREATE')))
 AND (SELECT count(*)=1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='listing_publication_private' AND p.proname='final_receipt')
 AND (SELECT count(*)=1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.proname='get_my_listing_publication_journey_v2')
 AND (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='listing_publication_private' AND p.proname='require_status_actor_v1')
  =CASE WHEN to_regprocedure('listing_publication_private.require_status_actor_v1(uuid,uuid)') IS NULL THEN 0 ELSE 1 END
 AND (SELECT count(*)=1 FROM listing_publication_private.hosted_preview_settings)
 AND EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings
  WHERE singleton AND project_ref='""" + PROJECT + """'
   AND instance_id='""" + INSTANCE + """'::uuid
   AND release_id='listing-publication-hosted-preview-v1' AND enabled AND release_ready
   AND storage_authority_version='source-part-rfc3986-v1')"""


def normalize_facts(records, signatures):
    result = []
    for original in records:
        item = dict(original)
        item["signature"] = item["signature"].replace(", ", ",")
        # Native evidence may carry OIDs/deparser hashes for its own comparison;
        # the portable installed contract intentionally uses semantic facts.
        item.pop("oid", None)
        item.pop("definition_sha256", None)
        if item.get("exists") is False:
            if set(item) != {"signature", "exists"}:
                raise ValueError("invalid absent-function catalog")
        elif set(item) != FUNCTION_KEYS or item.get("exists") is not True:
            raise ValueError("unexpected function catalog shape: " + str(item.get("signature")))
        else:
            item["acl"] = sorted(item["acl"], key=lambda x: (x["grantee"], x["privilege"], x["grantor"], x["grantable"]))
            if any(set(x) != {"grantee", "grantor", "privilege", "grantable"} for x in item["acl"]):
                raise ValueError("unexpected ACL shape")
        result.append(item)
    result.sort(key=lambda x: x["signature"])
    if [x["signature"] for x in result] != sorted(signatures):
        raise ValueError("native signature inventory mismatch")
    return result


def source_pins(source_root, inventory):
    raw = inventory.read_bytes()
    if sha(raw) != INVENTORY_SHA256:
        raise ValueError("accepted source inventory mismatch")
    accepted = json.loads(raw)
    if set(AUTHORITY) != set(SOURCES):
        raise ValueError("retained authority inventory mismatch")
    pins = []
    authorities = []
    authority_paths = set()
    for signature, path in sorted(SOURCES.items()):
        body = (source_root / path).read_bytes()
        if sha(body) != accepted["files"][path]["sha256"]:
            raise ValueError("accepted source file drift: " + path)
        pins.append({"signature": signature, "source": path, "source_sha256": sha(body),
                     "body_sha256": sha(declaration_body(body.decode(), signature.split("(", 1)[0]))})
        grantees, created_in, acl_sources = AUTHORITY[signature]
        authority_paths.update((created_in, *acl_sources))
        # All named existing helpers were created by the guarded postgres
        # installer (the baseline identity helper explicitly names its owner).
        # Later CREATE OR REPLACE statements retain that owner and these ACLs.
        authorities.append({"signature": signature, "owner": "postgres",
            "owner_creation_source": created_in,
            "declaration_source": path,
            "declaration_metadata": declaration_metadata(body.decode(), signature.split("(", 1)[0]),
            "acl_sources": acl_sources,
            "acl": [{"grantor": "postgres", "grantee": role, "privilege": "EXECUTE", "grantable": False}
                    for role in sorted({"postgres", *grantees})]})
    authority_files = []
    for path in sorted(authority_paths):
        raw_source = (source_root / path).read_bytes()
        if sha(raw_source) != accepted["files"][path]["sha256"]:
            raise ValueError("accepted authority source drift: " + path)
        authority_files.append({"source": path, "source_sha256": sha(raw_source)})
    return {"source_commit": BASE_COMMIT, "source_tree": BASE_TREE,
            "accepted_inventory_sha256": INVENTORY_SHA256, "functions": pins,
            "authority": authorities, "authority_sources": authority_files}


def build(source_root, inventory, sql_source, native_path):
    pins = source_pins(source_root, inventory)
    native = json.loads(native_path.read_text())
    parts = {name: (sql_source / name).read_bytes() for name in ("01_receipt.sql", "02_status_actor.sql")}
    part_hashes = {name: sha(raw) for name, raw in parts.items()}
    if native["module_sha256"] != part_hashes:
        raise ValueError("native evidence belongs to different SQL modules")
    module = parts["01_receipt.sql"] + b"\n" + parts["02_status_actor.sql"]
    before = normalize_facts(native["before"], CHANGED)
    after = normalize_facts(native["after"], CHANGED)
    # The complete native inventory also contains the already installed Dec4
    # terminal-proof branch. Its unchanged dependencies are part of this guard.
    retained_before = [x for x in native["full_catalog_before"] if x["signature"].replace(", ", ",") in DEPENDENCIES]
    retained_after = [x for x in native["full_catalog_after"] if x["signature"].replace(", ", ",") in DEPENDENCIES]
    deps = normalize_facts(retained_before, DEPENDENCIES)
    if deps != normalize_facts(retained_after, DEPENDENCIES):
        raise ValueError("native repair changed a retained dependency")
    by_name = {item["signature"]: item for item in pins["functions"]}
    authority_by_name = {item["signature"]: item for item in pins["authority"]}
    for item in [*before, *deps]:
        if item["signature"] == NEW_HELPER:
            if item != {"signature": NEW_HELPER, "exists": False}:
                raise ValueError("new helper is not absent in the baseline")
        elif item.get("exists") is not True or item["body_sha256"] != by_name[item["signature"]]["body_sha256"]:
            raise ValueError("native baseline body mismatch: " + item["signature"])
        else:
            expected = authority_by_name[item["signature"]]
            if item["owner"] != expected["owner"] or item["acl"] != expected["acl"]:
                raise ValueError("native baseline differs from retained authority: " + item["signature"])
            if any(item[key] != value for key, value in expected["declaration_metadata"].items()):
                raise ValueError("native baseline declaration metadata mismatch: " + item["signature"])
    old_by_name = {item["signature"]: item for item in before}
    for item in after:
        name = item["signature"]
        if item.get("exists") is not True:
            raise ValueError("target function missing")
        if name in EXISTING:
            old = old_by_name[name]
            allowed = {"body_sha256", "configuration"} if name == EXISTING[0] else {"body_sha256"}
            if {k: v for k, v in old.items() if k not in allowed} != {k: v for k, v in item.items() if k not in allowed}:
                raise ValueError("unexpected existing-function metadata change: " + name)
            if name == EXISTING[0] and item["configuration"] != old["configuration"] + ["join_collapse_limit=1"]:
                raise ValueError("unexpected receipt planner setting")
        else:
            if item["owner"] != "postgres" or item["security_definer"] is not False:
                raise ValueError("new helper authority expanded")
            if item["acl"] != [{"grantor": "postgres", "grantee": "postgres", "privilege": "EXECUTE", "grantable": False}]:
                raise ValueError("new helper is not postgres-only")
        if item["body_sha256"] != sha(declaration_body(module.decode(), name.split("(", 1)[0])):
            raise ValueError("native target body does not match reviewed module")
    contract = {"format": "selqiro-publication-status-read-contract-v1", "release": RELEASE,
        "source_commit": BASE_COMMIT, "source_tree": BASE_TREE, "project_ref": PROJECT,
        "instance_id": INSTANCE, "before": before, "after": after,
        "retained_functions": deps, "source_pins": pins["functions"],
        "authority_expectations": pins["authority"], "authority_source_pins": pins["authority_sources"],
        "module_sha256": sha(module), "source_modules_sha256": part_hashes,
        "scope": SCOPE, "data_rows_changed": False}
    contract_sha = sha(compact(contract))
    cat, depcat, auth = catalog_sql(CHANGED), catalog_sql(DEPENDENCIES), authority_sql()
    wanted_old = literal(compact(before)) + "::jsonb"
    wanted_new = literal(compact(after)) + "::jsonb"
    wanted_deps = literal(compact(deps)) + "::jsonb"

    def receipt(mode):
        changed = "current_setting('selqiro.publication_status_read_changed',true)::boolean" if mode == "apply" else "NULL::boolean"
        return """WITH observed AS (""" + cat + """), dependencies AS (""" + depcat + """), assessed AS (
 SELECT o.contract,(d.contract=""" + wanted_deps + """) AS dependencies_ok,
 coalesce((""" + auth + """),false) AS authority_ok FROM observed o CROSS JOIN dependencies d
), checked AS (SELECT *,CASE
 WHEN dependencies_ok AND authority_ok AND contract=""" + wanted_new + """ THEN 'installed'
 WHEN dependencies_ok AND authority_ok AND contract=""" + wanted_old + """ THEN 'baseline'
 ELSE 'drift' END AS state FROM assessed)
SELECT jsonb_build_object(
 'format','selqiro-publication-status-read-receipt-v1','release','""" + RELEASE + """',
 'contract_sha256','""" + contract_sha + """','operation','""" + mode + """',
 'run_nonce','__SELQIRO_QUERY_NONCE__','state',state,'installed',state='installed',
 'changed',""" + changed + """,'dependencies_verified',dependencies_ok,
 'authority_verified',authority_ok,'functions_verified',state IN('installed','baseline'),
 'data_rows_changed',false,
 'observed_at_utc',to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) AS result FROM checked;"""

    oid_names = ",".join(literal(name) for name in EXISTING)
    apply = """-- Exact receipt/status repair. No publication, cleanup, Storage operation or data-row mutation.
-- Execute only through the separately authorized installer, never a read-only reader.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL check_function_bodies=on;
DO $install$
DECLARE actual jsonb; actual_deps jsonb; old_oids oid[]; new_oids oid[]; changed boolean;
 expected_old constant jsonb:=""" + wanted_old + """;
 expected_new constant jsonb:=""" + wanted_new + """;
 expected_deps constant jsonb:=""" + wanted_deps + """;
BEGIN
 IF current_setting('transaction_read_only')<>'off'
  OR current_setting('transaction_isolation')<>'read committed'
  OR (""" + auth + """) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'publication_status_read_preflight' USING ERRCODE='55000'; END IF;
 IF NOT pg_try_advisory_xact_lock(61206,174) THEN
  RAISE EXCEPTION 'publication_status_read_busy' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual_deps FROM (""" + depcat + """) q;
 IF actual_deps IS DISTINCT FROM expected_deps THEN
  RAISE EXCEPTION 'publication_status_read_preflight' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual FROM (""" + cat + """) q;
 SELECT array_agg(to_regprocedure(x)::oid ORDER BY x) INTO old_oids
 FROM unnest(ARRAY[""" + oid_names + """]) x;
 IF actual=expected_old THEN
  changed:=true;
  EXECUTE convert_from(decode('""" + base64.b64encode(module).decode() + """','base64'),'UTF8');
 ELSIF actual=expected_new THEN changed:=false;
 ELSE RAISE EXCEPTION 'publication_status_read_unrecognized_baseline' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual FROM (""" + cat + """) q;
 SELECT contract INTO actual_deps FROM (""" + depcat + """) q;
 SELECT array_agg(to_regprocedure(x)::oid ORDER BY x) INTO new_oids
 FROM unnest(ARRAY[""" + oid_names + """]) x;
 IF actual IS DISTINCT FROM expected_new OR old_oids IS DISTINCT FROM new_oids
  OR actual_deps IS DISTINCT FROM expected_deps
  OR (""" + auth + """) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'publication_status_read_postflight' USING ERRCODE='55000'; END IF;
 PERFORM set_config('selqiro.publication_status_read_changed',changed::text,false);
END $install$;
NOTIFY pgrst,'reload schema';
COMMIT;
-- A fresh catalog observation after COMMIT supplies the success receipt.
BEGIN READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
""" + receipt("apply") + "\nCOMMIT;\n"
    verify = """-- Read-only recovery observation. This never installs or repeats a write.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
""" + receipt("verify") + "\nROLLBACK;\n"
    outputs = {"01_status.sql": module, "catalog.sql": (cat + ";\n").encode(),
               "apply.sql": apply.encode(), "verify.sql": verify.encode()}
    for name in ("apply.sql", "verify.sql"):
        if len(outputs[name]) > MAX_QUERY_BYTES or outputs[name].count(b"__SELQIRO_QUERY_NONCE__") != 1:
            raise ValueError("query bound or nonce contract failed: " + name)
    for name, raw in outputs.items():
        (HERE / name).write_bytes(raw)
    result = {"format": "selqiro-publication-status-read-database-contract-v1",
        "contract_sha256": contract_sha, "contract": contract,
        "expected_receipt": {"format": "selqiro-publication-status-read-receipt-v1", "release": RELEASE,
            "contract_sha256": contract_sha, "state": "installed", "installed": True,
            "dependencies_verified": True, "authority_verified": True, "functions_verified": True,
            "data_rows_changed": False},
        "files": {name: sha(raw) for name, raw in outputs.items()}}
    (HERE / "source-pins.json").write_text(json.dumps(pins, sort_keys=True, indent=2) + "\n")
    audit = {"format": "selqiro-status-retained-authority-audit-v1",
        "source_commit": BASE_COMMIT, "source_tree": BASE_TREE,
        "accepted_inventory_sha256": INVENTORY_SHA256,
        "native_catalog_sha256": sha(native_path.read_bytes()),
        "functions_checked": len(authorities := pins["authority"]),
        "declarations_and_authority_separately_matched": True,
        "functions": authorities, "source_files": pins["authority_sources"],
        "owner_basis": "Guarded postgres creation; retained CREATE OR REPLACE preserves owner/ACL; explicit baseline identity owner is postgres. Actual installed authority must still pass exact preflight.",
        "default_privileges": {
            "accepted_global_or_private_function_grant_to_writer": False,
            "accepted_public_schema_function_defaults": ["postgres", "anon", "authenticated", "service_role"],
            "public_schema_defaults_apply_to_new_private_helper": False,
            "new_helper_explicit_api_public_revoke": True,
            "new_helper_postflight_requires_exact_owner_only_acl": True,
            "unknown_live_custom_default_grants": "Any extra grantee fails the exact postflight and rolls back all three changes; no live default-ACL observation is claimed."},
        "production_access": False}
    (HERE / "proof").mkdir(exist_ok=True)
    (HERE / "proof/retained-authority-audit.json").write_text(json.dumps(audit, sort_keys=True, indent=2) + "\n")
    (HERE / "database-contract.json").write_text(json.dumps(result, sort_keys=True, indent=2) + "\n")
    print(json.dumps({"contract_sha256": contract_sha, "apply_bytes": len(outputs["apply.sql"]),
        "verify_bytes": len(outputs["verify.sql"]), "function_replacements": 2, "private_helper_creations": 1,
        "retained_dependencies": len(DEPENDENCIES)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-root", type=Path, required=True)
    parser.add_argument("--accepted-inventory", type=Path, required=True)
    parser.add_argument("--sql-source-dir", type=Path, required=True)
    parser.add_argument("--native-catalog", type=Path, required=True)
    args = parser.parse_args()
    build(args.source_root.resolve(), args.accepted_inventory.resolve(),
          args.sql_source_dir.resolve(), args.native_catalog.resolve())
