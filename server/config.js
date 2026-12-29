import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function num(v, d) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

const publicUrl = (process.env.PUBLIC_URL || 'http://localhost:5173').replace(/\/$/, '');
const env = (name) => String(process.env[name] || '').trim();

export const config = {
  root,
  port: num(process.env.PORT, 8787),
  host: process.env.HOST || '127.0.0.1',
  dbPath: process.env.DB_PATH || path.join(root, 'data', 'iup.db'),
  publicUrl,
  isProd: process.env.NODE_ENV === 'production',
  sessionDays: num(process.env.SESSION_DAYS, 60),
  // Email (Resend). Tanpa kunci, email dicetak ke log server.
  resendApiKey: process.env.RESEND_API_KEY || '',
  mailFrom: process.env.MAIL_FROM || 'STRIKE <no-reply@example.com>',
  // Masuk dengan Google (opsional).
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  // Kalibrasi kesulitan dijalankan berkala (jam).
  calibrationIntervalHours: num(process.env.CALIBRATION_INTERVAL_HOURS, 24),
  importMaxMb: num(process.env.IMPORT_MAX_MB, 40),
  // Integrasi Discord (opsional). Tanpa variabel ini fitur Discord mati dan web berjalan seperti biasa.
  // Penjelasan tiap variabel ada di docs/DISCORD.md.
  discord: {
    clientId: env('DISCORD_CLIENT_ID'),
    clientSecret: env('DISCORD_CLIENT_SECRET'),
    redirectUri: env('DISCORD_REDIRECT_URI') || `${publicUrl}/api/auth/discord/callback`,
    botToken: env('DISCORD_BOT_TOKEN'),
    guildId: env('DISCORD_GUILD_ID'),
    roles: {
      super: env('DISCORD_ROLE_SUPER_ID'),
      free: env('DISCORD_ROLE_FREE_ID'),
      verified: env('DISCORD_ROLE_VERIFIED_ID'),
      unverified: env('DISCORD_ROLE_UNVERIFIED_ID'),
    },
    inviteUrl: env('DISCORD_INVITE_URL'),
    // Uji coba aman: worker hanya membaca dari Discord dan mencatat perubahan yang akan dilakukan.
    dryRun: env('DISCORD_SYNC_DRY_RUN') === '1',
    requireVerifiedEmail: env('DISCORD_VERIFY_REQUIRES_EMAIL') !== '0',
    reconcileMinutes: Math.max(1, num(process.env.DISCORD_RECONCILE_MINUTES, 5)),
    // Kunci bersama antara bot dan backend, minimal 32 karakter.
    internalToken: env('STRIKE_INTERNAL_TOKEN'),
  },
};

const SNOWFLAKE = /^\d{15,22}$/;
export const isSnowflake = (v) => SNOWFLAKE.test(String(v || ''));

export function discordLinkingEnabled() {
  const d = config.discord;
  return !!(d.clientId && d.clientSecret);
}

export function discordSyncEnabled() {
  const d = config.discord;
  const roles = Object.values(d.roles);
  return !!d.botToken && isSnowflake(d.guildId) && roles.every(isSnowflake) && new Set(roles).size === roles.length;
}
