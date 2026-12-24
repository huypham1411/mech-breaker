/** Joint rotations (radians, XYZ) per studio pose. Arms are described for the left side unless split by L/R. */
export const POSES = {
  idle: {
    torso: [-0.03, 0, 0], head: [0.04, 0, 0],
    rArm: [-0.05, -0.1, -0.13], lArm: [-0.05, 0.12, 0.13], rElbow: [-0.3, 0, 0], lElbow: [-0.16, 0, 0],
    rHip: [-0.07, -0.3, -0.21], lHip: [-0.07, 0.3, 0.21], rKnee: [0.14, 0, 0.02], lKnee: [0.14, 0, -0.02],
    rAnkle: [-0.07, -0.05, 0.19], lAnkle: [-0.07, 0.05, -0.19], lift: 0, weapon: 0,
  },
  combat: {
    torso: [0.08, 0.3, 0], head: [0.02, -0.28, 0],
    rArm: [-1.2, 0.05, -0.12], lArm: [-0.5, -0.1, 0.34], rElbow: [-0.32, 0, 0], lElbow: [-0.95, 0, 0],
    rHip: [0.32, -0.42, -0.24], lHip: [-0.8, 0.2, 0.2], rKnee: [0.12, 0, 0], lKnee: [1.0, 0, 0],
    rAnkle: [-0.44, 0, 0.2], lAnkle: [-0.2, 0, -0.2], lift: 0, weapon: 0.62,
  },
  boost: {
    torso: [0.24, 0, 0], head: [-0.24, 0, 0],
    rArm: [0.25, 0, -0.42], lArm: [0.25, 0, 0.42], rElbow: [-0.5, 0, 0], lElbow: [-0.5, 0, 0],
    rHip: [0.1, -0.12, -0.12], lHip: [-0.45, 0.12, 0.12], rKnee: [0.5, 0, 0], lKnee: [0.95, 0, 0],
    rAnkle: [0.5, 0, 0], lAnkle: [0.4, 0, 0], lift: 0.42, weapon: 0,
  },
};

const JOINTS = ["torso", "head", "rArm", "lArm", "rElbow", "lElbow", "rHip", "lHip", "rKnee", "lKnee", "rAnkle", "lAnkle"];

/** Blend the rig toward a pose. k = 1 snaps. */
export function applyPose(rig, pose, k = 1) {
  for (const j of JOINTS) {
    const n = rig[j];
    if (!n || !pose[j]) continue;
    const [x, y, z] = pose[j];
    n.rotation.x += (x - n.rotation.x) * k;
    n.rotation.y += (y - n.rotation.y) * k;
    n.rotation.z += (z - n.rotation.z) * k;
  }
}
