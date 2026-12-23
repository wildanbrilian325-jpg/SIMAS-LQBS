# Security Specification — SIM Asrama SMK IT Lampung Qur'anic Bilingual School

## 1. Data Invariants
1. Setiap dokumen pada koleksi `users/{userId}` harus memiliki `uid` yang cocok dengan ID dokumen dan hanya `superadmin` (atau email admin terverifikasi yang ditetapkan saat bootstrap) yang boleh menetapkan atau mengubah field `role` dan `status`.
2. Pengguna baru yang mendaftar sendiri hanya boleh membuat profil dengan `role: "pending"` dan tidak dapat mengakses data santri maupun data operasional sebelum diaktifkan oleh `superadmin`.
3. Akses `list` dan `get` pada koleksi PII (`users`, `santri`, `orang_tua`, `pegawai`, `kesehatan`) dibatasi hanya untuk peran staf berwenang atau pemilik data (`waliUid == request.auth.uid` atau `santriUid == request.auth.uid`).
4. Semua field `string` memiliki batas ukuran maksimum (`size() <= max`), seluruh ID dokumen tervalidasi dengan pola `^[a-zA-Z0-9_\-]+$`, dan field `role` / `status` / `kategori` tervalidasi terhadap allowlist enum.
5. `activity_logs` bersifat append-only untuk pengguna aktif (tidak dapat diedit atau dihapus oleh non-superadmin) dan wajib mencantumkan `actorUid == request.auth.uid`.
6. Setiap operasi tulis pada `perizinan`, `pembayaran`, `transaksi_keuangan`, `pelanggaran`, `tahfidz`, `absensi`, dan `kesehatan` memeriksa peran RBAC sesuai kewenangan masing-masing di backend (Firestore Rules) maupun frontend.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Privilege Escalation on Create (`users`)**: User biasa mengirim `{ uid: auth.uid, email: "x@y.com", displayName: "X", role: "superadmin", status: "aktif" }`.
2. **Role Self-Elevation on Update (`users`)**: User `musyrif` mengubah `role` menjadi `"superadmin"`.
3. **Spoofed Admin Email (`email_verified: false`)**: Akun dengan email admin tetapi `email_verified == false` mencoba membaca seluruh koleksi `users`.
4. **Shadow Field Injection (`santri`)**: Staf mengirim field liar `{ ..., isVerifiedAdmin: true }` di luar skema yang diizinkan.
5. **Poisoned Document ID**: Operasi `create` dengan ID `"../../bad id with spaces"` atau string > 128 karakter.
6. **Cross-Tenant PII Read (`santri`)**: `wali_santri` membaca dokumen santri yang memiliki `waliUid` milik orang tua lain.
7. **Unauthorized Financial Mutation (`pembayaran`)**: `santri` atau `musyrif` mencoba mengubah status tagihan menjadi `"Lunas"`.
8. **Unauthorized Medical Read (`kesehatan`)**: `santri` lain mencoba melihat rekam medis teman sekamarnya.
9. **Unauthorized Discipline Forgery (`pelanggaran`)**: `santri` mencoba menghapus catatan pelanggarannya sendiri.
10. **Permit Approval Bypass (`perizinan`)**: `wali_santri` mengajukan izin langsung dengan `status: "Disetujui"`.
11. **Oversized String DoS (`pengumuman`)**: Pengiriman field `isi` dengan panjang 5000 karakter melebihi batas.
12. **Activity Log Tampering (`activity_logs`)**: `admin_asrama` mencoba memodifikasi atau menghapus entri log audit.
