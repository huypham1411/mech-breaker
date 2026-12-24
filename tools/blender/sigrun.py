"""VK-01 Sigrun: storm-lancer body. Feather scales, one round core, talon feet, crescent shield."""
from mechkit import *

FEATHER = [(-.5, 0), (-.42, -.55), (0, -1), (.42, -.55), (.5, 0), (.3, .12), (-.3, .12)]


def feather(k, mat, w, h, pos, rot=(0, 0, 0), t=.03, **kw):
    return k.plate(mat, [(x * w, y * h) for x, y in FEATHER], t, "xy", pos, rot, crown=.86, ridge=True, bevel=.005, **kw)


def torso():
    k = Kit("sigrun_torso")
    k.lathe("frame", [(.06, .13), (.18, .13), (.18, .155), (.24, .155), (.24, .125), (.31, .125), (.31, .15), (.38, .15), (.38, .13), (.62, .15)], n=22)
    k.box("frame", (.62, .3, .34), (0, .78, -.03), c=.04)
    k.cyl("frame", .11, .86, "x", (0, .78, .02), n=20)
    ch = k.loft("primary", [S(.46, .40, .32, z=.01, cf=.10, cb=.08), S(.60, .60, .43, z=.03, cf=(.16, .12), cb=.09), S(.80, .74, .44, z=.02, cf=(.19, .13), cb=.09), S(.93, .68, .35, z=-.01, cf=(.14, .10), cb=.07), S(.99, .52, .27, z=-.02, cf=.07, cb=.05)], bevel=.014, seg=3)
    # core turbine, the only light on the chest
    k.lathe("secondary", [(.20, .06), (.20, .135), (.30, .128), (.325, .105), (.30, .09), (.27, .09)], "z", 28, (0, .72, 0), bevel=.005)
    k.cyl("frame", .095, .03, "z", (0, .72, .268), n=24)
    k.cyl("glow", .042, .03, "z", (0, .72, .288), n=20)
    for i in range(8):
        a = math.radians(i * 45)
        k.box("accent", (.014, .046, .02), (math.sin(a) * .068, .72 + math.cos(a) * .068, .288), (0, 0, -i * 45 + 24), c=.003, bevel=0)
    # belly lames narrowing downwards
    for i in range(4):
        w = .24 + i * .045
        k.loft("secondary" if i % 2 == 0 else "primaryAlt", [S(.245 + i * .062, w, .24, z=.03, cf=(.08, .07), kf=.02), S(.302 + i * .062, w + .05, .27, z=.03, cf=(.10, .08), kf=.02)], bevel=.007)
    # gorget: tall split collar
    for s in (1, -1):
        k.plate("secondary", [(.04, .93), (.22, .97), (.27, 1.10), (.17, 1.07), (.05, .985)], .05, warp=lambda p, s=s: (s * p.x, p.y, p.z + .15 - p.x * .42), bevel=.009, seg=3)
    # pelvis
    k.box("frame", (.46, .19, .28), (0, .16, 0), c=.04)
    k.loft("primary", [S(.17, .44, .32, cf=.10, cb=.08), S(.27, .38, .29, cf=.09, cb=.08)], bevel=.01, seg=3)
    feather(k, "secondary", .17, .34, (0, .20, .185), (-6, 0, 0), .05)
    k.loft("frame", [S(-.20, .08, .16, z=.03, cf=.02), S(.14, .15, .28, z=.03, cf=.04)], bevel=.01)
    feather(k, "primaryAlt", .20, .38, (0, .20, -.185), (6, 180, 0), .04)

    def side():
        # cuirass scales fan out from the core
        for i, (x, y, z, r, w, h) in enumerate(((.19, .565, .255, 30, .15, .20), (.265, .665, .235, 52, .16, .23), (.285, .79, .215, 78, .17, .24), (.225, .895, .165, 104, .15, .22))):
            feather(k, "primaryAlt" if i % 2 else "primary", w, h, (x - .05, y + .02, z), (-12 + i * 4, 24, r), .045)
        k.beam("accent", (.12, .63, .285), (.30, .555, .17), (.018, .02), (.012, .016), bevel=.003)
        k.ink(ch, [(.6, .60, -.05), (.6, .84, -.05)], (-1, 0, 0))
        k.ink(ch, [(.08, .62, -1), (.14, .78, -1), (.3, .92, -1)], (0, 0, 1))
        k.lathe("frame", [(.15, .07), (.24, .09), (.33, .07)], "x", 18, (0, -.05, 0))
        # blade skirt: three overlapping feathers front to side, two behind
        for i, (x, z, ry, h) in enumerate(((.175, .205, 16, .42), (.275, .125, 48, .46), (.325, .0, 88, .50))):
            feather(k, "primaryAlt" if i == 1 else "primary", .19, h, (x, .22, z), (-13, ry, 0), .04)
            k.beam("accent", (x + math.sin(math.radians(ry)) * .035, .21, z + math.cos(math.radians(ry)) * .035), (x + math.sin(math.radians(ry)) * .08, .05, z + math.cos(math.radians(ry)) * .08), (.02, .014), (.01, .012), up=(1, 0, .3), bevel=.002)
        for x, z, ry, h in ((.17, -.20, 164, .42), (.28, -.12, 130, .46)):
            feather(k, "primary", .19, h, (x, .22, z), (-13, ry, 0), .04)
    k.both(side)
    k.export()


def backpack():
    k = Kit("sigrun_backpack")
    b = k.loft("frame", [S(-.24, .30, .18, z=-.09, cf=.03, cb=.05), S(-.08, .44, .25, z=-.12, cf=.03, cb=.08), S(.20, .44, .25, z=-.12, cf=.03, cb=.08), S(.32, .30, .17, z=-.09, cf=.03, cb=.05)], bevel=.012, seg=3)
    k.loft("secondary", [S(-.10, .12, .08, z=-.24, cf=.02, cb=.03), S(.08, .19, .12, z=-.27, cf=.03, cb=.05), S(.27, .12, .10, z=-.21, cf=.02, cb=.03)], bevel=.010, seg=3)
    k.box("glow", (.02, .16, .02), (0, .08, -.335), c=.004, bevel=.002)

    def side():
        k.nozzle(.085, .19, (.13, -.20, -.26), (48, 0, -8), mat="primaryAlt")
        k.cyl("frame", .06, .14, pos=(.12, -.12, -.17), rot=(48, 0, -8), n=18)
        # rotary wing root
        k.cyl("frame", .10, .13, "z", (.30, .16, -.17), n=26)
        k.cyl("secondary", .072, .16, "z", (.30, .16, -.17), n=22)
        k.cyl("accent", .03, .18, "z", (.30, .16, -.17), n=14)
        # fan of long feather blades, longest in the middle
        for i, (a, L, w) in enumerate(((62, .78, .15), (84, 1.10, .17), (106, 1.32, .18), (128, 1.12, .17), (150, .80, .15))):
            t = math.radians(a)
            dx, dy = math.sin(t), math.cos(t)
            p = (.30 + dx * .10, .16 + dy * .10, -.19 - i * .022)
            pts = [(-w * .34, 0), (-w * .5, -L * .55), (-w * .10, -L), (w * .12, -L * .93), (w * .5, -L * .5), (w * .34, 0)]
            wp = lambda q: (q.x, q.y, q.z + q.y * .30)
            o = k.plate("primary" if i % 2 == 0 else "secondary", pts, .034, "xy", p, (0, 0, 180 - a), crown=.88, bevel=.006, seg=2, warp=wp)
            k.plate("accent", [(-w * .10, -L * .90), (-w * .10, -L), (w * .12, -L * .93), (w * .2, -L * .82)], .042, "xy", p, (0, 0, 180 - a), bevel=.004, warp=wp)
    k.both(side)
    k.ink(b, [(-.4, .0, -1), (.4, .0, -1)], (0, 0, 1))
    k.export()


def shield():
    """Crescent shield: two horned arcs around a hub, held on the forearm."""
    k = Kit("sigrun_leftWeapon")
    def arc(R0, R1, a0, a1, n=12):
        A = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
        taper = lambda i: math.sin(math.pi * (i + .6) / (n + 1.2)) ** .6
        out = [(math.sin(a) * R1, math.cos(a) * R1) for a in A]
        inn = [(math.sin(a) * (R1 - (R1 - R0) * taper(i)), math.cos(a) * (R1 - (R1 - R0) * taper(i))) for i, a in enumerate(A)]
        return out + inn[::-1]
    dome = lambda o: (lambda p: (p.x + o - (p.z * p.z + p.y * p.y) * .20, p.y - .08, p.z))
    big = k.plate("primary", arc(.30, .72, -10, 190), .05, "zy", warp=dome(.16), bevel=.010, seg=3)
    k.plate("secondary", arc(.36, .60, 12, 168), .05, "zy", warp=dome(.185), bevel=.008)
    k.plate("primaryAlt", arc(.30, .52, 200, 340), .045, "zy", warp=dome(.15), bevel=.008)
    k.lathe("secondary", [(.05, .10), (.05, .20), (.12, .19), (.16, .13), (.16, .05)], "x", 28, (0, -.08, 0), bevel=.006)
    k.cyl("frame", .10, .03, "x", (.165, -.08, 0), n=24)
    k.cyl("glow", .045, .03, "x", (.178, -.08, 0), n=20)
    for a in (35, 90, 145):
        t = math.radians(a)
        k.beam("accent", (.17, -.08 + math.cos(t) * .16, math.sin(t) * .16), (.155, -.08 + math.cos(t) * .40, math.sin(t) * .40), (.03, .03), (.018, .02), up=(1, 0, 0), bevel=.003)
    for a in (35, 145, 215, 325):
        t = math.radians(a)
        k.beam("frame", (.06, -.08, 0), (.06, -.08 + math.cos(t) * .42, math.sin(t) * .42), (.05, .04), (.04, .03), up=(1, 0, 0), bevel=.004)
    k.box("frame", (.07, .22, .15), (.02, .0, 0), c=.015)
    k.export()


def foot(k):
    """Two-toed talon with a rear spur."""
    B = -.31
    F = lambda t, w, h, x=0, cx=.03, ch=.04: S(t, w, h, x=x, z=B + .02 + h / 2, cf=(cx, ch), cb=.008)
    k.loft("primary", [F(.16, .27, .15, 0, .06, .07), F(.02, .27, .20, 0, .06, .07), F(-.10, .23, .19, 0, .05, .06), F(-.18, .15, .13, 0, .04, .05)], "z", bevel=.012, seg=3)
    for x in (.078, -.078):
        k.loft("primary", [F(.45, .035, .045, x * 1.35, .01, .02), F(.36, .10, .09, x * 1.3), F(.22, .135, .13, x * 1.08), F(.10, .13, .15, x)], "z", bevel=.009, seg=3)
        k.beam("accent", (x * 1.35, B + .055, .47), (x * 1.32, B + .115, .36), (.03, .03), (.055, .028), bevel=.003)
    k.loft("secondary", [S(.24, .10, .05, z=B + .175, cf=.03), S(.08, .19, .10, z=B + .22, cf=.04), S(.0, .18, .12, z=B + .24, cf=.04)], "z", bevel=.009, seg=3)
    k.loft("secondary", [F(-.16, .08, .10), F(-.30, .03, .04, 0, .008, .01)], "z", bevel=.006)
    k.box("frame", (.22, .03, .30), (0, B + .015, .04), c=.05)
