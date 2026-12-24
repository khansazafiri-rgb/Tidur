// Ilustrasi yang ikut tema: siang di mode terang, malam di mode gelap (lihat scripts/night-images.py).
import { usePrefs } from '../lib/prefs.jsx';

const BASE = '/illustrations/';

export function CampusArt({ name, className = '', style, eager = false, alt = '' }) {
  const { dark } = usePrefs();
  const hero = name === 'hero';
  const day = `${BASE}${name}.webp`;
  const night = `${BASE}${name}-malam.webp`;
  const small = dark ? `${BASE}hero-malam-800.webp` : `${BASE}hero-800.webp`;
  return (
    <img
      src={dark ? night : day}
      srcSet={hero ? `${small} 800w, ${dark ? night : day} 1600w` : undefined}
      sizes={hero ? '(max-width: 768px) 100vw, 50vw' : undefined}
      data-other-theme={dark ? (hero ? `${BASE}hero-800.webp` : day) : (hero ? `${BASE}hero-malam-800.webp` : night)}
      alt={alt}
      width={hero ? 1600 : 1200}
      height={hero ? 900 : 676}
      className={className}
      style={style}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      {...(eager ? { fetchpriority: 'high' } : {})}
    />
  );
}

/** Hiasan langit di dalam panel berwarna: awan di mode terang, bulan dan bintang di mode gelap. */
export function SkyDeco() {
  return (
    <div className="sky-deco" aria-hidden="true">
      <span className="sky-stars" />
      <span className="sky-moon" />
      <span className="sky-cloud sky-cloud-a" />
      <span className="sky-cloud sky-cloud-b" />
    </div>
  );
}
