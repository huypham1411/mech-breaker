import * as THREE from "three";
import { createSockets, assemble, clearParts, measureGround } from "./assembly.js";
import { combatProfile, damageAfterArmor, partKey } from "./combatStats.js";
import { POSES, applyPose } from "./poses.js";
import { createPaint } from "./materials.js";
import { getProp } from "./modelLibrary.js";
import { play } from "./sfx.js";
import { createCity } from "./city.js";
import { applyTransform, foldTransform, duration, TRANSFORMS } from "./transform.js";
import { PILOT_GEAR } from "./pilot.js";

export const ARENA_R = 36;
const SPECIAL_EN = 25;
const GRAVITY = 24, CEILING = 9;
const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const ENEMY_PAINT = { primary: "#7c2d34", secondary: "#2b3038", accent: "#d08a2e", frame: "#20242b", glow: "#ff5a36", metalness: 0.5, roughness: 0.42 };
const BOSS_PAINT = { primary: "#3b2f58", secondary: "#a48a4a", accent: "#b3262e", frame: "#1b1d26", glow: "#ff3d7f", metalness: 0.6, roughness: 0.34 };
const mix = (h, t, a, l, b, r, w) => ({ head: h, torso: t, rightArm: a, leftArm: a, legs: l, backpack: b, rightWeapon: r, leftWeapon: w });
const WAVES = [
  { drones: [12, 4], foes: [] },
  { drones: [8, 5], foes: [["Trinh sát", mix("tern", "ronin", "tern", "ronin", "ronin", "tern", "none"), 0.42, 0.5], ["Lính súng", mix("kiln", "valkyrie", "valkyrie", "valkyrie", "none", "bastion", "none"), 0.45, 0.48]] },
  { drones: [14, 8], foes: [["Kiếm khách", mix("ronin", "ronin", "ronin", "ronin", "ronin", "ronin", "none"), 0.55, 0.55], ["Lính khiên", mix("stevedore", "bastion", "stevedore", "stevedore", "none", "stevedore", "stevedore"), 0.5, 0.5]] },
  { drones: [8, 4], foes: [["MÁY PHÁ ĐÊ", mix("kiln", "stevedore", "bastion", "kiln", "kiln", "bastion", "kiln"), 1.9, 0.62, true]] },
];

export function createArena({ scene, camera, root, sockets, ui, pilot, seed = 7 }) {
  let rnd = seed;
  const random = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  // ---------------------------------------------------------------- stage
  const covers = [];
  function buildStage(tex) {
    const mat = (c, r = 0.7, m = 0.35) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const floorMat = mat(0x59626f, 1.5, 0);
    if (tex?.albedo) {
      for (const t of [tex.albedo, tex.rough]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.anisotropy = 8; }
      tex.albedo.colorSpace = THREE.SRGBColorSpace;
      floorMat.map = tex.albedo;
      floorMat.roughnessMap = tex.rough || null;
      floorMat.color.set(0xb8bec8);
    }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R + 3, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    for (const r of []) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.05, r + 0.05, 96), new THREE.MeshBasicMaterial({ color: 0x3a8fb0, transparent: true, opacity: 0.45 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.015;
      group.add(ring);
    }
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R + 1, ARENA_R + 1, 7, 72, 1, true),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide, transparent: true, depthWrite: false,
        vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader: `varying vec2 u; void main(){ vec2 g = abs(fract(u * vec2(108., 8.)) - .5); float l = smoothstep(.46, .5, max(g.x, g.y));
          gl_FragColor = vec4(.22, .66, .85, (l * .5 + .05) * pow(clamp(1. - u.y, 0., 1.), 1.6)); }`,
      })
    );
    wall.position.y = 3.5;
    group.add(wall);
    const dark = mat(0x2b333d, 0.8, 0.3);
    const roadMat = mat(0x2f343b, 0.95, 0), lineMat = new THREE.MeshBasicMaterial({ color: 0x9c8a52 });
    for (const [w, d, x, z] of [[7, ARENA_R * 2, 0, 0], [ARENA_R * 2, 6, 0, 0], [5, 40, -16, 0], [5, 40, 16, 0]]) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, 0.01 + w * 0.0004, z);
      road.receiveShadow = true;
      group.add(road);
      for (let i = -8; i <= 8; i++) {
        const long = d > w, s = new THREE.Mesh(new THREE.PlaneGeometry(long ? 0.14 : 1.6, long ? 1.6 : 0.14), lineMat);
        s.rotation.x = -Math.PI / 2;
        s.position.set(x + (long ? 0 : (i * w) / 18), 0.03, z + (long ? (i * d) / 18 : 0));
        group.add(s);
      }
    }
    for (let i = 0; i < 22; i++) { // skyline outside the barrier
      const a = (i / 22) * Math.PI * 2, h = 6 + random() * 16;
      const t = new THREE.Mesh(new THREE.BoxGeometry(4 + random() * 4, h, 4), dark);
      t.position.set(Math.cos(a) * (ARENA_R + 15), h / 2 - 1, Math.sin(a) * (ARENA_R + 15));
      t.lookAt(0, h / 2 - 1, 0);
      group.add(t);
    }
  }

  /** Push distance out of a rotated box, or null. Returns [nx, nz, depth] in world space. */
  function coverHit(c, x, z, pad) {
    const dx = x - c.x, dz = z - c.z;
    const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
    const px = c.hw + pad - Math.abs(lx), pz = c.hd + pad - Math.abs(lz);
    if (px <= 0 || pz <= 0) return null;
    const nx = px < pz ? Math.sign(lx) || 1 : 0, nz = px < pz ? 0 : Math.sign(lz) || 1;
    return [nx * c.c + nz * c.s, -nx * c.s + nz * c.c, Math.min(px, pz)];
  }

  // ---------------------------------------------------------------- effects
  const glowMat = (c, k = 2.4) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
    m.defines = { BLOOM_SOURCE: "" };
    return m;
  };
  const shotMats = { player: glowMat(0x4fe6ff), enemy: glowMat(0xff3412, 1.9), shell: glowMat(0xffc15a), missile: glowMat(0xffa040, 1.6) };
  const boltGeo = new THREE.CapsuleGeometry(0.07, 0.75, 3, 8).rotateX(Math.PI / 2);
  const waveGeo = new THREE.TorusGeometry(0.75, 0.07, 6, 20, Math.PI).rotateX(Math.PI / 2);
  const shots = Array.from({ length: 140 }, () => {
    const m = new THREE.Mesh(boltGeo, shotMats.player);
    m.visible = false;
    group.add(m);
    return { m, live: false, p: m.position, v: V() };
  });
  const N = 420, dummy = new THREE.Object3D();
  const sparkMat = new THREE.MeshBasicMaterial();
  sparkMat.defines = { BLOOM_SOURCE: "" };
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 0.2), sparkMat, N);
  sparks.frustumCulled = false;
  const sp = Array.from({ length: N }, () => ({ t: 0, life: 1, p: V(), v: V(), s: 1 }));
  let spi = 0;
  const tint = new THREE.Color();
  for (let i = 0; i < N; i++) { sparks.setMatrixAt(i, dummy.matrix.makeScale(0, 0, 0)); sparks.setColorAt(i, tint.set(0xffffff)); }
  group.add(sparks);
  function burst(p, n, color, speed = 6, size = 1) {
    for (let i = 0; i < n; i++) {
      const s = sp[(spi = (spi + 1) % N)];
      s.t = s.life = 0.25 + random() * 0.45;
      s.p.copy(p);
      s.v.set(random() - 0.5, random() - 0.25, random() - 0.5).normalize().multiplyScalar(speed * (0.4 + random()));
      s.s = size * (0.6 + random());
      sparks.setColorAt(spi, tint.set(color).multiplyScalar(2));
    }
    sparks.instanceColor.needsUpdate = true;
  }
  const FX = { transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false };
  // Shockwave: bright rim, clear centre, so the mech inside stays readable
  const blastMat = () => new THREE.ShaderMaterial({
    ...FX, side: THREE.FrontSide, uniforms: { color: { value: new THREE.Color() }, opacity: { value: 0 } },
    vertexShader: "varying float r; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); r = 1. - abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 color; uniform float opacity; varying float r; void main(){ gl_FragColor = vec4(color * 1.6, opacity * (pow(clamp(r, 0., 1.), 2.5) + .06)); }",
  });
  // Slash: thin leading edge fading toward the inside and the tail
  const arcMat = () => new THREE.ShaderMaterial({
    ...FX, uniforms: { color: { value: new THREE.Color() }, opacity: { value: 0 } },
    vertexShader: "varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform vec3 color; uniform float opacity; varying vec2 q; void main(){
      float e = clamp((length(q) - 1.5) / 1.2, 0., 1.), a = clamp(atan(q.y, q.x) / 2.3, 0., 1.);
      gl_FragColor = vec4(color * 1.8, opacity * pow(e, 3.) * smoothstep(0., .35, a) * smoothstep(1., .8, a)); }`,
  });
  const blasts = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), blastMat());
    m.visible = false;
    group.add(m);
    return { m, t: 0, r: 1 };
  });
  let bli = 0;
  function blast(p, r, color) {
    const b = blasts[(bli = (bli + 1) % blasts.length)];
    b.m.position.copy(p);
    b.m.material.uniforms.color.value.set(color);
    b.r = r;
    b.t = 0.4;
    b.m.visible = true;
  }
  const arcs = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.7, 28, 1, 0, 2.3), arcMat());
    m.visible = false;
    group.add(m);
    return { m, t: 0 };
  });
  let ari = 0;
  function slashArc(e, idx) {
    const a = arcs[(ari = (ari + 1) % arcs.length)];
    a.t = 0.2;
    a.m.visible = true;
    a.m.material.uniforms.color.value.set(e === player ? 0x59e8ff : 0xff6a40);
    a.m.position.set(e.pos.x, e.pos.y + 2.1 * (e.scale || 1), e.pos.z);
    a.m.quaternion.setFromEuler(new THREE.Euler(0, e.yaw, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + [0.4, -0.4, 0][idx % 3], 0, 0.42)));
    a.m.scale.setScalar((e.p.melee.reach * (e.scale || 1)) / 2.7);
  }
  const debris = [];
  const city = createCity({ group, random, burst, blast, play, covers });
  const drones = city.drones;
  const foes = () => [...enemies, ...drones];

  // ---------------------------------------------------------------- fighters
  let mech = null, foot = null, onFoot = false, call = null, wreck = 0, form = null, high = true;
  let player = null, enemies = [], drops = [], cfg = null, running = false, over = false;
  let wave = 0, waveDelay = 0, time = 0, target = null, camYaw = 0, camDrag = 0, shake = 0, hitStop = 0;
  let loot = [], kills = 0, breaks = 0;
  const paints = { grunt: createPaint(ENEMY_PAINT), boss: createPaint(BOSS_PAINT) };
  paints.grunt.setGlow(1.8);
  paints.boss.setGlow(2);

  function fighter(o) {
    return Object.assign({
      pos: V(), vel: V(), yaw: 0, hurt: 0, cd: 0, special: 0, shoot: 0, dash: 0, dashCd: 0, dashDir: V(), melee: null, meleeCd: 0, combo: 0, comboT: 0,
      phase: 0, moving: 0, air: false, block: false, over: 0, sp: 0, broken: {}, iframes: 0, stun: 0, radius: 0.85, aim: 0,
    }, o);
  }
  const chest = (e, out = V()) => out.set(e.pos.x, e.pos.y + 2.4 * (e.scale || 1), e.pos.z);

  function spawnEnemy([name, parts, hpMul, dmgMul, boss], i, n) {
    const r = new THREE.Group();
    const s = createSockets(r);
    const paint = boss ? paints.boss : paints.grunt;
    const rig = assemble(s, parts, paint.mats, paint.hpMats, true);
    const e = fighter({ name, parts, root: r, sockets: s, rig, p: combatProfile(parts), boss, team: 1, scale: boss ? 2.1 : 1, dmgMul: dmgMul * cfg.scale, brain: { t: 0, strafe: random() < 0.5 ? 1 : -1, wait: 1 + random() } });
    e.maxHp = e.hp = Math.round(e.p.maxHp * hpMul * cfg.scale);
    e.partHp = {};
    for (const k of ["head", "leftArm", "rightArm", "backpack"]) if (parts[k] !== "none") e.partHp[k] = e.maxHp * (boss ? 0.22 : 0.3);
    r.scale.setScalar(e.scale);
    r.traverse((o) => { if (o.isMesh && !boss) o.castShadow = false; });
    e.ground = measureGround(r, s, rig, STAND, 0);
    const a = player.yaw + (i - (n - 1) / 2) * 0.6;
    e.pos.set(player.pos.x + Math.sin(a) * 17, 0, player.pos.z + Math.cos(a) * 17);
    const d = Math.hypot(e.pos.x, e.pos.z);
    if (d > ARENA_R - 2) e.pos.multiplyScalar((ARENA_R - 2) / d);
    e.yaw = a + Math.PI;
    group.add(r);
    enemies.push(e);
    blast(chest(e), 2.4, 0xff7040);
  }

  function shot(owner, from, dir, o) {
    const s = shots.find((q) => !q.live);
    if (!s) return;
    Object.assign(s, { live: true, owner, dmg: o.dmg, life: o.life || 1.6, r: o.r || 0.25, homing: o.homing || null, turn: o.turn || 0, splash: o.splash || 0, wave: !!o.wave, wait: o.wait || 0 });
    s.p.copy(from);
    s.v.copy(dir).multiplyScalar(o.speed);
    s.m.geometry = o.wave ? waveGeo : boltGeo;
    s.m.material = o.mat || (owner.team ? shotMats.enemy : shotMats.player);
    s.m.scale.setScalar(o.size || 1);
    s.m.visible = !s.wait;
  }

  const facingPoint = (e, p) => Math.cos(wrap(Math.atan2(p.x - e.pos.x, p.z - e.pos.z) - e.yaw)) > 0.2;
  function hurt(e, raw, from, opts = {}) {
    if (e.hp <= 0 || e.iframes > 0) return 0;
    const facing = from ? facingPoint(e, from) : false;
    const blocked = e.block && facing;
    const dmg = damageAfterArmor(raw * (e === mech && form?.kind === "crawler" ? 1 - 0.4 * (form.at / form.dur) : 1), e.p.armor, blocked);
    e.hp = Math.max(0, e.hp - dmg);
    e.hurt = blocked ? 0.05 : 0.18;
    const at = chest(e);
    at.x += (random() - 0.5) * 0.8;
    at.y += (random() - 0.5) * 1.2;
    burst(at, blocked ? 5 : opts.heavy ? 16 : 7, blocked ? 0x9fd8ff : 0xffb45a, opts.heavy ? 9 : 6);
    play(blocked ? "block" : "hit");
    ui.damage?.(at, dmg, e === player ? "taken" : opts.heavy ? "crit" : "dealt");
    if (e.drone && opts.heavy) e.stun = 0.4;
    if (e === player) {
      shake = Math.min(0.5, shake + dmg / e.maxHp * 2.5);
      e.sp = Math.min(100, e.sp + (dmg / e.maxHp) * 60);
    } else {
      mech.sp = Math.min(100, mech.sp + (dmg / e.maxHp) * (e.boss ? 90 : e.drone ? 3 : 30));
      if (opts.heavy && !e.boss) e.stun = Math.max(e.stun, 0.35);
      const alive = Object.keys(e.partHp).filter((k) => !e.broken[k]);
      if (alive.length && e.hp > 0) {
        const k = opts.part && !e.broken[opts.part] ? opts.part : alive[Math.floor(random() * alive.length)];
        if (e.partHp[k] !== undefined && (e.partHp[k] -= dmg) <= 0) breakPart(e, k);
      }
    }
    if (e.hp <= 0) destroy(e);
    return dmg;
  }

  const FX_NOTE = { head: "ĐẦU VỠ: địch ngắm kém", rightArm: "TAY PHẢI RỤNG: mất vũ khí", leftArm: "TAY TRÁI RỤNG: mất khiên", backpack: "BA LÔ VỠ: không lướt được" };
  function breakPart(e, slot) {
    e.broken[slot] = true;
    breaks++;
    const o = e.rig.partObjects[slot];
    if (o) {
      e.root.updateMatrixWorld(true);
      group.attach(o); // part flies off at its current world pose
      debris.push({ o, v: new THREE.Vector3((random() - 0.5) * 6, 6 + random() * 3, (random() - 0.5) * 6), w: new THREE.Vector3(random() * 6, random() * 6, random() * 6), t: 2.4 });
      burst(o.getWorldPosition(V()), 22, 0xffd070, 9, 1.3);
    }
    if (slot === "rightArm") e.p.ranged = null;
    if (slot === "leftArm") e.p.canBlock = e.block = false;
    e.stun = e.boss ? 0.5 : 0.8;
    hitStop = 0.07;
    play("break");
    ui.note?.(FX_NOTE[slot]);
    if (random() < 0.4) dropPart(e, slot);
  }
  function dropPart(e, slot) {
    const style = e.parts[slot];
    if (!style || style === "none") return;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), glowMat(0xffd84a, 1.7));
    m.position.set(clamp(e.pos.x, -30, 30), 0.9, clamp(e.pos.z, -30, 30));
    group.add(m);
    drops.push({ m, key: partKey(style, slot) });
  }
  function destroy(e) {
    const p = chest(e);
    if (e.drone) {
      burst(p, 14, 0xffb050, 8, 1.2);
      city.remove(e);
      kills++;
      play("hit");
      if (random() < 0.12) player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.04));
      if (target === e) target = nearest();
      return;
    }
    burst(p, 60, 0xff9040, 12, 1.6);
    blast(p, e.boss ? 6 : 3.6, 0xffa050);
    play("boom");
    shake = Math.min(0.6, shake + 0.3);
    if (e === mech && !onFoot) { // the frame is lost, the pilot is not
      setForm(false, true);
      eject(true);
      return;
    }
    if (e === player) return finish(false);
    kills++;
    const slots = Object.keys(e.parts).filter((k) => e.parts[k] !== "none");
    for (let i = 0; i < (e.boss ? 2 : 1); i++) dropPart(e, slots[Math.floor(random() * slots.length)]);
    removeEnemy(e);
    enemies = enemies.filter((x) => x !== e);
    if (target === e) target = nearest();
  }
  function removeEnemy(e) {
    clearParts(e.sockets);
    e.root.removeFromParent();
  }
  const nearest = () => foes().reduce((b, e) => (!b || e.pos.distanceToSquared(player.pos) < b.pos.distanceToSquared(player.pos) ? e : b), null);

  // ---------------------------------------------------------------- actions
  const power = (e) => e.p.power * (e.dmgMul ?? 1) * (e.over > 0 ? 1.6 : 1);
  function aimDir(e, tgt, from, spread) {
    const d = V();
    if (tgt) {
      chest(tgt, d);
      const lead = d.distanceTo(from) / 46;
      d.addScaledVector(tgt.vel, lead * (e === player ? 0.9 : 0.35)).sub(from).normalize();
    } else d.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
    d.x += (random() - 0.5) * 2 * spread; d.y += (random() - 0.5) * 2 * spread; d.z += (random() - 0.5) * 2 * spread;
    return d.normalize();
  }
  const muzzle = (e) => {
    const s = e.scale || 1;
    if (e === mech && form?.at > 0) return new THREE.Vector3(-0.5, 2.1, 1.9).applyAxisAngle(UP, e.yaw).add(e.pos);
    return new THREE.Vector3(-0.6 * s, 2.55 * s, 1.7 * s).applyAxisAngle(UP, e.yaw).add(e.pos);
  };
  function fire(e, tgt) {
    const w = e.p.ranged;
    if (!w || e.cd > 0 || e.melee || e.stun > 0) return false;
    if (e === player) {
      if (e.en < w.en) return false;
      e.en -= w.en;
    }
    e.cd = w.rate * (e.team ? (w.rate < 0.1 ? 1.6 : 3.2) : 1);
    e.shoot = 0.55;
    const from = muzzle(e);
    const dir = aimDir(e, tgt, from, w.spread + (e.broken.head ? 0.12 : 0) + (e.team ? 0.02 : 0));
    e.aim = -Math.asin(clamp(dir.y, -0.9, 0.9));
    shot(e, from, dir, { dmg: power(e) * w.dmg, speed: w.speed * (e.team ? 0.55 : 1), size: w.size, wave: w.wave, r: w.wave ? 0.9 : 0.3, splash: w.splash || 0, ...(w.splash && { mat: shotMats.shell }) });
    if (e === player) play(w.wave ? "wave" : w.rate < 0.1 ? "gatling" : "beam");
    return true;
  }
  function swing(e, tgt) {
    if (e.melee || e.meleeCd > 0 || e.stun > 0) return false;
    const m = e.p.melee;
    e.combo = e.comboT > 0 ? (e.combo + 1) % m.combo : 0;
    e.melee = { t: 0, dur: m.time * (e.team ? 1.9 : 1), hit: false, idx: e.combo, tgt };
    if (tgt) e.yaw = Math.atan2(tgt.pos.x - e.pos.x, tgt.pos.z - e.pos.z);
    return true;
  }
  function useSpecial(e, tgt) {
    if (e.special > 0 || e.stun > 0 || (e === player && e.en < SPECIAL_EN)) return false;
    const { missiles, cannons } = e.p;
    const pw = power(e);
    if (e.foot) { // demolition charge
      e.special = e.specialMax = 5;
      e.en -= SPECIAL_EN;
      const from = chest(e).add(new THREE.Vector3(Math.sin(e.yaw) * 0.5, 0.5, Math.cos(e.yaw) * 0.5));
      shot(e, from, aimDir(e, tgt, from, 0), { dmg: pw * 9, speed: 18, life: 1.5, splash: 3.6, r: 0.4, size: 1.1, mat: shotMats.shell, homing: tgt, turn: 2 });
      e.shoot = 0.4;
      play("missile");
      return true;
    }
    if (missiles + cannons === 0) { // charge strike
      if (!tgt) return false;
      e.special = e.specialMax = 7;
      if (e === player) e.en -= SPECIAL_EN;
      e.dash = 0.5;
      e.dashDir.copy(tgt.pos).sub(e.pos).setY(0).normalize();
      e.charge = { dmg: pw * 2.6, hits: new Set() };
      e.iframes = Math.max(e.iframes, 0.5);
      play("dash");
      return true;
    }
    e.special = e.specialMax = e.team ? 6 : 9;
    if (e === player) e.en -= SPECIAL_EN;
    for (let i = 0; i < Math.min(10, missiles); i++) {
      const side = i % 2 ? 1 : -1;
      const from = new THREE.Vector3(side * 1.1, 3 + (i >> 1) * 0.12, 0.3).applyAxisAngle(UP, e.yaw).add(e.pos);
      const d = new THREE.Vector3(side * 0.7, 1.1, 0.8).applyAxisAngle(UP, e.yaw).normalize();
      shot(e, from, d, { dmg: pw * 0.45, speed: e.team ? 13 : 19, life: 3, homing: tgt, turn: e.team ? 2.4 : 6, splash: 1.8, r: 0.35, size: 0.8, mat: shotMats.missile, wait: i * 0.05 });
    }
    for (let i = 0; i < Math.min(4, cannons); i++) {
      const from = new THREE.Vector3((i % 2 ? 1 : -1) * 0.45, 3.4, 1.2).applyAxisAngle(UP, e.yaw).add(e.pos);
      shot(e, from, aimDir(e, tgt, from, 0.01), { dmg: pw * 1.0, speed: e.team ? 24 : 38, splash: 2.4, r: 0.45, size: 1.7, mat: shotMats.shell, wait: 0.12 * i });
    }
    if (tgt) e.yaw = Math.atan2(tgt.pos.x - e.pos.x, tgt.pos.z - e.pos.z);
    e.shoot = 0.4;
    play(cannons ? "cannon" : "missile");
    return true;
  }
  function doDash(e, dir) {
    if (e.dash > 0 || e.dashCd > 0 || e.broken.backpack || (e === player && e.en < 14)) return false;
    if (e === player) e.en -= 14;
    e.dash = 0.24;
    e.dashCd = e.team ? 2.2 : 0.42;
    e.iframes = Math.max(e.iframes, 0.17);
    e.dashDir.copy(dir).setY(0).normalize();
    if (!e.dashDir.lengthSq()) e.dashDir.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
    if (e === player) play("dash");
    burst(new THREE.Vector3(e.pos.x, e.pos.y + 2, e.pos.z), 10, e.team ? 0xff7040 : 0x60d8ff, 5);
    return true;
  }

  // ---------------------------------------------------------------- per-fighter simulation
  const STAND = { ...POSES.idle, torso: [0.05, 0, 0], rArm: [-0.45, 0, -0.16], rElbow: [-0.6, 0, 0], lArm: [-0.3, 0, 0.2], lElbow: [-0.6, 0, 0] };
  const pose = {};
  const GUARD_FROM = (rig) => ({ lArm: rig.lArm.rotation.toArray(), lElbow: rig.lElbow?.rotation.toArray() });
  function animate(e, dt) {
    if (e.foot) return animateFoot(e, dt);
    const run = clamp(e.moving, 0, 1);
    e.phase += dt * (5.5 + e.p.speed * 0.55) * run;
    const s = Math.sin(e.phase), c = Math.cos(e.phase);
    const src = e.dash > 0 || e.air ? POSES.boost : STAND;
    for (const k of ["torso", "head", "rArm", "lArm", "rElbow", "lElbow", "rHip", "lHip", "rKnee", "lKnee", "rAnkle", "lAnkle"]) pose[k] = src[k].slice();
    if (src === STAND && run > 0.05) {
      pose.torso = [0.05 + 0.16 * run, s * 0.12 * run, 0];
      pose.rHip = [-0.1 - s * 0.72 * run, -0.12, -0.1]; pose.lHip = [-0.1 + s * 0.72 * run, 0.12, 0.1];
      pose.rKnee = [0.3 + Math.max(0, c) * 0.95 * run, 0, 0]; pose.lKnee = [0.3 + Math.max(0, -c) * 0.95 * run, 0, 0];
      pose.rAnkle = [-0.12, 0, 0.1]; pose.lAnkle = [-0.12, 0, -0.1];
      pose.lArm[0] -= s * 0.35 * run; pose.rArm[0] += s * 0.3 * run;
    }
    if (e.dash > 0) pose.torso[0] = 0.5;
    if (e.shoot > 0) { pose.rArm = [-1.22, 0.1, -0.06]; pose.rElbow = [-0.3, 0, 0]; pose.torso = [0.02, 0.18, 0]; }
    if (e.block) { pose.lArm = [-1.15, -0.7, 0.1]; pose.lElbow = [-0.7, 0, 0]; }
    let k = 14;
    if (e.melee) {
      const t = e.melee.t / e.melee.dur, up = t < 0.38;
      const left = !e.p.melee.right;
      const [arm, el, sg] = left ? ["lArm", "lElbow", 1] : ["rArm", "rElbow", -1];
      const v = e.melee.idx % 2 ? -1 : 1;
      pose[arm] = up ? [-2.5, 0, sg * (0.5 * v + 0.3)] : [-0.75, 0, sg * (-0.55 * v)];
      pose[el] = up ? [-1.1, 0, 0] : [-0.12, 0, 0];
      pose.torso = [up ? -0.08 : 0.3, sg * (up ? 0.5 : -0.55), 0];
      k = up ? 26 : 34;
    }
    if (e.hurt > 0) pose.torso[0] -= 0.22;
    if (e.stun > 0) { pose.head[0] = 0.45; pose.torso[0] = 0.35; }
    if (e === mech && form && form.at > 0) {
      const o = applyTransform(e.rig, form.xf, form.seq, pose, form.at);
      const w = form.at / form.dur;
      e.root.position.set(e.pos.x + Math.sin(e.yaw) * o.z, e.pos.y + e.ground + o.y - (form.kind === "flight" ? 0.8 * w : 0), e.pos.z + Math.cos(e.yaw) * o.z);
      e.root.rotation.set(o.pitch, e.yaw, form.kind === "flight" ? clamp(-wrap(e.yaw - (e.lastYaw ?? e.yaw)) / Math.max(dt, 0.001) * 0.12, -0.6, 0.6) * w : 0);
      e.lastYaw = e.yaw;
      return;
    }
    applyPose(e.rig, pose, 1 - Math.exp(-dt * k));
    if (e === mech && form && e.p.reflect) { // the hull cover leaves the forearm and is held out in front
      e.raise = clamp((e.raise || 0) + (e.block ? dt : -dt) * 5, 0, 1);
      if (e.raise > 0) applyTransform(e.rig, form.xf, TRANSFORMS.guard, GUARD_FROM(e.rig), e.raise * duration(TRANSFORMS.guard));
      else if (e.raised) foldTransform(form.xf);
      e.raised = e.raise > 0;
    }
    const g = e.rig.grip;
    if (g) {
      const sum = e.rig.torso.rotation.x + e.rig.rArm.rotation.x + (e.rig.rElbow?.rotation.x || 0);
      const want = e.shoot > 0 ? e.aim - sum : e.melee ? 0.35 - sum * 0.55 : e.rig.gripRest;
      g.rotation.x += (want - g.rotation.x) * (1 - Math.exp(-dt * 18));
    }
    if (e.rig.spin && e.shoot > 0) e.rig.spin.rotation.z += dt * 26;
    e.root.position.set(e.pos.x, e.pos.y + e.ground + (run > 0.05 && !e.air ? Math.abs(s) * 0.05 : 0), e.pos.z);
    e.root.rotation.set(0, e.yaw, 0);
  }
  function animateFoot(e, dt) {
    e.phase += dt * 11 * e.moving;
    pilot.pose({ run: e.moving, phase: e.phase, air: e.air, dash: e.dash > 0, aim: e.shoot > 0 || !!e.melee, dual: e.dual }, dt);
    e.root.position.set(e.pos.x, e.pos.y + 0.02, e.pos.z);
    e.root.rotation.y = e.yaw;
  }

  // ---------------------------------------------------------------- pilot and frame
  function eject(lost) {
    onFoot = true;
    const side = new THREE.Vector3(1.7, 0, 0.6).applyAxisAngle(UP, mech.yaw);
    foot.pos.copy(mech.pos).add(side);
    if (!lost) foot.pos.y = mech.pos.y;
    foot.vel.set(0, lost ? 9 : 3, 0);
    foot.yaw = mech.yaw;
    foot.iframes = lost ? 1.6 : 0.4;
    foot.en = foot.p.maxEn;
    Object.assign(mech, { melee: null, dash: 0, charge: null, block: false, moving: 0, shoot: 0, lift: false });
    mech.vel.set(0, 0, 0);
    pilot.root.visible = true;
    player = foot;
    if (lost) { wreck = 22 * callMul; root.visible = false; }
    ui.mode?.(foot);
    ui.note?.(lost ? "MECH BỊ HẠ: PILOT THOÁT RA" : "RỜI MECH");
    play("dash");
  }
  let callMul = 1;
  function board() {
    onFoot = false;
    player = mech;
    pilot.root.visible = false;
    mech.iframes = 0.8;
    ui.mode?.(mech);
    ui.note?.("LÊN MECH");
    blast(chest(mech), 2.6, 0x60e8ff);
    play("burst");
  }
  /** F: climb out, climb in when close, or call the frame when it is far. */
  function togglePilot() {
    if (!onFoot) { if (!mech.melee && mech.dash <= 0) { setForm(false); eject(false); } return; }
    if (wreck > 0) return ui.note?.(`Đang sửa mech: còn ${Math.ceil(wreck)} giây`);
    if (call) return;
    if (root.visible && Math.hypot(mech.pos.x - foot.pos.x, mech.pos.z - foot.pos.z) < 3.6 && Math.abs(mech.pos.y - foot.pos.y) < 3) return board();
    call = { t: 2.6 * callMul };
    ui.note?.("ĐANG GỌI MECH");
  }
  function stepPilot(dt) {
    if (wreck > 0 && (wreck -= dt) <= 0) {
      mech.hp = Math.round(mech.maxHp * 0.5);
      ui.note?.("MECH ĐÃ SỬA XONG: NHẤN F ĐỂ GỌI");
    }
    if (!call || (call.t -= dt) > 0) return;
    call = null;
    mech.pos.set(foot.pos.x + Math.sin(foot.yaw + 0.9) * 2.6, 14, foot.pos.z + Math.cos(foot.yaw + 0.9) * 2.6);
    const d = Math.hypot(mech.pos.x, mech.pos.z);
    if (d > ARENA_R - 2) { mech.pos.x *= (ARENA_R - 2) / d; mech.pos.z *= (ARENA_R - 2) / d; }
    mech.vel.set(0, -12, 0);
    mech.yaw = foot.yaw;
    mech.landing = true;
    root.visible = true;
  }
  /** T: robot, first form, second form, back to robot. */
  function cycleForm() {
    if (!form.on) return form.next ? (form.next = null) : takeForm(form.list[0]);
    const next = form.list[form.list.findIndex((f) => f.id === form.id) + 1];
    setForm(false);
    form.next = next || null;
  }
  function takeForm(f) {
    Object.assign(form, { id: f.id, seq: f.seq, dur: duration(f.seq), kind: TRANSFORMS[f.id].kind || f.id, on: true, next: null });
    ui.note?.(TRANSFORMS[f.id].name.toUpperCase());
  }
  function setForm(on, now) {
    if (!form) return;
    form.on = on;
    form.next = null;
    if (now) { form.at = 0; foldTransform(form.xf); }
  }

  function move(e, dt) {
    for (const k of ["cd", "special", "shoot", "dashCd", "meleeCd", "comboT", "hurt", "iframes", "stun"]) e[k] = Math.max(0, e[k] - dt);
    if (e.over > 0) e.over = Math.max(0, e.over - dt);
    if (e.dash > 0) {
      e.dash -= dt;
      const sp = e.p.dashSpeed * (e.charge ? 1.5 : 1) * (e.team ? 0.8 : 1);
      e.vel.x = e.dashDir.x * sp;
      e.vel.z = e.dashDir.z * sp;
      if (!e.lift) e.vel.y = Math.max(0, e.vel.y);
      if (e.charge) for (const o of e.team ? [player] : foes()) {
        if (!e.charge.hits.has(o) && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 2.1) {
          e.charge.hits.add(o);
          hurt(o, e.charge.dmg, e.pos, { heavy: true });
        }
      }
      if (e.dash <= 0) e.charge = null;
    }
    if (e.melee) {
      const m = e.melee, w = e.p.melee, tg = m.tgt;
      m.t += dt;
      const d = tg && tg.hp > 0 ? Math.hypot(tg.pos.x - e.pos.x, tg.pos.z - e.pos.z) : 99;
      const lunge = e.team ? 5 : e.foot ? 5 : 9;
      if (m.t < m.dur * 0.45 && d < lunge && d > w.reach * 0.62) {
        const sp = Math.min(e.team ? 9 : 24, (d - w.reach * 0.5) / Math.max(0.02, m.dur * 0.45 - m.t));
        e.yaw = Math.atan2(tg.pos.x - e.pos.x, tg.pos.z - e.pos.z);
        e.vel.x = Math.sin(e.yaw) * sp;
        e.vel.z = Math.cos(e.yaw) * sp;
        if (!e.team && Math.abs(tg.pos.y - e.pos.y) > 0.4) e.vel.y = clamp((tg.pos.y - e.pos.y) * 8, -14, 14);
      } else if (e.dash <= 0) e.vel.x = e.vel.z = 0;
      if (!m.hit && m.t >= m.dur * 0.45) {
        m.hit = true;
        slashArc(e, m.idx);
        for (const c of [...covers]) if (coverHit(c, e.pos.x + Math.sin(e.yaw) * w.reach * 0.6, e.pos.z + Math.cos(e.yaw) * w.reach * 0.6, w.reach * 0.5)) city.damage(c, power(e) * w.dmg * (e.foot ? 0.4 : 1.6));
        if (e === player || Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 14) play("slash");
        const last = m.idx === w.combo - 1;
        for (const o of e.team ? [player] : foes()) {
          const dx = o.pos.x - e.pos.x, dz = o.pos.z - e.pos.z, dd = Math.hypot(dx, dz);
          if (dd < w.reach * (e.scale || 1) + o.radius && Math.abs(o.pos.y - e.pos.y) < 2.6 && Math.cos(wrap(Math.atan2(dx, dz) - e.yaw)) > 0.25) {
            hurt(o, power(e) * w.dmg * (last ? 1.5 : 1), e.pos, { heavy: true, part: o.team ? "leftArm" : null });
            if (o.hp > 0 && last && !o.block) { o.vel.x += (dx / (dd || 1)) * 9; o.vel.z += (dz / (dd || 1)) * 9; o.push = 0.15; }
            if (!e.team) hitStop = Math.max(hitStop, 0.045);
          }
        }
      }
      if (m.t >= m.dur) {
        e.melee = null;
        e.comboT = 0.45;
        e.meleeCd = e.team ? 1.1 : m.idx === w.combo - 1 ? 0.32 : 0.02;
      }
    }
    if (!e.lift) e.vel.y -= GRAVITY * dt;
    e.pos.addScaledVector(e.vel, dt);
    if (e.pos.y <= 0) { e.pos.y = 0; e.vel.y = Math.max(0, e.vel.y); }
    if (e.landing && e.pos.y <= 0) {
      e.landing = false;
      blast(e.pos, 4, 0x9fe8ff);
      shake = 0.4;
      play("cannon");
      for (const o of foes()) if (Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 4.5) hurt(o, e.p.power * 2, null, { heavy: true });
    }
    if (e.pos.y > CEILING && !e.landing) { e.pos.y = CEILING; e.vel.y = Math.min(0, e.vel.y); }
    e.air = e.pos.y > 0.05;
    // Cover, other mechs, boundary
    for (const c of [...covers]) {
      const h = e.pos.y < c.h - 0.2 && coverHit(c, e.pos.x, e.pos.z, e.radius * 0.8);
      if (h) {
        e.pos.x += h[0] * h[2]; e.pos.z += h[1] * h[2];
        if (!e.foot && (e.dash > 0 || e.team)) city.damage(c, e.dash > 0 ? 420 * dt : (e.boss ? 260 : 60) * dt); // mechs shoulder through
      }
    }
    for (const o of [player, ...(onFoot && mech.root.visible ? [mech] : []), ...enemies]) {
      if (o === e || o.hp <= 0 || Math.abs(o.pos.y - e.pos.y) > 2.4) continue;
      const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, d = Math.hypot(dx, dz) || 0.001, min = e.radius + o.radius;
      if (d < min) { e.pos.x += (dx / d) * (min - d) * 0.5; e.pos.z += (dz / d) * (min - d) * 0.5; }
    }
    const r = Math.hypot(e.pos.x, e.pos.z);
    if (r > ARENA_R) { e.pos.x *= ARENA_R / r; e.pos.z *= ARENA_R / r; }
  }

  const pushDrone = (d) => {
    for (const c of covers) {
      const h = coverHit(c, d.pos.x, d.pos.z, 0.5);
      if (h && (d.kind === "roller" || d.pos.y + 0.8 < c.h)) { d.pos.x += h[0] * h[2]; d.pos.z += h[1] * h[2]; }
    }
    const r = Math.hypot(d.pos.x, d.pos.z);
    if (r > ARENA_R) { d.pos.x *= ARENA_R / r; d.pos.z *= ARENA_R / r; }
  };
  const turnTo = (e, yaw, rate) => (e.yaw += clamp(wrap(yaw - e.yaw), -rate, rate));

  function playerControl(dt, input) {
    const e = player;
    if (input.next) { const l = foes(); target = l.length ? l[(l.indexOf(target) + 1) % l.length] : null; }
    // Swarm drones lose the lock as soon as another one is clearly closer
    if (target?.drone) { const n = nearest(); if (n !== target && n.pos.distanceTo(e.pos) < target.pos.distanceTo(e.pos) - 2) target = n; }
    if (!target || target.hp <= 0) target = nearest();
    if (!high) camDrag = target ? camDrag * Math.exp(-dt * 1.5) : camDrag;
    if (target && !high) camYaw += wrap(Math.atan2(target.pos.x - e.pos.x, target.pos.z - e.pos.z) - camYaw) * (1 - Math.exp(-dt * 5));
    const yaw = camYaw + camDrag;
    // Camera looks along yaw; screen-right is -X of that frame
    const dir = new THREE.Vector3(-(input.x || 0), 0, input.z || 0);
    const len = Math.min(1, dir.length());
    dir.applyAxisAngle(UP, yaw);
    if (len) dir.normalize();
    e.block = !!input.block && e.p.canBlock && !e.melee && e.dash <= 0;
    const shaped = e === mech && form ? form.at / form.dur : 0, flying = shaped > 0 && form.kind === "flight", tank = shaped > 0 && form.kind === "crawler";
    const speed = e.p.speed * (e.block ? 0.4 : 1) * (e.over > 0 ? 1.3 : 1) * (flying ? 1 + shaped * 1.1 : tank ? 1 - shaped * 0.15 : 1 + shaped * (form?.kind === "run" ? 0.7 : 0.35));
    if (!e.melee && e.dash <= 0 && !(e.push > 0)) {
      const k = 1 - Math.exp(-dt * 12);
      e.vel.x += (dir.x * speed * len - e.vel.x) * k;
      e.vel.z += (dir.z * speed * len - e.vel.z) * k;
    }
    if (e.push > 0) e.push -= dt;
    e.moving = e.melee || e.dash > 0 ? 0 : len;
    e.lift = !!input.up && e.p.canFly && e.en > 1 && !tank;
    if (flying) { // hold altitude, spend a little energy
      e.lift = true;
      e.en -= 5 * dt;
      e.vel.y += ((input.up ? 6.5 : 3.4) - e.pos.y - e.vel.y * 0.25) * dt * 9;
      e.vel.y *= Math.exp(-dt * 3);
      if (e.en < 2) setForm(false);
    } else if (e.lift) { e.en -= 22 * dt; e.vel.y += (6.2 - e.vel.y) * (1 - Math.exp(-dt * 8)); }
    if (input.dash) doDash(e, dir);
    if (input.melee && (shaped < 0.1 || ["custom", "run"].includes(form.kind))) swing(e, target);
    if (input.fire) fire(e, target);
    if (input.special) useSpecial(e, target);
    if (input.burst && !e.foot && e.sp >= 100) { e.sp = 0; e.over = 7; e.iframes = 0.6; e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.12)); blast(chest(e), 4, 0x60e8ff); play("burst"); ui.note?.("OVERDRIVE"); }
    const face = !flying && target && (e.shoot > 0 || e.block || !len) ? Math.atan2(target.pos.x - e.pos.x, target.pos.z - e.pos.z) : len ? Math.atan2(dir.x, dir.z) : e.yaw;
    if (!e.melee) turnTo(e, face, dt * 12);
    if (tank) e.cd -= dt * 0.5 * shaped; // steady platform: faster fire
    if (!e.lift && e.dash <= 0) e.en = Math.min(e.p.maxEn, e.en + e.p.enRegen * dt * (e.air ? 0.4 : 1));
  }

  function think(e, dt) {
    const b = e.brain;
    const dx = player.pos.x - e.pos.x, dz = player.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    b.t -= dt;
    b.wait -= dt;
    if (b.t <= 0) { b.t = 1.2 + random() * 1.6; b.strafe = random() < 0.5 ? -1 : 1; b.block = e.p.canBlock && random() < 0.5; }
    if (e.push > 0) { e.push -= dt; e.moving = 0; return; }
    if (e.stun > 0) { e.vel.x *= 0.85; e.vel.z *= 0.85; e.moving = 0; e.block = false; return; }
    const yaw = Math.atan2(dx, dz);
    if (!e.melee) turnTo(e, yaw, dt * (e.boss ? 3.2 : 4.5));
    const ranged = !!e.p.ranged && !e.p.ranged.wave;
    const want = ranged ? (e.boss ? 9 : 12) : 2.4;
    const fwd = d > want + 1 ? 1 : ranged && d < want - 3 ? -0.8 : 0;
    const side = d < 16 ? b.strafe * (ranged ? 0.8 : 0.35) : 0;
    if (!e.melee && e.dash <= 0) {
      const sp = e.p.speed * (e.boss ? 0.8 : 0.72);
      const vx = (Math.sin(yaw) * fwd + Math.cos(yaw) * side) * sp, vz = (Math.cos(yaw) * fwd - Math.sin(yaw) * side) * sp;
      const k = 1 - Math.exp(-dt * 6);
      e.vel.x += (vx - e.vel.x) * k;
      e.vel.z += (vz - e.vel.z) * k;
    }
    e.moving = e.melee || e.dash > 0 ? 0 : clamp(Math.hypot(e.vel.x, e.vel.z) / 3, 0, 1);
    e.block = !!b.block && !e.melee && e.shoot <= 0;
    if (b.wait > 0) return;
    if (d < e.p.melee.reach * (e.scale || 1) + 1.4 && player.pos.y < 2.2) swing(e, player);
    else if (!ranged && d < 9 && d > 4.5 && random() < dt * 1.2) doDash(e, new THREE.Vector3(dx, 0, dz));
    if (e.p.ranged && d > 3.2) {
      if (e.p.ranged.rate < 0.1) { // gatling: bursts with rests
        b.mag = b.mag ?? 14;
        if (fire(e, player) && --b.mag <= 0) { b.mag = 14; b.wait = 1.5; }
      } else if (fire(e, player)) b.wait = 0.5 + random() * 0.8;
    }
    if (e.boss && e.special <= 0 && d > 4) { useSpecial(e, player); b.wait = 1.1; }
  }

  // ---------------------------------------------------------------- shots, pickups, effects
  const tmp = V(), prev = V();
  let reflections = 0;
  function stepShots(dt) {
    for (const s of shots) {
      if (!s.live) continue;
      if (s.wait > 0) { s.wait -= dt; s.m.visible = s.wait <= 0; continue; }
      s.life -= dt;
      if (s.homing && s.homing.hp > 0) {
        chest(s.homing, tmp).sub(s.p).normalize().multiplyScalar(s.v.length());
        s.v.lerp(tmp, clamp(s.turn * dt, 0, 1)).setLength(tmp.length());
        if (random() < 0.4) burst(s.p, 1, 0xffa050, 1, 0.7);
      }
      prev.copy(s.p);
      s.p.addScaledVector(s.v, dt);
      s.m.lookAt(tmp.copy(s.p).add(s.v));
      let hit = s.life <= 0 || s.p.y < 0 || Math.hypot(s.p.x, s.p.z) > ARENA_R + 1;
      for (const c of covers) if (!hit && s.p.y < c.h && coverHit(c, s.p.x, s.p.z, 0)) { hit = true; burst(s.p, 4, 0xffc890, 4); city.damage(c, s.dmg * (s.owner.foot ? 0.6 : 1)); break; }
      let direct = null, turned = false;
      for (const e of s.owner.team ? [player] : foes()) {
        if (hit || turned) break;
        // Swept test against a vertical capsule, so fast shots cannot tunnel through
        const k = e.scale || 1;
        for (let i = 0; i <= 3; i++) {
          tmp.lerpVectors(prev, s.p, i / 3);
          const y = tmp.y - e.pos.y;
          if (y > -0.3 && y < (e.drone ? 1.7 : 3.5 * k) && Math.hypot(tmp.x - e.pos.x, tmp.z - e.pos.z) < e.radius * (e.drone || e.foot ? 1 : 0.85 * k) + s.r) {
            if (e.block && e.p.reflect && !s.splash && !s.homing && !s.wave && facingPoint(e, s.owner.pos)) { // straight back at the shooter
              burst(s.p, 8, 0x9ff0ff, 7);
              play("block");
              const back = s.owner, speed = s.v.length();
              chest(back, tmp).sub(s.p).normalize();
              s.p.addScaledVector(tmp, e.radius + 1);
              s.v.copy(tmp).multiplyScalar(speed * 1.3);
              Object.assign(s, { owner: e, life: 1.6, reflected: true });
              s.m.material = e.team ? shotMats.enemy : shotMats.player;
              e.guard = 1;
              turned = true;
              reflections++;
              break;
            }
            const part = y > 2.95 * k ? "head" : null;
            hurt(e, s.dmg, s.splash || s.homing ? null : s.owner.pos, { part, heavy: s.dmg > power(s.owner) * 1.2 });
            hit = true;
            direct = e;
            break;
          }
        }
      }
      if (hit) {
        s.live = s.m.visible = false;
        if (s.splash) {
          blast(s.p, s.splash, 0xffa050);
          for (const c of [...covers]) if (Math.hypot(c.x - s.p.x, c.z - s.p.z) < s.splash + Math.max(c.hw, c.hd)) city.damage(c, s.dmg * 0.8);
          play("cannon");
          for (const e of s.owner.team ? [player] : foes()) if (e !== direct && chest(e, tmp).distanceTo(s.p) < s.splash + 0.6) hurt(e, s.dmg * 0.35, null);
        }
      }
    }
  }
  function stepFx(dt) {
    for (let i = 0; i < N; i++) {
      const s = sp[i];
      if (s.t <= 0) continue;
      s.t -= dt;
      s.v.y -= 9 * dt;
      s.p.addScaledVector(s.v, dt);
      const k = Math.max(0, s.t / s.life) * s.s;
      dummy.position.copy(s.p);
      dummy.lookAt(tmp.copy(s.p).add(s.v));
      dummy.scale.set(k, k, k * 1.6);
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
    for (const b of blasts) if (b.t > 0) {
      b.t -= dt;
      const k = 1 - Math.max(0, b.t) / 0.4;
      b.m.scale.setScalar(b.r * (0.25 + 0.75 * Math.sqrt(k)));
      b.m.material.uniforms.opacity.value = 1 - k;
      b.m.visible = b.t > 0;
    }
    for (const a of arcs) if (a.t > 0) { a.t -= dt; a.m.material.uniforms.opacity.value = Math.max(0, a.t / 0.2) * 0.8; a.m.visible = a.t > 0; }
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.t -= dt;
      d.v.y -= 16 * dt;
      d.o.position.addScaledVector(d.v, dt);
      if (d.o.position.y < 0.3) { d.o.position.y = 0.3; d.v.set(d.v.x * 0.5, Math.abs(d.v.y) * 0.3, d.v.z * 0.5); d.w.multiplyScalar(0.5); }
      d.o.rotation.x += d.w.x * dt; d.o.rotation.y += d.w.y * dt; d.o.rotation.z += d.w.z * dt;
      if (d.t <= 0) { d.o.removeFromParent(); debris.splice(i, 1); }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.m.rotation.y += dt * 3;
      const dd = Math.hypot(d.m.position.x - player.pos.x, d.m.position.z - player.pos.z);
      if (dd < 5) { d.m.position.x += (player.pos.x - d.m.position.x) * dt * 5; d.m.position.z += (player.pos.z - d.m.position.z) * dt * 5; }
      if (dd < 1.3) collect(i);
    }
  }
  function collect(i) {
    const d = drops[i];
    loot.push(d.key);
    d.m.removeFromParent();
    d.m.geometry.dispose();
    d.m.material.dispose();
    drops.splice(i, 1);
    play("pickup");
    ui.loot?.(d.key);
  }

  function cameraStep(dt, snap) {
    const yaw = camYaw + camDrag;
    const far = target ? clamp(Math.hypot(target.pos.x - player.pos.x, target.pos.z - player.pos.z) * 0.12, 0, 2.2) : 0;
    if (high) tmp.set(0, onFoot ? 9.5 : 15, onFoot ? -8 : -12.5).applyAxisAngle(UP, yaw).add(player.pos);
    else tmp.set(onFoot ? -0.9 : -2.3, onFoot ? 2.1 : 3.8 + far * 0.35, onFoot ? -3.6 : -(6.6 + far)).applyAxisAngle(UP, yaw).add(player.pos);
    const r = Math.hypot(tmp.x, tmp.z);
    if (r > ARENA_R + 0.5) { tmp.x *= (ARENA_R + 0.5) / r; tmp.z *= (ARENA_R + 0.5) / r; }
    const k = snap ? 1 : 1 - Math.exp(-dt * 9);
    camera.position.lerp(tmp, k);
    const look = high ? chest(player).add(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(1.5)) : target ? chest(target).lerp(chest(player), 0.55) : chest(player).add(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(4));
    cam.lerp(look, k);
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); camera.position.x += (Math.random() - 0.5) * shake * 0.5; camera.position.y += (Math.random() - 0.5) * shake * 0.5; }
    camera.lookAt(cam);
  }
  const cam = V();

  function finish(win) {
    if (over) return;
    over = true;
    if (win) while (drops.length) collect(drops.length - 1);
    const hp = player.hp / player.maxHp;
    const rank = !win ? "D" : hp > 0.7 && time < 90 ? "S" : hp > 0.45 ? "A" : hp > 0.2 ? "B" : "C";
    ui.result?.({ win, rank, time, kills, breaks, loot: win ? loot : loot.slice(0, Math.ceil(loot.length / 2)), stage: cfg.stage });
  }

  let staged = false;
  return {
    group,
    get running() { return running; },
    get debug() { return { shot, reflections, mech, foot, onFoot, form, call, wreck, city, high, drones, setHigh: (v) => (high = v),
      player, enemies, wave, time, over, target, drops, loot, shots }; },
    enter({ parts, kitbash, levels, rig, stage = 1, textures, xf, forms = [], pilotCfg }) {
      if (!staged) { buildStage(textures); staged = true; }
      cfg = { stage, scale: 1 + (stage - 1) * 0.14 };
      const p = combatProfile(parts, kitbash, levels);
      player = fighter({ name: "PLAYER", parts, root, sockets, rig, p, team: 0, hp: p.maxHp, maxHp: p.maxHp, en: p.maxEn });
      player.ground = measureGround(root, sockets, rig, STAND, 0);
      mech = player;
      form = forms.length ? { id: forms[0].id, kind: TRANSFORMS[forms[0].id].kind || forms[0].id, list: forms, xf, seq: forms[0].seq, at: 0, on: false, next: null, dur: duration(forms[0].seq) } : null;
      const gun = PILOT_GEAR.gun.find((g) => g.id === pilotCfg.gun);
      foot = fighter({ name: pilotCfg.name, parts: {}, root: pilot.root, team: 0, foot: true, scale: 0.45, radius: 0.42, dual: gun.id === "gun_dual", hp: 420, maxHp: 420, en: 100, p: {
        maxHp: 420, power: 10 * (1 + (stage - 1) * 0.08), armor: 0.55, speed: 6.4, dashSpeed: pilotCfg.pack === "pack_jet" ? 19 : 14, maxEn: 100, enRegen: 26, missiles: 0, cannons: 0, canBlock: false, canFly: pilotCfg.pack === "pack_jet",
        ranged: { name: gun.name, dmg: gun.dmg / 10, rate: gun.rate * (pilotCfg.pack === "pack_ammo" ? 0.7 : 1), speed: gun.speed, spread: gun.spread, size: gun.splash ? 0.9 : 0.45, en: gun.splash ? 8 : 0.7, splash: gun.splash }, melee: { name: "Dao xung điện", dmg: 3.4, reach: 3.6, combo: 3, time: 0.3 } } });
      callMul = pilotCfg.pack === "pack_radio" ? 0.5 : 1;
      onFoot = false; call = null; wreck = 0;
      pilot.root.visible = false;
      root.rotation.order = "YXZ";
      city.reset();
      wave = 0; waveDelay = 0.8; time = 0; target = null; camYaw = camDrag = 0; loot = []; kills = breaks = 0; shake = hitStop = 0;
      running = true;
      over = false;
      group.visible = true;
      player.pos.set(0, 0, -8);
      cameraStep(0, true);
      ui.wave?.(0, WAVES.length, stage);
    },
    exit() {
      running = false;
      group.visible = false;
      enemies.forEach(removeEnemy);
      city.clear();
      setForm(false, true);
      root.visible = true;
      enemies = [];
      drops.forEach((d) => { d.m.removeFromParent(); d.m.geometry.dispose(); d.m.material.dispose(); });
      drops = [];
      debris.splice(0).forEach((d) => d.o.removeFromParent());
      shots.forEach((s) => (s.live = s.m.visible = false));
      blasts.forEach((b) => { b.t = 0; b.m.visible = false; });
      arcs.forEach((a) => { a.t = 0; a.m.visible = false; });
      dummy.matrix.makeScale(0, 0, 0);
      sp.forEach((s, i) => { s.t = 0; sparks.setMatrixAt(i, dummy.matrix); });
      sparks.instanceMatrix.needsUpdate = true;
      root.position.set(0, 0, 0);
      root.rotation.set(0, 0, 0);
    },
    drag(dx) { camDrag = target && !high ? clamp(camDrag - dx * 0.006, -1.4, 1.4) : camDrag - dx * 0.006; },
    step(dt, input) {
      if (!running) return;
      if (hitStop > 0) { hitStop -= dt; dt *= 0.08; }
      if (!over) {
        time += dt;
        if (!enemies.length && !drones.length) {
          waveDelay -= dt;
          if (waveDelay <= 0) {
            if (wave >= WAVES.length) finish(true);
            else {
              WAVES[wave].foes.forEach((e, i, a) => spawnEnemy(e, i, a.length));
              WAVES[wave].drones.forEach((n, k) => {
                for (let i = 0; i < n + Math.min(8, cfg.stage - 1); i++) {
                  const a = random() * 6.28, d = 15 + random() * 7;
                  let x = player.pos.x + Math.sin(a) * d, z = player.pos.z + Math.cos(a) * d;
                  const l = Math.hypot(x, z);
                  if (l > ARENA_R - 2) { x *= (ARENA_R - 2) / l; z *= (ARENA_R - 2) / l; }
                  city.spawn(k ? "roller" : "flier", x, z, cfg.scale);
                }
              });
              wave++;
              waveDelay = 1.6;
              ui.wave?.(wave, WAVES.length, cfg.stage);
            }
          }
        }
        if (input.pilot) togglePilot();
        if (input.form && !onFoot && form) { cycleForm(); play("dash"); }
        if (input.cam) { high = !high; camDrag = 0; cameraStep(0, true); }
        stepPilot(dt);
        if (form) { form.at = clamp(form.at + (form.on ? dt : -dt) * 1.6, 0, form.dur); if (form.at === 0) { foldTransform(form.xf); if (form.next) takeForm(form.next); } }
        playerControl(dt, input);
        city.step(dt, time, player, (o, d, from) => hurt(o, d, from), pushDrone);
        for (const e of enemies) think(e, dt);
      } else player.vel.multiplyScalar(0.9);
      city.fx(dt);
      if (player.hp > 0) move(player, dt);
      if (onFoot && root.visible) { move(mech, dt); animate(mech, dt); }
      for (const e of [...enemies]) move(e, dt);
      stepShots(dt);
      stepFx(dt);
      animate(player, dt);
      for (const e of enemies) animate(e, dt);
      cameraStep(dt);
    },
  };
}
