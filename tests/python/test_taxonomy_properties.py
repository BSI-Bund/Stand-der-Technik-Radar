"""Public mapping files are the only source of radar assignments."""

import json
import subprocess
from pathlib import Path

import pytest
from _common import ROOT
from build_taxonomy_map import build


def mapping_fixture(root: Path) -> Path:
    raw = subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            "import {catalogFiles,mappingPath} from './tests/libraryFixtures.ts';console.log(JSON.stringify(catalogFiles()[mappingPath]))",
        ],
        cwd=ROOT,
        encoding="utf-8",
    )
    doc = json.loads(raw)
    folder = root / "documentation/taxonomy_mappings"
    folder.mkdir(parents=True)
    file = folder / (doc["artifact"]["document-ids"][0]["identifier"] + ".taxonomy.json")
    file.write_text(raw, encoding="utf-8")
    return file


def test_separate_mapping_without_oscal(tmp_path):
    mapping_fixture(tmp_path)
    result = build(tmp_path)
    assert [row["item_type"] for row in result["mappings"]] == ["artifact", "group"]
    assert result["stats"]["sources"][0]["mapped"] == 2
    assert result["hierarchy"]["counts"]["total"] == 2


def test_missing_folder_never_imports_controls(tmp_path):
    (tmp_path / "control_layer").mkdir()
    (tmp_path / "control_layer/catalog.json").write_text('{"catalog":{"controls":[{}]}}')
    with pytest.raises(ValueError):
        build(tmp_path)


@pytest.mark.parametrize(
    "failure", ["control", "duplicate", "unknown_path", "missing_root", "wrong_id"]
)
def test_invalid_mapping_stops_publication(tmp_path, failure):
    file = mapping_fixture(tmp_path)
    doc = json.loads(file.read_text())
    rows = doc["mappings"]
    if failure == "control":
        rows[1]["type"] = "control"
    elif failure == "duplicate":
        rows.append(rows[1])
    elif failure == "unknown_path":
        rows[0]["paths"][0]["Taxonomy-L2"] = "Unknown"
    elif failure == "missing_root":
        rows.pop(0)
    else:
        doc["artifact"]["document-ids"][0]["identifier"] = "other"
    file.write_text(json.dumps(doc))
    with pytest.raises(subprocess.CalledProcessError):
        build(tmp_path)


def test_unmapped_targets_have_no_inherited_paths(tmp_path):
    file = mapping_fixture(tmp_path)
    doc = json.loads(file.read_text())
    doc["mappings"][0].update(status="unmapped", paths=[])
    file.write_text(json.dumps(doc))
    result = build(tmp_path)
    assert result["stats"]["sources"][0]["without_taxonomy"] == 1
    assert [m["item_type"] for m in result["mappings"]] == ["group"]
