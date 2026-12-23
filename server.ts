import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import { z } from 'zod';
import {
  hashPassword,
  loadStore,
  publicUser,
  saveStore,
  verifyPassword,
  type ServerUser,
} from './server/store.ts';
import { buildSeedCollections, type StoredRecord } from './server/seedData.ts';
import type { UserRole } from './src/types/index.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Ephemeral fallback avoids hardcoding signing secrets while supporting env override
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface SessionPayload {
  uid: string;
  tv: number;
  exp: number;
}

function signToken(user: ServerUser): string {
  const payload: SessionPayload = {
    uid: user.uid,
    tv: user.tokenVersion,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.uid || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function sanitizeRecord(obj: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype' || k === 'passwordHash' || k === 'tokenVersion') {
      continue;
    }
    clean[k] = typeof v === 'string' ? v.trim() : v;
  }
  return clean;
}

const VALID_ROLES = [
  'superadmin', 'pimpinan', 'admin_asrama', 'musyrif', 'ustadz_tahfidz',
  'bendahara', 'kesehatan', 'wali_kelas', 'wali_santri', 'santri', 'pending',
] as const;

const STAFF_ROLES: UserRole[] = [
  'superadmin', 'pimpinan', 'admin_asrama', 'musyrif',
  'ustadz_tahfidz', 'bendahara', 'kesehatan', 'wali_kelas',
];

const ALL_ACTIVE_ROLES: UserRole[] = [...STAFF_ROLES, 'wali_santri', 'santri'];

interface CollectionPolicy {
  read: UserRole[];
  write: UserRole[];
  delete: UserRole[];
  scoped?: boolean;
}

const COLLECTION_POLICIES: Record<string, CollectionPolicy> = {
  roles: { read: ALL_ACTIVE_ROLES, write: ['superadmin'], delete: ['superadmin'] },
  permissions: { read: STAFF_ROLES, write: ['superadmin'], delete: ['superadmin'] },
  role_permissions: { read: ALL_ACTIVE_ROLES, write: ['superadmin'], delete: ['superadmin'] },
  santri: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama', 'ustadz_tahfidz', 'musyrif'], delete: ['superadmin'], scoped: true },
  orang_tua: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama'], delete: ['superadmin', 'admin_asrama'], scoped: true },
  pegawai: { read: STAFF_ROLES, write: ['superadmin', 'admin_asrama'], delete: ['superadmin'] },
  asrama: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama'], delete: ['superadmin', 'admin_asrama'] },
  blok: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama'], delete: ['superadmin', 'admin_asrama'] },
  kamar: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama', 'musyrif'], delete: ['superadmin', 'admin_asrama'] },
  penempatan_santri: { read: STAFF_ROLES, write: ['superadmin', 'admin_asrama'], delete: ['superadmin'] },
  kebersihan: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama', 'musyrif'], delete: ['superadmin', 'admin_asrama'] },
  kegiatan: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama'], delete: ['superadmin'] },
  absensi: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama', 'musyrif', 'wali_kelas'], delete: ['superadmin', 'admin_asrama'], scoped: true },
  halaqah: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama', 'ustadz_tahfidz'], delete: ['superadmin', 'admin_asrama'] },
  tahfidz: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'ustadz_tahfidz', 'pimpinan'], delete: ['superadmin', 'ustadz_tahfidz'], scoped: true },
  pelanggaran: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama', 'musyrif', 'wali_kelas'], delete: ['superadmin', 'admin_asrama'], scoped: true },
  pembinaan: { read: STAFF_ROLES, write: ['superadmin', 'admin_asrama', 'musyrif', 'wali_kelas'], delete: ['superadmin', 'admin_asrama'] },
  perizinan: { read: ALL_ACTIVE_ROLES, write: ALL_ACTIVE_ROLES, delete: ['superadmin', 'admin_asrama'], scoped: true },
  pembayaran: { read: ['superadmin', 'pimpinan', 'bendahara', 'admin_asrama', 'wali_santri', 'santri'], write: ['superadmin', 'bendahara'], delete: ['superadmin', 'bendahara'], scoped: true },
  transaksi_keuangan: { read: ['superadmin', 'pimpinan', 'bendahara'], write: ['superadmin', 'bendahara'], delete: ['superadmin'] },
  kesehatan: { read: ['superadmin', 'pimpinan', 'admin_asrama', 'kesehatan', 'musyrif', 'wali_santri', 'santri'], write: ['superadmin', 'kesehatan', 'admin_asrama'], delete: ['superadmin', 'kesehatan'], scoped: true },
  obat: { read: STAFF_ROLES, write: ['superadmin', 'kesehatan'], delete: ['superadmin', 'kesehatan'] },
  pengumuman: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'pimpinan', 'admin_asrama', 'musyrif', 'ustadz_tahfidz', 'bendahara', 'kesehatan'], delete: ['superadmin', 'pimpinan', 'admin_asrama'] },
  jadwal: { read: ALL_ACTIVE_ROLES, write: ['superadmin', 'admin_asrama', 'musyrif', 'ustadz_tahfidz'], delete: ['superadmin', 'admin_asrama'] },
  activity_logs: { read: ['superadmin', 'pimpinan'], write: ALL_ACTIVE_ROLES, delete: ['superadmin'] },
  pengaturan: { read: ALL_ACTIVE_ROLES, write: ['superadmin'], delete: ['superadmin'] },
};

interface AuthedRequest extends Request {
  user?: ServerUser;
}

const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk kembali.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesi telah berakhir. Silakan masuk kembali.' });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.uid === payload.uid);
  if (!user || user.status !== 'aktif' || user.tokenVersion !== payload.tv) {
    res.status(401).json({ error: 'Akun tidak aktif atau sesi sudah tidak berlaku.' });
    return;
  }
  req.user = user;
  next();
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// Safe non-sensitive role directory for the login & first-run activation form
app.get('/api/auth/accounts', (_req, res) => {
  const store = loadStore();
  const superEnvConfigured = Boolean(process.env.SUPERADMIN_PASSWORD && process.env.SUPERADMIN_PASSWORD.length >= 1);
  res.json({
    accounts: store.users.map((u) => ({
      uid: u.uid,
      username: u.username,
      email: u.email,
      displayName: u.displayName,
      role: u.role,
      status: u.status,
      claimed: u.role === 'superadmin' && superEnvConfigured ? true : Boolean(u.passwordHash),
    })),
  });
});

// First-run password activation (locks automatically once claimed)
app.post('/api/auth/claim', (req, res) => {
  const schema = z.object({
    identifier: z.string().min(2).max(160),
    password: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Username/email wajib diisi dan kata sandi minimal 8 karakter.' });
    return;
  }
  const idLower = parsed.data.identifier.trim().toLowerCase();
  const store = loadStore();
  const user = store.users.find(
    (u) => u.email.toLowerCase() === idLower || u.username.toLowerCase() === idLower,
  );
  if (!user) {
    res.status(404).json({ error: 'Akun tidak ditemukan.' });
    return;
  }
  if (user.role === 'superadmin' && process.env.SUPERADMIN_PASSWORD) {
    res.status(409).json({ error: 'Kata sandi Superadmin telah dikonfigurasi di server.' });
    return;
  }
  if (user.passwordHash) {
    res.status(409).json({ error: 'Kata sandi akun ini sudah diaktifkan. Silakan langsung masuk.' });
    return;
  }
  user.passwordHash = hashPassword(parsed.data.password);
  user.tokenVersion += 1;
  user.updatedAt = new Date().toISOString();
  store.collections.activity_logs = store.collections.activity_logs || [];
  store.collections.activity_logs.unshift({
    id: `log_${crypto.randomBytes(6).toString('hex')}`,
    actorUid: user.uid,
    actorName: user.displayName,
    actorRole: user.role,
    action: 'CLAIM_PASSWORD',
    module: 'Auth',
    detail: `Aktivasi kata sandi awal untuk akun ${user.username}`,
    timestamp: new Date().toISOString(),
  });
  saveStore(store);

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// Username or Email + Password login
app.post('/api/auth/login', (req, res) => {
  const schema = z.object({
    identifier: z.string().min(1).max(160),
    password: z.string().min(1).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Masukkan username/email dan kata sandi.' });
    return;
  }
  const idLower = parsed.data.identifier.trim().toLowerCase();
  const store = loadStore();
  const user = store.users.find(
    (u) => u.email.toLowerCase() === idLower || u.username.toLowerCase() === idLower,
  );
  if (!user) {
    res.status(401).json({ error: 'Username/email atau kata sandi tidak sesuai.' });
    return;
  }
  if (user.status !== 'aktif') {
    res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh Superadmin.' });
    return;
  }

  let valid = false;
  if (user.role === 'superadmin' && process.env.SUPERADMIN_PASSWORD) {
    const a = Buffer.from(parsed.data.password);
    const b = Buffer.from(process.env.SUPERADMIN_PASSWORD);
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else if (!user.passwordHash) {
    res.status(409).json({
      error: 'Kata sandi akun ini belum diatur. Gunakan tab Aktivasi Akun Role untuk membuat kata sandi pertama kali.',
      needsClaim: true,
    });
    return;
  } else {
    valid = verifyPassword(parsed.data.password, user.passwordHash);
  }

  if (!valid) {
    res.status(401).json({ error: 'Username/email atau kata sandi tidak sesuai.' });
    return;
  }

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: publicUser(req.user!) });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const u = store.users.find((x) => x.uid === req.user!.uid);
  if (u) {
    u.tokenVersion += 1;
    saveStore(store);
  }
  res.json({ ok: true });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    displayName: z.string().min(1).max(120).optional(),
    phone: z.string().max(32).optional(),
    username: z.string().min(3).max(64).regex(/^[a-zA-Z0-9._-]+$/).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data profil tidak valid.' });
    return;
  }
  const store = loadStore();
  const u = store.users.find((x) => x.uid === req.user!.uid);
  if (!u) { res.status(404).json({ error: 'Pengguna tidak ditemukan.' }); return; }

  if (parsed.data.username && parsed.data.username.toLowerCase() !== u.username.toLowerCase()) {
    const dup = store.users.some((x) => x.uid !== u.uid && x.username.toLowerCase() === parsed.data.username!.toLowerCase());
    if (dup) { res.status(409).json({ error: 'Username sudah digunakan akun lain.' }); return; }
    u.username = parsed.data.username.trim();
  }
  if (parsed.data.displayName) u.displayName = parsed.data.displayName.trim();
  if (parsed.data.phone !== undefined) u.phone = parsed.data.phone.trim();
  u.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json({ user: publicUser(u) });
});

app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1).max(128).optional(),
    newPassword: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Kata sandi baru minimal 8 karakter.' });
    return;
  }
  const store = loadStore();
  const u = store.users.find((x) => x.uid === req.user!.uid);
  if (!u) { res.status(404).json({ error: 'Pengguna tidak ditemukan.' }); return; }

  if (u.passwordHash) {
    if (!parsed.data.currentPassword || !verifyPassword(parsed.data.currentPassword, u.passwordHash)) {
      res.status(401).json({ error: 'Kata sandi saat ini wajib diisi dan harus sesuai.' });
      return;
    }
  }
  u.passwordHash = hashPassword(parsed.data.newPassword);
  u.tokenVersion += 1;
  u.updatedAt = new Date().toISOString();
  saveStore(store);
  const token = signToken(u);
  res.json({ ok: true, token });
});

// Admin User Management endpoints
app.get('/api/admin/users', requireAuth, (req: AuthedRequest, res) => {
  if (!['superadmin', 'pimpinan', 'admin_asrama'].includes(req.user!.role)) {
    res.status(403).json({ error: 'Tidak memiliki akses melihat daftar pengguna.' });
    return;
  }
  const store = loadStore();
  res.json({ items: store.users.map(publicUser) });
});

app.post('/api/admin/users', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'superadmin') {
    res.status(403).json({ error: 'Hanya Superadmin yang dapat membuat akun pengguna.' });
    return;
  }
  const schema = z.object({
    username: z.string().min(3).max(64).regex(/^[a-zA-Z0-9._-]+$/),
    email: z.string().email().max(160),
    displayName: z.string().min(1).max(120),
    role: z.enum(VALID_ROLES),
    password: z.string().min(8).max(128),
    phone: z.string().max(32).optional(),
    linkedSantriId: z.string().max(128).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data akun tidak valid. Pastikan email benar dan password minimal 8 karakter.' });
    return;
  }
  const store = loadStore();
  const exists = store.users.some(
    (u) =>
      u.email.toLowerCase() === parsed.data.email.toLowerCase() ||
      u.username.toLowerCase() === parsed.data.username.toLowerCase(),
  );
  if (exists) {
    res.status(409).json({ error: 'Email atau username sudah terdaftar.' });
    return;
  }
  const uid = `usr_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();
  const newUser: ServerUser = {
    id: uid,
    uid,
    username: parsed.data.username.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    displayName: parsed.data.displayName.trim(),
    role: parsed.data.role,
    status: 'aktif',
    phone: parsed.data.phone || '',
    linkedSantriId: parsed.data.linkedSantriId || '',
    linkedPegawaiId: '',
    passwordHash: hashPassword(parsed.data.password),
    tokenVersion: 1,
    createdAt: now,
    updatedAt: now,
  };
  store.users.push(newUser);
  saveStore(store);
  res.status(201).json({ user: publicUser(newUser) });
});

app.patch('/api/admin/users/:uid', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'superadmin') {
    res.status(403).json({ error: 'Hanya Superadmin yang dapat mengubah akun pengguna.' });
    return;
  }
  const schema = z.object({
    role: z.enum(VALID_ROLES).optional(),
    status: z.enum(['aktif', 'nonaktif']).optional(),
    displayName: z.string().min(1).max(120).optional(),
    linkedSantriId: z.string().max(128).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Perubahan data akun tidak valid.' });
    return;
  }
  const store = loadStore();
  const u = store.users.find((x) => x.uid === req.params.uid);
  if (!u) { res.status(404).json({ error: 'Akun tidak ditemukan.' }); return; }

  if (parsed.data.role && u.uid !== req.user!.uid) u.role = parsed.data.role;
  if (parsed.data.status && u.uid !== req.user!.uid) {
    u.status = parsed.data.status;
    if (parsed.data.status === 'nonaktif') u.tokenVersion += 1;
  }
  if (parsed.data.displayName) u.displayName = parsed.data.displayName.trim();
  if (parsed.data.linkedSantriId !== undefined) {
    u.linkedSantriId = parsed.data.linkedSantriId;
    if (parsed.data.linkedSantriId) {
      const sanList = store.collections.santri || [];
      const san = sanList.find((s) => s.id === parsed.data.linkedSantriId);
      if (san) {
        if (u.role === 'wali_santri') san.waliUid = u.uid;
        if (u.role === 'santri') san.santriUid = u.uid;
      }
    }
  }
  u.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json({ user: publicUser(u) });
});

app.post('/api/admin/users/:uid/password', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'superadmin') {
    res.status(403).json({ error: 'Hanya Superadmin yang dapat mengatur ulang kata sandi pengguna.' });
    return;
  }
  const schema = z.object({ password: z.string().min(8).max(128) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Kata sandi baru minimal 8 karakter.' });
    return;
  }
  const store = loadStore();
  const u = store.users.find((x) => x.uid === req.params.uid);
  if (!u) { res.status(404).json({ error: 'Akun tidak ditemukan.' }); return; }
  u.passwordHash = hashPassword(parsed.data.password);
  u.tokenVersion += 1;
  u.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json({ ok: true });
});

app.delete('/api/admin/users/:uid', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'superadmin') {
    res.status(403).json({ error: 'Hanya Superadmin yang dapat menghapus akun.' });
    return;
  }
  if (req.params.uid === req.user!.uid) {
    res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang digunakan.' });
    return;
  }
  const store = loadStore();
  const idx = store.users.findIndex((x) => x.uid === req.params.uid);
  if (idx === -1) { res.status(404).json({ error: 'Akun tidak ditemukan.' }); return; }
  store.users.splice(idx, 1);
  saveStore(store);
  res.json({ ok: true });
});

// Reset / seed demo collections (Superadmin only, preserves user accounts)
app.post('/api/admin/seed-demo', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'superadmin') {
    res.status(403).json({ error: 'Hanya Superadmin yang dapat memuat ulang data contoh.' });
    return;
  }
  const store = loadStore();
  store.collections = buildSeedCollections();
  saveStore(store);
  const totalDocs = Object.values(store.collections).reduce((sum, arr) => sum + arr.length, 0);
  res.json({ ok: true, totalDocs });
});

// Scoped & RBAC-enforced Collection CRUD API
app.get('/api/data/:collection', requireAuth, (req: AuthedRequest, res) => {
  const col = req.params.collection;
  const policy = COLLECTION_POLICIES[col];
  if (!policy) { res.status(404).json({ error: 'Koleksi tidak ditemukan.' }); return; }
  if (!policy.read.includes(req.user!.role)) {
    res.status(403).json({ error: 'Anda tidak memiliki izin membaca data ini.' });
    return;
  }
  const store = loadStore();
  let items = store.collections[col] || [];
  if (policy.scoped && req.user!.role === 'wali_santri') {
    items = items.filter((item) => item.waliUid === req.user!.uid || (req.user!.linkedSantriId && (item.santriId === req.user!.linkedSantriId || item.id === req.user!.linkedSantriId)));
  } else if (policy.scoped && req.user!.role === 'santri') {
    items = items.filter((item) => item.santriUid === req.user!.uid || (req.user!.linkedSantriId && (item.santriId === req.user!.linkedSantriId || item.id === req.user!.linkedSantriId)));
  }
  const limitParam = Math.min(500, Math.max(1, Number(req.query.limit) || 250));
  res.json({ items: items.slice(0, limitParam) });
});

app.get('/api/data/:collection/:id', requireAuth, (req: AuthedRequest, res) => {
  const col = req.params.collection;
  const policy = COLLECTION_POLICIES[col];
  if (!policy) { res.status(404).json({ error: 'Koleksi tidak ditemukan.' }); return; }
  if (!policy.read.includes(req.user!.role)) {
    res.status(403).json({ error: 'Tidak memiliki izin membaca data ini.' });
    return;
  }
  const store = loadStore();
  const item = (store.collections[col] || []).find((x) => x.id === req.params.id);
  if (!item) { res.status(404).json({ error: 'Data tidak ditemukan.' }); return; }
  if (policy.scoped && (req.user!.role === 'wali_santri' || req.user!.role === 'santri')) {
    const owned =
      item.waliUid === req.user!.uid ||
      item.santriUid === req.user!.uid ||
      (req.user!.linkedSantriId && (item.santriId === req.user!.linkedSantriId || item.id === req.user!.linkedSantriId));
    if (!owned) { res.status(403).json({ error: 'Tidak memiliki akses ke data ini.' }); return; }
  }
  res.json({ item });
});

app.post('/api/data/:collection', requireAuth, (req: AuthedRequest, res) => {
  const col = req.params.collection;
  const policy = COLLECTION_POLICIES[col];
  if (!policy) { res.status(404).json({ error: 'Koleksi tidak ditemukan.' }); return; }
  if (!policy.write.includes(req.user!.role)) {
    res.status(403).json({ error: 'Anda tidak memiliki izin menambahkan data ini.' });
    return;
  }
  const body = sanitizeRecord((req.body?.data ?? req.body ?? {}) as Record<string, unknown>);
  if (col === 'perizinan' && ['wali_santri', 'santri'].includes(req.user!.role)) {
    body.status = 'Diajukan';
    body.pemohonUid = req.user!.uid;
    if (req.user!.role === 'wali_santri') body.waliUid = req.user!.uid;
    if (req.user!.role === 'santri') body.santriUid = req.user!.uid;
  }
  if (col === 'activity_logs') {
    body.actorUid = req.user!.uid;
    body.actorName = req.user!.displayName;
    body.actorRole = req.user!.role;
  }
  const customId = typeof req.body?.customId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(req.body.customId)
    ? req.body.customId
    : undefined;

  const store = loadStore();
  const list = store.collections[col] || [];
  const id = customId || `${col.slice(0, 3)}_${crypto.randomBytes(6).toString('hex')}`;
  const record: StoredRecord = { ...body, id };
  const existingIdx = list.findIndex((x) => x.id === id);
  if (existingIdx >= 0) {
    list[existingIdx] = record;
  } else {
    list.unshift(record);
  }
  store.collections[col] = list;
  saveStore(store);
  res.status(201).json({ id, item: record });
});

app.patch('/api/data/:collection/:id', requireAuth, (req: AuthedRequest, res) => {
  const col = req.params.collection;
  const policy = COLLECTION_POLICIES[col];
  if (!policy || col === 'activity_logs') {
    res.status(403).json({ error: 'Operasi ubah tidak diizinkan.' });
    return;
  }
  if (!policy.write.includes(req.user!.role) || ['wali_santri', 'santri'].includes(req.user!.role)) {
    res.status(403).json({ error: 'Anda tidak memiliki izin mengubah data ini.' });
    return;
  }
  const store = loadStore();
  const list = store.collections[col] || [];
  const idx = list.findIndex((x) => x.id === req.params.id);
  if (idx === -1) { res.status(404).json({ error: 'Data tidak ditemukan.' }); return; }
  const patch = sanitizeRecord((req.body ?? {}) as Record<string, unknown>);
  delete patch.id;
  list[idx] = { ...list[idx], ...patch };
  store.collections[col] = list;
  saveStore(store);
  res.json({ item: list[idx] });
});

app.delete('/api/data/:collection/:id', requireAuth, (req: AuthedRequest, res) => {
  const col = req.params.collection;
  const policy = COLLECTION_POLICIES[col];
  if (!policy) { res.status(404).json({ error: 'Koleksi tidak ditemukan.' }); return; }
  if (!policy.delete.includes(req.user!.role)) {
    res.status(403).json({ error: 'Anda tidak memiliki izin menghapus data ini.' });
    return;
  }
  const store = loadStore();
  const list = store.collections[col] || [];
  const idx = list.findIndex((x) => x.id === req.params.id);
  if (idx === -1) { res.status(404).json({ error: 'Data tidak ditemukan.' }); return; }
  list.splice(idx, 1);
  store.collections[col] = list;
  saveStore(store);
  res.json({ ok: true });
});

async function startServer() {
  // Initialize store on boot so all 10 role accounts & demo data exist immediately
  loadStore();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIM Asrama server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
