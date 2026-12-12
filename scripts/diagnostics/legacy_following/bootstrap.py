#!/usr/bin/env python3
"""Package entry template: seal verified bytes before importing any helper."""
import hashlib
import json
import os
from pathlib import Path
import stat
import sys
import types

EXPECTED_MANIFEST_SHA256 = "@MANIFEST_SHA256@"
MODULES = (
    "support", "reporting", "process_snapshot", "process_cleanup", "error_summary",
    "transport", "parser_contract", "parser", "environment", "workflow",
)
PAYLOAD = {name + ".py" for name in MODULES} | {
    "cli-pin.json", "catalog-query.sql", "README.txt", "reused-helpers.json",
    "format-contract.json",
}
BASELINE = "1dacd60d804ad59947a2abb4ccc723617a03bd96"


class PackageError(Exception):
    pass


def need(condition):
    if not condition:
        raise PackageError()


def read_regular(path, maximum):
    before = path.lstat()
    need(stat.S_ISREG(before.st_mode) and before.st_uid == os.getuid()
         and not before.st_mode & 0o022 and before.st_size <= maximum)
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    try:
        info = os.fstat(fd)
        need((before.st_dev, before.st_ino, before.st_size)
             == (info.st_dev, info.st_ino, info.st_size))
        with os.fdopen(fd, "rb", closefd=False) as stream:
            data = stream.read(maximum + 1)
        need(len(data) == info.st_size and len(data) <= maximum)
        return data
    finally:
        os.close(fd)


def unique(pairs):
    result = {}
    for key, value in pairs:
        need(key not in result)
        result[key] = value
    return result


def verify_package(root, expected_digest):
    directory = root.lstat()
    need(stat.S_ISDIR(directory.st_mode) and directory.st_uid == os.getuid()
         and not directory.st_mode & 0o022)
    manifest_raw = read_regular(root / "manifest.json", 32768)
    need(hashlib.sha256(manifest_raw).hexdigest() == expected_digest)
    manifest = json.loads(manifest_raw.decode("utf-8"), object_pairs_hook=unique)
    need(type(manifest) is dict and set(manifest) == {"format", "baseline", "files"}
         and manifest["format"] == "selqiro-follow-catalog-package-20261212-v1"
         and manifest["baseline"] == BASELINE and type(manifest["files"]) is dict
         and set(manifest["files"]) == PAYLOAD)
    contents = {"manifest.json": manifest_raw}
    for name in sorted(PAYLOAD):
        pin = manifest["files"][name]
        need(type(pin) is dict and set(pin) == {"bytes", "sha256"}
             and type(pin["bytes"]) is int and 0 < pin["bytes"] <= 250000)
        raw = read_regular(root / name, pin["bytes"])
        need(len(raw) == pin["bytes"] and hashlib.sha256(raw).hexdigest() == pin["sha256"])
        contents[name] = raw
    return contents


def load_modules(root, contents):
    for name in MODULES:
        qualified = "selqiro_follow_catalog_" + name
        need(qualified not in sys.modules)
        module = types.ModuleType(qualified)
        module.__file__ = str(root / (name + ".py"))
        sys.modules[qualified] = module
        exec(compile(contents[name + ".py"], module.__file__, "exec"), module.__dict__)
    return sys.modules["selqiro_follow_catalog_workflow"]


def main():
    if sys.argv[1:] == ["--help"]:
        print("Selqiro jälgimise kontroll — üks ainult lugemise kataloogipäring.")
        print("Käivita: python3 -I -B loe_seis.py")
        print("Paigaldust, avaldamist ega korduspäringut see käsk ei tee.")
        return 0
    if sys.argv[1:]:
        print("STOP: ARGUMENTS_NOT_ALLOWED", flush=True)
        return 2
    if sys.version_info < (3, 9) or not sys.flags.isolated or not sys.dont_write_bytecode:
        print("STOP: PYTHON_ISOLATED_MODE_REQUIRED", flush=True)
        return 2
    try:
        root = Path(__file__).absolute().parent
        contents = verify_package(root, EXPECTED_MANIFEST_SHA256)
        workflow = load_modules(root, contents)
    except Exception:
        print("STOP: PACKAGE_NOT_CONFIRMED", flush=True)
        print("Kontrollpäringut ei käivitatud. Saada ülal olev STOP-rida.", flush=True)
        return 2
    return workflow.run(root, contents)


if __name__ == "__main__":
    raise SystemExit(main())
