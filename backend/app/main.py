from __future__ import annotations

from pathlib import Path
import csv
import json
import joblib
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from .features import decode_image, extract

ROOT = Path(__file__).resolve().parents[2]
app = FastAPI(title="TracePix API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
                   allow_methods=["GET", "POST"], allow_headers=["*"])
DISCLAIMER = "Hasil analisis menunjukkan kemiripan karakteristik kompresi berdasarkan dataset penelitian. Hasil ini bukan bukti mutlak bahwa citra berasal dari WhatsApp, telah dimanipulasi, atau merupakan dokumen palsu."


async def read_image(file: UploadFile):
    try:
        return decode_image(await file.read())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "mode": "local"}


@app.get("/api/v1/models")
def models():
    return {"available": [p.stem for p in (ROOT / "models").glob("*.joblib")], "disclaimer": DISCLAIMER}


@app.get("/api/v1/dataset")
def dataset():
    path = ROOT / "dataset" / "manifest.csv"
    if not path.exists():
        return {"status": "missing", "pairs": 0, "message": "Dataset pasangan WhatsApp asli belum dikumpulkan."}
    with path.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    return {"status": "available", "images": len(rows), "pairs": len({r["source_id"] for r in rows})}


@app.post("/api/v1/analyze")
async def analyze(file: UploadFile = File(...)):
    rgb = await read_image(file)
    features = extract(rgb)
    result = {"width": int(rgb.shape[1]), "height": int(rgb.shape[0]), "features": features,
              "prediction": None, "disclaimer": DISCLAIMER}
    model_path = ROOT / "models" / "svm.joblib"
    if model_path.exists():
        artifact = joblib.load(model_path)  # Only locally generated, trusted artifacts.
        if list(features) != artifact["feature_names"]:
            raise HTTPException(503, "Skema fitur model tidak sesuai")
        result["prediction"] = {"label": int(artifact["model"].predict([[features[k] for k in features]])[0]),
                                "mode": artifact["mode"]}
    return result


@app.post("/api/v1/compare")
async def compare(reference: UploadFile = File(...), candidate: UploadFile = File(...)):
    left, right = extract(await read_image(reference)), extract(await read_image(candidate))
    return {"reference": left, "candidate": right,
            "difference": {key: right[key] - left[key] for key in left}, "disclaimer": DISCLAIMER}
