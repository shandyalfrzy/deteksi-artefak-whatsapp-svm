from __future__ import annotations

from pathlib import Path
import csv
import json
import joblib
import os
import time
from functools import lru_cache
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile, Query
from fastapi.responses import Response
from pydantic import BaseModel, ConfigDict
from skimage.metrics import structural_similarity, peak_signal_noise_ratio
from .processing import process
from fastapi.middleware.cors import CORSMiddleware
from .features import decode_image, extract_cached as extract

ROOT = Path(__file__).resolve().parents[2]
MODE = os.environ.get("DATASET_MODE", "real")
if MODE not in {"real", "simulated"}:
    raise ValueError("DATASET_MODE harus real atau simulated")
app = FastAPI(title="TracePix API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
                   allow_methods=["GET", "POST"], allow_headers=["*"])
DISCLAIMER = "Hasil analisis menunjukkan kemiripan karakteristik kompresi berdasarkan dataset penelitian. Hasil ini bukan bukti mutlak bahwa citra berasal dari WhatsApp, telah dimanipulasi, atau merupakan dokumen palsu."


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(extra='allow')
    width: int
    height: int
    features: dict[str, float]
    prediction: dict | None
    disclaimer: str
    mode: str
    model: str
    processing_ms: float


async def read_image(file: UploadFile):
    try:
        return decode_image(await file.read(20 * 1024 * 1024 + 1))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "mode": MODE, "version": app.version, "models": models()["available"]}


@lru_cache(maxsize=6)
def load_model(name, stamp):
    return joblib.load(ROOT / "models" / MODE / f"{name}.joblib")


@app.get("/api/v1/models")
def models():
    return {"available": [p.stem for p in (ROOT / "models" / MODE).glob("*.joblib")], "mode": MODE, "disclaimer": DISCLAIMER}


@app.get("/api/v1/dataset")
def dataset():
    path = ROOT / "dataset" / ("manifest.csv" if MODE == "real" else "simulated/manifest.csv")
    if not path.exists():
        return {"status": "missing", "pairs": 0, "message": "Dataset pasangan WhatsApp asli belum dikumpulkan."}
    with path.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    return {"status": "available", "mode": MODE, "images": len(rows), "pairs": len({r["source_id"] for r in rows}), "rows": rows}


@app.post("/api/v1/analyze", response_model=AnalysisResponse)
async def analyze(file: UploadFile = File(...), model: str = Query("svm")):
    if model not in {"svm", "knn", "random_forest"}:
        raise HTTPException(422, "Model tidak didukung")
    start = time.perf_counter()
    rgb = await read_image(file)
    features = extract(rgb)
    result = {"width": int(rgb.shape[1]), "height": int(rgb.shape[0]), "features": features,
              "prediction": None, "disclaimer": DISCLAIMER}
    model_path = ROOT / "models" / MODE / f"{model}.joblib"
    if model_path.exists():
        artifact = load_model(model, model_path.stat().st_mtime_ns)
        if list(features) != artifact["feature_names"]:
            raise HTTPException(503, "Skema fitur model tidak sesuai")
        vector = [[features[k] for k in features]]
        estimator = artifact["model"]
        score = float(estimator.decision_function(vector)[0]) if hasattr(estimator, "decision_function") else None
        result["prediction"] = {"label": int(estimator.predict(vector)[0]), "raw_score": score,
                                "score_type": "decision_function" if score is not None else None,
                                "mode": artifact["mode"], "calibrated_probability": None}
    result.update(mode=MODE, model=model, processing_ms=(time.perf_counter()-start)*1000)
    return result


@app.post("/api/v1/compare")
async def compare(reference: UploadFile = File(...), candidate: UploadFile = File(...)):
    first, second = await read_image(reference), await read_image(candidate)
    left, right = extract(first), extract(second)
    same_shape = first.shape == second.shape
    mse = float(np.mean((first.astype(float)-second.astype(float))**2)) if same_shape else None
    return {"reference": left, "candidate": right,
            "difference": {key: right[key] - left[key] for key in left}, "disclaimer": DISCLAIMER,
            "alignment": "same_dimensions_not_registered" if same_shape else "different_dimensions_no_resize",
            "mse": mse, "psnr_db": float(peak_signal_noise_ratio(first, second, data_range=255)) if same_shape and mse else None,
            "identical": bool(same_shape and mse == 0),
            "ssim": float(structural_similarity(first, second, channel_axis=2, data_range=255)) if same_shape else None}


@app.post("/api/v1/processing/{method}")
async def processing(method: str, file: UploadFile = File(...), distance: int = Query(1, ge=1, le=8),
                     angle: int = Query(0, ge=0, le=135), levels: int = Query(32, ge=8, le=64),
                     bins: int = Query(32, ge=8, le=256), kernel: int = Query(3, ge=3, le=15),
                     sigma: float = Query(0, ge=0, le=5), radius: int = Query(4, ge=1, le=10)):
    if method not in {"all", "grayscale", "channels", "histogram", "glcm", "entropy", "dct", "residual", "features"}:
        raise HTTPException(404, "Metode tidak dikenal")
    if kernel % 2 == 0:
        raise HTTPException(422, "Kernel Gaussian harus ganjil")
    rgb = await read_image(file)
    return {"features": extract(rgb)} if method == "features" else process(rgb, distance, angle, levels, bins, kernel, sigma, radius)


@app.get("/api/v1/system/info")
def system_info():
    return {**health(), "max_upload_mb": 20, "max_pixels": 40000000, "min_side": 64, "feature_groups": ["glcm", "entropy", "rgb", "dct", "noise"]}


@app.get("/api/v1/research/{kind}")
def research(kind: str):
    if kind == "dataset":
        return dataset()
    if kind == "models":
        return models()
    if kind not in {"metrics", "confusion-matrix", "roc", "ablation", "robustness", "misclassifications"}:
        raise HTTPException(404, "Artefak tidak dikenal")
    path = ROOT / "outputs" / MODE / ("metrics.json" if kind in {"confusion-matrix", "roc", "misclassifications"} else f"{kind}.json")
    return {"status": "available", "mode": MODE, "data": json.loads(path.read_text())} if path.exists() else {"status": "missing", "mode": MODE, "message": "Jalankan eksperimen untuk menghasilkan artefak ini."}


@app.post("/api/v1/export/analysis")
@app.post("/api/v1/export/features")
async def export(file: UploadFile = File(...), format: str = Query("json"), kind: str = "analysis"):
    if kind not in {"analysis", "features"} or format not in {"json", "csv"}:
        raise HTTPException(422, "Pilih analysis/features dan json/csv")
    result = await analyze(file, "svm")
    if format == "json":
        return Response(json.dumps(result), media_type="application/json", headers={"Content-Disposition": 'attachment; filename="analysis.json"'})
    import io
    stream = io.StringIO()
    writer = csv.writer(stream)
    writer.writerow(["feature", "value"])
    writer.writerows(result["features"].items())
    return Response(stream.getvalue(), media_type="text/csv", headers={"Content-Disposition": 'attachment; filename="features.csv"'})


@app.get("/api/v1/export/research")
def export_research():
    return research("metrics")


@app.post("/api/v1/analyze/all-models")
async def analyze_all(file: UploadFile = File(...)):
    results = {}
    for name in ["svm", "knn", "random_forest"]:
        await file.seek(0)
        results[name] = await analyze(file, name)
    return results


@app.post("/api/v1/export/comparison")
async def export_comparison(reference: UploadFile = File(...), candidate: UploadFile = File(...)):
    return Response(json.dumps(await compare(reference, candidate)), media_type="application/json",
                    headers={"Content-Disposition": 'attachment; filename="comparison.json"'})
