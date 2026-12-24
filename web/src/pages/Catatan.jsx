import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { num } from '../lib/format.js';
import { load, save } from '../lib/storage.js';
import { CATATAN, CATATAN_UNITS, babProgress, babUrl } from '../lib/catatan.js';
import { Reveal } from '../lib/fx.jsx';
import { EmptyState, PageHeader, ProgressBar, Segmented } from '../components/ui.jsx';
import { UnitImage, toneOf } from '../components/learn.jsx';
import { useMascotContext } from '../mascot/Mascot.jsx';

function BabCard({ bab, tone, progress, href, onOpen }) {
  const done = progress >= 1;
  return (
    <a href={href} onClick={onOpen} className="card-bold card-press flex h-full flex-col p-4" style={{ '--lip': tone.lip }}>
      <div className="flex items-start gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-lg font-semibold ${tone.fill} ${tone.on}`}>{bab.id}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-semibold leading-snug">{bab.title}</h3>
          <p className="mt-0.5 text-sm text-muted">{bab.desc}</p>
        </div>
      </div>
      <div className="mt-auto flex items-center gap-3 pt-4 text-meta font-bold text-muted">
        <span>{num(bab.quiz)} soal dibahas{bab.bank ? `, ${num(bab.bank)} di bank` : ''}</span>
        <span className={`ml-auto inline-flex items-center gap-1 ${done ? 'text-success-ink' : 'text-primary-ink'}`}>
          {done ? <><CheckCircle2 className="h-4 w-4" /> Selesai</> : <>{progress ? 'Lanjut' : 'Buka'} <ArrowRight className="h-4 w-4" /></>}
        </span>
      </div>
      {progress > 0 && !done && <ProgressBar value={progress} tone={tone.fill} thin className="mt-2" label={`Kemajuan bab ${bab.id}`} />}
    </a>
  );
}

export default function Catatan() {
  const { user } = useAuth();
  const targets = user.target_universities || [];
  const [kampus, setKampus] = useState('semua');
  const [q, setQ] = useState('');
  const [tick, setTick] = useState(0);
  const [last] = useState(() => load('iup-catatan-terakhir', null));
  useMascotContext('learningPage');

  // Kemajuan ditulis halaman bab; baca ulang saat kembali (termasuk dari cache tombol Kembali).
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener('pageshow', on);
    return () => window.removeEventListener('pageshow', on);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const progress = useMemo(() => Object.fromEntries(CATATAN.map((b) => [b.id, babProgress(b)])), [tick]);
  const finished = Object.values(progress).filter((p) => p >= 1).length;

  const term = q.trim().toLowerCase();
  const shown = CATATAN.filter((b) => (kampus === 'semua' || b.kampus.includes(kampus))
    && (!term || `${b.id} ${b.title} ${b.desc}`.toLowerCase().includes(term)));
  const lastBab = CATATAN.find((b) => b.id === last && progress[b.id] < 1);
  const open = (id) => () => save('iup-catatan-terakhir', id);

  return (
    <div className="wrap py-6 sm:py-8">
      <PageHeader title="Catatan interaktif" intro={`${CATATAN.length} bab dari nol sampai soal asli, dengan alat yang bisa diutak-atik. Tersedia dalam bahasa Indonesia dan English.`}>
        {lastBab && <a href={babUrl(lastBab.id, targets)} className="btn-accent">Lanjut baca {lastBab.id} <ArrowRight className="h-4 w-4" /></a>}
      </PageHeader>

      <div className="mb-7 flex flex-wrap items-end gap-4">
        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Cari bab</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" className="input !pl-11" placeholder="Cari: venn, sinonim, TOEFL" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Segmented value={kampus} onChange={setKampus} options={[{ value: 'semua', label: 'Semua' }, ...['UNAIR', 'UGM', 'UI'].map((u) => ({ value: u, label: u }))]} />
        <p className="ml-auto text-sm font-bold text-muted">{finished} dari {CATATAN.length} bab selesai</p>
      </div>

      {shown.length === 0 && <EmptyState pose="emptySearch" title="Babnya tidak ketemu" compact>Coba kata lain, atau pilih "Semua" kampus.</EmptyState>}

      <div className="space-y-10">
        {CATATAN_UNITS.map((u) => {
          const items = shown.filter((b) => b.unit === u.code);
          if (!items.length) return null;
          const tone = toneOf(u.tone || u.code);
          return (
            <section key={u.code} aria-labelledby={`cu-${u.code}`}>
              <div className="mb-4 flex items-center gap-3">
                <UnitImage unit={u.img || u.code} className="h-14 w-14 object-contain" />
                <div>
                  <h2 id={`cu-${u.code}`} className={`font-display text-2xl font-semibold ${tone.ink}`}>{u.name}</h2>
                  <p className="text-sm text-muted">{u.note}</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((b, i) => (
                  <Reveal key={b.id} delay={(i % 3) * 50}>
                    <BabCard bab={b} tone={tone} progress={progress[b.id]} href={babUrl(b.id, targets)} onOpen={open(b.id)} />
                  </Reveal>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
