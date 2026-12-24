import flyers as f
PARTS = {"head": f.h_head, "torso": f.h_torso, "leftArm": lambda: f.h_arm(1), "rightArm": lambda: f.h_arm(-1), "legs": f.h_legs, "backpack": f.h_backpack, "rightWeapon": f.h_rweapon, "leftWeapon": f.h_lweapon}
