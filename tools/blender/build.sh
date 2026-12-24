#!/bin/sh
# Rebuild mech parts, two Blender processes per mech at most. Usage: build.sh valkyrie [part ...]
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
D="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
m=$1; shift
run() { "$B" -b --factory-startup -P "$D/build.py" -- "$m" "$@" 2>&1 | grep -E "BUILT|FAILED|Error|line [0-9]+, in|^  [a-zA-Z]+ [0-9.]+s"; }
if [ $# -gt 0 ]; then run "$@"; else
run head torso backpack & run leftArm rightArm rightWeapon leftWeapon & run legs & wait; fi
