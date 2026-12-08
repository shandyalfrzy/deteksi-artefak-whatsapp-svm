# Panduan presentasi

1. Jelaskan masalah bukti citra yang melewati layanan berbagi. Kompresi tidak membuktikan penipuan.
2. Tunjukkan pasangan referensi JPEG dan penerimaan WhatsApp standar, lalu jelaskan kontrol format dan source_id.
3. Jalankan Processing Lab: histogram, GLCM, entropi, spektrum DCT, residual dan Laplacian. Tunjukkan perubahan kernel Gaussian dan kaitannya dengan residual.
4. Jelaskan SVM sebagai pemisah pada fitur statistik, KNN sebagai tetangga terdekat, dan Random Forest sebagai kumpulan pohon keputusan.
5. Tampilkan confusion matrix, precision, recall, F1, ROC AUC dari test kelompok sumber yang terpisah.
6. Tampilkan ablation dan positive rate JPEG non-WhatsApp. Ini menguji seberapa spesifik pola yang dipelajari.

Pertanyaan: Mengapa tidak mengandalkan EXIF? Karena metadata dapat hilang atau berubah dan bukan fitur primer penelitian. Mengapa grouped split? Agar konten pasangan yang sama tidak bocor. Apakah skor SVM probabilitas? Tidak, skor keputusan tidak dikalibrasi. Apakah citra WhatsApp pasti palsu? Tidak. Bagaimana keterbatasannya? Perubahan versi aplikasi, perangkat, HD, re-encoding, resize, dan domain gambar dapat mengubah hasil. Simulasi belum menguji generalisasi ke WhatsApp.
