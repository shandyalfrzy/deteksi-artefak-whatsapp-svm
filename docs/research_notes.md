# Status eksperimen

Eksperimen primer belum dilakukan: tidak ada pasangan WhatsApp asli. Perangkat lunak sudah diuji menggunakan 30 sumber citra sintetis deterministik, dua JPEG per sumber dengan kualitas referensi 95 dan kualitas simulasi 35/50/65/75. Ini bukan DIV2K dan bukan dataset WhatsApp.

Split seed 42 menghasilkan 18/6/6 sumber pada train/validation/test. Setiap pasangan berada dalam kelompok sama. Model dilatih dengan grid search 3 fold berdasarkan kelompok. Validation dilaporkan terpisah, test digunakan untuk laporan akhir tanpa refit setelah melihat hasilnya. Ablation memakai hyperparameter SVM terpilih yang tetap, sehingga merupakan studi deskriptif, bukan optimasi terpisah tiap subset.

Hasil simulasi yang dieksekusi: akurasi test SVM 0.8333, KNN 0.6667, Random Forest 0.8333. SVM F1 0.8 dan AUC 1.0 pada test kecil ini. Angka tersebut tidak boleh dicantumkan sebagai performa deteksi WhatsApp. Artefak dibuat lokal oleh skrip; model biner serta dataset tidak disimpan di Git.
