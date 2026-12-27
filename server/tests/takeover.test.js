// Orang bisa mendaftar memakai email orang lain. Akses si pendaftar tidak boleh bertahan setelah
// pemilik email yang asli datang, dan tidak boleh disahkan hanya karena tautan verifikasinya diklik.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { openDb, setDb } from '../db.js';
import { config } from '../config.js';
import { resetRateLimits } from '../lib/ratelimit.js';

process.env.NODE_ENV = 'test';
const db = openDb(':memory:');
setDb(db);
const { createApp } = await import('../app.js');
Object.assign(config, { googleClientId: 'klien-google', googleClientSecret: 'rahasia-google' });

const realFetch = globalThis.fetch;
let googleProfile = null;
const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

let server;
let base;
before(async () => {
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://oauth2.googleapis.com/')) return json({ access_token: 'akses' });
    if (String(url).startsWith('https://openidconnect.googleapis.com/')) return json(googleProfile);
    return realFetch(url, init);
  };
  server = createApp({ serveStatic: false }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); globalThis.fetch = realFetch; });
beforeEach(() => resetRateLimits());

function browser() {
  let cookie = '';
  return async function call(method, url, body, extraCookie = '') {
    const res = await fetch(base + url, {
      method,
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', Cookie: [cookie, extraCookie].filter(Boolean).join('; ') },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const session = res.headers.getSetCookie().find((c) => c.startsWith('iup_sid='));
    if (session) cookie = session.split(';')[0];
    const text = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: res.status, body: parsed, location: res.headers.get('location') };
  };
}

async function register(email, password = 'sandi-pendaftar') {
  const call = browser();
  const r = await call('POST', '/api/auth/register', { email, password });
  assert.equal(r.status, 201);
  return { call, id: r.body.user.id, email, password };
}

async function googleLogin(email, sub) {
  googleProfile = { sub, email, email_verified: true, name: 'Pemilik Asli' };
  const call = browser();
  const r = await call('GET', '/api/auth/google/callback?code=x&state=s', undefined, 'iup_gstate=s');
  assert.equal(r.status, 302);
  assert.ok(!r.location.includes('galat'), r.location);
  return call;
}

const me = async (call) => (await call('GET', '/api/auth/me')).body.user;
const login = (email, password) => browser()('POST', '/api/auth/login', { email, password });
const row = (id) => db.prepare('SELECT email_verified, password_hash, google_sub FROM users WHERE id = ?').get(id);

function verifyToken(userId) {
  const token = crypto.randomBytes(12).toString('hex');
  db.prepare("INSERT INTO email_tokens(token_hash, user_id, kind, expires_at) VALUES (?, ?, 'verify', ?)")
    .run(crypto.createHash('sha256').update(token).digest('hex'), userId, new Date(Date.now() + 864e5).toISOString());
  return token;
}

test('Google pada akun belum terverifikasi: kata sandi dan sesi pendaftar dicabut', async () => {
  const penyusup = await register('korban@contoh.id');
  const pemilik = await googleLogin('korban@contoh.id', 'g-korban');

  assert.equal((await me(pemilik)).id, penyusup.id, 'akun yang sama dipakai pemilik email');
  assert.equal(await me(penyusup.call), null, 'sesi pendaftar harus mati');
  assert.equal((await login('korban@contoh.id', penyusup.password)).status, 401, 'kata sandi pendaftar harus mati');
  assert.deepEqual({ ...row(penyusup.id) }, { email_verified: 1, password_hash: null, google_sub: 'g-korban' });
  // Masuk Google berikutnya tidak mengeluarkan sesi pemilik yang lain.
  await googleLogin('korban@contoh.id', 'g-korban');
  assert.ok(await me(pemilik));
});

test('Google pada akun yang sudah terverifikasi: kata sandi dan sesi tetap', async () => {
  const u = await register('sah@contoh.id');
  db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(u.id);
  await googleLogin('sah@contoh.id', 'g-sah');
  assert.ok(await me(u.call));
  assert.equal((await login('sah@contoh.id', u.password)).status, 200);
});

test('tautan verifikasi tanpa sesi akun itu butuh kata sandinya', async () => {
  const penyusup = await register('korban2@contoh.id');
  const token = verifyToken(penyusup.id);
  const korban = browser();

  let r = await korban('POST', '/api/auth/verify', { token });
  assert.equal(r.status, 401);
  assert.equal(r.body.needs_password, true);
  r = await korban('POST', '/api/auth/verify', { token, password: 'tebakan-salah' });
  assert.equal(r.status, 401);
  // Sedang masuk ke akun lain juga tidak cukup.
  const lain = await register('lain@contoh.id');
  assert.equal((await lain.call('POST', '/api/auth/verify', { token })).status, 401);
  assert.equal(row(penyusup.id).email_verified, 0);

  // Token belum hangus: pendaftar yang sah, di perangkat lain, masih bisa memakainya dengan kata sandi.
  r = await korban('POST', '/api/auth/verify', { token, password: penyusup.password });
  assert.equal(r.status, 200);
  assert.equal(row(penyusup.id).email_verified, 1);
});

test('tautan verifikasi di perangkat yang sudah masuk tidak minta kata sandi', async () => {
  const u = await register('biasa@contoh.id');
  assert.equal((await u.call('POST', '/api/auth/verify', { token: verifyToken(u.id) })).status, 200);
  assert.equal(row(u.id).email_verified, 1);
  // Akun yang sudah terverifikasi: tautan lama tidak minta apa-apa.
  assert.equal((await browser()('POST', '/api/auth/verify', { token: verifyToken(u.id) })).status, 200);
  assert.equal((await browser()('POST', '/api/auth/verify', { token: 'ngawur' })).status, 400);
});
