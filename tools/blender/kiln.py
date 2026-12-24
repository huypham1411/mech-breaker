"""GR-12 Kiln: walking blast furnace. Original heavy-industry design."""
from mechkit import *


def rivets(k, pts, axis="z", r=.014):
    for p in pts:
        k.cyl("secondary", r, .018, axis, p, n=8, bevel=0)


def head():
    k = Kit("kiln_head")
    k.lathe("frame", [(-.10, .13), (0, .12), (0, .10), (.05, .10)], n=20)
    # foundry hood: wedge that leans forward over a single slot
    h = k.loft("primary", [S(.0, .30, .34, z=.03, cf=.06, cb=.07), S(.10, .36, .42, z=.05, cf=.07, cb=.09), S(.22, .33, .40, z=.05, cf=.08, cb=.10), S(.30, .20, .26, z=.0, cf=.05, cb=.07)], bevel=.011, seg=3, cuts=[((0, .135, .25), (.27, .055, .16))])
    k.box("frame", (.28, .08, .10), (0, .135, .14), c=.01)
    k.box("glow", (.075, .034, .03), (.055, .135, .20), c=.006, bevel=.003)
    k.box("glow", (.024, .024, .03), (-.03, .135, .20), c=.004, bevel=.002)
    k.box("glow", (.024, .024, .03), (-.075, .135, .20), c=.004, bevel=.002)
    k.loft("secondary", [S(-.05, .22, .12, z=.20, cf=(.06, .05)), S(.085, .30, .12, z=.225, cf=(.07, .05))], bevel=.009, seg=3)
    for i in range(5):
        k.box("frame", (.016, .075, .02), (-.08 + i * .04, .02, .272), (-10, 0, 0), c=.003, bevel=0)
    for s in (1, -1):
        k.lathe("frame", [(-.03, .05), (.0, .07), (.05, .07), (.05, .045)], "x", 16, (s * .17, .08, -.02), (0, 0 if s > 0 else 180, 0))
        k.beam("primaryAlt", (s * .15, .25, .16), (s * .15, .27, -.14), (.03, .05), (.03, .04), bevel=.005)
    k.ink(h, [(-.3, .19, 1), (.3, .19, 1)], (0, 0, -1), .006)
    k.export()


def torso():
    k = Kit("kiln_torso")
    k.lathe("frame", [(.06, .19), (.16, .19), (.16, .225), (.23, .225), (.23, .18), (.30, .18), (.30, .22), (.40, .22)], n=24)
    k.cyl("frame", .13, 1.06, "x", (0, .77, .0), n=22)
    # furnace drum lying front to back
    k.lathe("primary", [(-.34, .24), (-.30, .33), (-.10, .40), (.22, .40), (.30, .36), (.34, .33), (.34, .25), (.22, .25)], "z", 24, (0, .68, .04), bevel=.012, seg=3)
    for z in (-.12, .06, .22):
        k.lathe("secondary", [(-.022, .385), (-.022, .418), (.022, .418), (.022, .385)], "z", 24, (0, .68, .04 + z), bevel=.004)
    # barred mouth
    k.cyl("glow", .235, .03, "z", (0, .68, .27), n=28)
    for i in range(5):
        x = -.16 + i * .08
        hh = 2 * math.sqrt(max(.01, .25 ** 2 - x * x))
        k.box("frame", (.030, hh, .04), (x, .68, .345), c=.006, bevel=.003)
    k.box("frame", (.50, .035, .045), (0, .68, .35), c=.006)
    k.lathe("primaryAlt", [(-.13, .24), (-.13, .30), (-.03, .325), (.035, .30), (.035, .245), (-.125, .245)], "z", 24, (0, .68, .39), bevel=.006)
    rivets(k, [(math.sin(a) * .285, .68 + math.cos(a) * .285, .43) for a in [math.radians(i * 30 + 15) for i in range(12)]])
    # pelvis cradle
    k.loft("primaryAlt", [S(-.02, .50, .40, cf=.10, cb=.10), S(.12, .62, .50, cf=.12, cb=.12), S(.20, .54, .44, cf=.10, cb=.10)], bevel=.012, seg=3)
    k.loft("primary", [S(-.30, .16, .22, z=.10, cf=.04), S(-.10, .26, .44, z=.09, cf=.06), S(.10, .28, .54, z=.06, cf=.06)], bevel=.013, seg=3)
    k.hazard(k.box("secondary", (.22, .09, .03), (0, .03, .335), c=.01), (0, .03, 1), (0, 0, -1), .20, .08, 4)

    def side():
        k.loft("primary", [S(.76, .24, .42, x=.40, z=.0, cf=.06, cb=.07), S(.92, .26, .46, x=.36, z=.0, cf=.07, cb=.08), S(1.02, .16, .32, x=.30, z=-.02, cf=.05, cb=.06)], bevel=.013, seg=3)
        # tapping pipe from drum to pelvis
        k.beam("secondary", (.27, .44, .22), (.22, .14, .20), (.07, .07), (.055, .055), c=.4)
        k.beam("frame", (.30, .46, -.10), (.24, .10, -.12), (.10, .10), (.08, .08), c=.4)
        k.cyl("accent", .055, .035, "z", (.36, .92, .24), n=8)
        k.cyl("frame", .012, .11, "z", (.36, .92, .24), n=8, bevel=0)
        for a in (0, 90):
            k.box("accent", (.13, .018, .018), (.36, .92, .285), (0, 0, a), c=.004, bevel=0)
        k.lathe("frame", [(.14, .08), (.25, .11), (.36, .08)], "x", 18, (0, -.05, 0))
        k.plate("primary", [(.17, .16), (.36, .14), (.40, -.10), (.34, -.26), (.19, -.20)], .06, warp=lambda p: (p.x, p.y, p.z + .245 + (.16 - p.y) * .22 - max(0, p.x - .2) * .5), bevel=.011, seg=3)
        k.plate("primary", [(-.17, .16), (.13, .16), (.16, -.20), (.0, -.32), (-.18, -.18)], .06, "zy", warp=lambda p: (p.x + .42 + (.16 - p.y) * .26, p.y, p.z), bevel=.011, seg=3)
        rivets(k, [(.22, .10, .315), (.33, .08, .262)])
    k.both(side)
    k.export()


def forearm(k, side):
    k.joint("elbow_pivot", (side * .06, -.40, 0))
    k.cyl("frame", .10, .24, "x", n=22)
    k.cyl("secondary", .07, .27, "x", n=18)


def arm(side):
    k = Kit(f"kiln_{'left' if side > 0 else 'right'}Arm")
    k.s = side
    k.cyl("frame", .11, .34, "x", (0, 0, 0), n=20)
    # shoulder: slab hung from an I-beam
    k.box("secondary", (.42, .045, .30), (.14, .24, 0), c=.01)
    k.box("secondary", (.36, .10, .05), (.14, .18, 0), c=.004)
    p = k.loft("primary", [S(-.27, .13, .30, x=.30, cf=.04, cb=.04), S(-.12, .19, .46, x=.27, cf=.07, cb=.07), S(.12, .22, .48, x=.24, cf=.07, cb=.07), S(.22, .16, .36, x=.20, cf=.05, cb=.05)], bevel=.013, seg=3)
    k.hazard(p, (1, -.10, 0), (-1, 0, 0), .30, .12, 4)
    rivets(k, [(.352, .10, z) for z in (-.16, 0, .16)], "x")
    k.cyl("frame", .08, .40, pos=(.05, -.2, 0), n=16)
    k.loft("primaryAlt", [S(-.12, .20, .22, x=.05, cf=.05, cb=.05), S(-.30, .22, .24, x=.05, cf=.05, cb=.05)], bevel=.010, seg=3)
    forearm(k, side)
    f = k.loft("primary", [S(-.04, .24, .24, cf=.05, cb=.05), S(-.14, .32, .33, cf=.07, cb=.07), S(-.36, .32, .34, cf=.07, cb=.07), S(-.45, .24, .25, cf=.05, cb=.05)], bevel=.013, seg=3)
    for z in (.10, -.10):  # exposed rams
        k.cyl("secondary", .026, .30, pos=(.19, -.22, z), n=12)
        k.cyl("frame", .038, .14, pos=(.19, -.30, z), n=12)
    k.ink(f, [(-.3, -.27, 1), (.3, -.27, 1)], (0, 0, -1), .006)
    k.lathe("secondary", [(-.43, .08), (-.43, .11), (-.48, .11), (-.48, .08)], n=16)
    k.joint("hand_mesh", (0, -.56, 0), "elbow_pivot", scale=1.25)
    k.box("frame", (.13, .10, .13), c=.02)
    k.box("primaryAlt", (.04, .10, .13), (.075, -.02, 0), c=.012)
    for z in (-.042, 0, .042):
        k.beam("frame", (.035, -.04, z), (.045, -.11, z), (.032, .036), (.030, .034), up=(0, 0, 1))
        k.beam("primaryAlt", (.045, -.10, z), (-.02, -.135, z), (.030, .034), (.024, .026), up=(0, 0, 1))
    k.beam("frame", (-.045, -.02, .03), (-.055, -.11, .03), (.036, .04), (.028, .03), up=(0, 0, 1))
    k.joint("hand_socket", (side * -.005, -.62, 0), "elbow_pivot")
    k.joint("forearm_socket", (side * .20, -.24, 0), "elbow_pivot")
    k.export()


def legs():
    """Backward-bent legs: the hock is part of the shin, so the usual hip/knee/ankle poses still work."""
    k = Kit("kiln_legs")
    for side, nm in ((1, "left"), (-1, "right")):
        k.s = side
        k.joint(f"{nm}_hip", (side * .29, 0, 0))
        k.lathe("frame", [(-.13, .09), (-.13, .13), (.14, .13), (.14, .09)], "x", 22)
        k.beam("frame", (0, 0, 0), (0, -.46, .16), (.15, .17), (.14, .15), up=(1, 0, 0))
        t = k.loft("primary", [S(.08, .24, .28, z=-.02, cf=.06, cb=.06), S(-.08, .32, .38, z=.02, cf=.08, cb=.08), S(-.28, .30, .36, z=.10, cf=.08, cb=.08), S(-.42, .24, .26, z=.16, cf=.06, cb=.06)], bevel=.013, seg=3)
        k.ink(t, [(-.3, -.18, 1), (.3, -.18, 1)], (0, 0, -1), .006)
        rivets(k, [(.155, -.10, -.06), (.155, -.10, .10)], "x")
        k.joint(f"{nm}_knee", (0, -.50, .16), f"{nm}_hip")
        k.cyl("frame", .10, .30, "x", n=24)
        k.cyl("secondary", .066, .34, "x", n=20)
        k.loft("primary", [S(-.13, .16, .06, z=.10, cf=.03), S(.0, .24, .10, z=.12, cf=.05), S(.12, .16, .06, z=.08, cf=.03)], bevel=.011, seg=3)
        # shin back to the hock
        k.beam("frame", (0, 0, 0), (0, -.46, -.36), (.13, .15), (.12, .13), up=(1, 0, 0))
        k.beam("primary", (0, -.07, -.03), (0, -.41, -.30), (.24, .24), (.20, .19), up=(1, 0, 0), bevel=.012)
        for sx in (.13, -.13):
            k.beam("secondary", (sx, -.02, .06), (sx, -.34, -.18), (.03, .03), (.03, .03), up=(1, 0, 0), c=.4)
        k.cyl("frame", .09, .27, "x", (0, -.46, -.36), n=22)
        k.cyl("accent", .055, .30, "x", (0, -.46, -.36), n=18)
        # metatarsal down to the ankle
        k.beam("frame", (0, -.46, -.36), (0, -.98, -.16), (.12, .13), (.11, .12), up=(1, 0, 0))
        m = k.beam("primary", (0, -.53, -.335), (0, -.90, -.19), (.22, .24), (.27, .25), up=(1, 0, 0), bevel=.012)
        k.cyl("secondary", .030, .40, pos=(0, -.66, -.14), rot=(-26, 0, 0), n=12)
        k.joint(f"{nm}_ankle", (0, -1.0, -.16), f"{nm}_knee")
        k.cyl("frame", .085, .26, "x", n=20)
        B = -.31
        F = lambda t, w, h, x=0: S(t, w, h, x=x, z=B + .02 + h / 2, cf=(.04, .05), cb=.008)
        k.loft("primaryAlt", [F(-.20, .24, .12), F(-.08, .34, .24), F(.10, .34, .22), F(.18, .28, .14)], "z", bevel=.012, seg=3)
        for x, r in ((.125, 1), (-.125, 1)):
            k.loft("primary", [F(.44, .10, .06, x * 1.15), F(.34, .17, .12, x * 1.1), F(.12, .19, .17, x)], "z", bevel=.011, seg=3)
        k.loft("primary", [F(-.38, .12, .06), F(-.28, .18, .12), F(-.14, .20, .16)], "z", bevel=.010, seg=3)
        k.box("frame", (.40, .03, .62), (0, B + .015, .06), c=.08)
    k.export()


def backpack():
    k = Kit("kiln_backpack")
    b = k.loft("primaryAlt", [S(-.30, .56, .24, z=-.12, cf=.04, cb=.06), S(-.10, .70, .34, z=-.17, cf=.04, cb=.08), S(.22, .70, .34, z=-.17, cf=.04, cb=.08), S(.32, .54, .24, z=-.12, cf=.04, cb=.06)], bevel=.013, seg=3)
    k.vent(.34, .20, (0, .02, -.35), (0, 180, 0), n=4, rim="secondary", slat="frame", depth=.05, t=.02)
    # three chimneys of different heights
    for x, z, h, r in ((.24, -.20, .86, .085), (.04, -.24, .60, .07), (-.25, -.20, .44, .10)):
        k.lathe("primary", [(.28, r * 1.15), (.34, r * 1.15), (.36, r), (.28 + h - .08, r * .92), (.28 + h - .08, r * 1.14), (.28 + h, r * 1.14), (.28 + h, r * .80), (.28 + h - .16, r * .74), (.28 + h - .17, .01)], "y", 20, (x, 0, z), (-9, 0, -x * 26), bevel=.005)
        k.lathe("secondary", [(.45, r), (.45, r * 1.12), (.49, r * 1.12), (.49, r)], "y", 20, (x, 0, z), (-9, 0, -x * 26), bevel=.003)
    for s in (1, -1):
        k.nozzle(.11, .20, (s * .20, -.30, -.26), (34, 0, 0), mat="frame")
        k.lathe("secondary", [(-.20, .02), (-.18, .09), (.16, .09), (.18, .02)], "y", 18, (s * .39, .02, -.17), bevel=.006)
    k.ink(b, [(-.5, -.14, -1), (.5, -.14, -1)], (0, 0, 1), .006)
    k.export()


def rweapon():
    """Rivet cannon: square receiver, coil magazine, triple-ring muzzle."""
    k = Kit("kiln_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=(55, 0, -8), scale=1.15)
    k.box("frame", (.05, .16, .07), (0, .0, 0), c=.012)
    r = k.box("primary", (.17, .19, .60), (0, .17, .14), c=.03, bevel=.010)
    k.box("secondary", (.10, .05, .70), (0, .285, .16), c=.012)
    k.lathe("primaryAlt", [(-.07, .05), (-.07, .15), (.07, .15), (.07, .05)], "x", 24, (.0, .03, .30), bevel=.007)
    k.cyl("accent", .05, .16, "x", (0, .03, .30), n=8)
    k.lathe("frame", [(.42, .075), (.60, .075), (.60, .05), (1.18, .05), (1.18, .032), (1.05, .03)], "z", 20, (0, .17, 0), bevel=.004)
    for z in (.72, .86, 1.0):
        k.lathe("secondary", [(z, .05), (z, .085), (z + .06, .085), (z + .06, .05)], "z", 8, (0, .17, 0), bevel=.005)
    k.cyl("glow", .028, .02, "z", (0, .17, 1.12), n=14, bevel=0)
    k.hazard(r, (1, .17, .05), (-1, 0, 0), .24, .12, 4)
    k.export()


def lweapon():
    """Wrecking claw: three hooked tines around a ram, mounted on the forearm."""
    k = Kit("kiln_leftWeapon")
    k.box("frame", (.10, .34, .20), (.03, .02, 0), c=.02)
    k.lathe("primary", [(.20, .06), (.18, .13), (-.22, .14), (-.28, .10), (-.28, .05)], "y", 12, (.13, 0, 0), bevel=.010)
    k.lathe("secondary", [(-.06, .13), (-.06, .16), (.0, .16), (.0, .13)], "y", 12, (.13, 0, 0), bevel=.005)
    k.cyl("frame", .055, .30, pos=(.13, -.38, 0), n=16)
    k.cyl("accent", .10, .07, pos=(.13, -.46, 0), n=12, bevel=.008)
    for a in (90, 210, 330):
        t = math.radians(a)
        c, s = math.cos(t), math.sin(t)
        P = lambda r, y: (.13 + s * r, y, c * r)
        k.beam("primaryAlt", P(.05, -.44), P(.19, -.58), (.07, .08), (.075, .075), up=(-c, 0, s))
        k.beam("primary", P(.185, -.56), P(.19, -.82), (.08, .085), (.06, .065), up=(-c, 0, s), bevel=.008)
        k.beam("secondary", P(.19, -.80), P(.06, -1.0), (.055, .06), (.012, .014), up=(-c, 0, s))
    k.export()


PARTS = {"head": head, "torso": torso, "leftArm": lambda: arm(1), "rightArm": lambda: arm(-1), "legs": legs, "backpack": backpack, "rightWeapon": rweapon, "leftWeapon": lweapon}
