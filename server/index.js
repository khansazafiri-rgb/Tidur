import { config, discordSyncEnabled } from './config.js';
import { createDiscordClient } from './lib/discord/client.js';
import { createDiscordWorker } from './lib/discord/worker.js';
import { getDb } from './db.js';
import { createApp } from './app.js';
import { runCalibration } from './lib/calibration.js';
import { cleanupExpired } from './routes/auth.js';

const db = getDb();
const app = createApp();

app.listen(config.port, config.host, () => {
  console.log(`STRIKE (Persiapan IUP) berjalan di http://${config.host}:${config.port}`);
  const n = db.prepare("SELECT COUNT(*) AS n FROM questions WHERE status = 'active'").get().n;
  console.log(`Soal aktif: ${n}${n ? '' : ' (bank soal masih kosong, jalankan "npm run import -- <folder>")'}`);
});

// Kalibrasi kesulitan dan pembersihan token kedaluwarsa, berkala.
const every = config.calibrationIntervalHours * 36e5;
function housekeeping() {
  try {
    const r = runCalibration(db);
    cleanupExpired(db);
    console.log(`[kalibrasi] ${r.calibrated} soal dikalibrasi dari ${r.questions_with_data} soal yang punya data`);
  } catch (e) {
    console.error('[kalibrasi] gagal:', e.message);
  }
}
setTimeout(housekeeping, 60_000).unref();
setInterval(housekeeping, every).unref();

// Sinkronisasi role Discord, hanya bila token bot dan ID server/role sudah diisi.
if (discordSyncEnabled()) {
  const d = config.discord;
  const client = createDiscordClient({ token: d.botToken, guildId: d.guildId, managedRoleIds: Object.values(d.roles), siteUrl: config.publicUrl });
  createDiscordWorker({ db, client, cfg: d }).start();
  console.log(`[discord] sinkronisasi role aktif${d.dryRun ? ' (DRY RUN: tidak ada role yang diubah)' : ''}, rekonsiliasi tiap ${d.reconcileMinutes} menit`);
} else if (config.discord.botToken || config.discord.guildId) {
  console.warn('[discord] konfigurasi belum lengkap; sinkronisasi role tidak dijalankan. Lihat docs/DISCORD.md.');
}
