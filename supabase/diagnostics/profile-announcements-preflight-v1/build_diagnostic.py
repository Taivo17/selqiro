"""Assemble a read-only diagnostic from the exact already released preflight.

This file never contacts a service. It writes only this diagnostic's artifacts;
the original release, installer manifest, and installation journal stay intact.
"""
from pathlib import Path
import hashlib
import json
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
RELEASE = ROOT / "supabase/releases/profile-announcements-v1"
MANIFEST_SHA256 = "cf1874b8e569928a5f4d0273aee343fd736845c89a93b8f2abdd52d38a9f3b5e"
PREFLIGHT_SHA256 = "ee134f7bd0bb2c5822ff3acd5212e55fa1c83ba389a2bdb9abb4d72d31f270c4"
EXPECTED = {
    "baseline_sha256": "233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f",
    "installed_sha256": "f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c",
}
CHECK_NAMES = [
    "current_user_is_postgres", "server_version_is_170006", "auth_schema_usage",
    "auth_users_select", "auth_users_update_any_column", "auth_users_rls_inactive",
    "account_schema_usage", "account_states_select", "account_states_update_any_column",
    "account_states_rls_inactive", "storage_schema_usage", "storage_owner_role_usage",
    "storage_objects_select", "storage_buckets_select", "storage_objects_rls_inactive",
    "storage_buckets_rls_inactive",
]
MARKERS = {
    "PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED": "42501",
    "PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH": "55000",
}
RESULT_KEYS = ["format", "run_nonce", "read_only", "source", "expected",
               "authority_checks", "authority", "observation", "catalog_state"]
FORMAT = "selqiro-profile-announcements-preflight-diagnostic-v1"


def sha(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def quote(value):
    return "'" + value.replace("'", "''") + "'"


def literal_json(value):
    return quote(json.dumps(value, separators=(",", ":"), ensure_ascii=True)) + "::jsonb"


def exception_branches(assignment):
    # OTHERS intentionally excludes cancellation and failed assertions in
    # PostgreSQL. Catch those explicitly so the bounded query can report a code.
    return "\n".join(" WHEN " + condition + " THEN\n  " + assignment
                     for condition in ("query_canceled", "assert_failure", "OTHERS"))


def build():
    preflight = (RELEASE / "preflight.sql").read_text()
    if sha(preflight) != PREFLIGHT_SHA256:
        raise ValueError("Released preflight no longer matches the accepted package")
    authority_start = preflight.index("DO $announcements_authority$\n")
    authority_end = preflight.index("$announcements_authority$;\n", authority_start) + len("$announcements_authority$;\n")
    authority = preflight[authority_start:authority_end]
    observation = (RELEASE / "state-query.sql").read_text().strip().removesuffix(";")
    if preflight.count("WITH observation AS (\n" + observation + "\n), evaluation AS") != 1:
        raise ValueError("Observation is not the exact released preflight query")
    condition_match = re.search(r"\n IF (.*?) THEN\n  RAISE EXCEPTION", authority, re.S)
    if not condition_match:
        raise ValueError("Authority guard structure changed")
    conditions = re.split(r"\s+OR\s+", condition_match.group(1).strip())
    if len(conditions) != len(CHECK_NAMES):
        raise ValueError("Authority guard condition count changed")
    for value in EXPECTED.values():
        if value not in preflight:
            raise ValueError("Expected catalog pin is absent from released preflight")
    source = {"manifest_sha256": MANIFEST_SHA256, "preflight_sha256": PREFLIGHT_SHA256,
              "authority_sha256": sha(authority), "observation_sha256": sha(observation)}
    check_values = ",\n".join("  (" + str(index) + "," + quote(name) + "," + quote(condition) + ")"
                              for index, (name, condition) in enumerate(zip(CHECK_NAMES, conditions)))
    marker_case = "CASE " + " ".join("WHEN SQLSTATE=" + quote(code) + " AND SQLERRM=" + quote(marker)
                  + " THEN " + quote(marker) for marker, code in MARKERS.items()) + " ELSE NULL END"
    error_object = "jsonb_build_object('ok',false,'sqlstate',SQLSTATE,'marker'," + marker_case + ")"
    authority_errors = exception_branches("authority_result:=" + error_object + ";")
    observation_errors = exception_branches("observation_result:=" + error_object + "||jsonb_build_object('value',NULL); observed_value:=NULL;")
    check_errors = exception_branches("check_value:=NULL; check_sqlstate:=SQLSTATE;")
    sql = """-- One read-only diagnostic, not installation authority or a new apply attempt.
-- The original pinned authority block and observation are executed unchanged.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
DO $announcements_diagnostic$
DECLARE check_row record; check_value boolean; check_sqlstate text;
 checks_result jsonb:='[]'::jsonb; authority_result jsonb; observation_result jsonb;
 observed_value jsonb; catalog_state text; diagnostic_result jsonb;
BEGIN
 FOR check_row IN SELECT * FROM (VALUES
""" + check_values + """
 ) conditions(position,name,failing_condition) ORDER BY position
 LOOP
  check_value:=NULL; check_sqlstate:=NULL;
  BEGIN
   EXECUTE 'SELECT NOT ('||check_row.failing_condition||')' INTO check_value;
  EXCEPTION
""" + check_errors + """
  END;
  checks_result:=checks_result||jsonb_build_array(jsonb_build_object(
   'name',check_row.name,'value',check_value,'sqlstate',check_sqlstate));
 END LOOP;
 BEGIN
  EXECUTE $original_authority$""" + authority + """$original_authority$;
  authority_result:=jsonb_build_object('ok',true,'sqlstate',NULL,'marker',NULL);
 EXCEPTION
""" + authority_errors + """
 END;
 -- Observation is diagnostic even if the authority guard refused. It cannot
 -- confer execution authority, and its original query reads no application rows.
 BEGIN
  EXECUTE $original_observation$""" + observation + """$original_observation$ INTO observed_value;
  observation_result:=jsonb_build_object('ok',true,'sqlstate',NULL,'marker',NULL,'value',observed_value);
 EXCEPTION
""" + observation_errors + """
 END;
 IF observed_value IS NOT NULL THEN
  catalog_state:=CASE
   WHEN observed_value->>'baseline'=""" + quote(EXPECTED["baseline_sha256"]) + """
    AND (observed_value->>'absent')::boolean AND NOT (observed_value->>'namespace_occupied')::boolean THEN 'before'
   WHEN observed_value->>'baseline'=""" + quote(EXPECTED["baseline_sha256"]) + """
    AND observed_value->>'installed'=""" + quote(EXPECTED["installed_sha256"]) + """ THEN 'after'
   ELSE 'unknown' END;
 END IF;
 diagnostic_result:=jsonb_build_object(
  'format',""" + quote(FORMAT) + """,'run_nonce','__RUN_NONCE__',
  'read_only',current_setting('transaction_read_only')='on',
  'source',""" + literal_json(source) + """,'expected',""" + literal_json(EXPECTED) + """,
  'authority_checks',checks_result,'authority',authority_result,
  'observation',observation_result,'catalog_state',catalog_state);
 PERFORM set_config('selqiro.profile_announcements_preflight_diagnostic_v1',diagnostic_result::text,true);
END;
$announcements_diagnostic$;
SELECT current_setting('selqiro.profile_announcements_preflight_diagnostic_v1')::jsonb AS result;
ROLLBACK;
"""
    # The unchanged embedded historical catalog also binds this same nonce;
    # its projection excludes nonce/context from all catalog hashes.
    if sql.count("__RUN_NONCE__") != 1 + observation.count("__RUN_NONCE__"):
        raise ValueError("Diagnostic nonce binding changed")
    (HERE / "diagnostic.sql").write_text(sql)
    contract = {"format": "selqiro-profile-announcements-preflight-diagnostic-contract-v1",
                "result_format": FORMAT, "source": source, "expected": EXPECTED,
                "authority_checks": CHECK_NAMES, "markers": MARKERS, "result_keys": RESULT_KEYS,
                "sql_sha256": sha(sql), "sql_bytes": len(sql.encode("utf-8")), "output_max_bytes": 16384}
    (HERE / "expected-contract.json").write_text(json.dumps(contract, indent=2) + "\n")
    print(json.dumps({"sql_sha256": contract["sql_sha256"], "sql_bytes": contract["sql_bytes"], "source": source}))


if __name__ == "__main__":
    build()
