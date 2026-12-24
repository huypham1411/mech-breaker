"""Build 6 hangar & arena props into assets/shared/props/<name>.glb.
All props grounded at y = 0, each strictly < 8,000 triangles.
Run:
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/shared/build_props.py
"""
import os
import sys
import json
import math
import bpy
from mathutils import Vector

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "tools", "blender"))

import mechkit
from mechkit import Kit, S

OUT_DIR = os.path.join(ROOT, "assets", "shared", "props")
mechkit.OUT = OUT_DIR

# Hangar / arena PBR palette (sRGB-ish linear values for Blender Principled BSDF)
PROP_MATS = {
    "primary": ((0.14, 0.17, 0.23), 0.65, 0.45),     # dark hangar steel
    "primaryAlt": ((0.22, 0.26, 0.33), 0.55, 0.50),  # medium slate armor
    "secondary": ((0.08, 0.10, 0.14), 0.72, 0.42),   # deep structural iron
    "accent": ((0.68, 0.34, 0.04), 0.25, 0.48),      # industrial hazard amber-orange
    "gold": ((0.72, 0.48, 0.05), 0.35, 0.44),        # safety yellow-ochre
    "frame": ((0.05, 0.06, 0.08), 0.78, 0.40),       # gunmetal inner frame
    "glow": ((0.15, 0.78, 1.0), 0.10, 0.18),         # cyan hangar beacon / LED
}


def make_prop_kit(name, glow_color=None):
    k = Kit(name)
    for mname, (col, met, rgh) in PROP_MATS.items():
        m = k.mats[mname]
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        c = glow_color if (mname == "glow" and glow_color) else col
        b.inputs["Base Color"].default_value = (*c, 1.0)
        b.inputs["Metallic"].default_value = met
        b.inputs["Roughness"].default_value = rgh
        if mname == "glow":
            if "Emission Color" in b.inputs:
                b.inputs["Emission Color"].default_value = (*c, 1.0)
            if "Emission Strength" in b.inputs:
                b.inputs["Emission Strength"].default_value = 2.5
    return k


def export_prop(k, reach=0.6):
    k.export(rays=14, reach=reach)
    tris = 0
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            tris += sum(len(p.vertices) - 2 for p in obj.data.polygons)
            M = obj.matrix_world
            for v in obj.data.vertices:
                p = M @ v.co
                mn.x, mn.y, mn.z = min(mn.x, p.x), min(mn.y, p.y), min(mn.z, p.z)
                mx.x, mx.y, mx.z = max(mx.x, p.x), max(mx.y, p.y), max(mx.z, p.z)
    assert tris < 8000, f"{k.name} exceeded 8000 tris: {tris}"
    path = os.path.join(OUT_DIR, k.name + ".glb")
    return {
        "id": k.name,
        "file": f"props/{k.name}.glb",
        "tris": tris,
        "bytes": os.path.getsize(path),
        "size": [round(mx.x - mn.x, 3), round(mx.y - mn.y, 3), round(mx.z - mn.z, 3)],
        "bounds_min": [round(mn.x, 3), round(mn.y, 3), round(mn.z, 3)],
        "bounds_max": [round(mx.x, 3), round(mx.y, 3), round(mx.z, 3)],
    }


def launch_pad():
    """Octagonal mobile-suit turntable pad. Max radius <= 1.85, top surface EXACTLY y = 0.08."""
    k = make_prop_kit("launch_pad", glow_color=(0.18, 0.78, 1.0))
    # Main octagonal sloped outer base: y = 0..0.075 (no coplanar overlap with top deck!)
    k.lathe(
        "primary",
        [(0.0, 1.84), (0.02, 1.84), (0.075, 1.66)],
        axis="y",
        n=8,
        rot=(0, 22.5, 0),
        bevel=0.004,
        seg=1,
    )
    # Recessed dark steel inner deck sitting cleanly at y = 0.076..0.078 (radius 1.49)
    k.cyl("secondary", 1.49, 0.006, axis="y", pos=(0, 0.075, 0), n=16, bevel=0)
    # Glowing cyan ring cleanly recessed around deck (radius 1.50..1.55, top at y = 0.079)
    k.lathe(
        "glow",
        [(0.073, 1.50), (0.079, 1.50), (0.079, 1.555), (0.073, 1.555)],
        axis="y",
        n=32,
        bevel=0,
    )
    # 8 radial structural ribs & hazard bumper plates around perimeter (flush at y = 0.08)
    for i in range(8):
        ang = i * 45.0
        rad = math.radians(ang)
        cx, cz = math.cos(rad) * 1.66, math.sin(rad) * 1.66
        k.box("primaryAlt", (0.28, 0.078, 0.24), (cx, 0.041, cz), (0, -ang + 90, 0), c=0.02, bevel=0.003, seg=1)
        if i % 2 == 0:
            hx, hz = math.cos(rad) * 1.76, math.sin(rad) * 1.76
            k.box("gold", (0.22, 0.042, 0.055), (hx, 0.026, hz), (0, -ang + 90, 0), c=0.008, bevel=0.002, seg=1)
        # Flush inner foot-clamp guide rail (top at y = 0.08)
        if i % 2 == 1:
            rx, rz = math.cos(rad) * 1.08, math.sin(rad) * 1.08
            k.box("primaryAlt", (0.14, 0.012, 0.44), (rx, 0.074, rz), (0, -ang + 90, 0), c=0.01, bevel=0.002, seg=1)
    # Center octagonal turntable hub plate (top at y = 0.08)
    k.cyl("primaryAlt", 0.44, 0.008, axis="y", pos=(0, 0.076, 0), rot=(0, 22.5, 0), n=8, bevel=0.002)
    k.cyl("frame", 0.20, 0.006, axis="y", pos=(0, 0.077, 0), rot=(0, 22.5, 0), n=8, bevel=0)
    return export_prop(k, reach=0.5)


def gantry_tower():
    """Tall industrial maintenance gantry tower. Height ~6.2, grounded at y=0."""
    k = make_prop_kit("gantry_tower", glow_color=(1.0, 0.62, 0.08))
    # Heavy base plinth with hazard collar (y = 0..0.46)
    k.box("secondary", (0.76, 0.28, 0.84), (0, 0.14, 0), c=0.04, bevel=0.008, seg=1)
    k.box("gold", (0.68, 0.16, 0.76), (0, 0.36, 0), c=0.03, bevel=0.006, seg=1)

    # Twin vertical main columns (y = 0.40..6.05)
    for sx in (-0.22, 0.22):
        k.box("primary", (0.16, 5.65, 0.36), (sx, 3.225, 0), c=0.02, bevel=0.006, seg=1)
        # Front & back flange ribs
        for sz in (-0.17, 0.17):
            k.box("primaryAlt", (0.20, 5.60, 0.05), (sx, 3.22, sz), c=0.008, bevel=0.003, seg=1)

    # Cross-bracing horizontal ties & diagonal struts
    for y in (1.1, 2.0, 2.9, 3.8, 4.7, 5.5):
        k.box("frame", (0.44, 0.10, 0.24), (0, y, 0), c=0.015, bevel=0.003, seg=1)
    for y0, y1 in ((0.5, 1.1), (1.1, 2.0), (2.0, 2.9), (2.9, 3.8), (3.8, 4.7), (4.7, 5.5)):
        k.beam("frame", (-0.18, y0, 0.0), (0.18, y1, 0.0), (0.055, 0.055), (0.055, 0.055), up=(0, 0, 1), bevel=0.002)

    # 2 cantilevered maintenance catwalk arms extending toward +Z (mech side)
    for y in (1.95, 3.85):
        k.box("primaryAlt", (0.64, 0.10, 0.92), (0, y, 0.58), c=0.02, bevel=0.005, seg=1)
        # Underside diagonal support brackets
        for sx in (-0.22, 0.22):
            k.beam("frame", (sx, y - 0.55, 0.18), (sx, y - 0.05, 0.88), (0.05, 0.06), (0.05, 0.06), up=(1, 0, 0), bevel=0.002)
            # Safety guardrail posts & top rail
            k.box("gold", (0.03, 0.42, 0.03), (sx * 1.35, y + 0.26, 0.98), c=0.004, bevel=0, seg=1)
            k.box("gold", (0.03, 0.03, 0.86), (sx * 1.35, y + 0.45, 0.56), c=0.004, bevel=0, seg=1)
        k.box("gold", (0.62, 0.03, 0.03), (0, y + 0.45, 0.98), c=0.004, bevel=0, seg=1)

    # Top gantry head cap + amber floodlight/beacon housing (top at y = 6.20)
    k.box("secondary", (0.76, 0.22, 0.62), (0, 6.09, 0.06), c=0.03, bevel=0.008, seg=1)
    k.box("frame", (0.44, 0.16, 0.22), (0, 5.86, 0.34), (16, 0, 0), c=0.015, bevel=0.004, seg=1)
    k.box("glow", (0.34, 0.09, 0.06), (0, 5.84, 0.44), (16, 0, 0), c=0.008, bevel=0.002, seg=1)
    return export_prop(k, reach=0.8)


def hangar_crates():
    """Cluster of 3 military mecha supply crates & coolant drum. Grounded at y = 0."""
    k = make_prop_kit("hangar_crates")
    # 1. Large armored ordnance crate (left-back, y = 0..0.68)
    k.box("primary", (0.86, 0.64, 0.60), (-0.22, 0.34, -0.10), (0, 8, 0), c=0.03, bevel=0.008, seg=1)
    k.box("secondary", (0.90, 0.08, 0.64), (-0.22, 0.04, -0.10), (0, 8, 0), c=0.02, bevel=0.004, seg=1)
    k.box("primaryAlt", (0.88, 0.09, 0.62), (-0.22, 0.645, -0.10), (0, 8, 0), c=0.025, bevel=0.006, seg=1)
    # Reinforcement ribs + hazard stripe
    for dx in (-0.28, 0.28):
        k.box("frame", (0.08, 0.56, 0.63), (-0.22 + dx, 0.34, -0.10 - dx * 0.14), (0, 8, 0), c=0.01, bevel=0.003, seg=1)
    k.box("gold", (0.36, 0.07, 0.025), (-0.22, 0.44, 0.205), (0, 8, 0), c=0.004, bevel=0.002, seg=1)

    # 2. Medium equipment case stacked on top (y = 0.69..1.04)
    k.box("primaryAlt", (0.54, 0.34, 0.40), (-0.26, 0.86, -0.12), (0, -12, 0), c=0.025, bevel=0.006, seg=1)
    k.box("accent", (0.48, 0.045, 0.42), (-0.26, 0.96, -0.12), (0, -12, 0), c=0.01, bevel=0.002, seg=1)
    for sx in (-1, 1):
        k.box("frame", (0.04, 0.14, 0.18), (-0.26 + sx * 0.28, 0.86, -0.12 + sx * 0.06), (0, -12, 0), c=0.006, bevel=0.002, seg=1)

    # 3. Industrial coolant/propellant drum (right-front, y = 0..0.76)
    k.lathe(
        "secondary",
        [
            (0.0, 0.24), (0.04, 0.255), (0.22, 0.255), (0.24, 0.275),
            (0.28, 0.275), (0.30, 0.255), (0.48, 0.255), (0.50, 0.275),
            (0.54, 0.275), (0.56, 0.255), (0.72, 0.255), (0.76, 0.235),
        ],
        axis="y",
        n=18,
        pos=(0.48, 0, 0.18),
        bevel=0.004,
    )
    k.cyl("gold", 0.26, 0.12, "y", (0.48, 0.39, 0.18), n=18, bevel=0.002)
    k.cyl("frame", 0.05, 0.05, "y", (0.56, 0.77, 0.14), n=10, bevel=0.002)
    return export_prop(k, reach=0.5)


def weapon_rack():
    """Heavy hangar ordnance rack frame. Grounded at y = 0, ~1.8 wide x 2.2 tall."""
    k = make_prop_kit("weapon_rack", glow_color=(0.18, 0.78, 1.0))
    # Heavy base pallet deck (y = 0..0.14)
    k.box("secondary", (1.84, 0.12, 0.76), (0, 0.06, 0), c=0.03, bevel=0.006, seg=1)
    k.box("gold", (1.76, 0.05, 0.06), (0, 0.04, 0.37), c=0.008, bevel=0.002, seg=1)

    # Twin A-frame side uprights (y = 0.10..2.18)
    for sx in (-0.80, 0.80):
        k.beam("primary", (sx, 0.10, -0.26), (sx, 2.16, -0.14), (0.11, 0.12), (0.09, 0.10), up=(1, 0, 0), bevel=0.004)
        k.beam("primaryAlt", (sx, 0.10, 0.26), (sx, 2.16, -0.02), (0.09, 0.09), (0.08, 0.08), up=(1, 0, 0), bevel=0.004)
        # Side gusset braces
        for y in (0.75, 1.45):
            k.box("frame", (0.07, 0.08, 0.36), (sx, y, 0.02), c=0.01, bevel=0.003, seg=1)

    # Back structural frame wall ribs
    k.box("frame", (1.58, 0.14, 0.08), (0, 2.10, -0.12), c=0.015, bevel=0.004, seg=1)
    for x in (-0.42, 0.0, 0.42):
        k.box("secondary", (0.08, 1.92, 0.06), (x, 1.12, -0.20), (-3.5, 0, 0), c=0.01, bevel=0.003, seg=1)

    # Two horizontal weapon-cradle beams with padded U-clamps
    for y, z in ((0.82, 0.06), (1.52, 0.01)):
        k.box("primary", (1.64, 0.12, 0.12), (0, y, z - 0.10), c=0.018, bevel=0.004, seg=1)
        for cx in (-0.54, -0.18, 0.18, 0.54):
            k.box("primaryAlt", (0.07, 0.09, 0.22), (cx, y, z + 0.05), c=0.01, bevel=0.003, seg=1)
            k.box("accent", (0.055, 0.08, 0.04), (cx, y + 0.04, z + 0.15), c=0.006, bevel=0.002, seg=1)

    # Overhead status light visor bar (top at y = 2.24)
    k.box("primaryAlt", (1.76, 0.10, 0.24), (0, 2.19, -0.02), c=0.02, bevel=0.005, seg=1)
    k.box("glow", (1.10, 0.035, 0.04), (0, 2.15, 0.095), c=0.005, bevel=0.002, seg=1)
    return export_prop(k, reach=0.6)


def arena_cover():
    """Tactical armored barricade for mech arena. Grounded at y = 0, height ~2.2."""
    k = make_prop_kit("arena_cover", glow_color=(1.0, 0.58, 0.08))
    # Heavy sloped monolithic ballistic core (y = 0..2.18)
    core = k.loft(
        "primary",
        [
            S(0.0, 2.80, 0.96, cf=0.12, cb=0.10),
            S(0.32, 2.74, 0.92, cf=0.12, cb=0.10),
            S(1.45, 2.52, 0.72, z=-0.06, cf=0.14, cb=0.10),
            S(2.12, 2.28, 0.50, z=-0.12, cf=0.12, cb=0.08),
            S(2.20, 2.12, 0.38, z=-0.14, cf=0.10, cb=0.08),
        ],
        axis="y",
        bevel=0.014,
        seg=1,
    )
    # 3 heavy armored blast buttress ribs along front & back
    for bx in (-0.98, 0.0, 0.98):
        k.loft(
            "primaryAlt",
            [
                S(0.0, 0.28, 1.08, cf=0.04, cb=0.04),
                S(1.35, 0.24, 0.84, z=-0.05, cf=0.04, cb=0.04),
                S(2.05, 0.20, 0.58, z=-0.10, cf=0.03, cb=0.03),
            ],
            axis="y",
            pos=(bx, 0, 0),
            bevel=0.008,
            seg=1,
        )
    # Heavy steel base bumpers + hazard warning strips
    for sz in (-0.46, 0.46):
        k.box("secondary", (2.86, 0.22, 0.14), (0, 0.11, sz), c=0.025, bevel=0.006, seg=1)
    for sx in (-0.50, 0.50):
        k.box("gold", (0.58, 0.10, 0.04), (sx, 0.28, 0.47), (-10, 0, 0), c=0.008, bevel=0.002, seg=1)
        # Recessed armor viewport / blast slat
        k.slot(0.46, 0.16, (sx, 1.62, 0.235), (-13, 0, 0), rim="frame", depth=0.06)
    # Top amber marker beacons
    for sx in (-0.98, 0.98):
        k.box("frame", (0.14, 0.06, 0.14), (sx, 2.18, -0.12), c=0.015, bevel=0.003, seg=1)
        k.box("glow", (0.09, 0.035, 0.09), (sx, 2.22, -0.12), c=0.008, bevel=0.002, seg=1)
    k.ink(core, [(-1.35, 0.95, 1.0), (1.35, 0.95, 1.0)], (0, 0, -1))
    return export_prop(k, reach=0.8)


def arena_wall():
    """Modular arena perimeter wall segment. Length = 6.0 (x in [-3, 3]), height ~3.8, y = 0."""
    k = make_prop_kit("arena_wall", glow_color=(0.18, 0.78, 1.0))
    # Main wall body (exact length 6.0 along X, height 3.72)
    k.loft(
        "primary",
        [
            S(0.0, 6.0, 0.76, cf=0.06, cb=0.06),
            S(0.48, 6.0, 0.72, cf=0.06, cb=0.06),
            S(0.70, 6.0, 0.54, cf=0.04, cb=0.04),
            S(3.45, 6.0, 0.54, cf=0.04, cb=0.04),
            S(3.72, 6.0, 0.66, cf=0.06, cb=0.06),
        ],
        axis="y",
        bevel=0.012,
        seg=1,
    )
    # 3 heavy vertical structural pilasters (both ends flush inside x=+-3.0, plus center)
    for px in (-2.78, 0.0, 2.78):
        k.box("secondary", (0.44, 3.80, 0.84), (px, 1.90, 0), c=0.04, bevel=0.01, seg=1)
        k.box("primaryAlt", (0.28, 3.20, 0.90), (px, 1.95, 0), c=0.03, bevel=0.006, seg=1)
        k.box("gold", (0.34, 0.14, 0.88), (px, 0.36, 0), c=0.02, bevel=0.004, seg=1)

    # Recessed armor bays between pilasters (x = -1.39 and +1.39)
    for bx in (-1.39, 1.39):
        # Upper & lower horizontal ribs
        k.box("primaryAlt", (2.28, 0.18, 0.64), (bx, 2.88, 0), c=0.025, bevel=0.006, seg=1)
        k.box("primaryAlt", (2.28, 0.18, 0.64), (bx, 1.12, 0), c=0.025, bevel=0.006, seg=1)
        # Vertical armor stiffeners
        for dx in (-0.66, 0.0, 0.66):
            k.box("frame", (0.14, 1.66, 0.60), (bx + dx, 2.00, 0), c=0.015, bevel=0.004, seg=1)
        # Overhead LED strip on both sides
        for sz in (-0.33, 0.33):
            k.box("glow", (1.60, 0.07, 0.04), (bx, 3.52, sz), c=0.006, bevel=0.002, seg=1)
    return export_prop(k, reach=0.9)


BUILDERS = [
    launch_pad,
    gantry_tower,
    hangar_crates,
    weapon_rack,
    arena_cover,
    arena_wall,
]

if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    results = []
    for fn in BUILDERS:
        results.append(fn())
    meta_path = os.path.join(ROOT, "tools", "shared", "props_meta.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"DONE {len(results)} props -> {OUT_DIR}", flush=True)
