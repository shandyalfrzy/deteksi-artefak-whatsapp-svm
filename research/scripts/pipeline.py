"""Reproducible paired-data extraction and model training."""
from pathlib import Path
import argparse
import csv
import hashlib
import json
import sys
import joblib
import numpy as np
from PIL import Image
from sklearn.model_selection import GroupShuffleSplit, GroupKFold, GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
from app.features import decode_image, extract  # noqa: E402


def validate(root: Path = ROOT, mode="real"):
    manifest = root / "dataset" / ("manifest.csv" if mode == "real" else "simulated/manifest.csv")
    if not manifest.exists():
        raise ValueError("dataset/manifest.csv belum ada; kumpulkan pasangan citra asli dahulu")
    rows = list(csv.DictReader(manifest.open(encoding="utf-8", newline="")))
    pairs = {}
    hashes = set()
    for row in rows:
        if row["label"] not in {"0", "1"}:
            raise ValueError("Label harus 0 atau 1")
        path = (root / row["image_path"]).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError(f"Berkas hilang atau path tidak aman: {row['image_path']}")
        content = path.read_bytes()
        decode_image(content)
        digest = hashlib.sha256(content).hexdigest()
        if digest in hashes:
            raise ValueError(f"Hash duplikat: {row['image_path']}")
        hashes.add(digest)
        labels = pairs.setdefault(row["source_id"], [])
        labels.append(row["label"])
        if row.get("sha256") and row["sha256"] != digest:
            raise ValueError("Hash manifest tidak cocok")
        if mode == "real" and row.get("collection_method") != "whatsapp_standard" and row["label"] == "1":
            raise ValueError("Data positif asli harus dikumpulkan melalui whatsapp_standard")
        if mode == "real" and row["label"] == "1" and any(row.get(k, "") in {"", "FILL_IN"} for k in ["whatsapp_version", "device", "collection_date"]):
            raise ValueError("Lengkapi versi WhatsApp, perangkat, dan tanggal pengumpulan")
    if not rows or any(sorted(labels) != ["0", "1"] for labels in pairs.values()):
        raise ValueError("Setiap source_id memerlukan tepat satu referensi dan satu WhatsApp")
    return rows


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["validate", "extract", "train"])
    parser.add_argument("--mode", choices=["real", "simulated"], default="real")
    args = parser.parse_args()
    rows = validate(mode=args.mode)
    print(f"Valid: {len(rows)} citra, {len(rows)//2} pasangan")
    if args.action == "validate":
        return
    records = []
    for row in rows:
        features = extract(decode_image((ROOT / row["image_path"]).read_bytes()))
        records.append({"source_id": row["source_id"], "label": int(row["label"]), **features})
    output = ROOT / "data" / "features" / args.mode
    output.mkdir(parents=True, exist_ok=True)
    with (output / "features.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(records[0]))
        writer.writeheader(); writer.writerows(records)
    names = list(features)
    models = ROOT / "models" / args.mode
    models.mkdir(parents=True, exist_ok=True)
    (models / "feature_names.json").write_text(json.dumps(names, indent=2), encoding="utf-8")
    (models / "feature_schema.json").write_text(json.dumps({"version": 2, "names": names, "patch_size": 256, "max_patches": 9}), encoding="utf-8")
    if args.action == "extract":
        return
    X = np.array([[r[n] for n in names] for r in records])
    y = np.array([r["label"] for r in records])
    groups = np.array([r["source_id"] for r in records])
    if len(set(groups)) < 15:
        raise ValueError("Minimal 15 pasangan diperlukan untuk split dan cross-validation")
    train_val, test = next(GroupShuffleSplit(test_size=.2, random_state=42).split(X, y, groups))
    train, val_local = next(GroupShuffleSplit(test_size=.25, random_state=42).split(X[train_val], y[train_val], groups[train_val]))
    val = train_val[val_local]; train = train_val[train]
    split_dir = ROOT / "data" / "splits" / args.mode
    split_dir.mkdir(parents=True, exist_ok=True)
    (split_dir / "groups.json").write_text(json.dumps({"train": sorted(set(groups[train])), "validation": sorted(set(groups[val])), "test": sorted(set(groups[test]))}), encoding="utf-8")
    definitions = {
        "svm": (Pipeline([("scaler", StandardScaler()), ("classifier", SVC(kernel="rbf", random_state=42))]),
                {"classifier__C": [.1, 1, 10, 100], "classifier__gamma": ["scale", .001, .01, .1]}),
        "knn": (Pipeline([("scaler", StandardScaler()), ("classifier", KNeighborsClassifier())]),
                {"classifier__n_neighbors": [3, 5, 7, 9, 11], "classifier__weights": ["uniform", "distance"], "classifier__p": [1, 2]}),
        "random_forest": (Pipeline([("classifier", RandomForestClassifier(random_state=42))]),
                {"classifier__n_estimators": [100, 200], "classifier__max_depth": [None, 10, 20], "classifier__min_samples_split": [2, 5]})}
    metrics = {}
    for name, (model, grid) in definitions.items():
        search = GridSearchCV(model, grid, cv=GroupKFold(n_splits=3), n_jobs=1, scoring="balanced_accuracy")
        search.fit(X[train], y[train], groups=groups[train])
        candidate = search.best_estimator_
        val_score = accuracy_score(y[val], candidate.predict(X[val]))
        predicted = candidate.predict(X[test])
        precision, recall, f1, _ = precision_recall_fscore_support(y[test], predicted, average="binary", zero_division=0)
        metrics[name] = {"validation_accuracy": val_score, "test_accuracy": accuracy_score(y[test], predicted),
                         "test_precision": precision, "test_recall": recall, "test_f1": f1,
                         "confusion_matrix": confusion_matrix(y[test], predicted).tolist(), "best_params": search.best_params_}
        from sklearn.metrics import roc_curve, roc_auc_score, balanced_accuracy_score
        score = candidate.decision_function(X[test]) if hasattr(candidate, "decision_function") else candidate.predict_proba(X[test])[:, 1]
        fpr, tpr, _ = roc_curve(y[test], score)
        metrics[name].update(roc_auc=float(roc_auc_score(y[test], score)), balanced_accuracy=float(balanced_accuracy_score(y[test], predicted)),
                             roc={"fpr": fpr.tolist(), "tpr": tpr.tolist()},
                             misclassifications=[{"source_id": str(groups[i]), "actual": int(y[i]), "predicted": int(p)} for i, p in zip(test, predicted) if p != y[i]])
        joblib.dump({"model": candidate, "feature_names": names, "mode": args.mode}, models / f"{name}.joblib")
    output = ROOT / "outputs" / args.mode
    output.mkdir(parents=True, exist_ok=True)
    (output / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    run()
