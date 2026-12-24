"""Original head designs. Each has a readable face: brow, eyes set in a dark recess, cheeks and jaw."""
from mechkit import *


def neck(k, r=.075):
    k.lathe("frame", [(-.06, r + .01), (0, r), (0, r - .008), (.03, r - .008), (.03, r), (.05, r), (.05, r - .01), (.12, r - .01)], n=20)


def valkyrie():
    """Winged helm: full-width visor split by a nose ridge, low wing blades swept back from the temples."""
    k = Kit("sigrun_head")
    neck(k)
    h = k.loft("primary", [E(.06, .27, .29, z=-.02), E(.14, .33, .37, z=-.01), E(.22, .345, .39, z=0), E(.30, .29, .34, z=-.01), E(.36, .18, .23, z=-.03), E(.38, .08, .11, z=-.04)],
               bevel=.006, seg=2, cuts=[((0, .13, .21), (.27, .19, .22))])
    k.loft("frame", [E(.04, .22, .25, z=.0), E(.23, .27, .32, z=.01)], bevel=0)
    # helm spine and brow
    k.plate("secondary", [(.19, .245), (.185, .31), (.09, .385), (-.08, .40), (-.24, .33), (-.20, .29), (0, .30), (.12, .27)], .06, "zy", bevel=.010, seg=3)
    # nose ridge down to a pointed jaw
    k.loft("primary", [S(.085, .035, .05, z=.205, cf=.012, kf=.012), S(.17, .032, .05, z=.215, cf=.012, kf=.014), S(.255, .07, .06, z=.195, cf=.02, kf=.012)], bevel=.004)
    k.loft("primary", [S(-.045, .06, .07, z=.155, cf=.02, kf=.02), S(.02, .13, .11, z=.155, cf=.045, kf=.025), S(.10, .17, .10, z=.15, cf=.05, kf=.025)], bevel=.007, seg=3)

    def side():
        k.beam("primary", (.0, .238, .222), (.165, .262, .10), (.05, .07), (.045, .06), up=(0, 1, 0), bevel=.006)
        k.beam("glow", (.020, .172, .207), (.142, .192, .118), (.012, .034), (.012, .016), up=(0, 1, 0), c=.2, bevel=.002)
        k.beam("frame", (.022, .135, .20), (.142, .150, .12), (.02, .014), (.02, .012), up=(0, 1, 0), bevel=.002)
        k.loft("primary", [S(-.01, .035, .11, x=.105, z=.10, cf=.012), S(.07, .055, .17, x=.142, z=.085, cf=(.02, .05)), S(.155, .045, .13, x=.160, z=.06, cf=.018)], bevel=.007, seg=3)
        for i in range(2):
            k.beam("frame", (.035, .035 + i * .026, .212), (.075, .043 + i * .026, .180), (.012, .010), (.012, .010), up=(0, 1, 0), bevel=0)
        k.cyl("primaryAlt", .058, .035, "x", (.175, .20, -.02), n=22)
        k.cyl("gold", .036, .045, "x", (.178, .20, -.02), n=18)
        for i, (L, y) in enumerate(((.34, .05), (.27, .015), (.20, -.02))):  # layered wing blades
            k.plate("primary" if i != 1 else "secondary", [(.03, .195 + y), (.0, .235 + y), (-L * .6, .285 + y * 1.9), (-L, .30 + y * 2.4), (-L * .55, .235 + y * 1.4)], .018, "zy", (.196 + i * .006, 0, 0), (0, -9, -8), bevel=.004)
        k.ink(h, [(.08, .5, -.25), (.08, .5, .1)], (0, -1, 0))
        k.ink(h, [(.2, .13, -.3), (0, .13, -.3)], (0, 0, 1))
    k.both(side)
    k.export()


def bastion():
    """Siege helm: one large rangefinder lens beside two small ones, under an armoured brow, above a filter jaw."""
    k = Kit("bastion_head")
    k.lathe("frame", [(-.22, .16), (-.12, .16), (-.12, .13), (-.05, .13)], n=22)
    h = k.loft("primary", [S(-.09, .36, .38, z=.01, cf=.08, cb=.08), S(.0, .46, .48, z=.02, cf=.10, cb=.10), S(.12, .46, .49, z=.01, cf=.10, cb=.11), S(.20, .36, .38, z=-.02, cf=.09, cb=.10), S(.235, .24, .26, z=-.03, cf=.06, cb=.07)],
               bevel=.010, seg=3, cuts=[((0, .035, .25), (.35, .135, .22))])
    k.box("frame", (.36, .15, .10), (0, .03, .13), c=.01)
    k.loft("primary", [S(.10, .43, .16, z=.225, cf=(.10, .08)), S(.165, .38, .15, z=.18, cf=(.10, .07))], bevel=.011, seg=3)
    k.box("accent", (.10, .022, .02), (-.09, .132, .30), c=.004, bevel=.002)
    # lens cluster
    for x, y, r in ((.075, .035, .056), (-.055, .058, .027), (-.055, .002, .027), (-.125, .03, .022)):
        k.lathe("primaryAlt", [(.17, r + .012), (.245, r + .012), (.255, r + .004), (.235, r - .002), (.17, r - .002)], "z", 24, (x, y, 0), bevel=.002)
        k.cyl("glow", r * .72, .02, "z", (x, y, .228), n=20, bevel=.003)
    # filter jaw
    k.loft("primaryAlt", [S(-.17, .20, .14, z=.18, cf=(.05, .04)), S(-.10, .31, .20, z=.20, cf=(.09, .07)), S(-.045, .34, .17, z=.20, cf=(.09, .07))], bevel=.010, seg=3)
    k.vent(.13, .075, (0, -.105, .302), (8, 0, 0), n=3, rim="frame", slat="secondary", depth=.03, t=.012)

    def side():
        k.lathe("secondary", [(.20, .03), (.20, .062), (.30, .062), (.31, .05), (.29, .03)], "z", 18, (.135, -.115, -.05), (0, 22, 0), bevel=.004)
        k.cyl("primaryAlt", .080, .06, "x", (.225, .03, -.02), n=8, bevel=.006)
        k.cyl("frame", .044, .075, "x", (.228, .03, -.02), n=18)
        k.box("primary", (.045, .15, .20), (.215, -.07, .05), (0, 0, 8), c=.02)
        k.ink(h, [(.12, .4, .1), (.12, .4, -.3)], (0, -1, 0), .006)
        k.screw((.165, .13, .306))
    k.both(side)
    # periscope on one shoulder of the helm
    k.loft("secondary", [S(.16, .08, .13, x=-.15, z=-.03, cf=.015), S(.29, .07, .11, x=-.15, z=-.03, cf=.015)], bevel=.007)
    k.box("glow", (.045, .022, .02), (-.15, .262, .024), c=.004, bevel=.002)
    k.cyl("frame", .008, .20, pos=(-.15, .36, -.06), n=8, bevel=0)
    k.export()


def ronin():
    """Lacquered mask: two pairs of slit eyes, split mandible, one crescent crest set off-centre."""
    k = Kit("ronin_head")
    neck(k, .072)
    h = k.loft("primary", [E(.05, .23, .27, z=-.02, p=2.8), E(.14, .30, .37, z=-.01, p=2.8), E(.23, .31, .39, z=0, p=2.6), E(.31, .25, .32, z=-.02, p=2.5), E(.355, .13, .19, z=-.05)],
               bevel=.006, seg=2, cuts=[((0, .125, .21), (.235, .20, .22))])
    k.loft("frame", [E(.03, .19, .23, z=.01), E(.23, .235, .31, z=.01)], bevel=0)
    k.loft("frame", [S(-.05, .07, .08, z=.13, cf=.02), S(.03, .15, .12, z=.13, cf=.04), S(.12, .20, .12, z=.12, cf=.05)], bevel=.006)
    # mask centre: long nose blade
    k.loft("secondary", [S(.075, .022, .04, z=.21, cf=.006, kf=.012), S(.16, .038, .05, z=.215, cf=.012, kf=.014), S(.262, .06, .05, z=.195, cf=.02, kf=.01)], bevel=.004)

    def side():
        k.beam("primary", (.002, .236, .188), (.150, .262, .085), (.07, .062), (.06, .05), up=(0, 1, 0), bevel=.007)
        k.beam("glow", (.024, .176, .208), (.128, .212, .120), (.012, .022), (.012, .010), up=(0, 1, 0), c=.2, bevel=.002)
        k.beam("glow", (.034, .138, .198), (.112, .160, .130), (.012, .012), (.012, .006), up=(0, 1, 0), c=.2, bevel=.001)
        # split mandible: two hooked plates with a gap between them
        k.loft("primaryAlt", [S(-.06, .040, .06, x=.026, z=.180, cf=.010), S(.01, .066, .10, x=.040, z=.172, cf=.020), S(.105, .078, .09, x=.052, z=.162, cf=.022)], bevel=.006, seg=3)
        k.loft("primary", [S(-.03, .030, .12, x=.098, z=.09, cf=.01), S(.07, .045, .17, x=.130, z=.08, cf=(.016, .05)), S(.16, .040, .13, x=.146, z=.055, cf=.015)], bevel=.006, seg=3)
        for i in range(3):  # overlapping neck lames
            k.plate("primaryAlt" if i % 2 else "primary", [(-.19 - i * .014, .20 - i * .06), (.0, .20 - i * .06), (-.01, .145 - i * .06), (-.215 - i * .014, .13 - i * .06)], .02, "zy", (.160 + i * .013, 0, 0), (0, 0, 10), bevel=.005)
        k.cyl("frame", .034, .03, "x", (.165, .20, .0), n=18)
        k.ink(h, [(.05, .5, -.3), (.05, .2, -.4)], (0, 0, 1))
    k.both(side)
    # single crescent crest, rooted over one temple
    c0, R = (-.01, .36), .20
    arc = [(c0[0] + math.cos(a) * R, c0[1] + math.sin(a) * R) for a in [math.radians(d) for d in range(-62, 99, 16)]]
    inner = [(c0[0] - .035 + math.cos(a) * R * .80, c0[1] + .015 + math.sin(a) * R * .80) for a in [math.radians(d) for d in range(90, -60, -16)]]
    k.plate("secondary", arc + inner, .016, "xy", (-.03, -.02, .17), (-14, 0, 12), bevel=.003)
    k.loft("frame", [S(.255, .085, .08, x=.055, z=.135, cf=.02), S(.325, .055, .05, x=.055, z=.135, cf=.015)], bevel=.006)
    k.export()
