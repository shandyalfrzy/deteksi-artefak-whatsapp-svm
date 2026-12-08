# Audit terhadap master prompt — 9 Desember 2026

Status ini membedakan fungsi yang sudah berjalan dari ketentuan yang belum terpenuhi. Kelulusan tes dasar tidak berarti seluruh master prompt telah selesai.

## Perbaikan tampilan pada audit ini

Overview sekarang terpisah dari Analyzer, dengan tipografi besar, penanda kuning, ilustrasi grid JPEG yang diberi label ilustrasi, kartu navigasi berwarna, garis tebal dan hard shadow. Analyzer/Comparison ditata ulang dengan upload, pratinjau, slider, ringkasan hasil, filter kelompok fitur, serta ekspor setelah pemrosesan. Sistem warna konsisten pada light/dark dan layar kecil. Tema awal light dengan preferensi tersimpan.

Verifikasi perubahan ini: ESLint dan build produksi lulus; tiga tes Playwright lulus pada server produksi, meliputi light/dark/mobile, navigasi, unggahan ke backend aktual, lab, dataset, performance dan perbandingan identik. Tangkapan layar aktual berada di docs/screenshots/overview-light.png, overview-dark.png, overview-mobile.png, analyzer.png dan analyzer-mobile.png.

## Prioritas 1 — validitas penelitian

- Belum ada 300 pasangan DIV2K/WhatsApp asli. Model penelitian primer, metrik asli, dan kesimpulan akademik masih menunggu pengumpulan manual.
- Robustness saat ini hanya JPEG multi-quality pada sumber test utama. Prompt meminta sumber kontrol yang tidak muncul sama sekali di dataset utama, quality 95/85/75/50, resize 75%/50%, kompresi berulang, Gaussian blur dan screenshot-like processing. Positive rate yang tersedia belum merupakan eksperimen kontrol lengkap tersebut.
- Ablation sudah menjalankan kelompok tunggal, semua fitur, dan leave-one-group-out dengan parameter SVM tetap. Kombinasi GLCM+Entropy+RGB dan DCT+Noise belum tersedia. Protokol tuning kelompok konsisten per eksperimen, F1 serta waktu ekstraksi belum dilaporkan.
- Evaluasi menyimpan accuracy, precision, recall, F1, AUC, balanced accuracy, confusion matrix, ROC dan kesalahan klasifikasi. Specificity, PR curve, distribusi skor CV, classification report lengkap, waktu training/inference per model, serta tabel metadata eksperimen belum lengkap.

## Prioritas 2 — kelengkapan aplikasi

- Lab memiliki parameter nyata, tetapi masih menampilkan semua keluaran sekaligus. Tab metode, penjelasan/formula untuk setiap keluaran, kontrol mode DCT, distribusi entropi dan histogram residual belum lengkap. GLCM menampilkan matriks, belum tabel properti interaktif pada parameter lab.
- Dataset Explorer masih tabel manifest dengan pencarian/pagination; galeri thumbnail pasangan, filter split, assignment split dan status pasangan hilang/validasi belum tersedia di UI.
- Performance memiliki ringkasan, ROC, confusion matrix dalam teks serta tabel ablation/robustness. Belum semua grafik yang diminta tersedia, termasuk heatmap confusion matrix, grouped comparison dan PR/CV/timing charts. Detail hyperparameter/FP/FN masih melalui ekspor JSON.
- Tidak semua endpoint memakai response schema Pydantic khusus. Health belum memverifikasi kompatibilitas skema model; model dimuat saat permintaan pertama dan dicache, belum startup preload. MAX_UPLOAD_MB/RANDOM_SEED pada contoh environment belum menjadi konfigurasi terpusat yang mengatur semua modul.
- Stack belum sepenuhnya sesuai daftar wajib: Shadcn/UI dan React Hook Form belum dipakai untuk komponen/form. Plotly tidak dipakai; heatmap menggunakan grid lokal. Motion belum diterapkan. Hal ini tidak boleh disebut pemenuhan seluruh stack wajib.
- Notebook sudah berhasil dieksekusi lokal pada mode simulasi, tetapi dukungan unggah ZIP Colab/Google Drive masih berupa arahan, belum alur yang diuji di Colab. Tidak semua 36 butir notebook memiliki analisis/visualisasi tersendiri.

## Prioritas 3 — reproduksibilitas dan pengujian

- Tes native berjalan pada Python 3.12. Python 3.11 belum diverifikasi.
- Docker CLI ada tetapi engine Docker Desktop tidak aktif, sehingga build dan runtime kontainer belum diuji.
- Cakupan tes masih dasar. Belum semua kasus orientasi EXIF, RGBA, batas ukuran/piksel, model incompatible, backend offline dan empty-state diuji secara otomatis.
- Start scripts belum menyediakan penanganan port terpakai yang lengkap. Lock dependensi backend yang tersedia berasal dari Python 3.12.

## Urutan pengerjaan berikutnya

Lengkapi evaluasi serta eksperimen kontrol → lengkapi Lab/Dataset/Performance → satukan konfigurasi dan schema model → perluas tes Python 3.11/Colab/Docker → jalankan penelitian primer setelah pasangan WhatsApp asli dikumpulkan.
