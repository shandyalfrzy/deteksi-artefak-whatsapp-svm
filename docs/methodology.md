# Metodologi

TracePix mengubah JPG/PNG ke RGB setelah orientasi EXIF diterapkan. Citra minimal 64×64, maksimal 40 megapiksel. Sembilan patch deterministik maksimal 256×256 dipilih pada sudut, tengah, dan posisi antara; origin diselaraskan ke grid 8 piksel. Tidak ada resize global. Setiap statistik patch digabungkan dengan mean dan simpangan baku.

GLCM memakai 32 aras abu-abu, jarak 1/2/4, sudut 0/45/90/135 derajat, matriks simetris dan ternormalisasi. Entropi Shannon `H=-Σ p log2 p` dihitung untuk abu-abu dan RGB; entropi lokal memakai jendela 9×9. Histogram RGB memiliki 32 bin ternormalisasi per kanal serta momen statistik. DCT ortonormal diterapkan pada blok 8×8 setelah level shift 128. DC tidak dimasukkan ke statistik AC. Pita rendah: indeks u+v 1–3; sedang: 4–7; tinggi: >7. Residual ialah grayscale dikurangi blur Gaussian 3×3; nilai bertanda dipertahankan. Variansi Laplacian melengkapi analisis frekuensi tinggi.

Klasifikasi memakai SVM RBF dengan StandardScaler, dibandingkan dengan KNN dan Random Forest. Pembagian train/validation/test memakai source_id sehingga dua turunan dari sumber yang sama tidak terpisah. Grid search memakai GroupKFold pada train. Skor keputusan SVM bukan probabilitas. Artefak kompresi tidak unik untuk WhatsApp, dan klasifikasi tidak membuktikan keaslian isi gambar.
