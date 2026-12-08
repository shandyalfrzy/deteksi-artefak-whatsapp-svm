import numpy as np
from fastapi.testclient import TestClient
from app.main import app
from app.features import decode_image, extract
from test_features import sample_bytes


def test_scientific_processing_and_parameters():
    client = TestClient(app)
    response = client.post('/api/v1/processing/all?kernel=5&bins=64', files={'file': ('a.png', sample_bytes())})
    assert response.status_code == 200
    data = response.json()
    assert len(data['histogram']['r']) == 64
    assert np.isclose(np.sum(data['glcm']), 1)
    assert len(data['dct']) == 8
    assert data['residual']['std'] == 0
    assert client.post('/api/v1/processing/all?kernel=4', files={'file': ('a.png', sample_bytes())}).status_code == 422


def test_identical_comparison_and_export():
    client = TestClient(app)
    files = {'reference': ('a.png', sample_bytes()), 'candidate': ('b.png', sample_bytes())}
    data = client.post('/api/v1/compare', files=files).json()
    assert data['identical'] and data['ssim'] == 1 and data['mse'] == 0
    assert all(v == 0 for v in data['difference'].values())
    exported = client.post('/api/v1/export/comparison', files=files)
    assert exported.status_code == 200 and exported.json()['identical']
    response = client.post('/api/v1/export/features?format=csv', files={'file': ('a.png', sample_bytes())})
    assert response.status_code == 200 and 'feature,value' in response.text
    assert client.post('/api/v1/analyze?model=invalid', files={'file': ('a.png', sample_bytes())}).status_code == 422


def test_native_patch_schema_across_sizes():
    first = extract(np.zeros((80, 97, 3), dtype=np.uint8))
    second = extract(np.random.default_rng(42).integers(0, 256, (300, 280, 3), dtype=np.uint8))
    assert list(first) == list(second)
    assert all(np.isfinite(v) for v in second.values())
