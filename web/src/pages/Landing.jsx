import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenText, Clock, LineChart, ListChecks, Zap } from 'lucide-react';
import { get } from '../lib/api.js';
import { num } from '../lib/format.js';
import { useAuth } from '../lib/auth.jsx';
import { CATATAN } from '../lib/catatan.js';
import { Reveal, useParallax, useSeen } from '../lib/fx.jsx';
import { usePrefs } from '../lib/prefs.jsx';
import { CampusArt, SkyDeco } from '../components/art.jsx';
import { CountUp, Skeleton } from '../components/ui.jsx';
import { SubtopicIcon, UnitImage, toneOf } from '../components/learn.jsx';
import { useMascotContext } from '../mascot/Mascot.jsx';
import { assetUrls } from '../mascot/engine.js';

const SampleQuestion = lazy(() => import('../components/SampleQuestion.jsx'));

const CAMPUS_ART = { UNAIR: 'kampus-unair', UGM: 'kampus-ugm', UI: 'kampus-ui' };

const TICKER = [
  ['NUMERIK.BARISAN', 'Barisan'], ['VERBAL.ANALOGI', 'Analogi'], ['LOGIKA.SILOGISME', 'Silogisme'], ['ENGLISH.READING', 'Reading'],
  ['NUMERIK.GEOMETRI', 'Geometri'], ['VERBAL.SINONIM', 'Sinonim'], ['LOGIKA.URUTAN', 'Urutan & posisi'], ['ENGLISH.STRUCTURE', 'Structure'],
  ['NUMERIK.HIMPUNAN', 'Himpunan'], ['LOGIKA.PENALARAN_KRITIS', 'Penalaran kritis'], ['VERBAL.ANTONIM', 'Antonim'], ['NUMERIK.DATA', 'Baca data'],
];

/** Gambar kampus yang bergerak halus mengikuti kursor, dikelilingi cuplikan soal. */
function HeroScene() {
  const ref = useParallax();
  const chip = (unit) => { const t = toneOf(unit); return { cls: `${t.bg} ${t.ink}`, lip: t.lip }; };
  const chips = [
    { ...chip('NUMERIK'), text: '2, 4, 8, 16, …', pos: '-left-2 top-[7%] sm:-left-6', depth: 26, r: '-5deg', fd: '0s' },
    { ...chip('VERBAL'), text: 'dokter : pasien', pos: 'left-[36%] -top-4 sm:-top-6', depth: 14, r: '3deg', fd: '-1.6s' },
    { ...chip('LOGIKA'), text: 'Jika P, maka Q', pos: '-bottom-5 left-[6%] sm:-bottom-6', depth: 20, r: '3deg', fd: '-3.1s' },
  ];
  return (
    <div ref={ref} className="hero-scene mx-1 mt-6 md:mt-0">
      <div className="hero-frame">
        <CampusArt name="hero" eager alt="Oyen, kucing dokter maskot STRIKE, menyambut di depan kampus" className="block aspect-[16/9.4] w-full object-cover" />
      </div>
      {chips.map((c) => (
        <div key={c.text} className={`hero-chip ${c.pos}`} style={{ '--depth': c.depth }} aria-hidden="true">
          <span className={`${c.cls} text-sm sm:text-base`} style={{ '--lip': c.lip, '--r': c.r, '--fd': c.fd }}>{c.text}</span>
        </div>
      ))}
      <div className="hero-chip -bottom-5 right-[4%] sm:-bottom-6" style={{ '--depth': 30 }} aria-hidden="true">
        <span className="bg-accent text-sm text-accent-on sm:text-base" style={{ '--lip': 'var(--accent-lip)', '--r': '-3deg', '--fd': '-4.2s' }}><Zap className="h-4 w-4 fill-current" /> 5x beruntun</span>
      </div>
    </div>
  );
}

function BigNumber({ value, label }) {
  const { reducedMotion } = usePrefs();
  const [ref, seen] = useSeen();
  return (
    <div ref={ref}>
      <p className="font-display text-4xl font-semibold leading-none tabular-nums sm:text-5xl">{seen ? <CountUp value={value} reduced={reducedMotion} format={(v) => num(Math.round(v))} /> : num(reducedMotion ? value : 0)}</p>
      <p className="mt-1 text-sm font-semibold text-white/85">{label}</p>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [sample, setSample] = useState(undefined);
  useMascotContext('landingPage');

  useEffect(() => {
    get('/public/overview').then(setData).catch(() => {});
    get('/public/sample').then((r) => setSample(r.sample)).catch(() => setSample(null));
  }, []);

  const cta = user ? { to: '/beranda', label: 'Buka beranda' } : { to: '/daftar', label: 'Daftar gratis' };
  const wave = assetUrls('wave');
  const curated = CATATAN.reduce((n, b) => n + b.quiz, 0);

  return (
    <div className="overflow-x-clip">
      <section className="wrap grid items-center gap-10 pb-12 pt-8 md:grid-cols-[1.05fr_1fr] md:pb-16 md:pt-14">
        <div>
          <h1 className="font-display text-hero font-semibold">
            Latihan soal IUP yang{' '}
            <span className="relative whitespace-nowrap text-primary-ink">ada pembahasannya
              <svg className="underline-draw absolute -bottom-2 left-0 w-full" height="10" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 7 Q 50 1 100 6 T 198 4" stroke="rgb(var(--accent))" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
            </span>, di setiap soal.
          </h1>
          <p className="mt-5 max-w-xl text-intro text-muted">
            STRIKE menemanimu menyiapkan tes masuk kedokteran jalur IUP di UNAIR, UGM, dan UI. Berlatih per subtopik bareng Oyen si kucing dokter, lalu lihat bagian mana yang masih lemah.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to={cta.to} className="btn-primary btn-lg max-sm:w-full">{cta.label} <ArrowRight className="h-5 w-5" /></Link>
            <Link to="/panduan/UNAIR" className="btn-secondary btn-lg max-sm:w-full">Lihat format tes</Link>
          </div>
          <p className="mt-5 text-sm font-semibold text-muted">Gratis{data?.question_count ? `, ${num(data.question_count)} soal siap dikerjakan` : ''}, tanpa iklan.</p>
        </div>
        <HeroScene />
      </section>

      <div className="ticker border-y-2 border-line bg-surface/70 py-3" aria-hidden="true">
        <div className="ticker-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 gap-3 pr-3">
              {TICKER.map(([code, name]) => {
                const t = toneOf(code.split('.')[0]);
                return <span key={code} className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 font-display font-semibold ${t.bg} ${t.ink}`}><SubtopicIcon code={code} className="h-4 w-4" /> {name}</span>;
              })}
            </div>
          ))}
        </div>
      </div>

      <section className="wrap grid gap-8 py-14 md:grid-cols-2 md:items-center md:gap-12" aria-labelledby="cuplikan">
        <div>
          <h2 id="cuplikan" className="font-display text-page font-semibold">Bukan sekadar kunci jawaban</h2>
          <p className="mt-3 text-intro text-muted">
            Tes IUP penuh pola dan trik. Di sini setiap soal punya penjelasan langkah demi langkah, label subtopik, dan tingkat kesulitan. Coba satu, langsung dari sini.
          </p>
          <ul className="mt-7 space-y-5">
            {[
              [ListChecks, 'Latihan per subtopik', 'Barisan, analogi, silogisme, reading, dan 18 subtopik lain.', 'NUMERIK'],
              [Clock, 'Mode santai atau mode ujian', 'Pembahasan langsung setelah menjawab, atau setelah sesi selesai dengan timer.', 'ENGLISH'],
              [LineChart, 'Tahu bagian yang lemah', 'Beranda memilihkan tiga subtopik yang paling perlu kamu latih hari ini.', 'LOGIKA'],
            ].map(([Icon, title, d, unit], i) => {
              const t = toneOf(unit);
              return (
                <Reveal as="li" key={title} delay={i * 80} className="flex gap-4">
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${t.fill} ${t.on}`} style={{ boxShadow: `0 4px 0 rgb(${t.lip})` }}><Icon className="h-6 w-6" /></span>
                  <span><strong className="block font-display text-lg font-semibold">{title}</strong><span className="text-muted">{d}</span></span>
                </Reveal>
              );
            })}
          </ul>
        </div>
        <Reveal>
          {sample === null ? null : (
            <Suspense fallback={<Skeleton className="h-[430px]" />}>
              {sample ? <SampleQuestion sample={sample} /> : <Skeleton className="h-[430px]" />}
            </Suspense>
          )}
        </Reveal>
      </section>

      <section className="wrap py-6" aria-labelledby="catatan">
        <Reveal className="panel-hero px-6 py-9 sm:px-10 sm:py-11">
          <SkyDeco />
          <div className="relative grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-center">
            <div>
              <h2 id="catatan" className="font-display text-page font-semibold">Belum paham materinya? Buka catatannya dulu</h2>
              <p className="mt-3 max-w-xl text-intro text-white/90">
                Catatan interaktif STRIKE menjelaskan tiap topik dari nol, dengan alat yang bisa kamu utak-atik, kartu hafalan, dan pilihan bahasa Indonesia atau English.
              </p>
              <Link to={user ? '/catatan' : '/daftar'} className="btn-accent btn-lg mt-6"><BookOpenText className="h-5 w-5" /> {user ? 'Buka catatan' : 'Daftar untuk membaca'}</Link>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <BigNumber value={CATATAN.length} label="bab interaktif" />
              <BigNumber value={curated} label="soal dibahas satu per satu" />
              <BigNumber value={6} label="bab TOEFL/ELPT" />
            </div>
          </div>
        </Reveal>
      </section>

      <section className="wrap py-12" aria-labelledby="kampus">
        <h2 id="kampus" className="font-display text-page font-semibold">Tiga kampus, tiga format tes</h2>
        <p className="mt-2 text-intro text-muted">Satu bank soal, dipetakan ke subtopik yang diuji tiap kampus.</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {(data?.universities || [{ code: 'UNAIR' }, { code: 'UGM' }, { code: 'UI' }]).map((u, i) => (
            <Reveal key={u.code} delay={i * 80}>
              <Link to={`/panduan/${u.code}`} className="card card-press campus-card group block h-full overflow-hidden">
                <div className="overflow-hidden"><CampusArt name={CAMPUS_ART[u.code]} className="aspect-[16/8] w-full object-cover" /></div>
                <div className="p-5">
                  <p className="font-display text-2xl font-semibold">{u.code}</p>
                  <p className="text-muted">{u.tagline || u.name}</p>
                  <span className="mt-3 inline-flex items-center gap-1 font-bold text-primary-ink">Panduan kampus <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {data && (
        <section className="wrap py-8" aria-labelledby="unit">
          <h2 id="unit" className="font-display text-page font-semibold">Yang akan kamu latih</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {data.units.map((u, i) => {
              const t = toneOf(u.code);
              return (
                <Reveal key={u.code} delay={(i % 6) * 55}>
                  <div className={`unit-card h-full rounded-card border-2 ${t.bg} p-3 text-center`} style={{ borderColor: `rgb(${t.lip})`, boxShadow: `0 5px 0 rgb(${t.lip})` }}>
                    <UnitImage unit={u.code} className="mx-auto aspect-square w-full max-w-[140px] object-contain" />
                    <p className={`mt-1 font-display text-lg font-semibold ${t.ink}`}>{u.name}</p>
                    <p className="text-meta font-semibold text-ink/75">{u.question_count ? `${num(u.question_count)} soal` : 'Segera hadir'}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      <section className="wrap pb-12 pt-24">
        <Reveal className="panel-hero">
          <SkyDeco />
          <div className="relative flex flex-col items-start gap-6 px-6 py-9 sm:min-h-[220px] sm:flex-row sm:items-center sm:px-10">
            <div className="max-w-xl sm:pr-52 lg:max-w-2xl">
              <h2 className="font-display text-page font-semibold">Mulai dari 10 soal hari ini</h2>
              <p className="mt-2 text-intro text-white/90">Progresmu tersimpan di semua perangkat, jadi bisa lanjut dari HP atau laptop.</p>
              <Link to={cta.to} className="btn-accent btn-lg mt-5">{cta.label} <ArrowRight className="h-5 w-5" /></Link>
            </div>
            <picture className="pointer-events-none absolute bottom-0 right-3 hidden sm:right-10 sm:block">
              <source srcSet={wave.webp} type="image/webp" />
              <img src={wave.png} alt="" width="367" height="512" loading="lazy" className="cutout h-[290px] w-auto" />
            </picture>
          </div>
        </Reveal>
        <p className="mx-auto mt-8 max-w-2xl text-center text-meta text-muted">
          Informasi format tes berasal dari file soal dan cerita peserta, bukan dari kampus. STRIKE tidak berafiliasi dengan UNAIR, UGM, atau UI.
        </p>
      </section>
    </div>
  );
}
