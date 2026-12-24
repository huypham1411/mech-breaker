"""TR-09 Halcyon: four-form mech designed from zero. The tower shield is the vehicle hull cover; round shoulder wheels, twin ducts,
two-panel wings. BLOCKOUT stage: masses and folding only, no surface detail yet."""
from mechkit import *
from sigrun_body import hand

N = "halcyon"


def wheel(k, name, pos, parent="root", r=.29, w=.17):
    k.joint(name, pos, parent)
    k.lathe("frame", [(-.02, r * .5), (-.02, r * .88), (.02, r), (w - .02, r), (w + .02, r * .88), (w + .02, r * .5)], "x", 20, bevel=.008)
    for i in range(10):
        a = i * math.tau / 10
        k.box("frame", (w * .9, .05, .09), (w / 2, math.cos(a) * r, math.sin(a) * r), (math.degrees(a), 0, 0), c=.01)
    k.lathe("secondary", [(w - .03, r * .30), (w - .03, r * .62), (w + .035, r * .52), (w + .035, r * .30)], "x", 12)
    k.cyl("accent", r * .24, .05, "x", (w + .03, 0, 0), n=6)


def head():
    k = Kit(f"{N}_head")
    k.cyl("frame", .075, .20, pos=(0, -.02, 0))
    k.loft("primary", [S(.12, .20, .24, z=-.02, cf=.05, cb=.06), S(.22, .23, .28, z=-.01, cf=(.07, .06), cb=.08), S(.31, .17, .22, z=-.03, cf=.06, cb=.07)])
    k.box("frame", (.19, .10, .12), (0, .17, .075), c=.03)
    # jaw and cheeks: one clean wedge, no chin block
    k.loft("secondary", [S(.03, .09, .09, z=.07, cf=(.03, .03)), S(.09, .16, .13, z=.075, cf=(.055, .05)), S(.145, .17, .10, z=.08, cf=(.06, .04))])
    for s in (1, -1):
        k.beam("glow", (s * .020, .180, .146), (s * .092, .196, .116), (.028, .030), (.022, .026), up=(0, 1, 0), bevel=0)
        k.beam("secondary", (0, .213, .155), (s * .118, .240, .085), (.040, .034), (.034, .030), up=(0, 1, 0))
        k.plate("primary", [(.09, .20), (-.02, .23), (-.10, .14), (-.03, .05), (.07, .09)], .03, "zy", (s * .115, 0, 0))
        k.beam("accent", (s * .125, .19, -.03), (s * .150, .25, -.27), (.02, .08), (.012, .03), up=(1, 0, 0))   # swept ear planes
    k.plate("secondary", [(.09, .29), (.02, .345), (-.17, .40), (-.24, .37), (-.10, .28)], .045, "zy")               # single swept dorsal crest
    k.export()


def torso():
    k = Kit(f"{N}_torso")
    k.lathe("frame", [(.04, .15), (.40, .13), (.60, .16)], n=16)
    k.box("frame", (.74, .30, .30), (0, .74, -.04), c=.05)
    k.cyl("frame", .10, .92, "x", (0, .78, .02))
    k.loft("secondary", [S(.26, .24, .24, z=.04, cf=.06), S(.44, .32, .28, z=.05, cf=.07)])
    # wide wedge chest: central canopy block with two stepped intake blocks
    k.loft("primary", [S(.46, .30, .30, z=.08, cf=(.06, .08)), S(.66, .36, .42, z=.10, cf=(.08, .12)), S(.90, .28, .26, z=.05, cf=(.07, .10)), S(.96, .20, .18, z=.0, cf=.04)])
    k.box("glow", (.16, .035, .02), (0, .74, .305), (-20, 0, 0), c=.005, bevel=0)

    def side():
        k.loft("secondary", [S(.54, .18, .26, x=.27, z=.06, cf=.05), S(.70, .22, .34, x=.29, z=.07, cf=.06), S(.90, .20, .24, x=.28, z=.02, cf=.05)])
        k.box("frame", (.13, .10, .06), (.29, .72, .232), (-8, 0, 0), c=.02)
        k.box("accent", (.13, .025, .07), (.29, .79, .215), (-20, 0, 0), c=.005)
        k.box("primary", (.13, .30, .06), (.15, .0, .19), (-10, 12, 0), c=.03, taper=1.15)
        k.box("primary", (.06, .34, .24), (.31, -.03, 0), (0, 0, 12), c=.02, taper=1.1)
        k.box("primary", (.17, .26, .05), (.13, .02, -.17), (10, 0, 0), c=.02)
    k.both(side)
    k.box("frame", (.42, .20, .26), (0, .14, 0), c=.04)
    k.loft("secondary", [S(-.20, .08, .10, z=.11, cf=.03), S(.14, .16, .14, z=.13, cf=.05)])
    k.export()


def arm(side):
    k = Kit(f"{N}_{'left' if side > 0 else 'right'}Arm")
    k.s = side
    k.cyl("frame", .09, .30, "x")
    k.loft("primary", [S(-.13, .28, .30, cf=.06, cb=.06), S(.10, .32, .36, cf=.07, cb=.07), S(.22, .22, .26, x=.02, cf=.05, cb=.05)])
    k.box("secondary", (.20, .05, .38), (.01, .225, 0), (0, 0, -8), c=.02)
    k.cyl("frame", .062, .36, pos=(.02, -.20, 0))
    k.box("secondary", (.17, .20, .19), (.03, -.23, 0), c=.04)
    k.joint("elbow_pivot", (side * .02, -.38, 0))
    k.cyl("frame", .078, .20, "x")
    k.box("frame", (.12, .42, .12), (0, -.22, 0), c=.03)
    k.loft("primary", [S(-.06, .17, .20, cf=.04, cb=.04), S(-.24, .22, .27, cf=.05, cb=.05), S(-.42, .16, .19, cf=.04, cb=.04)])
    k.box("secondary", (.10, .24, .06), (0, -.24, .13), c=.02)
    k.joint("hand_mesh", (0, -.545, 0), "elbow_pivot")
    hand(k)
    k.joint("hand_socket", (side * -.005, -.575, 0), "elbow_pivot")
    k.joint("forearm_socket", (side * .15, -.22, 0), "elbow_pivot")
    wheel(k, "xf_wheelFL" if side > 0 else "xf_wheelFR", (side * .17, .03, 0))
    k.export()


def legs():
    k = Kit(f"{N}_legs")
    for side, nm in ((1, "left"), (-1, "right")):
        k.s = side
        k.joint(f"{nm}_hip", (side * .23, 0, 0))
        k.cyl("frame", .10, .22, "x")
        k.loft("frame", [S(0, .15, .16), S(-.56, .12, .13)])
        k.loft("secondary", [S(.02, .19, .22, z=.03, cf=.05), S(-.18, .25, .29, z=.03, cf=.08, cb=.06), S(-.42, .18, .21, z=.03, cf=.05)])
        k.joint(f"{nm}_knee", (0, -.56, 0), f"{nm}_hip")
        k.cyl("frame", .088, .23, "x")
        k.loft("frame", [S(0, .14, .14), S(-.90, .11, .12)])
        k.loft("accent", [S(.11, .11, .08, z=.12, cf=.03), S(-.08, .16, .12, z=.14, cf=.05)])
        k.loft("primary", [S(-.10, .21, .22, z=.05, cf=.07), S(-.28, .27, .32, z=.02, cf=.09, cb=.07), S(-.62, .22, .25, z=.02, cf=.07, cb=.05), S(-.84, .25, .28, z=.02, cf=.07, cb=.06)])
        k.box("secondary", (.12, .44, .05), (0, -.44, .175), (3, 0, 0), c=.02)
        wheel(k, f"xf_wheelR{'L' if side > 0 else 'R'}", (side * .125, -.44, -.03), f"{nm}_knee", .27, .15)
        k.s = side
        k.joint(f"{nm}_ankle", (0, -.94, 0), f"{nm}_knee")
        k.cyl("frame", .07, .20, "x")
        k.loft("primary", [S(-.16, .20, .19, z=-.155, cf=.04), S(.12, .24, .22, z=-.17, cf=.06), S(.34, .20, .10, z=-.245, cf=.06)], "z")
        k.box("frame", (.24, .05, .54), (0, -.285, .08), c=.05)
        k.box("accent", (.17, .07, .10), (0, -.235, .33), c=.03)
    k.export()


def backpack():
    k = Kit(f"{N}_backpack")
    k.box("frame", (.40, .52, .16), (0, 0, -.06), c=.04)
    k.box("primary", (.22, .40, .10), (0, .02, -.15), c=.03)
    k.box("accent", (.10, .06, .04), (0, .10, -.20), c=.01)
    for side, nm in ((1, "L"), (-1, "R")):
        k.s = side
        # ducted fans: boosters, jets and propellers in one
        k.joint(f"xf_duct{nm}", (side * .20, -.22, -.13))
        k.lathe("secondary", [(-.17, .10), (-.17, .125), (-.05, .145), (.13, .135), (.16, .11), (.13, .10)], n=20)
        k.cyl("frame", .10, .10, n=20)
        for a in (0, 60, 120):
            k.box("primaryAlt", (.19, .02, .035), (0, -.09, 0), (0, a, 0), c=.004)
        k.cyl("glow", .035, .03, pos=(0, -.10, 0), n=12, bevel=0)
        # wing: inner panel plus a tip folded flat on top of it
        k.joint(f"xf_wing{nm}", (side * .25, .20, -.14), rot=(0, 0, side * 14))
        k.cyl("frame", .07, .12, "z")
        k.plate("primary", [(-.10, .06), (.13, .02), (.15, -.72), (-.16, -.72), (-.20, -.30)], .05)
        k.box("secondary", (.05, .62, .065), (.10, -.36, 0), c=.01)
        k.joint(f"xf_tip{nm}", (0, -.72, -.055), f"xf_wing{nm}", rot=(0, 0, side * 180))
        k.cyl("frame", .035, .08, "z", (0, 0, .02))
        # stowed upside down, so its leading edge is mirrored here
        k.plate("secondary", [(-.16, 0), (.15, 0), (.10, -.46), (-.10, -.66), (-.17, -.60)], .04)
        k.plate("accent", [(.085, -.48), (-.10, -.66), (-.17, -.60), (-.165, -.48)], .046)
    k.export()


def shield():
    """Tower shield = hull cover. +X is the outer face (up on a vehicle), +Y is the bow."""
    k = Kit(f"{N}_leftWeapon")
    k.box("frame", (.08, .30, .12), (.03, 0, 0), c=.02)
    W = lambda p: (p.x - abs(p.z) * .38 - max(0, p.y - .45) * .22, p.y, p.z)     # cambered like a hull
    for z0, z1, mat in ((-.13, .13, "primary"),):
        k.plate(mat, [(z0, -.74), (z1, -.74), (z1, .70), (z1 * .5, .92), (z0 * .5, .92), (z0, .70)], .09, "zy", (.13, 0, 0), warp=W, crown=.92)
    for s in (1, -1):
        k.plate("primary", [(s * .14, -.66), (s * .36, -.52), (s * .38, .30), (s * .24, .66), (s * .14, .74)], .07, "zy", (.12, 0, 0), warp=W, crown=.94)
        k.plate("secondary", [(s * .22, -.42), (s * .33, -.38), (s * .33, .16), (s * .22, .34)], .05, "zy", (.165, 0, 0), warp=W)
        k.box("accent", (.05, .10, .05), (.10, -.60, s * .24), c=.01)
    k.box("frame", (.05, .30, .15), (.135, .38, 0), (0, 0, 4), c=.03)
    k.box("glow", (.05, .22, .10), (.160, .40, 0), (0, 0, 6), c=.03, bevel=0)                                     # canopy / sensor strip
    k.joint("xf_jaw", (.02, .74, 0), rot=(0, 0, 0))                                                                      # bow half, flat inside the shield
    k.cyl("frame", .035, .30, "z")
    k.plate("secondary", [(-.20, .0), (.20, .0), (.19, -.38), (.09, -.60), (-.09, -.60), (-.19, -.38)], .06, "zy", (-.02, 0, 0), crown=.9)
    k.joint("xf_tower", (.06, -.12, 0))                                                                                  # conning tower, sunk in the shield
    k.loft("secondary", [S(-.06, .34, .13, cf=.04, cb=.04), S(.11, .22, .11, cf=.035, cb=.035)], "x")
    k.box("glow", (.04, .03, .08), (.08, .15, 0), c=.005, bevel=0)
    k.export()


def rifle():
    k = Kit(f"{N}_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=(53, 0, 0))
    k.box("frame", (.045, .15, .06), (0, -.02, 0), c=.01)
    k.box("primary", (.12, .17, .50), (0, .13, .08), c=.03)
    k.box("secondary", (.08, .10, .34), (0, .14, .48), c=.02)
    for s in (1, -1):
        k.box("frame", (.022, .05, .56), (s * .03, .14, .86), c=.005)
    k.box("accent", (.10, .08, .06), (0, .14, 1.12), c=.01)
    k.cyl("frame", .07, .16, "x", (0, .02, .22))
    k.export()


PARTS = {"head": head, "torso": torso, "leftArm": lambda: arm(1), "rightArm": lambda: arm(-1), "legs": legs, "backpack": backpack, "rightWeapon": rifle, "leftWeapon": shield}
