// Efek gerak bersama. Semuanya diam bila pengguna memilih "kurangi gerak", dan hanya memakai
// transform/opacity supaya tetap ringan di ponsel.
import { useEffect, useRef, useState } from 'react';

export const prefersReduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const finePointer = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;

/** Isi muncul pelan saat pertama kali masuk layar. Anak bisa diberi jeda lewat `delay` (ms). */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', style, children, ...rest }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(() => prefersReduced() || !window.IntersectionObserver);
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return <Tag ref={ref} className={`reveal ${seen ? 'is-in' : ''} ${className}`} style={{ ...style, '--d': `${delay}ms` }} {...rest}>{children}</Tag>;
}

/** true setelah elemen pernah terlihat (dipakai angka yang menghitung naik). */
export function useSeen() {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    if (!window.IntersectionObserver) { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

/**
 * Paralaks mengikuti kursor dengan pegas halus. Nilai -1..1 ditulis ke --mx dan --my,
 * jadi tiap lapisan menentukan sendiri seberapa jauh ia bergerak lewat CSS.
 */
export function useParallax() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced() || !finePointer()) return undefined;
    const pos = { x: 0, y: 0 };
    const goal = { x: 0, y: 0 };
    let raf = 0;
    const tick = () => {
      pos.x += (goal.x - pos.x) * 0.09;
      pos.y += (goal.y - pos.y) * 0.09;
      el.style.setProperty('--mx', pos.x.toFixed(4));
      el.style.setProperty('--my', pos.y.toFixed(4));
      raf = Math.abs(goal.x - pos.x) + Math.abs(goal.y - pos.y) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const move = (e) => {
      const r = el.getBoundingClientRect();
      goal.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      goal.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      start();
    };
    const leave = () => { goal.x = 0; goal.y = 0; start(); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); };
  }, []);
  return ref;
}

const SHAPES = {
  star: '<path d="M12 1.8l3 6.6 7.2.8-5.3 4.9 1.4 7.1L12 17.7l-6.3 3.5 1.4-7.1L1.8 9.2 9 8.4z"/>',
  bolt: '<path d="M13.5 1 3.5 13.6h6.6L8.8 23l11.7-14.2h-7.4z"/>',
  dot: '<circle cx="12" cy="12" r="7"/>',
};
const COLORS = ['--accent', '--warn', '--success', '--english', '--logika', '--verbal'];

/** Percikan bintang dari sebuah elemen. `power` 1 sampai 3 menambah jumlah dan jangkauan. */
export function burstFrom(el, { power = 1, shapes = ['star', 'dot'], colors = COLORS } = {}) {
  if (!el || prefersReduced() || !el.animate) return;
  const r = el.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.className = 'burst';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const n = 10 + power * 6;
  let longest = 0;
  for (let i = 0; i < n; i++) {
    const size = 9 + Math.random() * 11;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    p.setAttribute('viewBox', '0 0 24 24');
    p.innerHTML = SHAPES[shapes[i % shapes.length]];
    p.style.cssText = `width:${size}px;height:${size}px;left:${r.left + r.width / 2 - size / 2}px;top:${r.top + r.height / 2 - size / 2}px;fill:rgb(var(${colors[i % colors.length]}))`;
    layer.appendChild(p);
    const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const d = (46 + Math.random() * 54) * (0.8 + power * 0.35);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d - 18;
    const dur = 620 + Math.random() * 380;
    longest = Math.max(longest, dur);
    p.animate([
      { transform: 'translate(0,0) scale(.4) rotate(0)', opacity: 1 },
      { transform: `translate(${x}px,${y}px) scale(1) rotate(${(Math.random() - 0.5) * 220}deg)`, opacity: 1, offset: 0.55, easing: 'cubic-bezier(.4,0,.8,.6)' },
      { transform: `translate(${x * 1.12}px,${y + 58}px) scale(.5) rotate(${(Math.random() - 0.5) * 420}deg)`, opacity: 0 },
    ], { duration: dur, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
  }
  setTimeout(() => layer.remove(), longest + 80);
}
