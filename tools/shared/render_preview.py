"""Headless Cycles CPU preview renderer for all 10 kitbash blocks + 6 props.
Produces contact sheets in tools/shared/previews/ for visual verification.
Run:
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/shared/render_preview.py
"""
import os
import sys
import math
import bpy
import numpy as np
from mathutils import Vector

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "tools", "shared"))
from gen_textures import save_png

PREV_DIR = os.path.join(ROOT, "tools", "shared", "previews")
os.makedirs(PREV_DIR, exist_ok=True)


def setup_scene(res=320):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"

    # Dark studio world
    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.045, 0.058, 0.085, 1.0)
        bg.inputs["Strength"].default_value = 0.8

    # 3-point lighting
    def add_light(name, ltype, energy, pos, rot, color=(1, 1, 1), size=2.0):
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.color = color
        if ltype == "AREA":
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = pos
        lo.rotation_euler = [math.radians(a) for a in rot]
        return lo

    add_light("Key", "SUN", 3.2, (0, 0, 10), (45, 15, -35), (1.0, 0.96, 0.90))
    add_light("Rim", "SUN", 1.8, (0, 0, 10), (-40, -15, 145), (0.45, 0.72, 1.0))
    add_light("Fill", "SUN", 0.9, (0, 0, 10), (60, 0, 50), (0.75, 0.85, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 50
    cam = bpy.data.objects.new("Cam", cam_d)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    return scene, cam


def render_glb_tile(glb_path, res=320, elev_deg=22, azim_deg=35):
    scene, cam = setup_scene(res)
    bpy.ops.import_scene.gltf(filepath=glb_path)

    # Enable vertex color AO multiplication in preview materials so we inspect AO too
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        if m.name == "glow":
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = bsdf.inputs["Base Color"].default_value
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = 3.0

    # Measure world bounding box of imported meshes
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            M = obj.matrix_world
            for v in obj.data.vertices:
                p = M @ v.co
                mn.x, mn.y, mn.z = min(mn.x, p.x), min(mn.y, p.y), min(mn.z, p.z)
                mx.x, mx.y, mx.z = max(mx.x, p.x), max(mx.y, p.y), max(mx.z, p.z)

    center = (mn + mx) * 0.5
    radius = max((mx - mn).length * 0.5, 0.1)

    # Add subtle ground reference disc for props
    if "props" in glb_path:
        bpy.ops.mesh.primitive_plane_add(size=max(radius * 4, 4.0), location=(center.x, center.y, mn.z - 0.002))
        floor = bpy.context.active_object
        fm = bpy.data.materials.new("Floor")
        fm.use_nodes = True
        fb = next(n for n in fm.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        fb.inputs["Base Color"].default_value = (0.06, 0.075, 0.10, 1.0)
        fb.inputs["Roughness"].default_value = 0.75
        floor.data.materials.append(fm)

    # Position camera at front-3/4 (in Blender Z-up, glTF +Z front maps to -Y)
    dist = radius * 2.75
    az = math.radians(azim_deg)
    el = math.radians(elev_deg)
    cam_pos = center + Vector((
        dist * math.cos(el) * math.sin(az),
        -dist * math.cos(el) * math.cos(az),
        dist * math.sin(el),
    ))
    cam.location = cam_pos
    direction = (center - cam_pos).normalized()
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    tmp_png = os.path.join(PREV_DIR, "_tmp_tile.png")
    scene.render.filepath = tmp_png
    bpy.ops.render.render(write_still=True)

    img = bpy.data.images.load(tmp_png)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    # Flip Y (Blender pixels are bottom-to-top) and take RGB uint8
    rgb = np.round(np.clip(px[::-1, :, :3], 0.0, 1.0) * 255.0).astype(np.uint8)
    bpy.data.images.remove(img)
    if os.path.exists(tmp_png):
        os.remove(tmp_png)
    return rgb


def make_sheet(items, cols, out_path, res=320, elev_deg=22, azim_deg=35):
    rows = math.ceil(len(items) / cols)
    pad = 6
    sheet = np.full((rows * res + (rows + 1) * pad, cols * res + (cols + 1) * pad, 3), 24, dtype=np.uint8)
    for idx, (label, path) in enumerate(items):
        r, c = divmod(idx, cols)
        tile = render_glb_tile(path, res=res, elev_deg=elev_deg, azim_deg=azim_deg)
        y0 = pad + r * (res + pad)
        x0 = pad + c * (res + pad)
        sheet[y0:y0 + res, x0:x0 + res] = tile
        print(f"RENDERED {label}", flush=True)
    save_png(out_path, sheet)
    print(f"SAVED {out_path}", flush=True)


if __name__ == "__main__":
    kitbash_ids = [
        "armor_plate", "wedge_fin", "thruster", "missile_pod", "energy_core",
        "v_antenna", "twin_cannon", "sensor_visor", "piston", "hex_shield",
    ]
    kb_items = [(i, os.path.join(ROOT, "assets", "shared", "kitbash", i + ".glb")) for i in kitbash_ids]
    make_sheet(kb_items, cols=5, out_path=os.path.join(PREV_DIR, "kitbash_sheet.png"), res=280, elev_deg=20, azim_deg=38)

    prop_ids = ["launch_pad", "gantry_tower", "hangar_crates", "weapon_rack", "arena_cover", "arena_wall"]
    pr_items = [(i, os.path.join(ROOT, "assets", "shared", "props", i + ".glb")) for i in prop_ids]
    make_sheet(pr_items, cols=3, out_path=os.path.join(PREV_DIR, "props_sheet.png"), res=320, elev_deg=24, azim_deg=36)
