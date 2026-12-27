// Webhook pembayaran: POST /api/payments/webhook/:provider. Menolak semua penyedia yang belum didaftarkan.
import express from 'express';
import { getDb } from '../db.js';
import { rateLimit } from '../lib/ratelimit.js';
import { applyPaymentEvent, paymentProvider } from '../lib/payments.js';
import { EntitlementError } from '../lib/entitlements.js';

export const paymentsRouter = express.Router();

paymentsRouter.post('/webhook/:provider',
  rateLimit({ name: 'payment-webhook', windowMs: 60_000, max: 120 }),
  express.raw({ type: () => true, limit: '64kb' }),
  async (req, res) => {
    const adapter = paymentProvider(req.params.provider);
    if (!adapter) return res.status(404).json({ error: 'Alamat API tidak ditemukan.' });
    let event;
    try {
      event = await adapter.parseWebhook({ headers: req.headers, rawBody: Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0) });
    } catch (e) {
      console.error('[pembayaran] webhook ditolak:', req.params.provider, e.message);
      return res.status(401).json({ error: 'Notifikasi tidak bisa diverifikasi.' });
    }
    try {
      applyPaymentEvent(getDb(), req.params.provider, event);
      res.json({ ok: true });
    } catch (e) {
      console.error('[pembayaran] gagal diterapkan:', req.params.provider, e.message);
      res.status(e instanceof EntitlementError ? 422 : 500).json({ error: 'Notifikasi tidak bisa diproses.' });
    }
  });
