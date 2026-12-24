import * as THREE from "three";
import { getModel } from "./modelLibrary.js";
import { POSES, applyPose } from "./poses.js";

export const PAD_Y = 0.08;

export function createSockets(root) {
  const s = { root };
  for (const k of ["legs", "torso", "head", "leftArm", "rightArm", "backpack"]) {
    s[k] = new THREE.Group();
    s[k].name = `socket_${k}`;
  }
  s.legs.position.set(0, 1.9, 0);
  s.torso.position.set(0, 1.95, 0);
  s.head.position.set(0, 0.99, 0.02);
  s.rightArm.position.set(-0.56, 0.78, 0.02);
  s.leftArm.position.set(0.56, 0.78, 0.02);
  s.backpack.position.set(0, 0.7, -0.28);
  root.add(s.legs, s.torso);
  s.torso.add(s.head, s.rightArm, s.leftArm, s.backpack);
  return s;
}

/** Remove built parts. Blender geometry is shared by every clone, so it is kept. */
export function clearParts(sockets) {
  for (const s of Object.values(sockets)) {
    for (const c of [...s.children]) {
      if (!c.userData.isPart) continue;
      c.traverse((o) => o.geometry && !o.userData.sharedGeometry && o.geometry.dispose());
      s.remove(c);
    }
  }
}

/** Build `parts` into `sockets` and return the joint references used by poses. */
export function assemble(sockets, parts, mats, hpMats, lod = false) {
  clearParts(sockets);
  const make = (slot) => {
    const style = parts[slot];
    if (!style || style === "none") return null;
    const o = getModel(style, slot, hpMats, lod);
    if (!o) return null; // still loading, or the file is missing
    o.userData.isPart = true;
    o.userData.slot = slot;
    o.traverse((n) => (n.userData.slot = slot));
    return o;
  };
  const place = (slot, socket) => {
    const o = make(slot);
    if (o) socket.add(o);
    return o;
  };
  const stub = (socket, r, h, x, y) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), mats.frame);
    m.position.set(x, y, 0);
    m.userData.isPart = true;
    socket.add(m);
  };
  if (parts.torso === "none") stub(sockets.torso, 0.13, 0.9, 0, 0.5);
  if (parts.legs === "none") [-0.28, 0.28].forEach((x) => stub(sockets.legs, 0.065, 1.78, x, -0.9));

  const legs = place("legs", sockets.legs);
  const torso = place("torso", sockets.torso);
  const head = place("head", sockets.head);
  const backpack = place("backpack", sockets.backpack);
  const rArm = place("rightArm", sockets.rightArm);
  const lArm = place("leftArm", sockets.leftArm);
  const rHand = rArm?.getObjectByName("hand_socket");
  const rightWeapon = rHand && place("rightWeapon", rHand);
  let leftWeapon = null;
  if (lArm && (leftWeapon = make("leftWeapon"))) {
    // Ronin's second blade hangs in a hip scabbard; the others mount on the forearm
    const sheathed = leftWeapon.getObjectByName("sheath");
    (sheathed ? sockets.torso : lArm.getObjectByName("forearm_socket")).add(leftWeapon);
  }
  const find = (o, n) => o?.getObjectByName(n) || undefined;
  const grip = find(rightWeapon, "grip");
  return {
    torso: sockets.torso, head: sockets.head, rArm: sockets.rightArm, lArm: sockets.leftArm,
    rElbow: find(rArm, "elbow_pivot"), lElbow: find(lArm, "elbow_pivot"),
    rHip: find(legs, "right_hip"), lHip: find(legs, "left_hip"),
    rKnee: find(legs, "right_knee"), lKnee: find(legs, "left_knee"),
    rAnkle: find(legs, "right_ankle"), lAnkle: find(legs, "left_ankle"),
    grip, gripRest: grip?.rotation.x ?? 0, spin: find(rightWeapon, "spin"),
    partObjects: { head, torso, legs, backpack, rightArm: rArm, leftArm: lArm, rightWeapon, leftWeapon },
  };
}

const box = new THREE.Box3();
/** Root height that puts the lowest foot vertex on y = floor in the given pose. */
export function measureGround(root, sockets, rig, pose, floor = PAD_Y) {
  applyPose(rig, typeof pose === "string" ? POSES[pose] : pose);
  root.updateMatrixWorld(true);
  box.setFromObject(sockets.legs, true);
  return box.isEmpty() ? 0 : floor - (box.min.y - root.position.y);
}
