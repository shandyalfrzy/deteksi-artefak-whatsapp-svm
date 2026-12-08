"""Deterministic, handcrafted image descriptors shared by API and research scripts."""
from __future__ import annotations

from io import BytesIO
import cv2
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError
from scipy.stats import kurtosis, skew
from scipy.fft import dctn
from skimage.feature import graycomatrix, graycoprops
import hashlib

MAX_PIXELS = 40_000_000
MIN_SIDE = 64
PATCH_SIZE = 256


def decode_image(data: bytes) -> np.ndarray:
    if not data or len(data) > 20 * 1024 * 1024:
        raise ValueError("Berkas kosong atau melebihi 20 MB")
    try:
        with Image.open(BytesIO(data)) as image:
            if image.format not in {"JPEG", "PNG"}:
                raise ValueError("Hanya JPG dan PNG yang didukung")
            if image.width * image.height > MAX_PIXELS or min(image.size) < MIN_SIDE:
                raise ValueError("Dimensi citra di luar batas 64 piksel hingga 40 megapiksel")
            # EXIF orientation is applied consistently for display and extraction.
            return np.asarray(ImageOps.exif_transpose(image).convert("RGB")).copy()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ValueError("Berkas citra tidak valid") from exc


def patches(rgb: np.ndarray) -> list[np.ndarray]:
    height, width = rgb.shape[:2]
    size = min(PATCH_SIZE, height, width)
    size -= size % 8
    ys = [0, (height - size) // 2, height - size]
    xs = [0, (width - size) // 2, width - size]
    locations = list(dict.fromkeys(((y // 8 * 8, x // 8 * 8) for y in ys for x in xs)))
    return [rgb[y:y + size, x:x + size] for y, x in locations]


def entropy(values: np.ndarray, bins: int = 256) -> float:
    hist = np.histogram(values, bins=bins, range=(0, 256))[0].astype(float)
    p = hist[hist > 0] / hist.sum()
    return float(-(p * np.log2(p)).sum())


def _stats(values: np.ndarray) -> tuple[float, float, float, float, float]:
    flat = values.astype(float).ravel()
    if np.std(flat) < 1e-12:
        return float(np.mean(flat)), 0.0, 0.0, 0.0, 0.0
    return (float(np.mean(flat)), float(np.std(flat)), float(np.var(flat)),
            float(skew(flat)), float(kurtosis(flat)))


def extract_patch(rgb: np.ndarray) -> dict[str, float]:
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    out: dict[str, float] = {}
    quantized = (gray // 8).astype(np.uint8)
    matrix = graycomatrix(quantized, [1, 2, 4], [0, np.pi / 4, np.pi / 2, 3 * np.pi / 4],
                         levels=32, symmetric=True, normed=True)
    for name in ("contrast", "dissimilarity", "homogeneity", "energy", "ASM", "correlation"):
        vals = graycoprops(matrix, name)
        out[f"glcm_{name.lower()}_mean"] = float(np.mean(vals))
        out[f"glcm_{name.lower()}_std"] = float(np.std(vals))
    out["entropy_gray"] = entropy(gray)
    # Local entropy uses a fixed 9x9 neighborhood and 32 gray levels.
    from scipy.ndimage import uniform_filter
    local = np.zeros(gray.shape, np.float32)
    for level in range(32):
        p = uniform_filter((quantized == level).astype(np.float32), size=9)
        local -= np.where(p > 0, p * np.log2(np.maximum(p, 1e-12)), 0)
    out["entropy_local_mean"] = float(local.mean())
    out["entropy_local_std"] = float(local.std())
    for channel, label in enumerate("rgb"):
        values = rgb[:, :, channel]
        out[f"entropy_{label}"] = entropy(values)
        for key, value in zip(("mean", "std", "variance", "skew", "kurtosis"), _stats(values)):
            out[f"rgb_{label}_{key}"] = value
        hist = np.histogram(values, bins=32, range=(0, 256))[0].astype(float)
        hist /= hist.sum()
        for i, value in enumerate(hist):
            out[f"rgb_{label}_bin_{i:02d}"] = float(value)
    shifted = gray.astype(np.float32) - 128
    blocks = shifted.reshape(gray.shape[0] // 8, 8, gray.shape[1] // 8, 8).transpose(0, 2, 1, 3).reshape(-1, 8, 8)
    coeff = dctn(blocks, axes=(-2, -1), norm="ortho")
    yy, xx = np.indices((8, 8))
    band = yy + xx
    ac = coeff[:, band > 0]
    low = coeff[:, (band > 0) & (band <= 3)]
    mid = coeff[:, (band > 3) & (band <= 7)]
    high = coeff[:, band > 7]
    energies = [float(np.mean(v ** 2)) for v in (low, mid, high)]
    for u, v in [(0, 1), (1, 0), (1, 1), (2, 2), (3, 3)]:
        out[f"dct_coefficient_{u}_{v}_mean"] = float(np.mean(coeff[:, u, v]))
        out[f"dct_coefficient_{u}_{v}_std"] = float(np.std(coeff[:, u, v]))
    out.update(dct_ac_abs_mean=float(np.mean(np.abs(ac))), dct_ac_std=float(np.std(ac)),
               dct_low_energy=energies[0], dct_mid_energy=energies[1],
               dct_high_energy=energies[2], dct_high_low_ratio=energies[2] / (energies[0] + 1e-9),
               dct_near_zero_ratio=float(np.mean(np.abs(ac) < 1.0)))
    delta_x = np.abs(np.diff(gray.astype(float), axis=1))
    delta_y = np.abs(np.diff(gray.astype(float), axis=0))
    boundary = np.concatenate((delta_x[:, 7::8].ravel(), delta_y[7::8, :].ravel()))
    interior = np.concatenate((delta_x[:, 3::8].ravel(), delta_y[3::8, :].ravel()))
    out["dct_block_boundary"] = float(boundary.mean())
    out["dct_boundary_ratio"] = float(boundary.mean() / (interior.mean() + 1e-9))
    blur = cv2.GaussianBlur(gray, (3, 3), 0)
    residual = gray.astype(np.float32) - blur.astype(np.float32)
    for key, value in zip(("mean", "std", "variance", "skew", "kurtosis"), _stats(residual)):
        out[f"noise_{key}"] = value
    out["noise_abs_mean"] = float(np.mean(np.abs(residual)))
    out["noise_rms"] = float(np.sqrt(np.mean(residual ** 2)))
    out["noise_entropy"] = entropy(np.clip(residual + 128, 0, 255).astype(np.uint8))
    out["noise_laplacian_variance"] = float(cv2.Laplacian(gray, cv2.CV_32F).var())
    return out


def extract(rgb: np.ndarray) -> dict[str, float]:
    samples = [extract_patch(p) for p in patches(rgb)]
    result = {}
    for key in samples[0]:
        values = np.array([sample[key] for sample in samples], dtype=float)
        result[f"{key}_patch_mean"] = float(np.nan_to_num(values.mean()))
        result[f"{key}_patch_std"] = float(np.nan_to_num(values.std()))
    result['entropy_global_gray'] = entropy(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY))
    for c, label in enumerate('rgb'):
        result[f'entropy_global_{label}'] = entropy(rgb[:, :, c])
    return result


def extract_cached(rgb: np.ndarray) -> dict[str, float]:
    """Small bounded in-memory cache; no uploaded pixels persisted to disk."""
    digest = hashlib.sha256(rgb.tobytes()).hexdigest()
    key = (digest, rgb.shape, 'tracepix-fixed-schema-v2')
    if key not in _FEATURE_CACHE:
        if len(_FEATURE_CACHE) >= 16:
            _FEATURE_CACHE.pop(next(iter(_FEATURE_CACHE)))
        _FEATURE_CACHE[key] = extract(rgb)
    return dict(_FEATURE_CACHE[key])


_FEATURE_CACHE: dict = {}
