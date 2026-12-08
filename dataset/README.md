# Dataset TracePix

Dataset asli belum tersedia. Unduh DIV2K dari sumber resmi, pilih 300 ID dengan seed 42, simpan PNG master di `source/`, enkode JPEG referensi kualitas 95 ke `reference/`, lalu kirim file referensi lewat WhatsApp mode foto standar tanpa HD. Simpan hasil diterima tanpa penyuntingan di `whatsapp/` dengan ID yang sama. Catat versi WhatsApp, sistem operasi, perangkat, tanggal, mode pengiriman, dan resolusi. Jangan memasukkan informasi ini sebagai fitur model.

`manifest.csv` harus berisi `pair_id,source_id,image_path,label,class_name,width,height,file_size,sha256,collection_method,whatsapp_version,device,collection_date`. Setiap source_id memiliki label 0 (referensi) dan 1 (WhatsApp) tepat sekali. Tidak ada gambar dalam repo ini; metrik eksperimen primer belum dapat dilaporkan.
