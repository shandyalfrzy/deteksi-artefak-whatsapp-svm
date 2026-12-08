"""Scientific previews are derived from native-resolution patches, never inference settings."""
import base64
from io import BytesIO
import cv2
import numpy as np
from PIL import Image
from scipy.fft import dctn
from skimage.feature import graycomatrix
from skimage.filters.rank import entropy as local_entropy
from skimage.morphology import disk
from .features import patches, entropy


def preview(array, signed=False):
    data = np.asarray(array)
    if signed:
        maximum = max(float(np.max(np.abs(data))), 1e-9)
        data = 127.5 + 127.5 * data / maximum
    data = np.clip(data, 0, 255).astype(np.uint8)
    image = Image.fromarray(data)
    image.thumbnail((640, 640))
    stream = BytesIO()
    image.save(stream, format="PNG")
    return "data:image/png;base64," + base64.b64encode(stream.getvalue()).decode()


def process(rgb, distance=1, angle=0, levels=32, bins=32, kernel=3, sigma=0.0, radius=4):
    patch = patches(rgb)[len(patches(rgb)) // 2]
    gray = cv2.cvtColor(patch, cv2.COLOR_RGB2GRAY)
    blur = cv2.GaussianBlur(gray, (kernel, kernel), sigma)
    residual = gray.astype(float) - blur.astype(float)
    laplacian = cv2.Laplacian(gray, cv2.CV_32F)
    glcm = graycomatrix((gray.astype(float) * levels / 256).astype(np.uint8),
                       [distance], [np.deg2rad(angle)], levels=levels, symmetric=True, normed=True)[:, :, 0, 0]
    ent = local_entropy(gray, disk(radius))
    shifted = gray.astype(float) - 128
    blocks = shifted.reshape(gray.shape[0]//8, 8, gray.shape[1]//8, 8).transpose(0, 2, 1, 3).reshape(-1, 8, 8)
    spectrum = np.mean(np.abs(dctn(blocks, axes=(-2, -1), norm="ortho")), axis=0)
    block_map = np.zeros_like(gray)
    block_map[:, 8::8] = np.abs(np.diff(gray.astype(float), axis=1))[:, 7::8][:, :block_map[:, 8::8].shape[1]]
    hist = {label: np.histogram(patch[:, :, c], bins=bins, range=(0, 256))[0].tolist() for c, label in enumerate("rgb")}
    return {"images": {"original": preview(patch), "grayscale": preview(gray),
            "red": preview(patch[:, :, 0]), "green": preview(patch[:, :, 1]), "blue": preview(patch[:, :, 2]),
            "gaussian": preview(blur), "residual": preview(residual, True), "laplacian": preview(laplacian, True),
            "entropy": preview(ent / 8 * 255), "blocks": preview(block_map)},
            "histogram": hist, "histogram_bins": bins, "glcm": glcm.tolist(),
            "dct": spectrum.tolist(), "entropy": {"global_bits": entropy(gray), "local_mean_bits": float(ent.mean())},
            "residual": {"mean": float(residual.mean()), "std": float(residual.std()), "laplacian_variance": float(laplacian.var())},
            "parameters": dict(distance=distance, angle=angle, levels=levels, bins=bins, kernel=kernel, sigma=sigma, radius=radius),
            "note": "Visualisasi memakai patch native di tengah; peta entropi berskala 0–8 bit dan residual memakai nol di abu-abu tengah."}
