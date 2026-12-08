"""Create and persist group-only source partitions without training."""
import argparse
import json
import numpy as np
from sklearn.model_selection import GroupShuffleSplit
from .pipeline import ROOT, validate


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument('--mode', choices=['real', 'simulated'], default='real')
    args = parser.parse_args()
    rows = validate(mode=args.mode)
    groups = np.array([r['source_id'] for r in rows])
    first, test = next(GroupShuffleSplit(test_size=.2, random_state=42).split(groups, groups=groups))
    train, val = next(GroupShuffleSplit(test_size=.25, random_state=42).split(groups[first], groups=groups[first]))
    result = {'train': sorted(set(groups[first[train]])), 'validation': sorted(set(groups[first[val]])), 'test': sorted(set(groups[test]))}
    assert not (set(result['train']) & set(result['test']))
    path = ROOT / 'data' / 'splits' / args.mode
    path.mkdir(parents=True, exist_ok=True)
    (path/'groups.json').write_text(json.dumps(result, indent=2))


if __name__ == '__main__':
    run()
