import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ActiveUserRole, UserRole } from '../src/types/index.ts';
import { buildSeedCollections, type StoredRecord } from './seedData.ts';

export interface ServerUser {
  id: string;
  uid: string;
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'aktif' | 'nonaktif';
  phone?: string;
  linkedSantriId?: string;
  linkedPegawaiId?: string;
  passwordHash: string | null;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseState {
  users: ServerUser[];
  collections: Record<string, StoredRecord[]>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'sim-asrama-store.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createInitialRoleAccounts(): ServerUser[] {
  const now = new Date().toISOString();
  const defs: Array<{
    uid: string;
    username: string;
    email: string;
    displayName: string;
    role: ActiveUserRole;
    linkedSantriId?: string;
    linkedPegawaiId?: string;
  }> = [
    {
      uid: 'usr_superadmin',
      username: 'superadmin',
      email: 'superadmin@smkitlqbs.sch.id',
      displayName: 'Superadmin Pesantren',
      role: 'superadmin',
    },
    {
      uid: 'usr_pimpinan',
      username: 'pimpinan',
      email: 'pimpinan@smkitlqbs.sch.id',
      displayName: 'KH. Ahmad Fauzi, M.Pd.I',
      role: 'pimpinan',
    },
    {
      uid: 'usr_admin_asrama',
      username: 'adminasrama',
      email: 'admin.asrama@smkitlqbs.sch.id',
      displayName: 'Ust. Muhammad Ridwan, S.Pd.I',
      role: 'admin_asrama',
      linkedPegawaiId: 'peg_01',
    },
    {
      uid: 'usr_musyrif',
      username: 'musyrif',
      email: 'musyrif@smkitlqbs.sch.id',
      displayName: 'Ust. Hendra Saputra',
      role: 'musyrif',
      linkedPegawaiId: 'peg_02',
    },
    {
      uid: 'usr_tahfidz',
      username: 'tahfidz',
      email: 'tahfidz@smkitlqbs.sch.id',
      displayName: 'Ust. Abdul Aziz, Al-Hafidz',
      role: 'ustadz_tahfidz',
      linkedPegawaiId: 'peg_04',
    },
    {
      uid: 'usr_bendahara',
      username: 'bendahara',
      email: 'bendahara@smkitlqbs.sch.id',
      displayName: 'Rina Kurniawati, S.E.',
      role: 'bendahara',
      linkedPegawaiId: 'peg_06',
    },
    {
      uid: 'usr_kesehatan',
      username: 'kesehatan',
      email: 'kesehatan@smkitlqbs.sch.id',
      displayName: 'dr. Farhan Pratama',
      role: 'kesehatan',
      linkedPegawaiId: 'peg_07',
    },
    {
      uid: 'usr_walikelas',
      username: 'walikelas',
      email: 'walikelas@smkitlqbs.sch.id',
      displayName: 'Arif Budiman, S.Kom.',
      role: 'wali_kelas',
      linkedPegawaiId: 'peg_08',
    },
    {
      uid: 'usr_walisantri',
      username: 'walisantri',
      email: 'walisantri@smkitlqbs.sch.id',
      displayName: 'H. Bambang Sutrisno (Wali Ahmad Zaki)',
      role: 'wali_santri',
      linkedSantriId: 'san_01',
    },
    {
      uid: 'usr_santri',
      username: 'santri',
      email: 'santri@smkitlqbs.sch.id',
      displayName: 'Ahmad Zaki Al-Mubarok',
      role: 'santri',
      linkedSantriId: 'san_01',
    },
  ];

  return defs.map((d) => ({
    id: d.uid,
    uid: d.uid,
    username: d.username,
    email: d.email,
    displayName: d.displayName,
    role: d.role,
    status: 'aktif',
    phone: '',
    linkedSantriId: d.linkedSantriId || '',
    linkedPegawaiId: d.linkedPegawaiId || '',
    passwordHash: null, // User-chosen password claimed securely via first-run setup or set by Superadmin (zero hardcoded passwords)
    tokenVersion: 1,
    createdAt: now,
    updatedAt: now,
  }));
}

export function publicUser(u: ServerUser) {
  return {
    id: u.id,
    uid: u.uid,
    username: u.username,
    email: u.email,
    displayName: u.displayName,
    role: u.role,
    status: u.status,
    phone: u.phone || '',
    linkedSantriId: u.linkedSantriId || '',
    linkedPegawaiId: u.linkedPegawaiId || '',
    hasPassword: Boolean(u.passwordHash),
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

let cachedState: DatabaseState | null = null;

export function loadStore(): DatabaseState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.users) && parsed.collections) {
        cachedState = parsed;
        return cachedState;
      }
    }
  } catch (err) {
    console.error('Gagal membaca store, membuat store awal baru:', err);
  }

  cachedState = {
    users: createInitialRoleAccounts(),
    collections: buildSeedCollections(),
  };
  saveStore(cachedState);
  return cachedState;
}

export function saveStore(state: DatabaseState): void {
  cachedState = state;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}
