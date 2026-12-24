"""Two original transforming designs. Folding joints are named xf_*; js/transform.js moves them.
In flight the torso pitches forward, so anything pointing up (+Y) from the back ends up pointing ahead."""
from mechkit import *

PLATE = [(-.5, 0), (-.40, -.62), (0, -1), (.40, -.62), (.5, 0)]


def blade(k, mat, w, h, pos, rot=(0, 0, 0), t=.03, pts=PLATE, ridge=True):
    return k.plate(mat, [(x * w, y * h) for x, y in pts], t, "xy", pos, rot, crown=.88, ridge=ridge, bevel=.005)


def slim_arm(name, side, cfg):
    k = Kit(f"{name}_{'left' if side > 0 else 'right'}Arm")
    k.s = side
    k.cyl("frame", .075, .30, "x", (-.04, 0, 0), n=20)
    cfg["shoulder"](k)
    k.cyl("frame", .052, .36, pos=(.02, -.2, 0), n=16)
    k.loft("primary", [S(-.07, .13, .15, x=.02, cf=.04, cb=.03), S(-.18, .16, .19, x=.02, cf=.05, cb=.04), S(-.31, .13, .15, x=.02, cf=.04, cb=.03)], bevel=.009, seg=3)
    k.joint("elbow_pivot", (side * .02, -.40, 0))
    k.cyl("frame", .066, .15, "x", n=22)
    k.cyl("secondary", .042, .17, "x", n=18)
    k.box("frame", (.09, .16, .11), (0, -.03, 0), c=.02)
    f = k.loft("primary", [S(-.06, .13, .15, cf=.04, cb=.03), S(-.16, .18, .21, z=-.01, cf=.055, cb=.05), S(-.34, .16, .18, cf=.05, cb=.045), S(-.43, .12, .13, cf=.035, cb=.03)], bevel=.009, seg=3)
    k.ink(f, [(-.2, -.30, 2), (.2, -.30, 2)], (0, 0, -1))
    cfg["forearm"](k)
    k.lathe("secondary", [(-.41, .05), (-.41, .070), (-.44, .070), (-.44, .05)], n=18)
    k.joint("hand_mesh", (0, -.52, 0), "elbow_pivot", scale=.92)
    from sigrun_body import hand
    hand(k)
    k.joint("hand_socket", (side * -.005, -.55, 0), "elbow_pivot")
    k.joint("forearm_socket", (side * .13, -.22, 0), "elbow_pivot")
    k.export()


def slim_legs(name, cfg):
    k = Kit(f"{name}_legs")
    for side, nm in ((1, "left"), (-1, "right")):
        k.s = side
        k.joint(f"{nm}_hip", (side * .21, 0, 0))
        k.lathe("frame", [(-.10, .06), (-.10, .09), (.09, .09), (.09, .06)], "x", 20)
        k.loft("frame", [S(-.08, .12, .13), S(-.6, .10, .12)])
        cfg["thigh"](k)
        k.joint(f"{nm}_knee", (0, -.62, 0), f"{nm}_hip")
        k.cyl("frame", .072, .17, "x", n=24)
        k.cyl("secondary", .046, .195, "x", n=20)
        k.loft("frame", [S(.02, .12, .12), S(-.84, .10, .11)])
        cfg["shin"](k)
        k.joint(f"{nm}_ankle", (0, -.90, 0), f"{nm}_knee")
        k.cyl("frame", .06, .16, "x", (0, .02, 0), n=18)
        k.cyl("frame", .045, .24, pos=(0, -.08, 0), n=14)
        cfg["foot"](k, -.29)
    k.export()


F = lambda B: (lambda t, w, h, x=0, cx=.03, ch=.035: S(t, w, h, x=x, z=B + .02 + h / 2, cf=(cx, ch), cb=.008))

# ------------------------------------------------------------------ AV-21 Tern


def t_head():
    """Beaked sensor prow with one tall lens and a row of side slits."""
    k = Kit("tern_head")
    k.lathe("frame", [(-.06, .075), (0, .068), (.12, .06)], n=18)
    h = k.loft("primary", [S(-.17, .13, .13, z=.20, cf=.03, cb=.04), S(-.05, .23, .26, z=.18, cf=.07, cb=.08), S(.08, .24, .28, z=.18, cf=.08, cb=.08), S(.20, .13, .17, z=.17, cf=.045, cb=.05), S(.30, .035, .06, z=.145, cf=.01, cb=.01)], "z", bevel=.007, seg=3)
    k.loft("secondary", [S(-.22, .05, .05, z=.26, cf=.015), S(-.02, .07, .07, z=.315, cf=.02), S(.17, .05, .05, z=.262, cf=.015), S(.27, .02, .03, z=.19, cf=.005)], "z", bevel=.006)
    k.box("frame", (.052, .10, .05), (0, .175, .262), (-32, 0, 0), c=.012)
    k.box("glow", (.026, .078, .05), (0, .176, .272), (-32, 0, 0), c=.008, bevel=.003)

    def side():
        for i in range(3):
            k.beam("glow", (.108 - i * .004, .190 - i * .034, .115), (.072, .184 - i * .030, .200), (.014, .012), (.012, .008), bevel=.001)
        k.beam("primaryAlt", (.125, .245, .06), (.10, .27, -.26), (.03, .06), (.012, .02), bevel=.005)
        k.cyl("frame", .038, .03, "x", (.122, .155, -.01), n=18)
        k.beam("frame", (.05, .055, .12), (.018, .075, .24), (.05, .05), (.02, .02), bevel=.004)
        k.ink(h, [(1, .12, -.12), (1, .24, -.12)], (-1, 0, 0))
    k.both(side)
    k.export()


def t_torso():
    k = Kit("tern_torso")
    k.lathe("frame", [(.08, .11), (.16, .11), (.16, .13), (.21, .13), (.21, .105), (.27, .105), (.27, .125), (.33, .125), (.33, .10), (.6, .12)], n=22)
    k.box("frame", (.54, .24, .28), (0, .78, -.03), c=.04)
    k.cyl("frame", .095, .84, "x", (0, .78, .02), n=20)
    # boat-keel chest: sharp centreline running down to the belt
    ch = k.loft("primary", [S(.34, .15, .20, z=.05, cf=.05, cb=.04, kf=.05), S(.50, .34, .30, z=.05, cf=(.13, .10), cb=.07, kf=.07), S(.70, .58, .40, z=.04, cf=(.22, .15), cb=.08, kf=.08), S(.88, .62, .32, z=.0, cf=(.22, .11), cb=.07, kf=.04), S(.97, .42, .22, z=-.02, cf=.08, cb=.05)], bevel=.011, seg=3)
    k.loft("secondary", [S(.38, .05, .06, z=.185, cf=.015, kf=.02), S(.58, .09, .08, z=.27, cf=.03, kf=.03), S(.80, .13, .08, z=.235, cf=.045, kf=.03), S(.93, .08, .05, z=.13, cf=.03)], bevel=.006)
    k.box("frame", (.36, .17, .24), (0, .15, 0), c=.04)
    k.loft("primaryAlt", [S(.18, .38, .28, cf=.08, cb=.07), S(.26, .32, .25, cf=.07, cb=.06)], bevel=.009, seg=3)
    k.loft("primary", [S(-.26, .03, .08, z=.08, cf=.01), S(-.06, .12, .24, z=.08, cf=.04, kf=.03), S(.18, .16, .32, z=.05, cf=.05, kf=.03)], bevel=.009, seg=3)

    def side():
        # intakes slanted beside the keel
        k.loft("frame", [S(.60, .10, .12, x=.225, z=.16, cf=.02), S(.80, .13, .14, x=.255, z=.13, cf=.02)], bevel=.005)
        k.beam("accent", (.155, .56, .245), (.20, .86, .185), (.022, .03), (.022, .03), up=(1, 0, 0), bevel=.004)
        k.beam("accent", (.285, .58, .185), (.335, .86, .12), (.022, .03), (.022, .03), up=(1, 0, 0), bevel=.004)
        for i in range(3):
            k.beam("glow", (.185 + i * .012, .625 + i * .075, .232 - i * .012), (.285 + i * .014, .625 + i * .075, .180 - i * .012), (.010, .02), (.010, .02), bevel=0)
        k.ink(ch, [(.05, .95, 1), (.13, .60, 1), (.05, .42, 1)], (0, 0, -1))
        k.lathe("frame", [(.12, .06), (.20, .085), (.33, .06)], "x", 18, (0, -.05, 0))
        blade(k, "primary", .17, .40, (.27, .22, .09), (-16, 58, 0))
        blade(k, "primaryAlt", .14, .30, (.20, .22, -.14), (-14, 150, 0))
    k.both(side)
    k.export()


def t_arm(side):
    def shoulder(k):
        p = k.loft("primary", [S(-.14, .20, .20, z=.05, cf=.05, cb=.04), S(-.02, .28, .24, z=.06, cf=.07, cb=.06), S(.16, .22, .16, z=.08, cf=.06, cb=.05), S(.34, .06, .05, z=.12, cf=.015, cb=.015)], "x", bevel=.010, seg=3)
        k.beam("accent", (.10, .19, .0), (.34, .145, .0), (.10, .02), (.03, .012), bevel=.004)
        k.ink(p, [(.04, .05, 2), (.10, .3, 2)], (0, 0, -1))

    def forearm(k):
        k.plate("secondary", [(.05, -.04), (-.06, .06), (-.20, .14), (-.12, -.16), (-.04, -.40), (.05, -.30)], .03, "zy", (.10, 0, 0), crown=.88, bevel=.006)
        k.box("glow", (.012, .12, .014), (.118, -.18, .0), c=.003, bevel=0)
    slim_arm("tern", side, {"shoulder": shoulder, "forearm": forearm})


def t_legs():
    def thigh(k):
        t = k.loft("primary", [S(.03, .15, .18, cf=.045, cb=.04), S(-.12, .21, .26, cf=.07, cb=.06, kf=.012), S(-.34, .18, .23, z=.01, cf=.06, cb=.05, kf=.012), S(-.52, .14, .16, z=.02, cf=.04, cb=.04)], bevel=.010, seg=3)
        k.ink(t, [(-.2, -.34, 2), (.2, -.28, 2)], (0, 0, -1))

    def shin(k):
        # calf is an engine pod: intake at the knee, bell behind the heel
        c = k.loft("primary", [S(-.06, .15, .17, cf=.04, cb=.04), S(-.20, .22, .30, z=-.05, cf=.07, cb=.08), S(-.46, .21, .32, z=-.07, cf=.06, cb=.09), S(-.70, .16, .22, z=-.035, cf=.05, cb=.06), S(-.80, .13, .16, z=0, cf=.04, cb=.04)], bevel=.010, seg=3)
        k.loft("secondary", [S(.17, .03, .03, z=.09, cf=.01), S(.02, .12, .09, z=.11, cf=.04, kf=.025), S(-.20, .10, .08, z=.115, cf=.035, kf=.025), S(-.46, .03, .04, z=.10, cf=.01)], bevel=.007, seg=3)
        k.nozzle(.082, .20, (0, -.62, -.20), (-28, 0, 0), mat="primaryAlt")
        k.beam("accent", (.112, -.18, -.06), (.108, -.52, -.09), (.05, .016), (.03, .012), up=(1, 0, 0), bevel=.003)
        k.ink(c, [(2, -.40, -.3), (2, -.46, .2)], (-1, 0, 0))

    def foot(k, B):
        f = F(B)
        k.loft("primary", [f(.42, .04, .04, 0, .01, .012), f(.28, .12, .09), f(.08, .17, .15), f(-.08, .14, .16)], "z", bevel=.009, seg=3)
        k.loft("secondary", [f(-.06, .10, .12), f(-.24, .03, .05, 0, .008, .01)], "z", bevel=.006)
        k.box("frame", (.13, .03, .30), (0, B + .015, .10), c=.04)
    slim_legs("tern", {"thigh": thigh, "shin": shin, "foot": foot})


def t_backpack():
    k = Kit("tern_backpack")
    k.loft("frame", [S(-.26, .20, .14, z=-.08, cf=.03, cb=.04), S(-.05, .32, .20, z=-.10, cf=.03, cb=.06), S(.30, .26, .17, z=-.09, cf=.03, cb=.05)], bevel=.010, seg=3)
    for s in (1, -1):
        k.nozzle(.07, .20, (s * .11, -.30, -.12), (12, 0, 0), mat="primaryAlt")
    k.joint("xf_nose", (0, .30, -.20))  # folded: hangs down the back; open: turns over the head
    k.cyl("frame", .05, .22, "x", n=18)
    n = k.loft("primary", [S(.04, .16, .10, z=-.05, cf=.03, cb=.04), S(-.16, .26, .17, z=-.07, cf=.05, cb=.07), S(-.55, .20, .15, z=-.07, cf=.05, cb=.06), S(-.90, .09, .08, z=-.05, cf=.025, cb=.03), S(-1.14, .015, .02, z=-.035, cf=.004, cb=.004)], bevel=.010, seg=3)
    k.loft("secondary", [S(-.10, .07, .05, z=-.145, cf=.015, cb=.02), S(-.55, .06, .05, z=-.135, cf=.015, cb=.02), S(-.88, .02, .03, z=-.085, cf=.005, cb=.008)], bevel=.005)
    k.box("glow", (.018, .22, .02), (0, -.40, -.165), c=.004, bevel=.002)
    k.ink(n, [(-.2, -.62, -1), (.2, -.62, -1)], (0, 0, 1))
    for side, nm in ((1, "L"), (-1, "R")):
        k.s = side
        k.joint(f"xf_wing{nm}", (side * .20, .18, -.12), rot=(0, 0, side * 14))
        k.cyl("frame", .065, .12, "z", n=22)
        k.cyl("accent", .036, .14, "z", n=16)
        w = k.plate("primary", [(-.09, .04), (.10, .03), (.21, -.40), (.16, -1.0), (.05, -1.42), (-.03, -1.0), (-.10, -.45)], .045, pos=(.02, 0, -.02), crown=.90, bevel=.008, seg=3)
        k.plate("accent", [(.165, -.94), (.05, -1.45), (.0, -1.18), (.09, -.96)], .052, pos=(.02, 0, -.02), bevel=.005)
        k.plate("primaryAlt", [(.0, -.06), (.09, -.10), (.13, -.46), (.02, -.58)], .062, pos=(.02, 0, -.02), bevel=.006)
        k.ink(w, [(-.2, -.66, 1), (.3, -.62, 1)], (0, 0, -1))
        k.ink(w, [(-.2, -.66, -1), (.3, -.62, -1)], (0, 0, 1))
    k.s = 1
    k.export()


def t_rweapon():
    """Long needle rail with an open spine."""
    k = Kit("tern_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=(53, 0, -8), scale=1.12)
    k.box("frame", (.04, .14, .06), (0, .0, 0), c=.01)
    k.loft("primary", [S(-.34, .05, .10, z=.12, cf=.015, cb=.015), S(-.05, .09, .15, z=.12, cf=.025, cb=.025), S(.30, .08, .13, z=.12, cf=.025, cb=.025), S(.46, .05, .08, z=.12, cf=.015, cb=.015)], "z", bevel=.007, seg=3)
    for y in (.085, .155):
        k.beam("secondary", (0, y, .40), (0, .12 + (y - .12) * .5, 1.50), (.035, .025), (.018, .014), bevel=.003)
    for i in range(6):
        k.box("glow" if i % 2 else "frame", (.018, .05 - i * .004, .03), (0, .12, .52 + i * .15), c=.003, bevel=0)
    k.box("accent", (.10, .02, .18), (0, .205, .05), c=.006)
    k.export()


def t_lweapon():
    """Forearm feather knives."""
    k = Kit("tern_leftWeapon")
    k.box("frame", (.05, .22, .11), (.0, .02, 0), c=.012)
    for i, z in enumerate((-.05, .0, .05)):
        k.plate("primary" if i != 1 else "secondary", [(z - .035, .14), (z + .035, .14), (z * 2.2 + .035, -.40), (z * 3.4, -.74 - .08 * (i == 1)), (z * 2.2 - .02, -.40)], .022, "zy", (.035 + .012 * (i == 1), 0, 0), bevel=.004)
        k.beam("glow", (.05 + .012 * (i == 1), -.10, z * 1.5), (.05 + .012 * (i == 1), -.44, z * 2.4), (.008, .008), (.006, .006), up=(1, 0, 0), bevel=0)
    k.export()


# ------------------------------------------------------------------ HO-03 Heron


def h_head():
    """Masked wader: smooth cowl, two round eyes low beside a short bill, long nape plume."""
    k = Kit("heron_head")
    k.lathe("frame", [(-.06, .078), (0, .07), (.12, .064)], n=18)
    h = k.loft("primary", [E(.05, .21, .26, z=-.01, p=2.2), E(.14, .28, .34, z=0, p=2.2), E(.24, .27, .34, z=0, p=2.2), E(.32, .19, .24, z=-.02, p=2.1), E(.355, .09, .12, z=-.04)], bevel=.005)
    k.loft("accent", [S(.10, .15, .10, z=.13, cf=.03, cb=.03), S(.20, .11, .08, z=.145, cf=.025, cb=.025), S(.30, .045, .045, z=.115, cf=.012, cb=.012), S(.36, .012, .016, z=.09, cf=.002, cb=.002)], "z", bevel=.006, seg=3)

    def side():
        k.lathe("secondary", [(.0, .03), (.0, .056), (.035, .050), (.035, .034), (.01, .03)], "z", 24, (.082, .195, .125), (0, 32, 0), bevel=.003)
        k.cyl("glow", .032, .03, "z", (.085, .195, .137), (0, 32, 0), n=20, bevel=.002)
        k.beam("primary", (.015, .262, .172), (.15, .232, .075), (.05, .03), (.03, .02), bevel=.005)
        for i in range(3):  # nape plume
            k.beam("gold" if i % 2 == 0 else "accent", (.03 + i * .022, .30 - i * .03, -.12), (.05 + i * .06, .34 - i * .085, -.50 + i * .07), (.035, .016), (.008, .006), bevel=.003)
        k.ink(h, [(.05, 1, -.3), (.05, 1, .1)], (0, -1, 0))
    k.both(side)
    k.export()


def h_torso():
    k = Kit("heron_torso")
    k.lathe("frame", [(.06, .12), (.17, .12), (.17, .14), (.23, .14), (.23, .11), (.30, .11), (.30, .135), (.38, .135), (.6, .13)], n=22)
    k.box("frame", (.56, .24, .30), (0, .78, -.03), c=.04)
    k.cyl("frame", .10, .84, "x", (0, .78, .02), n=20)
    # rounded breast with overlapping down plates
    k.loft("primary", [E(.44, .30, .26, z=.01, p=2.3), E(.56, .52, .42, z=.045, p=2.3), E(.74, .68, .48, z=.05, p=2.3), E(.90, .62, .36, z=.0, p=2.4), E(.98, .42, .24, z=-.02, p=2.4)], bevel=.007)
    for r, (y, z, n, w) in enumerate(((.93, .175, 3, .15), (.80, .262, 4, .155), (.68, .268, 3, .15), (.57, .215, 2, .13))):
        for i in range(n):
            u = i - (n - 1) / 2
            blade(k, "gold" if r % 2 else "primaryAlt", w, .19, (u * .135, y, z - abs(u) ** 2 * .035), (-14 + r * 9, u * 24, 0), .03)
    k.lathe("accent", [(-.02, .05), (.0, .075), (.03, .06), (.03, .03)], "z", 6, (0, .50, .23), (14, 0, 0), bevel=.005)
    k.cyl("glow", .03, .02, "z", (0, .507, .265), (14, 0, 0), n=6, bevel=0)
    k.box("frame", (.38, .17, .25), (0, .15, 0), c=.04)
    k.lathe("accent", [(.17, .16), (.18, .20), (.25, .19), (.26, .15)], n=24, bevel=.006)
    blade(k, "primary", .15, .42, (0, .20, .155), (-8, 0, 0), .04)

    def side():
        for i, (x, z, ry, h) in enumerate(((.12, .16, 22, .36), (.20, .10, 55, .40), (.235, .0, 90, .42), (.20, -.10, 125, .40))):
            blade(k, "gold" if i % 2 else "primary", .15, h, (x, .20, z), (-16, ry, 0), .03)
        k.lathe("frame", [(.12, .06), (.20, .085), (.33, .06)], "x", 18, (0, -.05, 0))
    k.both(side)
    # tail fan: folded down behind the hips, raised in flight
    k.joint("xf_tail", (0, .22, -.17))
    k.cyl("frame", .05, .20, "x", n=18)
    for i in range(5):
        u = i - 2
        blade(k, "primary" if i % 2 == 0 else "gold", .12, .78 - abs(u) * .09, (u * .045, 0, -.03 - .012 * (i % 2)), (10, 0, u * 7), .022)
    k.export()


def h_arm(side):
    def shoulder(k):
        k.lathe("accent", [(-.17, .05), (-.17, .10), (-.13, .10), (-.13, .05)], "x", 20)
        for i in range(4):
            blade(k, "gold" if i % 2 else "primary", .30 - i * .03, .30, (.05 + i * .045, .20 - i * .055, 0), (-20 - i * 5, 90, 0), .035)
        k.lathe("primary", [(-.10, .05), (-.06, .145), (.04, .15), (.09, .10), (.10, .04)], "x", 22, (0, .02, 0), bevel=.006)

    def forearm(k):
        for i in range(3):
            blade(k, "gold" if i % 2 else "primary", .13, .22, (.085 + i * .008, -.10 - i * .10, -.02), (-14, 90, 0), .02)
    slim_arm("heron", side, {"shoulder": shoulder, "forearm": forearm})


def h_legs():
    def thigh(k):
        k.loft("primary", [E(.04, .16, .18, p=2.3), E(-.10, .23, .27, p=2.3), E(-.28, .22, .26, z=.005, p=2.3), E(-.48, .13, .15, z=.01, p=2.3)], bevel=.006)
        for i in range(3):
            blade(k, "gold" if i % 2 else "primaryAlt", .15, .20, (.085 - i * .008, .0 - i * .12, .02), (-10, 82, 0), .022)

    def shin(k):
        # long bare wader shank with a ringed joint
        k.loft("primary", [S(.10, .06, .05, z=.08, cf=.02), S(-.02, .14, .12, z=.09, cf=.05, kf=.015), S(-.16, .06, .06, z=.085, cf=.02)], bevel=.008, seg=3)
        k.loft("accent", [S(-.08, .12, .13, cf=.035, cb=.035), S(-.30, .13, .15, cf=.04, cb=.04), S(-.62, .10, .11, cf=.03, cb=.03), S(-.80, .12, .13, cf=.035, cb=.035)], bevel=.008, seg=3)
        for i in range(5):
            k.loft("gold", [S(-.22 - i * .11, .07, .04, z=.065, cf=.02), S(-.29 - i * .11, .085, .05, z=.068, cf=.025)], bevel=.004)
        k.beam("gold", (0, -.10, -.09), (0, -.46, -.15), (.04, .06), (.01, .02), up=(1, 0, 0), bevel=.004)

    def foot(k, B):
        f = F(B)
        k.loft("accent", [f(.08, .14, .14), f(-.04, .15, .17), f(-.12, .10, .12)], "z", bevel=.009, seg=3)
        for a in (-26, 0, 26):  # three long toes
            t = math.radians(a)
            d = Vector((math.sin(t), 0, math.cos(t)))
            p = lambda r, y: (d.x * r, B + y, .02 + d.z * r)
            k.beam("accent", p(.03, .09), p(.24, .06), (.08, .10), (.06, .075), bevel=.006)
            k.beam("gold", p(.23, .055), p(.40, .025), (.055, .06), (.012, .02), bevel=.004)
        k.beam("gold", (0, B + .08, -.08), (0, B + .025, -.30), (.055, .07), (.012, .02), bevel=.004)
        k.box("frame", (.10, .03, .16), (0, B + .015, .0), c=.03)
    slim_legs("heron", {"thigh": thigh, "shin": shin, "foot": foot})


def h_backpack():
    k = Kit("heron_backpack")
    k.loft("frame", [E(-.24, .22, .16, z=-.08, p=2.6), E(-.05, .36, .24, z=-.10, p=2.6), E(.22, .34, .22, z=-.10, p=2.6), E(.32, .20, .14, z=-.08, p=2.6)], bevel=.006)
    k.nozzle(.085, .20, (0, -.28, -.15), (18, 0, 0), mat="accent")
    # folded S-neck with the bird's head: open, it turns over the pilot head and points ahead
    k.joint("xf_nose", (0, .28, -.20))
    k.cyl("frame", .055, .20, "x", n=18)
    pts = [(0, 0, -.02), (0, -.20, -.09), (0, -.40, -.10), (0, -.58, -.06)]
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        k.beam("primary" if i % 2 == 0 else "gold", a, b, (.17 - i * .025, .13 - i * .015), (.15 - i * .025, .115 - i * .015), up=(1, 0, 0), c=.35, bevel=.007)
    k.loft("primary", [S(-.54, .10, .11, z=-.05, cf=.03, cb=.03), S(-.64, .14, .15, z=-.06, cf=.045, cb=.045), S(-.74, .10, .11, z=-.055, cf=.03, cb=.03)], bevel=.007, seg=3)
    k.loft("accent", [S(-.72, .07, .08, z=-.05, cf=.02, cb=.02), S(-.92, .035, .04, z=-.045, cf=.01, cb=.01), S(-1.16, .008, .01, z=-.035, cf=.002, cb=.002)], bevel=.004)
    for s in (1, -1):
        k.cyl("glow", .018, .02, "x", (s * .068, -.65, -.06), n=14, bevel=0)
        k.beam("gold", (s * .03, -.60, -.13), (s * .05, -.28, -.24), (.03, .012), (.006, .004), up=(1, 0, 0), bevel=.002)
    # wings: arm + hand joint, long feathers. Folded they hang like a cloak
    for side, nm in ((1, "L"), (-1, "R")):
        k.s = side
        k.joint(f"xf_wing{nm}", (side * .19, .20, -.14), rot=(0, 0, side * 16))
        k.lathe("accent", [(-.07, .04), (-.07, .075), (.07, .075), (.07, .04)], "z", 20, bevel=.005)
        k.beam("primary", (0, 0, 0), (.10, -.52, 0), (.13, .08), (.10, .07), up=(0, 0, 1), bevel=.008)
        for i in range(5):
            u = i / 4
            blade(k, "gold" if i % 2 else "primary", .15, .62 + u * .16, (.02 + u * .07, -.08 - u * .36, -.035 - .012 * (i % 2)), (0, 0, -20 + u * 14), .02)
        k.joint(f"xf_tip{nm}", (side * .10, -.52, 0), f"xf_wing{nm}")
        k.cyl("accent", .05, .11, "z", n=18)
        k.beam("primary", (0, 0, 0), (-.02, -.46, 0), (.10, .07), (.05, .05), up=(0, 0, 1), bevel=.007)
        for i in range(5):
            u = i / 4
            blade(k, "primary" if i % 2 else "gold", .13, .74 + u * .10, (-.0 - u * .01, -.04 - u * .36, -.03 - .012 * (i % 2)), (0, 0, -10 + u * 16), .018)
    k.s = 1
    k.export()


def h_rweapon():
    """Reed spear: leaf blade and a counterweight ring."""
    k = Kit("heron_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=(62, 0, -10))
    k.lathe("accent", [(-.74, .018), (-.70, .024), (1.02, .024), (1.04, .018)], "z", 14, bevel=.003)
    for z in (-.10, .10, .34, .62):
        k.lathe("gold", [(z, .022), (z + .005, .034), (z + .04, .034), (z + .045, .022)], "z", 14, bevel=.002)
    leaf = [(1.00, .02), (1.12, .085), (1.30, .095), (1.66, 0), (1.30, -.095), (1.12, -.085), (1.00, -.02)]
    k.plate("primary", leaf, .030, "zy", crown=.80, bevel=.004)
    k.plate("glow", [(1.10, .012), (1.42, .010), (1.56, 0), (1.42, -.010), (1.10, -.012)], .038, "zy", bevel=.002)
    k.lathe("gold", [(-.02, .075), (-.02, .10), (.02, .10), (.02, .075), (-.018, .075)], "x", 24, (0, 0, -.83), bevel=.004)
    k.export()


def h_lweapon():
    """Lantern dart launcher."""
    k = Kit("heron_leftWeapon")
    k.box("frame", (.05, .20, .10), (0, .02, 0), c=.012)
    k.lathe("primary", [(.20, .03), (.14, .085), (-.16, .085), (-.22, .05)], "y", 6, (.075, 0, 0), bevel=.007)
    k.lathe("gold", [(.05, .085), (.05, .105), (-.05, .105), (-.05, .085)], "y", 6, (.075, 0, 0), bevel=.004)
    for i in range(6):
        a = math.radians(i * 60)
        k.cyl("accent", .014, .10, pos=(.075 + math.sin(a) * .048, -.24, math.cos(a) * .048), n=10, bevel=0)
    k.cyl("glow", .022, .04, pos=(.075, -.225, 0), n=12, bevel=0)
    k.export()
