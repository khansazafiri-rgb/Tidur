// Membership berbayar. Tidak ada jalur yang menerima klaim dari pengguna: baris hanya dibuat oleh pemilik
// (bukti diperiksa manusia, dicatat di audit) atau oleh adapter pembayaran yang sudah memverifikasi penyedia.
import { tx, uid, nowIso } from '../db.js';
import { audit } from './audit.js';
import { enqueueForUser } from './discord/queue.js';

export class EntitlementError extends Error {}

const MAX_MONTHS = 36;

function parseDate(value, label) {
  const d = value instanceof Date ? value : new Date(String(value || ''));
  if (Number.isNaN(d.getTime())) throw new EntitlementError(`${label} tidak valid.`);
  return d;
}

function period(startsAt, endsAt) {
  const start = parseDate(startsAt ?? new Date(), 'Tanggal mulai');
  const end = parseDate(endsAt, 'Tanggal berakhir');
  if (end <= start) throw new EntitlementError('Tanggal berakhir harus setelah tanggal mulai.');
  if (end - start > MAX_MONTHS * 31 * 864e5) throw new EntitlementError(`Masa membership maksimal ${MAX_MONTHS} bulan per pemberian.`);
  return { start: start.toISOString(), end: end.toISOString() };
}

function requireUserRow(db, userId) {
  if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(userId)) throw new EntitlementError('Pengguna tidak ditemukan.');
}

/** Tingkat membership saat ini. `expires_at` menyambung masa berikutnya yang sudah dibayar (perpanjangan). */
export function membershipFor(db, userId, now = new Date()) {
  const rows = db.prepare('SELECT starts_at, ends_at FROM entitlements WHERE user_id = ? AND revoked_at IS NULL AND ends_at > ? ORDER BY starts_at')
    .all(userId, now.toISOString());
  let until = now.toISOString();
  for (const r of rows) if (r.starts_at <= until && r.ends_at > until) until = r.ends_at;
  const active = until > now.toISOString();
  return { tier: active ? 'super' : 'free', expires_at: active ? until : null };
}

export function grantByAdmin(db, { userId, startsAt, endsAt, note, actorId }) {
  requireUserRow(db, userId);
  const reason = String(note || '').trim().slice(0, 300);
  if (reason.length < 3) throw new EntitlementError('Isi catatan bukti atau alasan pemberian.');
  const { start, end } = period(startsAt, endsAt);
  const id = uid('ent_');
  tx(db, () => {
    db.prepare(`INSERT INTO entitlements(id, user_id, source, provider, external_ref, starts_at, ends_at, note, created_by)
      VALUES (?, ?, 'admin', 'manual', ?, ?, ?, ?, ?)`).run(id, userId, id, start, end, reason, actorId);
    audit(db, { actorType: 'admin', actorId, action: 'entitlement.granted', userId, detail: { id, starts_at: start, ends_at: end } });
    enqueueForUser(db, userId, 'membership diberikan');
  });
  return id;
}

export function revokeEntitlement(db, { id, actorId, actorType = 'admin' }) {
  const row = db.prepare('SELECT * FROM entitlements WHERE id = ?').get(id);
  if (!row) throw new EntitlementError('Membership tidak ditemukan.');
  if (row.revoked_at) return false;
  tx(db, () => {
    db.prepare('UPDATE entitlements SET revoked_at = ? WHERE id = ?').run(nowIso(), id);
    audit(db, { actorType, actorId, action: 'entitlement.revoked', userId: row.user_id, detail: { id } });
    enqueueForUser(db, row.user_id, 'membership dicabut');
  });
  return true;
}

function providerName(provider) {
  const p = String(provider || '').trim().toLowerCase();
  if (!/^[a-z0-9_-]{2,30}$/.test(p) || p === 'manual') throw new EntitlementError('Nama penyedia pembayaran tidak valid.');
  return p;
}

/**
 * Catat pembayaran yang SUDAH diverifikasi server-ke-server. Jangan panggil dengan data dari browser.
 * Idempoten per (provider, externalRef): notifikasi yang terkirim ulang tidak menambah masa.
 */
export function applyVerifiedPayment(db, { provider, externalRef, userId, startsAt, endsAt }) {
  const name = providerName(provider);
  const ref = String(externalRef || '').trim().slice(0, 200);
  if (!ref) throw new EntitlementError('Referensi transaksi kosong.');
  requireUserRow(db, userId);
  const { start, end } = period(startsAt, endsAt);
  return tx(db, () => {
    if (db.prepare('SELECT 1 FROM entitlements WHERE provider = ? AND external_ref = ?').get(name, ref)) return { applied: false };
    const id = uid('ent_');
    db.prepare(`INSERT INTO entitlements(id, user_id, source, provider, external_ref, starts_at, ends_at)
      VALUES (?, ?, 'payment', ?, ?, ?, ?)`).run(id, userId, name, ref, start, end);
    audit(db, { actorType: 'payment', actorId: name, action: 'payment.applied', userId, detail: { id, external_ref: ref, ends_at: end } });
    enqueueForUser(db, userId, 'pembayaran terverifikasi');
    return { applied: true, id };
  });
}

/** Pengembalian dana atau pembatalan yang sudah diverifikasi. */
export function revokeVerifiedPayment(db, { provider, externalRef }) {
  const name = providerName(provider);
  const row = db.prepare('SELECT id FROM entitlements WHERE provider = ? AND external_ref = ?').get(name, String(externalRef || '').trim());
  if (!row) return { revoked: false, unknown: true };
  return { revoked: revokeEntitlement(db, { id: row.id, actorId: name, actorType: 'payment' }) };
}
