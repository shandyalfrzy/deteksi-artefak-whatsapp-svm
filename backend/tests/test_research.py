import sys
from pathlib import Path
import json
import pytest
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from research.scripts.pipeline import ROOT, validate


def test_simulation_manifest_and_split_integrity():
    if not (ROOT/'dataset/simulated/manifest.csv').exists():
        pytest.skip('Generate simulation first')
    rows = validate(mode='simulated')
    assert all(r['collection_method'] == 'simulation' for r in rows)
    path = ROOT/'data/splits/simulated/groups.json'
    if not path.exists():
        pytest.skip('Run training first')
    split = json.loads(path.read_text())
    assert not set(split['train']) & set(split['test'])
    assert not set(split['train']) & set(split['validation'])
    assert not set(split['test']) & set(split['validation'])
    assert set.union(*(set(v) for v in split.values())) == {r['source_id'] for r in rows}
