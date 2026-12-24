"""Generate seamless PBR textures for assets/shared/textures/ using numpy + pure-Python PNG.
Run with Blender's bundled Python:
  "C:\Program Files\Blender Foundation\Blender 5.2\5.2\python\bin\python.exe" tools/shared/gen_textures.py
"""
import os
import struct
import zlib
import json
import numpy as np

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT_DIR = os.path.join(ROOT, "assets", "shared", "textures")


def save_png(path, arr):
    """Save uint8 numpy array (H, W) grayscale or (H, W, 3) RGB as PNG."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if arr.ndim == 2:
        h, w = arr.shape
        color_type = 0  # Grayscale
        raw = b"".join(b"\x00" + arr[y].tobytes() for y in range(h))
    elif arr.ndim == 3 and arr.shape[2] == 3:
        h, w, _ = arr.shape
        color_type = 2  # RGB
        raw = b"".join(b"\x00" + arr[y].tobytes() for y in range(h))
    else:
        raise ValueError(f"Unsupported array shape: {arr.shape}")

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, color_type, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def periodic_noise(h, w, grid_y, grid_x, rng):
    """Smooth bilinearly/bicubically interpolated periodic value noise on a torus [0,1)^2."""
    vals = rng.random((grid_y, grid_x), dtype=np.float32)
    ys = np.linspace(0, grid_y, h, endpoint=False, dtype=np.float32)
    xs = np.linspace(0, grid_x, w, endpoint=False, dtype=np.float32)
    y0 = np.floor(ys).astype(np.int32) % grid_y
    x0 = np.floor(xs).astype(np.int32) % grid_x
    y1 = (y0 + 1) % grid_y
    x1 = (x0 + 1) % grid_x
    fy = ys - np.floor(ys)
    fx = xs - np.floor(xs)
    # Quintic smoothstep
    fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
    v00 = vals[np.ix_(y0, x0)]
    v10 = vals[np.ix_(y1, x0)]
    v01 = vals[np.ix_(y0, x1)]
    v11 = vals[np.ix_(y1, x1)]
    top = v00 * (1 - fx[None, :]) + v01 * fx[None, :]
    bot = v10 * (1 - fx[None, :]) + v11 * fx[None, :]
    return top * (1 - fy[:, None]) + bot * fy[:, None]


def periodic_fbm(h, w, octaves, rng):
    acc = np.zeros((h, w), dtype=np.float32)
    amp_sum = 0.0
    for gy, gx, amp in octaves:
        acc += periodic_noise(h, w, gy, gx, rng) * amp
        amp_sum += amp
    return acc / amp_sum


def make_armor_roughness():
    """512x512 seamless grayscale micro-grain roughness map with mean ~0.75."""
    rng = np.random.default_rng(42)
    size = 512
    # Multi-scale satin painted armor micro-variation + fine anisotropic brushed grain
    broad = periodic_fbm(size, size, [(4, 4, 0.45), (8, 8, 0.30), (16, 16, 0.15), (32, 32, 0.10)], rng)
    micro = periodic_fbm(size, size, [(64, 64, 0.5), (128, 128, 0.35), (256, 256, 0.15)], rng)
    brush = periodic_fbm(size, size, [(128, 16, 0.6), (256, 32, 0.4)], rng)
    speck = rng.normal(0.0, 0.018, (size, size)).astype(np.float32)

    field = (broad - 0.5) * 0.22 + (micro - 0.5) * 0.14 + (brush - 0.5) * 0.08 + speck
    # Normalize precisely around target mean 0.75 with safe satin range [0.56, 0.94]
    rough = np.clip(0.75 + field, 0.56, 0.94)
    rough += 0.75 - float(rough.mean())
    rough = np.clip(rough, 0.0, 1.0)
    img = np.round(rough * 255.0).astype(np.uint8)
    path = os.path.join(OUT_DIR, "armor_roughness.png")
    save_png(path, img)
    return {"file": "textures/armor_roughness.png", "size": [size, size], "mean": round(float(img.mean()) / 255.0, 4)}


def make_deck_textures():
    """1024x1024 seamless industrial hangar deck albedo + aligned roughness."""
    rng = np.random.default_rng(108)
    S = 1024

    # Base steel noise (strictly periodic)
    wear = periodic_fbm(S, S, [(4, 4, 0.4), (8, 8, 0.3), (16, 16, 0.2), (32, 32, 0.1)], rng)
    grime = periodic_fbm(S, S, [(16, 16, 0.4), (64, 64, 0.35), (128, 128, 0.25)], rng)
    grain = periodic_fbm(S, S, [(128, 128, 0.5), (256, 256, 0.5)], rng)

    # 4x4 modular steel deck plates (256x256 px per tile, with staggered panel tone)
    tile = 256
    yy, xx = np.mgrid[0:S, 0:S]
    ty = yy // tile
    tx = xx // tile
    ly = yy % tile
    lx = xx % tile

    # Per-tile subtle steel shade variation (wraps cleanly because 4x4 fills 1024)
    tile_tone = rng.uniform(-0.025, 0.025, (4, 4)).astype(np.float32)
    per_tile = tile_tone[ty, tx]

    # Base dark blue-gray industrial steel albedo in [0, 1]
    base_r = np.full((S, S), 0.115, dtype=np.float32) + per_tile + (wear - 0.5) * 0.045 + (grain - 0.5) * 0.025
    base_g = np.full((S, S), 0.140, dtype=np.float32) + per_tile + (wear - 0.5) * 0.050 + (grain - 0.5) * 0.028
    base_b = np.full((S, S), 0.185, dtype=np.float32) + per_tile + (wear - 0.5) * 0.055 + (grain - 0.5) * 0.032

    # Base roughness: satin-matte painted industrial deck (~0.58)
    rough = np.full((S, S), 0.58, dtype=np.float32) + (wear - 0.5) * 0.20 + (grime - 0.5) * 0.12 - per_tile * 1.4

    # Anti-slip diamond-plate micro-tread on alternating tiles
    tread_tile = ((tx + ty) % 2 == 0) & (lx > 18) & (lx < tile - 18) & (ly > 18) & (ly < tile - 18)
    diag1 = ((lx + ly) % 16) < 3
    diag2 = ((lx - ly) % 16) < 3
    tread = tread_tile & ((diag1 & ((lx % 16) < 8)) | (diag2 & ((lx % 16) >= 8)))
    base_r[tread] += 0.018
    base_g[tread] += 0.020
    base_b[tread] += 0.024
    rough[tread] -= 0.06

    # Recessed plate seams (4px dark groove + 2px subtle bevel highlight)
    seam = (lx < 3) | (lx >= tile - 2) | (ly < 3) | (ly >= tile - 2)
    bevel_hi = ((lx == 3) | (ly == 3)) & (~seam)
    seam_grime = ((lx < 12) | (lx >= tile - 12) | (ly < 12) | (ly >= tile - 12)) & (~seam)

    base_r[seam_grime] -= 0.015 * grime[seam_grime]
    base_g[seam_grime] -= 0.015 * grime[seam_grime]
    base_b[seam_grime] -= 0.015 * grime[seam_grime]
    rough[seam_grime] += 0.10 * grime[seam_grime]

    base_r[seam] = 0.040
    base_g[seam] = 0.048
    base_b[seam] = 0.062
    rough[seam] = 0.88

    base_r[bevel_hi] += 0.025
    base_g[bevel_hi] += 0.028
    base_b[bevel_hi] += 0.035
    rough[bevel_hi] -= 0.08

    # Secondary sub-panel split line across middle of alternating tiles
    sub_seam = ((tx % 2 == 1) & (np.abs(ly - tile // 2) <= 1)) | ((ty % 2 == 1) & (np.abs(lx - tile // 2) <= 1))
    base_r[sub_seam] *= 0.65
    base_g[sub_seam] *= 0.65
    base_b[sub_seam] *= 0.65
    rough[sub_seam] = np.maximum(rough[sub_seam], 0.80)

    # Corner flush-mount bolts in every tile
    for by in (16, tile - 16):
        for bx in (16, tile - 16):
            d2 = (lx - bx) ** 2 + (ly - by) ** 2
            bolt_ring = (d2 <= 25) & (d2 > 12)
            bolt_head = d2 <= 12
            base_r[bolt_ring] = 0.055
            base_g[bolt_ring] = 0.065
            base_b[bolt_ring] = 0.080
            rough[bolt_ring] = 0.85
            base_r[bolt_head] = 0.19
            base_g[bolt_head] = 0.22
            base_b[bolt_head] = 0.26
            rough[bolt_head] = 0.42

    # Subtle industrial walkway safety lane strip along y in [492..532] (wraps cleanly along X)
    lane_outer = (yy >= 492) & (yy < 532)
    lane_inner = (yy >= 498) & (yy < 526)
    chevron = ((xx + yy) % 64) < 28
    paint_mask = lane_inner & chevron & (~seam)
    # Worn amber-ochre industrial paint (blended with grime so it looks grounded, not neon)
    chip = np.clip((wear - 0.28) * 2.2, 0.25, 0.85)
    base_r[paint_mask] = base_r[paint_mask] * (1 - chip[paint_mask]) + 0.62 * chip[paint_mask]
    base_g[paint_mask] = base_g[paint_mask] * (1 - chip[paint_mask]) + 0.42 * chip[paint_mask]
    base_b[paint_mask] = base_b[paint_mask] * (1 - chip[paint_mask]) + 0.10 * chip[paint_mask]
    rough[paint_mask] = 0.50 + 0.20 * (1 - chip[paint_mask])

    border_line = lane_outer & (~lane_inner) & (~seam)
    base_r[border_line] *= 0.72
    base_g[border_line] *= 0.72
    base_b[border_line] *= 0.72
    rough[border_line] = 0.72

    albedo = np.stack([np.clip(base_r, 0, 1), np.clip(base_g, 0, 1), np.clip(base_b, 0, 1)], axis=-1)
    albedo_u8 = np.round(albedo * 255.0).astype(np.uint8)
    rough_u8 = np.round(np.clip(rough, 0.28, 0.95) * 255.0).astype(np.uint8)

    p_alb = os.path.join(OUT_DIR, "deck_albedo.png")
    p_rgh = os.path.join(OUT_DIR, "deck_roughness.png")
    save_png(p_alb, albedo_u8)
    save_png(p_rgh, rough_u8)
    return [
        {"file": "textures/deck_albedo.png", "size": [S, S]},
        {"file": "textures/deck_roughness.png", "size": [S, S], "mean": round(float(rough_u8.mean()) / 255.0, 4)},
    ]


if __name__ == "__main__":
    info = [make_armor_roughness()] + make_deck_textures()
    print(json.dumps(info, indent=2))
