"""Read saved held-out evaluation; does not refit or repeatedly tune on test."""
import argparse
import json
from .pipeline import ROOT

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--mode', choices=['real','simulated'], default='real')
    args = parser.parse_args()
    path = ROOT/'outputs'/args.mode/'metrics.json'
    if not path.exists():
        raise SystemExit('Jalankan train_models dahulu untuk menghasilkan evaluasi held-out.')
    print(json.dumps(json.loads(path.read_text()), indent=2))
