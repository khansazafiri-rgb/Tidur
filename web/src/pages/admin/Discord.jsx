import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { get, post } from '../../lib/api.js';
import { dateId, num } from '../../lib/format.js';
import { Alert, Button, ErrorState, Field, Modal, Skeleton, Tabs } from '../../components/ui.jsx';
import { AdminTitle } from './AdminApp.jsx';

const when = (s) => (s ? dateId(s, { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–');
const SYNC = {
  ok: ['chip-success', 'Sesuai'], pending: ['chip-info', 'Menunggu'], not_in_guild: ['chip-warn', 'Belum bergabung'],
  error: ['chip-danger', 'Gagal'], dry_run: ['chip-muted', 'Dry run'],
};
const MEMBER_STATE = { active: ['chip-success', 'Aktif'], scheduled: ['chip-info', 'Terjadwal'], expired: ['chip-muted', 'Kedaluwarsa'], revoked: ['chip-danger', 'Dicabut'] };

function Table({ head, children, empty }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-sunken text-left"><tr>{head.map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
      {empty && <p className="py-8 text-center text-muted">{empty}</p>}
    </div>
  );
}

function useList(path, version) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => { setError(null); return get(path).then(setData).catch(setError); }, [path]);
  useEffect(() => { load(); }, [load, version]);
  return { data, error, load };
}

function Loading({ list, children }) {
  if (list.error) return <ErrorState error={list.error} onRetry={list.load} />;
  if (!list.data) return <Skeleton className="h-64" />;
  return children(list.data);
}

function Accounts({ run, busy, version }) {
  const list = useList('/admin/discord/accounts?limit=200', version);
  return (
    <Loading list={list}>{(d) => (
      <Table head={['Pengguna', 'Discord', 'Membership', 'Sinkronisasi', 'Terakhir berhasil', '']} empty={!d.accounts.length && 'Belum ada akun yang terhubung.'}>
        {d.accounts.map((a) => {
          const [cls, label] = SYNC[a.status] || SYNC.pending;
          return (
            <tr key={a.user_id} className="border-t border-line align-top">
              <td className="p-2"><p className="font-bold">{a.display_name}</p><p className="text-meta text-muted">{a.email}{a.email_verified ? '' : ' · email belum terverifikasi'}</p></td>
              <td className="p-2"><p>{a.global_name || a.username}</p><code className="text-meta text-muted">{a.discord_user_id}</code></td>
              <td className="p-2">{a.membership.tier === 'super' ? <><span className="chip-warn">Super</span><p className="text-meta text-muted">s.d. {when(a.membership.expires_at)}</p></> : <span className="chip-muted">Free</span>}</td>
              <td className="max-w-[260px] p-2"><span className={cls}>{label}</span>{a.last_error && <p className="mt-1 text-meta text-muted">{a.last_error}</p>}</td>
              <td className="p-2 text-meta">{when(a.last_success_at)}</td>
              <td className="p-2 text-right"><Button size="sm" variant="secondary" busy={busy === a.user_id} onClick={() => run(a.user_id, `/admin/discord/accounts/${a.user_id}/resync`, 'Resync diantrekan.')}>Resync</Button></td>
            </tr>
          );
        })}
      </Table>
    )}</Loading>
  );
}

function Memberships({ run, busy, version }) {
  const list = useList('/admin/discord/entitlements?limit=200', version);
  const [form, setForm] = useState({ email: '', ends_on: '', note: '' });
  const [revoke, setRevoke] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function grant(e) {
    e.preventDefault();
    if (await run('grant', '/admin/discord/entitlements', 'Membership Super diberikan.', form)) setForm({ email: '', ends_on: '', note: '' });
  }
  return (
    <>
      <form onSubmit={grant} className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <Field label="Email pengguna" htmlFor="g-email"><input id="g-email" type="email" className="input" value={form.email} onChange={set('email')} required /></Field>
        <Field label="Berlaku sampai (WIB)" htmlFor="g-end"><input id="g-end" type="date" className="input" value={form.ends_on} onChange={set('ends_on')} required /></Field>
        <Field label="Bukti atau alasan" htmlFor="g-note"><input id="g-note" className="input w-64" value={form.note} onChange={set('note')} minLength={3} maxLength={300} required /></Field>
        <Button type="submit" busy={busy === 'grant'}>Beri Super</Button>
        <p className="w-full text-meta text-muted">Berikan hanya setelah pembayaran benar-benar kamu cek sendiri. Setiap pemberian tercatat di audit.</p>
      </form>
      <Loading list={list}>{(d) => (
        <Table head={['Pengguna', 'Status', 'Berlaku', 'Sumber', 'Catatan', '']} empty={!d.entitlements.length && 'Belum ada membership berbayar.'}>
          {d.entitlements.map((m) => {
            const [cls, label] = MEMBER_STATE[m.state];
            return (
              <tr key={m.id} className="border-t border-line align-top">
                <td className="p-2">{m.email}</td>
                <td className="p-2"><span className={cls}>{label}</span></td>
                <td className="p-2 text-meta">{when(m.starts_at)}<br />s.d. {when(m.ends_at)}</td>
                <td className="p-2 text-meta">{m.source === 'admin' ? 'Manual' : `${m.provider}: ${m.external_ref}`}</td>
                <td className="max-w-[240px] p-2 text-meta text-muted">{m.note}</td>
                <td className="p-2 text-right">{(m.state === 'active' || m.state === 'scheduled') && <Button size="sm" variant="danger" onClick={() => setRevoke(m)}>Cabut</Button>}</td>
              </tr>
            );
          })}
        </Table>
      )}</Loading>
      <Modal open={!!revoke} onClose={() => setRevoke(null)} title="Cabut membership?" size="sm"
        footer={<><Button variant="ghost" onClick={() => setRevoke(null)}>Batal</Button><Button variant="dangerSolid" busy={busy === 'revoke'} onClick={async () => { await run('revoke', `/admin/discord/entitlements/${revoke.id}/revoke`, 'Membership dicabut.'); setRevoke(null); }}>Cabut</Button></>}>
        <p>{revoke?.email} akan kembali ke STRIKE Free.</p>
      </Modal>
    </>
  );
}

function Failures({ version }) {
  const list = useList('/admin/discord/failures?limit=200', version);
  return (
    <Loading list={list}>{(d) => (
      <Table head={['Waktu', 'Akun', 'Pemicu', 'HTTP', 'Percobaan', 'Pesan']} empty={!d.failures.length && 'Tidak ada kegagalan dalam 30 hari terakhir.'}>
        {d.failures.map((f) => (
          <tr key={f.id} className="border-t border-line align-top">
            <td className="whitespace-nowrap p-2 text-meta">{when(f.created_at)}</td>
            <td className="p-2">{f.email || <code className="text-meta">{f.discord_user_id}</code>}</td>
            <td className="p-2 text-meta">{f.reason}</td>
            <td className="p-2 tabular-nums">{f.http_status || '–'}{f.discord_code ? ` / ${f.discord_code}` : ''}</td>
            <td className="p-2 tabular-nums">{f.attempt}{f.final ? ' (menyerah)' : ''}</td>
            <td className="max-w-[360px] p-2 text-meta text-muted">{f.message}</td>
          </tr>
        ))}
      </Table>
    )}</Loading>
  );
}

function AuditTrail({ version }) {
  const list = useList('/admin/discord/audit?limit=200', version);
  return (
    <Loading list={list}>{(d) => (
      <Table head={['Waktu', 'Pelaku', 'Tindakan', 'Pengguna', 'Rincian']} empty={!d.entries.length && 'Belum ada catatan.'}>
        {d.entries.map((e) => (
          <tr key={e.id} className="border-t border-line align-top">
            <td className="whitespace-nowrap p-2 text-meta">{when(e.created_at)}</td>
            <td className="p-2 text-meta">{e.actor_email || e.actor_type}</td>
            <td className="p-2"><code className="text-meta">{e.action}</code></td>
            <td className="p-2 text-meta">{e.target_email || e.discord_user_id || '–'}</td>
            <td className="max-w-[320px] break-words p-2 text-meta text-muted">{Object.keys(e.detail).length ? JSON.stringify(e.detail) : ''}</td>
          </tr>
        ))}
      </Table>
    )}</Loading>
  );
}

export default function DiscordAdmin() {
  const [tab, setTab] = useState('akun');
  const [version, setVersion] = useState(0);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState('');
  const overview = useList('/admin/discord/overview', version);

  async function run(key, path, success, body) {
    setBusy(key); setMsg(null);
    try {
      await post(path, body);
      setMsg({ tone: 'success', text: success });
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setMsg({ tone: 'danger', text: e.message });
      return false;
    } finally {
      setBusy('');
    }
  }

  return (
    <>
      <AdminTitle title="Discord" intro="Akun terhubung, membership, dan sinkronisasi role. Role staf dan universitas tidak pernah disentuh.">
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setVersion((v) => v + 1)}><RefreshCw className="h-4 w-4" /> Muat ulang</Button>
          <Button size="sm" variant="secondary" busy={busy === 'all'} onClick={() => run('all', '/admin/discord/resync-all', 'Resync semua akun diantrekan.')}>Resync semua</Button>
        </div>
      </AdminTitle>
      {msg && <Alert tone={msg.tone} className="mb-4" onClose={() => setMsg(null)}>{msg.text}</Alert>}
      <Loading list={overview}>{(o) => (
        <>
          {!o.config.linking && <Alert tone="warn" className="mb-3">Tombol Connect Discord mati: DISCORD_CLIENT_ID atau DISCORD_CLIENT_SECRET belum diisi.</Alert>}
          {!o.config.sync && <Alert tone="warn" className="mb-3">Sinkronisasi role mati: token bot, ID server, atau ID empat role belum lengkap.</Alert>}
          {o.config.sync && o.config.dry_run && <Alert tone="info" className="mb-3">Mode uji coba (DISCORD_SYNC_DRY_RUN): tidak ada role yang benar-benar diubah.</Alert>}
          {o.worker.paused_until && <Alert tone="danger" className="mb-3">Worker dijeda sampai {when(o.worker.paused_until)}. {o.worker.last_error}</Alert>}
          <dl className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
            {[['Akun terhubung', o.counts.linked], ['Super aktif', o.counts.super_active], ['Tugas antre', o.counts.pending_jobs], ['Akun bermasalah', o.counts.errors], ['Tugas menyerah', o.counts.failed_jobs]].map(([label, value]) => (
              <div key={label} className="card p-3"><dt className="text-meta text-muted">{label}</dt><dd className="font-display text-2xl font-bold tabular-nums">{num(value)}</dd></div>
            ))}
          </dl>
        </>
      )}</Loading>
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[
        { value: 'akun', label: 'Akun terhubung' }, { value: 'membership', label: 'Membership' },
        { value: 'gagal', label: 'Kegagalan' }, { value: 'audit', label: 'Audit' },
      ]} />
      {tab === 'akun' && <Accounts run={run} busy={busy} version={version} />}
      {tab === 'membership' && <Memberships run={run} busy={busy} version={version} />}
      {tab === 'gagal' && <Failures version={version} />}
      {tab === 'audit' && <AuditTrail version={version} />}
    </>
  );
}
