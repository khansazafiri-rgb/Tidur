// Menghubungkan akun STRIKE dengan akun Discord lewat OAuth2 Authorization Code (scope `identify`).
// Token Discord milik pengguna tidak disimpan: hanya dipakai sekali untuk membaca identitas lalu dicabut.
import crypto from 'node:crypto';
import { config, isSnowflake } from '../../config.js';
import { tx } from '../../db.js';
import { sha256 } from '../auth.js';
import { audit } from '../audit.js';
import { enqueueSync } from './queue.js';

const API = 'https://discord.com/api/v10';
const STATE_MINUTES = 10;

export const oauth = { fetch: (...args) => fetch(...args) };

export function createState(db, userId, sessionHash) {
  const state = crypto.randomBytes(24).toString('base64url');
  db.prepare('DELETE FROM discord_oauth_states WHERE user_id = ?').run(userId);
  db.prepare('INSERT INTO discord_oauth_states(state_hash, user_id, session_hash, expires_at) VALUES (?, ?, ?, ?)')
    .run(sha256(state), userId, sessionHash, new Date(Date.now() + STATE_MINUTES * 60_000).toISOString());
  return state;
}

/** State sekali pakai, hanya sah untuk pengguna DAN sesi login yang memulainya. */
export function consumeState(db, state, userId, sessionHash) {
  if (!state) return false;
  const hash = sha256(String(state));
  const row = db.prepare('SELECT * FROM discord_oauth_states WHERE state_hash = ?').get(hash);
  if (!row || row.user_id !== userId || row.session_hash !== sessionHash) return false;
  db.prepare('DELETE FROM discord_oauth_states WHERE state_hash = ?').run(hash);
  return row.expires_at > new Date().toISOString();
}

export function authorizeUrl(state) {
  const params = new URLSearchParams({
    client_id: config.discord.clientId,
    redirect_uri: config.discord.redirectUri,
    response_type: 'code',
    scope: 'identify',
    state,
    prompt: 'consent',
  });
  return `https://discord.com/oauth2/authorize?${params}`;
}

function form(data) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.discord.clientId, client_secret: config.discord.clientSecret, ...data }),
    signal: AbortSignal.timeout(10_000),
  };
}

export async function fetchDiscordIdentity(code) {
  const tokenRes = await oauth.fetch(`${API}/oauth2/token`, form({
    grant_type: 'authorization_code', code, redirect_uri: config.discord.redirectUri,
  }));
  if (!tokenRes.ok) throw new Error(`penukaran kode ditolak (${tokenRes.status})`);
  const token = await tokenRes.json();
  try {
    const meRes = await oauth.fetch(`${API}/users/@me`, {
      headers: { Authorization: `Bearer ${token.access_token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!meRes.ok) throw new Error(`identitas tidak bisa dibaca (${meRes.status})`);
    const me = await meRes.json();
    if (!isSnowflake(me.id)) throw new Error('identitas Discord tidak valid');
    return { id: me.id, username: String(me.username || '').slice(0, 64), globalName: String(me.global_name || '').slice(0, 64) };
  } finally {
    oauth.fetch(`${API}/oauth2/token/revoke`, form({ token: token.access_token, token_type_hint: 'access_token' })).catch(() => {});
  }
}

export function getLink(db, userId) {
  return db.prepare('SELECT discord_user_id, username, global_name, linked_at FROM discord_links WHERE user_id = ?').get(userId) || null;
}

/** Satu akun Discord untuk satu akun STRIKE, dan sebaliknya. Ganti akun harus lewat "putuskan" dulu. */
export function linkAccount(db, userId, identity) {
  return tx(db, () => {
    const reject = (code) => {
      audit(db, { actorType: 'user', actorId: userId, action: 'discord.link_rejected', userId, discordId: identity.id, detail: { code } });
      return { ok: false, code };
    };
    const other = db.prepare('SELECT user_id FROM discord_links WHERE discord_user_id = ?').get(identity.id);
    if (other && other.user_id !== userId) return reject('discord_taken');
    const mine = getLink(db, userId);
    if (mine && mine.discord_user_id !== identity.id) return reject('disconnect_first');
    db.prepare(`INSERT INTO discord_links(user_id, discord_user_id, username, global_name) VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET username = excluded.username, global_name = excluded.global_name`)
      .run(userId, identity.id, identity.username, identity.globalName);
    audit(db, { actorType: 'user', actorId: userId, action: 'discord.linked', userId, discordId: identity.id });
    enqueueSync(db, identity.id, 'akun dihubungkan');
    return { ok: true };
  });
}

function removeLink(db, userId, reason) {
  const link = getLink(db, userId);
  if (!link) return null;
  db.prepare('DELETE FROM discord_links WHERE user_id = ?').run(userId);
  // Tugas ini bertahan sampai role terverifikasi dan membership benar-benar tercabut.
  enqueueSync(db, link.discord_user_id, reason);
  return link;
}

export function unlinkAccount(db, userId, { actorType = 'user', actorId = userId } = {}) {
  return tx(db, () => {
    const link = removeLink(db, userId, 'akun dilepas');
    if (link) audit(db, { actorType, actorId, action: 'discord.unlinked', userId, discordId: link.discord_user_id });
    return !!link;
  });
}

/**
 * Panggil SEBELUM email ditandai terverifikasi lewat atur ulang sandi atau masuk dengan Google.
 * Bila akun belum pernah terverifikasi, pembuatnya belum terbukti pemilik email itu, jadi Discord yang
 * ia tautkan tidak boleh ikut mewarisi akses pemilik aslinya.
 */
export function dropUnprovenLink(db, userId) {
  const u = db.prepare('SELECT email_verified FROM users WHERE id = ?').get(userId);
  if (u && !u.email_verified) unlinkAccount(db, userId, { actorType: 'system', actorId: null });
}

/** Dipanggil di dalam transaksi hapus akun: cabut role, lalu buang jejak identitas dari catatan. */
export function forgetDiscordForDeletedUser(db, userId) {
  const link = removeLink(db, userId, 'akun STRIKE dihapus');
  db.prepare('UPDATE audit_log SET target_user_id = NULL, discord_user_id = NULL, detail = \'{}\' WHERE target_user_id = ?').run(userId);
  db.prepare('UPDATE audit_log SET actor_id = NULL WHERE actor_id = ?').run(userId);
  if (link) db.prepare('DELETE FROM discord_sync_failures WHERE discord_user_id = ?').run(link.discord_user_id);
}
