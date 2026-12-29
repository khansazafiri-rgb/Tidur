import express from 'express';
import { config, discordLinkingEnabled } from '../config.js';
import { getDb } from '../db.js';
import { publicUser, requireUser } from '../lib/auth.js';
import { rateLimit } from '../lib/ratelimit.js';
import { membershipFor } from '../lib/entitlements.js';
import { authorizeUrl, consumeState, createState, fetchDiscordIdentity, getLink, linkAccount, unlinkAccount } from '../lib/discord/link.js';

/** Status dan tindakan milik pengguna sendiri: /api/me/discord */
export const discordMeRouter = express.Router();
discordMeRouter.use(requireUser);
const linkLimit = rateLimit({ name: 'discord-link', windowMs: 60_000, max: 5, key: 'user' });

export function discordStatusFor(db, userId) {
  const link = getLink(db, userId);
  const sync = link && db.prepare('SELECT status, last_success_at FROM discord_sync_state WHERE discord_user_id = ?').get(link.discord_user_id);
  const user = publicUser(db, userId);
  return {
    enabled: discordLinkingEnabled(),
    link: link && { username: link.username, global_name: link.global_name, linked_at: link.linked_at },
    verified: !config.discord.requireVerifiedEmail || user.email_verified,
    membership: membershipFor(db, userId),
    sync: sync || null,
    invite_url: /^https:\/\/(discord\.gg|discord\.com)\//.test(config.discord.inviteUrl) ? config.discord.inviteUrl : null,
  };
}

discordMeRouter.get('/', (req, res) => res.json(discordStatusFor(getDb(), req.user.id)));

discordMeRouter.post('/connect', linkLimit, (req, res) => {
  if (!discordLinkingEnabled()) return res.status(404).json({ error: 'Integrasi Discord belum diaktifkan.' });
  const state = createState(getDb(), req.user.id, req.sessionTokenHash);
  res.json({ url: authorizeUrl(state) });
});

discordMeRouter.post('/disconnect', linkLimit, (req, res) => {
  const db = getDb();
  unlinkAccount(db, req.user.id);
  res.json(discordStatusFor(db, req.user.id));
});

/** Alamat balik OAuth: /api/auth/discord/callback */
export const discordAuthRouter = express.Router();

discordAuthRouter.get('/callback', rateLimit({ name: 'discord-callback', windowMs: 60_000, max: 10 }), async (req, res) => {
  // Hasil dikirim sebagai kode tetap; halaman profil yang memilih kalimatnya.
  const done = (result) => res.redirect(`/profil?discord=${result}`);
  if (!discordLinkingEnabled()) return done('disabled');
  if (!req.user) return res.redirect('/masuk?lanjut=/profil');
  const db = getDb();
  if (!consumeState(db, req.query.state, req.user.id, req.sessionTokenHash)) return done('expired');
  if (req.query.error) return done('cancelled');
  const code = String(req.query.code || '');
  if (!code) return done('failed');
  try {
    const identity = await fetchDiscordIdentity(code);
    const out = linkAccount(db, req.user.id, identity);
    done(out.ok ? 'linked' : out.code);
  } catch (e) {
    console.error('[discord] linking gagal:', e.message);
    done('failed');
  }
});
