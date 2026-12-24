"""DK-07 Stevedore: dockyard crane mech. Original design. Shin treads meet the ground when it kneels (crawler form)."""
from mechkit import *


def head():
    """Operator cab: slanted windscreen behind a roll cage, twin work lamps on the roof."""
    k = Kit("stevedore_head")
    k.lathe("frame", [(-.08, .13), (0, .13), (0, .11), (.05, .11)], n=8)
    h = k.loft("primary", [S(.03, .36, .32, z=-.02, cf=.04, cb=.06), S(.12, .40, .38, z=.0, cf=.04, cb=.07), S(.30, .36, .28, z=-.04, cf=.04, cb=.07), S(.35, .30, .22, z=-.05, cf=.03, cb=.05)], bevel=.009, seg=3, cuts=[((0, .215, .17), (.29, .15, .14), (-24, 0, 0))])
    k.box("glow", (.27, .026, .02), (0, .17, .125), (-24, 0, 0), c=.004, bevel=.002)
    k.box("frame", (.28, .14, .02), (0, .215, .098), (-24, 0, 0), c=.004)
    for x in (-.10, 0, .10):
        k.beam("secondary", (x, .115, .215), (x, .325, .115), (.018, .018), (.018, .018), c=.2, bevel=.002)
    k.beam("secondary", (-.17, .215, .168), (.17, .215, .168), (.018, .018), (.018, .018), c=.2, bevel=.002)
    k.box("accent", (.34, .045, .06), (0, .08, .185), c=.012)
    for x in (-.105, .105):
        k.lathe("frame", [(-.05, .025), (-.04, .046), (.04, .052), (.04, .042), (.03, .01)], "z", 16, (x, .395, .04), bevel=.003)
        k.cyl("glow", .036, .012, "z", (x, .395, .078), n=16, bevel=0)
    k.box("frame", (.28, .02, .04), (0, .355, .02), c=.004)
    k.cyl("frame", .007, .26, pos=(.15, .46, -.10), n=8, bevel=0)
    k.ink(h, [(1, .14, -.2), (1, .14, .2)], (-1, 0, 0))
    k.export()


def torso():
    k = Kit("stevedore_torso")
    k.lathe("frame", [(.02, .22), (.12, .22), (.12, .26), (.20, .26), (.20, .21), (.28, .21), (.28, .25), (.36, .25), (.36, .2), (.6, .2)], n=26)
    k.cyl("frame", .13, 1.0, "x", (0, .77, .0), n=22)
    # container-box chest with corrugated sides
    b = k.loft("primary", [S(.38, .66, .50, z=.02, cf=.04, cb=.05), S(.46, .78, .60, z=.03, cf=.04, cb=.05), S(.90, .78, .56, z=.01, cf=.04, cb=.05), S(.97, .66, .44, z=-.02, cf=.04, cb=.05)], bevel=.012, seg=3)
    for i in range(7):
        k.box("primaryAlt", (.040, .30, .03), (-.27 + i * .09, .70, .325), c=.008, bevel=.003)
    for y in (.525, .875):
        k.box("secondary", (.72, .045, .04), (0, y, .325), c=.006)
    k.box("accent", (.17, .11, .05), (.20, .70, .338), c=.01)
    k.box("glow", (.05, .03, .02), (.20, .72, .366), bevel=0)
    k.loft("primary", [S(-.04, .54, .40, cf=.06, cb=.06), S(.10, .60, .46, cf=.06, cb=.06)], bevel=.012, seg=3)
    k.hazard(k.box("secondary", (.50, .08, .04), (0, .05, .235), c=.008), (0, .05, 1), (0, 0, -1), .46, .07, 7)
    k.box("frame", (.20, .26, .30), (0, -.13, .02), c=.03)

    def side():
        for y, z in ((.44, .26), (.44, -.22), (.90, .24), (.90, -.22)):  # container corner castings
            k.box("frame", (.09, .09, .09), (.365, y, z), c=.012)
        for i in range(4):
            k.beam("primaryAlt", (.395, .52, -.14 + i * .09), (.395, .84, -.14 + i * .09), (.03, .04), (.03, .04), up=(1, 0, 0), bevel=.003)
        k.lathe("frame", [(.12, .08), (.24, .11), (.34, .08)], "x", 18, (0, -.05, 0))
        k.plate("primary", [(-.16, .12), (.16, .12), (.16, -.16), (-.16, -.16)], .05, "zy", warp=lambda p: (p.x + .40 + (.12 - p.y) * .22, p.y, p.z), bevel=.010, seg=3)
        k.beam("secondary", (.20, .10, .20), (.24, .40, .17), (.045, .045), (.045, .045), c=.4)
    k.both(side)
    k.export()


def arm(side):
    k = Kit(f"stevedore_{'left' if side > 0 else 'right'}Arm")
    k.s = side
    k.cyl("frame", .10, .34, "x", (0, 0, 0), n=20)
    # winch drum shoulder with wound cable
    k.lathe("primary", [(-.10, .10), (-.10, .24), (-.05, .24), (-.05, .17), (.17, .17), (.17, .24), (.22, .24), (.22, .10)], "x", 28, (.08, .03, 0), bevel=.007)
    for i in range(5):
        k.lathe("frame", [(-.018, .16), (-.018, .186), (.018, .186), (.018, .16)], "x", 28, (.06 + i * .04, .03, 0), bevel=.006)
    k.cyl("accent", .075, .04, "x", (.31, .03, 0), n=6, bevel=.006)
    k.cyl("frame", .075, .38, pos=(.05, -.22, 0), n=16)
    k.loft("primaryAlt", [S(-.20, .17, .19, x=.05, cf=.03, cb=.03), S(-.34, .19, .21, x=.05, cf=.03, cb=.03)], bevel=.009, seg=3)
    k.joint("elbow_pivot", (side * .05, -.42, 0))
    k.cyl("frame", .09, .23, "x", n=22)
    k.cyl("accent", .055, .26, "x", n=6)
    f = k.loft("primary", [S(-.06, .24, .24, cf=.03, cb=.03), S(-.40, .28, .28, cf=.03, cb=.03), S(-.45, .22, .22, cf=.03, cb=.03)], bevel=.012, seg=3)
    for i in range(3):
        k.box("primaryAlt", (.03, .26, .04), (.14, -.24, -.07 + i * .07), c=.008, bevel=.003)
    k.cyl("secondary", .024, .34, pos=(0, -.22, .165), n=12)
    k.box("secondary", (.30, .04, .30), (0, -.42, 0), c=.02)
    k.joint("hand_mesh", (0, -.54, 0), "elbow_pivot", scale=1.15)
    k.cyl("frame", .055, .10, pos=(0, .02, 0), n=16)
    k.box("primaryAlt", (.13, .07, .15), (0, -.02, 0), c=.015)
    for x, zs in ((.05, (-.045, .045)), (-.05, (0,))):  # three-finger gripper
        for z in zs:
            k.beam("frame", (x, -.04, z), (x * 1.5, -.11, z), (.035, .045), (.032, .04), up=(0, 0, 1))
            k.beam("secondary", (x * 1.5, -.10, z), (x * .5, -.16, z), (.032, .04), (.022, .03), up=(0, 0, 1))
    k.joint("hand_socket", (side * -.005, -.62, 0), "elbow_pivot")
    k.joint("forearm_socket", (side * .17, -.24, 0), "elbow_pivot")
    k.export()


def tread(k, z0):
    """Track unit along Y on the shin front. Its outer face (+Z) is the ground side when kneeling."""
    r, y0, y1 = .115, .02, -.70
    n = 9
    top = [(z0 + math.cos(math.radians(a)) * r, y0 + math.sin(math.radians(a)) * r) for a in [i * 180 / n for i in range(n + 1)]]
    bot = [(z0 - math.cos(math.radians(a)) * r, y1 - math.sin(math.radians(a)) * r) for a in [i * 180 / n for i in range(n + 1)]]
    k.plate("frame", top + bot, .20, "zy", bevel=.008)
    for i in range(11):
        y = y0 - i * (y0 - y1) / 10
        k.box("primaryAlt", (.22, .036, .03), (0, y, z0 + r + .004), c=.004, bevel=.002)
        k.box("primaryAlt", (.22, .036, .03), (0, y, z0 - r - .004), c=.004, bevel=.002)
    for y in (y0, y1):
        for a in (30, 90, 150):
            t = math.radians(a if y == y0 else -a)
            k.box("primaryAlt", (.22, .036, .03), (0, y + math.sin(t) * r, z0 + math.cos(t) * r), (-math.degrees(t), 0, 0), c=.004, bevel=.002)
    for i in range(4):
        k.cyl("secondary", .058, .235, "x", (0, y0 - i * (y0 - y1) / 3, z0), n=16)
        k.cyl("accent", .024, .25, "x", (0, y0 - i * (y0 - y1) / 3, z0), n=6, bevel=.002)


def legs():
    k = Kit("stevedore_legs")
    for side, nm in ((1, "left"), (-1, "right")):
        k.s = side
        k.joint(f"{nm}_hip", (side * .29, 0, 0))
        k.lathe("frame", [(-.13, .08), (-.13, .12), (.13, .12), (.13, .08)], "x", 22)
        k.loft("frame", [S(-.05, .15, .16), S(-.56, .14, .15)])
        t = k.loft("primary", [S(.06, .24, .26, cf=.03, cb=.04), S(-.06, .29, .33, cf=.03, cb=.05), S(-.38, .27, .30, cf=.03, cb=.05), S(-.45, .22, .24, cf=.03, cb=.04)], bevel=.012, seg=3)
        for i in range(3):
            k.box("primaryAlt", (.03, .26, .045), (.142, -.21, -.08 + i * .08), c=.008, bevel=.003)
        k.joint(f"{nm}_knee", (0, -.56, 0), f"{nm}_hip")
        k.cyl("frame", .095, .28, "x", n=24)
        k.cyl("accent", .058, .31, "x", n=6)
        k.loft("frame", [S(.02, .15, .15), S(-.86, .13, .14)])
        k.loft("primary", [S(-.10, .26, .24, z=-.07, cf=.03, cb=.06), S(-.30, .30, .30, z=-.09, cf=.03, cb=.08), S(-.70, .28, .26, z=-.07, cf=.03, cb=.06), S(-.80, .22, .20, z=-.05, cf=.03, cb=.05)], bevel=.012, seg=3)
        for s in (.14, -.14):
            k.beam("secondary", (s, -.10, .02), (s, -.10, .16), (.025, .06), (.025, .05))
            k.beam("secondary", (s, -.60, .02), (s, -.60, .16), (.025, .06), (.025, .05))
        tread(k, .175)
        k.joint(f"{nm}_ankle", (0, -.94, 0), f"{nm}_knee")
        k.cyl("frame", .08, .22, "x", (0, .02, 0), n=20)
        k.cyl("frame", .07, .2, pos=(0, -.10, 0), n=14)
        B = -.31
        F = lambda t, w, h: S(t, w, h, z=B + .02 + h / 2, cf=(.025, .03), cb=.008)
        k.loft("primary", [F(.36, .34, .07), F(.28, .38, .13), F(-.02, .38, .20), F(-.24, .34, .13), F(-.30, .30, .07)], "z", bevel=.012, seg=3)
        k.hazard(k.box("secondary", (.36, .07, .05), (0, B + .07, .345), c=.008), (0, B + .07, 1), (0, 0, -1), .32, .06, 5)
        k.box("frame", (.40, .03, .66), (0, B + .015, .03), c=.03)
    k.export()


def backpack():
    k = Kit("stevedore_backpack")
    b = k.loft("primary", [S(-.32, .56, .26, z=-.13, cf=.04, cb=.05), S(-.24, .64, .34, z=-.17, cf=.04, cb=.05), S(.16, .64, .34, z=-.17, cf=.04, cb=.05), S(.22, .56, .26, z=-.13, cf=.04, cb=.05)], bevel=.012, seg=3)
    k.vent(.30, .22, (-.10, -.05, -.35), (0, 180, 0), n=5, rim="secondary", slat="frame", depth=.05, t=.018)
    k.box("accent", (.12, .22, .04), (.20, -.05, -.345), c=.008)
    for s in (1, -1):
        k.nozzle(.085, .18, (s * .18, -.36, -.20), (24, 0, 0), mat="frame")
    # crane boom over the left shoulder: folded upright, swings ahead in crawler form
    k.cyl("secondary", .15, .10, pos=(.20, .27, -.17), n=20, bevel=.008)
    k.joint("xf_boom", (.20, .36, -.17), rot=(-14, 0, 0))
    k.cyl("frame", .075, .24, "x", n=20)
    k.cyl("accent", .045, .27, "x", n=6)
    L = 1.35
    for x in (-.065, .065):  # lattice boom
        for z in (-.065, .065):
            k.beam("primary", (x, 0, z), (x * .55, L, z * .55), (.028, .028), (.022, .022), up=(1, 0, 0), c=.25, bevel=.003)
    for i in range(7):
        a, c = i / 7, (i + 1) / 7
        wa, wc = .065 * (1 - .45 * a), .065 * (1 - .45 * c)
        s = 1 if i % 2 else -1
        for z in (-1, 1):
            k.beam("secondary", (s * wa, L * a, z * wa), (-s * wc, L * c, z * wc), (.014, .014), (.014, .014), up=(0, 0, 1), bevel=0)
        for x in (-1, 1):
            k.beam("secondary", (x * wa, L * a, s * wa), (x * wc, L * c, -s * wc), (.014, .014), (.014, .014), up=(1, 0, 0), bevel=0)
    k.box("frame", (.11, .12, .12), (0, L, 0), c=.015)
    k.lathe("accent", [(-.02, .03), (-.02, .075), (.02, .075), (.02, .03)], "x", 20, (0, L + .06, .03), bevel=.004)
    k.joint("xf_hook", (0, L + .04, .10), "xf_boom")
    k.cyl("frame", .010, .30, pos=(0, -.15, 0), n=8, bevel=0)
    k.box("accent", (.07, .10, .06), (0, -.33, 0), c=.012)
    for a, c in ((-90, -30), (-30, 40), (40, 110)):
        P = lambda d: (0, -.44 - math.cos(math.radians(d + 0)) * .065, math.sin(math.radians(d)) * .065)
        k.beam("secondary", P(a), P(c), (.03, .03), (.028, .028), up=(1, 0, 0), bevel=.004)
    k.export()


def rweapon():
    """Bolt hammer: long haft, square head with a captive ram."""
    k = Kit("stevedore_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=(58, 0, -10))
    k.lathe("frame", [(-.40, .026), (1.05, .026)], "z", 14, bevel=.004)
    for z in (-.38, -.12, .12, .5):
        k.lathe("accent", [(z, .026), (z, .038), (z + .05, .038), (z + .05, .026)], "z", 8, bevel=.003)
    h = k.loft("primary", [S(-.30, .19, .19, z=1.08, cf=.03, cb=.03), S(.16, .22, .22, z=1.08, cf=.03, cb=.03)], bevel=.010, seg=3)
    k.cyl("frame", .075, .16, pos=(0, -.36, 1.08), n=18)
    k.box("secondary", (.25, .08, .25), (0, -.45, 1.08), c=.03, bevel=.010)
    k.nozzle(.075, .16, (0, .22, 1.08), (180, 0, 0), mat="secondary")
    k.hazard(h, (1, -.06, 1.08), (-1, 0, 0), .20, .18, 3)
    k.export()


def lweapon():
    """Hatch-door shield."""
    k = Kit("stevedore_leftWeapon")
    p = k.plate("primary", [(-.30, .48), (.30, .48), (.34, .42), (.34, -.62), (.30, -.68), (-.30, -.68), (-.34, -.62), (-.34, .42)], .06, "zy", (.10, 0, 0), bevel=.010, seg=3)
    for i in range(6):
        k.box("primaryAlt", (.03, .92, .05), (.142, -.10, -.225 + i * .09), c=.008, bevel=.003)
    for y in (.38, -.58):
        k.box("secondary", (.04, .06, .60), (.145, y, 0), c=.008)
    k.lathe("accent", [(-.018, .09), (-.018, .125), (.018, .125), (.018, .09), (-.016, .09)], "x", 24, (.185, -.10, 0), bevel=.005)
    for a in (0, 60, 120):
        k.box("accent", (.02, .20, .022), (.185, -.10, 0), (a, 0, 0), c=.004, bevel=.002)
    for y in (.30, -.50):
        for z in (.33, -.33):
            k.box("frame", (.08, .12, .05), (.10, y, z), c=.01)
    k.box("frame", (.09, .26, .16), (.03, .0, 0), c=.015)
    k.export()


PARTS = {"head": head, "torso": torso, "leftArm": lambda: arm(1), "rightArm": lambda: arm(-1), "legs": legs, "backpack": backpack, "rightWeapon": rweapon, "leftWeapon": lweapon}
