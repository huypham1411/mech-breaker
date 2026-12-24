import * as THREE from "three";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { getBlockModel } from "./modelLibrary.js";
import { buildImageBlock } from "./imageBlock.js";

/**
 * Direct manipulation of kitbash blocks in the viewport.
 * Block objects live outside the part rebuild, so dragging never rebuilds the mech.
 */
export function createKitbashEditor({ scene, camera, dom, orbit, state, sockets, mats, hpMats, isActive, onSelect, onChange, onCommit }) {
  const objects = new Map(); // block id -> Object3D
  const ray = new THREE.Raycaster();
  const gizmo = new TransformControls(camera, dom);
  gizmo.setSize(0.8);
  scene.add(gizmo.getHelper());
  const outline = new THREE.BoxHelper(new THREE.Object3D(), 0x22d3ee);
  outline.visible = false;
  outline.material.depthTest = false;
  outline.material.transparent = true;
  outline.material.opacity = 0.7;
  scene.add(outline);

  let mode = "surface"; // surface | translate | rotate | scale
  let snap = false;
  let placing = null; // block type waiting for a surface click
  let surfaceDrag = null;
  let fold = 0; // 0 robot, 1 transformed
  const find = (id) => state.kitbash.find((b) => b.id === id);
  const selected = () => find(state.selectedBlockId);

  // -- objects -------------------------------------------------------------
  function makeObject(b) {
    let o;
    if (b.type === "image_block") o = buildImageBlock(b.img, hpMats, hpMats[b.mat] || hpMats.primary);
    else if (b.type === "custom_glb" && b.glbScene) o = b.glbScene.clone(true);
    else {
      o = getBlockModel(b.type, hpMats, hpMats[b.mat] || hpMats.primary);
      if (!o) o = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.12), mats[b.mat] || mats.primary); // file missing
    }
    // What moves when transforming: the block's own joint, or all of it
    let mover = o.getObjectByName("fold");
    if (!mover) {
      mover = new THREE.Group().add(o);
      o = new THREE.Group().add(mover);
    }
    o.userData.mover = { n: mover, rot: mover.rotation.toArray().slice(0, 3), pos: mover.position.clone() };
    o.traverse((n) => (n.userData.blockId = b.id));
    o.userData.look = `${b.type}|${b.mat}`;
    return o;
  }
  function drop(id) {
    const o = objects.get(id);
    if (!o) return;
    if (gizmo.object === o) gizmo.detach();
    o.removeFromParent();
    o.traverse((n) => n.geometry && !n.userData.sharedGeometry && n.geometry.dispose());
    objects.delete(id);
  }
  const place = (o, b) => {
    o.position.set(...b.pos);
    o.rotation.set(...b.rot.map(THREE.MathUtils.degToRad));
    o.scale.set(...b.scale);
    foldBlock(o, b);
  };
  function foldBlock(o, b) {
    const { n, rot, pos } = o.userData.mover, f = b.fold || [0, 0, 0, 0];
    n.rotation.set(...rot.map((r, i) => r + THREE.MathUtils.degToRad(f[i]) * fold));
    n.position.copy(pos).z += f[3] * fold;
  }
  /** Make the scene match state.kitbash. Unchanged blocks are left alone. */
  function sync() {
    for (const id of [...objects.keys()]) if (!find(id)) drop(id);
    for (const b of state.kitbash) {
      let o = objects.get(b.id);
      if (o && o.userData.look !== `${b.type}|${b.mat}`) {
        drop(b.id);
        o = null;
      }
      if (!o) objects.set(b.id, (o = makeObject(b)));
      const parent = sockets[b.socket] || sockets.root;
      if (o.parent !== parent) parent.add(o);
      place(o, b);
    }
    refreshGizmo();
  }
  function readBack(b, o) {
    b.pos = o.position.toArray().map((v) => +v.toFixed(3));
    b.rot = [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => +THREE.MathUtils.radToDeg(v).toFixed(1));
    b.scale = o.scale.toArray().map((v) => +THREE.MathUtils.clamp(v, 0.2, 3).toFixed(2));
  }

  // -- gizmo ---------------------------------------------------------------
  function refreshGizmo() {
    const o = isActive() ? objects.get(state.selectedBlockId) : null;
    outline.visible = !!o;
    if (o) outline.setFromObject(o);
    if (o && mode !== "surface") {
      gizmo.attach(o);
      gizmo.setMode(mode);
      gizmo.setSpace(mode === "translate" ? "world" : "local");
    } else gizmo.detach();
    gizmo.setTranslationSnap(snap ? 0.05 : null);
    gizmo.setRotationSnap(snap ? THREE.MathUtils.degToRad(15) : null);
    gizmo.setScaleSnap(snap ? 0.1 : null);
  }
  gizmo.addEventListener("dragging-changed", (e) => {
    orbit.enabled = !e.value;
    const b = selected();
    if (!e.value && b && gizmo.object) {
      readBack(b, gizmo.object);
      place(gizmo.object, b);
      onCommit();
    }
  });
  gizmo.addEventListener("objectChange", () => {
    const b = selected();
    if (!b || !gizmo.object) return;
    readBack(b, gizmo.object);
    onChange(b);
  });

  // -- picking -------------------------------------------------------------
  function cast(ev, wantBlocks) {
    const r = dom.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
    return ray.intersectObject(sockets.root, true).find((h) => h.object.isMesh && !!h.object.userData.blockId === wantBlocks);
  }
  /** Which socket a mech surface belongs to (weapons follow the arm that holds them). */
  function socketOf(o) {
    for (let n = o; n; n = n.parent) for (const k in sockets) if (sockets[k] === n) return k;
    return "root";
  }
  /** Seat a block on a surface hit: its +Z faces along the surface normal. */
  function seat(b, hit) {
    const key = socketOf(hit.object);
    const parent = sockets[key];
    const n = hit.normal.clone().transformDirection(hit.object.matrixWorld);
    const up = Math.abs(n.y) > 0.95 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const m = new THREE.Matrix4().lookAt(n, new THREE.Vector3(), up); // object +Z looks along n
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    q.premultiply(parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    const e = new THREE.Euler().setFromQuaternion(q);
    b.socket = key;
    const p = parent.worldToLocal(hit.point.clone());
    if (snap) p.set(...p.toArray().map((v) => Math.round(v / 0.05) * 0.05));
    b.pos = p.toArray().map((v) => +v.toFixed(3));
    b.rot = [e.x, e.y, e.z].map((v) => +THREE.MathUtils.radToDeg(v).toFixed(1));
  }

  let down = null;
  dom.addEventListener("pointerdown", (ev) => {
    if (!isActive() || ev.button !== 0 || gizmo.axis) return;
    down = { x: ev.clientX, y: ev.clientY };
    if (placing || mode !== "surface") return;
    const hit = cast(ev, true);
    if (hit) {
      select(hit.object.userData.blockId);
      surfaceDrag = { id: hit.object.userData.blockId, moved: false };
      orbit.enabled = false;
      dom.setPointerCapture(ev.pointerId);
    }
  });
  dom.addEventListener("pointermove", (ev) => {
    if (!surfaceDrag || !down) return;
    if (!surfaceDrag.moved && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) < 4) return;
    surfaceDrag.moved = true;
    const hit = cast(ev, false);
    const b = find(surfaceDrag.id);
    if (!hit || !b) return;
    seat(b, hit);
    sync();
    onChange(b);
  });
  const end = (ev) => {
    if (surfaceDrag) {
      if (surfaceDrag.moved) onCommit();
      surfaceDrag = null;
      orbit.enabled = true;
      down = null;
      return;
    }
    if (!down || ev.type === "pointercancel") return void (down = null);
    const still = Math.hypot(ev.clientX - down.x, ev.clientY - down.y) < 5;
    down = null;
    if (!still || !isActive() || gizmo.dragging) return;
    if (placing) {
      const hit = cast(ev, false);
      if (hit) placing(hit);
      return;
    }
    const hit = cast(ev, true);
    select(hit ? hit.object.userData.blockId : null);
  };
  dom.addEventListener("pointerup", end);
  dom.addEventListener("pointercancel", end);

  function select(id) {
    if (id === state.selectedBlockId) return refreshGizmo();
    state.selectedBlockId = id;
    refreshGizmo();
    onSelect(id);
  }

  return {
    objects, sync, select, seat, refresh: refreshGizmo,
    get mode() { return mode; },
    setMode(m) { mode = m; refreshGizmo(); },
    setSnap(v) { snap = v; refreshGizmo(); },
    /** Next click on the mech calls cb(hit). Pass null to cancel. */
    arm(cb) { placing = cb; dom.style.cursor = cb ? "crosshair" : ""; },
    /** Move every folding block: 0 folded, 1 open. */
    setFold(k) {
      if (k === fold) return;
      fold = k;
      for (const b of state.kitbash) { const o = objects.get(b.id); if (o) foldBlock(o, b); }
    },
    get busy() { return gizmo.dragging || !!surfaceDrag; },
    update() { if (outline.visible) outline.update(); },
  };
}
