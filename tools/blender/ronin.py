from mechkit import *
import heads
from sigrun_body import hand




def torso():
    k = Kit("ronin_torso")
    k.lathe("frame", [(.08, .12), (.16, .12), (.16, .14), (.21, .14), (.21, .115), (.27, .115), (.27, .13), (.33, .13), (.33, .11), (.6, .13)], n=22)
    for s in (1, -1):
        k.beam("primaryAlt", (s * .10, .16, .09), (s * .16, .46, .10), (.04, .04), (.05, .05))
    k.box("frame", (.56, .26, .30), (0, .78, -.03), c=.04)
    k.cyl("frame", .10, .84, "x", (0, .78, .02), n=20)
    ch = k.loft("primary", [S(.50, .40, .30, z=.02, cf=.10, cb=.06), S(.60, .58, .42, z=.05, cf=(.13, .11), cb=.07), S(.78, .74, .44, z=.03, cf=(.15, .12), cb=.08), S(.92, .68, .34, z=-.01, cf=.09, cb=.07), S(.98, .50, .26, z=-.02, cf=.06, cb=.05)], bevel=.014, seg=3)
    # keel plates: chest V and abdomen lames
    pr = k.loft("primary", [S(.46, .06, .06, z=.24, cf=.02), S(.60, .17, .14, z=.28, cf=.05, kf=.03), S(.78, .26, .14, z=.28, cf=.07, kf=.02), S(.90, .22, .08, z=.20, cf=.05)], bevel=.01, seg=3)
    k.loft("secondary", [S(.80, .15, .05, z=.355, cf=.03), S(.90, .20, .05, z=.27, cf=.04), S(.955, .15, .05, z=.19, cf=.03)], bevel=.008)
    for i in range(3):
        k.loft("primaryAlt" if i % 2 else "primary", [S(.33 + i * .065, .24 + i * .05, .20, z=.055, cf=(.08, .06), kf=.03), S(.385 + i * .065, .28 + i * .05, .22, z=.055, cf=(.09, .06), kf=.03)], bevel=.008)
    k.loft("accent", [S(.965, .30, .24, z=-.01, cf=.06, cb=.05), S(1.02, .24, .20, z=-.01, cf=.05, cb=.04)], bevel=.008)
    # pelvis
    k.box("frame", (.40, .18, .26), (0, .16, 0), c=.04)
    k.loft("primary", [S(.20, .44, .32, z=0, cf=.09, cb=.08), S(.29, .36, .28, z=0, cf=.08, cb=.07)], bevel=.01, seg=3)
    cr = k.loft("primary", [S(-.24, .07, .14, z=.10, cf=.025), S(-.10, .13, .28, z=.085, cf=.04, kf=.015), S(.18, .18, .36, z=.07, cf=.05, kf=.015), S(.27, .13, .32, z=.05, cf=.04)], bevel=.01, seg=3)
    k.loft("secondary", [S(.05, .05, .03, z=.262, cf=.01), S(.20, .10, .035, z=.268, cf=.02), S(.25, .06, .03, z=.245, cf=.01)], bevel=.006)

    def side():
        # pectoral blades with glowing double slit
        w = lambda p: (p.x, p.y, p.z + .27 - (p.x - .1) * .42 - max(0, p.y - .72) * .5)
        pc = k.plate("primary", [(.09, .60), (.30, .665), (.385, .80), (.34, .90), (.12, .90), (.09, .80)], .08, warp=w, bevel=.011, seg=3)
        for i in range(2):
            k.beam("glow", (.155, .672 + i * .034, .292), (.29, .705 + i * .034, .236), (.012, .014), (.012, .016), up=(0, 1, 0), c=.2, bevel=.002)
        k.beam("frame", (.145, .688, .272), (.305, .728, .206), (.05, .085), (.05, .085), up=(0, 1, 0), bevel=.005)
        k.beam("secondary", (.10, .595, .305), (.31, .655, .22), (.03, .018), (.03, .014), up=(0, 1, 0), bevel=.004)
        k.ink(pc, [(.10, .81, 2), (.37, .84, 2)], (0, 0, -1))
        k.slot(.07, .05, (.27, .945, .13), (-35, 10, 0), rim="secondary")
        k.box("glow", (.045, .025, .02), (.27, .946, .137), (-35, 10, 0), bevel=0)
        k.ink(ch, [(2, .62, -.1), (2, .8, .02), (2, .8, .2)], (-1, 0, 0))
        k.ink(ch, [(.1, .6, -2), (.14, .74, -2), (.3, .8, -2)], (0, 0, 1))
        k.lathe("frame", [(.12, .06), (.20, .085), (.33, .06)], "x", 18, (0, -.05, 0))
        # layered hip armour (kusazuri)
        w1 = lambda p: (p.x, p.y, p.z + .175 + (.26 - p.y) * .28 - max(0, p.x - .18) * .5)
        fs = k.plate("primary", [(.09, .25), (.25, .25), (.325, .03), (.27, -.16), (.17, -.25), (.10, -.10)], .055, crown=.92, warp=w1, bevel=.009, seg=3)
        k.plate("primaryAlt", [(.11, .22), (.235, .22), (.285, .06), (.19, -.02), (.12, .06)], .035, warp=lambda p: (w1(p)[0], p.y, w1(p)[2] + .038), bevel=.007)
        k.beam("secondary", (.175, -.245, .345), (.27, -.155, .275), (.02, .014), (.02, .012), up=(0, 1, 0), bevel=.003)
        w2 = lambda p: (p.x, p.y, p.z - .15 - (.26 - p.y) * .22 + max(0, p.x - .18) * .4)
        rs = k.plate("primary", [(.09, .25), (.25, .25), (.31, .0), (.20, -.24), (.10, -.12)], .05, warp=w2, bevel=.009, seg=3)
        k.ink(rs, [(.1, .04, -2), (.32, .08, -2)], (0, 0, 1))
        ss = k.loft("primary", [S(.27, .06, .18, x=.27, cf=.03), S(.12, .085, .26, x=.335, cf=.04), S(-.10, .07, .22, x=.405, cf=.04), S(-.34, .03, .07, x=.46, z=-.03, cf=.01)], bevel=.01, seg=3)
        k.box("glow", (.012, .12, .018), (.402, .02, .05), (0, 0, 17), c=.003, bevel=0)
        k.ink(ss, [(2, -.04, -.2), (2, -.10, 0), (2, -.04, .2)], (-1, 0, 0))
    k.both(side)
    k.export()


def arm(side):
    k = Kit(f"ronin_{'left' if side > 0 else 'right'}Arm")
    k.s = side
    k.cyl("frame", .08, .30, "x", (-.05, 0, 0), n=20)
    k.lathe("primaryAlt", [(-.19, .06), (-.19, .095), (-.15, .095), (-.15, .06)], "x", 20)
    # swept sode pauldron, three stacked blades
    p = k.loft("primary", [S(-.15, .28, .28, z=.07, cf=.06, cb=.05), S(-.02, .36, .32, z=.08, cf=.07, cb=.07), S(.14, .34, .22, z=.13, cf=.07, cb=.06), S(.25, .24, .12, z=.18, cf=.05, cb=.04)], "x", bevel=.012, seg=3)
    tp = [(-.12, .23), (.06, .275), (.40, .36), (.33, .25), (.20, .17), (.02, .16)]
    t = k.plate("primary", tp, .36, bevel=.012, seg=3, warp=lambda q: (q.x, q.y, q.z * (1 - max(0, q.x) * 1.1)))
    k.plate("secondary", [(.22, .325), (.415, .37), (.35, .25), (.27, .20)], .30, bevel=.010, seg=3, warp=lambda q: (q.x, q.y, q.z * (1 - max(0, q.x) * 1.0)))
    k.plate("primaryAlt", [(.02, .13), (.24, .14), (.32, .02), (.22, -.03), (.08, -.02)], .28, bevel=.01, seg=3, warp=lambda q: (q.x, q.y, q.z * (1 - max(0, q.x) * .8)))
    for z in (.17, -.17):
        k.beam("glow", (.03, .08, z), (.17, .10, z * .93), (.012, .018), (.012, .014), up=(0, 1, 0), bevel=.002)
    k.box("glow", (.012, .05, .10), (.262, .10, 0), (0, 0, 20), c=.003, bevel=0)
    k.ink(t, [(.05, 2, .3), (.05, 2, -.3)], (0, -1, 0))
    k.ink(p, [(-.2, .04, 2), (.0, .04, 2), (.1, -.1, 2)], (0, 0, -1))
    k.cyl("frame", .058, .36, pos=(.01, -.2, 0), n=16)
    u = k.loft("primary", [S(-.05, .15, .17, x=.01, cf=.04, cb=.03), S(-.14, .18, .21, x=.01, cf=.05, cb=.04), S(-.29, .155, .18, x=.01, cf=.04, cb=.03)], bevel=.01, seg=3)
    k.ink(u, [(-.2, -.18, 2), (.2, -.18, 2)], (0, 0, -1))
    k.joint("elbow_pivot", (side * .01, -.40, 0))
    k.cyl("frame", .07, .15, "x", n=22)
    k.cyl("secondary", .045, .175, "x", n=20)
    k.box("frame", (.10, .16, .12), (0, -.03, 0), c=.02)
    f = k.loft("primary", [S(-.06, .15, .17, cf=.04, cb=.03), S(-.15, .205, .235, z=-.01, cf=.06, cb=.05), S(-.30, .20, .22, cf=.06, cb=.05), S(-.42, .145, .16, cf=.04, cb=.03)], bevel=.01, seg=3)
    # vambrace blade fin
    fin = k.plate("primary", [(.08, .02), (.02, .10), (-.09, .02), (-.10, -.20), (-.02, -.42), (.07, -.32)], .045, "zy", (.115, 0, 0), crown=.88, bevel=.009, seg=3)
    k.box("frame", (.02, .17, .05), (.132, -.15, 0), c=.006)
    k.box("glow", (.02, .10, .022), (.137, -.15, 0), c=.004, bevel=.002)
    k.beam("secondary", (.115, .10, .02), (.115, .01, -.095), (.04, .02), (.04, .016), up=(1, 0, 0), bevel=.004)
    k.ink(f, [(-.2, -.32, 2), (.2, -.32, 2)], (0, 0, -1))
    k.ink(f, [(0, -.07, -2), (0, -.32, -2)], (0, 0, 1))
    k.lathe("secondary", [(-.40, .06), (-.40, .078), (-.43, .078), (-.43, .06)], n=18)
    k.joint("hand_mesh", (0, -.52, 0), "elbow_pivot", scale=.95)
    hand(k)
    k.joint("hand_socket", (side * -.005, -.55, 0), "elbow_pivot")
    k.joint("forearm_socket", (side * .15, -.22, 0), "elbow_pivot")
    k.export()


def legs():
    k = Kit("ronin_legs")
    for side, nm in ((1, "left"), (-1, "right")):
        k.s = side
        k.joint(f"{nm}_hip", (side * .21, 0, 0))
        k.lathe("frame", [(-.10, .06), (-.10, .09), (.09, .09), (.09, .06)], "x", 20)
        k.loft("frame", [S(-.08, .13, .14), S(-.6, .11, .13)])
        th = k.loft("primary", [S(.03, .16, .20, cf=.05, cb=.04), S(-.10, .24, .30, z=.005, cf=.08, cb=.06, kf=.012), S(-.28, .25, .30, z=.015, cf=.08, cb=.06, kf=.012), S(-.46, .19, .23, z=.02, cf=.06, cb=.05), S(-.53, .16, .19, z=.03, cf=.04, cb=.04)], bevel=.011, seg=3, cuts=[((0, -.52, -.09), (.11, .18, .10))])
        k.ink(th, [(-.2, -.36, 2), (0, -.30, 2), (.2, -.36, 2)], (0, 0, -1))
        k.ink(th, [(2, -.1, -.1), (2, -.3, .0), (2, -.5, .0)], (-1, 0, 0))
        k.loft("primaryAlt", [S(-.12, .03, .14, x=.12), S(-.32, .035, .16, x=.128), S(-.42, .02, .08, x=.112)], bevel=.007)
        k.joint(f"{nm}_knee", (0, -.62, 0), f"{nm}_hip")
        k.cyl("frame", .075, .18, "x", n=24)
        k.cyl("secondary", .05, .205, "x", n=20)
        k.cyl("frame", .026, .22, "x", n=12)
        k.loft("frame", [S(.02, .13, .13), S(-.8, .11, .12)])
        c = k.loft("primary", [S(-.07, .18, .18, cf=.05, cb=.04), S(-.17, .25, .28, z=-.02, cf=.08, cb=.07), S(-.30, .265, .31, z=-.04, cf=.08, cb=.09), S(-.50, .19, .22, z=-.015, cf=.06, cb=.06), S(-.70, .165, .185, z=0, cf=.05, cb=.05), S(-.77, .19, .20, z=.005, cf=.05, cb=.05)], bevel=.011, seg=3)
        # tall knee blade with silver V trim
        kn = k.loft("primary", [S(.25, .05, .04, z=.12, cf=.012), S(.16, .13, .09, z=.125, cf=.04, kf=.015), S(-.02, .185, .13, z=.135, cf=.06, kf=.025), S(-.18, .15, .11, z=.14, cf=.05, kf=.02), S(-.36, .04, .05, z=.125, cf=.012)], bevel=.01, seg=3)
        for sx in (1, -1):
            k.beam("secondary", (sx * .004, -.27, .20), (sx * .098, -.08, .165), (.03, .026), (.03, .022), up=(0, 0, 1), bevel=.004)
            k.beam("secondary", (sx * .098, -.085, .165), (sx * .125, .10, .06), (.03, .022), (.012, .012), up=(0, 0, 1), bevel=.003)
        k.box("glow", (.022, .07, .02), (0, .055, .222), (-6, 0, 0), c=.004, bevel=.002)
        fn = k.plate("primary", [(-.10, -.06), (-.22, -.12), (-.30, -.40), (-.20, -.36), (-.13, -.52), (-.08, -.40)], .05, "zy", (.10, 0, 0), bevel=.009, seg=3)
        k.plate("primary", [(-.10, -.06), (-.22, -.12), (-.30, -.40), (-.20, -.36), (-.13, -.52), (-.08, -.40)], .05, "zy", (-.10, 0, 0), bevel=.009, seg=3)
        k.slot(.075, .045, (0, -.36, -.198), (-12, 180, 0), rim="primaryAlt")
        k.box("glow", (.05, .02, .02), (0, -.36, -.20), (12, 0, 0), bevel=0)
        k.ink(c, [(-.2, -.60, 2), (0, -.55, 2), (.2, -.60, 2)], (0, 0, -1))
        k.ink(c, [(-.2, -.56, -2), (.2, -.56, -2)], (0, 0, 1))
        k.ink(c, [(2, -.45, .0), (2, -.75, .0)], (-1, 0, 0))
        # ankle collar with rear heel blades
        a = k.loft("primary", [S(-.755, .20, .19, z=.025, cf=.05, cb=.03), S(-.82, .29, .27, z=.045, cf=.08, cb=.03, kf=.015), S(-.895, .27, .25, z=.055, cf=.08, cb=.03, kf=.015)], bevel=.01, seg=3, cuts=[((0, -.88, -.06), (.17, .2, .2)), ((0, -.89, .04), (.2, .08, .18))])
        k.ink(a, [(-.2, -.83, 2), (.2, -.83, 2)], (0, 0, -1))
        for sx in (1, -1):
            k.plate("secondary", [(.05, -.76), (-.07, -.78), (-.23, -.64), (-.15, -.86), (.02, -.92)], .03, "zy", (sx * .15, 0, 0), bevel=.007)
        k.joint(f"{nm}_ankle", (0, -.90, 0), f"{nm}_knee")
        k.cyl("frame", .06, .16, "x", (0, .02, 0), n=18)
        k.cyl("frame", .045, .24, pos=(0, -.06, 0), n=14)
        B = -.29
        F = lambda t, w, h, cx=.045, ch=.05, z=0: S(t, w, h, z=B + .02 + h / 2 + z, cf=(cx, ch), cb=.008)
        toe = k.loft("primary", [F(.44, .07, .045, .02, .02), F(.36, .15, .085, .04, .04), F(.16, .215, .15, .06, .08), F(-.02, .20, .19, .05, .06), F(-.08, .17, .17, .04, .05)], "z", bevel=.010, seg=3)
        k.loft("primaryAlt", [S(.30, .08, .04, z=B + .135, cf=.02), S(.12, .13, .06, z=B + .20, cf=.03), S(.02, .13, .06, z=B + .235, cf=.03)], "z", bevel=.008)
        k.beam("secondary", (0, B + .055, .46), (0, B + .105, .33), (.03, .035), (.05, .03))
        k.loft("primary", [F(-.10, .16, .15), F(-.19, .15, .17), F(-.28, .09, .10)], "z", bevel=.010, seg=3)
        k.ink(toe, [(-.2, 2, .2), (.2, 2, .2)], (0, -1, 0))
        k.box("frame", (.17, .03, .36), (0, B + .015, .17), c=.05)
        k.box("frame", (.13, .03, .18), (0, B + .015, -.17), c=.03)
    k.export()


def backpack():
    k = Kit("ronin_backpack")
    b = k.loft("primary", [S(-.28, .22, .14, z=-.08, cf=.03, cb=.05), S(-.12, .38, .24, z=-.11, cf=.03, cb=.07), S(.18, .42, .25, z=-.115, cf=.03, cb=.07), S(.30, .28, .16, z=-.09, cf=.03, cb=.05)], bevel=.012, seg=3)
    k.loft("primaryAlt", [S(-.22, .09, .07, z=-.20, cf=.02, cb=.02), S(-.04, .14, .10, z=-.24, cf=.02, cb=.03), S(.18, .13, .10, z=-.24, cf=.02, cb=.03), S(.34, .08, .08, z=-.17, cf=.02, cb=.02)], bevel=.01, seg=3)
    k.box("glow", (.05, .05, .02), (0, .06, -.292), c=.012, bevel=.003)
    k.box("glow", (.06, .014, .02), (0, -.07, -.285), bevel=0)
    k.box("frame", (.09, .16, .03), (0, .0, -.28), c=.015)

    def side():
        k.nozzle(.075, .19, (.165, -.22, -.245), (40, 0, -12), mat="primaryAlt")
        k.cyl("frame", .055, .12, pos=(.15, -.14, -.18), rot=(40, 0, -12), n=18)
        k.ink(b, [(.09, .22, -2), (.12, .02, -2), (.2, -.05, -2)], (0, 0, 1))
        k.cyl("frame", .06, .18, "x", (.25, .14, -.13), n=20)
        k.cyl("secondary", .036, .22, "x", (.25, .14, -.13), n=16)
        k.loft("primary", [S(.02, .09, .16, x=.33, z=-.17, cf=.03, cb=.03), S(.14, .11, .20, x=.34, z=-.17, cf=.04, cb=.04), S(.25, .07, .14, x=.32, z=-.17, cf=.03, cb=.03)], bevel=.01, seg=3)
        # upright blade fin, glowing trailing edge
        w = lambda p: (p.x * (1.3 - p.y * .7) + .28 + (p.y - .2) * .34, p.y, p.z)
        fn = k.plate("primary", [(.0, .20), (-.20, .20), (-.44, .66), (-.52, .90), (-.42, .86), (-.20, .56)], .055, "zy", warp=w, bevel=.012, seg=3)
        k.plate("secondary", [(-.33, .70), (-.40, .72), (-.53, .925), (-.44, .885)], .062, "zy", warp=w, bevel=.008)
        k.plate("glow", [(-.215, .26), (-.235, .26), (-.455, .665), (-.435, .665)], .036, "zy", warp=w, bevel=.003)
        k.ink(fn, [(2, .42, .1), (2, .36, -.6)], (-1, 0, 0))
        # main swept blade wing
        sw = lambda p: (p.x, p.y, p.z * (1.2 - .45 * p.x) - .17 - .52 * (p.x - .3))
        wg = k.plate("primary", [(.33, .22), (.52, .20), (1.44, -.50), (1.33, -.52), (.80, -.27), (.42, .0), (.34, .04)], .07, warp=sw, bevel=.014, seg=3)
        k.plate("secondary", [(1.16, -.285), (1.50, -.545), (1.385, -.575), (1.12, -.44), (1.10, -.36)], .066, warp=sw, bevel=.01, seg=3)
        k.plate("glow", [(.46, -.045), (.82, -.29), (1.10, -.415), (1.09, -.445), (.80, -.325), (.45, -.085)], .036, warp=sw, bevel=.003)
        k.plate("primaryAlt", [(.50, .155), (.62, .10), (.92, -.13), (.86, -.17), (.52, .06)], .088, warp=sw, bevel=.008)
        for z, d in ((2, -1), (-4, 1)):
            k.ink(wg, [(.70, .3, z), (.66, -.3, z)], (0, 0, d))
            k.ink(wg, [(1.0, .1, z), (.97, -.5, z)], (0, 0, d))
    k.both(side)
    k.export()


def blade(k, L, w=.075, z0=.17):
    """Katana along +Z: dark spine, glowing edge on the -Y side."""
    curve = lambda z: .05 * ((z - z0) / L) ** 2 * L
    n = 10
    top, mid, low = [], [], []
    for i in range(n + 1):
        t = i / n
        z = z0 + L * t
        top.append((z, w * .5 + curve(z)))
        mid.append((z, -w * .08 + curve(z)))
        low.append((z, -w * .5 + curve(z)))
    tip = (z0 + L + w * 1.1, w * .5 + curve(z0 + L))
    k.plate("secondary", top + [tip] + mid[::-1], .020, "zy", bevel=.005)
    k.plate("glow", [(z, y + .002) for z, y in mid] + [tip] + low[::-1], .010, "zy", bevel=.002)


def hilt(k, L=.34):
    k.lathe("frame", [(-L * .62, .027), (L * .42, .025)], "z", 14, bevel=.004)
    for i in range(7):
        z = -L * .55 + i * L * .13
        k.box("primaryAlt", (.058, .058, .012), (0, 0, z), (0, 0, 45), c=.014, bevel=.002)
    k.lathe("secondary", [(-L * .68, .02), (-L * .66, .034), (-L * .60, .034)], "z", 14)
    k.lathe("secondary", [(.142, .05), (.146, .078), (.160, .078), (.164, .05)], "z", 8, bevel=.004)
    k.box("frame", (.034, .06, .04), (0, 0, .18), c=.006)


def rweapon():
    k = Kit("ronin_rightWeapon")
    k.joint("grip", (0, 0, 0), rot=(50, 0, -14))
    hilt(k)
    blade(k, 1.42)
    k.export()


def lweapon():
    """Second blade carried in a hip scabbard (torso space)."""
    k = Kit("ronin_leftWeapon")
    k.joint("sheath", (.445, .13, .12), rot=(24, 190, 0), scale=1.22)
    k.box("frame", (.06, .10, .16), (.03, .02, .10), c=.012)
    k.loft("primary", [S(.0, .052, .088, cf=.018, cb=.018), S(.5, .050, .084, z=.012, cf=.018, cb=.018), S(.95, .046, .078, z=.045, cf=.016, cb=.016), S(1.08, .03, .05, z=.06, cf=.01, cb=.01)], "z", bevel=.007, seg=3)
    for z in (.02, .30, .62):
        k.box("secondary", (.06, .096, .03), (0, z * .02, z), c=.016, bevel=.004)
    k.box("glow", (.054, .012, .30), (0, .02, .80), bevel=0)
    k.joint("sheath_hilt", (0, 0, -.18), "sheath", rot=(0, 0, 0))
    hilt(k, .30)
    k.export()


PARTS = {"head": heads.ronin, "torso": torso, "leftArm": lambda: arm(1), "rightArm": lambda: arm(-1), "legs": legs, "backpack": backpack, "rightWeapon": rweapon, "leftWeapon": lweapon}
