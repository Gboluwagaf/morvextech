#!/usr/bin/env python3
"""Turn the source photos in /images-src into the site's AVIF + WebP set (400/800/1200/1600 wide).

    python3 tools/make-images.py            # reads images-src/*.jpg|png, writes images/<name>-<w>.avif|webp

Treatment (same for every photo, so they sit together): crop to 8:5, desaturate 55%,
raise contrast, push shadows to near-black, tint highlights toward amber (#ffb02e), add fine grain.
Requires Pillow with AVIF support (Pillow >= 11.3 wheels include it) and numpy.
"""
import sys, glob, os
from PIL import Image, ImageEnhance, ImageOps
import numpy as np

W = (400, 800, 1200, 1600)
AMBER = np.array([255, 176, 46], dtype=np.float32) / 255

def treat(im):
    im = ImageOps.fit(im.convert("RGB"), (1600, 1000), Image.LANCZOS)
    im = ImageEnhance.Color(im).enhance(0.45)
    im = ImageEnhance.Contrast(im).enhance(1.35)
    a = np.asarray(im, dtype=np.float32) / 255
    lum = (a * [0.299, 0.587, 0.114]).sum(2, keepdims=True)
    a = a ** 1.25                                   # crush shadows
    a = a * (1 - 0.35 * lum) + AMBER * lum * 0.35   # amber into the highlights
    rng = np.random.default_rng(7)
    a += rng.normal(0, 0.022, a.shape[:2] + (1,))   # grain
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))

def main():
    os.makedirs("images", exist_ok=True)
    files = sorted(glob.glob("images-src/*.jpg") + glob.glob("images-src/*.jpeg") + glob.glob("images-src/*.png"))
    if not files: sys.exit("No source files in images-src/. See IMAGES.md for the shot list.")
    for f in files:
        name = os.path.splitext(os.path.basename(f))[0]
        base = treat(Image.open(f))
        for w in W:
            im = base.resize((w, w * 5 // 8), Image.LANCZOS)
            im.save(f"images/{name}-{w}.webp", "WEBP", quality=72, method=6)
            im.save(f"images/{name}-{w}.avif", "AVIF", quality=48)
        print("ok", name)

if __name__ == "__main__": main()
