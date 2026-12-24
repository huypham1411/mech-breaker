"""AU-08 Hornbill: original golden bird transformer. Keel breastbone, casque crest, slab-panel wings, great bill on the back.
Built as three layers everywhere: dark machine frame, ivory under-armour, gold outer shell with gaps between them."""
from mechkit import *
from sigrun_body import hand

N = "hornbill"


def rod(k, p0, p1, r=.022):
    """Hydraulic ram: fat sleeve, thin bright rod, end eyes."""
    a, b = Vector(p0), Vector(p1)
    m = a.lerp(b, .55)
    k.beam("frame", a, m, (r * 2.2, r * 2.2), (r * 2.2, r * 2.2), up=(1, 0, .01), c=.29, bevel=.002)
    k.beam("secondary", m, b, (r * 1.15, r * 1.15), (r * 1.15, r * 1.15), up=(1, 0, .01), c=.29, bevel=0)
    k.beam("primaryAlt", a.lerp(b, .50), a.lerp(b, .57), (r * 2.7, r * 2.7), (r * 2.7, r * 2.7), up=(1, 0, .01), c=.29, bevel=.002)


def stack(k, pts, plane="zy", pos=(0, 0, 0), rot=(0, 0, 0), t=.03, warp=None, top="primary", mid="frame", inset=None, lean=(0, 0)):
    """Layered plate: dark backing, armour plate, optional raised inset. Faces +Z (xy) or +X (zy)."""
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    sc = lambda s, dx=0, dy=0: [(cx + dx + (u - cx) * s, cy + dy + (v - cy) * s) for u, v in pts]
    R = Euler([math.radians(a) for a in rot]).to_matrix()
    ax = Vector((0, 0, 1)) if plane == "xy" else Vector((1, 0, 0))
    at = lambda d: tuple(Vector(pos) + R @ (ax * d))
    k.plate(mid, sc(1.035), t * .7, plane, at(-t * .75), rot, warp=warp, bevel=.003)
    o = k.plate(top, pts, t, plane, at(0), rot, crown=.90, warp=warp, bevel=.007, seg=3)
    if inset:
        k.plate(inset, sc(.52, *lean), t * .5, plane, at(t * .62), rot, crown=.88, warp=warp, bevel=.004)
    return o


def head():
    k = Kit(f"{N}_head")
    k.lathe("frame", [(-.10, .075), (.02, .075), (.02, .06), (.06, .06)], n=16)
    for s in (1, -1):
        rod(k, (s * .06, -.09, -.05), (s * .075, .07, -.06), .011)
    # skull, narrow and tall
    h = k.loft("primary", [S(.10, .17, .22, z=-.01, cf=.04, cb=.05), S(.17, .215, .27, z=-.005, cf=.06, cb=.07), S(.26, .215, .27, z=-.01, cf=(.07, .09), cb=.08), S(.325, .14, .19, z=-.03, cf=.05, cb=.06)], bevel=.008, seg=3, cuts=[((0, .185, .13), (.17, .05, .10))])
    k.box("frame", (.19, .10, .17), (0, .165, .035), c=.03)
    # face: narrow ivory mask, a hard nose ridge and a stepped jaw set back in shadow
    k.loft("frame", [S(.040, .085, .10, z=.055, cf=(.03, .04)), S(.12, .135, .12, z=.060, cf=(.04, .04))], bevel=.004)
    k.loft("secondary", [S(.070, .070, .035, z=.106, cf=(.022, .02)), S(.108, .120, .062, z=.106, cf=(.046, .036), kf=.008), S(.160, .134, .05, z=.102, cf=(.056, .030), kf=.022)], bevel=.004, seg=3)
    k.loft("primaryAlt", [S(.030, .060, .04, z=.092, cf=(.018, .02)), S(.064, .086, .05, z=.096, cf=(.028, .025), kf=.008)], bevel=.004)
    for s in (1, -1):
        k.beam("glow", (s * .018, .176, .130), (s * .082, .194, .098), (.022, .010), (.020, .008), up=(0, 1, 0), bevel=0)
        k.beam("primary", (s * .010, .207, .150), (s * .108, .232, .085), (.034, .030), (.028, .024), up=(0, 1, 0), bevel=.004)
        k.box("frame", (.026, .006, .012), (s * .038, .112, .128), (0, s * 40, s * 12), c=.001, bevel=0)
        k.box("frame", (.022, .006, .012), (s * .034, .096, .124), (0, s * 40, s * 12), c=.001, bevel=0)
        # cheek guards, forward raked
        k.plate("primary", [(.10, .13), (.02, .20), (-.07, .19), (-.06, .08), (.04, .03), (.10, .06)], .022, "zy", warp=lambda p, s=s: (s * (.108 + p.x - max(0, p.z) * .22), p.y, p.z), bevel=.005)
        k.lathe("frame", [(.10, .02), (.10, .045), (.128, .040), (.128, .02)], "x", 18, (0, .19, -.03)) if s > 0 else k.lathe("frame", [(-.128, .02), (-.128, .040), (-.10, .045), (-.10, .02)], "x", 18, (0, .19, -.03))
    # casque: a hollow forward-curling horn over the brow
    pts = [(-.235, .365), (-.13, .385), (.0, .405), (.11, .385), (.185, .335), (.205, .275), (.170, .268), (.135, .305), (.07, .318), (-.05, .305), (-.15, .325)]
    k.plate("secondary", pts, .050, "zy", crown=1, bevel=.010, seg=3)
    k.plate("primary", [(-.13, .335), (-.10, .368), (.0, .385), (.09, .368), (.135, .332), (.06, .335), (-.05, .325)], .070, "zy", bevel=.006)
    k.plate("frame", [(-.085, .348), (-.02, .362), (.06, .352), (-.02, .342)], .076, "zy", bevel=.002)
    k.box("glow", (.03, .016, .02), (0, .252, .128), (-20, 0, 0), c=.004, bevel=0)
    k.beam("frame", (-.115, .20, -.05), (-.135, .42, -.13), (.012, .02), (.005, .007), bevel=.002)  # single whip mast
    k.ink(h, [(.05, 1, -.10), (.05, 1, -.02)], (0, -1, 0))
    k.export()


def torso():
    k = Kit(f"{N}_torso")
    # spine and waist: bare machine
    k.lathe("frame", [(.06, .13), (.17, .13), (.17, .16), (.23, .16), (.23, .105), (.30, .105), (.30, .125), (.35, .125), (.35, .105), (.42, .105), (.42, .14), (.60, .15)], n=22)
    k.box("frame", (.60, .30, .30), (0, .76, -.05), c=.04)
    k.cyl("frame", .105, .88, "x", (0, .78, .02), n=20)
    k.cyl("primaryAlt", .125, .70, "x", (0, .78, .02), n=20)
    for i in range(3):  # belly lames
        w = .19 + i * .035
        k.loft("secondary", [S(.245 + i * .075, w, .17, z=.055, cf=(.06, .05), kf=.02), S(.300 + i * .075, w + .03, .20, z=.055, cf=(.07, .06), kf=.025)], bevel=.006, seg=3)
    # breastbone keel: ivory prow split by a dark intake throat
    k.loft("frame", [S(.44, .13, .34, z=.06, cf=.02), S(.92, .17, .36, z=.03, cf=.02)], bevel=.004)
    ke = k.loft("secondary", [S(.43, .06, .10, z=.225, cf=(.022, .03)), S(.52, .115, .17, z=.265, cf=(.045, .07), kf=.02), S(.66, .10, .14, z=.270, cf=(.04, .06), kf=.02), S(.72, .07, .08, z=.25, cf=.025)], bevel=.007, seg=3)
    k.lathe("primaryAlt", [(0, .02), (0, .052), (.03, .046), (.03, .034), (.012, .02)], "z", 24, (0, .80, .215), bevel=.003)
    k.cyl("glow", .032, .02, "z", (0, .80, .228), n=20, bevel=0)
    k.box("frame", (.40, .20, .26), (0, .15, 0), c=.04)
    k.loft("primary", [S(.155, .36, .30, cf=.09, cb=.08), S(.235, .30, .26, cf=.08, cb=.07)], bevel=.008, seg=3)
    # codpiece in two layers
    k.loft("frame", [S(-.22, .09, .20, z=.02, cf=.02), S(.10, .16, .30, z=.02, cf=.03)], bevel=.006)
    k.loft("secondary", [S(-.19, .06, .05, z=.155, cf=(.02, .02)), S(-.02, .13, .07, z=.175, cf=(.045, .03), kf=.015), S(.14, .15, .06, z=.170, cf=(.05, .03), kf=.015)], bevel=.007, seg=3)
    k.loft("accent", [S(.02, .05, .03, z=.222, cf=.012), S(.12, .07, .03, z=.212, cf=.015)], bevel=.003)

    def side():
        # split cowl: outer gold shell lifted off a stepped under-shell
        k.loft("primaryAlt", [S(.47, .17, .30, x=.17, z=.02, cf=.05, cb=.05), S(.58, .27, .34, x=.21, z=.03, cf=.05, cb=.07), S(.90, .29, .32, x=.22, z=-.01, cf=.06, cb=.06)], bevel=.006)
        c = k.loft("primary", [S(.600, .25, .17, x=.205, z=.185, cf=(.035, .05), cb=.03), S(.655, .30, .24, x=.222, z=.180, cf=(.04, .06), cb=.04), S(.775, .32, .27, x=.232, z=.145, cf=(.045, .07), cb=.05), S(.930, .27, .19, x=.225, z=.045, cf=(.04, .05), cb=.05), S(.965, .19, .12, x=.21, z=.015, cf=.03, cb=.04)],
                   bevel=.011, seg=3, cuts=[((.235, .845, .24), (.13, .055, .16), (-24, 0, 0)), ((.36, .70, .10), (.05, .09, .14))])
        k.vent(.135, .062, (.235, .845, .175), (-30, 10, 0), n=3, rim="secondary", slat="frame", depth=.04, t=.010)
        k.ink(c, [(.09, .74, 1), (.20, .74, 1), (.24, .70, 1), (.24, .5, 1)], (0, 0, -1), .006)
        k.ink(c, [(.30, .60, 1), (.30, .70, 1), (.40, .74, 1)], (0, 0, -1))
        k.screw((.115, .680, .312)); k.screw((.330, .775, .276))
        k.loft("secondary", [S(.545, .13, .10, x=.17, z=.175, cf=(.03, .04), cb=.02), S(.592, .22, .15, x=.20, z=.185, cf=(.035, .05), cb=.02)], bevel=.006, seg=3)
        k.box("accent", (.055, .018, .02), (.175, .640, .299), (0, 18, 0), c=.004, bevel=.002)
        # lower rib plate
        k.plate("secondary", [(.05, .43), (.13, .41), (.25, .53), (.24, .585), (.13, .56), (.05, .50)], .035, warp=lambda p: (p.x, p.y, p.z + .215 - p.x * .42), bevel=.006, seg=3)
        rod(k, (.10, .22, .10), (.155, .47, .125), .019)
        rod(k, (.12, .22, -.09), (.17, .50, -.10), .019)
        k.beam("frame", (.05, .30, -.13), (.10, .56, -.15), (.03, .03), (.03, .03), up=(1, 0, 0))
        # collar horn
        k.loft("secondary", [S(.90, .15, .19, x=.20, z=-.02, cf=.04, cb=.04), S(.985, .12, .17, x=.165, z=-.035, cf=.035, cb=.04), S(1.045, .06, .12, x=.15, z=-.05, cf=.02, cb=.03)], bevel=.007, seg=3)
        # shoulder yoke with ram
        k.lathe("frame", [(.40, .07), (.40, .13), (.45, .13), (.45, .07)], "x", 22, (0, .78, .02))
        rod(k, (.30, .60, -.12), (.44, .70, -.10), .018)
        # hip mount and skirts
        k.lathe("frame", [(.14, .07), (.23, .09), (.32, .07)], "x", 18, (0, -.05, 0))
        fr = [(-.075, .20), (.085, .20), (.105, .02), (.055, -.21), (-.02, -.25), (-.085, -.02)]
        stack(k, fr, "xy", (.165, 0, .195), (-11, 14, 0), .034, inset="primaryAlt", lean=(0, .01))
        k.box("secondary", (.07, .045, .03), (.17, .135, .238), (-11, 14, 0), c=.008, bevel=.003)
        k.box("accent", (.05, .012, .02), (.182, -.155, .240), (-11, 14, 8), c=.002, bevel=0)
        sd = [(-.14, .19), (.12, .19), (.15, .0), (.09, -.26), (-.03, -.31), (-.16, -.08)]
        stack(k, sd, "zy", (.315, 0, -.005), (0, 0, 13), .042, inset="secondary", lean=(0, .03))
        k.slot(.10, .055, (.350, -.10, -.0), (0, 90, 13), rim="primary", depth=.02)
        k.box("primaryAlt", (.05, .05, .20), (.30, .19, 0), c=.012)
        stack(k, [(-.09, .19), (.08, .19), (.10, -.02), (.03, -.24), (-.08, -.18)], "xy", (.155, 0, -.185), (11, 168, 0), .034, inset="primaryAlt")
    k.both(side)
    k.ink(ke, [(-.2, .60, 1), (.2, .60, 1)], (0, 0, -1), .006)
    k.export()


def arm(side):
    k = Kit(f"{N}_{'left' if side > 0 else 'right'}Arm")
    k.s = side
    k.cyl("frame", .09, .34, "x", (-.02, 0, 0), n=20)
    k.lathe("primaryAlt", [(-.17, .06), (-.17, .115), (-.13, .115), (-.13, .06)], "x", 22)
    # pauldron: angular hood, ivory liner, three louvre slabs stepping down the outside
    k.loft("frame", [S(-.10, .24, .22, z=.05, cf=.03, cb=.04), S(.20, .24, .20, z=.05, cf=.03, cb=.04)], "x", bevel=.005)
    k.loft("secondary", [S(-.115, .345, .20, z=.095, cf=.05, cb=.02), S(.215, .345, .18, z=.10, cf=.05, cb=.02)], "x", bevel=.008, seg=3, cuts=[((0, -.02, .05), (.26, .16, .22))])
    p = k.loft("primary", [S(-.135, .28, .10, z=.200, cf=.04, cb=.02), S(-.06, .375, .17, z=.190, cf=.07, cb=.02), S(.13, .395, .19, z=.205, cf=.07, cb=.02), S(.265, .30, .13, z=.255, cf=.05, cb=.02), S(.325, .18, .05, z=.31, cf=.02, cb=.01)], "x", bevel=.011, seg=3, cuts=[((-.0, .20, .29), (.10, .05, .04))])
    k.box("frame", (.09, .03, .03), (0, .20, .255), c=.004)
    k.ink(p, [(-.03, 1, .3), (-.03, 1, -.3)], (0, -1, 0), .006)
    k.ink(p, [(.17, 1, .3), (.17, 1, .06), (.21, 1, .03), (.21, 1, -.3)], (0, -1, 0))
    k.ink(p, [(-.2, .17, 1), (.04, .17, 1), (.08, .13, 1)], (0, 0, -1))
    k.box("accent", (.05, .014, .10), (.235, .318, .03), (0, 0, -22), c=.003, bevel=.002)
    for i in range(3):
        y = .205 - i * .105
        k.loft("primaryAlt" if i != 1 else "secondary", [S(-.075, .035, .30 - i * .035, x=.012 + i * .0, cf=.012, cb=.012), S(.05, .048, .335 - i * .035, x=-.01, cf=.015, cb=.015)], "y", (.268 + i * .010, y, -.0), (0, 0, 12 - i * 3), bevel=.006, seg=3)
        k.screw((.302 + i * .008, y - .005, .10 - i * .01), "x", .009); k.screw((.302 + i * .008, y - .005, -.10 + i * .01), "x", .009)
    # upper arm: visible frame, clamshell on the outside only
    k.cyl("frame", .062, .36, pos=(.02, -.20, 0), n=16)
    for i in range(3):
        k.lathe("primaryAlt", [(-.012, .05), (-.012, .074), (.012, .074), (.012, .05)], n=18, pos=(.02, -.11 - i * .035, 0), bevel=.003)
    rod(k, (-.045, -.08, .055), (-.035, -.34, .065), .016)
    rod(k, (-.045, -.08, -.055), (-.035, -.34, -.065), .016)
    u = k.loft("secondary", [S(-.10, .10, .19, x=.075, cf=.035, cb=.035), S(-.19, .13, .23, x=.075, cf=.045, cb=.045), S(-.30, .11, .20, x=.07, cf=.035, cb=.035)], bevel=.008, seg=3)
    k.ink(u, [(1, -.22, -.3), (1, -.22, .02), (1, -.17, .06), (1, 0, .06)], (-1, 0, 0))
    k.joint("elbow_pivot", (side * .02, -.38, 0))
    k.cyl("frame", .076, .19, "x", n=24)
    k.lathe("primaryAlt", [(.09, .03), (.09, .062), (.108, .055), (.108, .03)], "x", 20)
    k.lathe("primaryAlt", [(-.108, .03), (-.108, .055), (-.09, .062), (-.09, .03)], "x", 20)
    k.box("frame", (.13, .42, .13), (0, -.22, 0), c=.03)
    rod(k, (0, .03, -.085), (0, -.20, -.115), .018)
    # gauntlet: two gold clamshells with an ivory core showing between
    k.loft("secondary", [S(-.10, .19, .22, cf=.05, cb=.05), S(-.28, .215, .25, cf=.055, cb=.055), S(-.43, .17, .19, cf=.04, cb=.04)], bevel=.007, seg=3)
    g = k.loft("primary", [S(-.03, .06, .15, x=.115, cf=.02, cb=.02), S(-.10, .115, .27, x=.112, cf=.05, cb=.05), S(-.27, .125, .30, x=.118, cf=.055, cb=.055), S(-.40, .085, .22, x=.105, cf=.035, cb=.035)], bevel=.010, seg=3, cuts=[((.17, -.20, 0), (.05, .14, .09))])
    k.box("frame", (.03, .13, .08), (.148, -.20, 0), c=.004)
    for i in range(3):
        k.box("primaryAlt", (.018, .022, .078), (.160, -.16 - i * .04, 0), (0, 0, 28), c=.003, bevel=.002)
    k.ink(g, [(1, -.33, -.3), (1, -.33, .3)], (-1, 0, 0), .006)
    k.loft("primaryAlt", [S(-.09, .13, .06, z=.125, cf=.03, cb=.01), S(-.24, .16, .075, z=.135, cf=.04, cb=.01), S(-.37, .10, .05, z=.110, cf=.02, cb=.01)], bevel=.007, seg=3)
    k.box("accent", (.05, .018, .02), (0, -.315, .165), c=.003, bevel=.002)
    k.lathe("frame", [(-.42, .068), (-.45, .074), (-.45, .06), (-.49, .06)], n=16)
    k.joint("hand_mesh", (0, -.545, 0), "elbow_pivot")
    hand(k)
    k.joint("hand_socket", (side * -.005, -.575, 0), "elbow_pivot")
    k.joint("forearm_socket", (side * .17, -.22, 0), "elbow_pivot")
    k.export()


def legs():
    k = Kit(f"{N}_legs")
    for side, nm in ((1, "left"), (-1, "right")):
        k.s = side
        k.joint(f"{nm}_hip", (side * .24, 0, 0))
        k.lathe("frame", [(-.12, .07), (-.12, .105), (.11, .105), (.11, .07)], "x", 22)
        k.loft("frame", [S(-.06, .15, .17), S(-.56, .12, .14)])
        # thigh: front gold shell, ivory outer plate, open machine at the back
        t = k.loft("secondary", [S(.03, .16, .13, z=.075, cf=.045, cb=.02), S(-.09, .245, .20, z=.080, cf=.08, cb=.03), S(-.28, .235, .20, z=.085, cf=.08, cb=.03), S(-.42, .17, .13, z=.09, cf=.05, cb=.02)], bevel=.011, seg=3)
        k.ink(t, [(-.3, -.20, 1), (-.04, -.20, 1), (.0, -.25, 1), (.3, -.25, 1)], (0, 0, -1), .006)
        k.box("accent", (.05, .016, .02), (.045, -.125, .182), c=.003, bevel=.002)
        k.screw((-.05, -.15, .184)); k.screw((-.05, -.30, .184))
        stack(k, [(-.13, .0), (.07, .02), (.12, -.14), (.08, -.36), (-.06, -.41), (-.15, -.18)], "zy", (.142, 0, -.01), (0, 0, -2), .036, top="primary", inset="primaryAlt")
        rod(k, (.045, -.10, -.10), (.045, -.50, -.095), .022)
        rod(k, (-.045, -.10, -.10), (-.045, -.50, -.095), .022)
        k.loft("primaryAlt", [S(-.10, .16, .08, z=-.10, cf=.02, cb=.03), S(-.24, .14, .08, z=-.10, cf=.02, cb=.03)], bevel=.006)
        k.joint(f"{nm}_knee", (0, -.56, 0), f"{nm}_hip")
        k.cyl("frame", .084, .22, "x", n=26)
        for s in (1, -1):
            k.lathe("primaryAlt", [(.105, .03), (.105, .070), (.128, .062), (.128, .03)], "x", 22) if s > 0 else k.lathe("primaryAlt", [(-.128, .03), (-.128, .062), (-.105, .070), (-.105, .03)], "x", 22)
            k.cyl("accent", .026, .27, "x", n=6, bevel=.003)
        k.loft("frame", [S(.0, .15, .15), S(-.40, .16, .17), S(-.88, .11, .12)], bevel=.004)
        # knee: ivory prow standing off the joint
        kn = k.loft("primary", [S(.17, .08, .05, z=.115, cf=.02), S(.09, .155, .10, z=.130, cf=(.055, .05), kf=.02), S(-.04, .165, .12, z=.145, cf=(.06, .06), kf=.03), S(-.16, .08, .06, z=.150, cf=.025)], bevel=.008, seg=3)
        k.ink(kn, [(-.2, .02, 1), (.2, .02, 1)], (0, 0, -1), .006)
        # shin blade: long tapering gold prow
        c = k.loft("primary", [S(-.13, .20, .14, z=.115, cf=(.075, .07), cb=.02), S(-.25, .245, .19, z=.115, cf=(.095, .10), cb=.03, kf=.012), S(-.48, .205, .17, z=.105, cf=(.08, .09), cb=.03, kf=.012), S(-.72, .155, .13, z=.095, cf=(.06, .06), cb=.02), S(-.82, .17, .13, z=.105, cf=(.06, .06), cb=.02)], bevel=.011, seg=3, cuts=[((0, -.37, .23), (.045, .16, .06))])
        k.box("frame", (.04, .15, .05), (0, -.37, .165), c=.004)
        k.box("glow", (.012, .11, .012), (0, -.37, .193), c=.002, bevel=0)
        k.ink(c, [(-.3, -.56, 1), (-.05, -.60, 1), (.05, -.60, 1), (.3, -.56, 1)], (0, 0, -1), .006)
        k.ink(c, [(-.3, -.22, 1), (-.06, -.27, 1)], (0, 0, -1)); k.ink(c, [(.3, -.22, 1), (.06, -.27, 1)], (0, 0, -1))
        # calves: big swept outer pods over ivory, exposed rams behind
        for s, top in ((1, "primary"), (-1, "primaryAlt")):
            wide = .150 if s > 0 else .128
            pts = [(.06, -.10), (-.08, -.06), (-.20, -.17), (-.235, -.34), (-.16, -.55), (-.05, -.66), (.04, -.60), (.085, -.34)]
            w = lambda p, s=s, wide=wide: (s * (wide + p.x - abs(p.z + .06) * .16 - max(0, -p.y - .35) * .12), p.y, p.z)
            k.plate("secondary", [(z * .96 - .003, y * .98 - .006) for z, y in pts], .05, "zy", (0, 0, 0), warp=lambda p, w=w: (lambda q: (q[0] - (.03 if q[0] > 0 else -.03), q[1], q[2]))(w(p)), bevel=.006)
            sp = k.plate(top, pts, .05, "zy", crown=.84, warp=w, bevel=.010, seg=3)
            k.ink(sp, [(s, -.42, -.4), (s, -.42, -.05), (s, -.36, .0), (s, -.36, .3)], (-s, 0, 0), .006)
            k.slot(.10, .055, (s * (wide + .020), -.24, -.075), (0, 90 * s, 0), rim="primaryAlt", depth=.03)
            k.box("accent", (.012, .05, .018), (s * (wide - .010), -.50, -.09), (0, 0, s * 8), c=.002, bevel=0)
            rod(k, (s * .055, -.10, -.115), (s * .045, -.78, -.075), .020)
        k.loft("primaryAlt", [S(-.12, .11, .10, z=-.155, cf=.02, cb=.03), S(-.30, .15, .14, z=-.185, cf=.03, cb=.05), S(-.42, .12, .11, z=-.17, cf=.02, cb=.04)], bevel=.007, seg=3)
        k.nozzle(.052, .13, (0, -.47, -.17), (18, 0, 0), mat="frame")
        # ankle cuff
        k.loft("secondary", [S(-.78, .20, .20, z=.02, cf=.05, cb=.05), S(-.86, .245, .235, z=.025, cf=.06, cb=.06)], bevel=.008, seg=3, cuts=[((0, -.84, -.10), (.13, .16, .12))])
        k.joint(f"{nm}_ankle", (0, -.94, 0), f"{nm}_knee")
        k.cyl("frame", .068, .20, "x", (0, .02, 0), n=20)
        k.cyl("accent", .03, .22, "x", (0, .02, 0), n=6)
        k.cyl("frame", .055, .20, pos=(0, -.08, 0), n=14)
        rod(k, (.055, .06, -.05), (.06, -.17, -.10), .014)
        rod(k, (-.055, .06, -.05), (-.06, -.17, -.10), .014)
        B = -.31
        k.loft("frame", [S(-.13, .16, .13, z=B + .085, cf=.03), S(.12, .22, .12, z=B + .08, cf=.03)], "z", bevel=.006)
        k.loft("primary", [S(-.02, .19, .10, z=B + .175, cf=.05, cb=.02), S(.12, .235, .10, z=B + .145, cf=.06, cb=.02), S(.20, .20, .06, z=B + .115, cf=.04, cb=.02)], "z", bevel=.008, seg=3)
        for x, a in ((.075, 9), (-.075, -9)):  # two blocky front talons
            q = lambda z: x + math.tan(math.radians(a)) * z
            k.loft("frame", [S(.10, .10, .08, x=q(.10), z=B + .055, cf=.02), S(.26, .09, .07, x=q(.26), z=B + .05, cf=.02)], "z", bevel=.004)
            k.loft("secondary", [S(.20, .115, .10, x=q(.20), z=B + .065, cf=.035, cb=.008), S(.33, .095, .085, x=q(.33), z=B + .050, cf=.03, cb=.006), S(.42, .045, .03, x=q(.42), z=B + .018, cf=.012, cb=.003)], "z", bevel=.007, seg=3)
            k.box("primaryAlt", (.05, .02, .07), (q(.25), B + .118, .25), (14, a, 0), c=.006, bevel=.003)
        k.loft("secondary", [S(-.10, .11, .11, z=B + .07, cf=.03, cb=.008), S(-.20, .085, .085, z=B + .05, cf=.025, cb=.006), S(-.30, .035, .03, z=B + .018, cf=.01, cb=.003)], "z", bevel=.006, seg=3)
        for s in (1, -1):
            k.plate("primary", [(.10, B + .06), (-.12, B + .05), (-.10, B + .16), (-.0, B + .215), (.08, B + .18)], .03, "zy", (s * .118, 0, 0), crown=.88 if s > 0 else 1, bevel=.006)
    k.export()


def slab(k, L, W, pos, ang, i, tip="secondary"):
    """One rigid wing panel hanging along -Y: gold plate, dark root, ivory tip, spine rib."""
    R = Euler((0, 0, math.radians(ang))).to_matrix()
    P = lambda x, y, z: tuple(Vector(pos) + R @ Vector((x, y, z)))
    o = k.plate("primary" if i % 2 == 0 else "primaryAlt", [(-.5 * W, -.05), (-.5 * W, -.74 * L), (.5 * W, -.68 * L), (.5 * W, 0), (.1 * W, .03)], .026, "xy", pos, (0, 0, ang), crown=.93, bevel=.005, seg=3)
    k.plate(tip, [(-.5 * W, -.755 * L), (-.5 * W, -.90 * L), (-.12 * W, -L), (.5 * W, -.84 * L), (.5 * W, -.695 * L)], .022, "xy", pos, (0, 0, ang), crown=.93, bevel=.005, seg=3)
    k.box("frame", (W * .8, .14 * L, .018), P(0, -.72 * L, 0), (0, 0, ang), c=.004, bevel=0)
    for sz in (1, -1):
        k.box("secondary", (.018, L * .44, .012), P(.22 * W, -.34 * L, sz * .017), (0, 0, ang), c=.004, bevel=.002)
    k.ink(o, [Vector(P(-W, -.5 * L, -1)), Vector(P(W, -.46 * L, -1))], (0, 0, 1), .006)


def backpack():
    k = Kit(f"{N}_backpack")
    k.loft("frame", [S(-.30, .26, .18, z=-.09, cf=.03, cb=.04), S(-.08, .40, .24, z=-.12, cf=.03, cb=.06), S(.22, .40, .24, z=-.12, cf=.03, cb=.06), S(.32, .26, .16, z=-.08, cf=.03, cb=.04)], bevel=.008, seg=3)

    def pods():
        k.loft("primary", [S(-.20, .13, .17, x=.155, z=-.20, cf=.03, cb=.05), S(-.02, .17, .22, x=.165, z=-.20, cf=.04, cb=.07), S(.20, .15, .20, x=.16, z=-.18, cf=.04, cb=.06), S(.33, .08, .11, x=.15, z=-.13, cf=.02, cb=.03)], bevel=.010, seg=3)
        k.vent(.09, .13, (.160, .06, -.305), (0, 180, 0), n=4, rim="secondary", slat="frame", depth=.035, t=.010)
        k.nozzle(.078, .20, (.155, -.29, -.20), (14, 0, 0), mat="frame")
        k.lathe("secondary", [(-.02, .05), (-.02, .072), (.03, .080), (.03, .05)], "y", 22, (.155, -.205, -.20), bevel=.004)
        k.box("accent", (.05, .02, .02), (.16, -.075, -.310), c=.003, bevel=.002)
    k.both(pods)
    # the great bill, stowed point-down along the spine
    k.joint("xf_nose", (0, .30, -.27))
    k.cyl("frame", .06, .16, "x", n=20)
    k.cyl("primaryAlt", .040, .19, "x", n=16)
    k.beam("frame", (0, 0, 0), (0, -.24, -.05), (.10, .11), (.09, .10), up=(1, 0, 0), c=.25)
    for i in range(3):
        k.box("secondary", (.13, .035, .13), (0, -.06 - i * .06, -.012 - i * .012), (12, 0, 0), c=.025, bevel=.004)
    k.loft("primary", [S(-.21, .13, .15, z=-.055, cf=.04, cb=.04), S(-.30, .19, .22, z=-.065, cf=.06, cb=.06), S(-.42, .18, .20, z=-.07, cf=.055, cb=.055), S(-.47, .12, .14, z=-.075, cf=.03, cb=.03)], bevel=.009, seg=3)
    for s in (1, -1):
        k.lathe("frame", [(.085, .012), (.085, .036), (.105, .032), (.105, .012)] if s > 0 else [(-.105, .012), (-.105, .032), (-.085, .036), (-.085, .012)], "x", 18, (0, -.36, -.05), bevel=.002)
        k.cyl("glow", .020, .012, "x", (s * .103, -.36, -.05), n=16, bevel=0)
    # upper bill curves over the lower one; +Z is the bird's crown while stowed
    k.loft("secondary", [S(-.45, .125, .10, z=-.045, cf=.035, cb=.012), S(-.64, .095, .085, z=-.050, cf=.03, cb=.010), S(-.84, .055, .055, z=-.080, cf=.018, cb=.006), S(-.98, .015, .018, z=-.125, cf=.004, cb=.003)], bevel=.006, seg=3)
    k.loft("primaryAlt", [S(-.45, .10, .05, z=-.130, cf=.01, cb=.02), S(-.66, .070, .04, z=-.125, cf=.008, cb=.015), S(-.86, .02, .015, z=-.128, cf=.004, cb=.004)], bevel=.005)
    k.plate("primary", [(-.02, -.30), (.055, -.33), (.090, -.44), (.080, -.58), (.045, -.66), (.030, -.62), (.030, -.55), (-.01, -.46)], .055, "zy", bevel=.009, seg=3)
    k.box("accent", (.06, .05, .02), (0, -.45, .082), (8, 0, 0), c=.006, bevel=.002)
    # wings
    for side, nm in ((1, "L"), (-1, "R")):
        k.s = side
        k.joint(f"xf_wing{nm}", (side * .27, .24, -.17), rot=(0, 0, side * 20))
        k.lathe("frame", [(-.09, .05), (-.09, .095), (.09, .095), (.09, .05)], "z", 24, bevel=.005)
        k.lathe("secondary", [(-.105, .03), (-.105, .066), (-.085, .078), (-.085, .03)], "z", 24, bevel=.003)
        k.cyl("glow", .024, .012, "z", (0, 0, -.108), n=16, bevel=0)
        # shoulder binder rising above the joint, then the spar
        k.loft("primary", [S(.24, .07, .06, x=.045, cf=.015, cb=.015), S(.10, .15, .13, x=.045, cf=.04, cb=.04), S(-.08, .17, .14, x=.055, cf=.045, cb=.045), S(-.50, .11, .09, x=.075, cf=.03, cb=.03)], bevel=.010, seg=3)
        k.loft("secondary", [S(.02, .06, .155, x=.10, cf=.02, cb=.02), S(-.40, .04, .11, x=.11, cf=.012, cb=.012)], bevel=.006)
        rod(k, (.03, -.12, -.085), (.075, -.50, -.055), .016)
        for i in range(4):
            u = i / 3
            slab(k, .56 + u * .16, .155, (-.035 + u * .055, -.10 - u * .34, -.02 - .030 * (i % 2)), -34 + u * 22, i)
        k.joint(f"xf_tip{nm}", (side * .08, -.54, 0), f"xf_wing{nm}")
        k.cyl("frame", .058, .13, "z", n=20)
        k.cyl("accent", .034, .15, "z", n=6)
        k.loft("primary", [S(.04, .11, .10, x=.02, cf=.03, cb=.03), S(-.22, .10, .08, x=.02, cf=.028, cb=.028), S(-.50, .045, .04, x=.0, cf=.012, cb=.012)], bevel=.008, seg=3)
        k.loft("secondary", [S(-.03, .04, .11, x=.055, cf=.012, cb=.012), S(-.36, .025, .06, x=.038, cf=.008, cb=.008)], bevel=.005)
        for i in range(4):
            u = i / 3
            slab(k, .72 + u * .06, .135, (-.02 + u * .01, -.06 - u * .30, -.02 - .028 * (i % 2)), -15 + u * 17, i, "accent" if i == 3 else "secondary")
    k.s = 1
    # tail fan
    k.joint("xf_tail", (0, -.27, -.10))
    for i, a in enumerate((-16, 16, 0)):
        slab(k, .44 if a else .52, .12, (a * .003, -.02, -.02 - .022 * (i // 2)), a, i)
    k.export()


def rweapon():
    """Quill rifle: long rail gun with an offset drum and an ivory shroud."""
    k = Kit(f"{N}_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=GRIP)
    k.box("frame", (.045, .15, .06), (0, -.02, 0), (12, 0, 0), c=.012)
    k.loft("frame", [S(-.34, .07, .10, z=.115, cf=.02, cb=.02), S(.62, .075, .10, z=.12, cf=.02, cb=.02)], "z", bevel=.005)
    b = k.loft("primary", [S(-.30, .10, .13, z=.125, cf=.03, cb=.02), S(-.10, .125, .17, z=.13, cf=.04, cb=.03), S(.22, .115, .155, z=.135, cf=.04, cb=.03), S(.32, .09, .10, z=.14, cf=.03, cb=.02)], "z", bevel=.008, seg=3, cuts=[((.06, .14, .06), (.03, .06, .16))])
    k.ink(b, [(1, .3, -.12), (1, .0, -.06)], (-1, 0, 0), .006); k.ink(b, [(-1, .3, -.12), (-1, .0, -.06)], (1, 0, 0), .006)
    k.lathe("primaryAlt", [(-.055, .03), (-.055, .085), (.055, .085), (.055, .03)], "x", 14, (.115, .07, .14), bevel=.006)
    k.cyl("accent", .03, .135, "x", (.115, .07, .14), n=6)
    k.loft("secondary", [S(.34, .10, .12, z=.13, cf=.03, cb=.02), S(.72, .075, .09, z=.13, cf=.024, cb=.02)], "z", bevel=.006, seg=3, cuts=[((0, .13, z), (.2, .03, .05)) for z in (.42, .51, .60)])
    for y in (.150, .108):
        k.box("frame", (.022, .018, .52), (0, y, .94), c=.004, bevel=.002)
    for z in (.80, .96, 1.12):
        k.box("primaryAlt", (.045, .075, .025), (0, .129, z), c=.008, bevel=.003)
    k.box("frame", (.055, .085, .10), (0, .129, 1.20), c=.018, bevel=.005)
    k.box("glow", (.010, .012, .34), (0, .129, .92), c=.002, bevel=0)
    k.lathe("frame", [(-.10, .014), (-.10, .030), (.08, .030), (.11, .038), (.11, .02)], "z", 16, (0, .245, .06), bevel=.003)
    k.cyl("glow", .026, .01, "z", (0, .245, .162), n=16, bevel=0)
    k.box("frame", (.02, .04, .05), (0, .212, .05), c=.004)
    k.loft("primary", [S(-.55, .05, .17, z=.075, cf=.015, cb=.02), S(-.34, .06, .10, z=.115, cf=.02, cb=.02)], "z", bevel=.007, seg=3)
    k.export()


def lweapon():
    """Bill clamp: a heavy two-jaw shear carried on the left forearm."""
    k = Kit(f"{N}_leftWeapon")
    k.box("frame", (.09, .24, .16), (.03, .0, 0), c=.02)
    k.loft("primary", [S(.18, .08, .16, x=.10, cf=.02, cb=.03), S(.06, .13, .26, x=.11, cf=.04, cb=.05), S(-.20, .14, .28, x=.12, cf=.04, cb=.05), S(-.32, .10, .20, x=.11, cf=.03, cb=.04)], bevel=.010, seg=3)
    k.cyl("frame", .065, .19, "x", (.11, -.32, 0), n=20)
    k.cyl("accent", .036, .21, "x", (.11, -.32, 0), n=6)
    k.plate("secondary", [(.02, -.24), (.13, -.30), (.165, -.48), (.12, -.72), (.02, -.90), (.045, -.70), (.05, -.50), (.0, -.38)], .085, "zy", (.115, 0, 0), crown=.8, bevel=.009, seg=3)
    k.plate("primaryAlt", [(-.02, -.24), (-.10, -.30), (-.125, -.46), (-.085, -.66), (-.005, -.80), (-.03, -.64), (-.03, -.48), (.0, -.38)], .065, "zy", (.115, 0, 0), crown=.8, bevel=.008, seg=3)
    rod(k, (.12, -.02, .13), (.12, -.38, .15), .020)
    rod(k, (.12, -.02, -.13), (.12, -.36, -.125), .018)
    k.box("glow", (.012, .10, .02), (.196, -.08, 0), c=.003, bevel=0)
    for y in (.02, -.18):
        k.screw((.192, y, .08), "x", .011); k.screw((.192, y, -.08), "x", .011)
    k.export()


GRIP = (53, -3, -9)
PARTS = {"head": head, "torso": torso, "leftArm": lambda: arm(1), "rightArm": lambda: arm(-1), "legs": legs, "backpack": backpack, "rightWeapon": rweapon, "leftWeapon": lweapon}
