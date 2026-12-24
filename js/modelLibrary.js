import * as THREE from "three";
import { MECH_PRESETS, KITBASH_BLOCKS } from "./mechParts.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/**
 * Loads the Blender-built parts in /assets/models/<style>_<slot>.glb.
 * Mesh material names are paint channels, so every part shares the live paint materials.
 * A missing file is not an error: the caller falls back to the code-built part.
 */
export const STYLES = Object.keys(MECH_PRESETS);
export const SLOTS = ["head", "torso", "leftArm", "rightArm", "legs", "backpack", "rightWeapon", "leftWeapon"];
const parts = new Map();
const lods = new Map();
const blocks = new Map();
const props = new Map();

/** Fetch many GLBs a few at a time. Missing files are skipped. */
async function loadSet(target, entries) {
  const loader = new GLTFLoader();
  const queue = [...entries];
  await Promise.all(
    [1, 2, 3, 4].map(async () => {
      for (let e; (e = queue.shift()); ) {
        try {
          target.set(e[0], (await loader.loadAsync(e[1])).scene);
        } catch {
          console.info(`[models] ${e[1]} unavailable`);
        }
      }
    })
  );
}

/** Light meshes used for arena opponents. */
export const loadLods = () =>
  lods.size ? null : loadSet(lods, STYLES.flatMap((st) => SLOTS.map((sl) => [`${st}_${sl}`, `/assets/models/lod/${st}_${sl}.glb`])));

/** Shared assets by Antigravity: kitbash blocks and props, listed in the manifest. */
export async function loadShared(blockIds, propIds) {
  await loadSet(blocks, blockIds.map((id) => [id, `/assets/${KITBASH_BLOCKS.find((b) => b.id === id)?.own ? "models" : "shared"}/kitbash/${id}.glb`]));
  await loadSet(props, propIds.map((id) => [id, `/assets/shared/props/${id}.glb`]));
}

const bind = (src, pick) => {
  const obj = src.clone(true);
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.material = pick(o.material);
    o.castShadow = o.receiveShadow = true;
    o.userData.sharedGeometry = true;
  });
  return obj;
};

/** A kitbash block whose `primary` channel uses the paint slot the player chose. */
export function getBlockModel(id, mats, chosen) {
  const src = blocks.get(id);
  return src ? bind(src, (m) => (m.name === "primary" ? chosen : mats[m.name] || chosen)) : null;
}
export function getProp(id, mats) {
  const src = props.get(id);
  return src ? bind(src, (m) => mats[m.name] || m) : null;
}

export async function loadModelLibrary(onProgress) {
  const loader = new GLTFLoader();
  const jobs = STYLES.flatMap((st) => SLOTS.map((sl) => `${st}_${sl}`));
  let done = 0;
  const total = jobs.length;
  const worker = async () => {
    for (let id; (id = jobs.shift()); ) {
      for (let attempt = 0; attempt < 3 && !parts.has(id); attempt++) {
        try {
          parts.set(id, (await loader.loadAsync(`/assets/models/${id}.glb`)).scene);
        } catch (err) {
          if (err?.response?.status === 404 || attempt === 2) {
            console.info(`[models] ${id}.glb unavailable, using the code-built part`);
            break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      }
      onProgress?.(++done / total);
    }
  };
  await Promise.all([1, 2, 3, 4].map(worker)); // a simple local server refuses large bursts
  return parts.size;
}

export const hasModel = (style, slot) => parts.has(`${style}_${slot}`);

/** Clone a part (geometry shared, materials bound to the paint channels in `mats`). */
export function getModel(style, slot, mats, lod = false) {
  const id = `${style}_${slot}`;
  const src = (lod && lods.get(id)) || parts.get(id);
  return src ? bind(src, (m) => mats[m.name] || mats.primary) : null;
}
