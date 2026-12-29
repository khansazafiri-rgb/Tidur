// Worker latar belakang: mengerjakan antrean, mendeteksi membership yang mulai atau habis,
// dan merekonsiliasi semua akun setiap beberapa menit.
import { reconcileMember } from './sync.js';
import {
  PRIORITY, claimNext, completeJob, enqueueAll, enqueueForUser, killJob, onEnqueue, recoverRunning, rescheduleJob,
} from './queue.js';

export const MAX_ATTEMPTS = 8;
const UNKNOWN_MEMBER = 10007;
const UNKNOWN_USER = 10013;
const LONG_PAUSE_MS = 5 * 60_000;

export const backoffMs = (attempts, random = Math.random) => {
  const base = Math.min(30_000 * 2 ** (attempts - 1), 60 * 60_000);
  return Math.round(base * (1 + random() * 0.2));
};

const HINTS = {
  401: 'Token bot ditolak. Periksa DISCORD_BOT_TOKEN.',
  403: 'Bot tidak berhak. Periksa izin Manage Roles dan pastikan role bot berada di atas empat role STRIKE.',
};

export const workerStatus = { running: false, paused_until: null, last_error: null, last_reconcile_at: null };

export function createDiscordWorker({ db, client, cfg, now = () => new Date(), random = Math.random, log = console }) {
  let pausedUntil = 0;
  let forbiddenStreak = 0;
  let boundaryFrom = now().toISOString();
  let busy = null;
  let timers = [];
  let unsubscribe = null;

  function pause(ms) {
    pausedUntil = Math.max(pausedUntil, now().getTime() + ms);
    workerStatus.paused_until = new Date(pausedUntil).toISOString();
  }

  function setState(discordId, status, { error = null, applied = null } = {}) {
    const at = now().toISOString();
    db.prepare(`UPDATE discord_sync_state SET status = ?, last_attempt_at = ?, last_error = ?,
        last_success_at = CASE WHEN ? THEN ? ELSE last_success_at END, applied = COALESCE(?, applied)
      WHERE discord_user_id = ?`)
      .run(status, at, error, status === 'ok' ? 1 : 0, at, applied ? JSON.stringify(applied) : null, discordId);
  }

  /** Akun yang sudah dilepas dan role-nya sudah bersih tidak perlu diikuti lagi. */
  function forgetIfUnlinked(discordId) {
    db.prepare(`DELETE FROM discord_sync_state WHERE discord_user_id = ?
      AND NOT EXISTS (SELECT 1 FROM discord_links l WHERE l.discord_user_id = discord_sync_state.discord_user_id)`).run(discordId);
  }

  function recordFailure(job, e, attempt, final) {
    const message = (HINTS[e.status] ? `${e.message} — ${HINTS[e.status]}` : e.message).slice(0, 300);
    db.prepare(`INSERT INTO discord_sync_failures(discord_user_id, reason, http_status, discord_code, message, attempt, final)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(job.discord_user_id, job.reason, e.status || null, e.code || null, message, attempt, final ? 1 : 0);
    workerStatus.last_error = message;
    return message;
  }

  async function run(job) {
    try {
      const out = await reconcileMember(db, client, cfg, job.discord_user_id, { now });
      completeJob(db, job);
      forbiddenStreak = 0;
      setState(job.discord_user_id, cfg.dryRun ? 'dry_run' : 'ok', { applied: out.applied });
      if (!cfg.dryRun && !out.state.linked) forgetIfUnlinked(job.discord_user_id);
    } catch (e) {
      const at = now().getTime();
      if (e.status === 404 && (e.code === UNKNOWN_MEMBER || e.code === UNKNOWN_USER)) {
        // Belum bergabung ke server: tidak ada role untuk diatur. Rekonsiliasi berikutnya akan mengecek lagi.
        completeJob(db, job);
        setState(job.discord_user_id, 'not_in_guild', { applied: [] });
        forgetIfUnlinked(job.discord_user_id);
        return;
      }
      if (e.status === 429) {
        const ms = e.retryAfterMs || 5000;
        if (e.global || ms > 5000) pause(ms);
        rescheduleJob(db, job, { runAfter: new Date(at + ms), attempts: job.attempts, error: e.message });
        return;
      }
      if (e.status === 401) {
        // Token salah mengenai semua akun; berhenti dulu agar tidak menumpuk permintaan tidak sah.
        pause(LONG_PAUSE_MS);
        const message = recordFailure(job, e, job.attempts + 1, false);
        setState(job.discord_user_id, 'error', { error: message });
        rescheduleJob(db, job, { runAfter: new Date(at + LONG_PAUSE_MS), attempts: job.attempts, error: message });
        return;
      }
      if (e.status === 403 && ++forbiddenStreak >= 3) pause(LONG_PAUSE_MS);
      const attempts = job.attempts + 1;
      const final = attempts >= MAX_ATTEMPTS;
      const message = recordFailure(job, e, attempts, final);
      setState(job.discord_user_id, 'error', { error: message });
      if (final) killJob(db, job, { attempts, error: message });
      else rescheduleJob(db, job, { runAfter: new Date(at + backoffMs(attempts, random)), attempts, error: message });
      if (!e.status && e.name !== 'DiscordApiError') log.error('[discord] galat tak terduga:', e);
    }
  }

  /** Membership yang baru mulai atau baru habis diantrekan tanpa menunggu rekonsiliasi. */
  function checkBoundaries() {
    const until = now().toISOString();
    const rows = db.prepare(`SELECT DISTINCT user_id FROM entitlements WHERE revoked_at IS NULL
      AND ((ends_at > ? AND ends_at <= ?) OR (starts_at > ? AND starts_at <= ?))`).all(boundaryFrom, until, boundaryFrom, until);
    boundaryFrom = until;
    for (const r of rows) enqueueForUser(db, r.user_id, 'masa membership berubah');
  }

  async function drain(limit) {
    // drain() tidak pernah berjalan ganda, jadi tugas yang masih "running" di sini pasti tertinggal.
    recoverRunning(db);
    checkBoundaries();
    let done = 0;
    while (done < limit && now().getTime() >= pausedUntil) {
      const job = claimNext(db, now());
      if (!job) break;
      await run(job);
      done++;
    }
    if (now().getTime() >= pausedUntil) workerStatus.paused_until = null;
    return done;
  }

  /** Kerjakan tugas yang jatuh tempo. Panggilan bersamaan digabung menjadi satu. */
  function tick(limit = 25) {
    if (!busy) busy = drain(limit).finally(() => { busy = null; });
    return busy;
  }

  function reconcileAll() {
    const t = now();
    workerStatus.last_reconcile_at = t.toISOString();
    db.prepare('DELETE FROM discord_sync_failures WHERE created_at < ?').run(new Date(t.getTime() - 30 * 864e5).toISOString());
    db.prepare('DELETE FROM discord_oauth_states WHERE expires_at < ?').run(t.toISOString());
    return enqueueAll(db, 'rekonsiliasi', { priority: PRIORITY.periodic, runAfter: t });
  }

  const safely = (fn) => async () => {
    try { await fn(); } catch (e) { log.error('[discord] worker gagal:', e.message); }
  };

  function start({ tickMs = 2000 } = {}) {
    recoverRunning(db);
    workerStatus.running = true;
    reconcileAll();
    timers = [
      setInterval(safely(tick), tickMs),
      setInterval(safely(reconcileAll), cfg.reconcileMinutes * 60_000),
    ];
    timers.forEach((t) => t.unref());
    // Ditunda satu putaran agar transaksi yang mengantrekan tugas sudah selesai.
    unsubscribe = onEnqueue(() => setImmediate(safely(tick)));
    safely(tick)();
  }

  function stop() {
    timers.forEach(clearInterval);
    unsubscribe?.();
    workerStatus.running = false;
  }

  return { tick, reconcileAll, start, stop };
}
