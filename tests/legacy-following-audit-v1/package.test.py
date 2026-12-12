"""Package boundaries: sealed bytes, no service call on help/error, portable syntax."""
import ast
import contextlib
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import types
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "scripts/diagnostics/legacy_following"


def load(name, source):
    module = types.ModuleType(name)
    module.__file__ = str(source)
    exec(compile(source.read_bytes(), str(source), "exec"), module.__dict__)
    return module


BUILDER = load("package_builder", SOURCE / "package.py")


class PackageTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="selqiro-follow-package-test-")
        self.base = Path(self.temporary.name)
        self.receipt = BUILDER.build(self.base / "diagnostic.zip")
        with zipfile.ZipFile(self.receipt["file"]) as archive:
            archive.extractall(self.base)
        self.package = self.base / BUILDER.NAME
        self.boot = load("sealed_bootstrap", self.package / "loe_seis.py")

    def tearDown(self):
        for name in self.boot.MODULES:
            sys.modules.pop("selqiro_follow_catalog_" + name, None)
        self.temporary.cleanup()

    def verified(self):
        return self.boot.verify_package(self.package, self.boot.EXPECTED_MANIFEST_SHA256)

    def test_exact_package_roundtrip_and_contract_scope(self):
        files = self.verified()
        self.assertEqual(len(files), 16)
        self.assertEqual(self.receipt["payload_files"], 15)
        self.assertEqual(self.receipt["total_files"], 17)
        self.assertEqual(self.boot.EXPECTED_MANIFEST_SHA256, self.receipt["manifest_sha256"])
        contract = json.loads(files["format-contract.json"])
        self.assertEqual(hashlib.sha256(files["catalog-query.sql"]).hexdigest(), contract["query_sha256"])
        self.assertEqual(contract["limits"]["runner_stdout_bytes"], 1200000)
        self.boot.load_modules(self.package, files)
        parser = sys.modules["selqiro_follow_catalog_parser"]
        self.assertEqual(set(contract["function_signatures"]), parser.FUNCTIONS)
        self.assertEqual(set(contract["relations"]), set(parser.RELATIONS))

    def test_tampered_helper_or_manifest_is_rejected(self):
        helper = self.package / "support.py"
        original = helper.read_bytes()
        helper.write_bytes(original + b"\nraise Exception('UNTRUSTED')\n")
        with self.assertRaises(self.boot.PackageError):
            self.verified()
        helper.write_bytes(original)
        manifest = self.package / "manifest.json"
        manifest.write_bytes(manifest.read_bytes() + b" ")
        with self.assertRaises(self.boot.PackageError):
            self.verified()

    def test_symlink_cannot_substitute_a_sealed_module(self):
        module = self.package / "support.py"
        original = self.base / "original-support.py"
        module.rename(original)
        module.symlink_to(original)
        with self.assertRaises(self.boot.PackageError):
            self.verified()

    def test_loaded_modules_come_from_verified_bytes_not_later_disk_content(self):
        files = self.verified()
        (self.package / "workflow.py").write_text("raise RuntimeError('UNTRUSTED_CODE_EXECUTED')")
        workflow = self.boot.load_modules(self.package, files)
        support = sys.modules["selqiro_follow_catalog_support"]

        def absent_platform():
            raise support.Stop("SYNTHETIC_PLATFORM_STOP")

        workflow.inspect_platform = absent_platform
        stdout = io.StringIO()
        with contextlib.redirect_stdout(stdout):
            result = workflow.run(self.package, files)
        self.assertEqual(result, 1)
        self.assertIn("STOP: SYNTHETIC_PLATFORM_STOP", stdout.getvalue())
        self.assertNotIn("UNTRUSTED", stdout.getvalue())

    def test_help_and_publish_argument_never_load_package(self):
        (self.package / "manifest.json").unlink()
        for flag, expected in (("--help", 0), ("--publish", 2)):
            result = subprocess.run([sys.executable, "-I", "-B", str(self.package / "loe_seis.py"), flag],
                                    capture_output=True, timeout=5, check=False)
            self.assertEqual(result.returncode, expected)
            self.assertNotIn(b"PACKAGE_NOT_CONFIRMED", result.stdout)
            self.assertEqual(result.stderr, b"")

    def test_no_isolation_mode_stops_before_package_or_environment(self):
        result = subprocess.run([sys.executable, "-B", str(self.package / "loe_seis.py")],
                                capture_output=True, timeout=5, check=False)
        self.assertEqual(result.returncode, 2)
        self.assertIn(b"PYTHON_ISOLATED_MODE_REQUIRED", result.stdout)

    def test_packaged_python_accepts_python_3_9_grammar(self):
        for path in self.package.glob("*.py"):
            with self.subTest(path=path.name):
                ast.parse(path.read_text(), filename=path.name, feature_version=(3, 9))

    def test_existing_process_helpers_match_recorded_source_after_namespace_change(self):
        provenance = json.loads((SOURCE / "reused-helpers.json").read_bytes())
        for name, original_hash in provenance["original_file_sha256"].items():
            raw = (SOURCE / name).read_bytes().replace(b"selqiro_follow_catalog_", b"selqiro_discovery_config_")
            self.assertEqual(hashlib.sha256(raw).hexdigest(), original_hash, name)


if __name__ == "__main__":
    unittest.main()
