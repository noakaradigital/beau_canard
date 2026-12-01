# Beau Canard

Katalog pakaian publik dengan CMS admin berbasis Next.js App Router dan Supabase.

## Struktur

- `app/(landingpage)/` — beranda dan katalog publik (`/`, `/shop`).
- `app/(landingpage)/about`, `/journal`, `/faq` — halaman informasi toko.
- `app/(auth)/auth/` — halaman login dan alur autentikasi (`/auth/...`).
- `app/admin/` — dashboard CMS untuk produk, kategori, varian, dan catatan minat.
- `components/admin/` dan `components/ui/table.tsx` — data table admin dengan pencarian, pengurutan, dan pagination.
- `components/catalog/`, `components/home/`, `components/layout/` — UI katalog, beranda, dan layout toko.
- `lib/services/` — akses data katalog.
- `lib/supabase/` — client Supabase browser, server, dan pembaruan sesi.
- `supabase/migrations/` — skema, RLS, dan fungsi trigger database.

Grup rute dalam tanda kurung hanya untuk pengorganisasian; tidak mengubah URL. Pengunjung dapat membuka katalog tanpa akun. Login hanya tersedia untuk admin di `/auth/login`, sedangkan `/admin` memeriksa sesi Supabase di server.

## Menjalankan aplikasi

1. Isi `.env.local` dengan URL dan publishable key Supabase:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

2. Jalankan SQL skema yang disediakan untuk proyek ini di Supabase SQL Editor tanpa mengubahnya.
3. Buat akun admin melalui Supabase Auth dan nonaktifkan pendaftaran publik. Skema ini memberi akses database kepada semua user `authenticated`, jadi hanya akun admin yang boleh dibuat.

4. Jalankan `npm run dev`.

## Upload gambar produk

Galeri multi-gambar dan size chart dikelola langsung di halaman edit produk. Upload menggunakan Supabase Storage bucket publik bernama `product-images`; jika bucket belum ada, buat bucket tersebut di **Supabase Dashboard → Storage**.

Bucket publik memungkinkan katalog menampilkan URL gambar. Supabase Storage juga memerlukan policy `storage.objects` untuk mengizinkan user login mengunggah dan menghapus file di bucket ini. Jika policy belum ada, tambahkan policy untuk operasi `INSERT` dan `DELETE` dengan kondisi `bucket_id = 'product-images'` (serta `SELECT` untuk user `authenticated` bila diperlukan oleh kebijakan proyek). Ini konfigurasi Storage terpisah dan tidak mengubah SQL skema tabel yang Anda berikan.

Di CMS, produk aktif tampil di katalog dan koleksi terbaru pada beranda. Nonaktifkan produk untuk menyembunyikannya dari keduanya. Produk, kategori, varian, dan gambar dapat ditambah, diedit, serta dihapus; catatan minat dapat dicari dan dihapus.
