# TracePix

**Every Image Leaves a Trace.** Aplikasi penelitian lokal untuk menelaah karakteristik kompresi citra menggunakan fitur statistik piksel, DCT, dan model SVM. Hasilnya adalah skrining forensik, bukan bukti bahwa gambar berasal dari WhatsApp atau bahwa isinya benar/palsu.

## Menjalankan

Butuh Python 3.11 dan Node.js. Dari root proyek:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Terminal lain:

```powershell
cd frontend
npm ci
npm run dev
```

Buka `http://localhost:3000`. Untuk Linux, aktifkan venv dengan `source .venv/bin/activate`. API docs tersedia di `http://localhost:8000/docs`.

## Fitur dan arsitektur

Next.js menerima unggahan dan menampilkan hasil dari FastAPI. Backend memproses gambar di memori, menghitung GLCM, entropi, histogram RGB, DCT, dan residual. API: `GET /api/v1/health`, `GET /api/v1/models`, `GET /api/v1/dataset`, `POST /api/v1/analyze` (`file`), `POST /api/v1/compare` (`reference`, `candidate`). Tanpa model, hasil fitur tetap tersedia dan prediksi bernilai null.

## Dataset dan pelatihan

Dataset WhatsApp asli **belum tersedia**. Ikuti [dataset/README.md](dataset/README.md) untuk pengumpulan pasangan DIV2K dan manifest. Setelah tersedia, dari root proyek dengan environment backend aktif:

```powershell
python -m research.scripts.pipeline validate
python -m research.scripts.pipeline extract
python -m research.scripts.pipeline train
```

Output aktual akan berada di `data/features/`, `models/`, dan `outputs/`. Jangan menafsirkan hasil kompresi simulasi sebagai kinerja deteksi WhatsApp.

## Pengujian

Di folder backend: `pytest`. Di folder frontend: `npm run lint` dan `npm run build`.

## Batasan

Repo ini belum menyertakan dataset, model terlatih, metrik, atau tangkapan layar aplikasi. Python 3.11 diperlukan untuk menjalankan tes backend. Citra maksimum 20 MB, 40 megapiksel, dan minimal 64 piksel pada tiap sisi. Lihat [metodologi](docs/methodology.md) dan [PRD](PRD.md).
