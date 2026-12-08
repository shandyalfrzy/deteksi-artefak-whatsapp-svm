# TracePix — Product Requirements

## Ringkasan
TracePix adalah aplikasi forensik citra lokal untuk membandingkan karakteristik citra referensi dan citra yang dikirim melalui mode foto standar WhatsApp. Hasilnya merupakan alat skrining, bukan bukti asal, keaslian konten, atau penipuan.

## Masalah dan pengguna
Pengelola toko, panitia, petugas administrasi, dan peneliti sering menerima bukti gambar melalui WhatsApp. Kompresi dan perubahan ukuran dapat mengubah tekstur, frekuensi, histogram, dan residual. Pengguna perlu melihat jejak ini secara transparan tanpa mengirim berkas ke layanan luar.

## Cerita pengguna dan alur
1. Pengguna mengunggah JPG/PNG dan melihat validasi, pratinjau, serta nilai fitur citra.
2. Peneliti membandingkan sepasang citra dan melihat perbedaan statistik.
3. Peneliti menyiapkan pasangan data, memvalidasi manifest, melatih SVM/KNN/Random Forest dengan pemisahan berdasarkan source_id, lalu melihat evaluasi yang sungguh dihasilkan.
4. Saat model atau data asli belum tersedia, aplikasi menjelaskan statusnya; mode simulasi diberi label jelas.

## Kebutuhan fungsional
- Ekstraksi GLCM, entropi Shannon, histogram RGB, DCT blok 8×8, dan residual Gaussian/Laplacian dengan skema fitur tetap.
- API kesehatan, analisis, perbandingan, status model, dan ringkasan dataset.
- Unggahan JPG/JPEG/PNG maksimum 20 MB, batas piksel hasil dekode, ukuran minimum, serta pesan kesalahan yang jelas.
- Eksperimen berpasangan: 300 sumber DIV2K dengan seed 42, JPEG referensi kualitas 95, dan citra WhatsApp yang dikumpulkan manual. Simulasi tidak boleh dihitung sebagai data WhatsApp asli.
- Pemisahan train/validation/test berdasarkan source_id; pencarian parameter pada train saja; evaluasi test sekali sesudah pemilihan model.
- Ekspor artefak model, skema fitur, metrik, dan tabel fitur yang dihasilkan dari proses nyata.

## Kebutuhan nonfungsional
Berjalan di komputer lokal tanpa database, GPU, akun, API key, atau layanan cloud. Pemrosesan unggahan di memori. Dependensi frontend tersedia lokal setelah instalasi. Antarmuka responsif dengan keadaan kosong dan kesalahan yang jelas.

## Arsitektur dan kontrak API
Next.js App Router di localhost:3000 memanggil FastAPI di localhost:8000/api/v1. Python menangani dekode, fitur, dan model. `GET /health`, `GET /models`, `GET /dataset`, `POST /analyze` dengan multipart `file`, dan `POST /compare` dengan multipart `reference` serta `candidate` mengembalikan JSON. Model yang belum ada tidak boleh menghasilkan prediksi palsu.

## Sistem desain
Warna dasar slate gelap, aksen cyan, tipografi sistem, ruang cukup untuk tabel dan grafik. Setiap hasil model harus menunjukkan mode data, versi skema, dan keterbatasan interpretasi.

## Kriteria penerimaan
Backend dan frontend berjalan lokal; unggahan dan perbandingan memakai pemrosesan nyata; kelima kelompok fitur memiliki nilai numerik terbatas; data berpasangan tidak bocor antar split; model hanya tampil bila artefaknya ada; tes dan build berjalan; dokumentasi menjelaskan cara mengulang eksperimen.

## Tahapan
Fondasi → fitur citra → API → antarmuka → dataset dan pelatihan → evaluasi → dokumentasi dan verifikasi. Eksperimen primer hanya selesai setelah pasangan WhatsApp asli dikumpulkan dan diuji.
