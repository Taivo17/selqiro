"""Build a guarded two-function repair. No connection or cleanup is performed."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE_COMMIT = "6ffa0a0320929b448302da68342eaef24a821d6e"
BASE_TREE = "eeffa9c4759bb3ad863275352b70972f5b5f9553"
PROJECT = "vyjletlmwoiwxsnsunlm"
INSTANCE = "2d088814-0900-448a-a9d1-7b05470cb1d2"
RELEASE = "cleanup-claim-planning-20261206"
CLAIMS = (
    "public.claim_listing_account_source_cleanup_v1(uuid,uuid)",
    "public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)",
)
WRITER_HELPERS = (
    "listing_publication_private.lock_account_upload_actor_v1(uuid,uuid)",
    "listing_publication_private.lock_account_source_cleanup_context_v1(uuid,uuid)",
    "listing_publication_private.account_source_cleanup_eligible_v1(uuid,uuid)",
    "listing_publication_private.object_cleanup_state(uuid)",
    "listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid)",
    "listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid)",
    "listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid)",
)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def compact(value):
    return json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(",", ":"))


def literal(value):
    return "'" + value.replace("'", "''") + "'"


def catalog_sql():
    names = ",".join("(" + literal(x) + ")" for x in CLAIMS)
    return """WITH names(signature) AS (VALUES """ + names + """), facts AS (
 SELECT n.signature,jsonb_build_object(
  'signature',n.signature,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'security_definer',p.prosecdef,'volatility',p.provolatile,'configuration',p.proconfig,
  'kind',p.prokind,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'arguments',p.proargnames,'return_type',p.prorettype::regtype::text,
  'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,
  'default_count',p.pronargdefaults,'argument_modes',p.proargmodes,
  'support_function',p.prosupport::oid::bigint,'binary',p.probin,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type)
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) AS fact
 FROM names n LEFT JOIN pg_proc p ON p.oid=to_regprocedure(n.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
)
SELECT jsonb_agg(fact ORDER BY signature) AS contract FROM facts"""


def dependency_sql(functions):
    rows = []
    for item in functions:
        if item["signature"] in CLAIMS:
            continue
        rows.append("(" + ",".join((literal(item["signature"]), literal(item["body_sha256"]),
            literal(item["owner"]), literal(item["language"]), literal(item["volatility"]),
            str(item["security_definer"]).lower(), literal(compact(item["configuration"])) + "::jsonb")) + ")")
    return """WITH expected(signature,body,owner,language,volatility,definer,config) AS (VALUES
""" + ",\n".join(rows) + """)
SELECT coalesce(bool_and(coalesce(p.oid IS NOT NULL AND p.prokind='f' AND NOT p.proisstrict
 AND NOT p.proleakproof AND p.proparallel='u' AND p.procost=100
 AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=e.body
 AND pg_get_userbyid(p.proowner)=e.owner AND l.lanname=e.language
 AND p.provolatile::text=e.volatility AND p.prosecdef=e.definer
 AND to_jsonb(p.proconfig)=e.config
 AND (e.signature<>ALL(ARRAY[""" + ",".join(literal(x) for x in WRITER_HELPERS) + """]::text[])
  OR has_function_privilege('selqiro_listing_final_writer_v1',p.oid,'EXECUTE'))
 AND NOT has_function_privilege('anon',p.oid,'EXECUTE')
 AND NOT has_function_privilege('authenticated',p.oid,'EXECUTE')
 AND NOT has_function_privilege('service_role',p.oid,'EXECUTE'),false)),false)
FROM expected e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature)
LEFT JOIN pg_language l ON l.oid=p.prolang"""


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
 AND (SELECT count(*)=2 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.proname IN(
   'claim_listing_account_source_cleanup_v1','claim_listing_account_terminal_cleanup_v1'))
 AND (SELECT count(*)=1 FROM listing_publication_private.hosted_preview_settings)
 AND EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings
  WHERE singleton AND project_ref='""" + PROJECT + """'
   AND instance_id='""" + INSTANCE + """'::uuid
   AND release_id='listing-publication-hosted-preview-v1' AND enabled AND release_ready
   AND storage_authority_version='source-part-rfc3986-v1')"""


def expected_claims(native, phase):
    result = []
    for record in native[phase]:
        record = dict(record)
        record.pop("definition_sha256")  # Deparser output depends on search_path.
        record["signature"] = "public." + record["signature"]
        record["acl"] = sorted(record["acl"], key=lambda x: (x["grantee"], x["privilege"]))
        record.update(kind="f", arguments=["p_expected_user_id", "p_expected_identity_id"],
                      returns_set=False, rows=0, default_count=0, argument_modes=None,
                      support_function=0, binary=None)
        result.append(record)
    return sorted(result, key=lambda x: x["signature"])


def build(source_root):
    pins = json.loads((HERE / "source-pins.json").read_text())
    native = json.loads((HERE / "proof/native-claim-catalog.json").read_text())
    module = (HERE / "01_claims.sql").read_bytes()
    if pins["source_commit"] != BASE_COMMIT or pins["source_tree"] != BASE_TREE:
        raise ValueError("accepted source mismatch")
    if len(pins["functions"]) != 14 or native["candidate_sql_sha256"] != sha(module):
        raise ValueError("function inventory or candidate evidence mismatch")
    for item in pins["functions"]:
        if sha((source_root / item["source"]).read_bytes()) != item["source_sha256"]:
            raise ValueError("retained source drift: " + item["source"])
    before, after = expected_claims(native, "before"), expected_claims(native, "after")
    if [x["signature"] for x in before] != list(CLAIMS):
        raise ValueError("claim signature inventory mismatch")
    by_name = {x["signature"]: x for x in pins["functions"]}
    for old, new in zip(before, after):
        if old["body_sha256"] != by_name[old["signature"]]["body_sha256"]:
            raise ValueError("native baseline mismatch")
        allowed = {"body_sha256", "configuration"}
        if {k: v for k, v in old.items() if k not in allowed} != {k: v for k, v in new.items() if k not in allowed}:
            raise ValueError("unexpected claim metadata change")
        if new["configuration"] != old["configuration"] + ["join_collapse_limit=1"]:
            raise ValueError("unexpected planner configuration")
    contract = {"format": "selqiro-cleanup-claim-planning-contract-v1", "release": RELEASE,
        "source_commit": BASE_COMMIT, "source_tree": BASE_TREE, "project_ref": PROJECT,
        "instance_id": INSTANCE, "before": before, "after": after,
        "retained_functions": pins["functions"], "module_sha256": sha(module),
        "required_writer_execute": sorted(WRITER_HELPERS), "required_writer_private_schema_usage": True,
        "scope": "replace_two_existing_claim_functions_only", "cleanup_dispatched": False}
    contract_sha = sha(compact(contract).encode())
    cat, dep, auth = catalog_sql(), dependency_sql(pins["functions"]), authority_sql()
    wanted_old, wanted_new = literal(compact(before)) + "::jsonb", literal(compact(after)) + "::jsonb"

    def receipt(mode):
        changed = "current_setting('selqiro.cleanup_claim_repair_changed',true)::boolean" if mode == "apply" else "NULL::boolean"
        return """WITH observed AS (""" + cat + """), assessed AS (
 SELECT contract,coalesce((""" + dep + """),false) AS dependencies_ok,
 coalesce((""" + auth + """),false) AS authority_ok FROM observed
), checked AS (SELECT *,CASE
 WHEN dependencies_ok AND authority_ok AND contract=""" + wanted_new + """ THEN 'installed'
 WHEN dependencies_ok AND authority_ok AND contract=""" + wanted_old + """ THEN 'baseline'
 ELSE 'drift' END AS state FROM assessed)
SELECT jsonb_build_object(
 'format','selqiro-cleanup-claim-planning-receipt-v1','release','""" + RELEASE + """',
 'contract_sha256','""" + contract_sha + """','operation','""" + mode + """',
 'run_nonce','__SELQIRO_QUERY_NONCE__','state',state,'installed',state='installed',
 'changed',""" + changed + """,'dependencies_verified',dependencies_ok,
 'authority_verified',authority_ok,'functions_verified',state IN('installed','baseline'),
 'cleanup_dispatched',false,
 'observed_at_utc',to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) AS result FROM checked;"""

    apply = """-- Reviewed two-function performance repair; no cleanup call or row deletion.
-- Execute only through the separately authorized installer, never a read-only reader.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL check_function_bodies=on;
DO $install$
DECLARE actual jsonb; old_oids oid[]; new_oids oid[]; changed boolean;
BEGIN
 IF current_setting('transaction_read_only')<>'off'
  OR current_setting('transaction_isolation')<>'read committed'
  OR (""" + auth + """) IS DISTINCT FROM true
  OR (""" + dep + """) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'cleanup_claim_repair_preflight' USING ERRCODE='55000'; END IF;
 IF NOT pg_try_advisory_xact_lock(61206,173) THEN
  RAISE EXCEPTION 'cleanup_claim_repair_busy' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual FROM (""" + cat + """) q;
 SELECT array_agg(to_regprocedure(x)::oid ORDER BY x) INTO old_oids
 FROM unnest(ARRAY[""" + ",".join(literal(x) for x in CLAIMS) + """]) x;
 IF actual=""" + wanted_old + """ THEN
  changed:=true;
  EXECUTE convert_from(decode('""" + base64.b64encode(module).decode() + """','base64'),'UTF8');
 ELSIF actual=""" + wanted_new + """ THEN changed:=false;
 ELSE RAISE EXCEPTION 'cleanup_claim_repair_unrecognized_baseline' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual FROM (""" + cat + """) q;
 SELECT array_agg(to_regprocedure(x)::oid ORDER BY x) INTO new_oids
 FROM unnest(ARRAY[""" + ",".join(literal(x) for x in CLAIMS) + """]) x;
 IF actual IS DISTINCT FROM """ + wanted_new + """ OR old_oids IS DISTINCT FROM new_oids
  OR (""" + auth + """) IS DISTINCT FROM true
  OR (""" + dep + """) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'cleanup_claim_repair_postflight' USING ERRCODE='55000'; END IF;
 PERFORM set_config('selqiro.cleanup_claim_repair_changed',changed::text,false);
END $install$;
NOTIFY pgrst, 'reload schema';
COMMIT;
-- The success receipt is a fresh catalog observation after the write COMMIT.
BEGIN READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
""" + receipt("apply") + "\nCOMMIT;\n"
    verify = """-- Read-only recovery observation; this never installs or repeats a write.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
""" + receipt("verify") + "\nROLLBACK;\n"
    for name, value in (("catalog.sql", cat + ";\n"), ("apply.sql", apply), ("verify.sql", verify)):
        if len(value.encode()) > 128 * 1024:
            raise ValueError("query exceeds transport bound")
        (HERE / name).write_text(value)
    result = {"format": "selqiro-cleanup-claim-planning-database-contract-v1", "contract_sha256": contract_sha,
        "contract": contract, "expected_receipt": {"format": "selqiro-cleanup-claim-planning-receipt-v1",
            "release": RELEASE, "contract_sha256": contract_sha, "state": "installed", "installed": True,
            "dependencies_verified": True, "authority_verified": True, "functions_verified": True,
            "cleanup_dispatched": False},
        "files": {name: sha((HERE / name).read_bytes()) for name in ("01_claims.sql", "catalog.sql", "apply.sql", "verify.sql")}}
    (HERE / "database-contract.json").write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    print(json.dumps({"contract_sha256": contract_sha, "apply_bytes": len(apply.encode()),
                      "verify_bytes": len(verify.encode()), "function_replacements": 2}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-root", type=Path, required=True)
    build(parser.parse_args().source_root.resolve())
