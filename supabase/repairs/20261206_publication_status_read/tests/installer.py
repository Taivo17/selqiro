"""Exercise the exact guarded installer on a fresh PostgreSQL 17.6 cluster.

This is a local single-user test: no server/socket, credentials, hosted database,
provider operation or cleanup claim is used. A separate engine bootstrap role
allows the installer to run as the hosted-style non-superuser postgres role.
The deliberately rejected installer calls are isolated test cases, not a live
retry workflow. All state checks execute against the disposable fixture.
"""

import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
REPAIR = HERE.parent
NONCE = "c1" * 32
BOOTSTRAP = "status_installer_fixture_bootstrap"
EXISTING = (
    "listing_publication_private.final_receipt(uuid)",
    "public.get_my_listing_publication_journey_v2(uuid,uuid,uuid)",
)
DEPENDENCY = "listing_publication_private.require_actor(uuid,uuid)"
NEW_HELPER = "listing_publication_private.require_status_actor_v1(uuid,uuid)"
CHANGED = tuple(sorted((*EXISTING, NEW_HELPER)))


def sha(value):
    return hashlib.sha256(value.encode() if isinstance(value, str) else value).hexdigest()


def json_results(raw):
    values = re.findall(r'^\s*1: result = "(.*)"\s+\(typeid = ', raw.decode(), re.M)
    return [json.loads(value) for value in values]


def replacement(definition):
    return re.sub(r"\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\b",
                  "CREATE OR REPLACE FUNCTION", definition, count=1, flags=re.I)


def pinned_definition(source_root, pin):
    path = source_root / pin["source"]
    if sha(path.read_bytes()) != pin["source_sha256"]:
        raise ValueError("Pinned source changed: " + pin["source"])
    text = function_definition(path.read_text(), pin["signature"])
    marker = re.search(r"\bAS\s+(\$[A-Za-z_0-9]*\$)", text, re.I)
    if not text.startswith("CREATE ") or marker is None:
        raise ValueError("Cannot locate pinned function: " + pin["signature"])
    end = text.index(marker.group(1) + ";", marker.end())
    if sha(text[marker.end():end]) != pin["body_sha256"]:
        raise ValueError("Pinned function body changed: " + pin["signature"])
    return text[:end + len(marker.group(1)) + 1]


def function_definition(text, signature):
    name = signature.split("(", 1)[0]
    matches = list(re.finditer(r"\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+" + re.escape(name) + r"\s*\(", text, re.I))
    if not matches:
        raise ValueError("Missing function declaration: " + name)
    declaration = text[matches[-1].start():]
    marker = re.search(r"\bAS\s+(\$[A-Za-z_0-9]*\$)", declaration, re.I)
    if marker is None:
        raise ValueError("Missing dollar-quoted function body")
    end = declaration.index(marker.group(1) + ";", marker.end())
    return declaration[:end + len(marker.group(1)) + 1]


SNAPSHOT_FUNCTION = r"""
CREATE FUNCTION test_terminal.installer_snapshot() RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path=pg_catalog,pg_temp AS $snapshot$
DECLARE item record; table_rows jsonb:='[]'; fact jsonb; functions jsonb;
BEGIN
 FOR item IN SELECT n.nspname,c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE c.relkind='r' AND n.nspname IN('public','auth','storage','account_lifecycle_private',
   'listing_publication_private','horse_publication_private','service_publication_private','listing_terms_private','test_terminal')
  ORDER BY n.nspname,c.relname LOOP
  EXECUTE format('SELECT jsonb_build_object(''rows'',count(*),''contents_sha256'',
    encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),''[]''::jsonb)::text,
    ''UTF8'')),''hex'')) FROM %I.%I t',item.nspname,item.relname) INTO fact;
  table_rows:=table_rows||jsonb_build_array(jsonb_build_object('table',item.nspname||'.'||item.relname,'data',fact));
 END LOOP;
 SELECT jsonb_agg(jsonb_build_object('signature',p.oid::regprocedure::text,'oid',p.oid,
   'xmin',p.xmin::text,'catalog_sha256',encode(sha256(convert_to(to_jsonb(p)::text,'UTF8')),'hex'))
   ORDER BY p.oid::regprocedure::text) INTO functions
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname IN('public','auth','jobs_private','listing_publication_private',
   'horse_publication_private','service_publication_private','listing_terms_private','test_terminal');
 RETURN jsonb_build_object('functions',functions,'table_rows',table_rows,
  'roles',(SELECT jsonb_agg(to_jsonb(r) ORDER BY rolname) FROM pg_roles r),
  'role_settings',(SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY setdatabase,setrole),'[]'::jsonb)
   FROM pg_db_role_setting s));
END $snapshot$;
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--postgres-bin", type=Path, required=True)
    parser.add_argument("--source-root", type=Path, required=True)
    parser.add_argument("--fixture-module", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    if os.geteuid() == 0:
        raise SystemExit("Run this disposable fixture as a non-root user.")
    source_root = args.source_root.resolve()
    fixture_spec = importlib.util.spec_from_file_location("publication_status_read_installer_fixture", args.fixture_module.resolve())
    fixture_module = importlib.util.module_from_spec(fixture_spec)
    fixture_spec.loader.exec_module(fixture_module)
    build_fixture = fixture_module.build_fixture
    args.output_dir.mkdir(parents=True, exist_ok=True)
    run_dir = Path(tempfile.mkdtemp(prefix="publication-status-read-installer-", dir=args.output_dir)).resolve()
    database_contract_raw = (REPAIR / "database-contract.json").read_bytes()
    contract = json.loads(database_contract_raw)
    files = {name: (REPAIR / name).read_bytes() for name in contract["files"]}
    if any(sha(files[name]) != expected for name, expected in contract["files"].items()):
        raise RuntimeError("An installer input differs from database-contract.json")
    if any(files[name].decode().count("__SELQIRO_QUERY_NONCE__") != 1 for name in ("apply.sql", "verify.sql")):
        raise RuntimeError("Expected one fixed receipt nonce placeholder per request")
    apply_sql = files["apply.sql"].decode().replace("__SELQIRO_QUERY_NONCE__", NONCE)
    verify_sql = files["verify.sql"].decode().replace("__SELQIRO_QUERY_NONCE__", NONCE)
    pins = {item["signature"]: item for item in contract["contract"]["source_pins"]}
    definitions = {name: pinned_definition(source_root, pins[name]) for name in (DEPENDENCY, *EXISTING)}
    commands, gates = [], []

    def run(label, sql=None, *, expected_error=None, initialize=False, bootstrap=False):
        payload = sql
        if sql is not None and not bootstrap:
            sql = "SET SESSION AUTHORIZATION postgres;\n\n" + sql
        argv = ([args.postgres_bin / "initdb", "-D", run_dir / "data", "-U", BOOTSTRAP,
                 "--encoding=UTF8", "--locale=C", "--auth-local=reject", "--auth-host=reject"]
                if initialize else
                [args.postgres_bin / "postgres", "--single", "-D", run_dir / "data", "-j", "postgres"])
        if sql is not None:
            (run_dir / (label + ".sql")).write_text(sql)
        result = subprocess.run([str(x) for x in argv], input=None if sql is None else sql.encode(),
                                capture_output=True, timeout=60)
        (run_dir / (label + ".stdout")).write_bytes(result.stdout)
        (run_dir / (label + ".stderr")).write_bytes(result.stderr)
        errors = re.findall(r"\b(ERROR|FATAL|PANIC):\s+([^\n]*)", result.stderr.decode())
        commands.append({"label": label, "exit_code": result.returncode,
                         "sql_sha256": None if sql is None else sha(sql),
                         "payload_sql_sha256": None if payload is None else sha(payload),
                         "stdout_sha256": sha(result.stdout), "stderr_sha256": sha(result.stderr),
                         "observed_errors": errors})
        allowed_aborted = "current transaction is aborted, commands ignored until end of transaction block"
        if expected_error is None:
            correct_errors = not errors
        else:
            correct_errors = (bool(errors) and errors[0] == ("ERROR", expected_error)
                              and all(error == ("ERROR", allowed_aborted) for error in errors[1:]))
        if result.returncode or not correct_errors:
            raise RuntimeError("Unexpected native result " + label + ": " + json.dumps(errors)
                               + "; see " + str(run_dir / (label + ".stderr")))
        return result

    def output(label, sql, **kwargs):
        values = json_results(run(label, sql, **kwargs).stdout)
        if len(values) != 1:
            raise RuntimeError("Expected one JSON result: " + label)
        return values[0]

    def snapshot(label):
        return output(label, "SELECT test_terminal.installer_snapshot() AS result;\n")

    def receipt(label, operation, state, *, changed=None, dependencies=True, authority=True):
        value = output(label, apply_sql if operation == "apply" else verify_sql)
        stamp = value.pop("observed_at_utc", None)
        expected = dict(contract["expected_receipt"], operation=operation, run_nonce=NONCE,
                        state=state, installed=state == "installed", changed=changed,
                        dependencies_verified=dependencies, authority_verified=authority,
                        functions_verified=state in ("baseline", "installed"))
        if value != expected or not isinstance(stamp, str) or not re.fullmatch(
                r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z", stamp):
            raise RuntimeError("Receipt mismatch " + label + ": " + json.dumps(value))

    def refusal(label, inject, restore, expected_error, *, dependencies=True, authority=True, restored_state="baseline"):
        run(label + "-inject", inject)
        before = snapshot(label + "-before")
        receipt(label + "-verify", "verify", "drift", dependencies=dependencies, authority=authority)
        run(label + "-refused", apply_sql, expected_error=expected_error)
        if snapshot(label + "-after") != before:
            raise RuntimeError("Rejected installer or read-only verifier changed state: " + label)
        run(label + "-restore", restore)
        receipt(label + "-restored", "verify", restored_state)
        gates.append(label)

    run("initdb", initialize=True)
    run("create-hosted-style-owner", "CREATE ROLE postgres NOSUPERUSER CREATEROLE BYPASSRLS;\n"
        "ALTER DATABASE postgres OWNER TO postgres;\n", bootstrap=True)
    fixture_sql, dependency_pins, fixture_definitions = build_fixture(source_root, include_seed=True)
    run("baseline", fixture_sql + "\n" + SNAPSHOT_FUNCTION + "\n"
        "ALTER ROLE authenticator SET statement_timeout='8s';\n"
        "ALTER ROLE authenticator SET lock_timeout='8s';\n")
    environment = output("native-environment", "SELECT jsonb_build_object('version',current_setting('server_version_num'),"
                         "'user',current_user,'session_user',session_user,'superuser',"
                         "(SELECT rolsuper FROM pg_roles WHERE rolname=current_user)) AS result;\n")
    if environment != {"version": "170006", "user": "postgres", "session_user": "postgres", "superuser": False}:
        raise RuntimeError("Unexpected native role/version: " + json.dumps(environment))
    before_verify = snapshot("baseline-before-verify")
    receipt("baseline-verify", "verify", "baseline")
    if snapshot("baseline-after-verify") != before_verify:
        raise RuntimeError("Read-only baseline classification changed state")
    gates.append("read-only-baseline-classification")

    definition = definitions[DEPENDENCY]
    marker = re.search(r"\bAS\s+(\$[A-Za-z_0-9]*\$)", definition, re.I).group(1)
    end = definition.rindex(marker + ";")
    drift_definition = definition[:end] + "\n-- synthetic dependency body drift\n" + definition[end:]
    refusal("dependency-body-drift", replacement(drift_definition) + "\n", replacement(definition) + "\n",
            "publication_status_read_preflight", dependencies=False)
    refusal("dependency-config-drift", "ALTER FUNCTION " + DEPENDENCY + " RESET ALL;\n",
            replacement(definition) + "\n", "publication_status_read_preflight", dependencies=False)
    refusal("dependency-owner-drift", "GRANT CREATE ON SCHEMA listing_publication_private TO selqiro_listing_final_writer_v1;\n"
            "ALTER FUNCTION " + DEPENDENCY + " OWNER TO selqiro_listing_final_writer_v1;\n"
            "REVOKE CREATE ON SCHEMA listing_publication_private FROM selqiro_listing_final_writer_v1;\n",
            "ALTER FUNCTION " + DEPENDENCY + " OWNER TO postgres;\n"
            "GRANT EXECUTE ON FUNCTION " + DEPENDENCY + " TO selqiro_listing_final_writer_v1;\n",
            "publication_status_read_preflight", dependencies=False)
    refusal("dependency-extra-api-grant", "GRANT EXECUTE ON FUNCTION " + DEPENDENCY + " TO authenticated;\n",
            "REVOKE EXECUTE ON FUNCTION " + DEPENDENCY + " FROM authenticated;\n",
            "publication_status_read_preflight", dependencies=False)
    refusal("dependency-missing-writer-grant", "REVOKE EXECUTE ON FUNCTION " + DEPENDENCY + " FROM selqiro_listing_final_writer_v1;\n",
            "GRANT EXECUTE ON FUNCTION " + DEPENDENCY + " TO selqiro_listing_final_writer_v1;\n",
            "publication_status_read_preflight", dependencies=False)

    restore_receipt = replacement(definitions[EXISTING[0]]) + "\n" + """
REVOKE ALL ON FUNCTION listing_publication_private.final_receipt(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION listing_publication_private.final_receipt(uuid) TO selqiro_listing_final_writer_v1;
"""
    refusal("missing-existing-receipt", "DROP FUNCTION " + EXISTING[0] + ";\n", restore_receipt,
            "publication_status_read_preflight", authority=False)
    refusal("extra-public-receipt-grant", "GRANT EXECUTE ON FUNCTION " + EXISTING[0] + " TO PUBLIC;\n",
            "REVOKE EXECUTE ON FUNCTION " + EXISTING[0] + " FROM PUBLIC;\n",
            "publication_status_read_unrecognized_baseline")
    new_module = files["01_status.sql"].decode()
    first_definition = function_definition(new_module, EXISTING[0])
    new_helper = function_definition(new_module, NEW_HELPER) + "\nREVOKE ALL ON FUNCTION " + NEW_HELPER + " FROM PUBLIC,anon,authenticated,service_role;\n"
    refusal("partial-one-new-one-old", first_definition + "\n", replacement(definitions[EXISTING[0]]) + "\n",
            "publication_status_read_unrecognized_baseline")
    refusal("partial-private-helper-only", new_helper, "DROP FUNCTION " + NEW_HELPER + ";\n",
            "publication_status_read_unrecognized_baseline")
    refusal("unexpected-helper-overload", "CREATE FUNCTION listing_publication_private.require_status_actor_v1(text) RETURNS text LANGUAGE sql AS 'SELECT $1';\n",
            "DROP FUNCTION listing_publication_private.require_status_actor_v1(text);\n",
            "publication_status_read_preflight", authority=False)

    # PostgreSQL disables DDL event triggers in single-user mode. For this one
    # local failure gate, a bootstrap-installed wrapper deliberately returns a
    # wrong observation only for the exact newly installed receipt body. All
    # baseline and dependency hashes remain correct. The exact installer must
    # detect its postflight mismatch and roll back both replacements and the new
    # private helper. This is observation fault injection, not a concurrency test.
    # The installer SQL itself is not edited. The original built-in and OID are
    # restored before any successful-install/no-op/caller-setting test.
    new_receipt_hash = next(x["body_sha256"] for x in contract["contract"]["after"] if x["signature"] == EXISTING[0])
    fault_sql = """
ALTER FUNCTION pg_catalog.sha256(bytea) RENAME TO fixture_cleanup_original_sha256;
CREATE FUNCTION pg_catalog.sha256(p_value bytea) RETURNS bytea
LANGUAGE plpgsql IMMUTABLE STRICT PARALLEL SAFE SET search_path=pg_catalog,pg_temp AS $fault$
BEGIN
 IF pg_catalog.fixture_cleanup_original_sha256(p_value)=decode('""" + new_receipt_hash + """','hex') THEN
  RETURN decode(repeat('0',64),'hex');
 END IF;
 RETURN pg_catalog.fixture_cleanup_original_sha256(p_value);
END $fault$;
"""
    run("postflight-fault-enable", fault_sql, bootstrap=True)
    before_fault = snapshot("postflight-fault-before")
    run("postflight-fault-refused", apply_sql, expected_error="publication_status_read_postflight")
    if snapshot("postflight-fault-after") != before_fault:
        raise RuntimeError("Postflight failure failed to roll back the two replacements and new helper")
    receipt("postflight-fault-remains-baseline", "verify", "baseline")
    run("postflight-fault-disable", "DROP FUNCTION pg_catalog.sha256(bytea);\n"
        "ALTER FUNCTION pg_catalog.fixture_cleanup_original_sha256(bytea) RENAME TO sha256;\n", bootstrap=True)
    gates.append("postflight-mismatch-rolls-back-two-replacements-and-new-helper")

    before_install = snapshot("before-install")
    receipt("exact-baseline-install", "apply", "installed", changed=True)
    after_install = snapshot("after-install")
    previous = {item["signature"]: item for item in before_install["functions"]}
    following = {item["signature"]: item for item in after_install["functions"]}
    changed_names = sorted(name for name in previous.keys() | following.keys() if previous.get(name) != following.get(name))
    if changed_names != list(CHANGED):
        raise RuntimeError("Installer changed other functions: " + json.dumps(changed_names))
    if any(previous[name]["oid"] != following[name]["oid"] for name in EXISTING):
        raise RuntimeError("Installer replaced function identities instead of retaining OIDs")
    if {key: value for key, value in before_install.items() if key != "functions"} != {
            key: value for key, value in after_install.items() if key != "functions"}:
        raise RuntimeError("Installer changed table data, roles or role settings")
    observed_catalog = output("installed-catalog", "SELECT contract AS result FROM ("
                              + files["catalog.sql"].decode().rstrip().rstrip(";") + ") q;\n")
    if observed_catalog != contract["contract"]["after"]:
        raise RuntimeError("Installed catalog differs from the exact declared after-contract")
    gates.append("exact-install-changes-only-two-functions-plus-private-helper-preserves-existing-owner-acl-oids-data")

    receipt("installed-read-only-verify", "verify", "installed")
    if snapshot("installed-after-verify") != after_install:
        raise RuntimeError("Read-only installed classification changed state")
    gates.append("read-only-installed-classification")
    refusal("installed-helper-extra-api-grant", "GRANT EXECUTE ON FUNCTION " + NEW_HELPER + " TO authenticated;\n",
            "REVOKE EXECUTE ON FUNCTION " + NEW_HELPER + " FROM authenticated;\n",
            "publication_status_read_unrecognized_baseline", restored_state="installed")
    after_install = snapshot("installed-after-helper-grant-restored")
    receipt("installed-exact-noop", "apply", "installed", changed=False)
    if snapshot("installed-after-noop") != after_install:
        raise RuntimeError("Exact installed no-op altered a function catalog row or data")
    gates.append("exact-installed-noop-with-no-catalog-rewrite")

    # Caller settings intentionally differ from function and installer settings.
    # These are session settings in the disposable backend, not ALTER ROLE/DB.
    caller_settings = """
SET join_collapse_limit=7;
SET from_collapse_limit=6;
SET statement_timeout='8s';
SET lock_timeout='8s';
SET idle_in_transaction_session_timeout='11s';
SET check_function_bodies=off;
SET search_path=public,pg_catalog;
"""
    settings_query = """SELECT jsonb_build_object('join',current_setting('join_collapse_limit'),
 'from',current_setting('from_collapse_limit'),'statement',current_setting('statement_timeout'),
 'lock',current_setting('lock_timeout'),'idle',current_setting('idle_in_transaction_session_timeout'),
 'check',current_setting('check_function_bodies'),'search_path',current_setting('search_path')) AS result;
"""
    expected_settings = {"join": "7", "from": "6", "statement": "8s", "lock": "8s", "idle": "11s",
                         "check": "off", "search_path": "public, pg_catalog"}
    for mode, payload in (("apply", apply_sql), ("verify", verify_sql)):
        values = json_results(run("preserve-caller-settings-" + mode,
                                  caller_settings + "\n" + payload + "\n" + settings_query).stdout)
        if len(values) != 2 or values[0]["state"] != "installed" or values[1] != expected_settings:
            raise RuntimeError("Caller settings not restored by " + mode + ": " + json.dumps(values))
    if snapshot("after-caller-settings") != after_install:
        raise RuntimeError("Caller-settings tests changed durable metadata or data")
    gates.append("apply-and-verify-preserve-caller-and-role-settings")

    for name, expected in contract["files"].items():
        if sha((REPAIR / name).read_bytes()) != expected:
            raise RuntimeError("Installer input changed during tests: " + name)
    if (REPAIR / "database-contract.json").read_bytes() != database_contract_raw:
        raise RuntimeError("Database contract changed during tests")
    report = {"format": "selqiro-publication-status-read-native-installer-tests-v1", "passed": True,
              "postgres_version": "17.6", "test_gates": len(gates), "gates": gates,
              "contract_sha256": contract["contract_sha256"], "apply_sql_sha256": contract["files"]["apply.sql"],
              "verify_sql_sha256": contract["files"]["verify.sql"], "fixture_sql_sha256": sha(fixture_sql),
              "installer_test_sha256": sha(Path(__file__).read_bytes()),
              "dependency_functions": len(dependency_pins), "run_directory": str(run_dir), "commands": commands,
              "real_roles_and_transactions": True, "installer_role_is_superuser": False,
              "server_or_socket_started": False, "production_or_existing_cluster_used": False,
              "credential_reads": 0, "external_network_requests": 0, "publication_status_reads_executed": 0,
              "provider_operations": 0, "real_concurrency_tested": False,
              "postflight_fault_method": "disposable-only hash-observation wrapper for exact new receipt body; unchanged installer SQL",
              "limits": ["Single-user PostgreSQL; no simultaneous-session races or advisory-lock contention tested.",
                         "DDL event triggers are disabled in single-user mode; postflight fault uses the explicit fixture-only observation wrapper."]}
    (args.output_dir / "installer-report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({key: value for key, value in report.items() if key != "commands"}, indent=2))


if __name__ == "__main__":
    main()
