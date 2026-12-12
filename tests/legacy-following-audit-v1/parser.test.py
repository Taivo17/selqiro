"""Adversarial response checks using real, synthetic PostgreSQL catalog captures."""
import json
from pathlib import Path
import sys
import types
import unittest

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SOURCE = ROOT / "scripts/diagnostics/legacy_following"
for name in ("support", "parser_contract", "parser"):
    full = "selqiro_follow_catalog_" + name
    module = types.ModuleType(full)
    module.__file__ = str(SOURCE / (name + ".py"))
    sys.modules[full] = module
    exec(compile(Path(module.__file__).read_bytes(), module.__file__, "exec"), module.__dict__)
PARSER = sys.modules["selqiro_follow_catalog_parser"]
Stop = sys.modules["selqiro_follow_catalog_support"].Stop
NONCE = "a" * 32


class CatalogParserTests(unittest.TestCase):
    def setUp(self):
        self.envelope = json.loads((HERE / "fixtures/complete.json").read_text())
        self.catalog = self.envelope[0]["result"]

    def parse(self, value=None, nonce=NONCE):
        return PARSER.parse_catalog(json.dumps(value if value is not None else self.envelope,
                                               ensure_ascii=False).encode(), nonce)

    def test_real_pg_catalog_is_complete_only_within_its_named_scope(self):
        data = self.parse()
        self.assertTrue(PARSER.summarize_catalog(data)["complete"])
        self.assertEqual(len(data["functions"]), 25)
        self.assertEqual(len(data["relations"]), 10)
        self.assertTrue(any("No write" in x for x in PARSER.summarize_catalog(data)["limitations"]))

    def test_empty_catalog_is_preserved_as_missing_not_success(self):
        data = PARSER.parse_catalog((HERE / "fixtures/empty.json").read_bytes(), NONCE)
        summary = PARSER.summarize_catalog(data)
        self.assertFalse(summary["complete"])
        self.assertIn("relations:public.store_follows", summary["missing_objects"])

    def test_aggregate_overflow_has_only_bounded_receipt(self):
        data = PARSER.parse_catalog((HERE / "fixtures/overflow.json").read_bytes(), NONCE)
        self.assertFalse(PARSER.summarize_catalog(data)["complete"])
        self.assertEqual(set(data), {"format", "run_nonce", "context", "output_overflow", "observed_bytes"})

    def test_different_run_and_writable_transaction_are_rejected(self):
        with self.assertRaises(Stop):
            self.parse(nonce="b" * 32)
        self.catalog["context"]["transaction_read_only"] = "off"
        with self.assertRaises(Stop):
            self.parse()

    def test_extra_rows_and_alternative_wrappers_are_rejected(self):
        for value in (self.envelope + self.envelope, self.catalog,
                      {"result": self.catalog}, {"data": self.envelope}):
            with self.subTest(value_type=type(value).__name__), self.assertRaises(Stop):
                self.parse(value)

    def test_unexpected_application_data_is_not_exported(self):
        self.catalog["relations"][0]["rows"] = [{"email": "synthetic-private@example.invalid"}]
        with self.assertRaises(Stop):
            self.parse()

    def test_omitted_named_function_is_not_empty_evidence(self):
        self.catalog["functions"].pop()
        with self.assertRaises(Stop):
            self.parse()

    def test_duplicate_keys_and_invalid_numbers_are_rejected(self):
        for raw in (b'[{"result":{},"result":{}}]', b'[{"result":NaN}]', b'[{"result":Infinity}]'):
            with self.subTest(raw=raw), self.assertRaises(Stop):
                PARSER.parse_catalog(raw, NONCE)

    def test_changed_function_body_requires_matching_server_hash(self):
        self.catalog["functions"][0]["definition"] += " -- changed"
        with self.assertRaises(Stop):
            self.parse()

    def test_true_overflow_is_partial_and_false_overflow_is_rejected(self):
        row = self.catalog["functions"][0]
        row.update(definition=None, definition_overflow=True, definition_bytes=16385)
        self.assertFalse(PARSER.summarize_catalog(self.parse())["complete"])
        row["definition_bytes"] = 1
        with self.assertRaises(Stop):
            self.parse()

    def test_unknown_overload_is_metadata_only_and_partial(self):
        self.catalog["unexpected_overloads"] = ["public.toggle_store_follow_identity(text)"]
        self.assertFalse(PARSER.summarize_catalog(self.parse())["complete"])
        self.catalog["unexpected_overloads"] = ["auth.unrelated_secret_reader(text)"]
        with self.assertRaises(Stop):
            self.parse()

    def test_null_effective_privilege_for_present_object_is_rejected(self):
        samples = [self.catalog["functions"][0]["effective"][0],
                   self.catalog["schemas"][0]["effective"][0],
                   next(r for r in self.catalog["relations"] if r["name"] == "public.store_follows")["effective"][0]]
        for row in samples:
            key = next(k for k in row if k not in ("role", "role_exists"))
            original = row[key]
            row[key] = None
            with self.subTest(privilege=key), self.assertRaises(Stop):
                self.parse()
            row[key] = original

    def test_collection_bound_and_boolean_integer_confusion_are_rejected(self):
        self.catalog["dependencies"] = self.catalog["dependencies"][:1] * 257
        with self.assertRaises(Stop):
            self.parse()
        self.setUp()
        self.catalog["functions"][0]["exists"] = 1
        with self.assertRaises(Stop):
            self.parse()

    def test_fixed_non_follow_column_scope_cannot_widen(self):
        relation = next(row for row in self.catalog["relations"] if row["name"] == "auth.users")
        relation["columns"][0]["name"] = "email"
        with self.assertRaises(Stop):
            self.parse()

    def test_collection_truncation_is_reported_as_partial(self):
        self.catalog["store_follows"]["policies_overflow"] = True
        self.assertIn("catalog.store_follows.policies_overflow",
                      PARSER.summarize_catalog(self.parse())["overflow_paths"])

    def test_present_object_metadata_cannot_be_null(self):
        groups = (("functions", ("owner", "language", "security_definer", "volatility")),
                  ("relations", ("owner", "rls", "force_rls")),
                  ("roles", ("superuser", "bypass_rls", "inherit", "login")))
        for group, keys in groups:
            for key in keys:
                self.setUp()
                self.catalog[group][0][key] = None
                with self.subTest(group=group, key=key), self.assertRaises(Stop):
                    self.parse()

    def test_missing_dynamic_acl_grantee_cannot_be_called_complete(self):
        removed = "inherited_follow_reader"
        self.catalog["roles"] = [r for r in self.catalog["roles"] if r["name"] != removed]

        def drop_effective(value):
            if isinstance(value, dict):
                if isinstance(value.get("effective"), list):
                    value["effective"] = [r for r in value["effective"] if r["role"] != removed]
                for child in value.values():
                    drop_effective(child)
            elif isinstance(value, list):
                for child in value:
                    drop_effective(child)

        drop_effective(self.catalog)
        with self.assertRaises(Stop):
            self.parse()

    def test_named_function_kind_without_a_body_is_partial(self):
        self.catalog["functions"][0].update(kind="w", definition=None, definition_bytes=None,
                                               definition_sha256=None, definition_overflow=False)
        summary = PARSER.summarize_catalog(self.parse())
        self.assertFalse(summary["complete"])
        self.assertEqual(len(summary["uninspectable_function_kinds"]), 1)

    def test_procedure_result_is_nullable_but_function_result_is_not(self):
        self.catalog["functions"][0].update(kind="p", result=None)
        self.parse()
        self.catalog["functions"][0]["kind"] = "f"
        with self.assertRaises(Stop):
            self.parse()

    def test_function_configuration_cannot_lose_its_catalog_hash(self):
        row = self.catalog["functions"][0]
        self.assertTrue(row["search_path"])
        row["config_sha256"] = None
        with self.assertRaises(Stop):
            self.parse()

    def test_missing_relation_cannot_contain_column_metadata(self):
        empty = json.loads((HERE / "fixtures/empty.json").read_bytes())
        empty[0]["result"]["relations"][0]["columns"] = self.catalog["relations"][0]["columns"]
        with self.assertRaises(Stop):
            self.parse(empty)


if __name__ == "__main__":
    unittest.main()
