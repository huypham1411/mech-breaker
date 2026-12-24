import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createPaint } from "./materials.js";

/** The pilot: a suit body with swappable helmet, pack and gun. Same paint channels as the mechs. */
export const PILOT_GEAR = {
  helmet: [{ id: "helmet_a", name: "Mũ chuông" }, { id: "helmet_b", name: "Mặt nạ lọc khí" }, { id: "helmet_c", name: "Mũ trinh sát" }],
  pack: [
    { id: "pack_jet", name: "Ba lô phản lực", note: "Nhảy cao và lướt xa hơn" },
    { id: "pack_ammo", name: "Thùng đạn", note: "Bắn nhanh hơn 30%" },
    { id: "pack_radio", name: "Bộ đàm gọi mech", note: "Gọi mech nhanh gấp đôi" },
  ],
  gun: [
    { id: "gun_rifle", name: "Súng trường", dmg: 9, rate: 0.13, speed: 42, spread: 0.02 },
    { id: "gun_dual", name: "Súng ngắn đôi", dmg: 7, rate: 0.085, speed: 36, spread: 0.05 },
    { id: "gun_launcher", name: "Súng phóng lựu", dmg: 52, rate: 0.95, speed: 22, spread: 0.01, splash: 2.6 },
  ],
};
export const DEFAULT_PILOT = { name: "Pilot", helmet: "helmet_a", pack: "pack_jet", gun: "gun_rifle", palette: { primary: "#d08a3c", secondary: "#2c3a44", accent: "#d9e2df", frame: "#1d2228", glow: "#6fe8ff", metalness: 0.2, roughness: 0.6 } };
const HEX = /^#[0-9a-f]{6}$/i;
const models = new Map();

export function cleanPilot(raw) {
  const out = { ...DEFAULT_PILOT, palette: { ...DEFAULT_PILOT.palette } };
  if (!raw || typeof raw !== "object") return out;
  if (typeof raw.name === "string" && raw.name.trim()) out.name = raw.name.trim().slice(0, 18);
  for (const k in PILOT_GEAR) if (PILOT_GEAR[k].some((g) => g.id === raw[k])) out[k] = raw[k];
  for (const k of ["primary", "secondary", "accent", "frame", "glow"]) if (HEX.test(raw.palette?.[k])) out.palette[k] = raw.palette[k];
  return out;
}

export async function loadPilot() {
  const loader = new GLTFLoader();
  const ids = ["body", ...Object.values(PILOT_GEAR).flat().map((g) => g.id)];
  await Promise.all(ids.map(async (id) => {
    try { models.set(id, (await loader.loadAsync(`/assets/models/pilot/${id}.glb`)).scene); } catch { console.info(`[pilot] ${id} unavailable`); }
  }));
}

const JOINTS = ["torso", "head", "rArm", "lArm", "rElbow", "lElbow", "rHip", "lHip", "rKnee", "lKnee", "rAnkle", "lAnkle"];
export function createPilot() {
  const root = new THREE.Group();
  root.name = "Pilot";
  const paint = createPaint(DEFAULT_PILOT.palette);
  const clone = (id) => {
    const o = models.get(id)?.clone(true);
    o?.traverse((n) => { if (n.isMesh) { n.material = paint.hpMats[n.material.name] || paint.hpMats.primary; n.castShadow = true; } });
    return o;
  };
  const rig = {};
  let gear = [], look = "";
  return {
    root, rig, paint,
    get ready() { return !!rig.torso; },
    /** Rebuild only what changed. */
    apply(cfg) {
      paint.apply(cfg.palette);
      const body = !rig.torso && clone("body");
      if (body) {
        root.add(body);
        for (const j of [...JOINTS, "hand_socket", "pack_socket"]) rig[j] = body.getObjectByName(j);
      }
      if (!rig.torso || look === `${cfg.helmet}|${cfg.pack}|${cfg.gun}`) return;
      look = `${cfg.helmet}|${cfg.pack}|${cfg.gun}`;
      gear.forEach((o) => o.removeFromParent());
      gear = [];
      const put = (id, parent) => { const o = clone(id); if (o) { parent.add(o); gear.push(o); } return o; };
      put(cfg.helmet, rig.head);
      put(cfg.pack, rig.pack_socket);
      const g = put(cfg.gun, rig.hand_socket);
      if (g) g.rotation.x = Math.PI / 2; // barrel along the forearm
      if (cfg.gun === "gun_dual") {
        const o = put(cfg.gun, rig.lElbow);
        if (o) { o.position.set(0, -0.27, 0.02); o.rotation.x = Math.PI / 2; }
      }
    },
    /** st: { run 0..1, phase, aim, air, dash } */
    pose(st, dt, snap) {
      if (!rig.torso) return;
      const s = Math.sin(st.phase || 0), c = Math.cos(st.phase || 0), r = st.run || 0;
      const p = {
        torso: [0.04 + 0.22 * r, s * 0.14 * r, 0], head: [-0.04 - 0.16 * r, 0, 0],
        rArm: [-0.25 + s * 0.7 * r, 0, -0.14], lArm: [-0.2 - s * 0.7 * r, 0, 0.14], rElbow: [-0.55 - 0.5 * r, 0, 0], lElbow: [-0.4 - 0.6 * r, 0, 0],
        rHip: [-0.02 - s * 0.95 * r, 0, -0.06], lHip: [0.02 + s * 0.95 * r, 0, 0.06],
        rKnee: [0.05 + Math.max(0, c) * 1.3 * r, 0, 0], lKnee: [0.05 + Math.max(0, -c) * 1.3 * r, 0, 0], rAnkle: [-0.03, 0, 0.06], lAnkle: [-0.03, 0, -0.06],
      };
      if (st.air) Object.assign(p, { rHip: [-0.5, 0, -0.1], lHip: [0.15, 0, 0.1], rKnee: [0.9, 0, 0], lKnee: [0.6, 0, 0], torso: [0.15, 0, 0] });
      if (st.dash) Object.assign(p, { torso: [0.7, 0, 0], head: [-0.5, 0, 0] });
      if (st.aim) Object.assign(p, { rArm: [-1.15 - p.torso[0], -0.12, 0], rElbow: [-0.42, 0, 0], lArm: st.dual ? [-1.15 - p.torso[0], 0.12, 0] : [-1.0 - p.torso[0], -0.55, 0.1], lElbow: [st.dual ? -0.42 : -0.75, 0, 0] });
      const k = snap ? 1 : 1 - Math.exp(-dt * 16);
      for (const j of JOINTS) for (const [i, a] of ["x", "y", "z"].entries()) rig[j].rotation[a] += (p[j][i] - rig[j].rotation[a]) * k;
    },
  };
}
