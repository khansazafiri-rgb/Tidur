// Antrean sinkronisasi role yang disimpan di SQLite. Satu jenis tugas saja: "samakan role akun Discord
// ini dengan keadaan di database". Keadaan dibaca saat tugas dijalankan, jadi tugas yang tertunda atau
// diulang tidak pernah menerapkan data basi.

export const PRIORITY = { periodic: 0, event: 1 };

const listeners = new Set();
/** Dipakai worker supaya tugas baru langsung dikerjakan. Mengembalikan fungsi untuk berhenti mendengar. */
export function onEnqueue(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function enqueueSync(db, discordUserId, reason, { priority = PRIORITY.event, runAfter = new Date() } = {}) {
  db.prepare("INSERT OR IGNORE INTO discord_sync_state(discord_user_id) VALUES (?)").run(discordUserId);
  // Tugas berkala tidak boleh memotong jeda coba-ulang tugas yang sedang menunggu.
  db.prepare(`INSERT INTO discord_jobs(discord_user_id, reason, priority, run_after) VALUES (?, ?, ?, ?)
    ON CONFLICT(discord_user_id) WHERE status = 'pending' DO UPDATE SET
      run_after = CASE WHEN excluded.priority > 0 THEN MIN(run_after, excluded.run_after) ELSE run_after END,
      attempts = CASE WHEN excluded.priority > 0 THEN 0 ELSE attempts END,
      reason = CASE WHEN excluded.priority >= priority THEN excluded.reason ELSE reason END,
      priority = MAX(priority, excluded.priority)`)
    .run(discordUserId, reason, priority, runAfter.toISOString());
  if (priority > PRIORITY.periodic) for (const fn of listeners) fn();
}

/** Antrekan sinkronisasi untuk pengguna STRIKE, bila akunnya terhubung ke Discord. */
export function enqueueForUser(db, userId, reason, options) {
  const link = db.prepare('SELECT discord_user_id FROM discord_links WHERE user_id = ?').get(userId);
  if (!link) return false;
  enqueueSync(db, link.discord_user_id, reason, options);
  return true;
}

/** Semua akun terhubung, ditambah akun yang sudah dilepas tetapi role-nya belum tercabut. */
export function enqueueAll(db, reason = 'rekonsiliasi', options = { priority: PRIORITY.periodic }) {
  const rows = db.prepare(`SELECT discord_user_id AS id FROM discord_links
    UNION SELECT discord_user_id FROM discord_sync_state`).all();
  for (const r of rows) enqueueSync(db, r.id, reason, options);
  return rows.length;
}

export function claimNext(db, now = new Date()) {
  const job = db.prepare(`SELECT * FROM discord_jobs j WHERE status = 'pending' AND run_after <= ?
    AND NOT EXISTS (SELECT 1 FROM discord_jobs r WHERE r.discord_user_id = j.discord_user_id AND r.status = 'running')
    ORDER BY priority DESC, run_after, id LIMIT 1`).get(now.toISOString());
  if (!job) return null;
  db.prepare("UPDATE discord_jobs SET status = 'running' WHERE id = ?").run(job.id);
  return job;
}

export function completeJob(db, job) {
  db.prepare('DELETE FROM discord_jobs WHERE id = ?').run(job.id);
  db.prepare("DELETE FROM discord_jobs WHERE discord_user_id = ? AND status = 'dead'").run(job.discord_user_id);
}

export function rescheduleJob(db, job, { runAfter, attempts, error }) {
  const newer = db.prepare("SELECT id FROM discord_jobs WHERE discord_user_id = ? AND status = 'pending'").get(job.discord_user_id);
  // Sudah ada tugas lebih baru untuk akun ini (misalnya baru dilepas): tugas itu yang dipakai.
  if (newer) return void db.prepare('DELETE FROM discord_jobs WHERE id = ?').run(job.id);
  db.prepare("UPDATE discord_jobs SET status = 'pending', run_after = ?, attempts = ?, last_error = ? WHERE id = ?")
    .run(runAfter.toISOString(), attempts, error, job.id);
}

export function killJob(db, job, { attempts, error }) {
  db.prepare("DELETE FROM discord_jobs WHERE discord_user_id = ? AND status = 'dead'").run(job.discord_user_id);
  db.prepare("UPDATE discord_jobs SET status = 'dead', attempts = ?, last_error = ? WHERE id = ?").run(attempts, error, job.id);
}

/** Tugas yang tertinggal "running" karena proses mati dikembalikan ke antrean. */
export function recoverRunning(db) {
  const stuck = db.prepare("SELECT * FROM discord_jobs WHERE status = 'running'").all();
  for (const job of stuck) rescheduleJob(db, job, { runAfter: new Date(), attempts: job.attempts, error: job.last_error });
  return stuck.length;
}
