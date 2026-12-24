"""Original pilot: a dock-diver style pressure suit with a ribbed collar, asymmetric chest harness and swappable gear.
1.8 units tall. Joint names match js/pilot.js."""
import mechkit
from mechkit import *

_OUT = mechkit.OUT


def kit(name):
    mechkit.OUT = os.path.join(_OUT, "pilot")
    return Kit(name)


def body():
    k = kit("body")
    k.joint("torso", (0, .95, 0))
    # soft suit
    k.loft("frame", [E(-.05, .27, .20, p=2.3), E(.05, .25, .185, p=2.3), E(.16, .235, .175, p=2.3), E(.32, .33, .22, p=2.4), E(.44, .34, .20, p=2.4), E(.50, .20, .15, p=2.2)], bevel=0)
    k.loft("primary", [S(.20, .27, .21, z=.0, cf=.06, cb=.05), S(.34, .35, .255, z=.005, cf=.08, cb=.06), S(.455, .32, .22, z=.0, cf=.07, cb=.05)], bevel=.008, seg=3)
    # harness: one diagonal strap to an off-centre regulator
    k.beam("secondary", (-.12, .46, .115), (.09, .19, .135), (.05, .02), (.05, .02), up=(0, 0, 1), bevel=.003)
    k.lathe("accent", [(.0, .03), (.0, .046), (.03, .042), (.03, .02)], "z", 18, (.075, .30, .125), bevel=.003)
    k.cyl("glow", .018, .01, "z", (.075, .30, .158), n=14, bevel=0)
    for i in range(3):  # ribbed collar
        k.lathe("primaryAlt" if i % 2 else "secondary", [(-.012, .06), (-.012, .100 - i * .008), (.012, .100 - i * .008), (.012, .06)], "y", 20, (0, .475 + i * .02, 0), bevel=.003)
    k.loft("secondary", [S(-.03, .29, .215, cf=.05, cb=.05), S(.03, .28, .21, cf=.05, cb=.05)], bevel=.005)
    for x, z in ((.15, .04), (.15, -.04), (-.15, .0)):
        k.box("primaryAlt", (.05, .085, .065), (x, -.02, z), c=.01)
    k.box("frame", (.16, .20, .04), (0, .33, -.12), c=.01)
    k.joint("head", (0, .52, 0), "torso")
    k.cyl("frame", .055, .07, pos=(0, .01, 0), n=16)
    k.joint("pack_socket", (0, .30, -.13), "torso")
    for side, n in ((1, "l"), (-1, "r")):
        k.s = side
        k.joint(f"{n}Arm", (side * .22, .42, 0), "torso")
        k.lathe("frame", [(-.06, .02), (-.03, .065), (.03, .065), (.06, .03)], "x", 16, bevel=0)
        k.loft("frame", [E(-.29, .085, .09, p=2.2, n=16), E(-.14, .105, .11, p=2.2, n=16), E(.0, .10, .11, p=2.2, n=16)], bevel=0)
        k.loft("primary", [S(-.10, .10, .125, x=.02, cf=.03, cb=.03), S(-.01, .125, .15, x=.022, cf=.04, cb=.04), S(.055, .08, .10, x=.01, cf=.03, cb=.03)], bevel=.006, seg=3)
        k.joint(f"{n}Elbow", (0, -.28, 0), f"{n}Arm")
        k.lathe("frame", [(-.045, .02), (-.03, .05), (.03, .05), (.045, .02)], "x", 14, bevel=0)
        k.loft("frame", [E(-.21, .07, .075, p=2.2, n=16), E(.0, .085, .09, p=2.2, n=16)], bevel=0)
        k.loft("primary", [S(-.19, .088, .098, cf=.025, cb=.025), S(-.06, .108, .118, cf=.03, cb=.03)], bevel=.005, seg=3)
        k.lathe("accent", [(-.205, .035), (-.205, .052), (-.19, .052), (-.19, .035)], n=14, bevel=.002)
        k.loft("secondary", [S(-.31, .055, .06, z=.012, cf=.015), S(-.26, .072, .085, z=.004, cf=.02), S(-.205, .062, .07, cf=.02)], bevel=.006)
        k.beam("secondary", (-.03, -.235, .03), (-.035, -.29, .055), (.024, .026), (.020, .022), bevel=.003)
        if side < 0:
            k.joint("hand_socket", (0, -.27, .02), "rElbow")
        else:
            k.box("glow", (.012, .045, .04), (.056, -.12, .0), c=.004, bevel=0)  # wrist display on the left arm only
        k.joint(f"{n}Hip", (side * .10, .93, 0))
        k.lathe("frame", [(-.07, .03), (-.03, .085), (.04, .08), (.07, .03)], "x", 16, bevel=0)
        k.loft("frame", [E(-.44, .115, .125, p=2.2, n=18), E(-.22, .145, .16, p=2.2, n=18), E(.0, .165, .18, p=2.2, n=18)], bevel=0)
        k.loft("primary", [S(-.34, .06, .13, x=.052, cf=.02, cb=.02), S(-.10, .07, .16, x=.062, cf=.03, cb=.03)], bevel=.006)
        k.joint(f"{n}Knee", (0, -.43, 0), f"{n}Hip")
        k.lathe("frame", [(-.06, .02), (-.04, .064), (.04, .064), (.06, .02)], "x", 14, bevel=0)
        k.loft("primaryAlt", [S(-.055, .08, .04, z=.062, cf=.02), S(.0, .10, .05, z=.068, cf=.025), S(.055, .07, .035, z=.058, cf=.02)], bevel=.006)
        k.loft("frame", [E(-.36, .10, .11, p=2.2, n=18), E(-.14, .125, .14, z=-.012, p=2.2, n=18), E(.0, .115, .12, p=2.2, n=18)], bevel=0)
        k.loft("secondary", [S(-.42, .135, .155, z=-.002, cf=.035, cb=.03), S(-.20, .14, .165, z=-.006, cf=.04, cb=.035), S(-.17, .13, .15, z=-.006, cf=.04, cb=.035)], bevel=.006, seg=3)
        k.box("accent", (.145, .022, .17), (0, -.235, -.004), c=.03, bevel=.003)
        k.joint(f"{n}Ankle", (0, -.42, 0), f"{n}Knee")
        k.loft("secondary", [S(-.085, .11, .10, z=-.03, cf=.02), S(.03, .11, .13, z=-.005, cf=.03)], bevel=.005)
        k.loft("secondary", [S(-.09, .10, .075, z=-.035, cf=.015), S(.06, .115, .08, z=-.033, cf=.02), S(.15, .10, .055, z=-.046, cf=.025), S(.185, .06, .03, z=-.058, cf=.015)], "z", bevel=.006)
        k.box("frame", (.12, .018, .28), (0, -.071, .045), c=.03)
    k.s = 1
    k.export()


def helmet_a():
    """Bell helmet: a tall single window set low, breathing hose to one side."""
    k = kit("helmet_a")
    k.loft("primary", [E(.02, .21, .22, p=2.3), E(.08, .27, .285, z=.005, p=2.3), E(.18, .285, .30, z=.0, p=2.3), E(.27, .22, .235, z=-.01, p=2.2), E(.305, .10, .11, z=-.015, p=2.1)], bevel=.004, cuts=[((0, .145, .15), (.19, .105, .10))])
    k.loft("glow", [E(.10, .22, .235, z=.0, p=2.3), E(.19, .22, .235, z=.0, p=2.3)], bevel=0)
    k.box("frame", (.21, .018, .03), (0, .088, .135), c=.006)
    k.box("secondary", (.05, .30, .02), (0, .17, -.145), c=.006)
    k.lathe("secondary", [(-.02, .02), (-.02, .036), (.02, .036), (.02, .02)], "x", 14, (.142, .11, .03), bevel=.003)
    k.beam("frame", (.15, .10, .03), (.12, .01, .07), (.022, .022), (.022, .022), c=.4)
    k.export()


def helmet_b():
    """Respirator hood: three small round ports in a triangle over a wide filter drum."""
    k = kit("helmet_b")
    k.loft("primary", [S(.02, .19, .20, cf=.05, cb=.05), S(.10, .25, .27, cf=.07, cb=.07), S(.22, .25, .27, z=-.005, cf=.07, cb=.08), S(.295, .15, .17, z=-.02, cf=.05, cb=.05)], bevel=.008, seg=3)
    for x, y in ((-.052, .175), (.052, .175), (0, .235)):
        k.lathe("secondary", [(.11, .02), (.11, .036), (.145, .034), (.145, .024), (.125, .02)], "z", 18, (x, y, 0), bevel=.002)
        k.cyl("glow", .023, .02, "z", (x, y, .128), n=16, bevel=0)
    k.lathe("primaryAlt", [(-.075, .03), (-.075, .05), (.075, .05), (.075, .03)], "x", 16, (0, .085, .135), bevel=.004)
    for x in (-.045, 0, .045):
        k.lathe("frame", [(-.006, .04), (-.006, .054), (.006, .054), (.006, .04)], "x", 16, (x, .085, .135), bevel=0)
    k.box("accent", (.26, .02, .06), (0, .27, -.05), c=.006)
    k.export()


def helmet_c():
    """Scout cap: wedge visor and a sensor boom on one side only."""
    k = kit("helmet_c")
    k.loft("primary", [S(.02, .18, .20, z=-.01, cf=.05, cb=.05), S(.10, .23, .27, z=-.005, cf=.07, cb=.07), S(.20, .25, .30, z=-.005, cf=.08, cb=.08), S(.28, .17, .21, z=-.03, cf=.05, cb=.06)], bevel=.008, seg=3)
    k.loft("glow", [S(.125, .15, .05, z=.128, cf=(.05, .03), kf=.012), S(.175, .20, .05, z=.128, cf=(.06, .035), kf=.02)], bevel=.004)
    k.loft("secondary", [S(.178, .24, .07, z=.12, cf=(.08, .045), kf=.02), S(.20, .22, .06, z=.11, cf=(.07, .04), kf=.02)], bevel=.004)
    k.lathe("secondary", [(-.02, .02), (-.02, .045), (.025, .040), (.025, .02)], "x", 16, (-.13, .17, -.01), bevel=.004)
    k.beam("frame", (-.15, .17, -.01), (-.155, .185, .15), (.018, .022), (.016, .02))
    k.lathe("accent", [(-.03, .012), (-.03, .024), (.03, .024), (.03, .014)], "z", 14, (-.155, .185, .16), bevel=.002)
    k.cyl("frame", .004, .20, pos=(-.14, .29, -.05), rot=(-14, 0, 0), n=6, bevel=0)
    k.export()


def pack_jet():
    k = kit("pack_jet")
    k.loft("primary", [S(-.16, .15, .08, z=-.045, cf=.02, cb=.03), S(.10, .19, .11, z=-.06, cf=.02, cb=.04), S(.15, .13, .08, z=-.05, cf=.02, cb=.03)], bevel=.006, seg=3)
    for s in (1, -1):
        k.lathe("secondary", [(-.15, .03), (-.13, .042), (.12, .042), (.15, .02)], "y", 16, (s * .115, .0, -.06), bevel=.004)
        k.nozzle(.036, .08, (s * .115, -.18, -.06))
    k.box("glow", (.02, .10, .01), (0, .0, -.115), c=.003, bevel=0)
    k.export()


def pack_ammo():
    k = kit("pack_ammo")
    k.box("primary", (.24, .30, .12), (0, .0, -.06), c=.025, bevel=.008)
    for i in range(3):
        k.box("secondary", (.20, .06, .03), (0, -.09 + i * .09, -.13), c=.008)
        k.box("accent", (.03, .02, .01), (.06, -.09 + i * .09, -.147), bevel=0)
    k.lathe("primaryAlt", [(-.14, .02), (-.14, .04), (.14, .04), (.14, .02)], "x", 14, (0, .185, -.06), bevel=.004)
    k.export()


def pack_radio():
    k = kit("pack_radio")
    k.box("primary", (.19, .26, .10), (0, .0, -.05), c=.02, bevel=.007)
    k.lathe("secondary", [(-.01, .02), (.0, .075), (.02, .088), (.012, .07), (-.005, .02)], "z", 22, (-.05, .20, -.07), (-20, 180, 0), bevel=0)
    k.cyl("frame", .005, .42, pos=(.075, .33, -.07), n=6, bevel=0)
    k.box("glow", (.09, .05, .01), (0, .03, -.103), c=.004, bevel=0)
    for i in range(3):
        k.cyl("accent", .011, .02, "z", (-.05 + i * .05, -.06, -.105), n=10, bevel=0)
    k.export()


def gun_rifle():
    k = kit("gun_rifle")
    k.box("frame", (.028, .10, .04), (0, -.01, 0), (12, 0, 0), c=.006)
    k.loft("primary", [S(-.22, .035, .07, z=.055, cf=.01, cb=.01), S(-.05, .05, .095, z=.065, cf=.014, cb=.014), S(.22, .05, .085, z=.065, cf=.014, cb=.014), S(.30, .035, .06, z=.065, cf=.01, cb=.01)], "z", bevel=.004)
    k.lathe("secondary", [(-.03, .02), (-.03, .05), (.03, .05), (.03, .02)], "x", 18, (0, .0, .13), bevel=.004)
    k.lathe("frame", [(.28, .018), (.62, .015), (.62, .026), (.68, .026), (.68, .01)], "z", 12, (0, .065, 0), bevel=.002)
    k.box("glow", (.054, .012, .14), (0, .085, .10), bevel=0)
    k.box("accent", (.02, .03, .10), (0, .13, .03), c=.004)
    k.export()


def gun_dual():
    k = kit("gun_dual")
    k.box("frame", (.026, .09, .038), (0, -.01, 0), (10, 0, 0), c=.006)
    k.loft("primary", [S(-.05, .04, .065, z=.055, cf=.01, cb=.01), S(.20, .038, .06, z=.055, cf=.01, cb=.01)], "z", bevel=.004)
    k.lathe("secondary", [(.18, .012), (.18, .022), (.27, .022), (.27, .010)], "z", 8, (0, .06, 0), bevel=.002)
    k.box("glow", (.042, .010, .09), (0, .065, .08), bevel=0)
    k.export()


def gun_launcher():
    k = kit("gun_launcher")
    k.box("frame", (.03, .11, .045), (0, -.01, 0), (10, 0, 0), c=.006)
    k.lathe("primary", [(-.36, .05), (-.34, .07), (-.24, .062), (.40, .062), (.42, .078), (.50, .078), (.50, .055), (.38, .05)], "z", 8, (0, .10, 0), bevel=.005)
    k.lathe("secondary", [(-.05, .06), (-.05, .074), (.05, .074), (.05, .06)], "z", 8, (0, .10, .12), bevel=.003)
    k.box("accent", (.03, .05, .12), (.075, .13, .02), c=.006)
    k.cyl("glow", .012, .01, "z", (.075, .135, .085), n=10, bevel=0)
    k.export()


PARTS = {f.__name__: f for f in (body, helmet_a, helmet_b, helmet_c, pack_jet, pack_ammo, pack_radio, gun_rifle, gun_dual, gun_launcher)}
