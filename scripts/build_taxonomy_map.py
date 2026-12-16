"""Generate the bundled radar exclusively from published taxonomy mappings."""

import argparse
import datetime as dt
import hashlib
import json
import subprocess
from pathlib import Path

from _common import ROOT, dump_json, load_json
from oscal_items import DEFAULT_REPO_ROOT


def build(repo_root: Path) -> dict:
    if not (repo_root / "documentation/taxonomy_mappings").is_dir():
        raise ValueError(
            "Keine separaten Taxonomie-Zuordnungen veröffentlicht. Rückfallstand bleibt erhalten."
        )
    revision = "main"
    date = dt.datetime.now(dt.UTC).isoformat()
    if (repo_root / ".git").exists():
        revision, date = (
            subprocess.check_output(
                ["git", "-C", str(repo_root), "show", "-s", "--format=%H %cI", "HEAD"], text=True
            )
            .strip()
            .split()
        )
    raw = subprocess.check_output(
        ["node", str(ROOT / "scripts/import-taxonomy.mjs"), str(repo_root), revision, date],
        encoding="utf-8",
    )
    return json.loads(raw)


def publish(report: dict) -> dict:
    dump_json(ROOT / "data/build/taxonomy-map.json", report)
    data = {
        key: report[key]
        for key in ("schema_version", "generated_at", "hierarchy", "views", "mappings")
    }
    data["stats"] = {k: v for k, v in report["stats"].items() if k.startswith("mapped_")}
    output = ROOT / "public/generated/taxonomy-map.json"
    dump_json(output, data)
    provenance = ROOT / "docs/data-snapshot.json"
    if provenance.exists():
        info = load_json(provenance)
        info["radar"] = {
            "published_at": data["generated_at"],
            "verified_at": dt.datetime.now(dt.UTC).isoformat(),
            "public_repository_revision": report["source_roots"]["revision"],
        }
        info["files"][output.name] = hashlib.sha256(output.read_bytes()).hexdigest()
        dump_json(provenance, info)
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", type=Path, default=DEFAULT_REPO_ROOT)
    data = publish(build(parser.parse_args().repo_root.resolve()))
    print(f"Radar mit {data['stats']['mapped_total']} Zuordnungen erstellt.")
