// Adapter pembayaran. Belum ada penyedia yang terpasang, jadi endpoint webhook menolak semuanya (404).
//
// Menambah penyedia berarti mendaftarkan objek dengan `parseWebhook({ headers, rawBody })` yang:
//   1. memverifikasi tanda tangan penyedia terhadap `rawBody` (dan, bila bisa, menanyakan ulang status ke API penyedia),
//   2. melempar galat bila tidak asli,
//   3. mengembalikan null untuk notifikasi yang tidak mengubah akses (misalnya "menunggu pembayaran"),
//   4. mengembalikan { type: 'paid', externalRef, userId, startsAt, endsAt } hanya bila uang sudah diterima,
//      atau { type: 'refunded', externalRef } untuk pengembalian dana dan pembatalan.
// `userId` harus berasal dari pesanan yang dibuat server, bukan dari isian bebas pembeli.
import { applyVerifiedPayment, revokeVerifiedPayment } from './entitlements.js';

const providers = new Map();

export function registerPaymentProvider(name, adapter) {
  providers.set(name, adapter);
}

export function unregisterPaymentProvider(name) {
  providers.delete(name);
}

export function paymentProvider(name) {
  return providers.get(name) || null;
}

export function applyPaymentEvent(db, provider, event) {
  if (!event) return { ignored: true };
  if (event.type === 'paid') return applyVerifiedPayment(db, { ...event, provider });
  if (event.type === 'refunded') return revokeVerifiedPayment(db, { ...event, provider });
  return { ignored: true };
}
