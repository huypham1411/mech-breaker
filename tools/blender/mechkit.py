"""Hard-surface kit for headless Blender. All coordinates are three.js space (Y up, +Z front, +X = mech's left)."""
import bpy, bmesh, math, os, random
from mathutils import Matrix, Vector, Euler
from mathutils.bvhtree import BVHTree

LOD = os.environ.get("MECH_LOD") == "1"  # light meshes for arena opponents: no bevels, ink or fine rounding
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "models", *(["lod"] if LOD else [])))
PREVIEW = {"primary": (.85, .87, .9), "primaryAlt": (.55, .6, .66), "secondary": (.05, .15, .5), "accent": (.6, .05, .06),
           "gold": (.8, .5, .06), "frame": (.05, .06, .08), "ink": (.03, .03, .04), "glow": (.1, 1, .5)}


def S(t, w, d, x=0, z=0, cf=.03, cb=.03, kf=0, kb=0):
    """Chamfered 10-gon section at height t. cf/cb front/back chamfer (scalar or (x, z)), kf/kb = keel offset."""
    cf = cf if isinstance(cf, tuple) else (cf, cf)
    cb = cb if isinstance(cb, tuple) else (cb, cb)
    a, b = w / 2, d / 2
    fx, fz = min(cf[0], a * .9), min(cf[1], d * .45)
    bx, bz = min(cb[0], a * .9), min(cb[1], d * .45)
    p = [(-a, -b + bz), (-a, b - fz), (-a + fx, b), (0, b + kf), (a - fx, b), (a, b - fz), (a, -b + bz), (a - bx, -b), (0, -b - kb), (-a + bx, -b)]
    return t, [(u + x, v + z) for u, v in p]


def E(t, w, d, x=0, z=0, p=2.4, n=28):
    """Superellipse section."""
    r = []
    for i in range(n):
        a = -2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        r.append((x + math.copysign(abs(c) ** (2 / p), c) * w / 2, z + math.copysign(abs(s) ** (2 / p), s) * d / 2))
    return t, r


AX = {"y": lambda u, v, t: (u, t, v), "z": lambda u, v, t: (u, v, t), "x": lambda u, v, t: (t, v, u)}


class Kit:
    def __init__(self, name):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name, self.s = name, 1
        self.joints = {"root": (None, Vector(), Euler())}
        self.objs = {"root": []}
        self.cur = "root"
        self.scales = {}
        self.mats = {}
        for k, c in PREVIEW.items():
            m = bpy.data.materials.new(k)
            m.use_nodes = True
            b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Base Color"].default_value = (*c, 1)
            self.mats[k] = m

    def joint(self, name, pos, parent="root", rot=(0, 0, 0), scale=1):
        self.scales[name] = scale
        self.joints[name] = (parent, Vector(pos), Euler([math.radians(a) for a in rot]))
        self.objs[name] = []
        self.cur = name

    def at(self, name):
        self.cur = name

    # -- core -------------------------------------------------------------
    def _emit(self, bm, mat, pos, rot, bevel, seg, cuts, warp, _=None):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bm.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        if warp:
            for v in bm.verts:
                v.co = Vector(warp(v.co))
        M = Matrix.Translation(Vector(pos)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
        bm.transform(M)
        me = bpy.data.meshes.new("m")
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new("o", me)
        bpy.context.collection.objects.link(o)
        me.materials.append(self.mats[mat])
        for c in cuts or []:
            self._bool(o, c, M)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges)
        if self.s < 0:
            bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=bm.verts)
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        for f in bm.faces:
            f.smooth = not LOD
            f.material_index = 0
        bm.to_mesh(o.data)
        bm.free()
        if bevel and not LOD:
            m = o.modifiers.new("b", "BEVEL")
            m.width, m.segments, m.limit_method, m.angle_limit = bevel, seg, "ANGLE", math.radians(24)
            m.harden_normals, m.use_clamp_overlap = True, True
        o["mat"] = mat
        self.objs[self.cur].append(o)
        return o

    def _bool(self, o, c, M):
        """c = (center, size[, rot]) box cut, in the primitive's local space."""
        ctr, size = c[0], c[1]
        rot = c[2] if len(c) > 2 else (0, 0, 0)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bm.transform(M @ Matrix.Translation(Vector(ctr)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1)))
        me = bpy.data.meshes.new("c")
        bm.to_mesh(me)
        bm.free()
        k = bpy.data.objects.new("c", me)
        bpy.context.collection.objects.link(k)
        m = o.modifiers.new("x", "BOOLEAN")
        m.object, m.operation, m.solver = k, "DIFFERENCE", "EXACT"
        dg = bpy.context.evaluated_depsgraph_get()
        new = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        o.modifiers.clear()
        o.data = new
        bpy.data.objects.remove(k)

    def loft(self, mat, secs, axis="y", pos=(0, 0, 0), rot=(0, 0, 0), bevel=.009, seg=2, cuts=None, warp=None):
        bm = bmesh.new()
        f = AX[axis]
        rings = [[bm.verts.new(f(u, v, t)) for u, v in pts] for t, pts in secs]
        n = len(rings[0])
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        return self._emit(bm, mat, pos, rot, bevel, seg, cuts, warp)

    def box(self, mat, size, pos=(0, 0, 0), rot=(0, 0, 0), c=.01, bevel=.006, taper=1, **k):
        w, h, d = size
        return self.loft(mat, [S(-h / 2, w, d, cf=c, cb=c), S(h / 2, w * taper, d * taper, cf=c, cb=c)], pos=pos, rot=rot, bevel=bevel, **k)

    def plate(self, mat, pts, thick, plane="xy", pos=(0, 0, 0), rot=(0, 0, 0), crown=1.0, bevel=.007, seg=2, ridge=False, **k):
        """Polygon plate. plane xy -> thickness Z; plane zy -> pts are (z, y), thickness X. crown<1 insets the outer face."""
        bm = bmesh.new()
        cx = sum(p[0] for p in pts) / len(pts)
        cy = sum(p[1] for p in pts) / len(pts)
        g = (lambda u, v, t: (u, v, t)) if plane == "xy" else (lambda u, v, t: (t, v, u))
        lay = [(1, -thick / 2), (1, thick * .1), (crown, thick / 2)] if crown != 1 else [(1, -thick / 2), (1, thick / 2)]
        rings = [[bm.verts.new(g(cx + (u - cx) * s, cy + (v - cy) * s, t)) for u, v in pts] for s, t in lay]
        n = len(pts)
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
        if ridge:
            no = (1, 0, 0) if plane == "xy" else (0, 0, 1)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=no)
        return self._emit(bm, mat, pos, rot, bevel, seg, k.get("cuts"), k.get("warp"))

    def lathe(self, mat, prof, axis="y", n=20, pos=(0, 0, 0), rot=(0, 0, 0), bevel=.004, **k):
        """prof = [(t, r)...]; open tubes: list the inner wall back to the start."""
        n = max(6, n // 2) if LOD else n
        secs = [(t, [(math.cos(-2 * math.pi * i / n) * r, math.sin(-2 * math.pi * i / n) * r) for i in range(n)]) for t, r in prof]
        return self.loft(mat, secs, axis, pos, rot, bevel, **k)

    def cyl(self, mat, r, h, axis="y", pos=(0, 0, 0), rot=(0, 0, 0), n=18, bevel=.005, r2=None):
        return self.lathe(mat, [(-h / 2, r), (h / 2, r if r2 is None else r2)], axis, n, pos, rot, bevel)

    def beam(self, mat, p0, p1, a, b, up=(0, 1, 0), c=.3, bevel=.004):
        """Tapered bar from p0 to p1. a, b = (width, height) at each end."""
        p0, p1 = Vector(p0), Vector(p1)
        z = (p1 - p0)
        L = z.length
        z.normalize()
        x = Vector(up).cross(z).normalized()
        y = z.cross(x)
        R = Matrix((x, y, z)).transposed().to_euler()
        ca, cb = min(a) * c, min(b) * c
        return self.loft(mat, [S(0, a[0], a[1], cf=ca, cb=ca), S(L, b[0], b[1], cf=cb, cb=cb)], "z", p0, [math.degrees(q) for q in R], bevel)

    # -- greebles -----------------------------------------------------------
    def vent(self, w, h, pos, rot=(0, 0, 0), n=3, rim="gold", slat="gold", depth=.05, t=.016, tilt=35):
        """Framed louver facing local +Z."""
        R = Euler([math.radians(a) for a in rot]).to_matrix()
        P = lambda *v: tuple(Vector(pos) + R @ Vector(v))
        self.box("frame", (w - t, h - t, depth * .6), P(0, 0, -depth * .3), rot, bevel=0)
        for sy in (-1, 1):
            self.box(rim, (w, t, depth), P(0, sy * (h - t) / 2, 0), rot, c=.003, bevel=.003)
        for sx in (-1, 1):
            self.box(rim, (t, h, depth), P(sx * (w - t) / 2, 0, 0), rot, c=.003, bevel=.003)
        for i in range(n):
            y = (i - (n - 1) / 2) * (h - t * 2) / n
            m = R.to_4x4() @ Matrix.Rotation(math.radians(tilt), 4, "X")
            self.box(slat, (w - t * 1.6, (h - 2 * t) / n * .34, depth * .55), P(0, y, depth * .1), [math.degrees(q) for q in m.to_euler()], c=.002, bevel=.002)

    def slot(self, w, h, pos, rot=(0, 0, 0), rim="primaryAlt", depth=.02, inner="frame"):
        """Framed dark recess facing local +Z."""
        self.vent(w, h, pos, rot, n=0, rim=rim, depth=depth, t=min(w, h) * .16)

    def nozzle(self, r, L, pos, rot=(0, 0, 0), mat="frame", glow=True):
        """Bell opening toward local -Y."""
        self.lathe(mat, [(L * .5, r * .45), (L * .38, r * .62), (L * .2, r * .62), (L * .16, r * .74), (0, r * .84), (-L * .3, r * .96), (-L * .5, r), (-L * .5, r * .86), (-L * .2, r * .78), (L * .1, r * .5), (L * .12, r * .05)], "y", 24, pos, rot, .003)
        R = Euler([math.radians(a) for a in rot]).to_matrix()
        for k in (.02, -.22):
            self.lathe("primaryAlt", [(-.007, r * .9), (-.007, r * (.97 - k * .3)), (.007, r * (.95 - k * .3)), (.007, r * .84)], "y", 24, tuple(Vector(pos) + R @ Vector((0, L * k, 0))), rot, 0)
        self.cyl("frame", r * .80, .012, "y", tuple(Vector(pos) + R @ Vector((0, -L * .22, 0))), rot, 24, 0)
        if glow:
            self.cyl("glow", r * .45, .012, "y", tuple(Vector(pos) + R @ Vector((0, -L * .25, 0))), rot, 16, 0)

    def screw(self, pos, axis="z", r=.011):
        if LOD:
            return
        self.cyl("frame", r, .01, axis, pos, n=8, bevel=0)

    def ink(self, obj, pts, d, w=.0045, mat="ink", lift=.0012, step=.02):
        """Draw a panel line: project polyline pts along d onto obj and lay a thin ribbon on its surface."""
        if LOD:
            return
        dg = bpy.context.evaluated_depsgraph_get()
        ev = obj.evaluated_get(dg)
        me = ev.to_mesh()
        bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        ev.to_mesh_clear()
        f = Vector((self.s, 1, 1))
        d = (Vector(d) * f).normalized()
        P = [Vector(p) * f for p in pts]
        runs, run = [], []
        for a, b in zip(P, P[1:]):
            k = max(1, int((b - a).length / step))
            for i in range(k + 1):
                q = a.lerp(b, i / k)
                hit, no, _, _ = bvh.ray_cast(q - d * 2, d)
                ok = hit is not None and no.dot(d) < -.1
                if ok and run and (hit - run[-1][0]).length < 1e-5:
                    continue
                if ok and run and (hit - run[-1][0]).length > step * 3.5:
                    runs.append(run)
                    run = []
                if ok:
                    run.append((hit, no))
                elif run:
                    runs.append(run)
                    run = []
        runs.append(run)
        bm = bmesh.new()
        for r in runs:
            if len(r) < 2:
                continue
            prev = None
            for i, (h, no) in enumerate(r):
                t = (r[min(i + 1, len(r) - 1)][0] - r[max(i - 1, 0)][0]).normalized()
                side = t.cross(no).normalized() * w / 2
                cur = (bm.verts.new(h + no * lift + side), bm.verts.new(h + no * lift - side))
                if prev:
                    fc = bm.faces.new((prev[0], prev[1], cur[1], cur[0]))
                    fc.normal_update()
                    if fc.normal.dot(no) < 0:
                        fc.normal_flip()
                prev = cur
        if not bm.faces:
            bm.free()
            return
        me = bpy.data.meshes.new("ink")
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new("ink", me)
        bpy.context.collection.objects.link(o)
        me.materials.append(self.mats[mat])
        self.objs[self.cur].append(o)

    def mark(self, obj, p, d, w=.05, h=.007, mat="accent"):
        """Tiny caution-stencil dash."""
        x = Vector((0, 1, 0)).cross(Vector(d)).normalized() * w / 2
        p = Vector(p)
        self.ink(obj, [p - x, p + x], d, h, mat, .0014)

    def hazard(self, obj, p, d, w, h, n=3, mat="accent"):
        """Diagonal hazard stripes over a w x h area centred on p."""
        d, p = Vector(d).normalized(), Vector(p)
        x = Vector((0, 1, 0)).cross(d).normalized()
        y = d.cross(x)
        for i in range(n):
            u = (i - (n - 1) / 2) * w / n
            self.ink(obj, [p + x * (u - h * .3) - y * h / 2, p + x * (u + h * .3) + y * h / 2], d, w / n * .5, mat, .0013)

    def both(self, fn):
        for s in (1, -1):
            self.s = s
            fn()
        self.s = 1

    # -- output -------------------------------------------------------------
    def _world(self, j):
        M = Matrix()
        while j:
            p, pos, rot = self.joints[j]
            M = Matrix.Translation(pos) @ rot.to_matrix().to_4x4() @ Matrix.Scale(self.scales.get(j, 1), 4) @ M
            j = p
        return M

    def export(self, rays=20, reach=.32):
        random.seed(4)
        merged = {}
        for j, objs in self.objs.items():
            if not objs:
                continue
            bpy.ops.object.select_all(action="DESELECT")
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.convert(target="MESH")
            bpy.ops.object.join()
            merged[j] = bpy.context.view_layer.objects.active
        V, F = [], []
        for j, o in merged.items():
            M, b = self._world(j), len(V)
            V += [M @ v.co for v in o.data.vertices]
            F += [tuple(b + i for i in p.vertices) for p in o.data.polygons]
        bvh = BVHTree.FromPolygons(V, F)
        dirs = []
        for i in range(rays):
            z = math.sqrt((i + .5) / rays)
            a = i * 2.39996
            r = math.sqrt(1 - z * z)
            dirs.append(Vector((r * math.cos(a), r * math.sin(a), z)))
        for j, o in merged.items():
            M = self._world(j)
            R = M.to_3x3()
            at = o.data.color_attributes.new("Color", "BYTE_COLOR", "POINT")
            for v in o.data.vertices:
                n = (R @ v.normal).normalized()
                p = M @ v.co + n * .006
                q = n.to_track_quat("Z", "Y").to_matrix()
                occ = 0
                for d in dirs:
                    h = bvh.ray_cast(p, q @ d, reach)
                    if h[0] is not None:
                        occ += 1 - (h[3] / reach) * .7
                a = max(.12, 1 - occ / rays * 1.05)
                at.data[v.index].color = (a, a, a, 1)  # linear value; glTF COLOR_0 is linear too
            o.data.color_attributes.active_color = at
        nodes = {}
        for j, (p, pos, rot) in self.joints.items():
            e = bpy.data.objects.new(j if j != "root" else self.name, None)
            bpy.context.collection.objects.link(e)
            e.location, e.rotation_euler = pos, rot
            e.scale = (self.scales.get(j, 1),) * 3
            nodes[j] = e
        for j, (p, *_r) in self.joints.items():
            if p:
                nodes[j].parent = nodes[p]
        for j, o in merged.items():
            o.name = f"mesh_{j}"
            o.parent = nodes[j]
        os.makedirs(OUT, exist_ok=True)
        path = os.path.join(OUT, self.name + ".glb")
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=False, export_apply=False, export_texcoords=False,
                                  export_vertex_color="ACTIVE", export_animations=False, export_materials="EXPORT")
        tris = sum(len(p.vertices) - 2 for o in merged.values() for p in o.data.polygons)
        print(f"BUILT {self.name} tris={tris} kb={os.path.getsize(path) // 1024}", flush=True)
