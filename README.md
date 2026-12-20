# Evently API - Mini Project 3 Back End

REST API manajemen event dengan autentikasi JWT, upload gambar, dan welcome email.
Dibuat dengan Express 5, TypeScript, Prisma 7, dan MySQL/MariaDB.

## Menjalankan project

1. Pasang dependency dan buat file `.env`:

   ```bash
   npm install
   cp .env.example .env
   ```

2. Isi `.env`: koneksi database, `JWT_SECRET`, serta `MAIL_USER` dan `MAIL_PASS` dari Mailtrap (Sandboxes > SMTP Settings).

3. Siapkan database lalu jalankan server. Baris pertama menjalankan MariaDB lewat Docker; lewati jika sudah punya MySQL/MariaDB sendiri:

   ```bash
   docker compose up -d --wait
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   npm run dev
   ```

Server berjalan di `http://localhost:3000`. Seed membuat 6 event contoh (4 sudah publish) dan akun berikut, hanya untuk development:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@evently.com` | `Admin123` |
| Organizer | `budi@evently.com` | `Organizer123` |
| Organizer | `sari@evently.com` | `Organizer123` |
| Attendee | `andi@evently.com` | `Attendee123` |

## Endpoint

Semua endpoint selain register dan login membutuhkan header `Authorization: Bearer <token>`.

| Method | Path | Akses |
|---|---|---|
| POST | `/api/auth/register` | Publik |
| POST | `/api/auth/login` | Publik |
| GET | `/api/events` | Semua user |
| GET | `/api/events/:id` | Semua user |
| POST | `/api/events` | Organizer |
| PUT | `/api/events/:id` | Organizer pemilik, admin |
| PUT | `/api/events/:id/image` | Organizer pemilik, admin (ganti gambar saja) |
| DELETE | `/api/events/:id` | Organizer pemilik, admin |
| PATCH | `/api/events/:id/publish` | Organizer pemilik |
| GET | `/api/admin/events` | Admin |
| PUT, DELETE | `/api/admin/events/:id` | Admin |
| GET | `/api/admin/users` | Admin |
| PATCH | `/api/admin/users/:email` | Admin (ubah role) |
| POST | `/api/admin/emails` | Admin (kirim email) |
| GET | `/uploads/<nama-file>` | Publik (gambar event) |

User baru selalu mendapat role `attendee`. Untuk membuat event, admin harus mengubah role user menjadi `organizer`, lalu user login ulang agar token memuat role baru.

## Upload gambar

- Kirim `multipart/form-data` dengan file pada field `image` (opsional) di POST atau PUT event.
- Untuk mengganti gambar saja, pakai `PUT /api/events/:id/image`. Di endpoint ini `image` wajib diisi.
- Format yang diterima: JPG, PNG, WEBP. Ukuran maksimal 2 MB.
- File disimpan di `uploads/`, dan path-nya disimpan di kolom `Event.image`.
- File lama dihapus saat gambar diganti atau event dihapus.
- File baru dihapus jika validasi atau query database gagal.

## Email

- Welcome email dikirim otomatis setelah registrasi. Jika gagal, registrasi tetap berhasil.
- Admin bisa mengirim email lewat `POST /api/admin/emails` dengan body JSON `to`, `subject`, dan `message`. Jika server email gagal, response-nya 502.

## Keamanan

- Password di-hash dengan bcrypt dan tidak pernah dikirim di response.
- Error token (401) dibedakan lewat field `detail`: `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED`.
- Mengubah atau menghapus event milik user lain ditolak dengan 403.
- Rate limit per IP per menit: 5 login gagal, 5 register, dan 100 request untuk endpoint lain.

## Pengujian

Unit test (tidak membutuhkan database):

```bash
npm test
```

Koleksi Postman:

1. Import `postman_collection.json`.
2. Atur Working Directory Postman ke folder project ini (Settings > General) supaya gambar contoh di `test/fixtures/` terbaca.
3. Jalankan seluruh koleksi secara berurutan. Beri jeda 1 menit sebelum menjalankannya lagi karena ada rate limit.
