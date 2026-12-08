import argparse
import random
from PIL import Image
from .pipeline import ROOT


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=300)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    sources = sorted((ROOT / "dataset" / "source").glob("*.png"))
    if len(sources) < args.count:
        raise ValueError("Simpan PNG DIV2K master di dataset/source terlebih dahulu")
    target = ROOT / "dataset" / "reference"
    target.mkdir(parents=True, exist_ok=True)
    for source in random.Random(args.seed).sample(sources, args.count):
        with Image.open(source) as image:
            image.convert("RGB").save(target / (source.stem + ".jpg"), quality=95, subsampling=2)
    print("Referensi JPEG dibuat; kirim melalui WhatsApp lalu bangun manifest.")


if __name__ == "__main__":
    run()
