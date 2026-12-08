# Arsitektur dan privasi

Browser → Next.js pada port 3000 → REST FastAPI pada port 8000 → engine NumPy/OpenCV/scikit-image → trusted model lokal. Data riset berada di filesystem; tidak ada database atau inference cloud. CORS hanya localhost/127.0.0.1:3000.

Unggahan dibaca dengan batas 20 MB + 1 byte, didekode setelah validasi format dan batas 40 megapiksel. Minimum sisi 64 piksel. Piksel unggahan tidak disimpan ke disk, cache fitur dibatasi 16 entri berbasis hash dan versi skema. Cache model memakai path mode, nama, dan timestamp berkas; unggahan artefak model tidak didukung. UI membersihkan object URL saat citra diganti.

Mode default `real` tidak otomatis beralih ke `simulated`. Backend restart diperlukan saat mengubah DATASET_MODE. Halaman menampilkan mode aktual dari API health.
