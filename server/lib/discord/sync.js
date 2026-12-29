// Menentukan role yang seharusnya dimiliki satu akun Discord berdasarkan database web, lalu menyamakannya.
import { audit } from '../audit.js';
import { membershipFor } from '../entitlements.js';

/** Syarat "Verified Member": akun terhubung dan (bawaan) email di web sudah terverifikasi. */
export function accountState(db, cfg, discordUserId, now = new Date()) {
  const row = db.prepare(`SELECT l.user_id, u.email_verified FROM discord_links l JOIN users u ON u.id = l.user_id
    WHERE l.discord_user_id = ?`).get(discordUserId);
  if (!row) return { linked: false, userId: null, verified: false, tier: null, expires_at: null };
  const verified = !cfg.requireVerifiedEmail || !!row.email_verified;
  const m = membershipFor(db, row.user_id, now);
  return { linked: true, userId: row.user_id, verified, tier: m.tier, expires_at: m.expires_at };
}

export function desiredRoles(state, roles) {
  if (!state.verified) return [roles.unverified];
  return [roles.verified, state.tier === 'super' ? roles.super : roles.free];
}

export async function reconcileMember(db, client, cfg, discordUserId, { now = () => new Date() } = {}) {
  const member = await client.getMember(discordUserId);
  // Keadaan dibaca setelah jawaban Discord datang, supaya yang diterapkan selalu yang terbaru.
  const state = accountState(db, cfg, discordUserId, now());
  const managed = Object.values(cfg.roles);
  const current = new Set((member?.roles || []).filter((r) => managed.includes(r)));
  const desired = new Set(desiredRoles(state, cfg.roles));
  const remove = [...current].filter((r) => !desired.has(r));
  const add = [...desired].filter((r) => !current.has(r));
  const names = Object.fromEntries(Object.entries(cfg.roles).map(([k, v]) => [v, k]));

  if (!cfg.dryRun) {
    // Cabut dulu supaya akses premium yang habis hilang meski penambahan berikutnya gagal.
    for (const r of remove) await client.removeRole(discordUserId, r);
    for (const r of add) await client.addRole(discordUserId, r);
  }
  const detail = { added: add.map((r) => names[r]), removed: remove.map((r) => names[r]) };
  if (state.linked && (add.length || remove.length)) {
    audit(db, { actorType: 'system', action: cfg.dryRun ? 'discord.roles_dry_run' : 'discord.roles_changed', userId: state.userId, discordId: discordUserId, detail });
  }
  return { state, applied: [...desired].map((r) => names[r]), ...detail };
}
