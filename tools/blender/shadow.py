"""SR-X SHADOW ROVER — Stealth 4WD Transforming Combat-Vehicle Mecha.
Matches assets/blueprints/shadow_rover_concept.jpg & shadow_rover_6view.jpg:
- Matte obsidian black & dark slate gunmetal faceted stealth armor
- Brushed silver-white angular trim on thighs, knees, and pelvic blade
- Glowing fiery amber-orange V-visor & lower-leg / rear calf thruster vents
- 4 sculpted off-road 4WD tactical wheels (2 behind shoulders, 2 on outer rear heels)
"""
from mechkit import *
from sigrun_body import hand


def wheel(k, pos, r=.19, w=.13, rot=(0, 0, 0)):
    """Chunky off-road 4WD tactical wheel (axle along local X)."""
    R = Euler([math.radians(a) for a in rot]).to_matrix()
    P = lambda *v: tuple(Vector(pos) + R @ Vector(v))
    # Beveled rubber tire carcass
    k.lathe(
        "frame",
        [
            (-w * .50, r * .60),
            (-w * .48, r * .88),
            (-w * .36, r * .98),
            (w * .36, r * .98),
            (w * .48, r * .88),
            (w * .50, r * .60),
        ],
        "x",
        24,
        pos,
        rot,
        bevel=.004,
    )
    # Recessed metallic multi-spoke rim + hub cap
    k.lathe(
        "secondary",
        [
            (-w * .42, r * .22),
            (-w * .42, r * .62),
            (-w * .28, r * .62),
            (-w * .28, r * .46),
            (w * .28, r * .46),
            (w * .28, r * .62),
            (w * .42, r * .62),
            (w * .42, r * .22),
        ],
        "x",
        18,
        pos,
        rot,
        bevel=.003,
    )
    k.cyl("primaryAlt", r * .24, w * .94, "x", pos, rot, n=10, bevel=.003)
    # Radial off-road tread lugs
    n_lugs = 8 if LOD else 14
    for i in range(n_lugs):
        a = 2 * math.pi * i / n_lugs
        ly, lz = math.cos(a) * (r * .97), math.sin(a) * (r * .97)
        m = R.to_4x4() @ Matrix.Rotation(-a, 4, "X")
        k.box(
            "frame",
            (w * .76, r * .13, r * .22),
            P(0, ly, lz),
            [math.degrees(q) for q in m.to_euler()],
            c=.004,
            bevel=.002,
        )
    # 5 metallic rim spokes
    if not LOD:
        for i in range(5):
            a = 2 * math.pi * i / 5
            m = R.to_4x4() @ Matrix.Rotation(a, 4, "X")
            k.box(
                "primaryAlt",
                (w * .88, r * .54, r * .10),
                pos,
                [math.degrees(q) for q in m.to_euler()],
                c=.003,
                bevel=.002,
            )


def head():
    k = Kit("shadow_head")
    # Snug armored neck
    k.lathe("frame", [(.0, .09), (.04, .095), (.11, .085), (.14, .09)], n=16)
    # Low-slung angular stealth cranium
    hl = k.loft(
        "primary",
        [
            S(.12, .22, .28, z=.0, cf=.06, cb=.05),
            S(.22, .31, .38, z=.01, cf=(.09, .08), cb=.07, kf=.03),
            S(.34, .29, .36, z=-.01, cf=(.08, .07), cb=.07, kf=.02),
            S(.42, .18, .28, z=-.02, cf=.05, cb=.05),
        ],
        bevel=.010,
        seg=3,
    )
    # Central swept stealth crown ridge
    k.loft(
        "primaryAlt",
        [
            S(.36, .08, .32, z=.0, cf=.02),
            S(.45, .055, .36, z=-.01, cf=.015),
        ],
        bevel=.006,
    )
    # Recessed dark visor cavity + fiery amber-orange V-shaped visor slit
    k.box("frame", (.22, .068, .08), (0, .245, .145), c=.01, bevel=.003)
    for s in (1, -1):
        k.beam("glow", (0, .232, .196), (s * .092, .265, .165), (.018, .022), (.014, .016), up=(0, 1, 0), bevel=.002)
        # Cheek stealth guards
        k.plate("primary", [(.06, .12), (.16, .16), (.18, .28), (.11, .26)], .06, "xy", (0, 0, .08), rot=(0, s * -16, 0), bevel=.006)
        # Twin swept-back dark stealth antennas (matching shadow_rover_6view)
        k.beam("primaryAlt", (s * .105, .36, .06), (s * .145, .60, -.12), (.024, .036), (.010, .014), up=(0, 0, 1), bevel=.003)
    # Sharp armored faceplate & chin
    k.loft("primaryAlt", [S(.11, .11, .09, z=.15, cf=.03, kf=.02), S(.21, .16, .10, z=.16, cf=.04, kf=.02)], bevel=.006)
    k.ink(hl, [(-.2, .30, 2), (0, .34, 2), (.2, .30, 2)], (0, 0, -1))
    k.export()


def torso():
    k = Kit("shadow_torso")
    # Mechanical spine + waist hydraulic pistons
    k.lathe("frame", [(.08, .12), (.20, .14), (.32, .12), (.58, .14)], n=20)
    for s in (1, -1):
        k.beam("primaryAlt", (s * .11, .18, .09), (s * .17, .48, .10), (.042, .042), (.048, .048))
    k.box("frame", (.58, .26, .32), (0, .78, -.02), c=.04)
    k.cyl("frame", .10, .86, "x", (0, .78, .02), n=20)

    # Aggressive angular stealth-car chest cowl
    ch = k.loft(
        "primary",
        [
            S(.50, .44, .32, z=.02, cf=.10, cb=.06),
            S(.62, .64, .44, z=.06, cf=(.14, .12), cb=.08),
            S(.78, .80, .48, z=.04, cf=(.16, .13), cb=.08),
            S(.92, .72, .38, z=.0, cf=.10, cb=.07),
            S(.99, .52, .28, z=-.01, cf=.06, cb=.05),
        ],
        bevel=.013,
        seg=3,
    )
    # Forward-sloped stealth hood/prow center keel
    k.loft(
        "primaryAlt",
        [
            S(.46, .08, .08, z=.24, cf=.02),
            S(.62, .20, .15, z=.29, cf=.05, kf=.035),
            S(.80, .28, .16, z=.29, cf=.07, kf=.03),
            S(.92, .22, .09, z=.21, cf=.05),
        ],
        bevel=.010,
        seg=3,
    )
    # Subtle glowing amber reactor slit in upper chest
    k.box("glow", (.08, .022, .025), (0, .74, .372), (-12, 0, 0), bevel=.002)
    # Segmented dark abdomen lames
    for i in range(3):
        k.loft(
            "frame" if i % 2 else "primary",
            [S(.33 + i * .065, .26 + i * .05, .22, z=.06, cf=.07, kf=.03), S(.385 + i * .065, .30 + i * .05, .24, z=.06, cf=.08, kf=.03)],
            bevel=.008,
        )
    # High stealth collar
    k.loft("primary", [S(.96, .34, .26, z=-.01, cf=.07, cb=.05), S(1.03, .28, .22, z=-.01, cf=.06, cb=.04)], bevel=.008)

    # Pelvis + iconic sharp brushed silver-white angular crotch blade (matching concept & 6-view!)
    k.box("frame", (.42, .18, .28), (0, .16, 0), c=.04)
    k.loft("primary", [S(.20, .46, .34, z=0, cf=.09, cb=.08), S(.29, .38, .30, z=0, cf=.08, cb=.07)], bevel=.01, seg=3)
    k.loft("primary", [S(-.26, .06, .14, z=.10, cf=.02), S(-.08, .14, .28, z=.085, cf=.04, kf=.02), S(.18, .19, .36, z=.07, cf=.05, kf=.02), S(.27, .14, .32, z=.05, cf=.04)], bevel=.01, seg=3)
    k.loft("secondary", [S(-.24, .035, .04, z=.175, cf=.01), S(.02, .11, .055, z=.26, cf=.025, kf=.015), S(.22, .13, .05, z=.27, cf=.03, kf=.01)], bevel=.007, seg=3)

    def side():
        w = lambda p: (p.x, p.y, p.z + .28 - (p.x - .1) * .40 - max(0, p.y - .72) * .45)
        pc = k.plate("primary", [(.10, .60), (.33, .66), (.41, .81), (.35, .92), (.12, .91), (.10, .80)], .085, warp=w, bevel=.011, seg=3)
        k.vent(.14, .065, (.24, .71, .285), (-12, 18, 0), n=2, rim="primaryAlt", slat="frame", depth=.04)
        k.ink(pc, [(.10, .81, 2), (.39, .84, 2)], (0, 0, -1))
        k.lathe("frame", [(.12, .06), (.20, .085), (.33, .06)], "x", 18, (0, -.05, 0))
        # Sharp faceted front & side stealth hip skirts with silver-white trim
        w1 = lambda p: (p.x, p.y, p.z + .18 + (.26 - p.y) * .26 - max(0, p.x - .18) * .48)
        k.plate("primary", [(.10, .25), (.27, .25), (.34, .04), (.28, -.16), (.18, -.24), (.11, -.08)], .058, crown=.90, warp=w1, bevel=.009, seg=3)
        k.plate("secondary", [(.13, .22), (.25, .22), (.29, .08), (.19, .02), (.13, .09)], .035, warp=lambda p: (w1(p)[0], p.y, w1(p)[2] + .038), bevel=.006)
        w2 = lambda p: (p.x, p.y, p.z - .16 - (.26 - p.y) * .22 + max(0, p.x - .18) * .4)
        k.plate("primary", [(.10, .25), (.26, .25), (.32, .0), (.21, -.22), (.11, -.10)], .052, warp=w2, bevel=.009, seg=3)
        k.loft("primary", [S(.27, .07, .20, x=.28, cf=.03), S(.10, .09, .28, x=.35, cf=.04), S(-.12, .07, .22, x=.42, cf=.04), S(-.30, .035, .08, x=.46, z=-.02, cf=.01)], bevel=.01, seg=3)
    k.both(side)
    k.export()


def arm(side):
    k = Kit(f"shadow_{'left' if side > 0 else 'right'}Arm")
    k.s = side
    k.cyl("frame", .085, .30, "x", (-.05, 0, 0), n=20)
    k.lathe("primaryAlt", [(-.19, .06), (-.19, .095), (-.15, .095), (-.15, .06)], "x", 20)

    # Wide aggressive stealth-fender shoulder cowl with upward stabilizer fin (matching shadow_rover_6view!)
    p = k.loft(
        "primary",
        [
            S(-.14, .32, .34, z=.04, cf=.07, cb=.06),
            S(.02, .40, .38, z=.04, cf=.08, cb=.07),
            S(.20, .36, .28, z=.08, cf=.07, cb=.06),
            S(.34, .22, .16, z=.12, cf=.05, cb=.04),
        ],
        "x",
        bevel=.012,
        seg=3,
    )
    # Layered upper fender flare
    k.plate(
        "primaryAlt",
        [(-.12, .22), (.10, .28), (.46, .34), (.38, .22), (.22, .15), (.02, .14)],
        .38,
        bevel=.012,
        seg=3,
        warp=lambda q: (q.x, q.y, q.z * (1 - max(0, q.x) * .95)),
    )
    # Upward swept stealth winglet fin on outer shoulder
    k.plate(
        "primary",
        [(.16, .24), (.36, .28), (.52, .62), (.42, .64), (.18, .38)],
        .055,
        "xy",
        (0, 0, -.06),
        bevel=.009,
        seg=3,
    )
    k.ink(p, [(-.16, .04, 2), (.04, .06, 2), (.20, -.04, 2)], (0, 0, -1))

    # Muscular mechanical upper arm
    k.cyl("frame", .062, .36, pos=(.02, -.20, 0), n=16)
    k.loft("primary", [S(-.05, .17, .19, x=.02, cf=.04, cb=.03), S(-.15, .20, .23, x=.02, cf=.05, cb=.04), S(-.30, .17, .19, x=.02, cf=.04, cb=.03)], bevel=.01, seg=3)

    # Articulated elbow + faceted tactical forearm
    k.joint("elbow_pivot", (side * .02, -.40, 0))
    k.cyl("frame", .075, .16, "x", n=22)
    k.cyl("secondary", .048, .185, "x", n=18)
    k.box("frame", (.11, .16, .13), (0, -.03, 0), c=.02)
    f = k.loft(
        "primary",
        [
            S(-.06, .17, .19, cf=.04, cb=.03),
            S(-.16, .22, .25, z=-.01, cf=.06, cb=.05),
            S(-.31, .21, .23, cf=.06, cb=.05),
            S(-.42, .16, .17, cf=.04, cb=.03),
        ],
        bevel=.01,
        seg=3,
    )
    # Outer forearm stealth bumper plate
    k.plate("primaryAlt", [(.09, .02), (.02, .08), (-.09, .02), (-.10, -.22), (-.02, -.40), (.08, -.30)], .05, "zy", (.12, 0, 0), crown=.88, bevel=.009, seg=3)
    k.ink(f, [(-.2, -.30, 2), (.2, -.30, 2)], (0, 0, -1))
    k.lathe("frame", [(-.40, .065), (-.40, .082), (-.43, .082), (-.43, .065)], n=18)
    k.joint("hand_mesh", (0, -.52, 0), "elbow_pivot", scale=.98)
    hand(k)
    k.joint("hand_socket", (side * -.005, -.55, 0), "elbow_pivot")
    k.joint("forearm_socket", (side * .16, -.22, 0), "elbow_pivot")
    k.export()


def legs():
    k = Kit("shadow_legs")
    for side, nm in ((1, "left"), (-1, "right")):
        k.s = side
        k.joint(f"{nm}_hip", (side * .22, 0, 0))
        k.lathe("frame", [(-.10, .06), (-.10, .095), (.09, .095), (.09, .06)], "x", 20)
        k.loft("frame", [S(-.08, .14, .15), S(-.60, .12, .14)])
        # Powerful faceted stealth thigh + brushed silver-white angular upper trim
        th = k.loft(
            "primary",
            [
                S(.03, .18, .22, cf=.05, cb=.04),
                S(-.10, .26, .32, z=.01, cf=.08, cb=.06, kf=.015),
                S(-.28, .27, .32, z=.02, cf=.08, cb=.06, kf=.015),
                S(-.46, .21, .25, z=.02, cf=.06, cb=.05),
                S(-.54, .17, .20, z=.03, cf=.04, cb=.04),
            ],
            bevel=.011,
            seg=3,
            cuts=[((0, -.52, -.09), (.12, .18, .10))],
        )
        # Silver-white stealth thigh collar accent (signature look in concept & 6-view!)
        k.loft("secondary", [S(-.07, .22, .10, z=.135, cf=.05, kf=.012), S(-.18, .20, .08, z=.145, cf=.04, kf=.01)], bevel=.007)
        k.ink(th, [(-.2, -.34, 2), (0, -.28, 2), (.2, -.34, 2)], (0, 0, -1))

        # Articulated knee + long stealth shin + protruding calf aero fin + orange vents + HEEL 4WD WHEEL!
        k.joint(f"{nm}_knee", (0, -.62, 0), f"{nm}_hip")
        k.cyl("frame", .08, .19, "x", n=24)
        k.cyl("secondary", .052, .215, "x", n=18)
        k.loft("frame", [S(.02, .14, .14), S(-.80, .12, .13)])
        c = k.loft(
            "primary",
            [
                S(-.06, .20, .20, cf=.05, cb=.04),
                S(-.18, .27, .30, z=-.02, cf=.08, cb=.07),
                S(-.32, .29, .33, z=-.04, cf=.08, cb=.09),
                S(-.52, .22, .24, z=-.015, cf=.06, cb=.06),
                S(-.72, .19, .21, z=0, cf=.05, cb=.05),
                S(-.80, .21, .22, z=.005, cf=.05, cb=.05),
            ],
            bevel=.011,
            seg=3,
        )
        # Sculpted knee armor with brushed silver-white front cap
        k.loft("primary", [S(.22, .08, .06, z=.13, cf=.02), S(.10, .18, .12, z=.14, cf=.05, kf=.02), S(-.10, .17, .12, z=.15, cf=.05, kf=.02), S(-.26, .08, .07, z=.14, cf=.02)], bevel=.01, seg=3)
        k.loft("secondary", [S(.08, .13, .05, z=.195, cf=.03, kf=.01), S(-.08, .12, .05, z=.205, cf=.03, kf=.01)], bevel=.006)
        # Glowing fiery amber-orange lower-shin vent slit (matches shadow_rover_6view)
        k.box("glow", (.03, .11, .022), (.08, -.28, .165), (0, 26, -10), c=.004, bevel=.002)
        k.box("glow", (.03, .11, .022), (-.08, -.28, .165), (0, -26, 10), c=.004, bevel=.002)
        # Protruding outer calf stealth aero fin
        k.plate("primary", [(-.04, -.14), (-.24, -.26), (-.34, -.52), (-.16, -.44), (-.06, -.58)], .055, "zy", (.15, 0, 0), rot=(0, 14, -18), bevel=.009, seg=3)
        # Rear calf thruster vent (fiery amber glow) + exposed rear hydraulic piston
        k.nozzle(.065, .15, (0, -.42, -.205), (34, 0, 0), mat="primaryAlt", glow=True)
        k.cyl("primaryAlt", .028, .44, pos=(0, -.64, -.16), n=12)
        k.ink(c, [(-.2, -.58, 2), (0, -.52, 2), (.2, -.58, 2)], (0, 0, -1))

        # Ankle + split stealth foot + INTEGRATED OUTER REAR 4WD OFF-ROAD WHEEL!
        k.joint(f"{nm}_ankle", (0, -.90, 0), f"{nm}_knee")
        k.cyl("frame", .065, .18, "x", (0, .02, 0), n=18)
        B = -.29
        F = lambda t, w, h, cx=.045, ch=.05, z=0: S(t, w, h, z=B + .02 + h / 2 + z, cf=(cx, ch), cb=.008)
        k.loft("primary", [F(.42, .09, .05, .02, .02), F(.34, .18, .09, .04, .04), F(.14, .23, .15, .06, .08), F(-.04, .21, .18, .05, .06), F(-.12, .18, .16, .04, .05)], "z", bevel=.010, seg=3)
        k.loft("primaryAlt", [S(.28, .10, .045, z=B + .135, cf=.02), S(.10, .15, .065, z=B + .20, cf=.03), S(.0, .14, .065, z=B + .235, cf=.03)], "z", bevel=.008)
        k.loft("primary", [F(-.12, .17, .15), F(-.22, .16, .16), F(-.30, .10, .10)], "z", bevel=.010, seg=3)
        k.box("frame", (.19, .035, .36), (0, B + .018, .16), c=.04)
        k.box("frame", (.15, .035, .20), (0, B + .018, -.16), c=.03)

        # SIGNATURE FEATURE: Sculpted 4WD off-road wheel mounted on the outer rear heel/ankle!
        # Axle strut connecting ankle to wheel hub
        k.cyl("frame", .045, .14, "x", (.14, B + .18, -.10), n=14)
        wheel(k, (.21, B + .19, -.10), r=.185, w=.13)
    k.export()


def backpack():
    k = Kit("shadow_backpack")
    # Armored central vehicle-chassis spine pack
    k.loft(
        "primary",
        [
            S(-.26, .28, .18, z=-.10, cf=.04, cb=.05),
            S(-.10, .44, .28, z=-.14, cf=.04, cb=.07),
            S(.20, .48, .30, z=-.15, cf=.04, cb=.07),
            S(.34, .34, .20, z=-.12, cf=.04, cb=.05),
        ],
        bevel=.012,
        seg=3,
    )
    k.loft("primaryAlt", [S(-.18, .16, .10, z=-.26, cf=.03), S(.16, .18, .12, z=-.28, cf=.03)], bevel=.01)

    def side():
        # Twin angled glowing amber booster bells
        k.nozzle(.095, .22, (.18, -.18, -.28), (44, 0, -10), mat="primaryAlt", glow=True)
        # SIGNATURE FEATURE: 2 chunky 4WD off-road wheels tucked behind the shoulders/upper back!
        k.cyl("frame", .055, .18, "x", (.22, .22, -.24), n=16)
        wheel(k, (.30, .24, -.26), r=.21, w=.145, rot=(18, 0, -14))
        # Tall swept stealth dorsal stabilizer fins framing the shoulders
        w = lambda p: (p.x * (1.2 - p.y * .55) + .26 + (p.y - .18) * .42, p.y, p.z)
        k.plate("primary", [(.0, .18), (-.22, .18), (-.46, .64), (-.54, .88), (-.42, .84), (-.20, .52)], .058, "zy", warp=w, bevel=.011, seg=3)
        k.plate("primaryAlt", [(-.30, .64), (-.38, .66), (-.54, .88), (-.44, .84)], .064, "zy", warp=w, bevel=.008)
    k.both(side)
    k.export()


def rweapon():
    """Compact Stealth Tactical Rail-Carbine angled ~52° downward-forward in palm."""
    k = Kit("shadow_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=(52, -4, -10))
    k.box("frame", (.058, .17, .09), (0, -.02, 0), (14, 0, 0), c=.01)
    k.loft("primary", [S(-.20, .09, .18, cf=.02), S(.38, .10, .19, cf=.025), S(.62, .08, .15, cf=.02)], "z", pos=(0, .11, 0), bevel=.009, seg=3)
    k.loft("primaryAlt", [S(-.05, .11, .09, cf=.02), S(.45, .10, .08, cf=.02)], "z", pos=(0, .16, 0), bevel=.006)
    k.cyl("frame", .028, .48, "z", (0, .12, .84), n=14, bevel=.003)
    k.box("secondary", (.065, .075, .14), (0, .12, 1.04), c=.01)
    # Compact stealth reflex optic with tiny glowing amber dot
    k.box("frame", (.055, .065, .18), (0, .23, .18), c=.01)
    k.box("glow", (.028, .022, .02), (0, .23, .275), bevel=.002)
    k.box("frame", (.06, .13, .14), (0, -.01, .34), c=.01)
    k.export()


def lweapon():
    """Forearm-mounted compact angular stealth buckler-blade."""
    k = Kit("shadow_leftWeapon")
    k.box("frame", (.06, .20, .14), (.0, -.04, 0), c=.01)
    k.plate(
        "primary",
        [(.0, -.58), (.20, -.26), (.24, .18), (.16, .48), (.0, .56), (-.16, .48), (-.24, .18), (-.20, -.26)],
        .065,
        "zy",
        (.06, -.08, 0),
        crown=.85,
        bevel=.010,
        seg=3,
    )
    k.plate(
        "secondary",
        [(.0, -.42), (.13, -.18), (.15, .14), (.0, .38), (-.15, .14), (-.13, -.18)],
        .04,
        "zy",
        (.095, -.08, 0),
        bevel=.007,
    )
    k.box("glow", (.02, .16, .03), (.115, -.08, 0), bevel=.002)
    k.export()


PARTS = {
    "head": head,
    "torso": torso,
    "leftArm": lambda: arm(1),
    "rightArm": lambda: arm(-1),
    "legs": legs,
    "backpack": backpack,
    "rightWeapon": rweapon,
    "leftWeapon": lweapon,
}
