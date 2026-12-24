// Halcyon folding study: plain blocks, real joints, measured clearances.
// Body space is the standing robot: +y up, +z front. As a vehicle the body lies on its back: feet lead, chest is the roof.
import * as THREE from "three";

const C = { black: 0x1b1d22, red: 0x8e1420, gold: 0xc79a3a, steel: 0x6d747d, tyre: 0x33363b, white: 0xdfe8ef, blade: 0xaab3bd };
const HP = Math.PI / 2;
export const NAMES = { robot: "Robot", rover: "Xe địa hình", jet: "Máy bay", sub: "Tàu ngầm", side: "Đỡ bên hông", guard: "Đỡ phía trước" };

// ---- joint values ---------------------------------------------------------------------------------------------------
const ROBOT = {
  lie: 0, height: 1.9, stance: 0.06,
  sh_l: -0.1, el_l: -0.25, sh_r: 0, el_r: -HP, hand_l: 0, hand_r: 0,
  boom: 2.45, yaw: HP, lift: -0.8, open: 0, rifleOn: "hand",
  head: 0, foot: 0, ankle: 0, blade: 0, bladeIn: 0,
  pod: 0, podOut: 0, fw: 0, fwOut: 0, fwTwist: 0, fwDrop: 0, rw: 0, rwOut: 0, rwTwist: 0,
  door: 0, wTwist: 0, wing: 0, wExt: 0, fin: 0, finTwist: 0, finOut: 0,
};
const step = (label, dur, set) => ({ label, dur, set });
// robot -> sealed hull (which is also the submarine without its planes)
const FOLD = [
  step("Hạ súng, khóa vào hông phải", 0.5, { el_r: 0 }),
  step("Tay phải nhả súng, bàn tay rút vào cẳng tay", 0.35, { rifleOn: "hip", hand_r: 1 }),
  step("Tay khớp ở vai đưa khiên vòng ra trước", 0.6, { boom: -0.552, stance: 0, sh_l: 0, el_l: 0 }),
  step("Khiên xoay vào trước ngực, thu bàn tay trái", 0.5, { yaw: 0, hand_l: 1 }),
  step("Khiên kéo dài và khóa vào ngực", 0.4, { lift: -0.55, open: 1 }),
  step("Đầu thụt vào ngực, động cơ lật ra sau", 0.5, { head: 1, pod: 1 }),
  step("Bật nhẹ lên khỏi mặt đất", 0.35, { height: 2.35 }),
  step("Ngả thân, chân thành đầu xe", 0.7, { lie: 1 }),
  step("Duỗi bàn chân", 0.3, { foot: 1, ankle: 1 }),
  step("Trượt hai giáp ống chân khép thành mũi", 0.45, { blade: 1, bladeIn: 1 }),
];
const HULL = FOLD.reduce((s, f) => ({ ...s, ...f.set }), { ...ROBOT });
const MODULE = {
  sub: { height: 1.15, podOut: 1, finTwist: 1, finOut: 1 },
  jet: { height: 1.75, wTwist: 1, wing: 1, wExt: 1, fin: 1, door: 1, fw: 1, fwOut: 1, rw: 1, rwOut: 1 },
  rover: { height: 0.7, door: 1, fw: 1, fwOut: 1, fwTwist: 1, fwDrop: 1, rw: 1, rwOut: 1, rwTwist: 1 },
};
const GUARDS = {
  side: [step("Khiên kéo dài, lộ lưới phản đạn", 0.25, { open: 1, lift: -0.9 })],
  guard: [step("Tay phải hạ súng", 0.2, { el_r: 0 }), step("Tay khớp đưa khiên vòng ra trước", 0.3, { boom: 0, sh_l: 0, el_l: 0 }), step("Khiên xoay chắn trước thân", 0.25, { yaw: 0 }), step("Khiên kéo dài, lộ lưới phản đạn", 0.2, { open: 1, lift: -0.7 })],
};
export const FORMS = { robot: ROBOT, ...Object.fromEntries(Object.entries(MODULE).map(([k, m]) => [k, { ...HULL, ...m }])),
  ...Object.fromEntries(Object.entries(GUARDS).map(([k, g]) => [k, g.reduce((s, f) => ({ ...s, ...f.set }), { ...ROBOT })])) };

// Modules leave in the reverse of the order they come out; what both forms share does not move.
const ORDER = [
  ["Tách cánh lái", ["finOut"], "Kéo cánh lái vào"], ["Xoay cánh lái", ["finTwist", "fin"], "Xoay cánh lái về"],
  ["Mở cửa khoang bánh", ["door"], "Đóng cửa khoang bánh"], ["Bốn bánh trượt ra khỏi khoang", ["fw", "rw", "fwOut", "rwOut"], "Bốn bánh trượt vào khoang"],
  ["Xoay bánh, hạ giảm xóc", ["fwDrop", "fwTwist", "rwTwist"], "Xoay bánh nằm phẳng, thu giảm xóc"],
  ["Lật tấm cánh nằm ngang", ["wTwist"], "Lật tấm cánh dựng lại"], ["Mở cánh", ["wing"], "Khép cánh"], ["Kéo dài cánh và ống đẩy", ["wExt", "podOut"], "Rút ngắn cánh và ống đẩy"],
];
function moduleSteps(a, b) {
  const out = [];
  const clear = Math.max(a.height, b.height, 1.2);
  if (clear > a.height) out.push(step("Nâng thân", 0.3, { height: clear }));
  const run = (list, dir) => {
    for (const [label, keys, undo] of list) {
      const set = {};
      for (const k of keys) if ((b[k] - a[k]) * dir > 0) set[k] = b[k];
      if (Object.keys(set).length) out.push(step(dir < 0 ? undo : label, 0.35, set));
    }
  };
  run([...ORDER].reverse(), -1);
  run(ORDER, 1);
  if (clear > b.height) out.push(step("Hạ xuống", 0.3, { height: b.height }));
  return out;
}
/** Key poses from one form to another: [{label, dur, pose}], first entry is the start. */
export function route(from, to) {
  if (from === to) return [{ label: NAMES[to], dur: 0, pose: FORMS[to] }];
  // guarding is a robot stance, so anything else goes through the plain robot
  if ((from in GUARDS && to !== "robot") || (to in GUARDS && from !== "robot")) return [...route(from, "robot"), ...route("robot", to).slice(1)];
  if (to === "robot") {
    const fwd = route("robot", from);
    return fwd.map((k, i) => ({ label: i ? "Lùi bước: " + fwd[fwd.length - i].label : NAMES[from], dur: i ? fwd[fwd.length - i].dur : 0, rev: true, pose: fwd[fwd.length - 1 - i].pose }));
  }
  let pose = { ...FORMS[from] };
  const keys = [{ label: NAMES[from], dur: 0, pose }];
  const steps = to in GUARDS ? GUARDS[to] : from === "robot" ? [...FOLD, ...moduleSteps(HULL, FORMS[to])] : moduleSteps(FORMS[from], FORMS[to]);
  for (const s of steps) keys.push({ label: s.label, dur: s.dur, pose: (pose = { ...pose, ...s.set }) });
  return keys;
}
export function mix(a, b, t, rev) {
  const e = t * t * (3 - 2 * t), o = {};
  // A part changes hands while both locks touch it: at the start of a step, or at its end when the step runs backwards.
  for (const k in a) o[k] = typeof a[k] === "string" ? ((rev ? t >= 1 : t > 0) ? b[k] : a[k]) : a[k] + (b[k] - a[k]) * e;
  return o;
}
export function sample(keys, u) {
  const total = keys.reduce((s, k) => s + k.dur, 0);
  let t = u * total;
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].dur || i === keys.length - 1) return { pose: mix(keys[i - 1].pose, keys[i].pose, Math.min(1, t / keys[i].dur), keys[i].rev), index: i, label: keys[i].label };
    t -= keys[i].dur;
  }
  return { pose: keys[0].pose, index: 0, label: keys[0].label };
}

// ---- blocks ---------------------------------------------------------------------------------------------------------
export class Fold {
  constructor() {
    this.root = new THREE.Group();
    this.parts = [];
    this.j = {};
    const J = (name, parent, x = 0, y = 0, z = 0) => {
      const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); g.userData.home = g.position.clone();
      return (this.j[name] = g);
    };
    const mat = {};
    for (const k in C) mat[k] = new THREE.MeshStandardMaterial({ color: C[k], roughness: 0.55, metalness: k === "white" || k === "tyre" ? 0.1 : 0.35 });
    mat.white.emissive = new THREE.Color(0x9fd4ee); mat.white.emissiveIntensity = 0.5;
    const add = (name, parent, geo, m, p, solid = true) => {
      const mesh = new THREE.Mesh(geo, mat[m]); mesh.position.set(...p); mesh.castShadow = mesh.receiveShadow = true; mesh.name = name;
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: m === "black" ? 0x59606b : 0x14161a })));
      parent.add(mesh);
      if (solid) this.parts.push({ name, mesh, hull: hullOf(geo) });
      return mesh;
    };
    const B = (name, parent, s, p, m = "black") => add(name, parent, new THREE.BoxGeometry(...s), m, p);
    const W = (name, parent, r, w) => { const g = new THREE.CylinderGeometry(r, r, w, 14); g.rotateX(HP); const t = add(name, parent, g, "tyre", [0, 0, 0]);
      const h = new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 14); h.rotateX(HP); add(name + "_hub", t, h, "gold", [0, 0, 0], false); };

    J("body", this.root); const base = J("base", this.j.body, 0, -1.9, 0);
    B("pelvis", base, [0.56, 0.24, 0.3], [0, 1.92, 0]);
    B("waist", base, [0.4, 0.16, 0.28], [0, 2.12, 0], "steel");
    B("chest", base, [0.8, 0.72, 0.52], [0, 2.57, 0.03]);
    B("latch", base, [0.24, 0.4, 0.07], [0, 2.4, 0.335], "gold");
    B("backpan", base, [1.14, 0.62, 0.03], [0, 2.3, -0.51]);
    B("backspine", base, [0.03, 0.5, 0.26], [0, 2.32, -0.37], "steel");
    const hd = J("head", base, 0, 3.0, 0);
    B("head", hd, [0.26, 0.32, 0.28], [0, 0.19, 0.02]);
    add("eyes", hd, new THREE.BoxGeometry(0.2, 0.04, 0.02), "white", [0, 0.2, 0.17], false);

    for (const s of [1, -1]) {
      const e = s > 0 ? "_l" : "_r", red = s < 0 ? "red" : "black";
      // arm
      const sh = J("sh" + e, base, s * 0.66, 2.72, 0.03);
      B("upper" + e, sh, [0.22, 0.5, 0.2], [0, -0.22, 0], "steel");
      const el = J("el" + e, sh, 0, -0.5, 0);
      B("fore" + e, el, [0.24, 0.46, 0.22], [0, -0.24, 0], red);
      const hn = J("hand" + e, el, 0, -0.47, 0);
      B("hand" + e, hn, [0.14, 0.18, 0.14], [0, -0.09, 0], "steel");
      // shoulder plate = tail fin / stern plane
      const len = s > 0 ? 0.7 : 0.4, fin = J("fin" + e, base, s * 0.85, s > 0 ? 2.72 : 3.0, 0.03), ft = J("ft" + e, fin);
      B("fin" + e, ft, [0.05, len, 0.3], [0, len / 2, 0], s > 0 ? "red" : "black");
      add("finarm" + e, base, new THREE.BoxGeometry(0.26, 0.07, 0.07), "gold", [s * 0.76, s > 0 ? 2.75 : 2.98, 0.03], false);
      // hip plate = wing
      const w = J("wing" + e, base, s * 0.47, 1.86, -0.265), wt = J("wt" + e, w);
      B("wing" + e, wt, [0.05, 0.88, 0.34], [0, -0.44, 0]);
      B("wext" + e, J("wx" + e, wt), [0.03, 0.58, 0.28], [0, -0.57, 0], "red");
      // leg
      const hip = J("hip" + e, base, s * 0.22, 1.84, 0);
      B("thigh" + e, hip, [0.28, 0.76, 0.28], [0, -0.42, 0], s > 0 ? "red" : "black");
      B("shin" + e, hip, [0.28, 0.84, 0.28], [0, -1.25, 0], "steel");
      B("calfpan" + e, hip, [0.5, 0.6, 0.03], [s * 0.05, -1.21, -0.37]);
      B("fdoor" + e, J("fd" + e, hip, s * 0.38, -1.21, -0.4), [0.02, 0.56, 0.18], [0, 0, 0.095]);
      B("rdoor" + e, J("rd" + e, base, s * 0.595, 2.3, -0.54), [0.02, 0.58, 0.18], [0, 0, 0.095]);
      const an = J("ankle" + e, hip, 0, -1.7, 0);
      B("foot" + e, an, [0.24, 0.13, 0.5], [0, -0.07, 0.08]);
      B("blade" + e, J("blade" + e, hip, 0, -1.15, 0.22), [0.21, 0.78, 0.07], [0, 0, 0], s > 0 ? "black" : "red");
      // front wheel in the calf, rear wheel under the back pan
      const fw = J("fw" + e, hip, s * 0.12, -1.54, -0.27); const fo = J("fo" + e, fw, -s * 0.05, 0.33, 0);
      W("fwheel" + e, fo, 0.27, 0.12);
      const rw = J("rw" + e, base, s * 0.34, 2.76, -0.42); const ro = J("ro" + e, rw, -s * 0.05, -0.45, 0);
      W("rwheel" + e, ro, 0.28, 0.12);
      for (const [g, o, n] of [[fw, fo, "fl"], [rw, ro, "rl"]]) {
        const l = add(n + e, g, new THREE.BoxGeometry(0.06, 1, 0.06), "gold", [0, 0, 0], false); (this.links ||= []).push([l, o]);
      }
      // engine
      const pd = J("pod" + e, base, s * 0.14, 2.98, -0.42), po = J("po" + e, pd);
      B("pod" + e, po, [0.18, 0.32, 0.18], [0, -0.18, 0], "steel");
      add("glow" + e, po, new THREE.BoxGeometry(0.13, 0.02, 0.13), "white", [0, -0.35, 0], false);
    }
    B("scabbard", base, [0.08, 1.2, 0.12], [0.66, 0.88, 0.11], "gold");
    this.rifle = J("rifle", base);
    B("rifle", this.rifle, [0.1, 1.15, 0.14], [0, -0.52, 0.09]);
    B("rifle_mag", this.rifle, [0.07, 0.16, 0.12], [0, -0.4, 0.2], "gold");
    // Shoulder boom: a post on the right shoulder, one link, and the shield hinged on its rear edge.
    add("post", base, new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12), "gold", [-0.72, 2.87, 0.03], false);
    const boom = J("boom", base, -0.72, 2.85, 0.03), L = 0.458;
    B("boom", boom, [0.07, 0.07, L], [0, 0, L / 2], "gold");
    const yaw = J("yaw", boom, 0, 0, L);
    B("hanger", yaw, [0.04, 0.62, 0.04], [0, -0.3, 0], "gold");
    this.shield = J("shield", yaw, 0.48, 0, 0);
    for (const s of [1, -1]) {
      const sg = new THREE.Shape([[-0.44, 0], [0.44, 0], [0.44, s * 0.32], [0.2, s * 0.62], [-0.2, s * 0.62], [-0.44, s * 0.32]].map((p) => new THREE.Vector2(...p)));
      const g = new THREE.ExtrudeGeometry(sg, { depth: 0.06, bevelEnabled: false }); g.translate(0, 0, -0.03);
      add("leaf" + (s > 0 ? "_u" : "_d"), J("leaf" + (s > 0 ? "_u" : "_d"), this.shield), g, s > 0 ? "red" : "black", [0, 0, 0]);
    }
    B("lattice", this.shield, [0.8, 0.98, 0.02], [0, 0, -0.045], "white");
    for (let i = -3; i <= 3; i++) for (const q of [1, -1]) { const b = add("bar", this.shield, new THREE.BoxGeometry(0.018, 0.5, 0.012), "steel", [i * 0.11, 0, -0.03], false); b.rotation.z = q * 0.5; }

    // where each held part locks: taken from the pose in which it is handed over, so nothing jumps
    this.lock = {};
    const at = (label) => route("robot", "sub").find((k) => k.label === label).pose;
    this.pose(at("Hạ súng, khóa vào hông phải")); this.lock.rifle = this.inBase(this.rifle);
    this.pose(ROBOT);
  }
  inBase(o) { this.root.updateMatrixWorld(true); return this.j.base.matrixWorld.clone().invert().multiply(o.matrixWorld); }

  pose(p) {
    const j = this.j, rot = (n, x, y, z) => j[n].rotation.set(x, y, z);
    const off = (n, x, y, z) => j[n].position.copy(j[n].userData.home).add(new THREE.Vector3(x, y, z));
    j.body.position.y = p.height; rot("body", -HP * p.lie, 0, 0);
    off("head", 0, -0.46 * p.head, 0);
    for (const e of ["_l", "_r"]) {
      const s = e === "_l" ? 1 : -1;
      rot("sh" + e, p["sh" + e], 0, 0); rot("el" + e, p["el" + e], 0, 0); off("hand" + e, 0, 0.2 * p["hand" + e], 0);
      rot("fin" + e, HP * p.fin, 0, 0); rot("ft" + e, 0, HP * p.finTwist, 0); off("fin" + e, s * 0.12 * p.finOut, 0, 0);
      rot("wing" + e, 0, 0, s * 1.75 * p.wing); rot("wt" + e, 0, HP * p.wTwist, 0); off("wx" + e, 0, -0.52 * p.wExt, 0);
      rot("hip" + e, 0, 0, s * p.stance); rot("ankle" + e, HP * p.foot, 0, 0); off("ankle" + e, 0, -0.18 * p.ankle, 0);
      off("blade" + e, -s * 0.11 * p.bladeIn, -0.78 * p.blade, 0);
      rot("fw" + e, 0, 0, -s * HP * p.fw); off("fw" + e, 0, 0, -0.15 * p.fwDrop); off("fo" + e, 0, 0.27 * p.fwOut, 0); rot("fo" + e, HP * p.fwTwist, 0, 0);
      rot("rw" + e, 0, 0, s * HP * p.rw); off("ro" + e, 0, -0.16 * p.rwOut, 0); rot("ro" + e, HP * p.rwTwist, 0, 0);
      rot("fd" + e, 0, s * 1.5 * Math.PI * p.door, 0); rot("rd" + e, 0, s * 1.5 * Math.PI * p.door, 0);
      rot("pod" + e, Math.PI * p.pod, 0, 0); off("po" + e, 0, -0.18 * p.podOut, 0);
    }
    const place = (o, parent, m) => { parent.add(o); m.decompose(o.position, o.quaternion, o.scale); };
    if (p.rifleOn === "hand") place(this.rifle, j.el_r, new THREE.Matrix4().makeTranslation(0, -0.52, 0));
    else place(this.rifle, j.base, this.lock.rifle);
    rot("boom", 0, -p.boom, 0); rot("yaw", 0, p.boom - p.yaw, 0); off("shield", 0, p.lift, 0);
    off("leaf_u", 0, 0.23 * p.open, 0); off("leaf_d", 0, -0.23 * p.open, 0);
    for (const [l, o] of this.links) { l.position.copy(o.position).multiplyScalar(0.5); l.scale.y = o.position.length(); l.rotation.z = Math.atan2(-o.position.x, o.position.y); }
    this.root.updateMatrixWorld(true);
  }

  /** Overlapping block pairs (depth in body units; the robot is 3.35 tall) and how far anything goes below ground. */
  clashes(tol = 0.012) {
    const hulls = this.parts.map((p) => worldHull(p.hull, p.mesh.matrixWorld)), out = [];
    let low = Infinity;
    for (const h of hulls) for (const v of h.v) low = Math.min(low, v.y);
    for (let a = 0; a < hulls.length; a++) for (let b = a + 1; b < hulls.length; b++) {
      const A = this.parts[a].name, B = this.parts[b].name;
      if (joined(A, B)) continue;
      if (hulls[a].c.distanceTo(hulls[b].c) > hulls[a].r + hulls[b].r) continue;
      const d = depth(hulls[a], hulls[b]);
      if (d > tol) out.push([A, B, +d.toFixed(3)]);
    }
    return { out, low };
  }
}

// Pairs that are meant to touch: hinge neighbours, and parts that slide into a hollow sleeve.
const PAIRS = [["pelvis", "waist"], ["waist", "chest"], ["chest", "latch"], ["backpan", "backspine"], ["backpan", "rdoor"], ["calfpan", "fdoor"], ["head", "chest"], ["upper", "fore"], ["hand", "fore"], ["wext", "wing"],
  ["pelvis", "thigh"], ["thigh", "shin"], ["shin", "foot"], ["shin", "blade"], ["rifle", "rifle_mag"], ["rifle", "hand_r"], ["rifle_mag", "hand_r"], ["leaf_u", "leaf_d"], ["leaf_u", "lattice"], ["leaf_d", "lattice"], ["latch", "lattice"], ["boom", "hanger"], ["hanger", "leaf_u"], ["hanger", "leaf_d"], ["hanger", "lattice"]];
const joined = (a, b) => PAIRS.some(([p, q]) => {
  const hit = (n, k) => n === k || n === k + "_l" || n === k + "_r";
  const side = (n) => (/_(l|r)$/.test(n) ? n.slice(-1) : "");
  if (!((hit(a, p) && hit(b, q)) || (hit(a, q) && hit(b, p)))) return false;
  return !side(a) || !side(b) || side(a) === side(b);
});

function hullOf(geo) {
  const p = geo.attributes.position, v = [], seen = new Set(), n = [], ns = new Set(), e = [], es = new Set();
  const key = (q) => q.toArray().map((c) => (Math.round(c * 1e3) / 1e3 + 0).toFixed(3)).join();
  const idx = geo.index, tri = [];
  for (let i = 0; i < p.count; i++) { const q = new THREE.Vector3().fromBufferAttribute(p, i); if (!seen.has(key(q))) { seen.add(key(q)); v.push(q); } }
  for (let i = 0; i < (idx ? idx.count : p.count); i++) tri.push(new THREE.Vector3().fromBufferAttribute(p, idx ? idx.getX(i) : i));
  const uniq = (list, set, d) => { d.normalize(); if (d.lengthSq() < 0.5) return; if (d.x < -1e-3 || (Math.abs(d.x) < 1e-3 && (d.y < -1e-3 || (Math.abs(d.y) < 1e-3 && d.z < 0)))) d.negate(); if (!set.has(key(d))) { set.add(key(d)); list.push(d); } };
  for (let i = 0; i < tri.length; i += 3) uniq(n, ns, tri[i + 1].clone().sub(tri[i]).cross(tri[i + 2].clone().sub(tri[i])));
  const eg = new THREE.EdgesGeometry(geo, 10).attributes.position;
  for (let i = 0; i < eg.count; i += 2) uniq(e, es, new THREE.Vector3().fromBufferAttribute(eg, i + 1).sub(new THREE.Vector3().fromBufferAttribute(eg, i)));
  return { v, n, e };
}
function worldHull(h, m) {
  const v = h.v.map((q) => q.clone().applyMatrix4(m)), c = v.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / v.length);
  return { v, n: h.n.map((q) => q.clone().transformDirection(m)), e: h.e.map((q) => q.clone().transformDirection(m)), c, r: Math.max(...v.map((q) => q.distanceTo(c))) };
}
function depth(a, b) {
  let best = Infinity;
  const test = (ax) => {
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const q of a.v) { const d = q.dot(ax); a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
    for (const q of b.v) { const d = q.dot(ax); b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    best = Math.min(best, a1 - b0, b1 - a0);
    return best > 0;
  };
  for (const x of a.n) if (!test(x)) return 0;
  for (const x of b.n) if (!test(x)) return 0;
  const x = new THREE.Vector3();
  for (const p of a.e) for (const q of b.e) { x.crossVectors(p, q); if (x.lengthSq() > 1e-4 && !test(x.normalize())) return 0; }
  return best;
}
