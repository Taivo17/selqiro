#!/usr/bin/env python3
"""Build the reviewed read-only artifact; never run it or contact a service."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import zipfile

NAME = "selqiro-jalgimise-kontroll-20261212"
BASELINE = "1dacd60d804ad59947a2abb4ccc723617a03bd96"


def build(output):
    source = Path(__file__).resolve().parent
    repo = source.parents[2]
    query = repo / "supabase/releases/legacy-following-audit-v1"
    files = {path.name: path.read_bytes() for path in source.glob("*.py")
             if path.name not in ("bootstrap.py", "package.py")}
    for name in ("cli-pin.json", "reused-helpers.json", "README.txt"):
        files[name] = (source / name).read_bytes()
    for name in ("catalog-query.sql", "format-contract.json"):
        files[name] = (query / name).read_bytes()
    manifest = {
        "format": "selqiro-follow-catalog-package-20261212-v1", "baseline": BASELINE,
        "files": {name: {"bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()}
                  for name, raw in sorted(files.items())},
    }
    manifest_raw = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    digest = hashlib.sha256(manifest_raw).hexdigest()
    entry = (source / "bootstrap.py").read_bytes()
    if entry.count(b"@MANIFEST_SHA256@") != 1:
        raise ValueError("ENTRY_SEAL_PLACEHOLDER_INVALID")
    files["loe_seis.py"] = entry.replace(b"@MANIFEST_SHA256@", digest.encode("ascii"))
    files["manifest.json"] = manifest_raw
    output = Path(output).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("xb") as stream:
        with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for name, raw in sorted(files.items()):
                item = zipfile.ZipInfo(NAME + "/" + name, (2026, 12, 12, 0, 0, 0))
                item.compress_type = zipfile.ZIP_DEFLATED
                item.external_attr = (0o100644 << 16)
                archive.writestr(item, raw)
    return {"file": str(output), "bytes": output.stat().st_size,
            "sha256": hashlib.sha256(output.read_bytes()).hexdigest(),
            "manifest_sha256": digest,
            "entry_sha256": hashlib.sha256(files["loe_seis.py"]).hexdigest(),
            "payload_files": len(manifest["files"]), "total_files": len(files)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    print(json.dumps(build(args.output), indent=2))
