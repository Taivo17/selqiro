"""Exact bounded metadata shape; accepts no application rows or extra fields."""
from selqiro_follow_catalog_support import require


def text(limit=256):
    return ("text", limit)


def nullable(spec):
    return ("nullable", spec)


def array(spec, limit):
    return ("array", spec, limit)


BOOL, INTEGER = ("bool",), ("integer",)
NAME, LONG, HASH = text(), text(4096), ("hash",)
NBOOL, NNAME = nullable(BOOL), nullable(NAME)
ACL = {"grantee": NAME, "grantor": NAME, "privilege": text(32), "grantable": BOOL}


def effective(*privileges):
    return {"role": NAME, **{key: NBOOL for key in privileges}}


FUNCTION_EFFECTIVE = {**effective("execute", "schema_usage"), "role_exists": BOOL}
COLUMN_EFFECTIVE = effective("select", "insert", "update", "references")
TABLE_EFFECTIVE = effective("select", "insert", "update", "delete", "truncate",
                            "references", "trigger", "maintain")
KEY = {"name": NAME, "type": text(1), "definition": LONG, "validated": BOOL,
       "definition_overflow": BOOL}
INDEX = {"name": NAME, "definition": LONG, "valid": BOOL, "ready": BOOL,
         "definition_overflow": BOOL}
COLUMN = {
    "name": NAME, "number": INTEGER, "type": LONG, "not_null": BOOL,
    "identity": text(1), "generated": text(1), "default_sha256": nullable(HASH),
    "acl": array(ACL, 16), "acl_overflow": BOOL,
    "effective": nullable(array(COLUMN_EFFECTIVE, 32)),
}
FUNCTION = {
    "signature": LONG, "exists": BOOL, "oid": nullable(("oid",)),
    "kind": nullable(text(1)), "owner": NNAME, "language": NNAME,
    "security_definer": NBOOL, "volatility": nullable(text(1)),
    "result": nullable(LONG), "search_path": array(LONG, 16),
    "config_sha256": nullable(HASH), "definition_bytes": nullable(INTEGER),
    "definition_sha256": nullable(HASH), "definition": nullable(text(16384)),
    "definition_overflow": BOOL, "acl": array(ACL, 32), "acl_overflow": BOOL,
    "effective": array(FUNCTION_EFFECTIVE, 32),
}
RELATION = {
    "name": NAME, "exists": BOOL, "oid": nullable(("oid",)),
    "kind": nullable(text(1)), "owner": NNAME, "rls": NBOOL, "force_rls": NBOOL,
    "missing_columns": array(NAME, 32), "columns": array(COLUMN, 32),
    "columns_overflow": BOOL, "acl": array(ACL, 32), "acl_overflow": BOOL,
    "keys": array(KEY, 16), "keys_overflow": BOOL,
    "unique_indexes": array(INDEX, 16), "unique_indexes_overflow": BOOL,
    "effective": nullable(array(TABLE_EFFECTIVE, 32)),
}
ROLE = {"name": NAME, "exists": BOOL, "superuser": NBOOL, "bypass_rls": NBOOL,
        "inherit": NBOOL, "login": NBOOL}
MEMBERSHIP = {"role": NAME, "member": NAME, "grantor": NAME,
              "admin": BOOL, "inherit": BOOL, "set": BOOL}
SCHEMA = {"name": NAME, "exists": BOOL, "owner": NNAME,
          "acl": array(ACL, 32), "acl_overflow": BOOL,
          "effective": array(effective("usage", "create"), 32)}
POLICY = {"name": NAME, "command": text(1), "permissive": BOOL,
          "roles": array(NAME, 32), "using": nullable(LONG),
          "check": nullable(LONG), "expression_overflow": BOOL}
FOLLOW_DETAILS = {
    "policies": array(POLICY, 32), "policies_overflow": BOOL,
    "constraints": array(KEY, 32), "constraints_overflow": BOOL,
    "indexes": array({**INDEX, "unique": BOOL}, 32), "indexes_overflow": BOOL,
}
TRIGGER = {"relation": NAME, "name": NAME, "function": LONG,
           "enabled": text(1), "definition": LONG, "definition_overflow": BOOL}
DEPENDENCY = {"class": NAME, "object_oid": ("oid",), "sub_id": INTEGER,
              "referenced_class": NAME, "referenced_oid": ("oid",),
              "referenced_sub_id": INTEGER, "type": text(1),
              "object": text(512), "referenced_object": text(512)}
CONTEXT = {"database": NAME, "current_user": NAME, "session_user": NAME,
           "transaction_read_only": text(3), "server_version_num": text(8)}
HEADER = {"format": NAME, "run_nonce": text(32), "context": CONTEXT,
          "output_overflow": BOOL}
FULL = {
    **HEADER, "functions": array(FUNCTION, 25), "relations": array(RELATION, 10),
    "roles": array(ROLE, 32), "roles_overflow": BOOL,
    "memberships": array(MEMBERSHIP, 64), "memberships_overflow": BOOL,
    "schemas": array(SCHEMA, 5), "store_follows": FOLLOW_DETAILS,
    "triggers": array(TRIGGER, 32), "triggers_overflow": BOOL,
    "dependencies": array(DEPENDENCY, 256), "dependencies_overflow": BOOL,
    "dependencies_limit": LONG, "unexpected_overloads": array(LONG, 32),
    "unexpected_overloads_overflow": BOOL,
}
OVERFLOW = {**HEADER, "observed_bytes": INTEGER}


def validate(value, spec):
    """Reject unknown keys/types, oversize collections, and non-finite numbers."""
    if isinstance(spec, dict):
        require(type(value) is dict and value.keys() == spec.keys(),
                "CATALOG_SHAPE_NOT_CONFIRMED")
        for key, child in spec.items():
            validate(value[key], child)
        return
    kind = spec[0]
    if kind == "nullable":
        if value is not None:
            validate(value, spec[1])
    elif kind == "array":
        require(type(value) is list and len(value) <= spec[2], "CATALOG_BOUND_EXCEEDED")
        for item in value:
            validate(item, spec[1])
    elif kind == "text":
        require(type(value) is str and len(value) <= spec[1] and "\0" not in value,
                "CATALOG_TEXT_INVALID")
        # Reject unpaired surrogates instead of failing when the report is saved.
        try:
            value.encode("utf-8")
        except UnicodeError:
            require(False, "CATALOG_TEXT_INVALID")
    elif kind == "bool":
        require(type(value) is bool, "CATALOG_BOOLEAN_INVALID")
    elif kind == "integer":
        require(type(value) is int and 0 <= value <= 2147483647, "CATALOG_NUMBER_INVALID")
    elif kind == "hash":
        require(type(value) is str and len(value) == 64
                and all(c in "0123456789abcdef" for c in value), "CATALOG_HASH_INVALID")
    elif kind == "oid":
        require(type(value) is str and value.isascii() and value.isdigit()
                and 0 < int(value) <= 4294967295, "CATALOG_OID_INVALID")
    else:
        require(False, "CATALOG_VALIDATOR_INVALID")
