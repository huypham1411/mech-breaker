import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Original harbour-works district: breakable buildings and small swarm drones. All geometry is built here. */
const V = () => new THREE.Vector3();
const tint = new THREE.Color();
function part(geo, color, x = 0, y = 0, z = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  g.rotateZ(rz).rotateY(ry).translate(x, y, z);
  tint.set(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([tint.r, tint.g, tint.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
const box = (w, h, d, c, x, y, z, ry, rz) => part(new THREE.BoxGeometry(w, h, d), c, x, y, z, ry, rz);
const cyl = (r0, r1, h, c, x, y, z, n = 14, ry, rz) => part(new THREE.CylinderGeometry(r0, r1, h, n), c, x, y, z, ry, rz);
const WALL = ["#8c6f5e", "#6f7f86", "#9a917c", "#5f6f66"], ROOF = "#3f464d", GLASS = "#b9d3cf", TRIM = "#d1b06a", DARK = "#2a2f35";

const KINDS = {
  // Saw-tooth workshop
  shed(c) {
    const g = [box(6, 2.6, 4.2, c, 0, 1.3, 0), box(6.2, 0.25, 4.4, DARK, 0, 0.12, 0), box(2, 1.9, 0.1, ROOF, -1.4, 0.95, 2.12), box(1.4, 0.7, 0.1, GLASS, 1.6, 1.6, 2.12)];
    for (let i = -1; i <= 1; i++) g.push(box(2.15, 0.16, 4.3, ROOF, i * 2 - 0.1, 3.0, 0, 0, 0.42), box(0.12, 0.85, 4.2, GLASS, i * 2 + 0.92, 3.0, 0));
    return { g, w: 6, d: 4.2, h: 3.4, hp: 260 };
  },
  // Stepped office with window bands
  office(c) {
    const g = [box(4, 3.4, 4, c, 0, 1.7, 0), box(3, 2.2, 3, c, -0.4, 4.5, -0.4), box(4.15, 0.2, 4.15, TRIM, 0, 3.45, 0), box(3.15, 0.18, 3.15, TRIM, -0.4, 5.65, -0.4), box(1, 0.6, 0.8, DARK, -0.6, 6.0, -0.7)];
    for (const y of [0.9, 1.95, 2.95]) g.push(box(4.06, 0.42, 3.4, GLASS, 0, y, 0), box(3.4, 0.42, 4.06, GLASS, 0, y, 0));
    for (const y of [4.2, 5.1]) g.push(box(3.06, 0.38, 2.5, GLASS, -0.4, y, -0.4), box(2.5, 0.38, 3.06, GLASS, -0.4, y, -0.4));
    return { g, w: 4, d: 4, h: 5.6, hp: 320 };
  },
  // Twin silos with a bridge
  silo(c) {
    const g = [cyl(1.3, 1.3, 4.6, c, -1.5, 2.3, 0), cyl(1.3, 1.3, 5.4, c, 1.5, 2.7, 0), cyl(0.3, 1.36, 0.7, ROOF, -1.5, 4.95, 0), cyl(0.3, 1.36, 0.7, ROOF, 1.5, 5.75, 0), box(3, 0.3, 0.7, DARK, 0, 4.2, 0), box(6, 0.3, 3, DARK, 0, 0.15, 0)];
    for (const x of [-1.5, 1.5]) for (const y of [1.2, 2.6, 3.9]) g.push(cyl(1.36, 1.36, 0.14, TRIM, x, y, 0));
    return { g, w: 5.6, d: 2.7, h: 5.2, hp: 280 };
  },
  // Water tank on legs
  tank(c) {
    const g = [cyl(1.5, 1.35, 1.9, c, 0, 4.5, 0, 12), cyl(0.15, 1.6, 0.8, ROOF, 0, 5.85, 0, 12), cyl(1.56, 1.56, 0.14, TRIM, 0, 4.0, 0, 12), cyl(0.18, 0.18, 3.6, DARK, 0, 1.8, 0, 8)];
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.push(box(0.2, 3.7, 0.2, DARK, x, 1.85, z));
    for (const y of [1.2, 2.5]) g.push(box(2.1, 0.12, 0.12, DARK, 0, y, 1), box(2.1, 0.12, 0.12, DARK, 0, y, -1), box(0.12, 0.12, 2.1, DARK, 1, y, 0), box(0.12, 0.12, 2.1, DARK, -1, y, 0));
    return { g, w: 2.4, d: 2.4, h: 5.4, hp: 140 };
  },
};
const PLAN = [["shed", 11, 7, 0.2], ["office", -12, 9, 0], ["silo", 0, 17, 0], ["tank", 7, 13, 0.4], ["shed", -20, -3, 1.57], ["office", 21, -4, 0.3], ["shed", 13, -13, -0.3], ["silo", -11, -15, 0.8],
  ["tank", -5, -21, 0], ["office", 4, -23, 0.1], ["office", -19, 18, 0.6], ["shed", 18, 21, 0.8], ["silo", 27, 9, 1.4], ["tank", -27, 8, 0], ["shed", -25, -17, 0.9], ["office", 25, -19, 0.2], ["shed", 3, 29, 0]];

const DRONES = {
  // Three-ring floater
  flier: { hp: 26, speed: 5.2, y: 1.5, dmg: 16, geo: () => mergeGeometries([cyl(0.2, 0.3, 0.26, "#59414f", 0, 0, 0, 8), part(new THREE.IcosahedronGeometry(0.13, 0), "#ffcf5a", 0, -0.02, 0.24),
    ...[0, 1, 2].flatMap((i) => { const a = (i * Math.PI * 2) / 3; return [part(new THREE.TorusGeometry(0.21, 0.045, 5, 12).rotateX(Math.PI / 2), "#a7a19a", Math.sin(a) * 0.46, 0.05, Math.cos(a) * 0.46), box(0.07, 0.06, 0.36, "#3a3f46", Math.sin(a) * 0.26, 0.03, Math.cos(a) * 0.26, a)]; })]) },
  // Two-wheeled saw cart
  roller: { hp: 44, speed: 4.1, y: 0.42, dmg: 22, geo: () => mergeGeometries([box(0.42, 0.3, 0.62, "#6b7a4a", 0, 0.05, 0), box(0.5, 0.12, 0.3, "#3a3f46", 0, 0.24, -0.08), box(0.3, 0.07, 0.04, "#ffcf5a", 0, 0.1, 0.32),
    ...[-1, 1].flatMap((s) => [part(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 10).rotateZ(Math.PI / 2), "#2c3036", s * 0.34, 0, 0), part(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 6).rotateZ(Math.PI / 2), "#c98b3a", s * 0.34, 0, 0)])]) },
};
const MAX = 40;

export function createCity({ group, random, burst, blast, play, covers }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.08 });
  const kinds = {};
  let buildings = [], falling = [];
  const rubbleGeo = mergeGeometries(Array.from({ length: 16 }, (_, i) => {
    const a = i * 2.4, r = 0.25 + (i / 16) * 1.7, s = 0.9 - (i / 16) * 0.5;
    return box(s * 1.3, s * 0.7, s, [ROOF, WALL[i % 4], DARK][i % 3], Math.sin(a) * r, s * 0.25, Math.cos(a) * r, a, (i % 5) * 0.2 - 0.4);
  }));

  function reset() {
    for (const b of buildings) b.m.removeFromParent(), b.rubble?.removeFromParent();
    buildings = []; falling = [];
    covers.length = 0;
    PLAN.forEach(([kind, x, z, a], i) => {
      const id = `${kind}${i % 4}`;
      if (!kinds[id]) { const k = KINDS[kind](WALL[i % 4]); kinds[id] = { ...k, geo: mergeGeometries(k.g) }; }
      const k = kinds[id], m = new THREE.Mesh(k.geo, mat);
      m.position.set(x, 0, z);
      m.rotation.y = a;
      m.castShadow = m.receiveShadow = true;
      group.add(m);
      const b = { x, z, c: Math.cos(a), s: Math.sin(a), hw: k.w / 2, hd: k.d / 2, h: k.h, hp: k.hp, maxHp: k.hp, m, building: true };
      buildings.push(b);
      covers.push(b);
    });
  }
  const at = V();
  function damage(b, n) {
    if (!b.building || b.hp <= 0) return false;
    b.hp -= n;
    if (b.hp > 0) return false;
    covers.splice(covers.indexOf(b), 1);
    falling.push({ b, t: 0, lean: random() * 6.28 });
    for (let i = 0; i < 3; i++) burst(at.set(b.x + (random() - 0.5) * b.hw, 1 + random() * b.h, b.z + (random() - 0.5) * b.hd), 14, 0xb8a894, 7, 2.6);
    blast(at.set(b.x, 1, b.z), Math.max(b.hw, b.hd) * 1.5, 0xc9b79a);
    b.rubble = new THREE.Mesh(rubbleGeo, mat);
    b.rubble.position.set(b.x, 0, b.z);
    b.rubble.scale.set(b.hw / 1.7, 0.01, b.hd / 1.7);
    b.rubble.rotation.y = b.m.rotation.y;
    b.rubble.receiveShadow = true;
    group.add(b.rubble);
    play("boom");
    return true;
  }

  // ------------------------------------------------------------- drones
  const inst = Object.fromEntries(Object.entries(DRONES).map(([k, d]) => {
    const m = new THREE.InstancedMesh(d.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }), MAX);
    m.frustumCulled = false;
    m.count = 0;
    group.add(m);
    return [k, m];
  }));
  const drones = [];
  function spawn(kind, x, z, scale) {
    if (drones.filter((d) => d.kind === kind).length >= MAX) return;
    const k = DRONES[kind];
    drones.push({ drone: true, kind, name: kind === "flier" ? "Drone bay" : "Drone cưa", pos: new THREE.Vector3(x, k.y - 0.8, z), vel: V(), hp: Math.round(k.hp * scale), maxHp: Math.round(k.hp * scale), dmg: k.dmg * scale, p: { armor: 1 }, partHp: {}, broken: {},
      scale: 0.33, radius: 0.55, team: 1, yaw: 0, hurt: 0, iframes: 0, stun: 0, bite: 1 + random(), seed: random() * 6.28, sp: 0 });
  }
  const dummy = new THREE.Object3D(), white = new THREE.Color(1, 1, 1), hot = new THREE.Color(4, 1.6, 1);
  /** Swarm steering: chase, keep apart, bite on contact. */
  function step(dt, time, prey, hit, pushOut) {
    for (const d of drones) {
      const k = DRONES[d.kind];
      d.hurt = Math.max(0, d.hurt - dt); d.stun = Math.max(0, d.stun - dt); d.bite -= dt;
      const dx = prey.pos.x - d.pos.x, dz = prey.pos.z - d.pos.z, dist = Math.hypot(dx, dz) || 1;
      let vx = dx / dist, vz = dz / dist;
      const wob = Math.sin(time * 1.7 + d.seed) * 0.6;
      [vx, vz] = [vx - vz * wob, vz + vx * wob];
      for (const o of drones) {
        const ox = d.pos.x - o.pos.x, oz = d.pos.z - o.pos.z, q = ox * ox + oz * oz;
        if (o !== d && q < 1.7 && q > 0) { vx += (ox / q) * 0.55; vz += (oz / q) * 0.55; }
      }
      const reach = prey.radius + 0.75;
      const want = d.stun > 0 ? 0 : dist > reach ? k.speed : -1.5;
      const l = Math.hypot(vx, vz) || 1, f = 1 - Math.exp(-dt * 4);
      d.vel.x += ((vx / l) * want - d.vel.x) * f;
      d.vel.z += ((vz / l) * want - d.vel.z) * f;
      d.pos.x += d.vel.x * dt; d.pos.z += d.vel.z * dt;
      pushOut(d);
      const high = d.kind === "flier" ? k.y + prey.pos.y * 0.8 + Math.sin(time * 3 + d.seed) * 0.25 : k.y;
      d.pos.y += (high - 0.8 - d.pos.y) * (1 - Math.exp(-dt * 3));
      d.yaw = Math.atan2(dx, dz);
      if (dist < reach + 0.35 && d.bite <= 0 && Math.abs(d.pos.y - prey.pos.y) < 3) { d.bite = 1.1; hit(prey, d.dmg, d.pos); }
    }
    draw(time);
  }
  function draw(time) {
    for (const [k, m] of Object.entries(inst)) {
      let n = 0;
      for (const d of drones) if (d.kind === k) {
        dummy.position.set(d.pos.x, d.pos.y + 0.8, d.pos.z);
        dummy.rotation.set(k === "flier" ? 0.25 : 0, d.yaw, k === "flier" ? Math.sin(time * 4 + d.seed) * 0.15 : 0);
        dummy.scale.setScalar(1.25);
        dummy.updateMatrix();
        m.setMatrixAt(n, dummy.matrix);
        m.setColorAt(n++, d.hurt > 0 ? hot : white);
      }
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  return {
    drones, reset, damage, spawn, step,
    first: (i) => buildings.filter((b) => b.hp > 0)[i],
    get standing() { return buildings.filter((b) => b.hp > 0).length; },
    remove(d) { const i = drones.indexOf(d); if (i >= 0) drones.splice(i, 1); },
    clear() { drones.length = 0; draw(0); },
    /** Collapse animation. */
    fx(dt) {
      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i], k = Math.min(1, (f.t += dt) / 0.9);
        f.b.m.position.y = -f.b.h * 1.25 * k * k;
        f.b.m.rotation.x = Math.sin(f.lean) * 0.35 * k; f.b.m.rotation.z = Math.cos(f.lean) * 0.35 * k;
        f.b.rubble.scale.y = k;
        if (random() < 0.5) burst(at.set(f.b.x + (random() - 0.5) * f.b.hw * 2, 0.4, f.b.z + (random() - 0.5) * f.b.hd * 2), 2, 0x9c8f80, 4, 2.4);
        if (k >= 1) { f.b.m.removeFromParent(); falling.splice(i, 1); }
      }
    },
  };
}
