# Laporan pengembangan TracePix

## Hasil yang diimplementasikan

Next.js dengan TypeScript strict, delapan rute, tema terang/gelap, pemilihan model, unggah citra, preview, slider perbandingan, tabel fitur, ekspor JSON/CSV, lab dengan kontrol parameter dan peta nyata, dataset aktual berhalaman, metrik dan ROC model, ablation/robustness, serta halaman metodologi. FastAPI memproses citra lokal dan menyediakan dokumentasi OpenAPI. Tidak ada prediksi atau metrik dummy.

Ekstraksi mencakup GLCM, Shannon entropy global/lokal, RGB histogram dan momen, DCT blok dan diskontinuitas batas, serta residual Gaussian/Laplacian. Statistik koefisien DCT terpilih serta entropi seluruh gambar melengkapi skema versi 2. Cache fitur berbasis hash dibatasi di memori. Lab memakai patch native tengah dan menyediakan preview PNG serta matriks numerik.

CLI menyiapkan referensi JPEG, manifest, validasi hash/pasangan/label, split kelompok, pelatihan SVM/KNN/Random Forest, evaluasi, studi ablation, dan JPEG kontrol. Model serta output simulasi benar-benar dihasilkan pada sesi ini dan dapat direproduksi dengan README.

## Verifikasi yang dijalankan

- Python 3.12: enam tes pytest lulus, dengan satu peringatan deprecation Starlette/TestClient.
- Dua tes Playwright lulus: navigasi/tema serta unggah aktual, lab, dataset, kinerja, dan perbandingan identik.
- ESLint lulus tanpa kesalahan.
- Build produksi Next.js lulus untuk delapan rute.
- npm audit: nol kerentanan setelah pembaruan Zod dan override PostCSS.
- Pelatihan ketiga model, ablation, dan robustness benar-benar dieksekusi pada 30 pasangan sintetis. SVM test accuracy 0.8333, KNN 0.6667, RF 0.8333; bukan performa WhatsApp asli.

## Dataset dan langkah manual

Dataset primer belum ada. Kumpulkan 300 pasangan DIV2K → JPEG referensi → WhatsApp foto standar, lengkapi lingkungan pengumpulan pada manifest, lalu jalankan pipeline mode real. Model penelitian asli dan kesimpulan akademik baru dapat dinyatakan selesai setelah pengumpulan dan evaluasi tersebut.

## Batas verifikasi

Notebook berhasil dieksekusi end-to-end pada mode simulasi dengan nbclient; keluaran aktual berada di outputs/simulated/TracePix_Research.executed.ipynb. Docker CLI tersedia tetapi engine Docker Desktop tidak berjalan sehingga build kontainer belum terverifikasi. Pengujian native dilakukan pada Python 3.12, bukan 3.11. Referensi ilmiah diverifikasi melalui situs resmi/publikasi. Visualisasi memakai SVG, Recharts yang dimuat dinamis, dan heatmap lokal. Inter, Space Grotesk, dan JetBrains Mono dibundel melalui Fontsource tanpa CDN saat runtime. Tidak ada kalibrasi probabilitas; SVM hanya mengembalikan raw decision score.

Robustness saat ini mengukur JPEG kontrol multi-quality pada sumber test; belum mencakup hasil kiriman platform lain yang harus dikumpulkan manual. Metrik kualitas hanya berlaku untuk dimensi sama dan tidak melakukan registrasi geometris. Perubahan orientasi EXIF dapat memengaruhi fase blok JPEG. Klaim semua ketentuan master prompt telah diverifikasi tidak dibuat.

Perintah instalasi, eksekusi, struktur direktori, endpoint, dan pemecahan masalah tersedia pada README serta docs/api_documentation.md.
