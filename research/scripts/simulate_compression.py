"""Generate explicitly synthetic development pairs, never genuine WhatsApp samples."""
import argparse
import csv
import hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from .pipeline import ROOT


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=30)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    rng = np.random.default_rng(args.seed)
    target = ROOT / "dataset" / "simulated"
    target.mkdir(parents=True, exist_ok=True)
    rows = []
    for i in range(args.count):
        size = 128
        yy, xx = np.indices((size, size))
        noise = rng.normal(0, rng.uniform(4, 30), (size, size, 3))
        waves = np.stack([128 + 70*np.sin(xx/rng.uniform(2, 18) + yy/rng.uniform(2, 18) + rng.uniform(0, 6)) for _ in range(3)], axis=-1)
        image = Image.fromarray(np.clip(waves + noise, 0, 255).astype(np.uint8))
        for label, quality in [(0, 95), (1, [35, 50, 65, 75][i % 4])]:
            path = target / f"sim_{i:04d}_{label}.jpg"
            image.save(path, quality=quality, subsampling=2)
            content = path.read_bytes()
            rows.append(dict(pair_id=f"sim_{i:04d}", source_id=f"sim_{i:04d}", image_path=path.relative_to(ROOT).as_posix(), label=label,
                             class_name="synthetic_reference" if label == 0 else "synthetic_jpeg", width=size, height=size,
                             file_size=len(content), sha256=hashlib.sha256(content).hexdigest(), collection_method="simulation",
                             whatsapp_version="not_applicable", device="synthetic_generator", collection_date="not_applicable"))
    with (target / "manifest.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0])); writer.writeheader(); writer.writerows(rows)
    print(f"SIMULATION ONLY: {args.count} synthetic pairs written")


if __name__ == "__main__":
    run()
