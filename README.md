# TracePix

**Every Image Leaves a Trace.** Aplikasi penelitian lokal untuk menelaah karakteristik kompresi citra menggunakan fitur statistik piksel, DCT, dan model SVM. Hasilnya adalah skrining forensik, bukan bukti bahwa gambar berasal dari WhatsApp atau bahwa isinya benar/palsu.

## Menjalankan

**Windows: klik dua kali `RUN_TRACEPIX.bat` di folder utama.** Launcher menyiapkan dependensi yang belum ada, membuat model demo sintetis bila diperlukan, membangun frontend produksi, menunggu kedua server siap, lalu membuka browser. Pertama kali memerlukan internet dan dapat memakan beberapa menit. Biarkan jendela launcher terbuka; tekan `Ctrl+C` untuk menghentikan server yang diluncurkan dari jendela tersebut.

Mode awal launcher adalah **SIMULATION MODE**. Server yang sudah aktif akan dipakai kembali bila identitas dan mode cocok. Port yang dipakai aplikasi lain atau backend dengan mode berbeda akan menghasilkan pesan yang jelas, tanpa menghentikan proses tersebut. Frontend dibangun ulang hanya saat berkas sumber berubah; tidak menjalankan development server dan production build secara bersamaan. Log startup berada di `.tracepix/backend.log` dan `.tracepix/frontend.log`.

Pilihan dari PowerShell:

```powershell
.\RUN_TRACEPIX.bat
.\RUN_TRACEPIX.bat -Mode real
.\RUN_TRACEPIX.bat -Check
```

Linux/macOS: `sh run.sh` (mode simulasi), atau `DATASET_MODE=real sh run.sh`. Python 3.11+ dan Node.js/npm harus sudah terpasang. Jalur `.sh` disediakan; pengujian launcher pada sesi ini dilakukan di Windows. Perintah manual tetap tersedia di bawah.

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

Eksperimen primer memerlukan pasangan WhatsApp asli yang dikumpulkan manual. Implementasi dan pengujian saat ini menggunakan Python 3.12; instalasi native ditargetkan Python 3.11+, dan Docker memakai 3.11. Citra maksimum 20 MB, 40 megapiksel, dan minimal 64 piksel pada tiap sisi. Lihat [metodologi](docs/methodology.md) dan [PRD](PRD.md).

## Demonstrasi lengkap tanpa data WhatsApp asli

Dari root dengan environment backend aktif:

```powershell
python -m research.scripts.simulate_compression --count 30 --seed 42
python -m research.scripts.pipeline train --mode simulated
python -m research.scripts.experiments ablation --mode simulated
python -m research.scripts.experiments robustness --mode simulated
$env:DATASET_MODE='simulated'
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Linux: `export DATASET_MODE=simulated` sebelum menjalankan backend. Jangan jalankan dua backend pada port sama. UI harus menampilkan **SIMULATION MODE**. Mode default adalah `real` dan tidak otomatis memakai data simulasi. Angka dari gambar sintetis bukan kinerja deteksi WhatsApp. Dataset, model biner, dan output besar dihasilkan secara lokal dan diabaikan Git; jalankan ulang perintah di atas setelah clone.

## Halaman aplikasi

Tampilan terbaru menggunakan neo-brutalism dengan Overview dan Analyzer terpisah. Lihat [audit kekurangan terhadap master prompt](docs/gap_audit.md) untuk status implementasi yang belum terpenuhi.

![Overview TracePix](docs/screenshots/overview-light.png)

| Rute | Kegunaan |
|---|---|
| `/` | Pengantar dan analisis cepat |
| `/analyzer` | Unggah citra, pilih SVM/KNN/Random Forest, fitur, hasil, ekspor JSON/CSV |
| `/lab` | Preview RGB/gray, Gaussian, residual, Laplacian, entropi, histogram, heatmap GLCM/DCT, kontrol parameter dan unduh PNG |
| `/compare` | Perbedaan fitur, MSE/PSNR/SSIM jika dimensi sama |
| `/dataset` | Manifest aktual, pencarian dan pagination |
| `/performance` | Metrik, confusion matrix, ROC, ablation dan robustness |
| `/methodology` | Penjelasan metode dalam Bahasa Indonesia |

![Processing Lab dari aplikasi yang dijalankan](docs/screenshots/lab.png)

## Struktur proyek

```text
backend/app/           dekode, fitur, scientific processing, API
backend/tests/         tes fitur dan endpoint
frontend/app/          halaman Next.js dan grafik
frontend/tests/        tes browser Playwright
dataset/               master, reference, whatsapp, simulated, manifest
data/features/         tabel fitur per mode (generated)
data/splits/           pembagian kelompok sumber
models/real/           artefak model asli (generated)
models/simulated/      artefak simulasi (generated)
outputs/               evaluasi, ablation, robustness (generated)
research/scripts/      CLI persiapan, validasi, pelatihan dan eksperimen
research/notebooks/    notebook lokal/Colab
docs/                  metodologi, API, arsitektur, referensi, panduan presentasi
scripts/               setup/start/train Windows dan Linux
```

## Pengumpulan dan pengulangan eksperimen asli

1. Simpan PNG master DIV2K di `dataset/source/`.
2. Jalankan `python -m research.scripts.prepare_dataset --count 300 --seed 42`.
3. Kirim JPEG referensi melalui WhatsApp standar tanpa HD/dokumen. Simpan citra diterima sebagai `dataset/whatsapp/<source_id>.jpg`.
4. Jalankan `python -m research.scripts.build_manifest`; isi versi WhatsApp, perangkat, tanggal sesuai catatan pengumpulan pada manifest.
5. Jalankan `python -m research.scripts.validate_dataset`, `python -m research.scripts.extract_features`, `python -m research.scripts.create_splits`, `python -m research.scripts.train_models`, dan `python -m research.scripts.evaluate_models`.
6. Jalankan `python -m research.scripts.ablation_study` dan `python -m research.scripts.robustness_test`.

Skema fitur dan nama fitur diekspor bersama model. Train/validation/test dibagi berdasarkan source_id, bukan gambar individual. Kumpulan parameter dipilih pada train dengan GroupKFold; metrik test tidak dipakai untuk tuning. Semua keluaran dilaporkan sebagaimana dihitung.

## Docker dan skrip

`docker compose up --build` menjalankan dua layanan di loopback. Dataset/model/output dipasang sebagai volume. Gunakan `DATASET_MODE=simulated` pada environment Compose untuk demo setelah menghasilkan artefak. Dockerfile disediakan; build Docker belum diuji pada sesi pengembangan ini.

Windows: `scripts\setup.bat`, `scripts\start.bat`, `scripts\train.bat`. Python dan Node harus tersedia di PATH. Linux: `sh scripts/setup.sh`, `sh scripts/start.sh`, `sh scripts/train.sh`. Jika port terpakai, hentikan proses sebelumnya atau jalankan Uvicorn dengan port lain lalu atur `NEXT_PUBLIC_API_BASE_URL` pada `frontend/.env.local`.

## Notebook dan Colab

Buka `research/notebooks/TracePix_Research.ipynb` dari root proyek. Di Colab, clone repo, `%cd` ke root dan instal requirements. Letakkan dataset di direktori yang dikonfigurasi; Google Drive dapat dipasang secara opsional. Notebook memanggil engine backend dan CLI yang sama. Notebook berhasil dieksekusi end-to-end pada mode simulasi; ulangi dengan `python -m research.scripts.verify_notebook` setelah `pip install -r research/requirements.txt`. Docker belum diuji karena engine Docker Desktop tidak aktif.

## Verifikasi dan troubleshooting

Backend: `cd backend; python -m pytest -q`. Browser: jalankan backend simulasi dan hasilkan 30 pasangan sesuai perintah demo, lalu `cd frontend; npx playwright install chromium; npx playwright test`. Lint/build: `npm run lint`, `npm run build`. Pengujian mencakup citra konstan, skema fitur beda ukuran, upload invalid, perbandingan identik, kontrol lab, ekspor, grouped split, navigasi, tema, dan upload browser ke backend nyata.

Jika muncul **Backend offline**, cek Uvicorn dan URL API. Jika prediksi null, model untuk mode aktif belum dilatih. Jika skema model tidak sesuai, ekstrak dan latih ulang dengan versi kode yang sama. Gunakan `backend/requirements-lock.txt` untuk versi yang diuji pada Python 3.12; Python 3.11 dapat memerlukan versi kompatibel dari `requirements.txt`.

PSNR identik dilaporkan sebagai ∞ di UI, null di JSON agar respons tetap valid. Citra berbeda dimensi tidak di-resize otomatis untuk metrik kualitas. Peta lab memakai patch native tengah, bukan seluruh resolusi. Perubahan orientasi EXIF dapat mengubah fase grid JPEG. Keterbatasan eksperimen ada pada [catatan riset](docs/research_notes.md).
