"""Kitbash blocks made for transforming, plus the antenna array. Mount face z=0, outward +Z.
A joint named `fold` holds the moving half; js/mechParts.js lists how far it opens."""
import mechkit
from mechkit import *

_OUT = mechkit.OUT


def kit(name):
    mechkit.OUT = os.path.join(_OUT, "kitbash")
    return Kit(name)


def transform_core():
    """Slew ring: a toothed drum that turns on a fixed base."""
    k = kit("transform_core")
    k.lathe("frame", [(0, .10), (0, .19), (.05, .19), (.05, .10)], "z", 28, bevel=.005)
    for a in range(0, 360, 60):
        t = math.radians(a)
        k.cyl("secondary", .016, .02, "z", (math.cos(t) * .168, math.sin(t) * .168, .055), n=6, bevel=.002)
    k.joint("fold", (0, 0, .05))
    k.lathe("primary", [(0, .05), (0, .145), (.07, .145), (.09, .125), (.09, .05)], "z", 24, bevel=.006)
    for a in range(0, 360, 30):
        k.box("primaryAlt", (.03, .035, .05), (-math.sin(math.radians(a)) * .15, math.cos(math.radians(a)) * .15, .035), (0, 0, a), c=.005, bevel=.002)
    k.box("accent", (.05, .19, .03), (0, 0, .095), c=.008)
    k.cyl("glow", .034, .03, "z", (0, 0, .105), n=20, bevel=0)
    k.export()


def fold_wing():
    """Wing that lies flat on the armour and swings out."""
    k = kit("fold_wing")
    k.box("frame", (.22, .10, .06), (0, 0, .03), c=.015)
    for x in (-.085, .085):
        k.lathe("secondary", [(-.018, .02), (-.018, .045), (.018, .045), (.018, .02)], "x", 16, (x, 0, .07), bevel=.003)
    k.joint("fold", (0, 0, .07))
    k.cyl("frame", .026, .13, "x", n=14)
    k.plate("primary", [(-.07, .02), (.07, .02), (.17, .30), (.12, .72), (.02, .80), (-.05, .34)], .032, "xy", (0, 0, .02), crown=.9, bevel=.006, seg=3)
    k.plate("secondary", [(-.02, .10), (.05, .10), (.11, .32), (.08, .56), (.01, .40)], .014, "xy", (0, 0, .042), bevel=.003)
    k.beam("accent", (.10, .70, .02), (.022, .785, .02), (.03, .045), (.02, .045), up=(0, 0, 1), bevel=.003)
    k.export()


def track_unit():
    """Short crawler track on a push-out mount."""
    k = kit("track_unit")
    k.box("frame", (.16, .30, .05), (0, 0, .025), c=.02)
    for y in (-.09, .09):
        k.cyl("secondary", .028, .10, "z", (0, y, .08), n=14)
    k.joint("fold", (0, 0, .17))
    r, h = .075, .20
    top = [(math.cos(math.radians(a)) * r, h + math.sin(math.radians(a)) * r) for a in range(0, 181, 20)]
    k.plate("frame", top + [(-z, -y) for z, y in top], .15, "zy", bevel=.006)
    for i in range(10):
        y = -h + i * 2 * h / 9
        for s in (1, -1):
            k.box("primaryAlt", (.17, .028, .022), (0, y, s * (r + .003)), c=.003, bevel=.002)
    for s in (1, -1):
        for a in (30, 60, 90, 120, 150):
            t = math.radians(a)
            k.box("primaryAlt", (.17, .028, .022), (0, s * (h + math.sin(t) * r), math.cos(t) * r), (-s * a, 0, 0), c=.003, bevel=.002)
    for y in (-h, 0, h):
        k.cyl("secondary", .045, .172, "x", (0, y, 0), n=16)
        k.cyl("accent", .018, .182, "x", (0, y, 0), n=6, bevel=.002)
    k.export()


def nose_cone():
    """Faceted prow folded up against the armour, flips forward."""
    k = kit("nose_cone")
    k.box("frame", (.20, .12, .06), (0, 0, .03), c=.015)
    k.joint("fold", (0, 0, .07))
    k.cyl("frame", .034, .24, "x", n=16)
    k.loft("primary", [S(.02, .22, .10, z=.03, cf=.03, cb=.02), S(.20, .20, .11, z=.03, cf=.035, cb=.02), S(.46, .12, .08, z=.02, cf=.025, cb=.015), S(.66, .03, .025, z=.0, cf=.006, cb=.006)], bevel=.007, seg=3)
    k.box("glow", (.10, .035, .02), (0, .30, .078), (10, 0, 0), c=.005, bevel=0)
    for s in (1, -1):
        k.plate("secondary", [(.09, .04), (.17, .06), (.13, .24), (.085, .30)] if s > 0 else [(-.09, .04), (-.085, .30), (-.13, .24), (-.17, .06)], .025, "xy", (0, 0, .03), bevel=.004)
    k.export()


def v_antenna():
    """Survey mast cluster: three unequal masts and a side dish."""
    k = kit("v_antenna")
    k.box("frame", (.18, .09, .05), (0, 0, .025), c=.015)
    k.box("primary", (.13, .11, .06), (0, .01, .06), c=.018, bevel=.006)
    for x, h, r in ((-.045, .22, .008), (.0, .40, .007), (.045, .30, .009)):
        k.cyl("secondary", r * 2, .04, pos=(x, .08, .06), n=10, bevel=.002)
        k.cyl("frame", r, h, pos=(x, .08 + h / 2, .06), n=8, bevel=0)
        k.box("accent", (r * 4, .022, r * 4), (x, .08 + h, .06), c=.003, bevel=.001)
    k.lathe("secondary", [(-.01, .012), (.0, .045), (.018, .055), (.010, .04), (-.004, .012)], "x", 18, (.075, .05, .07), bevel=0)
    k.cyl("glow", .010, .012, "z", (-.04, .0, .094), n=12, bevel=0)
    k.export()


PARTS = {f.__name__: f for f in (transform_core, fold_wing, track_unit, nose_cone, v_antenna)}
