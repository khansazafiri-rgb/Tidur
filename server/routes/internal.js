// API khusus bot Discord di VPS yang sama: /api/internal/discord
// Dua pagar: hanya bisa dipanggil langsung dari mesin ini (bukan lewat Caddy), dan wajib membawa
// STRIKE_INTERNAL_TOKEN. Jawabannya tidak pernah memuat email atau data latihan.
import crypto from 'node:crypto';
import express from 'express';
import { config, isSnowflake } from '../config.js';
import { getDb } from '../db.js';
import { rateLimit } from '../lib/ratelimit.js';
import { audit } from '../lib/audit.js';
import { accountState } from '../lib/discord/sync.js';
import { enqueueSync } from '../lib/discord/queue.js';

export const internalRouter = express.Router();
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const digest = (s) => crypto.createHash('sha256').update(s).digest();

internalRouter.use((req, res, next) => {
  const secret = config.discord.internalToken;
  const direct = !req.get('x-forwarded-for') && LOOPBACK.has(req.socket.remoteAddress);
  if (secret.length < 32 || !direct) return res.status(404).json({ error: 'Alamat API tidak ditemukan.' });
  next();
});
internalRouter.use(rateLimit({ name: 'internal', windowMs: 60_000, max: 300 }));
internalRouter.use((req, res, next) => {
  const given = String(req.get('authorization') || '').replace(/^Bearer /, '');
  if (!crypto.timingSafeEqual(digest(given), digest(config.discord.internalToken))) {
    return res.status(401).json({ error: 'Kunci internal tidak cocok.' });
  }
  next();
});

internalRouter.param('id', (req, res, next, id) => (isSnowflake(id) ? next() : res.status(400).json({ error: 'ID Discord tidak valid.' })));

internalRouter.get('/members/:id', (req, res) => {
  const db = getDb();
  const state = accountState(db, config.discord, req.params.id);
  if (!state.linked) return res.json({ linked: false });
  const name = db.prepare('SELECT display_name FROM profiles WHERE user_id = ?').get(state.userId)?.display_name || '';
  const sync = db.prepare('SELECT status, last_success_at FROM discord_sync_state WHERE discord_user_id = ?').get(req.params.id);
  res.json({
    linked: true,
    display_name: name,
    verified: state.verified,
    membership: { tier: state.tier, expires_at: state.expires_at },
    sync: sync || null,
  });
});

internalRouter.post('/members/:id/sync', (req, res) => {
  const db = getDb();
  const linked = db.prepare('SELECT user_id FROM discord_links WHERE discord_user_id = ?').get(req.params.id);
  if (!linked) return res.json({ queued: false });
  enqueueSync(db, req.params.id, 'diminta bot');
  audit(db, { actorType: 'bot', action: 'discord.sync_requested', userId: linked.user_id, discordId: req.params.id });
  res.json({ queued: true });
});
