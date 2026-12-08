from io import BytesIO
import numpy as np
from PIL import Image
from fastapi.testclient import TestClient
from app.features import decode_image, extract
from app.main import app


def sample_bytes():
    image = Image.fromarray(np.full((64, 80, 3), 128, dtype=np.uint8))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def test_constant_image_finite_and_stable():
    image = decode_image(sample_bytes())
    first = extract(image)
    assert first == extract(image)
    assert all(np.isfinite(value) for value in first.values())
    assert any(key.startswith("glcm_") for key in first)
    assert any(key.startswith("dct_") for key in first)


def test_api_upload_and_invalid_image():
    client = TestClient(app)
    assert client.get("/api/v1/health").status_code == 200
    response = client.post("/api/v1/analyze", files={"file": ("a.png", sample_bytes(), "image/png")})
    assert response.status_code == 200
    assert response.json()["prediction"] is None
    invalid = client.post("/api/v1/analyze", files={"file": ("a.png", b"bad", "image/png")})
    assert invalid.status_code == 422
