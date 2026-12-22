import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { load, save } from './storage.js';

// Preferensi per perangkat: tema, ukuran teks soal, dan maskot melayang.
const PrefsCtx = createContext(null);
const THEME_COLOR = { light: '#F6F8FF', dark: '#0F1026' };

const systemDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
const isDark = (theme) => theme === 'dark' || (theme === 'system' && systemDark());

function applyTheme(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[dark ? 'dark' : 'light']);
}

/** Muat gambar versi tema lain lebih dulu supaya tidak berkedip saat berganti (paling lama 450 ms). */
export function preloadOtherTheme() {
  const urls = [...document.querySelectorAll('img[data-other-theme]')].map((i) => i.dataset.otherTheme);
  const jobs = [...new Set(urls)].map((src) => { const im = new Image(); im.src = src; return im.decode().catch(() => {}); });
  return Promise.race([Promise.all(jobs), new Promise((r) => { setTimeout(r, 450); })]);
}

export function PrefsProvider({ children }) {
  const [theme, setTheme] = useState(() => load('iup-theme', 'light'));
  const [dark, setDark] = useState(() => isDark(load('iup-theme', 'light')));
  const [textScale, setTextScale] = useState(() => load('iup-text-scale', 1));
  const [mascotHidden, setMascotHidden] = useState(() => load('iup-mascot-hidden', false));
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

  useEffect(() => {
    save('iup-theme', theme);
    const sync = () => { const d = isDark(theme); applyTheme(d); setDark(d); };
    sync();
    if (theme !== 'system' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [theme]);
  useEffect(() => { save('iup-text-scale', textScale); document.documentElement.style.setProperty('--q-scale', String(textScale)); }, [textScale]);
  useEffect(() => { save('iup-mascot-hidden', mascotHidden); }, [mascotHidden]);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  /** Ganti tema dengan lingkaran yang melebar dari tombol yang ditekan (bila peramban mendukung). */
  const switchTheme = useCallback(async (next, origin) => {
    const d = isDark(next);
    if (!document.startViewTransition || reducedMotion || !origin || d === dark) { setTheme(next); return; }
    const r = origin.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    await preloadOtherTheme();
    const root = document.documentElement;
    root.classList.add('theme-switching');
    const vt = document.startViewTransition(() => {
      flushSync(() => { setTheme(next); setDark(d); });
      applyTheme(d);
    });
    vt.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 620, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
    vt.finished.finally(() => root.classList.remove('theme-switching'));
  }, [dark, reducedMotion]);

  const value = useMemo(() => ({
    theme, setTheme, switchTheme, dark, textScale, setTextScale, mascotHidden, setMascotHidden, reducedMotion,
  }), [theme, switchTheme, dark, textScale, mascotHidden, reducedMotion]);
  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

export function usePrefs() {
  return useContext(PrefsCtx);
}

export const TEXT_SCALES = [1, 1.15, 1.3, 1.5];
