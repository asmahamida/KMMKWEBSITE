PATCH CMS KMMK - branch feature/cms-supabase

ISI PATCH
- js/kegiatan.js: CRUD dokumentasi kegiatan + upload sampul ke bucket dokumentasi.
- js/program.js: CRUD program kerja, divisi, upload foto opsional, status publikasi.
- js/profil.js: menyimpan seluruh field profil termasuk sejarah.
- js/staff-bulk.js: impor staff massal dari CSV beserta foto berdasarkan nama file.
- js/public-about.js: struktur pengurus inti dan departemen dari Supabase.
- js/public-dept.js: halaman profil departemen dinamis.
- js/public-prestasi.js: halaman prestasi dinamis.

CARA PASANG
1. Ekstrak ZIP ini di folder utama repository KMMKWEBSITE (folder yang berisi index.html), dan pilih Replace jika diminta.
2. Buka terminal VS Code pada folder utama repository, lalu jalankan: powershell -ExecutionPolicy Bypass -File .\apply-html-updates.ps1
   Script ini otomatis menambahkan integrasi JS ke tiga halaman publik, input foto program, dan fitur impor massal staff.
3. Biarkan script.js yang sudah ada tetap dipakai.

CATATAN
- Tidak ada data Supabase yang dihapus oleh patch ini.
- Upload gambar dibatasi 10 MB dan format JPG/PNG/WebP.
- Impor CSV menggunakan nama divisi dan nama jabatan yang sudah ada di database; kolom foto berisi nama file persis, lalu pilih foto-foto tersebut pada input multi-file.
- Halaman publik hanya menampilkan staff aktif + dipublikasikan, prestasi berstatus published, serta divisi/jabatan aktif.
- Jika query Supabase gagal, periksa pesan error di Console browser dan kebijakan RLS SELECT publik.
