import csv
import hashlib
from datetime import date
from PIL import Image
from .pipeline import ROOT


def run():
    rows = []
    for label, folder in [(0, "reference"), (1, "whatsapp")]:
        for path in sorted((ROOT / "dataset" / folder).glob("*.jpg")):
            content = path.read_bytes()
            with Image.open(path) as image:
                rows.append(dict(pair_id=path.stem, source_id=path.stem, image_path=path.relative_to(ROOT).as_posix(), label=label,
                                 class_name=folder, width=image.width, height=image.height, file_size=len(content),
                                 sha256=hashlib.sha256(content).hexdigest(), collection_method="reference_jpeg" if label == 0 else "whatsapp_standard",
                                 whatsapp_version="FILL_IN", device="FILL_IN", collection_date="FILL_IN"))
    if not rows:
        raise ValueError("Tidak ada gambar untuk manifest")
    with (ROOT / "dataset" / "manifest.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0])); writer.writeheader(); writer.writerows(rows)
    print("Isi FILL_IN sesuai catatan pengumpulan sebelum pelatihan.")


if __name__ == "__main__":
    run()
