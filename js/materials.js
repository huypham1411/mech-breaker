import * as THREE from "three";
import { createMechaPBRTextures } from "./pbrTextures.js";

const CHANNELS = ["primary", "primaryAlt", "secondary", "accent", "gold", "frame", "glow"];
let codeTex = null;
const micro = { value: null }; // tiling greyscale roughness shared by every Blender part
micro.value = new THREE.DataTexture(new Uint8Array([191, 191, 191, 255]), 1, 1);
micro.value.needsUpdate = true;

export function loadMicroSurface(url) {
  new THREE.TextureLoader().load(url, (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    micro.value = t;
  }, undefined, () => {});
}

/** Triplanar roughness in part space: no UVs needed, no seams across armour edges. */
function addMicroSurface(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.microMap = micro;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPartP; varying vec3 vPartN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPartP = position; vPartN = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D microMap; varying vec3 vPartP; varying vec3 vPartN;")
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        vec3 mw = pow( abs( normalize( vPartN ) ), vec3( 4.0 ) ); mw /= mw.x + mw.y + mw.z;
        float mr = texture2D( microMap, vPartP.yz * 1.7 ).g * mw.x + texture2D( microMap, vPartP.xz * 1.7 ).g * mw.y + texture2D( microMap, vPartP.xy * 1.7 ).g * mw.z;
        roughnessFactor = clamp( roughnessFactor * ( 0.4 + mr * 0.8 ), 0.05, 1.0 );`);
  };
  m.customProgramCacheKey = () => "micro";
}

/** One paint job: `mats` for code-built parts (tiled textures), `hpMats` for Blender parts (baked AO). */
export function createPaint(palette) {
  codeTex ||= createMechaPBRTextures();
  const mats = {}, hpMats = {};
  for (const k of CHANNELS) {
    const glow = k === "glow";
    mats[k] = new THREE.MeshStandardMaterial(glow ? { metalness: 0.1, roughness: 0.15, emissive: 0xffffff }
      : { bumpMap: codeTex.bumpMap, bumpScale: 0.014, roughnessMap: ["accent", "gold", "frame"].includes(k) ? null : codeTex.roughnessMap });
    hpMats[k] = new THREE.MeshStandardMaterial(glow ? { metalness: 0.1, roughness: 0.15, emissive: 0xffffff } : { vertexColors: true });
    if (glow) mats[k].defines.BLOOM_SOURCE = hpMats[k].defines.BLOOM_SOURCE = "";
    else addMicroSurface(hpMats[k]);
    mats[k].name = hpMats[k].name = k;
  }
  // Panel lines on Blender parts: thin inlaid strips the ink slider can fade
  hpMats.ink = mats.ink = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, depthWrite: false });
  hpMats.ink.name = "ink";
  const paint = {
    mats, hpMats,
    setInk(v) { hpMats.ink.opacity = Math.min(1, v * 2.4); hpMats.ink.visible = v > 0.01; },
    setGlow(v) { mats.glow.emissiveIntensity = hpMats.glow.emissiveIntensity = v; },
    apply(p) {
      const primary = new THREE.Color(p.primary);
      const hsl = primary.getHSL({});
      const alt = p.primaryAlt ? new THREE.Color(p.primaryAlt) : primary.clone().offsetHSL(0.01, -0.04, hsl.l > 0.5 ? -0.14 : 0.1);
      const col = { primary, primaryAlt: alt, secondary: p.secondary, accent: p.accent, gold: p.gold || "#e6b325", frame: p.frame, glow: p.glow };
      for (const k of CHANNELS) {
        mats[k].color.set(col[k]);
        hpMats[k].color.set(col[k]);
        if (!["gold", "frame", "glow"].includes(k)) {
          mats[k].metalness = p.metalness;
          mats[k].roughness = p.roughness;
          hpMats[k].metalness = p.metalness * 0.45; // satin paint over plastic, not bare metal
          hpMats[k].roughness = Math.min(1, p.roughness + 0.14);
        }
      }
      mats.glow.emissive.set(p.glow);
      hpMats.glow.emissive.set(p.glow);
      mats.gold.metalness = 0.72; mats.gold.roughness = 0.28;
      hpMats.gold.metalness = 0.5; hpMats.gold.roughness = 0.38;
      mats.frame.metalness = 0.76; mats.frame.roughness = 0.38;
      hpMats.frame.metalness = 0.5; hpMats.frame.roughness = 0.5;
      hpMats.ink.color.copy(hpMats.frame.color);
      const bright = hsl.l > 0.6; // leave headroom so white armour keeps its shading
      hpMats.primary.color.multiplyScalar(bright ? 0.74 : 1);
      hpMats.primaryAlt.color.multiplyScalar(bright ? 0.66 : 0.9);
      hpMats.frame.color.multiplyScalar(1.9).offsetHSL(0, -0.12, 0.012);
      return paint;
    },
  };
  paint.setGlow(1.5);
  return paint.apply(palette);
}
