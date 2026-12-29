# Integrasi Discord STRIKE Study

Website adalah sumber data. Bot dan server Discord hanya mengikuti.

```
Pengguna ── Hubungkan Discord (OAuth2, scope identify) ──> Web (Node + SQLite)
                                                             │  antrean di tabel discord_jobs
                                                             ├──> worker ──> Discord REST: tambah/cabut 4 role
Bot (strike-discord.service) ── /verify /profile /status ──> │  API internal (127.0.0.1 + kunci)
```

Worker berjalan di dalam proses web. Bot tidak mengubah role sama sekali.

## Aturan role

| Keadaan di web | Verified Member | STRIKE Free | STRIKE Super | Unverified Member |
|---|---|---|---|---|
| Terhubung, email belum terverifikasi | – | – | – | ✔ |
| Terverifikasi, tanpa membership aktif | ✔ | ✔ | – | – |
| Terverifikasi, membership aktif | ✔ | – | ✔ | – |
| Diputus atau akun dihapus | – | – | – | ✔ |

- Hanya empat role itu yang disentuh, satu per satu. Role staf, universitas, dan lainnya tidak pernah diubah.
- Role yang diubah tangan akan dikembalikan pada rekonsiliasi berikutnya (tiap 5 menit).
- Anggota yang **belum pernah** menghubungkan akun tidak disentuh, termasuk yang diberi role secara manual.
- "Verifikasi" berarti email di web sudah terverifikasi. **Tanpa `RESEND_API_KEY` email verifikasi hanya dicetak
  ke log**, sehingga hanya pengguna Google yang bisa terverifikasi. Isi kunci itu sebelum mengaktifkan fitur ini.

## Sinkronisasi

- Segera setelah: menghubungkan, memutus, hapus akun, email terverifikasi, membership diberikan, dicabut, atau dibayar.
- Membership yang habis atau mulai terdeteksi dalam beberapa detik; rekonsiliasi 5 menit menjadi jaring pengaman.
- Antrean tersimpan di database, jadi bertahan saat server dimulai ulang.
- 429: menunggu sesuai `retry_after`. Galat 5xx/jaringan: coba ulang 30 dtk, 1 mnt, 2 mnt, … maksimal 1 jam,
  menyerah setelah 8 kali (rekonsiliasi berikutnya memulai lagi). 401 atau 403 beruntun: worker dijeda 5 menit.
- Belum bergabung ke server: ditandai, lalu dicek lagi tiap rekonsiliasi.
- Kapasitas: satu akun per permintaan, cukup untuk beberapa ribu akun terhubung dalam siklus 5 menit.

## Persiapan di Discord Developer Portal

Aplikasi `1586242138293936170`:

1. **OAuth2 → Redirects**: `https://strikestudy.com/api/auth/discord/callback` (harus sama persis).
2. Salin **Client Secret**. Siapkan **Bot Token** yang sekarang dipakai `strike-discord.service`
   (jangan *reset* token tanpa memperbarui bot).
3. Di server: bot cukup izin **Manage Roles**. Tidak perlu Administrator.
4. **Server Settings → Roles**: letakkan role bot **di atas** STRIKE Super, STRIKE Free, Verified Member,
   dan Unverified Member. Tanpa ini Discord menjawab 403.
5. Opsional: nyalakan *Server Members Intent* bila bot lama sudah memakainya, supaya anggota baru langsung disinkronkan.

## Pasang di staging dulu

Pakai server Discord uji dan aplikasi Discord uji, bukan yang asli, dengan salinan database.
ID uji diberikan lewat variabel lingkungan sebelum menjalankan installer:

```bash
sudo env DISCORD_CLIENT_ID=... DISCORD_GUILD_ID=... DISCORD_ROLE_SUPER_ID=... DISCORD_ROLE_FREE_ID=... DISCORD_ROLE_VERIFIED_ID=... DISCORD_ROLE_UNVERIFIED_ID=... ./deploy/discord/install.sh apply --site https://staging.example.com
```

Installer hanya mengisi variabel yang masih kosong di `.env`; nilai yang sudah ada tidak ditimpa.

## Pasang di VPS

1. Perbarui kode web seperti biasa (lihat [DEPLOY.md](DEPLOY.md)): `git pull`, `npm ci`, `npm run build`.
   Tabel baru dibuat otomatis saat web dimulai; tabel lama tidak diubah. Ambil cadangan sebelum `git pull`:
   `sudo systemctl start iup-backup`.
2. Periksa tanpa mengubah apa pun:

```bash
sudo /opt/iup/deploy/discord/install.sh check
```

3. Pasang. Installer mencadangkan `.env`, berkas `.py` bot, dan database, lalu meminta client secret dan token
   bot (tidak ditampilkan), membuat kunci internal, memasang perintah bot, dan memulai ulang kedua layanan.
   Bila layanan tidak sehat, cadangan dikembalikan otomatis. Sinkronisasi mulai dalam **DRY RUN**.

```bash
sudo /opt/iup/deploy/discord/install.sh apply
```

4. Tambahkan baris `respond /api/internal/* 404` ke `/etc/caddy/Caddyfile` (contoh di `deploy/Caddyfile`),
   lalu `sudo systemctl reload caddy`.
5. Daftar periksa (masih dry run):
   - [ ] Halaman Profil menampilkan tombol *Hubungkan Discord*, dan alurnya kembali dengan sukses.
   - [ ] *Admin → Discord* tidak menampilkan peringatan selain "Mode uji coba"; tab Audit berisi
         `discord.roles_dry_run` dengan perubahan yang memang kamu harapkan.
   - [ ] Tab Kegagalan kosong (403 berarti urutan role atau izin salah).
   - [ ] `/verify`, `/profile`, `/status` muncul dan balasannya hanya terlihat oleh pemanggil.
   - [ ] `/ping`, `/help`, `/university`, `/ticket`, `/close` masih berjalan.
6. Aktifkan:

```bash
sudo /opt/iup/deploy/discord/install.sh live
```

Jalur lain dari bawaan bisa diberikan: `--app-dir`, `--app-env`, `--app-service`, `--bot-dir`, `--bot-service`,
`--bot-file`, `--python`, `--site`.

### Membatalkan

```bash
sudo /opt/iup/deploy/discord/install.sh rollback
```

Mengembalikan `.env` dan berkas bot dari pemasangan terakhir. Database tidak ditimpa (tabel tambahan tidak
mengganggu kode lama). Role yang sudah diberikan di Discord tidak dicabut otomatis.

## Tentang bot lama

Source bot tidak ada di repo ini, jadi yang dipasang adalah modul terpisah `deploy/discord/strike_link.py` dan
satu sisipan di `setup_hook` bot (`patch_bot.py`). Patcher berhenti tanpa mengubah apa pun bila struktur bot
tidak dikenali atau bila bot sudah punya `/verify`, `/profile`, atau `/status`; pesannya menjelaskan cara manual.

Bila perintah baru tidak muncul di Discord, bot lamamu tidak menyinkronkan perintah saat menyala. Tambahkan
`STRIKE_SYNC_COMMANDS=1` ke `/etc/strike/strike-link.env` lalu mulai ulang bot. Bila bot mendaftarkan perintah
per server dan perintah baru tidak muncul, set `STRIKE_COMMAND_SCOPE=guild`.

## Variabel lingkungan

### Web (`/opt/iup/.env`)

| Variabel | Rahasia | Keterangan |
|---|---|---|
| `PUBLIC_URL` | | `https://strikestudy.com`. Menentukan alamat balik OAuth. |
| `DISCORD_CLIENT_ID` | | ID aplikasi. |
| `DISCORD_CLIENT_SECRET` | **ya** | Untuk menukar kode OAuth. |
| `DISCORD_REDIRECT_URI` | | Opsional; bawaan `<PUBLIC_URL>/api/auth/discord/callback`. |
| `DISCORD_BOT_TOKEN` | **ya** | Dipakai worker untuk mengatur role. |
| `DISCORD_GUILD_ID` | | ID server. |
| `DISCORD_ROLE_SUPER_ID`, `_FREE_ID`, `_VERIFIED_ID`, `_UNVERIFIED_ID` | | Keempatnya wajib dan berbeda. |
| `DISCORD_SYNC_DRY_RUN` | | `1` = tidak mengubah role. |
| `DISCORD_RECONCILE_MINUTES` | | Bawaan 5. |
| `DISCORD_VERIFY_REQUIRES_EMAIL` | | Bawaan 1. |
| `DISCORD_INVITE_URL` | | Opsional, tautan undangan di halaman profil. |
| `STRIKE_INTERNAL_TOKEN` | **ya** | Minimal 32 karakter, sama dengan di bot. |

### Bot (`/etc/strike/strike-link.env`, dibuat installer)

`STRIKE_API_URL`, `STRIKE_INTERNAL_TOKEN` (**rahasia**), `STRIKE_WEBSITE_URL`, `STRIKE_GUILD_ID`,
opsional `STRIKE_SYNC_COMMANDS`, `STRIKE_COMMAND_SCOPE`.

## Membership dan pembayaran

**Belum ada sistem pembayaran.** Membership Super hanya bisa berasal dari:

1. **Pemberian manual** oleh pemilik di *Admin → Discord → Membership* (email, tanggal berakhir, bukti).
2. **Adapter pembayaran** di `server/lib/payments.js`. Belum ada penyedia terdaftar, sehingga
   `POST /api/payments/webhook/<penyedia>` menjawab 404. Penyedia baru harus memverifikasi tanda tangan
   notifikasi sebelum memanggil `paid` atau `refunded`; transaksi yang sama tidak pernah dihitung dua kali.

Tidak ada rute yang menerima status membership dari browser pengguna.

## Keamanan dan privasi

- State OAuth acak, sekali pakai, berlaku 10 menit, terikat pada pengguna dan sesi login.
- Token Discord pengguna tidak disimpan; langsung dicabut setelah identitas dibaca.
- Satu akun Discord untuk satu akun STRIKE, dijaga batasan database.
- Akun yang emailnya belum terverifikasi kehilangan tautan Discord saat diambil alih lewat atur ulang sandi
  atau Google.
- API internal: hanya dari mesin yang sama dan wajib kunci. Jawabannya tanpa email.
- Halaman admin Discord khusus peran pemilik. Perubahan akses tercatat di `audit_log`.
- Saat akun dihapus, role dicabut dan identitas Discord dibuang dari catatan. Catatan kegagalan dihapus setelah 30 hari.

## Pemecahan masalah

| Gejala | Periksa |
|---|---|
| Tombol Connect tidak muncul | `DISCORD_CLIENT_ID` dan `DISCORD_CLIENT_SECRET`, lalu `systemctl restart iup` |
| Kembali dengan "sesi kedaluwarsa" | `PUBLIC_URL` harus sama dengan alamat yang dibuka pengguna |
| Kegagalan 403 / 50013 | Izin Manage Roles dan posisi role bot |
| Kegagalan 401 | `DISCORD_BOT_TOKEN` |
| `/profile` menjawab "tidak bisa dihubungi" | `STRIKE_INTERNAL_TOKEN` sama di kedua sisi; `journalctl -u strike-discord` |

## Pengujian

```bash
npm test
```

```bash
pip install discord.py && npm run test:bot
```

Tes memakai Discord tiruan. Tes installer hanya jalan sebagai root.
