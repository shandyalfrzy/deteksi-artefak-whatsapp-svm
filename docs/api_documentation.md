# API

Base `/api/v1`. Dokumentasi interaktif dan parameter lengkap: `/docs`.

- GET health, system/info, models: status layanan, mode data, model yang tersedia.
- POST analyze?model=svm|knn|random_forest: multipart `file`, fitur tetap, prediksi bila model tersedia, raw decision score untuk SVM. Skor ini bukan persentase.
- POST analyze/all-models: fitur dan hasil ketiga model.
- POST processing/{grayscale,channels,histogram,glcm,entropy,dct,residual,all,features}: multipart `file`. Parameter query distance, angle, levels, bins, kernel ganjil, sigma, radius memengaruhi lab saja. Preview PNG maksimal 640 piksel; peta numerik asli tersedia dalam JSON.
- POST compare: multipart reference dan candidate. MSE/SSIM/PSNR hanya jika dimensi sama; tidak menganggap citra otomatis terdaftar secara geometris. PSNR identical disimpan null untuk menghindari Infinity dalam JSON.
- GET research/{dataset,models,metrics,confusion-matrix,roc,ablation,robustness,misclassifications}: artefak nyata atau status missing.
- POST export/{analysis,features}?format=json|csv: multipart file.
- POST export/comparison: multipart reference dan candidate, JSON.
- GET export/research: hasil evaluasi mode aktif.

Respons unggahan invalid: 422. Metode tak dikenal: 404. Skema model tidak kompatibel: 503. Tidak ada prediksi dummy jika model belum ada.
