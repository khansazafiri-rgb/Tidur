import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpenText, Bookmark, Flame, Home, LayoutGrid, MailCheck, Map, Moon, Shield, Sun, Target, User, WifiOff, X } from 'lucide-react';
import { useAuth, isStaff } from '../lib/auth.jsx';
import { preloadOtherTheme, usePrefs } from '../lib/prefs.jsx';
import { post } from '../lib/api.js';
import { load, save } from '../lib/storage.js';
import { PageSkeleton } from './ui.jsx';
import { FloatingMascot, MascotSpacer, useMascot } from '../mascot/Mascot.jsx';

/** Tanda nama STRIKE: Oyen + tulisan dengan kilat sebagai huruf I. */
export function Logo({ compact = false, tight = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/brand/logo.webp" alt="" className="h-9 w-9 rounded-xl" width="36" height="36" />
      {!compact && (
        <span className={`flex items-center whitespace-nowrap font-display text-[1.45rem] font-bold leading-none tracking-wide ${tight ? 'max-[339px]:hidden' : ''}`}>
          <span className="sr-only">STRIKE</span>
          <span aria-hidden="true" className="flex items-center">
            STR
            <svg viewBox="0 0 14 24" className="mx-[1px] h-[1.12em] w-[0.6em] text-accent" fill="currentColor"><path d="M9.6.8 1 13.4c-.4.5 0 1.200.6 1.200h3.700L3.900 22.300c-.2.9 1 1.400 1.500.600L13.100 10c.4-.6 0-1.300-.7-1.300H9l1.900-7.100c.2-.9-.8-1.500-1.300-.800Z" /></svg>
            KE
          </span>
          <span className={`ml-2 rounded-lg bg-primary-soft px-1.5 py-1 text-[0.72rem] font-semibold leading-none tracking-normal text-primary-ink ${tight ? 'max-[419px]:hidden md:max-lg:hidden' : ''}`}>IUP</span>
        </span>
      )}
    </span>
  );
}

export function ThemeButton() {
  const { theme, dark, switchTheme } = usePrefs();
  const ref = useRef(null);
  return (
    <button
      ref={ref}
      type="button"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-ink hover:bg-sunken"
      onPointerEnter={preloadOtherTheme}
      onClick={() => switchTheme(dark ? 'light' : 'dark', ref.current)}
      aria-label={dark ? 'Pakai mode terang' : 'Pakai mode gelap'}
      title={theme === 'system' ? 'Mengikuti sistem' : undefined}
    >
      <span className="relative block h-5 w-5" aria-hidden="true">
        <Sun className="theme-icon absolute inset-0 h-5 w-5 text-warn" data-on={dark} />
        <Moon className="theme-icon absolute inset-0 h-5 w-5" data-on={!dark} />
      </span>
    </button>
  );
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-warn-soft px-4 py-2 text-center text-sm font-bold text-warn-ink">
      <WifiOff className="h-4 w-4" aria-hidden="true" />
      Kamu sedang offline. Jawaban yang kamu pilih akan dikirim begitu koneksi kembali.
    </div>
  );
}

function VerifyBanner() {
  const { user } = useAuth();
  const [hidden, setHidden] = useState(() => load('iup-verify-dismissed', false));
  const [state, setState] = useState('');
  const sent = state === 'sent';
  const send = () => { setState('sending'); post('/auth/verify/resend').then(() => setState('sent')).catch(() => setState('failed')); };
  if (!user || user.email_verified || hidden) return null;
  return (
    <div className="wrap pt-3">
      <div className="flex items-center gap-3 rounded-2xl border-2 border-primary/20 bg-primary-soft px-3 py-2 text-sm text-primary-ink">
        <MailCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 font-semibold">
          {sent ? <>Tautan verifikasi sudah dikirim ke <strong>{user.email}</strong>.</> : state === 'failed' ? 'Email belum terkirim. Coba lagi sebentar lagi.' : 'Verifikasi email supaya akunmu bisa dipulihkan.'}
        </span>
        {!sent && (
          <button type="button" className="shrink-0 rounded-xl bg-primary px-3 py-1 font-display font-semibold text-white disabled:opacity-60" disabled={state === 'sending'} onClick={send}>
            {state === 'sending' ? 'Mengirim...' : state === 'failed' ? 'Coba lagi' : 'Kirim'}
          </button>
        )}
        <button type="button" className="shrink-0 rounded-lg p-1 hover:bg-primary/10" aria-label="Tutup pengingat verifikasi" onClick={() => { save('iup-verify-dismissed', true); setHidden(true); }}>
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/** Chip streak dan misi harian di header (data dari maskot). */
function DailyChips() {
  const { daily } = useMascot();
  if (!daily) return null;
  const done = daily.today_answered >= daily.daily_goal;
  return (
    <div className="flex items-center gap-0.5 sm:gap-1.5">
      <span className="flex items-center gap-1 rounded-xl px-1 py-1 sm:px-2 font-display font-semibold text-accent-ink" title={`Streak ${daily.streak} hari`} aria-label={`Streak ${daily.streak} hari`}>
        <Flame className={`h-5 w-5 ${daily.streak ? 'flame fill-accent text-accent' : 'text-muted'}`} /> <span className={daily.streak ? '' : 'text-muted'}>{daily.streak}</span>
      </span>
      <span className={`flex items-center gap-1 rounded-xl px-1 py-1 sm:px-2 font-display font-semibold ${done ? 'text-success-ink' : 'text-primary-ink'}`} title="Misi hari ini" aria-label={`Misi hari ini ${daily.today_answered} dari ${daily.daily_goal} soal`}>
        <Target className="h-5 w-5" /> {Math.min(daily.today_answered, daily.daily_goal)}/{daily.daily_goal}
      </span>
    </div>
  );
}

const NAV = [
  { to: '/beranda', label: 'Beranda', icon: Home },
  { to: '/kurikulum', label: 'Kurikulum', icon: Map },
  { to: '/catatan', label: 'Catatan', icon: BookOpenText },
  { to: '/ditandai', label: 'Ditandai', icon: Bookmark },
  { to: '/profil', label: 'Profil', icon: User },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface/60">
      <div className="wrap flex flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-md">
          <Logo />
          <p className="mt-3">
            STRIKE, tempat latihan gratis untuk calon mahasiswa kedokteran jalur IUP. <strong className="text-ink">Bukan situs resmi</strong> UNAIR,
            UGM, maupun UI, dan tidak menjamin kelulusan.
          </p>
        </div>
        <nav aria-label="Informasi" className="flex flex-wrap gap-x-5 gap-y-2 font-bold">
          <Link className="hover:text-ink" to="/panduan/UNAIR">Panduan kampus</Link>
          <Link className="hover:text-ink" to="/tentang">Tentang</Link>
          <Link className="hover:text-ink" to="/privasi">Privasi</Link>
          <Link className="hover:text-ink" to="/ketentuan">Ketentuan</Link>
        </nav>
      </div>
    </footer>
  );
}

/** Isi halaman. Suspense ada di dalam kerangka supaya header tidak ikut hilang saat halaman dimuat. */
function Page() {
  const { pathname } = useLocation();
  return (
    <Suspense fallback={<PageSkeleton />}>
      <div key={pathname} className="page-in"><Outlet /></div>
    </Suspense>
  );
}

/** Kerangka halaman untuk pengguna yang sudah masuk. */
export function AppLayout() {
  const { user } = useAuth();
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Lewati ke konten
      </a>
      <OfflineBanner />
      <header className="sticky top-0 z-30 border-b-2 border-line bg-surface/90 backdrop-blur">
        <div className="wrap flex h-16 items-center gap-2 lg:gap-4">
          <Link to="/beranda" aria-label="Beranda STRIKE" className="shrink-0"><Logo tight /></Link>
          <nav aria-label="Utama" className="ml-1 hidden items-center md:flex lg:ml-4 lg:gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => `btn-ghost btn-sm border-2 !px-1.5 md:max-lg:!text-[0.86rem] lg:!px-3 ${isActive ? '!border-primary/30 !bg-primary-soft !text-primary-ink' : 'border-transparent'}`}>
                <Icon className="hidden h-4 w-4 lg:block" aria-hidden="true" /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            {isStaff(user) && (
              <Link to="/admin" className="btn-ghost btn-sm !px-2" aria-label="Panel admin" title="Panel admin"><Shield className="h-4 w-4" /><span className="hidden xl:inline">Admin</span></Link>
            )}
            <DailyChips />
            <ThemeButton />
          </div>
        </div>
      </header>
      <VerifyBanner />
      <main id="konten" className="flex-1 pb-24 md:pb-0">
        <Page />
        <MascotSpacer />
      </main>
      <Footer />
      <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-[62px] flex-col items-center justify-center gap-0.5 font-display text-[0.75rem] font-semibold xs:text-[0.8rem] ${isActive ? 'text-primary-ink' : 'text-muted'}`}>
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-12 place-items-center rounded-xl border-2 ${isActive ? 'border-primary/30 bg-primary-soft' : 'border-transparent'}`}><Icon className="h-5 w-5" strokeWidth={isActive ? 2.6 : 2} aria-hidden="true" /></span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
      <FloatingMascot bottomNav />
    </div>
  );
}

/** Kerangka halaman publik (landing, masuk, panduan, info). */
export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return (
    <div className="flex min-h-dvh flex-col">
      <OfflineBanner />
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="wrap flex h-16 items-center gap-3">
          <Link to="/" aria-label="Halaman depan STRIKE"><Logo /></Link>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <ThemeButton />
            {user ? (
              <Link to="/beranda" className="btn-primary btn-sm whitespace-nowrap"><LayoutGrid className="h-4 w-4" /> Beranda</Link>
            ) : (
              <>
                <Link to="/masuk" className="btn-ghost btn-sm whitespace-nowrap">Masuk</Link>
                <Link to="/daftar" className="btn-primary btn-sm whitespace-nowrap"><span>Daftar<span className="hidden sm:inline"> gratis</span></span></Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="konten" className="flex-1">
        <Page />
        <MascotSpacer />
      </main>
      <Footer />
      <FloatingMascot hideAtTop={location.pathname === '/'} />
    </div>
  );
}
