// Klien REST Discord untuk worker. Sengaja hanya bisa membaca anggota serta menambah/mencabut role
// yang terdaftar sebagai "dikelola", satu per satu. Tidak ada jalur untuk menimpa seluruh daftar role,
// jadi role staf dan universitas tidak mungkin ikut berubah. Izin bot yang dibutuhkan: Manage Roles saja.

export class DiscordApiError extends Error {
  constructor(message, { status = 0, code = null, retryAfterMs = null, global = false } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterMs = retryAfterMs;
    this.global = global;
  }
}

const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_INLINE_WAIT_MS = 5000;

export function createDiscordClient({ token, guildId, managedRoleIds, fetchImpl = fetch, baseUrl = 'https://discord.com/api/v10', sleep = sleepMs, now = Date.now, siteUrl = 'https://strikestudy.com' }) {
  const managed = new Set(managedRoleIds);
  let waitUntil = 0;

  async function request(method, route) {
    const wait = waitUntil - now();
    if (wait > MAX_INLINE_WAIT_MS) throw new DiscordApiError('Menunggu batas laju Discord.', { status: 429, retryAfterMs: wait });
    if (wait > 0) await sleep(wait);
    let res;
    try {
      res = await fetchImpl(baseUrl + route, {
        method,
        headers: {
          Authorization: `Bot ${token}`,
          'User-Agent': `DiscordBot (${siteUrl}, 1.0)`,
          'X-Audit-Log-Reason': 'STRIKE membership sync',
        },
        signal: AbortSignal.timeout(10_000),
      });
    } catch (e) {
      throw new DiscordApiError(`Tidak bisa menghubungi Discord (${e.name}).`);
    }
    const remaining = res.headers.get('x-ratelimit-remaining');
    const resetAfter = Number(res.headers.get('x-ratelimit-reset-after'));
    if (remaining === '0' && resetAfter > 0) waitUntil = now() + resetAfter * 1000;

    if (res.status === 204) return null;
    let body = null;
    try { body = await res.json(); } catch { body = null; }
    if (res.ok) return body;
    if (res.status === 429) {
      const seconds = Number(body?.retry_after ?? res.headers.get('retry-after') ?? 5);
      const retryAfterMs = Math.ceil(seconds * 1000) + 250;
      waitUntil = Math.max(waitUntil, now() + retryAfterMs);
      throw new DiscordApiError('Discord membatasi laju permintaan.', { status: 429, retryAfterMs, global: !!body?.global });
    }
    throw new DiscordApiError(String(body?.message || `Discord menjawab ${res.status}`).slice(0, 200), { status: res.status, code: body?.code ?? null });
  }

  function role(method, userId, roleId) {
    if (!managed.has(roleId)) throw new Error(`Role ${roleId} tidak dikelola STRIKE; dibatalkan.`);
    return request(method, `/guilds/${guildId}/members/${userId}/roles/${roleId}`);
  }

  return {
    getMember: (userId) => request('GET', `/guilds/${guildId}/members/${userId}`),
    addRole: (userId, roleId) => role('PUT', userId, roleId),
    removeRole: (userId, roleId) => role('DELETE', userId, roleId),
  };
}
