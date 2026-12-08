"""Ablation and JPEG controls on held-out source groups using shared extraction."""
import argparse
import csv
import json
from io import BytesIO
import joblib
import numpy as np
from PIL import Image
from sklearn.base import clone
from sklearn.metrics import accuracy_score
from .pipeline import ROOT, validate, extract, decode_image


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["ablation", "robustness"])
    parser.add_argument("--mode", choices=["real", "simulated"], default="real")
    args = parser.parse_args()
    artifact = joblib.load(ROOT / "models" / args.mode / "svm.joblib")
    names = artifact["feature_names"]
    split = json.loads((ROOT / "data" / "splits" / args.mode / "groups.json").read_text())
    records = list(csv.DictReader((ROOT / "data" / "features" / args.mode / "features.csv").open()))
    train = [r for r in records if r["source_id"] in split["train"]]
    test = [r for r in records if r["source_id"] in split["test"]]
    output = {}
    if args.action == "ablation":
        groups = ["glcm", "entropy", "rgb", "dct", "noise"]
        settings = {"all": names, **{g: [n for n in names if n.startswith(g+"_")] for g in groups},
                    **{"without_"+g: [n for n in names if not n.startswith(g+"_")] for g in groups}}
        for label, selected in settings.items():
            model = clone(artifact["model"])
            model.fit([[float(r[n]) for n in selected] for r in train], [int(r["label"]) for r in train])
            pred = model.predict([[float(r[n]) for n in selected] for r in test])
            output[label] = {"test_accuracy": float(accuracy_score([int(r["label"]) for r in test], pred)), "feature_count": len(selected)}
    else:
        rows = [r for r in validate(mode=args.mode) if r["source_id"] in split["test"] and r["label"] == "0"]
        for quality in [30, 50, 70, 90]:
            predictions = []
            for row in rows:
                rgb = decode_image((ROOT / row["image_path"]).read_bytes())
                stream = BytesIO()
                Image.fromarray(rgb).save(stream, format="JPEG", quality=quality)
                features = extract(decode_image(stream.getvalue()))
                predictions.append(int(artifact["model"].predict([[features[n] for n in names]])[0]))
            output[str(quality)] = {"samples": len(predictions), "positive_rate_on_non_whatsapp_jpeg": float(np.mean(predictions))}
    target = ROOT / "outputs" / args.mode / f"{args.action}.json"
    target.write_text(json.dumps({"mode": args.mode, "protocol": "fixed SVM hyperparameters; held-out source groups", "results": output}, indent=2), encoding="utf-8")
    print(target)


if __name__ == "__main__":
    run()
