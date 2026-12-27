// Panel admin Discord: /api/admin/discord. Memuat email dan identitas Discord, jadi khusus pemilik.
import express from 'express';
import { config, discordLinkingEnabled, discordSyncEnabled } from '../config.js';
import { getDb, parseJson } from '../db.js';
import { requireRole } from '../lib/auth.js';
import { audit } from '../lib/audit.js';
import { EntitlementError, grantByAdmin, membershipFor, revokeEntitlement } from '../lib/entitlements.js';
import { enqueueAll, enqueueForUser } from '../lib/discord/queue.js';
import { workerStatus } from '../lib/discord/worker.js';
import { rateLimit } from '../lib/ratelimit.js';

export const adminDiscordRouter = express.Router();
adminDiscordRouter.use(requireRole('owner'));
const writeLimit = rateLimit({ name: 'admin-discord', windowMs: 60_000, max: 30, key: 'user' });
const page = (req) => ({ limit: Math.min(200, Math.max(1, Number(req.query.limit) || 100)), offset: Math.max(0, Number(req.query.offset) || 0) });

adminDiscordRouter.get('/overview', (_req, res) => {
  const db = getDb();
  const count = (sql) => db.prepare(sql).get().n;
  res.json({
    config: {
      linking: discordLinkingEnabled(),
      sync: discordSyncEnabled(),
      internal_api: config.discord.internalToken.length >= 32,
      dry_run: config.discord.dryRun,
    },
    worker: workerStatus,
    counts: {
      linked: count('SELECT COUNT(*) AS n FROM discord_links'),
      pending_jobs: count("SELECT COUNT(*) AS n FROM discord_jobs WHERE status != 'dead'"),
      failed_jobs: count("SELECT COUNT(*) AS n FROM discord_jobs WHERE status = 'dead'"),
      errors: count("SELECT COUNT(*) AS n FROM discord_sync_state WHERE status = 'error'"),
      super_active: db.prepare('SELECT COUNT(DISTINCT user_id) AS n FROM entitlements WHERE revoked_at IS NULL AND starts_at <= ? AND ends_at > ?')
        .get(new Date().toISOString(), new Date().toISOString()).n,
    },
  });
});

adminDiscordRouter.get('/accounts', (req, res) => {
  const db = getDb();
  const { limit, offset } = page(req);
  const rows = db.prepare(`SELECT l.user_id, l.discord_user_id, l.username, l.global_name, l.linked_at, u.email, u.email_verified, p.display_name,
      s.status, s.last_attempt_at, s.last_success_at, s.last_error
    FROM discord_links l JOIN users u ON u.id = l.user_id JOIN profiles p ON p.user_id = l.user_id
    LEFT JOIN discord_sync_state s ON s.discord_user_id = l.discord_user_id
    ORDER BY (s.status = 'error') DESC, l.linked_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  const total = db.prepare('SELECT COUNT(*) AS n FROM discord_links').get().n;
  res.json({ total, accounts: rows.map((r) => ({ ...r, email_verified: !!r.email_verified, membership: membershipFor(db, r.user_id) })) });
});

adminDiscordRouter.post('/accounts/:userId/resync', writeLimit, (req, res) => {
  const db = getDb();
  if (!enqueueForUser(db, req.params.userId, 'resync admin')) return res.status(404).json({ error: 'Akun ini belum terhubung ke Discord.' });
  audit(db, { actorType: 'admin', actorId: req.user.id, action: 'discord.resync_requested', userId: req.params.userId });
  res.json({ ok: true });
});

adminDiscordRouter.post('/resync-all', writeLimit, (req, res) => {
  const db = getDb();
  const queued = enqueueAll(db, 'resync semua', { priority: 1 });
  audit(db, { actorType: 'admin', actorId: req.user.id, action: 'discord.resync_all', detail: { queued } });
  res.json({ ok: true, queued });
});

adminDiscordRouter.get('/failures', (req, res) => {
  const { limit, offset } = page(req);
  const rows = getDb().prepare(`SELECT f.*, u.email FROM discord_sync_failures f
    LEFT JOIN discord_links l ON l.discord_user_id = f.discord_user_id LEFT JOIN users u ON u.id = l.user_id
    ORDER BY f.id DESC LIMIT ? OFFSET ?`).all(limit, offset);
  res.json({ failures: rows });
});

adminDiscordRouter.get('/entitlements', (req, res) => {
  const { limit, offset } = page(req);
  const now = new Date().toISOString();
  const rows = getDb().prepare(`SELECT e.id, e.user_id, u.email, e.source, e.provider, e.external_ref, e.starts_at, e.ends_at, e.revoked_at, e.note, e.created_at
    FROM entitlements e JOIN users u ON u.id = e.user_id ORDER BY e.ends_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  res.json({
    entitlements: rows.map((r) => ({
      ...r,
      state: r.revoked_at ? 'revoked' : r.ends_at <= now ? 'expired' : r.starts_at > now ? 'scheduled' : 'active',
    })),
  });
});

adminDiscordRouter.post('/entitlements', writeLimit, (req, res) => {
  const db = getDb();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) return res.status(404).json({ error: 'Pengguna dengan email itu belum terdaftar.' });
  try {
    // Tanggal dari formulir berlaku sampai akhir hari itu (WIB).
    const day = String(req.body?.ends_on || '');
    const endsAt = /^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day}T23:59:59+07:00` : req.body?.ends_at;
    const id = grantByAdmin(db, { userId: user.id, endsAt, note: req.body?.note, actorId: req.user.id });
    res.status(201).json({ ok: true, id });
  } catch (e) {
    if (!(e instanceof EntitlementError)) throw e;
    res.status(400).json({ error: e.message });
  }
});

adminDiscordRouter.post('/entitlements/:id/revoke', writeLimit, (req, res) => {
  try {
    revokeEntitlement(getDb(), { id: req.params.id, actorId: req.user.id });
    res.json({ ok: true });
  } catch (e) {
    if (!(e instanceof EntitlementError)) throw e;
    res.status(404).json({ error: e.message });
  }
});

adminDiscordRouter.get('/audit', (req, res) => {
  const { limit, offset } = page(req);
  const rows = getDb().prepare(`SELECT a.id, a.actor_type, a.action, a.discord_user_id, a.detail, a.created_at, t.email AS target_email, x.email AS actor_email
    FROM audit_log a LEFT JOIN users t ON t.id = a.target_user_id LEFT JOIN users x ON x.id = a.actor_id
    ORDER BY a.id DESC LIMIT ? OFFSET ?`).all(limit, offset);
  res.json({ entries: rows.map((r) => ({ ...r, detail: parseJson(r.detail, {}) })) });
});
