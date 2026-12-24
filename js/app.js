import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { loadModelLibrary, loadShared, loadLods, getProp } from "./modelLibrary.js";
import { POSES, applyPose } from "./poses.js";
import { MECH_PRESETS, KITBASH_BLOCKS, shortName } from "./mechParts.js";
import { createPaint, loadMicroSurface } from "./materials.js";
import { createSockets, assemble, measureGround } from "./assembly.js";
import { totalStats, partKey } from "./combatStats.js";
import { createKitbashEditor } from "./kitbash.js";
import { createHistory } from "./history.js";
import { createArena } from "./arena.js";
import { createArenaUi } from "./arenaUi.js";
import { wakeAudio } from "./sfx.js";
import { TRANSFORMS, bindTransform, applyTransform, foldTransform, cleanSequence, cloneSequence, duration } from "./transform.js";
import { readImage, traceImage, cleanImageBlock, drawPreview, LAYER_MATS } from "./imageBlock.js";
import { createTransformUi } from "./transformUi.js";
import { PILOT_GEAR, DEFAULT_PILOT, cleanPilot, loadPilot, createPilot } from "./pilot.js";

// ==================== STATE ====================
const state = {
  blueprintKey: "valkyrie",
  parts: {
    head: "valkyrie",
    torso: "valkyrie",
    leftArm: "valkyrie",
    rightArm: "valkyrie",
    legs: "valkyrie",
    backpack: "valkyrie",
    rightWeapon: "valkyrie",
    leftWeapon: "valkyrie",
  },
  palette: { ...MECH_PRESETS.valkyrie.palette },
  kitbash: [],
  selectedBlockId: null,
  pose: "idle",
  turntable: false,
  xform: {}, // edited transform sequences by id
  pilot: cleanPilot(DEFAULT_PILOT),
};

// Arena rewards: part levels and the highest stage reached, kept in this browser
const SAVE_KEY = "mech-breaker-progress";
const progress = { levels: {}, stage: 1 };
try {
  Object.assign(progress, JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"));
} catch { /* unreadable save: start fresh */ }
const saveProgress = () => {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch { /* storage blocked: progress lasts for this visit */ }
};

const PAINT_THEMES = [
  { name: "Valkyrie", ...MECH_PRESETS.valkyrie.palette },
  { name: "Sigrun", ...MECH_PRESETS.sigrun.palette },
  { name: "Bastion Olive", ...MECH_PRESETS.bastion.palette },
  { name: "Ronin Stealth", ...MECH_PRESETS.ronin.palette },
  {
    name: "Crimson Comet",
    primary: "#b82935",
    secondary: "#e88989",
    accent: "#d99f1e",
    frame: "#22262e",
    glow: "#38f8ff",
    metalness: 0.56,
    roughness: 0.30,
  },
  {
    name: "Gold Imperial",
    primary: "#dfa82c",
    secondary: "#242936",
    accent: "#b91c1c",
    frame: "#1a1e28",
    glow: "#38f59d",
    metalness: 0.82,
    roughness: 0.22,
  },
  {
    name: "Arctic Ver.Ka",
    primary: "#f1f5f9",
    secondary: "#64748b",
    accent: "#0284c7",
    frame: "#2b3444",
    glow: "#38bdf8",
    metalness: 0.38,
    roughness: 0.38,
  },
];

const PART_SLOTS = [
  { key: "head", label: "Đầu (Head)" },
  { key: "torso", label: "Thân (Torso)" },
  { key: "rightArm", label: "Tay phải (Right Arm)" },
  { key: "leftArm", label: "Tay trái (Left Arm)" },
  { key: "legs", label: "Chân (Legs)" },
  { key: "backpack", label: "Ba lô / Cánh (Backpack)" },
  { key: "rightWeapon", label: "Vũ khí phải (R-Weapon)" },
  { key: "leftWeapon", label: "Khiên / Vũ khí trái" },
];

// ==================== THREE.JS STUDIO SCENE ====================
const canvas = document.getElementById("three-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; // keeps paint hues true
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x30353d);
scene.fog = new THREE.FogExp2(0x30353d, 0.03);

// Studio HDR Environment Map (RoomEnvironment IBL)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

// Selective bloom in one pass: every shader compiled from here on is capped just below the bloom
// threshold, except materials that define BLOOM_SOURCE. White armour can no longer bloom at any angle.
const BLOOM_CAP = 1.0;
THREE.ShaderChunk.opaque_fragment = `
#ifndef BLOOM_SOURCE
  { float bloomPeak = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) );
    if ( bloomPeak > ${BLOOM_CAP.toFixed(2)} ) outgoingLight *= ${BLOOM_CAP.toFixed(2)} / bloomPeak; }
#endif
${THREE.ShaderChunk.opaque_fragment}`;

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(3.4, 2.35, 5.65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 1.88, 0);
controls.minDistance = 1.8;
controls.maxDistance = 14;

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1024, 768), 0.35, 0.35, 1.02);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Dramatic 3-Point Mecha Hangar Lighting
scene.add(new THREE.HemisphereLight(0xdbe4f0, 0x2a3140, 0.5));

const keyLight = new THREE.DirectionalLight(0xfff3e2, 1.55);
keyLight.position.set(4.8, 7.8, 5.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.bias = -0.0004;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 22;
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -2;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x9cc3f5, 0.8);
rimLight.position.set(-5.0, 4.5, -4.5);
scene.add(rimLight);

const warmRim = new THREE.DirectionalLight(0xffc98a, 0.35);
warmRim.position.set(4.0, 2.0, -4.2);
scene.add(warmRim);

// ==================== DRAMATIC MECHA HANGAR BAY ====================
const hangar = new THREE.Group();
scene.add(hangar);
const hangarPaint = createPaint({ primary: "#66707d", secondary: "#39424e", accent: "#c98222", gold: "#c99a2e", frame: "#20262f", glow: "#9adfff", metalness: 0.45, roughness: 0.5 });
hangarPaint.setGlow(1.1);
const deckTextures = {};
{
  const deck = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x4a515c, roughness: 1.5, metalness: 0 }));
  deck.rotation.x = -Math.PI / 2;
  deck.receiveShadow = true;
  hangar.add(deck);
  const tl = new THREE.TextureLoader();
  const load = (name, rep, srgb) => tl.loadAsync(`/assets/shared/textures/${name}.png`).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep, rep);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }).catch(() => null);
  Promise.all([load("deck_albedo", 4, true), load("deck_roughness", 4)]).then(([a, b]) => {
    if (!a) return;
    deck.material.map = a;
    deck.material.roughnessMap = b;
    deck.material.color.set(0xc4c9d1);
    deck.material.needsUpdate = true;
    deckTextures.albedo = a.clone();
    deckTextures.rough = b?.clone();
  });
}
/** Dress the bay with the shared props once they are loaded. */
function dressHangar() {
  const put = (id, x, z, ry = 0) => {
    const o = getProp(id, hangarPaint.hpMats);
    if (!o) return false;
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    hangar.add(o);
    return true;
  };
  if (!put("launch_pad", 0, 0)) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.08, 8), hangarPaint.mats.secondary);
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    hangar.add(pad);
  }
  put("gantry_tower", -2.7, -2.9, 0);
  put("gantry_tower", 2.7, -2.9, 0);
  put("hangar_crates", 3.7, -1.5, -0.5);
  put("weapon_rack", -4, -1.7, 0.6);
}

// ==================== PAINT ====================
const paint = createPaint(state.palette);
const { mats, hpMats } = paint;
const syncMaterials = () => paint.apply(state.palette);

// ==================== MECH ASSEMBLER ====================
const mechRoot = new THREE.Group();
mechRoot.name = "MechRoot";
mechRoot.rotation.order = "YXZ"; // turn first, then lean
scene.add(mechRoot);
const sockets = createSockets(mechRoot);
let rigRefs = {};
let groundY = {};
let xf = null; // folding joints and transform progress of the current mech
let xfUi = null, xfOpen = false;

function rebuildMech() {
  rigRefs = assemble(sockets, state.parts, mats, hpMats);
  groundY = {};
  refreshXf();
  updateStatsHUD();
}
const hasFold = (b) => !!b.fold?.some((v) => v);
function refreshXf() {
  xf = { ...bindTransform(rigRefs, state.parts, MECH_PRESETS, state.kitbash.some(hasFold), xf?.id), blocks: (k) => editor.setFold(k), at: xf?.id ? xf.at : 0, on: !!xf?.on, hold: xf?.hold };
  if (!xf.id) { if (mechRoot.rotation.x) xf.dirty = true; Object.assign(xf, { at: 0, on: false, hold: false }); }
  document.getElementById("btn-xf").classList.toggle("active", xf.on);
  document.getElementById("btn-xf").classList.toggle("hidden", !xf.id);
  document.getElementById("btn-xf-edit").classList.toggle("hidden", !xf.id);
  xfUi?.render();
}
const sequence = () => state.xform[xf.id] || TRANSFORMS[xf.id];
/** Turn a form on or off. Mechs with several forms fold back to robot shape before taking the next one. */
function setForm(on, id = xf.id) {
  if (id !== xf.id && xf.ids.includes(id)) {
    if (xf.at > 0) { Object.assign(xf, { on: false, hold: false, next: id }); return; }
    xf.id = id;
    xfUi?.render();
  }
  Object.assign(xf, { on, hold: false, next: null });
  document.getElementById("btn-xf").classList.toggle("active", on);
}
const groundFor = (pose) => {
  if (groundY[pose] !== undefined) return groundY[pose];
  const rx = mechRoot.rotation.x;
  mechRoot.rotation.x = 0; // measure upright even while transformed
  groundY[pose] = measureGround(mechRoot, sockets, rigRefs, pose);
  mechRoot.rotation.x = rx;
  return groundY[pose];
};

// ==================== PILOT ====================
const pilot = createPilot();
scene.add(pilot.root);
pilot.root.position.set(-1.95, 0.08, 1.3);
pilot.root.rotation.y = 0.2;
function renderPilotUI() {
  const box = document.getElementById("pilot-gear");
  const c = state.pilot;
  const title = { helmet: "Mũ", pack: "Ba lô", gun: "Vũ khí" };
  box.innerHTML = Object.entries(PILOT_GEAR).map(([k, list]) => `<div class="part-card"><div class="part-card-head"><span>${title[k]}</span><span class="part-now">${list.find((g) => g.id === c[k]).note || ""}</span></div>
    <div class="part-btns">${list.map((g) => `<button class="p-opt ${c[k] === g.id ? "active" : ""}" data-gear="${k}" data-val="${g.id}">${g.name}</button>`).join("")}</div></div>`).join("")
    + `<div class="part-card"><div class="part-card-head"><span>Màu bộ đồ</span></div><div class="pilot-colors">${[["primary", "Giáp"], ["secondary", "Phụ"], ["accent", "Nhấn"], ["glow", "Kính"]].map(([k, n]) => `<label>${n}<input type="color" data-pcol="${k}" value="${c.palette[k]}"></label>`).join("")}</div></div>`;
  document.getElementById("pilot-name").value = c.name;
}
function syncPilot() { pilot.apply(state.pilot); pilot.pose({}, 0, true); }
document.getElementById("pilot-gear").addEventListener("click", (e) => {
  const b = e.target.closest("[data-gear]");
  if (!b) return;
  state.pilot = { ...state.pilot, [b.dataset.gear]: b.dataset.val };
  syncPilot(); renderPilotUI(); history.commit();
});
document.getElementById("pilot-gear").addEventListener("input", (e) => {
  if (!e.target.dataset.pcol) return;
  state.pilot = { ...state.pilot, palette: { ...state.pilot.palette, [e.target.dataset.pcol]: e.target.value } };
  pilot.apply(state.pilot);
});
document.getElementById("pilot-gear").addEventListener("change", (e) => e.target.dataset.pcol && history.commit());
document.getElementById("pilot-name").addEventListener("change", (e) => { state.pilot = cleanPilot({ ...state.pilot, name: e.target.value }); renderPilotUI(); history.commit(); });
document.getElementById("btn-pilot-cam").addEventListener("click", () => focusPilot());
function focusPilot() {
  camTargetPos = null;
  controls.minDistance = 0.8;
  controls.target.copy(pilot.root.position).y += 0.95;
  camera.position.copy(controls.target).add(new THREE.Vector3(1.1, 0.35, 3.1));
  controls.update();
}

// ==================== STATS CALCULATOR ====================
function updateStatsHUD() {
  const totals = totalStats(state.parts, state.kitbash, progress.levels);

  const rows = [
    { label: "ARMOR HP", val: totals.hp, max: 3200 },
    { label: "FIREPOWER", val: totals.atk, max: 950 },
    { label: "DEFENSE", val: totals.def, max: 850 },
    { label: "MOBILITY", val: totals.mob, max: 800 },
    { label: "ENERGY", val: totals.en, max: 700 },
  ];
  document.getElementById("stats-bars").innerHTML = rows
    .map(
      (r) => `
      <div class="stat-row">
        <div class="stat-head"><span>${r.label}</span><strong>${r.val}</strong></div>
        <div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, (r.val / r.max) * 100)}%"></div></div>
      </div>`
    )
    .join("");
}

// ==================== CAMERA 6-VIEW SNAP & REF OVERLAY ====================
let camTargetPos = null;
let currentView = "hero";
const camTargetLook = new THREE.Vector3(0, 1.92, 0);

const CAMERA_VIEWS = {
  hero: [3.4, 2.35, 5.65],
  front: [0, 1.88, 6.25],
  back: [0, 1.88, -6.25],
  left: [6.25, 1.88, 0],
  right: [-6.25, 1.88, 0],
  top: [0, 7.8, 0.25],
};

// 2x3 multiview grid crop offsets matching Nano Banana 6-view sheets:
// Row 0: FRONT (0%,0%), BACK (50%,0%), LEFT SIDE (100%,0%)
// Row 1: RIGHT SIDE (0%,100%), TOP (50%,100%), 3/4 HERO (100%,100%)
const REF_GRID_POS = {
  front: "0% 0%",
  back: "50% 0%",
  left: "100% 0%",
  right: "0% 100%",
  top: "50% 100%",
  hero: "100% 100%",
};

const refOverlayEl = document.getElementById("ref-overlay");
const refOpacityRow = document.getElementById("ref-opacity-row");
let refOverlayOn = false;

function syncRefOverlay() {
  const bpUrl = MECH_PRESETS[state.blueprintKey]?.blueprint || "/assets/blueprints/valkyrie_sheet.jpg";
  refOverlayEl.style.backgroundImage = `url('${bpUrl}')`;
  refOverlayEl.style.backgroundPosition = REF_GRID_POS[currentView] || "100% 100%";
  refOverlayEl.classList.toggle("hidden", !refOverlayOn);
  refOpacityRow.classList.toggle("hidden", !refOverlayOn);
}

document.getElementById("btn-ref-overlay").addEventListener("click", (e) => {
  refOverlayOn = !refOverlayOn;
  e.currentTarget.classList.toggle("active", refOverlayOn);
  syncRefOverlay();
});

document.getElementById("ref-opacity").addEventListener("input", (e) => {
  refOverlayEl.style.opacity = e.target.value;
});

controls.addEventListener("start", () => (camTargetPos = null));

function setCameraView(viewKey, instant = false) {
  if (!CAMERA_VIEWS[viewKey]) return;
  currentView = viewKey;
  document.querySelectorAll(".cam-btn[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === viewKey));
  if (instant) {
    camera.position.set(...CAMERA_VIEWS[viewKey]);
    controls.target.copy(camTargetLook);
    controls.update();
    camTargetPos = null;
  } else {
    camTargetPos = new THREE.Vector3(...CAMERA_VIEWS[viewKey]);
  }
  syncRefOverlay();
}

document.querySelectorAll(".cam-btn[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => setCameraView(btn.dataset.view, false));
});

// ==================== POSES ====================
document.querySelectorAll(".cam-btn[data-pose]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".cam-btn[data-pose]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.pose = btn.dataset.pose;
  });
});

document.getElementById("btn-xf").addEventListener("click", () => {
  if (!xf.on) return setForm(!xf.next, xf.ids[0]);
  const next = xf.ids[xf.ids.indexOf(xf.id) + 1];
  setForm(!!next, next || xf.id);
});
document.getElementById("btn-xf-edit").addEventListener("click", (e) => {
  xfOpen = !xfOpen;
  e.currentTarget.classList.toggle("active", xfOpen);
  if (!xfOpen) xf.hold = false;
  xfUi.render();
});
document.getElementById("btn-turntable").addEventListener("click", (e) => {
  state.turntable = !state.turntable;
  e.currentTarget.classList.toggle("active", state.turntable);
});

let poseSnap = false;
let last = performance.now();
let t = 0;
function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  if (arena.running) {
    if (!manualArena) stepArena(dt, arenaUi.input());
    composer.render();
    return;
  }
  const k = poseSnap ? 1 : 1 - Math.exp(-dt * 9); // same speed at any frame rate

  if (camTargetPos) {
    camera.position.lerp(camTargetPos, k);
    controls.target.lerp(camTargetLook, k);
    if (camera.position.distanceTo(camTargetPos) < 0.03) camTargetPos = null;
  }

  if (state.turntable) mechRoot.rotation.y += dt * 0.45;

  const pose = POSES[state.pose];
  const ground = groundFor(state.pose);
  const breath = Math.sin(t * 2.0);
  applyPose(rigRefs, pose, k);
  if (rigRefs.grip) rigRefs.grip.rotation.x += (rigRefs.gripRest + pose.weapon - rigRefs.grip.rotation.x) * k;
  if (!poseSnap) {
    sockets.torso.rotation.x += breath * 0.002;
    sockets.rightArm.rotation.x += breath * 0.002;
    sockets.leftArm.rotation.x -= breath * 0.002;
  }
  const lift = ground + (pose.lift ? pose.lift + Math.sin(t * 3) * 0.04 : 0);
  if (xf.id && !xf.hold) xf.at = THREE.MathUtils.clamp(xf.at + (xf.on ? dt : -dt), 0, duration(sequence()));
  if (xf.next && xf.at === 0) setForm(true, xf.next);
  if (xf.id && xf.at > 0) {
    const o = applyTransform(rigRefs, xf, sequence(), pose, xf.at);
    mechRoot.rotation.x = o.pitch;
    mechRoot.position.set(0, ground + o.y + Math.sin(t * 2.4) * 0.03 * Math.min(1, xf.at), o.z);
    xf.dirty = true;
  } else {
    if (xf.dirty) { foldTransform(xf); mechRoot.rotation.x = 0; mechRoot.position.z = 0; xf.dirty = false; }
    mechRoot.position.y += (lift - mechRoot.position.y) * k;
  }
  if (xfOpen) xfUi.tick();
  paint.setGlow(state.pose === "boost" ? 3 + Math.sin(t * 14) * 0.4 : 1.5 + breath * 0.12);

  controls.update();
  editor.update();
  composer.render();
}

function handleResize() {
  const wrap = canvas.parentElement;
  const w = Math.max(1, wrap.clientWidth);
  const h = Math.max(1, wrap.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
}
window.addEventListener("resize", handleResize);
handleResize();

// ==================== UI BINDINGS ====================
document.querySelectorAll(".inspector-tabs .tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".inspector-tabs .tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    if (btn.dataset.tab === "pilot") focusPilot();
    refreshEditor();
  });
});

const levelTag = (style, slot) => {
  const lv = progress.levels[partKey(style, slot)];
  return lv ? ` <em class="lv">+${lv}</em>` : "";
};
function renderPartsUI() {
  const container = document.getElementById("parts-list");
  const options = [...Object.keys(MECH_PRESETS).map((id) => ({ id, label: shortName(id) })), { id: "none", label: "None" }];
  container.innerHTML = PART_SLOTS.map(
    (slot) => `
    <div class="part-card">
      <div class="part-card-head">
        <span>${slot.label}</span>
        <span class="part-now">${shortName(state.parts[slot.key]).toUpperCase()}${levelTag(state.parts[slot.key], slot.key)}</span>
      </div>
      <div class="part-btns">
        ${options
          .map(
            (o) =>
              `<button class="p-opt ${state.parts[slot.key] === o.id ? "active" : ""}" data-slot="${slot.key}" data-val="${o.id}">${o.label}${levelTag(o.id, slot.key)}</button>`
          )
          .join("")}
      </div>
    </div>`
  ).join("");

  container.querySelectorAll(".p-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.parts[btn.dataset.slot] = btn.dataset.val;
      rebuildMech();
      renderPartsUI();
      history.commit();
    });
  });
}

function applyPreset(key) {
  const preset = MECH_PRESETS[key];
  if (!preset) return;
  state.blueprintKey = key;
  Object.keys(state.parts).forEach((k) => (state.parts[k] = key));
  state.palette = { ...preset.palette };
  syncMaterials();
  syncPaintInputs();
  rebuildMech();
  renderPartsUI();
  updateBlueprintPreview(key);

  document.querySelectorAll(".preset-group .chip-btn[data-preset]").forEach((b) => {
    b.classList.toggle("active", b.dataset.preset === key);
  });
}

document.getElementById("preset-list").innerHTML = Object.values(MECH_PRESETS).map((p) => `<button class="chip-btn ${p.id === state.blueprintKey ? "active" : ""}" data-preset="${p.id}" title="${p.role}">${p.name}</button>`).join("");
document.querySelectorAll(".preset-group .chip-btn[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    applyPreset(btn.dataset.preset);
    history.commit();
  });
});

document.getElementById("btn-random").addEventListener("click", () => {
  const keys = Object.keys(MECH_PRESETS);
  Object.keys(state.parts).forEach((slot) => {
    state.parts[slot] = keys[Math.floor(Math.random() * keys.length)];
  });
  const theme = PAINT_THEMES[Math.floor(Math.random() * PAINT_THEMES.length)];
  state.palette = paletteOf(theme);
  syncMaterials();
  syncPaintInputs();
  rebuildMech();
  renderPartsUI();
  history.commit();
});

document.getElementById("btn-scratch").addEventListener("click", () => {
  Object.keys(state.parts).forEach((slot) => (state.parts[slot] = "none"));
  rebuildMech();
  renderPartsUI();
  history.commit();
  document.querySelector('.inspector-tabs .tab-btn[data-tab="kitbash"]').click();
});

// ==================== KITBASH & CUSTOM GLB IMPORT ====================
const kbTypeSel = document.getElementById("kb-type");
kbTypeSel.innerHTML = KITBASH_BLOCKS.map((b) => `<option value="${b.id}">${b.name}</option>`).join("");

const newId = () => `blk_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
const selectedBlock = () => state.kitbash.find((b) => b.id === state.selectedBlockId);
const kitbashOpen = () => !arena?.running && document.getElementById("tab-kitbash").classList.contains("active");
let arena = null;

/** Blocks changed: update only the blocks, never the mech itself. */
function kitbashChanged(commit = true) {
  editor.sync();
  groundY = {};
  refreshXf();
  updateStatsHUD();
  renderKitbashUI();
  if (commit) history.commit();
}
function refreshEditor() {
  if (!kitbashOpen()) armPlacement(false);
  editor.refresh();
}

const editor = createKitbashEditor({
  scene, camera, dom: renderer.domElement, orbit: controls, state, sockets, mats, hpMats,
  isActive: kitbashOpen,
  onSelect: () => renderKitbashUI(),
  onChange: (b) => syncBlockInputs(b),
  onCommit: () => kitbashChanged(),
});

function addBlock(b) {
  const fold = KITBASH_BLOCKS.find((k) => k.id === b.type)?.fold;
  state.kitbash.push({ mat: "primary", rot: [0, 0, 0], scale: [1, 1, 1], ...(fold && { fold: [...fold] }), ...b, id: newId() });
  state.selectedBlockId = state.kitbash.at(-1).id;
  return state.kitbash.at(-1);
}
document.getElementById("btn-add-block").addEventListener("click", () => {
  const socket = document.getElementById("kb-socket").value;
  const pos = socket === "torso" ? [0, 0.7, 0.42] : socket === "root" ? [0, 2.0, 0] : [0, 0.2, 0.25];
  addBlock({ type: kbTypeSel.value, socket, pos });
  kitbashChanged();
});

// Place by clicking the mech surface
const placeBtn = document.getElementById("btn-place-block");
function armPlacement(on) {
  placeBtn.classList.toggle("active", on);
  document.getElementById("place-hint").classList.toggle("hidden", !on);
  editor.arm(on ? (hit) => {
    const b = addBlock({ type: kbTypeSel.value, socket: "torso", pos: [0, 0, 0] });
    editor.seat(b, hit);
    armPlacement(false);
    kitbashChanged();
  } : null);
}
placeBtn.addEventListener("click", () => armPlacement(!placeBtn.classList.contains("active")));

document.querySelectorAll("[data-gizmo]").forEach((btn) =>
  btn.addEventListener("click", () => setGizmo(btn.dataset.gizmo))
);
function setGizmo(mode) {
  editor.setMode(mode);
  document.querySelectorAll("[data-gizmo]").forEach((b) => b.classList.toggle("active", b.dataset.gizmo === mode));
}
document.getElementById("btn-snap").addEventListener("click", (e) => {
  editor.setSnap(e.currentTarget.classList.toggle("active"));
});

const gltfLoader = new GLTFLoader();
const toBase64 = (buf) => new Promise((ok) => {
  const fr = new FileReader();
  fr.onload = () => ok(fr.result.split(",")[1]);
  fr.readAsDataURL(new Blob([buf]));
});
const fromBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
/** Parse a GLB, centre it and fit it into a 0.9 unit box. */
async function parseGlb(buffer) {
  const model = (await gltfLoader.parseAsync(buffer, "")).scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const k = 0.9 / Math.max(size.x, size.y, size.z, 0.001);
  model.scale.multiplyScalar(k);
  model.position.sub(box.getCenter(new THREE.Vector3())).multiplyScalar(k);
  model.traverse((c) => {
    if (!c.isMesh) return;
    c.castShadow = c.receiveShadow = true;
    c.userData.sharedGeometry = true; // copies and undo snapshots share it, so nobody may dispose it
  });
  return new THREE.Group().add(model);
}
document.getElementById("input-import-glb").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const buf = await file.arrayBuffer();
    const glbScene = await parseGlb(buf);
    addBlock({ type: "custom_glb", label: file.name, socket: document.getElementById("kb-socket").value, pos: [0, 0.4, 0], glbScene, glbData: await toBase64(buf) });
    kitbashChanged();
  } catch (err) {
    alert("Không thể đọc file GLB: " + err.message);
  }
});

// Picture to block: traced here in the browser, the picture itself is never stored or sent
const imgPanel = document.getElementById("img-panel");
let imgSrc = null, imgTraced = null;
const imgOpt = (k) => Number(document.getElementById(`img-${k}`).value);
function retraceImage() {
  imgTraced = imgSrc && traceImage(imgSrc.px, { tol: imgOpt("tol"), layers: imgOpt("layers"), depth: imgOpt("depth") });
  drawPreview(document.getElementById("img-preview"), imgTraced, LAYER_MATS.map((m) => state.palette[m || "primary"]));
  document.getElementById("img-note").textContent = imgTraced ? `${imgTraced.layers.length} lớp, ${imgTraced.layers.flat().length} mảng` : "Không tách được hình khỏi nền. Hãy đổi độ tách nền hoặc dùng ảnh nền trơn.";
  document.getElementById("btn-img-add").disabled = !imgTraced;
}
document.getElementById("input-import-img").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    imgSrc = { px: await readImage(file), name: file.name.replace(/\.[^.]+$/, "").slice(0, 40) };
    imgPanel.classList.remove("hidden");
    retraceImage();
  } catch {
    arenaUi.toast("Không đọc được ảnh này. Hãy dùng PNG, JPG hoặc WebP.");
  }
});
imgPanel.addEventListener("input", retraceImage);
document.getElementById("btn-img-cancel").addEventListener("click", () => { imgSrc = null; imgPanel.classList.add("hidden"); });
document.getElementById("btn-img-add").addEventListener("click", () => {
  if (!imgTraced) return;
  const socket = document.getElementById("kb-socket").value;
  addBlock({ type: "image_block", label: imgSrc.name || "Khối từ ảnh", socket, img: imgTraced, pos: socket === "torso" ? [0, 0.7, 0.42] : socket === "root" ? [0, 2, 0.6] : [0, 0.2, 0.25], scale: [0.6, 0.6, 0.6] });
  imgSrc = null;
  imgPanel.classList.add("hidden");
  kitbashChanged();
});

const escapeHtml = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function renderKitbashUI() {
  document.getElementById("kb-count").textContent = state.kitbash.length;
  const list = document.getElementById("kb-list");
  if (!state.kitbash.length) {
    list.innerHTML = `<div class="hint" style="margin:0;">Chưa có khối tùy chỉnh nào. Chọn khối rồi bấm "+ Thêm khối" hoặc import file .GLB.</div>`;
    document.getElementById("kb-editor").classList.add("hidden");
    return;
  }

  list.innerHTML = state.kitbash
    .map((b, idx) => {
      const info = KITBASH_BLOCKS.find((k) => k.id === b.type);
      const name = b.label || (info ? info.name.split(" (")[0] : b.type);
      return `
      <div class="kb-item ${b.id === state.selectedBlockId ? "active" : ""}" data-id="${escapeHtml(b.id)}">
        <span>#${idx + 1} ${escapeHtml(name)}</span>
        <small>@${escapeHtml(b.socket)}</small>
      </div>`;
    })
    .join("");

  list.querySelectorAll(".kb-item").forEach((el) => {
    el.addEventListener("click", () => {
      editor.select(el.dataset.id);
    });
  });

  const sel = state.kitbash.find((b) => b.id === state.selectedBlockId);
  const panel = document.getElementById("kb-editor");
  if (!sel) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  const info = KITBASH_BLOCKS.find((k) => k.id === sel.type);
  const name = sel.label || (info ? info.name.split(" (")[0] : sel.type);
  document.getElementById("kb-edit-title").textContent = `${name} (@${sel.socket})`;
  document.getElementById("kb-mat").value = sel.mat;
  const f = sel.fold || [0, 0, 0, 0];
  document.querySelectorAll("[data-fold]").forEach((i) => (i.value = f[i.dataset.fold]));
  syncBlockInputs(sel);
}
document.getElementById("kb-fold").addEventListener("change", (e) => {
  const sel = selectedBlock(), i = Number(e.target.dataset.fold), v = Number(e.target.value);
  if (!sel || !Number.isFinite(v)) return;
  const f = [...(sel.fold || [0, 0, 0, 0])];
  f[i] = i === 3 ? THREE.MathUtils.clamp(v, -1, 1) : THREE.MathUtils.clamp(v, -360, 360);
  sel.fold = f;
  kitbashChanged();
  if (xf.id) { xf.hold = true; xf.at = duration(sequence()); } // show the opened state
});

/** Copy a block's transform into the sliders (also runs live while the gizmo moves). */
function syncBlockInputs(sel) {
  const map = [
    ["kb-px", "v-px", sel.pos[0], ""],
    ["kb-py", "v-py", sel.pos[1], ""],
    ["kb-pz", "v-pz", sel.pos[2], ""],
    ["kb-rx", "v-rx", sel.rot[0], "°"],
    ["kb-ry", "v-ry", sel.rot[1], "°"],
    ["kb-rz", "v-rz", sel.rot[2], "°"],
    ["kb-sx", "v-sx", sel.scale[0], ""],
    ["kb-sy", "v-sy", sel.scale[1], ""],
    ["kb-sz", "v-sz", sel.scale[2], ""],
  ];
  map.forEach(([id, vid, val, suf]) => {
    document.getElementById(id).value = val;
    document.getElementById(vid).textContent = `${Number(val).toFixed(suf ? 0 : 2)}${suf}`;
  });
}

function bindSlider(id, setter, suffix = "") {
  const el = document.getElementById(id);
  el.addEventListener("input", () => {
    const sel = state.kitbash.find((b) => b.id === state.selectedBlockId);
    if (!sel) return;
    const v = parseFloat(el.value);
    setter(sel, v);
    document.getElementById(id.replace("kb-", "v-")).textContent = `${v.toFixed(suffix ? 0 : 2)}${suffix}`;
    editor.sync();
  });
  el.addEventListener("change", () => history.commit());
}

bindSlider("kb-px", (b, v) => (b.pos[0] = v));
bindSlider("kb-py", (b, v) => (b.pos[1] = v));
bindSlider("kb-pz", (b, v) => (b.pos[2] = v));
bindSlider("kb-rx", (b, v) => (b.rot[0] = v), "°");
bindSlider("kb-ry", (b, v) => (b.rot[1] = v), "°");
bindSlider("kb-rz", (b, v) => (b.rot[2] = v), "°");
bindSlider("kb-sx", (b, v) => (b.scale[0] = v));
bindSlider("kb-sy", (b, v) => (b.scale[1] = v));
bindSlider("kb-sz", (b, v) => (b.scale[2] = v));

document.getElementById("kb-mat").addEventListener("change", (e) => {
  const sel = state.kitbash.find((b) => b.id === state.selectedBlockId);
  if (!sel) return;
  sel.mat = e.target.value;
  kitbashChanged();
});

const mirrorImage = (img) => ({ ...img, layers: img.layers.map((l) => l.map((s) => ({ o: s.o.map(([x, y]) => [-x, y]).reverse(), h: s.h.map((q) => q.map(([x, y]) => [-x, y]).reverse()) }))) });
document.getElementById("btn-kb-mirror").addEventListener("click", () => {
  const sel = state.kitbash.find((b) => b.id === state.selectedBlockId);
  if (!sel) return;
  const mirrorSocket = sel.socket === "leftArm" ? "rightArm" : sel.socket === "rightArm" ? "leftArm" : sel.socket;
  const copy = {
    ...sel,
    id: newId(),
    socket: mirrorSocket,
    pos: [-sel.pos[0], sel.pos[1], sel.pos[2]],
    rot: [sel.rot[0], -sel.rot[1], -sel.rot[2]],
    scale: [...sel.scale],
    ...(sel.fold && { fold: [sel.fold[0], -sel.fold[1], -sel.fold[2], sel.fold[3]] }),
    ...(sel.img && { img: mirrorImage(sel.img) }),
  };
  state.kitbash.push(copy);
  state.selectedBlockId = copy.id;
  kitbashChanged();
});

document.getElementById("btn-kb-dup").addEventListener("click", () => {
  const sel = state.kitbash.find((b) => b.id === state.selectedBlockId);
  if (!sel) return;
  const copy = {
    ...sel,
    id: newId(),
    pos: [sel.pos[0] + 0.15, sel.pos[1] + 0.15, sel.pos[2]],
    rot: [...sel.rot],
    scale: [...sel.scale],
    ...(sel.fold && { fold: [...sel.fold] }),
  };
  state.kitbash.push(copy);
  state.selectedBlockId = copy.id;
  kitbashChanged();
});

document.getElementById("btn-kb-del").addEventListener("click", () => {
  state.kitbash = state.kitbash.filter((b) => b.id !== state.selectedBlockId);
  state.selectedBlockId = null;
  kitbashChanged();
});

// ==================== PAINT & STUDIO SHADERS ====================
const paletteOf = ({ name, ...colours }) => ({ ...colours });
function renderPaintPresets() {
  const el = document.getElementById("paint-presets");
  el.innerHTML = PAINT_THEMES.map(
    (t, idx) => `
    <button class="paint-preset-btn" data-idx="${idx}">
      <span class="swatch" style="background:linear-gradient(135deg,${t.primary} 50%,${t.secondary} 50%)"></span>
      <span>${t.name}</span>
    </button>`
  ).join("");
  el.querySelectorAll(".paint-preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = PAINT_THEMES[Number(btn.dataset.idx)];
      state.palette = paletteOf(t);
      syncMaterials();
      syncPaintInputs();
      history.commit();
    });
  });
}

function syncPaintInputs() {
  document.getElementById("col-primary").value = state.palette.primary;
  document.getElementById("col-secondary").value = state.palette.secondary;
  // Two channels are optional in older saves: show the colour they are derived from
  document.getElementById("col-primaryAlt").value = state.palette.primaryAlt || `#${mats.primaryAlt.color.getHexString()}`;
  document.getElementById("col-gold").value = state.palette.gold || "#e6b325";
  document.getElementById("col-accent").value = state.palette.accent;
  document.getElementById("col-frame").value = state.palette.frame;
  document.getElementById("col-glow").value = state.palette.glow;
  document.getElementById("mat-metal").value = state.palette.metalness;
  document.getElementById("mat-rough").value = state.palette.roughness;
  document.getElementById("v-metal").textContent = state.palette.metalness.toFixed(2);
  document.getElementById("v-rough").textContent = state.palette.roughness.toFixed(2);
  document.getElementById("mat-bloom").value = bloomPass.strength;
  document.getElementById("v-bloom").textContent = bloomPass.strength.toFixed(2);
}

["primary", "primaryAlt", "secondary", "accent", "gold", "frame", "glow"].forEach((k) => {
  const el = document.getElementById(`col-${k}`);
  el.addEventListener("input", () => {
    state.palette[k] = el.value;
    syncMaterials();
    if (k === "primary" && !state.palette.primaryAlt) syncPaintInputs();
  });
  el.addEventListener("change", () => history.commit());
});
["mat-metal", "mat-rough"].forEach((id) => document.getElementById(id).addEventListener("change", () => history.commit()));

document.getElementById("mat-metal").addEventListener("input", (e) => {
  state.palette.metalness = parseFloat(e.target.value);
  document.getElementById("v-metal").textContent = state.palette.metalness.toFixed(2);
  syncMaterials();
});
document.getElementById("mat-rough").addEventListener("input", (e) => {
  state.palette.roughness = parseFloat(e.target.value);
  document.getElementById("v-rough").textContent = state.palette.roughness.toFixed(2);
  syncMaterials();
});
document.getElementById("mat-ink").addEventListener("input", (e) => {
  const v = parseFloat(e.target.value);
  document.getElementById("v-ink").textContent = v.toFixed(2);
  paint.setInk(v);
});
document.getElementById("mat-bloom").addEventListener("input", (e) => {
  const v = parseFloat(e.target.value);
  document.getElementById("v-bloom").textContent = v.toFixed(2);
  bloomPass.strength = v;
});

// ==================== BLUEPRINT MODAL ====================
const bpModal = document.getElementById("bp-modal");
const modalImg = document.getElementById("modal-bp-img");

function updateBlueprintPreview(key) {
  const p = MECH_PRESETS[key];
  if (!p) return;
  document.getElementById("pip-title").textContent = `6 góc nhìn: ${p.name}`;
  document.getElementById("pip-img").src = p.blueprint;
  modalImg.src = p.blueprint;
  document.querySelectorAll(".modal-tabs .chip-btn").forEach((b) => b.classList.toggle("active", b.dataset.bp === key));
  syncRefOverlay();
}

document.getElementById("btn-blueprint").addEventListener("click", () => bpModal.classList.remove("hidden"));
document.getElementById("pip-expand").addEventListener("click", () => bpModal.classList.remove("hidden"));
document.getElementById("pip-img").addEventListener("click", () => bpModal.classList.remove("hidden"));
document.getElementById("btn-close-modal").addEventListener("click", () => bpModal.classList.add("hidden"));
bpModal.addEventListener("click", (e) => {
  if (e.target === bpModal) bpModal.classList.add("hidden");
});
document.getElementById("bp-tabs").innerHTML = Object.values(MECH_PRESETS).map((p) => `<button class="chip-btn ${p.id === state.blueprintKey ? "active" : ""}" data-bp="${p.id}">${shortName(p.id)}</button>`).join("");
document.querySelectorAll(".modal-tabs .chip-btn").forEach((btn) => {
  btn.addEventListener("click", () => updateBlueprintPreview(btn.dataset.bp));
});

// ==================== SAVE / LOAD JSON & EXPORT GLB ====================
document.getElementById("btn-save-json").addEventListener("click", () => {
  const kitbash = state.kitbash.map(({ glbScene, ...rest }) => rest); // imported GLBs travel inside the file as glbData
  const payload = { version: 2, blueprint: state.blueprintKey, parts: state.parts, palette: state.palette, kitbash, xform: state.xform, pilot: state.pilot };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "mech_blueprint.json";
  a.click();
});

const HEX = /^#[0-9a-f]{6}$/i;
const triple = (v, d, lo, hi) => (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? v.map((n) => THREE.MathUtils.clamp(n, lo, hi)) : d);
/** Accept only values the studio understands, so an edited or old file cannot break the scene. */
async function loadBuild(data) {
  if (!data || typeof data !== "object") throw new Error("không phải blueprint");
  const parts = { ...state.parts };
  for (const k in parts) if (data.parts?.[k] === "none" || Object.hasOwn(MECH_PRESETS, data.parts?.[k] ?? "")) parts[k] = data.parts[k];
  const palette = { ...state.palette };
  if (data.palette && typeof data.palette === "object") {
    delete palette.primaryAlt;
    delete palette.gold;
    for (const k of ["primary", "primaryAlt", "secondary", "accent", "gold", "frame", "glow"]) if (HEX.test(data.palette[k])) palette[k] = data.palette[k];
    for (const k of ["metalness", "roughness"]) if (Number.isFinite(data.palette[k])) palette[k] = THREE.MathUtils.clamp(data.palette[k], 0, 1);
  }
  const kitbash = [];
  for (const b of Array.isArray(data.kitbash) ? data.kitbash : []) {
    if (!b || typeof b !== "object") continue;
    const custom = b.type === "custom_glb" && typeof b.glbData === "string";
    const img = b.type === "image_block" ? cleanImageBlock(b.img) : null;
    if (!custom && !img && !KITBASH_BLOCKS.some((k) => k.id === b.type)) continue;
    kitbash.push({
      id: newId(), type: b.type, socket: Object.hasOwn(sockets, b.socket) ? b.socket : "torso", mat: Object.hasOwn(mats, b.mat) ? b.mat : "primary",
      pos: triple(b.pos, [0, 0, 0], -4, 4), rot: triple(b.rot, [0, 0, 0], -360, 360), scale: triple(b.scale, [1, 1, 1], 0.2, 3),
      ...(Array.isArray(b.fold) && b.fold.length === 4 && b.fold.every(Number.isFinite) && { fold: b.fold.map((v, i) => THREE.MathUtils.clamp(v, i === 3 ? -1 : -360, i === 3 ? 1 : 360)) }),
      ...(img && { img, label: String(b.label || "Khối từ ảnh").slice(0, 40) }),
      ...(custom && { label: String(b.label || "GLB"), glbData: b.glbData, glbScene: await parseGlb(fromBase64(b.glbData)) }),
    });
  }
  const xform = {};
  for (const id in TRANSFORMS) { const s = cleanSequence(data.xform?.[id], TRANSFORMS[id]); if (s) xform[id] = s; }
  Object.assign(state, { parts, palette, kitbash, xform, selectedBlockId: null, ...(data.pilot && { pilot: cleanPilot(data.pilot) }) });
  if (Object.hasOwn(MECH_PRESETS, data.blueprint ?? "")) updateBlueprintPreview((state.blueprintKey = data.blueprint));
  refreshAll();
}
function refreshAll() {
  syncMaterials();
  syncPaintInputs();
  rebuildMech();
  editor.sync();
  renderPartsUI();
  renderKitbashUI();
  syncPilot();
  renderPilotUI();
}

document.getElementById("input-load-json").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    await loadBuild(JSON.parse(await file.text()));
    history.commit();
  } catch (err) {
    alert("File JSON không hợp lệ: " + err.message);
  }
});

document.getElementById("btn-export-glb").addEventListener("click", () => {
  const exporter = new GLTFExporter();
  exporter.parse(
    mechRoot,
    (result) => {
      const blob = new Blob([result], { type: "model/gltf-binary" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "custom_mech.glb";
      a.click();
    },
    (err) => alert("Lỗi xuất GLB: " + err),
    { binary: true }
  );
});

// ==================== UNDO / REDO ====================
const history = createHistory(
  () => ({
    blueprintKey: state.blueprintKey,
    parts: { ...state.parts },
    palette: { ...state.palette },
    xform: cloneSequence(state.xform),
    pilot: cleanPilot(state.pilot),
    kitbash: state.kitbash.map((b) => ({ ...b, pos: [...b.pos], rot: [...b.rot], scale: [...b.scale], ...(b.fold && { fold: [...b.fold] }) })),
  }),
  (s) => {
    state.parts = { ...s.parts };
    state.palette = { ...s.palette };
    state.xform = cloneSequence(s.xform);
    state.pilot = cleanPilot(s.pilot);
    state.kitbash = s.kitbash.map((b) => ({ ...b, pos: [...b.pos], rot: [...b.rot], scale: [...b.scale], ...(b.fold && { fold: [...b.fold] }) }));
    if (!selectedBlock()) state.selectedBlockId = null;
    state.blueprintKey = s.blueprintKey;
    updateBlueprintPreview(s.blueprintKey);
    document.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === s.blueprintKey));
    refreshAll();
  }
);
document.getElementById("btn-undo").addEventListener("click", () => history.undo());
document.getElementById("btn-redo").addEventListener("click", () => history.redo());
window.addEventListener("keydown", (e) => {
  if (arena.running || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== "range") return;
  const key = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (key === "z" || key === "y")) {
    e.preventDefault();
    key === "y" || e.shiftKey ? history.redo() : history.undo();
    return;
  }
  if (!kitbashOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  const mode = { q: "surface", w: "translate", e: "rotate", r: "scale" }[key];
  if (mode) setGizmo(mode);
  else if (key === "escape") placeBtn.classList.contains("active") ? armPlacement(false) : editor.select(null);
  else if (key === "delete" && selectedBlock()) document.getElementById("btn-kb-del").click();
});

// ==================== TEST ARENA ====================
const arenaUi = createArenaUi({ camera, canvas: renderer.domElement });
arena = createArena({ scene, camera, root: mechRoot, sockets, ui: arenaUi, pilot });
let manualArena = false; // tests drive the simulation themselves
const studioLook = { bg: scene.background.clone(), fog: scene.fog.density };

function stepArena(dt, input) {
  arena.step(dt, input);
  const p = arena.debug.player;
  keyLight.target.position.set(p.pos.x, 0, p.pos.z);
  keyLight.position.set(p.pos.x + 9, 20, p.pos.z + 8);
  paint.setGlow(p.over > 0 ? 3 : p.dash > 0 || p.lift ? 2.6 : 1.6);
  arenaUi.update(arena.debug, dt);
}
function shadowArea(r, far) {
  Object.assign(keyLight.shadow.camera, { left: -r, right: r, top: r + 1, bottom: -r + 2, far });
  keyLight.shadow.camera.updateProjectionMatrix();
}
scene.add(keyLight.target);

async function enterArena(stage = progress.stage) {
  if (arena.running) return;
  if (state.parts.legs === "none" || state.parts.torso === "none") return arenaUi.toast("Mech cần có Thân và Chân để xuất kích");
  wakeAudio();
  arenaUi.toast("Đang chuẩn bị đấu trường");
  await loadLods();
  if (arena.running) return;
  arenaUi.toast("");
  armPlacement(false);
  state.turntable = false;
  document.getElementById("btn-turntable").classList.remove("active");
  document.body.classList.add("in-arena");
  handleResize();
  hangar.visible = pilot.root.visible = false;
  controls.enabled = false;
  camTargetPos = null;
  scene.background.set(0x1c2430);
  scene.fog.color.set(0x1c2430);
  scene.fog.density = 0.014;
  camera.fov = 48;
  camera.updateProjectionMatrix();
  shadowArea(17, 44);
  xf.at = 0; setForm(false); foldTransform(xf);
  mechRoot.rotation.set(0, 0, 0);
  mechRoot.position.z = 0;
  arena.enter({ parts: { ...state.parts }, kitbash: state.kitbash, levels: progress.levels, rig: rigRefs, stage, textures: deckTextures, xf, forms: xf.ids.map((id) => ({ id, seq: state.xform[id] || TRANSFORMS[id] })), pilotCfg: state.pilot });
  editor.refresh();
  arenaUi.open(arena.debug.player, !!xf.id);
}
function leaveArena() {
  if (!arena.running) return;
  arena.exit();
  arenaUi.close();
  document.body.classList.remove("in-arena");
  handleResize();
  hangar.visible = pilot.root.visible = true;
  controls.enabled = true;
  scene.background.copy(studioLook.bg);
  scene.fog.color.copy(studioLook.bg);
  scene.fog.density = studioLook.fog;
  camera.fov = 36;
  camera.updateProjectionMatrix();
  keyLight.position.set(4.8, 7.8, 5.2);
  keyLight.target.position.set(0, 0, 0);
  shadowArea(4, 22);
  pilot.root.position.set(-1.95, 0.08, 1.3);
  pilot.root.rotation.y = 0.2;
  syncPilot();
  rebuildMech(); // joints back to their rest values
  renderPartsUI();
  setCameraView("hero", true);
  editor.refresh();
}
arenaUi.on({
  exit: leaveArena,
  drag: (dx) => arena.drag(dx),
  retry: () => { const s = arenaUi.lastStage; leaveArena(); enterArena(s); },
  next: () => { leaveArena(); enterArena(progress.stage); },
  result: (r) => {
    for (const k of r.loot) progress.levels[k] = Math.min(10, (progress.levels[k] || 0) + 1);
    if (r.win) progress.stage = Math.max(progress.stage, r.stage + 1);
    saveProgress();
  },
});
document.getElementById("btn-arena").addEventListener("click", () => enterArena());

xfUi = createTransformUi(document.getElementById("xf-panel"), {
  get store() { return state.xform; }, id: () => xf.id, ids: () => xf.ids, pick: (id) => { foldTransform(xf); xf.id = id; xf.at = duration(sequence()); xf.hold = true; }, open: () => xfOpen, sequence, time: () => xf.at, commit: () => history.commit(),
  scrub: (v) => { xf.at = v; xf.hold = true; },
});

// ==================== INIT ====================
renderPaintPresets();
syncMaterials();
syncPaintInputs();
renderPartsUI();
renderKitbashUI();
renderPilotUI();
rebuildMech();
paint.setInk(0.36);
loadMicroSurface("/assets/shared/textures/armor_roughness.png");

const loadEl = document.getElementById("model-loading");
Promise.all([
  loadModelLibrary((f) => (loadEl.textContent = `Đang tải model ${Math.round(f * 100)}%`)),
  loadShared(KITBASH_BLOCKS.map((b) => b.id), ["launch_pad", "gantry_tower", "hangar_crates", "weapon_rack", "arena_cover"]),
  loadPilot(),
]).then(() => {
  syncPilot();
  loadEl.remove();
  dressHangar();
  rebuildMech();
  editor.sync();
  document.body.dataset.ready = "1";
});

// Test hook used by tools/*.mjs
window.__mech = {
  state, scene, camera, renderer, editor, history, arena, progress, loadBuild, enterArena, leaveArena, sockets,
  manualArena: (v) => (manualArena = v),
  stepArena,
  pilot, focusPilot, syncPilot, get xf() { return xf; }, setForm, sequence,
  shot(preset, view, pose = "idle", zoom, form, formId) {
    if (preset) applyPreset(preset);
    if (formId) xf.id = formId;
    if (form !== undefined) { xf.hold = true; xf.at = form * (xf.id ? duration(sequence()) : 0); }
    state.pose = pose;
    poseSnap = true;
    setCameraView(view, true);
    if (zoom) { // [targetY, distance scale]
      const off = camera.position.clone().sub(controls.target).multiplyScalar(zoom[1]);
      controls.target.y = zoom[0];
      controls.minDistance = 0.5;
      camera.position.copy(controls.target).add(off);
      controls.update();
    }
  },
};

// Support ?view=front|back|left|right|top|hero for direct 6-view inspection
const initView = new URLSearchParams(window.location.search).get("view");
if (initView && CAMERA_VIEWS[initView]) {
  setCameraView(initView, true);
}
animate();
