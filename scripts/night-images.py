#!/usr/bin/env python3
"""Buat versi malam dari ilustrasi kampus untuk mode gelap.

    python3 scripts/night-images.py            # semua gambar
    python3 scripts/night-images.py hero       # satu gambar

Butuh numpy dan Pillow. Keluaran: web/public/illustrations/<nama>-malam.webp
Cara kerja: langit dicari dengan flood fill dari tepi atas lalu diganti langit malam,
sisanya digelapkan ke arah biru, jendela dinyalakan, dan Oyen tetap terang seperti disorot lampu.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'public', 'illustrations')

# cat: pusat dan jari-jari Oyen (relatif terhadap lebar dan tinggi); moon: posisi bulan.
IMAGES = {
    'hero': dict(cat=(0.815, 0.68, 0.135, 0.36), moon=(0.60, 0.17, 0.040), out=[('hero-malam', 1600), ('hero-malam-800', 800)]),
    'kampus-unair': dict(cat=(0.815, 0.68, 0.135, 0.36), moon=(0.60, 0.40, 0.030), out=[('kampus-unair-malam', 1200)]),
    'kampus-ugm': dict(cat=(0.815, 0.68, 0.135, 0.36), moon=(0.60, 0.40, 0.030), out=[('kampus-ugm-malam', 1200)]),
    'kampus-ui': dict(cat=(0.815, 0.68, 0.135, 0.36), moon=(0.60, 0.40, 0.030), out=[('kampus-ui-malam', 1200)]),
}


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def blur(mask, r):
    im = Image.fromarray((np.clip(mask, 0, 1) * 255).astype('uint8'))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype='float32') / 255


def hsv(rgb):
    a = np.asarray(Image.fromarray(rgb.astype('uint8')).convert('HSV'), dtype='float32')
    return a[..., 0] * 360 / 255, a[..., 1] / 255, a[..., 2] / 255


def sky_mask(rgb):
    h, w = rgb.shape[:2]
    hue, sat, val = hsv(rgb)
    cand = (val > 0.80) & (sat < 0.62) & (rgb[..., 2] >= rgb[..., 0] - 2) & (((hue > 180) & (hue < 240)) | (sat < 0.09))
    m = Image.fromarray(np.where(cand, 255, 0).astype('uint8')).copy()  # salinan: hasil fromarray hanya-baca
    for x in range(0, w, 12):
        for y in (2, int(h * 0.12), int(h * 0.25), int(h * 0.38)):
            if m.getpixel((x, y)) == 255:
                ImageDraw.floodfill(m, (x, y), 128)
    out = (np.asarray(m) == 128).astype('float32')
    out[int(h * 0.80):] = 0
    return out


def shared_masks(w, h):
    """Masker langit dan kaca dari versi UGM. Keempat ilustrasi punya komposisi yang sama,
    dan di UGM atapnya cokelat sehingga langit dan kaca paling mudah dipisahkan."""
    ref = np.asarray(Image.open(os.path.join(DIR, 'kampus-ugm.webp')).convert('RGB').resize((w, h), Image.LANCZOS), dtype='float32')
    hue, sat, val = hsv(ref)
    glass = ((hue > 140) & (hue < 235) & (sat > 0.16) & (sat < 0.74) & (val > 0.45)).astype('float32')
    return sky_mask(ref), glass


def night(name, cfg):
    src = os.path.join(DIR, f'{name}.webp')
    rgb = np.asarray(Image.open(src).convert('RGB'), dtype='float32')
    h, w = rgb.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype('float32')
    ny, nx = yy / h, xx / w
    hue, sat, val = hsv(rgb)

    cx, cy, rx, ry = cfg['cat']
    d = np.sqrt(((nx - cx) / rx) ** 2 + ((ny - cy) / ry) ** 2)
    core = 1 - smooth(0.86, 1.18, d)      # Oyen sendiri
    spill = 1 - smooth(0.6, 2.5, d)       # cahaya yang tumpah ke sekitarnya

    # Tanah dan bangunan: digelapkan, sedikit dipudarkan, digeser ke biru.
    lum = rgb.mean(axis=2, keepdims=True)
    base = rgb * 0.82 + lum * 0.18
    tint = np.array([0.33, 0.37, 0.66], dtype='float32')
    dark = base * tint + np.array([6, 6, 20], dtype='float32')
    lit = base * np.array([0.98, 0.90, 0.80], dtype='float32')
    amount = np.clip(core * 0.95 + spill * 0.30, 0, 0.96)[..., None]
    out = dark * (1 - amount) + lit * amount

    # Jendela: kaca biru atau hijau di area bangunan jadi kuning hangat.
    sky, glass = shared_masks(w, h)
    zone = np.zeros((h, w), dtype='float32')
    zone[(nx < 0.20) & (ny > 0.24) & (ny < 0.78)] = 1
    zone[(nx > 0.47) & (nx < 0.655) & (ny > 0.57) & (ny < 0.72)] = 1
    zone[(nx > 0.86) & (ny > 0.24) & (ny < 0.68)] = 1
    # Kaca harus dibatasi garis gelap; sisa langit di sela daun tidak ikut menyala.
    win = blur(glass * zone * (1 - sky) * (1 - core), 0.7)
    warm = np.array([255, 205, 112], dtype='float32') * (0.62 + 0.38 * val[..., None])
    out = out * (1 - win[..., None] * 0.86) + warm * win[..., None] * 0.86
    glow = blur(win, w * 0.012)[..., None]
    out = out + np.array([255, 170, 70], dtype='float32') * glow * 0.20

    # Langit malam: gradasi nila ke ungu, kabut hangat di cakrawala, bintang, bulan.
    g = np.clip(ny / 0.66, 0, 1)[..., None]
    top, mid, low = (np.array(c, dtype='float32') for c in ([17, 19, 56], [44, 44, 112], [112, 88, 158]))
    skyc = np.where(g < 0.55, top + (mid - top) * (g / 0.55), mid + (low - mid) * ((g - 0.55) / 0.45))
    rng = np.random.default_rng(7)
    stars = Image.new('L', (w, h), 0)
    dr = ImageDraw.Draw(stars)
    for _ in range(170):
        x, y = rng.random() * w, (rng.random() ** 1.4) * h * 0.58
        r = rng.choice([0.6, 0.8, 1.1, 1.7], p=[0.4, 0.3, 0.2, 0.1]) * w / 1200
        dr.ellipse([x - r, y - r, x + r, y + r], fill=int(rng.uniform(120, 255)))
    for _ in range(9):  # bintang bersudut empat, senada dengan gaya ilustrasi
        x, y, r = rng.uniform(0.25, 0.85) * w, rng.uniform(0.04, 0.42) * h, rng.uniform(5, 9) * w / 1200
        q = r * 0.22
        dr.polygon([(x, y - r), (x + q, y - q), (x + r, y), (x + q, y + q), (x, y + r), (x - q, y + q), (x - r, y), (x - q, y - q)], fill=245)
    st = np.asarray(stars.filter(ImageFilter.GaussianBlur(0.5 * w / 1200)), dtype='float32')[..., None] / 255
    skyc = skyc * (1 - st) + np.array([255, 246, 220], dtype='float32') * st

    mx, my, mr = cfg['moon'][0] * w, cfg['moon'][1] * h, cfg['moon'][2] * w
    dm = np.sqrt((xx - mx) ** 2 + (yy - my) ** 2)
    halo = np.exp(-np.maximum(dm - mr, 0) / (mr * 1.5))[..., None]
    skyc = skyc + np.array([120, 110, 90], dtype='float32') * halo * 0.62
    disk = (1 - smooth(mr - 1.4, mr + 0.6, dm))[..., None]
    moon = np.array([255, 240, 200], dtype='float32') * np.ones_like(skyc)
    for ox, oy, cr in ((-0.32, -0.22, 0.24), (0.30, 0.10, 0.17), (-0.06, 0.42, 0.20)):
        c = (1 - smooth(cr * mr - 1, cr * mr + 1, np.sqrt((xx - mx - ox * mr) ** 2 + (yy - my - oy * mr) ** 2)))[..., None]
        moon = moon * (1 - c) + np.array([240, 214, 158], dtype='float32') * c
    skyc = skyc * (1 - disk) + moon * disk

    s = blur(sky, 0.8 * w / 1200)[..., None]
    out = out * (1 - s) + skyc * s
    im = Image.fromarray(np.clip(out, 0, 255).astype('uint8'))
    for fname, width in cfg['out']:
        o = im if width == w else im.resize((width, round(h * width / w)), Image.LANCZOS)
        p = os.path.join(DIR, f'{fname}.webp')
        o.save(p, 'WEBP', quality=84, method=6)
        print(f'{fname}.webp {os.path.getsize(p) // 1024} KB, langit {sky.mean():.0%}')


for n in sys.argv[1:] or IMAGES:
    night(n, IMAGES[n])
