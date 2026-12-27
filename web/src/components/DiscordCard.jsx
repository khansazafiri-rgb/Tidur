import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Link2, Link2Off, RefreshCw } from 'lucide-react';
import { get, post } from '../lib/api.js';
import { dateId } from '../lib/format.js';
import { Alert, Button, Modal } from './ui.jsx';

// Kode hasil dari server setelah kembali dari Discord (/profil?discord=...).
const RESULT = {
  linked: ['success', 'Discord berhasil dihubungkan. Role di server diperbarui dalam beberapa saat.'],
  cancelled: ['info', 'Kamu membatalkan izin di Discord. Tidak ada yang berubah.'],
  expired: ['warn', 'Sesi menghubungkan sudah kedaluwarsa. Tekan Hubungkan Discord sekali lagi.'],
  failed: ['danger', 'Gagal menghubungi Discord. Coba lagi sebentar.'],
  discord_taken: ['danger', 'Akun Discord itu sudah terhubung ke akun STRIKE lain. Putuskan dulu dari akun tersebut.'],
  disconnect_first: ['warn', 'Akunmu sudah terhubung ke Discord lain. Putuskan dulu sebelum menggantinya.'],
  disabled: ['info', 'Integrasi Discord belum diaktifkan.'],
};

const SYNC = {
  ok: ['chip-success', 'Role sudah sesuai'],
  pending: ['chip-info', 'Menunggu sinkronisasi'],
  not_in_guild: ['chip-warn', 'Belum bergabung ke server'],
  error: ['chip-danger', 'Sinkronisasi gagal, akan diulang'],
  dry_run: ['chip-muted', 'Mode uji coba'],
};

export default function DiscordCard() {
  const [params, setParams] = useSearchParams();
  const [result] = useState(() => RESULT[params.get('discord')] || null);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const load = useCallback(() => get('/me/discord').then(setStatus).catch((e) => setError(e.message)), []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!params.has('discord')) return;
    const next = new URLSearchParams(params);
    next.delete('discord');
    setParams(next, { replace: true });
  }, [params, setParams]);

  async function connect() {
    setBusy('connect'); setError('');
    try {
      const { url } = await post('/me/discord/connect');
      window.location.assign(url);
    } catch (e) { setError(e.message); setBusy(''); }
  }
  async function disconnect() {
    setBusy('disconnect'); setError('');
    try { setStatus(await post('/me/discord/disconnect')); setConfirming(false); } catch (e) { setError(e.message); } finally { setBusy(''); }
  }

  // Disembunyikan bila integrasi belum diaktifkan dan akun ini tidak pernah terhubung.
  if (!status || (!status.enabled && !status.link)) return null;
  const { link, membership, verified, sync } = status;
  const [chip, label] = SYNC[sync?.status] || SYNC.pending;
  const premium = membership.tier === 'super';

  return (
    <section className="card mt-4 space-y-4 p-5 sm:p-6" aria-labelledby="judul-discord">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="judul-discord" className="font-display text-xl font-bold">Discord STRIKE Study</h2>
        <span className={premium ? 'chip-warn' : 'chip-muted'}>{premium ? 'STRIKE Super' : 'STRIKE Free'}</span>
      </div>
      {premium && <p className="text-meta text-muted">Membership Super berlaku sampai {dateId(membership.expires_at, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>}
      {result && <Alert tone={result[0]}>{result[1]}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      {link ? (
        <>
          <p>
            Terhubung sebagai <strong>{link.global_name || link.username}</strong>
            {link.global_name && link.username && <span className="text-muted"> ({link.username})</span>}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className={chip}>{label}</span>
            {sync?.last_success_at && <span className="text-meta text-muted">Terakhir sinkron {dateId(sync.last_success_at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
            <button type="button" className="link text-meta" onClick={load}><RefreshCw className="mr-1 inline h-3.5 w-3.5" />Muat ulang status</button>
          </div>
          {!verified && <Alert tone="info">Verifikasi email kamu dulu supaya mendapat role Verified Member.</Alert>}
          <div className="flex flex-wrap gap-2">
            {status.invite_url && <a className="btn-secondary" href={status.invite_url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Buka server</a>}
            <Button variant="danger" onClick={() => setConfirming(true)}><Link2Off className="h-4 w-4" /> Putuskan Discord</Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">Hubungkan akun Discord untuk mendapat role sesuai statusmu di server. STRIKE hanya membaca ID dan nama akun Discord-mu, bukan pesan atau daftar server.</p>
          {!verified && <Alert tone="info">Kamu bisa menghubungkan sekarang, tetapi role Verified Member baru diberikan setelah email terverifikasi.</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button busy={busy === 'connect'} onClick={connect}><Link2 className="h-4 w-4" /> Hubungkan Discord</Button>
            {status.invite_url && <a className="btn-secondary" href={status.invite_url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Gabung server</a>}
          </div>
        </>
      )}

      <Modal open={confirming} onClose={() => setConfirming(false)} title="Putuskan Discord?" size="sm"
        footer={<><Button variant="ghost" onClick={() => setConfirming(false)}>Batal</Button><Button variant="dangerSolid" busy={busy === 'disconnect'} onClick={disconnect}>Putuskan</Button></>}>
        <p>Role Verified, Free, dan Super di server akan dicabut. Membership di akun STRIKE tetap ada dan bisa dipakai lagi setelah kamu menghubungkan ulang.</p>
      </Modal>
    </section>
  );
}
