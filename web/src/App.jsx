import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth, isStaff } from './lib/auth.jsx';
import { PrefsProvider } from './lib/prefs.jsx';
import { get } from './lib/api.js';
import { MascotProvider } from './mascot/Mascot.jsx';
import { AppLayout, PublicLayout } from './components/Layout.jsx';
import { PageSkeleton } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Register, ForgotPassword, ResetPassword, VerifyEmail } from './pages/Auth.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Home from './pages/Home.jsx';
import Curriculum from './pages/Curriculum.jsx';
import PracticeSetup from './pages/PracticeSetup.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

// Halaman yang memuat rumus (KaTeX, 260 KB) atau jarang dibuka dimuat saat dibutuhkan,
// supaya halaman depan dan beranda cepat terbuka di koneksi seluler.
const Bookmarks = lazy(() => import('./pages/Bookmarks.jsx'));
const Guide = lazy(() => import('./pages/Guide.jsx'));
const Catatan = lazy(() => import('./pages/Catatan.jsx'));
const info = (name) => lazy(() => import('./pages/Info.jsx').then((m) => ({ default: m[name] })));
const About = info('About');
const Privacy = info('Privacy');
const Terms = info('Terms');
const Session = lazy(() => import('./pages/Session.jsx'));
const Result = lazy(() => import('./pages/Result.jsx'));
const AdminApp = lazy(() => import('./pages/admin/AdminApp.jsx'));
const Tutorial = lazy(() => import('./pages/Tutorial.jsx'));

function RequireAuth({ children, onboarding = true }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageSkeleton />;
  if (!user) return <Navigate to={`/masuk?lanjut=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (onboarding && !user.onboarded) return <Navigate to="/mulai" replace />;
  return children;
}

function RequireStaff({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSkeleton />;
  if (!user) return <Navigate to="/masuk?lanjut=/admin" replace />;
  if (!isStaff(user)) return <NotFound />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSkeleton />;
  if (user) return <Navigate to={user.onboarded ? '/beranda' : '/mulai'} replace />;
  return children;
}

// Judul tab per halaman, supaya riwayat dan tab peramban bisa dibedakan.
const TITLES = [
  [/^\/$/, null], [/^\/masuk/, 'Masuk'], [/^\/daftar/, 'Daftar'], [/^\/lupa-sandi|^\/atur-sandi/, 'Atur ulang sandi'],
  [/^\/verifikasi/, 'Verifikasi email'], [/^\/mulai/, 'Mulai'], [/^\/panduan\/(\w+)/, (m) => `Panduan ${m[1].toUpperCase()}`],
  [/^\/tentang/, 'Tentang'], [/^\/privasi/, 'Privasi'], [/^\/ketentuan/, 'Ketentuan'], [/^\/beranda/, 'Beranda'],
  [/^\/kurikulum/, 'Kurikulum'], [/^\/catatan/, 'Catatan'], [/^\/latihan/, 'Atur latihan'], [/^\/ditandai/, 'Soal ditandai'],
  [/^\/profil/, 'Profil'], [/^\/sesi\/[^/]+\/hasil/, 'Hasil latihan'], [/^\/sesi/, 'Latihan'], [/^\/tutorial/, 'Tutorial'], [/^\/admin/, 'Admin'],
];
const DEFAULT_TITLE = 'STRIKE · Latihan soal IUP Kedokteran UNAIR, UGM, UI';

function useDocumentTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    for (const [re, title] of TITLES) {
      const m = pathname.match(re);
      if (m) { const t = typeof title === 'function' ? title(m) : title; document.title = t ? `${t} · STRIKE` : DEFAULT_TITLE; return; }
    }
    document.title = 'Halaman tidak ditemukan · STRIKE';
  }, [pathname]);
}

function Shell() {
  useDocumentTitle();
  // Saklar admin untuk mematikan semua maskot.
  const [mascotEnabled, setMascotEnabled] = useState(true);
  useEffect(() => { get('/settings/public').then((s) => setMascotEnabled(s.mascot_enabled !== false)).catch(() => {}); }, []);
  return (
    <MascotProvider enabled={mascotEnabled}>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Landing />} />
            <Route path="masuk" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="daftar" element={<GuestOnly><Register /></GuestOnly>} />
            <Route path="lupa-sandi" element={<ForgotPassword />} />
            <Route path="atur-sandi" element={<ResetPassword />} />
            <Route path="verifikasi" element={<VerifyEmail />} />
            <Route path="mulai" element={<RequireAuth onboarding={false}><Onboarding /></RequireAuth>} />
            <Route path="panduan/:code" element={<Guide />} />
            <Route path="tentang" element={<About />} />
            <Route path="privasi" element={<Privacy />} />
            <Route path="ketentuan" element={<Terms />} />
          </Route>
          <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
            <Route path="beranda" element={<Home />} />
            <Route path="kurikulum" element={<Curriculum />} />
            <Route path="latihan/baru" element={<PracticeSetup />} />
            <Route path="catatan" element={<Catatan />} />
            <Route path="ditandai" element={<Bookmarks />} />
            <Route path="profil" element={<Profile />} />
            <Route path="sesi/:id/hasil" element={<Result />} />
          </Route>
          <Route path="sesi/:id" element={<RequireAuth><Session /></RequireAuth>} />
          <Route path="tutorial" element={<RequireAuth><Tutorial /></RequireAuth>} />
          <Route path="admin/*" element={<RequireStaff><AdminApp /></RequireStaff>} />
          <Route element={<PublicLayout />}>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </MascotProvider>
  );
}

export function App() {
  return (
    <PrefsProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </PrefsProvider>
  );
}
