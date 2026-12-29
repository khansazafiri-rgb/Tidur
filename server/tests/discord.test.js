import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDb, setDb } from '../db.js';
import { config, discordSyncEnabled } from '../config.js';
import { resetRateLimits } from '../lib/ratelimit.js';
import { createDiscordClient, DiscordApiError } from '../lib/discord/client.js';
import { createDiscordWorker, MAX_ATTEMPTS } from '../lib/discord/worker.js';
import { claimNext, enqueueSync, PRIORITY } from '../lib/discord/queue.js';
import { oauth } from '../lib/discord/link.js';
import { applyVerifiedPayment, grantByAdmin, membershipFor, revokeVerifiedPayment } from '../lib/entitlements.js';
import { registerPaymentProvider, unregisterPaymentProvider } from '../lib/payments.js';

process.env.NODE_ENV = 'test';
const db = openDb(':memory:');
setDb(db);
const { createApp } = await import('../app.js');

const ROLES = {
  super: '1586263101043376140', free: '1586263099340627968', verified: '1586263097847324763', unverified: '1586263096434102324',
};
const STAFF_ROLE = '900000000000000001';
const UNI_ROLE = '900000000000000002';
const GUILD = '1586229854213378109';
const INTERNAL = 'kunci-internal-untuk-tes-0123456789abcdef';
const cfg = config.discord;

// ------------------------------------------------------------ Discord tiruan

const fake = {
  members: new Map(), calls: [], fail: [], identities: new Map(), revoked: [],
  reset() { this.members.clear(); this.calls = []; this.fail = []; this.identities.clear(); this.revoked = []; },
  join(id, roles = [ROLES.unverified]) { this.members.set(id, new Set(roles)); },
  roles(id) { return [...(this.members.get(id) || [])].sort(); },
};

const json = (status, body, headers = {}) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

async function fakeBotFetch(url, init) {
  const route = url.replace('https://discord.com/api/v10', '');
  fake.calls.push({ method: init.method, route, headers: init.headers });
  if (fake.fail.length) {
    const f = fake.fail.shift();
    if (f === 'network') throw new TypeError('fetch failed');
    return json(f.status, f.body ?? { message: 'gagal', code: f.code }, f.headers);
  }
  const m = route.match(/^\/guilds\/(\d+)\/members\/(\d+)(?:\/roles\/(\d+))?$/);
  assert.ok(m, `rute tak dikenal: ${route}`);
  assert.equal(m[1], GUILD);
  const member = fake.members.get(m[2]);
  if (!member) return json(404, { message: 'Unknown Member', code: 10007 });
  if (!m[3]) return json(200, { roles: [...member] });
  if (init.method === 'PUT') member.add(m[3]); else member.delete(m[3]);
  return json(204, null);
}

oauth.fetch = async (url, init) => {
  if (url.endsWith('/oauth2/token')) {
    const code = init.body.get('code');
    if (!fake.identities.has(code)) return json(400, { error: 'invalid_grant' });
    assert.equal(init.body.get('redirect_uri'), 'https://strikestudy.com/api/auth/discord/callback');
    assert.equal(init.body.get('client_secret'), 'rahasia-klien');
    return json(200, { access_token: `akses-${code}`, refresh_token: `segar-${code}`, scope: 'identify' });
  }
  if (url.endsWith('/oauth2/token/revoke')) { fake.revoked.push(init.body.get('token')); return json(200, {}); }
  const code = init.headers.Authorization.replace('Bearer akses-', '');
  return json(200, fake.identities.get(code));
};

// ------------------------------------------------------------ bantuan

let server;
let base;
let clock = null;
const now = () => clock || new Date();

const client = () => createDiscordClient({ token: 'token-bot-tes', guildId: GUILD, managedRoleIds: Object.values(ROLES), fetchImpl: fakeBotFetch, sleep: async () => {}, now: () => now().getTime() });
const worker = () => createDiscordWorker({ db, client: client(), cfg, now, random: () => 0, log: { error() {} } });
const drain = () => worker().tick(200);

function enable() {
  Object.assign(cfg, {
    clientId: '1586242138293936170', clientSecret: 'rahasia-klien', redirectUri: 'https://strikestudy.com/api/auth/discord/callback',
    botToken: 'token-bot-tes', guildId: GUILD, roles: { ...ROLES }, inviteUrl: '', dryRun: false, requireVerifiedEmail: true,
    reconcileMinutes: 5, internalToken: INTERNAL,
  });
}

before(async () => {
  server = createApp({ serveStatic: false }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

beforeEach(() => {
  enable();
  fake.reset();
  resetRateLimits();
  clock = null;
  for (const t of ['discord_jobs', 'discord_sync_state', 'discord_sync_failures', 'discord_links', 'discord_oauth_states', 'entitlements', 'audit_log', 'auth_sessions', 'email_tokens', 'profiles', 'users']) {
    db.exec(`DELETE FROM ${t}`);
  }
});

function browser() {
  let cookie = '';
  return async function call(method, url, body, headers = {}) {
    const res = await fetch(base + url, {
      method,
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set?.startsWith('iup_sid=')) cookie = set.split(';')[0];
    const text = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: res.status, body: parsed, location: res.headers.get('location') };
  };
}

async function register(email, { verified = true, role = 'user' } = {}) {
  resetRateLimits();
  const call = browser();
  const r = await call('POST', '/api/auth/register', { email, password: 'rahasia123' });
  assert.equal(r.status, 201);
  const id = r.body.user.id;
  if (verified) db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(id);
  if (role !== 'user') db.prepare('UPDATE profiles SET role = ? WHERE user_id = ?').run(role, id);
  return { call, id, email };
}

async function connect(user, discordId, { username = 'kucing' } = {}) {
  resetRateLimits();
  const start = await user.call('POST', '/api/me/discord/connect');
  assert.equal(start.status, 200);
  const state = new URL(start.body.url).searchParams.get('state');
  const code = crypto.randomBytes(6).toString('hex');
  fake.identities.set(code, { id: discordId, username, global_name: username });
  const back = await user.call('GET', `/api/auth/discord/callback?code=${code}&state=${state}`);
  assert.equal(back.status, 302);
  return { location: back.location, state, code };
}

const sorted = (...r) => r.sort();
const inDays = (n) => new Date(Date.now() + n * 864e5);

// ------------------------------------------------------------ fitur mati

test('tanpa konfigurasi: fitur mati dan web berjalan seperti biasa', async () => {
  Object.assign(cfg, { clientId: '', clientSecret: '', botToken: '', internalToken: '' });
  assert.equal(discordSyncEnabled(), false);
  const u = await register('a@contoh.id');
  assert.equal((await u.call('GET', '/api/me/discord')).body.enabled, false);
  assert.equal((await u.call('POST', '/api/me/discord/connect')).status, 404);
  assert.equal((await u.call('GET', '/api/internal/discord/members/123456789012345678', undefined, { Authorization: 'Bearer x' })).status, 404);
  assert.equal((await u.call('POST', '/api/payments/webhook/apa-saja', {})).status, 404);
});

test('sinkronisasi hanya aktif bila empat role lengkap dan berbeda', () => {
  assert.equal(discordSyncEnabled(), true);
  cfg.roles.free = cfg.roles.super;
  assert.equal(discordSyncEnabled(), false);
  cfg.roles.free = 'bukan-id';
  assert.equal(discordSyncEnabled(), false);
});

// ------------------------------------------------------------ OAuth

test('oauth: scope identify, state sekali pakai dan terikat sesi, token tidak disimpan', async () => {
  const u = await register('a@contoh.id');
  const start = await u.call('POST', '/api/me/discord/connect');
  const url = new URL(start.body.url);
  assert.equal(url.origin + url.pathname, 'https://discord.com/oauth2/authorize');
  assert.equal(url.searchParams.get('scope'), 'identify');
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('client_id'), '1586242138293936170');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://strikestudy.com/api/auth/discord/callback');
  const state = url.searchParams.get('state');

  fake.identities.set('kode1', { id: '111111111111111111', username: 'oyen' });
  // Orang lain yang mendapat state tersebut tidak bisa memakainya.
  const lain = await register('b@contoh.id');
  assert.equal((await lain.call('GET', `/api/auth/discord/callback?code=kode1&state=${state}`)).location, '/profil?discord=expired');
  // Sesi lain milik orang yang sama juga tidak.
  const perangkatLain = browser();
  await perangkatLain('POST', '/api/auth/login', { email: 'a@contoh.id', password: 'rahasia123' });
  assert.equal((await perangkatLain('GET', `/api/auth/discord/callback?code=kode1&state=${state}`)).location, '/profil?discord=expired');
  // Belum masuk.
  assert.equal((await browser()('GET', `/api/auth/discord/callback?code=kode1&state=${state}`)).location, '/masuk?lanjut=/profil');

  assert.equal((await u.call('GET', `/api/auth/discord/callback?code=kode1&state=${state}`)).location, '/profil?discord=linked');
  assert.equal((await u.call('GET', `/api/auth/discord/callback?code=kode1&state=${state}`)).location, '/profil?discord=expired');
  assert.deepEqual(fake.revoked, ['akses-kode1']);
  for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()) {
    const dump = JSON.stringify(db.prepare(`SELECT * FROM ${name}`).all());
    assert.ok(!dump.includes('akses-kode1') && !dump.includes('segar-kode1') && !dump.includes(state), `token/state tersimpan di ${name}`);
  }
});

test('oauth: ditolak pengguna, kode salah, dan state kedaluwarsa tidak menautkan apa pun', async () => {
  const u = await register('a@contoh.id');
  const begin = async () => new URL((await u.call('POST', '/api/me/discord/connect')).body.url).searchParams.get('state');
  assert.equal((await u.call('GET', `/api/auth/discord/callback?error=access_denied&state=${await begin()}`)).location, '/profil?discord=cancelled');
  assert.equal((await u.call('GET', `/api/auth/discord/callback?code=salah&state=${await begin()}`)).location, '/profil?discord=failed');
  const state = await begin();
  db.prepare('UPDATE discord_oauth_states SET expires_at = ?').run(new Date(Date.now() - 1000).toISOString());
  assert.equal((await u.call('GET', `/api/auth/discord/callback?code=x&state=${state}`)).location, '/profil?discord=expired');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_links').get().n, 0);
});

test('satu Discord satu akun STRIKE, ganti akun harus diputuskan dulu', async () => {
  const a = await register('a@contoh.id');
  const b = await register('b@contoh.id');
  assert.equal((await connect(a, '111111111111111111')).location, '/profil?discord=linked');
  assert.equal((await connect(b, '111111111111111111')).location, '/profil?discord=discord_taken');
  assert.equal((await connect(a, '222222222222222222')).location, '/profil?discord=disconnect_first');
  // Menghubungkan ulang akun yang sama hanya memperbarui nama.
  assert.equal((await connect(a, '111111111111111111', { username: 'baru' })).location, '/profil?discord=linked');
  assert.equal((await a.call('GET', '/api/me/discord')).body.link.username, 'baru');
  // Batasan juga ada di database, bukan hanya di kode.
  assert.throws(() => db.prepare("INSERT INTO discord_links(user_id, discord_user_id) VALUES (?, '111111111111111111')").run(b.id), /UNIQUE/);
  assert.throws(() => db.prepare("INSERT INTO discord_links(user_id, discord_user_id) VALUES (?, 'abc')").run(b.id), /CHECK/);
});

test('rute pengguna: butuh login, asal yang sama, dan dibatasi lajunya', async () => {
  assert.equal((await browser()('POST', '/api/me/discord/connect')).status, 401);
  const u = await register('a@contoh.id');
  assert.equal((await u.call('POST', '/api/me/discord/disconnect', {}, { Origin: 'https://jahat.example' })).status, 403);
  resetRateLimits();
  let last;
  for (let i = 0; i < 6; i++) last = await u.call('POST', '/api/me/discord/connect');
  assert.equal(last.status, 429);
});

// ------------------------------------------------------------ role

test('verifikasi dan membership: role mengikuti data web, role staf dan kampus tidak disentuh', async () => {
  const u = await register('a@contoh.id', { verified: false });
  const id = '111111111111111111';
  fake.join(id, [ROLES.unverified, STAFF_ROLE, UNI_ROLE]);
  await connect(u, id);
  await drain();
  assert.deepEqual(fake.roles(id), sorted(ROLES.unverified, STAFF_ROLE, UNI_ROLE), 'email belum terverifikasi');

  // Verifikasi lewat tautan email memicu sinkronisasi sendiri.
  db.prepare("INSERT INTO email_tokens(token_hash, user_id, kind, expires_at) VALUES (?, ?, 'verify', ?)")
    .run(crypto.createHash('sha256').update('tautan').digest('hex'), u.id, inDays(1).toISOString());
  assert.equal((await u.call('POST', '/api/auth/verify', { token: 'tautan' })).status, 200);
  await drain();
  assert.deepEqual(fake.roles(id), sorted(ROLES.verified, ROLES.free, STAFF_ROLE, UNI_ROLE));

  grantByAdmin(db, { userId: u.id, endsAt: inDays(30), note: 'bukti transfer #1', actorId: 'admin' });
  await drain();
  assert.deepEqual(fake.roles(id), sorted(ROLES.verified, ROLES.super, STAFF_ROLE, UNI_ROLE));

  // Habis masa: worker mendeteksinya sendiri tanpa menunggu rekonsiliasi.
  const w = worker();
  await w.tick(50);
  clock = inDays(31);
  await w.tick(50);
  assert.deepEqual(fake.roles(id), sorted(ROLES.verified, ROLES.free, STAFF_ROLE, UNI_ROLE));

  // Perpanjangan terverifikasi mengembalikan Super.
  applyVerifiedPayment(db, { provider: 'uji', externalRef: 'trx-2', userId: u.id, startsAt: inDays(31), endsAt: inDays(61) });
  clock = new Date(inDays(31).getTime() + 1000);
  await drain();
  assert.deepEqual(fake.roles(id), sorted(ROLES.verified, ROLES.super, STAFF_ROLE, UNI_ROLE));

  for (const c of fake.calls) {
    assert.ok(['GET', 'PUT', 'DELETE'].includes(c.method), `metode ${c.method} tidak boleh dipakai`);
    assert.ok(!c.route.includes(STAFF_ROLE) && !c.route.includes(UNI_ROLE));
  }
});

test('putuskan: semua role STRIKE dicabut dan Unverified kembali, lalu catatan sinkron dibuang', async () => {
  const u = await register('a@contoh.id');
  const id = '111111111111111111';
  fake.join(id, [ROLES.unverified, STAFF_ROLE]);
  grantByAdmin(db, { userId: u.id, endsAt: inDays(30), note: 'bukti', actorId: 'admin' });
  await connect(u, id);
  await drain();
  assert.deepEqual(fake.roles(id), sorted(ROLES.verified, ROLES.super, STAFF_ROLE));
  const r = await u.call('POST', '/api/me/discord/disconnect');
  assert.equal(r.body.link, null);
  await drain();
  assert.deepEqual(fake.roles(id), sorted(ROLES.unverified, STAFF_ROLE));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_sync_state').get().n, 0);
  // Premium ikut akun STRIKE, bukan akun Discord lama.
  const id2 = '222222222222222222';
  fake.join(id2);
  await connect(u, id2);
  await drain();
  assert.deepEqual(fake.roles(id2), sorted(ROLES.verified, ROLES.super));
  assert.deepEqual(fake.roles(id), sorted(ROLES.unverified, STAFF_ROLE));
});

test('pembayaran: idempoten, refund mencabut, dan data dari pengguna tidak bisa memberi premium', async () => {
  const u = await register('a@contoh.id');
  const pay = () => applyVerifiedPayment(db, { provider: 'uji', externalRef: 'trx-1', userId: u.id, endsAt: inDays(30) });
  assert.equal(pay().applied, true);
  assert.equal(pay().applied, false);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM entitlements').get().n, 1);
  assert.equal(membershipFor(db, u.id).tier, 'super');
  revokeVerifiedPayment(db, { provider: 'uji', externalRef: 'trx-1' });
  assert.equal(membershipFor(db, u.id).tier, 'free');
  assert.equal(pay().applied, false, 'notifikasi lama yang terkirim ulang tidak menghidupkan lagi');
  assert.equal(membershipFor(db, u.id).tier, 'free');
  assert.throws(() => applyVerifiedPayment(db, { provider: 'manual', externalRef: 'x', userId: u.id, endsAt: inDays(1) }));
  assert.throws(() => grantByAdmin(db, { userId: u.id, endsAt: inDays(-1), note: 'bukti', actorId: 'a' }));
  assert.throws(() => grantByAdmin(db, { userId: u.id, endsAt: inDays(5000), note: 'bukti', actorId: 'a' }));
  assert.throws(() => grantByAdmin(db, { userId: u.id, endsAt: inDays(5), note: '', actorId: 'a' }));

  // Tidak ada rute pengguna yang menulis membership.
  await u.call('PATCH', '/api/me/profile', { tier: 'super', membership: { tier: 'super' }, role: 'owner' });
  assert.equal((await u.call('POST', '/api/admin/discord/entitlements', { email: u.email, ends_on: '2099-01-01', note: 'saya sudah bayar' })).status, 403);
  assert.equal(membershipFor(db, u.id).tier, 'free');
});

test('webhook pembayaran: tanda tangan diperiksa dari isi mentah', async () => {
  const u = await register('a@contoh.id');
  const secret = 'rahasia-penyedia';
  const sign = (raw) => crypto.createHmac('sha256', secret).update(raw).digest('hex');
  registerPaymentProvider('uji', {
    parseWebhook({ headers, rawBody }) {
      if (headers['x-signature'] !== sign(rawBody)) throw new Error('tanda tangan salah');
      return JSON.parse(rawBody.toString('utf8'));
    },
  });
  try {
    const raw = JSON.stringify({ type: 'paid', externalRef: 'w-1', userId: u.id, endsAt: inDays(30).toISOString() });
    const send = (signature) => browser()('POST', '/api/payments/webhook/uji', raw, { 'x-signature': signature });
    assert.equal((await send('palsu')).status, 401);
    assert.equal(membershipFor(db, u.id).tier, 'free');
    assert.equal((await send(sign(raw))).status, 200);
    assert.equal(membershipFor(db, u.id).tier, 'super');
  } finally {
    unregisterPaymentProvider('uji');
  }
});

test('atur ulang sandi pada akun yang belum terverifikasi melepas Discord pendaftarnya', async () => {
  const email = 'korban@contoh.id';
  const penyusup = await register(email, { verified: false });
  fake.join('111111111111111111');
  await connect(penyusup, '111111111111111111');
  const reset = async () => {
    db.prepare("INSERT INTO email_tokens(token_hash, user_id, kind, expires_at) VALUES (?, ?, 'reset', ?)")
      .run(crypto.createHash('sha256').update('reset').digest('hex'), penyusup.id, inDays(1).toISOString());
    resetRateLimits();
    assert.equal((await browser()('POST', '/api/auth/reset', { token: 'reset', password: 'sandibaru123' })).status, 200);
    db.exec('DELETE FROM email_tokens');
  };
  await reset();
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_links').get().n, 0);

  // Akun yang sudah terverifikasi: atur ulang sandi tidak memutus tautan.
  const pemilik = browser();
  resetRateLimits();
  await pemilik('POST', '/api/auth/login', { email, password: 'sandibaru123' });
  await connect({ call: pemilik }, '222222222222222222');
  await reset();
  assert.equal(db.prepare('SELECT discord_user_id FROM discord_links').get().discord_user_id, '222222222222222222');
});

// ------------------------------------------------------------ ketahanan worker

async function linkedMember(id = '111111111111111111', { join = true } = {}) {
  const u = await register(`${id}@contoh.id`);
  if (join) fake.join(id);
  await connect(u, id);
  return { u, id };
}
const job = (id) => db.prepare('SELECT * FROM discord_jobs WHERE discord_user_id = ?').get(id);
const state = (id) => db.prepare('SELECT * FROM discord_sync_state WHERE discord_user_id = ?').get(id);

test('belum bergabung: ditandai, lalu diberi role saat rekonsiliasi setelah bergabung', async () => {
  const { id } = await linkedMember('111111111111111111', { join: false });
  await drain();
  assert.equal(state(id).status, 'not_in_guild');
  assert.equal(job(id), undefined);
  fake.join(id);
  const w = worker();
  w.reconcileAll();
  await w.tick();
  assert.equal(state(id).status, 'ok');
  assert.deepEqual(fake.roles(id), sorted(ROLES.verified, ROLES.free));
});

test('rekonsiliasi memperbaiki role yang diubah tangan', async () => {
  const { id } = await linkedMember();
  await drain();
  fake.members.get(id).add(ROLES.super);
  const w = worker();
  w.reconcileAll();
  await w.tick();
  assert.deepEqual(fake.roles(id), sorted(ROLES.verified, ROLES.free));
});

test('429: dijadwalkan ulang sesuai retry_after tanpa menghabiskan jatah percobaan', async () => {
  const { id } = await linkedMember();
  fake.fail.push({ status: 429, body: { retry_after: 30, global: true } });
  const w = worker();
  const start = Date.now();
  await w.tick();
  assert.equal(job(id).attempts, 0);
  assert.ok(new Date(job(id).run_after).getTime() >= start + 30_000);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_sync_failures').get().n, 0);
  // Jeda global: tidak ada permintaan baru selama menunggu.
  const before = fake.calls.length;
  await w.tick();
  assert.equal(fake.calls.length, before);
  clock = new Date(Date.now() + 40_000);
  await w.tick();
  assert.equal(state(id).status, 'ok');
});

test('galat server dan jaringan: jeda bertambah, tercatat, menyerah setelah batas, lalu pulih', async () => {
  const { id } = await linkedMember();
  const w = worker();
  let t = Date.now();
  const delays = [];
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    fake.fail.push(i % 2 ? 'network' : { status: 503 });
    clock = new Date(t);
    await w.tick();
    const j = job(id);
    if (j.status === 'pending') {
      delays.push(new Date(j.run_after).getTime() - t);
      t = new Date(j.run_after).getTime() + 1;
    }
  }
  assert.deepEqual(delays.slice(0, 3), [30_000, 60_000, 120_000]);
  assert.equal(job(id).status, 'dead');
  assert.equal(state(id).status, 'error');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_sync_failures').get().n, MAX_ATTEMPTS);
  assert.equal(db.prepare('SELECT SUM(final) AS n FROM discord_sync_failures').get().n, 1);
  // Rekonsiliasi berikutnya mencoba lagi dari awal dan membersihkan tugas mati.
  w.reconcileAll();
  await w.tick();
  assert.equal(state(id).status, 'ok');
  assert.equal(job(id), undefined);
});

test('401 menghentikan worker sementara; 403 berulang juga', async () => {
  await linkedMember('111111111111111111');
  await linkedMember('222222222222222222');
  fake.fail.push({ status: 401 });
  let w = worker();
  await w.tick();
  assert.equal(fake.calls.length, 1);
  assert.match(db.prepare('SELECT message FROM discord_sync_failures').get().message, /DISCORD_BOT_TOKEN/);

  for (const id of ['333333333333333333', '444444444444444444', '555555555555555555']) await linkedMember(id);
  fake.calls = [];
  for (let i = 0; i < 10; i++) fake.fail.push({ status: 403, code: 50013 });
  clock = new Date(Date.now() + 6 * 60_000);
  w = worker();
  await w.tick();
  assert.equal(fake.calls.length, 3);
});

test('tugas berkala tidak memotong jeda coba-ulang; perubahan baru memotongnya', async () => {
  const { id } = await linkedMember();
  const later = inDays(1);
  db.prepare('UPDATE discord_jobs SET run_after = ?, attempts = 3, priority = 0').run(later.toISOString());
  enqueueSync(db, id, 'rekonsiliasi', { priority: PRIORITY.periodic });
  assert.equal(job(id).run_after, later.toISOString());
  assert.equal(job(id).attempts, 3);
  enqueueSync(db, id, 'membership diberikan');
  assert.ok(job(id).run_after < later.toISOString());
  assert.equal(job(id).attempts, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_jobs').get().n, 1);
});

test('perubahan saat tugas sedang berjalan tidak hilang', async () => {
  const { id } = await linkedMember();
  const running = claimNext(db);
  enqueueSync(db, id, 'perubahan baru');
  assert.equal(claimNext(db), null, 'akun yang sama tidak dikerjakan dua kali bersamaan');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_jobs').get().n, 2);
  assert.ok(running);
  // Proses "mati" lalu dinyalakan lagi: tugas yang tertinggal digabung.
  const w = worker();
  w.start({ tickMs: 60_000 });
  await w.tick();
  w.stop();
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_jobs').get().n, 0);
  assert.equal(state(id).status, 'ok');
});

test('dry run tidak mengubah role apa pun', async () => {
  const { id } = await linkedMember();
  cfg.dryRun = true;
  await drain();
  assert.deepEqual(fake.roles(id), [ROLES.unverified]);
  assert.ok(fake.calls.every((c) => c.method === 'GET'));
  assert.equal(state(id).status, 'dry_run');
});

test('klien Discord menolak role di luar daftar dan menghormati header batas laju', async () => {
  const c = client();
  assert.throws(() => c.addRole('111111111111111111', STAFF_ROLE), /tidak dikelola/);
  assert.equal(fake.calls.length, 0);
  fake.fail.push({ status: 200, body: { roles: [] }, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset-after': '60' } });
  await c.getMember('111111111111111111');
  await assert.rejects(c.getMember('111111111111111111'), (e) => e instanceof DiscordApiError && e.status === 429 && e.retryAfterMs > 50_000);
  assert.equal(fake.calls.length, 1);
});

// ------------------------------------------------------------ API internal & admin

test('API internal: perlu kunci, hanya dari mesin ini, tanpa data sensitif', async () => {
  const { u, id } = await linkedMember();
  const call = browser();
  const auth = { Authorization: `Bearer ${INTERNAL}` };
  assert.equal((await call('GET', `/api/internal/discord/members/${id}`)).status, 401);
  assert.equal((await call('GET', `/api/internal/discord/members/${id}`, undefined, { Authorization: 'Bearer salah' })).status, 401);
  assert.equal((await call('GET', `/api/internal/discord/members/${id}`, undefined, { ...auth, 'X-Forwarded-For': '203.0.113.9' })).status, 404);
  assert.equal((await call('GET', '/api/internal/discord/members/abc', undefined, auth)).status, 400);
  const r = await call('GET', `/api/internal/discord/members/${id}`, undefined, auth);
  assert.equal(r.body.linked, true);
  assert.equal(r.body.membership.tier, 'free');
  const dump = JSON.stringify(r.body);
  assert.ok(!dump.includes(u.email) && !dump.includes(u.id) && !dump.includes('password'));
  assert.deepEqual((await call('GET', '/api/internal/discord/members/999999999999999999', undefined, auth)).body, { linked: false });
  assert.deepEqual((await call('POST', `/api/internal/discord/members/${id}/sync`, {}, auth)).body, { queued: true });
  assert.deepEqual((await call('POST', '/api/internal/discord/members/999999999999999999/sync', {}, auth)).body, { queued: false });
});

test('admin: hanya pemilik; daftar, resync, membership, kegagalan, audit', async () => {
  const { u, id } = await linkedMember();
  const kontributor = await register('k@contoh.id', { role: 'contributor' });
  assert.equal((await kontributor.call('GET', '/api/admin/discord/accounts')).status, 403);
  assert.equal((await u.call('GET', '/api/admin/discord/accounts')).status, 403);
  const owner = await register('o@contoh.id', { role: 'owner' });
  await drain();

  let r = await owner.call('GET', '/api/admin/discord/accounts');
  assert.equal(r.body.total, 1);
  assert.equal(r.body.accounts[0].email, u.email);
  assert.equal(r.body.accounts[0].status, 'ok');

  r = await owner.call('POST', '/api/admin/discord/entitlements', { email: u.email, ends_on: inDays(10).toISOString().slice(0, 10), note: 'transfer 12/12' });
  assert.equal(r.status, 201);
  const ent = r.body.id;
  await drain();
  assert.ok(fake.roles(id).includes(ROLES.super));
  r = await owner.call('GET', '/api/admin/discord/entitlements');
  assert.equal(r.body.entitlements[0].state, 'active');
  assert.equal((await owner.call('POST', `/api/admin/discord/entitlements/${ent}/revoke`)).status, 200);
  await drain();
  assert.ok(fake.roles(id).includes(ROLES.free) && !fake.roles(id).includes(ROLES.super));

  assert.equal((await owner.call('POST', `/api/admin/discord/accounts/${u.id}/resync`)).status, 200);
  assert.equal(job(id).reason, 'resync admin');
  fake.fail.push({ status: 500 });
  await drain();
  r = await owner.call('GET', '/api/admin/discord/failures');
  assert.equal(r.body.failures[0].http_status, 500);
  assert.equal(r.body.failures[0].email, u.email);
  r = await owner.call('GET', '/api/admin/discord/overview');
  assert.equal(r.body.counts.linked, 1);
  assert.equal(r.body.config.sync, true);
  assert.ok(!JSON.stringify(r.body).includes('token-bot-tes') && !JSON.stringify(r.body).includes(INTERNAL));
  r = await owner.call('GET', '/api/admin/discord/audit');
  const actions = r.body.entries.map((e) => e.action);
  for (const a of ['discord.linked', 'entitlement.granted', 'entitlement.revoked', 'discord.resync_requested', 'discord.roles_changed']) assert.ok(actions.includes(a), a);
});

test('hapus akun: role tetap dicabut dan jejak identitas dibuang dari catatan', async () => {
  const { u, id } = await linkedMember();
  grantByAdmin(db, { userId: u.id, endsAt: inDays(30), note: 'bukti', actorId: 'admin' });
  await drain();
  assert.ok(fake.roles(id).includes(ROLES.super));
  assert.equal((await u.call('DELETE', '/api/me', { password: 'rahasia123' })).status, 200);
  await drain();
  assert.deepEqual(fake.roles(id), [ROLES.unverified]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM entitlements').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM audit_log WHERE target_user_id = ? OR actor_id = ? OR discord_user_id = ?').get(u.id, u.id, id).n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discord_sync_state').get().n, 0);
});

// ------------------------------------------------------------ migrasi

test('migrasi: database lama ditambah tabel baru tanpa kehilangan data, boleh diulang', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'strike-migrasi-'));
  const file = path.join(dir, 'lama.db');
  try {
    let d = openDb(file);
    for (const t of ['discord_links', 'discord_oauth_states', 'discord_sync_state', 'discord_jobs', 'discord_sync_failures', 'entitlements', 'audit_log']) d.exec(`DROP TABLE ${t}`);
    d.prepare("INSERT INTO users(id, email) VALUES ('u_lama', 'lama@contoh.id')").run();
    d.prepare("INSERT INTO profiles(user_id, display_name) VALUES ('u_lama', 'Lama')").run();
    d.close();
    for (let i = 0; i < 2; i++) { d = openDb(file); d.close(); }
    d = openDb(file);
    assert.equal(d.prepare('SELECT COUNT(*) AS n FROM users').get().n, 1);
    assert.equal(d.prepare('SELECT COUNT(*) AS n FROM discord_links').get().n, 0);
    assert.equal(membershipFor(d, 'u_lama').tier, 'free');
    d.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
