import flyers as f
PARTS = {"head": f.t_head, "torso": f.t_torso, "leftArm": lambda: f.t_arm(1), "rightArm": lambda: f.t_arm(-1), "legs": f.t_legs, "backpack": f.t_backpack, "rightWeapon": f.t_rweapon, "leftWeapon": f.t_lweapon}
