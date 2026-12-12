"""Bind a single catalog response to this run; missing evidence stays explicit."""
import hashlib
import json
import re

from selqiro_follow_catalog_support import Stop, require
from selqiro_follow_catalog_parser_contract import FULL, OVERFLOW, validate

FORMAT = "selqiro-legacy-following-catalog-20261212-v1"
FUNCTIONS = frozenset((
    "public.get_identity_store_follow_status_v2(uuid,uuid)",
    "public.get_store_follow_state_identity(uuid)",
    "public.get_store_follow_state_identity(uuid,uuid)",
    "public.toggle_store_follow_identity(uuid)", "public.admin_dashboard_stats()",
    "public.admin_identities_list()", "public.is_admin()", "auth.uid()", "auth.role()",
    "public.get_my_identities()", "public.get_my_active_identity_profile()",
    "public.require_my_active_identity_v2()", "public.set_my_active_identity_v2(uuid)",
    "public.validate_profile_active_identity_v2()", "public.get_store_by_slug(text)",
    "public.current_user_has_identity_access(uuid)",
    "public.user_has_identity_access_v2(uuid,uuid)",
    "account_lifecycle_private.account_is_available(uuid)",
    "profile_location_private.require_account(uuid)",
    "profile_location_private.lock_owner(uuid,uuid)",
    "provider_controls_private.require_actor(uuid)",
    "provider_controls_private.validate_target(text,text)",
    "provider_controls_private.is_own_provider(uuid,uuid,uuid)",
    "provider_controls_private.resolve_target(uuid,text,text)",
    "provider_controls_private.lock_target(uuid,text,text)",
))
RELATIONS = {
    "public.store_follows": None,
    "public.profiles": {"id", "active_identity_id"},
    "public.identities": {"id", "type", "user_id", "business_account_id", "status"},
    "public.identity_profiles": {"identity_id", "created_by_user_id", "slug"},
    "public.business_accounts": {"id", "owner_user_id", "status"},
    "public.business_members": {"business_account_id", "user_id", "status", "role"},
    "public.user_blocks": {"blocker_id", "blocked_id"},
    "account_lifecycle_private.account_states": {"account_user_id", "state", "revision"},
    "auth.users": {"id", "deleted_at", "banned_until", "created_at"},
    "public.admin_users": {"user_id", "is_active"},
}
SCHEMAS = {"public", "auth", "account_lifecycle_private", "profile_location_private",
           "provider_controls_private"}
BASE_ROLES = {"anon", "authenticated", "service_role", "postgres",
              "selqiro_listing_contact_writer_v1"}
DEPENDENCY_LIMIT = ("Direct pg_depend entries only; PL/pgSQL and quoted SQL bodies "
                    "may contain untracked references.")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "CATALOG_DUPLICATE_KEY")
        result[key] = value
    return result


def invalid_number(_):
    raise Stop("CATALOG_NUMBER_INVALID")


def names(rows, key):
    require(type(rows) is list, "CATALOG_COLLECTION_INVALID")
    result = {row[key] for row in rows}
    require(len(result) == len(rows), "CATALOG_DUPLICATE_OBJECT")
    return result


def check_effective(rows, roles, object_exists=True):
    require(names(rows, "role") == set(roles), "CATALOG_ROLES_NOT_CONFIRMED")
    for row in rows:
        present = roles[row["role"]]
        if "role_exists" in row:
            require(row["role_exists"] == present, "CATALOG_ROLES_NOT_CONFIRMED")
        facts = [value for key, value in row.items() if key not in ("role", "role_exists")]
        require(all(type(value) is bool for value in facts) if present and object_exists
                else all(value is None for value in facts), "CATALOG_PRIVILEGE_NOT_CONFIRMED")


def check_function(row, roles):
    require(row["exists"] == (row["oid"] is not None), "CATALOG_EXISTENCE_NOT_CONFIRMED")
    require(all(item.startswith("search_path=") for item in row["search_path"])
            and (not row["search_path"] or row["config_sha256"] is not None),
            "CATALOG_CONFIGURATION_NOT_CONFIRMED")
    check_effective(row["effective"], roles, row["exists"])
    if not row["exists"]:
        require(all(row[key] is None for key in ("owner", "kind", "language", "result",
                    "security_definer", "volatility", "definition", "definition_sha256",
                    "definition_bytes", "config_sha256")) and not row["acl"]
                and not row["search_path"] and not row["definition_overflow"]
                and not row["acl_overflow"],
                "CATALOG_MISSING_OBJECT_INVALID")
        require(all(e["execute"] is None and e["schema_usage"] is None
                    for e in row["effective"]), "CATALOG_MISSING_OBJECT_INVALID")
        return
    require(all(type(row[key]) is str and row[key] for key in ("owner", "language"))
            and type(row["security_definer"]) is bool and row["volatility"] in ("i", "s", "v")
            and row["kind"] in ("f", "p", "a", "w"), "CATALOG_OBJECT_METADATA_INVALID")
    require(row["result"] is None if row["kind"] == "p"
            else type(row["result"]) is str and bool(row["result"]), "CATALOG_OBJECT_METADATA_INVALID")
    if row["kind"] not in ("f", "p"):
        require(all(row[key] is None for key in ("definition", "definition_bytes", "definition_sha256"))
                and not row["definition_overflow"], "CATALOG_DEFINITION_NOT_CONFIRMED")
    elif row["definition_overflow"]:
        require(row["definition"] is None and type(row["definition_bytes"]) is int
                and row["definition_bytes"] > 16384
                and row["definition_sha256"] is not None, "CATALOG_DEFINITION_NOT_CONFIRMED")
    elif row["kind"] in ("f", "p"):
        require(type(row["definition"]) is str, "CATALOG_DEFINITION_NOT_CONFIRMED")
        raw = row["definition"].encode("utf-8")
        require(len(raw) <= 16384 and len(raw) == row["definition_bytes"]
                and hashlib.sha256(raw).hexdigest() == row["definition_sha256"],
                "CATALOG_DEFINITION_NOT_CONFIRMED")


def check_role_coverage(result, role_names):
    required = set(BASE_ROLES)
    for row in result["functions"] + result["relations"] + result["schemas"]:
        if row["owner"] is not None:
            required.add(row["owner"])
        required.update(entry["grantee"] for entry in row["acl"] if entry["grantee"] != "PUBLIC")
        for column in row.get("columns", []):
            required.update(entry["grantee"] for entry in column["acl"] if entry["grantee"] != "PUBLIC")
    require(result["roles_overflow"] or required <= role_names, "CATALOG_ROLE_COVERAGE_INVALID")


def check_relation_metadata(row):
    if row["exists"]:
        require(type(row["owner"]) is str and row["owner"] and type(row["kind"]) is str
                and row["kind"] and type(row["rls"]) is bool and type(row["force_rls"]) is bool,
                "CATALOG_OBJECT_METADATA_INVALID")
    else:
        require(all(row[key] is None for key in ("owner", "kind", "rls", "force_rls"))
                and all(row[key] == [] for key in ("columns", "acl", "keys", "unique_indexes"))
                and not any(value is True for key, value in row.items() if key.endswith("_overflow")),
                "CATALOG_MISSING_OBJECT_INVALID")


def parse_catalog(raw, nonce):
    require(type(raw) is bytes and 0 < len(raw) <= 1200000, "CATALOG_RESPONSE_BOUND")
    require(type(nonce) is str and re.fullmatch("[0-9a-f]{32}", nonce), "CATALOG_NONCE_INVALID")
    try:
        rows = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_object,
                          parse_constant=invalid_number)
    except (ValueError, UnicodeError, RecursionError):
        raise Stop("CATALOG_RESPONSE_NOT_JSON") from None
    require(type(rows) is list and len(rows) == 1 and type(rows[0]) is dict
            and set(rows[0]) == {"result"} and type(rows[0]["result"]) is dict,
            "CATALOG_ENVELOPE_NOT_CONFIRMED")
    result = rows[0]["result"]
    validate(result, OVERFLOW if result.get("output_overflow") is True else FULL)
    require(result["format"] == FORMAT and result["run_nonce"] == nonce,
            "CATALOG_RUN_NOT_CONFIRMED")
    require(result["context"]["transaction_read_only"] == "on",
            "CATALOG_READ_ONLY_NOT_CONFIRMED")
    require(re.fullmatch("[0-9]{6,8}", result["context"]["server_version_num"]),
            "CATALOG_SERVER_VERSION_INVALID")
    if result["output_overflow"]:
        require(result["observed_bytes"] > 900000, "CATALOG_OVERFLOW_INVALID")
        return result
    require(names(result["functions"], "signature") == FUNCTIONS
            and names(result["relations"], "name") == set(RELATIONS)
            and names(result["schemas"], "name") == SCHEMAS, "CATALOG_SCOPE_NOT_CONFIRMED")
    role_names = names(result["roles"], "name")
    require(result["roles_overflow"] or BASE_ROLES <= role_names, "CATALOG_SCOPE_NOT_CONFIRMED")
    roles = {row["name"]: row["exists"] for row in result["roles"]}
    check_role_coverage(result, role_names)
    for row in result["roles"]:
        facts = [row[key] for key in ("superuser", "bypass_rls", "inherit", "login")]
        require(all(type(value) is bool for value in facts) if row["exists"]
                else all(value is None for value in facts), "CATALOG_OBJECT_METADATA_INVALID")
    for row in result["functions"]:
        check_function(row, roles)
    for row in result["schemas"]:
        check_effective(row["effective"], roles, row["exists"])
        require(bool(row["owner"]) if row["exists"] else row["owner"] is None
                and row["acl"] == [] and not row["acl_overflow"], "CATALOG_OBJECT_METADATA_INVALID")
    for row in result["relations"]:
        require(row["exists"] == (row["oid"] is not None), "CATALOG_EXISTENCE_NOT_CONFIRMED")
        check_relation_metadata(row)
        columns = names(row["columns"], "name")
        missing = set(row["missing_columns"])
        require(len(missing) == len(row["missing_columns"]) and not (columns & missing),
                "CATALOG_COLUMNS_NOT_CONFIRMED")
        selected = RELATIONS[row["name"]]
        if selected is not None:
            require(columns | missing == selected, "CATALOG_COLUMNS_NOT_CONFIRMED")
        else:
            require(not missing, "CATALOG_COLUMNS_NOT_CONFIRMED")
            check_effective(row["effective"], roles, row["exists"])
        for column in row["columns"]:
            if selected is None:
                check_effective(column["effective"], roles)
            else:
                require(column["effective"] is None, "CATALOG_SCOPE_NOT_CONFIRMED")
        if selected is not None:
            require(row["effective"] is None, "CATALOG_SCOPE_NOT_CONFIRMED")
    require(result["dependencies_limit"] == DEPENDENCY_LIMIT, "CATALOG_SCOPE_NOT_CONFIRMED")
    allowed_names = {signature.split("(", 1)[0] for signature in FUNCTIONS}
    for signature in result["unexpected_overloads"]:
        require(signature.split("(", 1)[0] in allowed_names and signature not in FUNCTIONS,
                "CATALOG_SCOPE_NOT_CONFIRMED")
    return result


def summarize_catalog(catalog):
    """Complete describes this bounded inventory, never secure/repair acceptance."""
    overflow_paths = []

    def walk(value, path):
        if type(value) is dict:
            for key, child in value.items():
                if key.endswith("_overflow") and child is True:
                    overflow_paths.append(path + "." + key)
                walk(child, path + "." + key)
        elif type(value) is list:
            for index, child in enumerate(value):
                walk(child, path + "[" + str(index) + "]")

    walk(catalog, "catalog")
    missing = []
    for group, key in (("functions", "signature"), ("relations", "name"),
                       ("schemas", "name"), ("roles", "name")):
        missing.extend(group + ":" + row[key] for row in catalog.get(group, []) if not row["exists"])
    for relation in catalog.get("relations", []):
        missing.extend("column:" + relation["name"] + "." + name
                       for name in relation["missing_columns"])
    overloads = catalog.get("unexpected_overloads", [])
    uninspectable = [row["signature"] for row in catalog.get("functions", [])
                     if row["exists"] and row["kind"] not in ("f", "p")]
    return {
        "complete": not overflow_paths and not missing and not overloads and not uninspectable,
        "missing_objects": sorted(missing), "overflow_paths": overflow_paths,
        "unexpected_overloads": overloads,
        "uninspectable_function_kinds": uninspectable,
        "limitations": [
            "Named catalog scope only; no application rows, follows or account contents were read.",
            DEPENDENCY_LIMIT,
            "No write, revocation, V2 follow integration or production acceptance is established.",
            "Missing objects and exceeded bounds require review; they are not empty successful results.",
        ],
    }
