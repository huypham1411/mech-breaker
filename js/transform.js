import * as THREE from "three";

/**
 * Transform sequences as plain data, so they can be edited in the studio and saved with a build.
 * Each step moves joints to absolute angles (degrees) in `rot`; joints named xf_* are offsets from
 * their folded rest angle, with an optional shift [rx, ry, rz, x, y, z]. `dock` carries a hand-held part
 * to a place on the torso [x, y, z, rx, ry, rz], such as a shield closing over a hull. `pitch` leans the whole body, `lift` raises it. Steps play in order.
 */
export const TRANSFORMS = {
  flight: {
    name: "Dạng bay",
    steps: [
      { name: "Nhún và gập tay", dur: 0.35, pitch: 0, lift: 0.25, rot: { torso: [0, 0, 0], rArm: [10, 0, -6], lArm: [10, 0, 6], rElbow: [-8, 0, 0], lElbow: [-8, 0, 0], rHip: [-20, 0, -4], lHip: [-20, 0, 4], rKnee: [40, 0, 0], lKnee: [40, 0, 0], grip: [-90, 0, 0] } },
      { name: "Bung cánh", dur: 0.4, pitch: 25, lift: 0.7, rot: { xf_wingL: [0, 0, 64], xf_wingR: [0, 0, -64], xf_tipL: [0, 0, 14], xf_tipR: [0, 0, -14] } },
      { name: "Lật mũi", dur: 0.45, pitch: 60, lift: 0.9, rot: { xf_nose: [180, 0, 0], head: [-58, 0, 0] } },
      { name: "Duỗi chân, lao đi", dur: 0.35, pitch: 86, lift: 0.8, rot: { rHip: [4, 0, -2], lHip: [4, 0, 2], rKnee: [0, 0, 0], lKnee: [0, 0, 0], rAnkle: [62, 0, 0], lAnkle: [62, 0, 0], xf_tail: [12, 0, 0] } },
    ],
  },
  soar: {
    name: "Chim bay",
    kind: "flight",
    steps: [
      { name: "Bật lên, mở khóa", dur: 0.3, pitch: -6, lift: 0.35, rot: { torso: [0, 0, 0], rArm: [14, 0, -10], lArm: [14, 0, 10], rElbow: [-6, 0, 0], lElbow: [-6, 0, 0], rHip: [-30, 0, -4], lHip: [-30, 0, 4], rKnee: [62, 0, 0], lKnee: [62, 0, 0], grip: [-90, 0, 0] } },
      { name: "Xòe cánh", dur: 0.45, pitch: 20, lift: 0.8, rot: { xf_wingL: [0, 0, 66], xf_wingR: [0, 0, -66], xf_tipL: [0, 0, 10], xf_tipR: [0, 0, -10] } },
      { name: "Lật mỏ qua đầu", dur: 0.45, pitch: 58, lift: 1, rot: { xf_nose: [184, 0, 0], head: [12, 0, 0] } },
      { name: "Gập chân, xòe đuôi", dur: 0.4, pitch: 84, lift: 0.9, rot: { rHip: [6, 0, -3], lHip: [6, 0, 3], rKnee: [6, 0, 0], lKnee: [6, 0, 0], rAnkle: [58, 0, 0], lAnkle: [58, 0, 0], rArm: [16, 0, -4], lArm: [16, 0, 4], xf_tail: [-14, 0, 0] } },
    ],
  },
  strider: {
    name: "Chim săn chạy bộ",
    kind: "run",
    steps: [
      { name: "Hạ người", dur: 0.35, pitch: 18, lift: -0.3, rot: { torso: [0, 0, 0], rHip: [-72, 0, -7], lHip: [-72, 0, 7], rKnee: [92, 0, 0], lKnee: [92, 0, 0], rAnkle: [-38, 0, 0], lAnkle: [-38, 0, 0] } },
      { name: "Chồm tới", dur: 0.4, pitch: 52, lift: -0.52, rot: { rHip: [-124, 0, -8], lHip: [-124, 0, 8], rKnee: [108, 0, 0], lKnee: [108, 0, 0], rAnkle: [-36, 0, 0], lAnkle: [-36, 0, 0], rArm: [26, 0, -10], lArm: [26, 0, 10], rElbow: [-34, 0, 0], lElbow: [-34, 0, 0], grip: [-44, 0, 0] } },
      { name: "Bung mỏ làm đầu", dur: 0.45, pitch: 52, lift: -0.52, rot: { xf_nose: [226, 0, 0], head: [22, 0, 0], xf_wingL: [0, 0, 6], xf_wingR: [0, 0, -6], xf_tail: [-24, 0, 0] } },
    ],
  },
  jet: {
    name: "Máy bay",
    kind: "flight",
    steps: [
      { name: "Bật lên, tháo khiên", dur: 0.4, pitch: 10, lift: 0.5, rot: { torso: [0, 0, 0], rArm: [0, 0, 0], lArm: [0, 0, 0], rElbow: [0, 0, 0], lElbow: [0, 0, 0], rHip: [-24, 0, 0], lHip: [-24, 0, 0], rKnee: [40, 0, 0], lKnee: [40, 0, 0], grip: [0, 0, 0] } },
      { name: "Bung cánh", dur: 0.45, pitch: 45, lift: 0.8, rot: { xf_wingL: [0, 0, 62], xf_wingR: [0, 0, -62], xf_tipL: [0, 0, -168], xf_tipR: [0, 0, 168], head: [-20, 0, 0] } },
      { name: "Đóng nắp khung", dur: 0.5, pitch: 88, lift: 0.9, dock: { leftWeapon: [0, 0.92, -0.42, 0, 90, 0], rightWeapon: [0, 0.3, 0.42, -90, 0, 0] }, rot: { xf_jaw: [0, 0, -52], xf_wheelFL: [0, -90, 0, 0.26, -0.12, -0.05], xf_wheelFR: [0, 90, 0, -0.26, -0.12, -0.05], xf_wheelRL: [0, -90, 0, 0.16, 0, -0.05], xf_wheelRR: [0, 90, 0, -0.16, 0, -0.05], rHip: [0, 0, 0], lHip: [0, 0, 0], rKnee: [0, 0, 0], lKnee: [0, 0, 0], rAnkle: [62, 0, 0], lAnkle: [62, 0, 0] } },
    ],
  },
  sub: {
    name: "Tàu ngầm",
    kind: "dive",
    steps: [
      { name: "Tháo khiên, khép chân", dur: 0.4, pitch: 20, lift: 0.1, rot: { torso: [0, 0, 0], rArm: [0, 0, 6], lArm: [0, 0, -6], rElbow: [0, 0, 0], lElbow: [0, 0, 0], rHip: [0, 0, 5], lHip: [0, 0, -5], rKnee: [0, 0, 0], lKnee: [0, 0, 0], grip: [0, 0, 0] } },
      { name: "Nằm xuống, đóng thân", dur: 0.55, pitch: 90, lift: -0.4, dock: { leftWeapon: [0, 0.94, -0.42, 0, 90, 0], rightWeapon: [0, 0.3, 0.38, -90, 0, 0] }, rot: { xf_jaw: [0, 0, -58], xf_wheelFL: [0, 0, 90, 0.22, -0.2, 0], xf_wheelFR: [0, 0, -90, -0.22, -0.2, 0], xf_wheelRL: [0, 0, 90, 0.14, 0, 0], xf_wheelRR: [0, 0, -90, -0.14, 0, 0], rAnkle: [70, 0, -20], lAnkle: [70, 0, 20] } },
      { name: "Nâng tháp, bật chân vịt", dur: 0.4, pitch: 90, lift: -0.4, rot: { xf_tower: [0, 0, 0, 0.14, 0, 0], xf_wingL: [0, 0, 70, 0, -0.35, 0], xf_wingR: [0, 0, -70, 0, -0.35, 0], xf_ductL: [0, 0, 0, 0.2, -0.3, 0], xf_ductR: [0, 0, 0, -0.2, -0.3, 0] } },
    ],
  },
  rover: {
    name: "Xe địa hình",
    kind: "run",
    steps: [
      { name: "Hạ người, tháo khiên", dur: 0.4, pitch: 25, lift: -0.3, rot: { torso: [0, 0, 0], rArm: [10, 0, 0], lArm: [10, 0, 0], rElbow: [-20, 0, 0], lElbow: [-20, 0, 0], rHip: [-60, 0, 0], lHip: [-60, 0, 0], rKnee: [80, 0, 0], lKnee: [80, 0, 0], grip: [0, 0, 0] } },
      { name: "Hạ bốn bánh", dur: 0.5, pitch: 88, lift: -1.2, rot: { xf_wheelFL: [0, 0, 0, 0.06, 0.1, 0.3], xf_wheelFR: [0, 0, 0, -0.06, 0.1, 0.3], xf_wheelRL: [0, 0, 0, 0.06, 0, 0], xf_wheelRR: [0, 0, 0, -0.06, 0, 0], rHip: [-30, 0, -6], lHip: [-30, 0, 6], rKnee: [34, 0, 0], lKnee: [34, 0, 0], rAnkle: [60, 0, 0], lAnkle: [60, 0, 0] } },
      { name: "Đóng nắp, dựng pháo", dur: 0.5, pitch: 88, lift: -1.2, dock: { leftWeapon: [0, 0.88, -0.42, 0, 90, 0], rightWeapon: [-0.2, -0.1, -0.53, -90, 0, 0] }, rot: { xf_jaw: [0, 0, -62] } },
    ],
  },
  // Not a vehicle: the shield comes off its forearm mount and is held in front to block and reflect shots
  guard: {
    name: "Giơ khiên",
    kind: "guard",
    steps: [{ name: "Giơ khiên", dur: 0.25, pitch: 0, lift: 0, dock: { leftWeapon: [0.26, 0.34, 0.88, 0, -80, 0] }, rot: { lArm: [-42, 0, -8], lElbow: [-52, 0, 0] } }],
  },
  crawler: {
    name: "Dạng xe xích",
    steps: [
      { name: "Hạ trọng tâm", dur: 0.4, pitch: 0, lift: -0.3, rot: { rHip: [-55, 0, -4], lHip: [-55, 0, 4], rKnee: [80, 0, 0], lKnee: [80, 0, 0], rAnkle: [-25, 0, 0], lAnkle: [-25, 0, 0], torso: [8, 0, 0] } },
      { name: "Quỳ lên bánh xích", dur: 0.5, pitch: 0, lift: -1.22, rot: { rHip: [-38, 0, -6], lHip: [-38, 0, 6], rKnee: [128, 0, 0], lKnee: [128, 0, 0], rAnkle: [40, 0, 0], lAnkle: [40, 0, 0], torso: [4, 0, 0] } },
      { name: "Vươn cần cẩu", dur: 0.5, pitch: 0, lift: -1.22, rot: { xf_boom: [62, 0, 0], xf_hook: [-48, 0, 0], rArm: [-50, 0, -10], lArm: [-20, 0, 12], rElbow: [-30, 0, 0], lElbow: [-60, 0, 0] } },
    ],
  },
  // Any mech carrying folding kitbash blocks: the blocks move, the body steps are free to edit
  custom: {
    name: "Biến hình tự do",
    steps: [
      { name: "Thu người", dur: 0.35, pitch: 0, lift: -0.15, rot: { rHip: [-24, 0, -5], lHip: [-24, 0, 5], rKnee: [44, 0, 0], lKnee: [44, 0, 0], rAnkle: [-20, 0, 0], lAnkle: [-20, 0, 0] } },
      { name: "Mở khối", dur: 0.5, pitch: 0, lift: -0.15, rot: { torso: [14, 0, 0], head: [-10, 0, 0] } },
    ],
  },
};
export const JOINT_NAMES = ["torso", "head", "rArm", "lArm", "rElbow", "lElbow", "rHip", "lHip", "rKnee", "lKnee", "rAnkle", "lAnkle", "grip", "xf_nose", "xf_wingL", "xf_wingR", "xf_tipL", "xf_tipR", "xf_tail", "xf_boom", "xf_hook", "xf_jaw", "xf_tower", "xf_ductL", "xf_ductR", "xf_wheelFL", "xf_wheelFR", "xf_wheelRL", "xf_wheelRR"];
const DOCKS = ["leftWeapon", "rightWeapon"];
const D = Math.PI / 180;
const clamp = THREE.MathUtils.clamp;
const ease = (x) => x * x * (3 - 2 * x);
export const cloneSequence = (s) => JSON.parse(JSON.stringify(s));
export const duration = (seq) => seq.steps.reduce((a, s) => a + s.dur, 0);

/** Accept only a well-formed sequence from a saved file. */
export function cleanSequence(raw, base) {
  if (!raw || !Array.isArray(raw.steps) || !raw.steps.length) return null;
  const num = (v, d, lo, hi) => (Number.isFinite(v) ? clamp(v, lo, hi) : d);
  return {
    name: base.name,
    steps: raw.steps.slice(0, 12).filter((s) => s && typeof s === "object").map((s, i) => {
      const rot = {};
      for (const j of JOINT_NAMES) if (Array.isArray(s.rot?.[j]) && [3, 6].includes(s.rot[j].length)) rot[j] = s.rot[j].map((v, i) => (i < 3 ? num(v, 0, -360, 360) : num(v, 0, -2, 2)));
      const dock = {};
      for (const slot of DOCKS) if (Array.isArray(s.dock?.[slot]) && s.dock[slot].length === 6) dock[slot] = s.dock[slot].map((v, i) => (i < 3 ? num(v, 0, -4, 4) : num(v, 0, -360, 360)));
      return { name: String(s.name || `Bước ${i + 1}`).slice(0, 40), dur: num(s.dur, 0.4, 0.05, 5), pitch: num(s.pitch, 0, -180, 180), lift: num(s.lift, 0, -2, 4), rot, ...(Object.keys(dock).length && { dock }) };
    }),
  };
}

/** Collect the folding joints of an assembled rig. The sequence comes from the backpack, which owns the folding parts. */
export function bindTransform(rig, parts, presets, folds = false, want = null) {
  const nodes = {};
  for (const o of Object.values(rig.partObjects)) o?.traverse((n) => {
    if (n.name.startsWith("xf_")) nodes[n.name] = { n, rest: n.rotation.toArray().slice(0, 3), at: n.position.clone() };
  });
  const docks = {};
  for (const slot of DOCKS) {
    const n = rig.partObjects[slot];
    if (n) docks[slot] = { n, at: n.position.clone(), q: n.quaternion.clone() };
  }
  const own = [].concat(presets[parts.backpack]?.transform || []);
  const ids = own.length && Object.keys(nodes).length ? own : folds ? ["custom"] : [];
  return { ids, id: ids.includes(want) ? want : ids[0] || null, nodes, docks };
}

const PIVOT = new THREE.Vector3(0, 2, 0), v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
const M = new THREE.Matrix4(), W = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3(), eu = new THREE.Euler();
/** Slide a hand-held part from its mount toward a place on the torso, k = 0..1. */
function dockPart(rig, d, to, k) {
  d.n.position.copy(d.at);
  d.n.quaternion.copy(d.q);
  if (!k) return;
  d.n.parent.updateWorldMatrix(true, false);
  rig.torso.updateWorldMatrix(true, false);
  M.compose(p.set(to[0], to[1], to[2]), q.setFromEuler(eu.set(to[3] * D, to[4] * D, to[5] * D)), one);
  M.premultiply(rig.torso.matrixWorld).premultiply(W.copy(d.n.parent.matrixWorld).invert()).decompose(p, q, sc);
  d.n.position.lerp(p, k);
  d.n.quaternion.slerp(q, k);
}
/**
 * Pose the rig at time `at` seconds into the sequence, starting from `pose`.
 * Returns the body offset { pitch, y, z } for the caller to place the root.
 */
export function applyTransform(rig, xf, seq, pose, at) {
  const cur = {};
  const start = (j) => (j.startsWith("xf_") ? [0, 0, 0, 0, 0, 0] : j === "grip" ? [rig.gripRest, rig.grip?.rotation.y || 0, rig.grip?.rotation.z || 0] : (pose[j] || [0, 0, 0]).slice());
  const docked = {};
  let pitch = 0, lift = 0, t = at;
  for (const s of seq.steps) {
    const k = ease(clamp(t / s.dur, 0, 1));
    for (const [j, r] of Object.entries(s.rot)) {
      const c = (cur[j] ??= start(j));
      for (let i = 0; i < c.length; i++) if (!(j === "grip" && i)) c[i] += ((r[i] ?? 0) * (i < 3 ? D : 1) - c[i]) * k;
    }
    for (const [slot, to] of Object.entries(s.dock || {})) docked[slot] = { to, k };
    pitch += (s.pitch - pitch) * k;
    lift += (s.lift - lift) * k;
    t -= s.dur;
  }
  for (const [j, r] of Object.entries(cur)) {
    const x = xf.nodes[j];
    if (x) x.n.rotation.set(x.rest[0] + r[0], x.rest[1] + r[1], x.rest[2] + r[2]), x.n.position.set(x.at.x + r[3], x.at.y + r[4], x.at.z + r[5]);
    else if (rig[j]) rig[j].rotation.set(...r);
  }
  for (const [slot, d] of Object.entries(xf.docks || {})) dockPart(rig, d, docked[slot]?.to, docked[slot]?.k || 0);
  xf.blocks?.(ease(clamp(at / duration(seq), 0, 1)));
  // Lean about the hips, not the feet
  v.copy(PIVOT).applyAxisAngle(X, pitch * D);
  return { pitch: pitch * D, y: PIVOT.y - v.y + lift, z: -v.z };
}
export function foldTransform(xf) {
  for (const x of Object.values(xf.nodes)) x.n.rotation.set(...x.rest), x.n.position.copy(x.at);
  for (const d of Object.values(xf.docks || {})) d.n.position.copy(d.at), d.n.quaternion.copy(d.q);
  xf.blocks?.(0);
}
