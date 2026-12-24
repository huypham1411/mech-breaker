import * as THREE from "three";
import { MECH_PRESETS } from "./mechParts.js";
import { muted, setMuted, wakeAudio } from "./sfx.js";

const SLOT_NAME = { head: "Đầu", torso: "Thân", leftArm: "Tay trái", rightArm: "Tay phải", legs: "Chân", backpack: "Ba lô", rightWeapon: "Vũ khí phải", leftWeapon: "Vũ khí trái" };
export const lootName = (key) => {
  const [style, slot] = key.split("_");
  return `${SLOT_NAME[slot]} ${MECH_PRESETS[style]?.name?.split(" (")[0] || style}`;
};
const KEYS = {
  KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r",
  Space: "up", ShiftLeft: "dash", ShiftRight: "dash", KeyJ: "fire", KeyK: "melee", KeyL: "block", KeyQ: "block", KeyE: "special", KeyR: "burst", Tab: "next", KeyF: "pilot", KeyT: "form", KeyC: "cam",
};
const EDGE = ["dash", "melee", "special", "burst", "next", "pilot", "form", "cam"]; // act once per press, remembered briefly so a press is never lost

export function createArenaUi({ camera, canvas }) {
  const el = document.createElement("div");
  el.className = "arena-ui hidden";
  el.innerHTML = `
    <div class="a-top"><div class="a-wave"></div><div class="a-target"><b></b><div class="a-bar"><i></i></div><div class="a-parts"></div></div>
      <div class="a-btns"><button data-a="mute"></button><button data-a="exit">Về hangar (Esc)</button></div></div>
    <div class="a-lock"></div><div class="a-note"></div><div class="a-nums"></div>
    <div class="a-self">
      <div class="a-row"><span>HP</span><div class="a-bar hp"><i></i></div><b class="v-hp"></b></div>
      <div class="a-row"><span>EN</span><div class="a-bar en"><i></i></div><b class="v-en"></b></div>
      <div class="a-row"><span>OD</span><div class="a-bar od"><i></i></div><b class="v-od"></b></div>
    </div>
    <div class="a-skills"></div>
    <div class="a-help"><b>WASD</b> di chuyển <b>Shift</b> lướt <b>Space</b> bay <b>Chuột trái / J</b> bắn <b>Chuột phải / K</b> chém <b>E</b> kỹ năng <b>Q</b> đỡ khiên <b>R</b> Overdrive <b>Tab</b> đổi mục tiêu <b>F</b> rời / lên mech <b>T</b> biến hình <b>C</b> đổi camera</div>
    <div class="a-result hidden"></div>`;
  canvas.parentElement.appendChild(el);
  const toastEl = document.createElement("div");
  toastEl.className = "studio-toast hidden";
  canvas.parentElement.appendChild(toastEl);
  const $ = (q) => el.querySelector(q);
  const refs = Object.fromEntries(["wave", "target", "lock", "note", "nums", "skills", "result", "parts"].map((k) => [k, $(`.a-${k}`)]));
  refs.tName = $(".a-target b"); refs.tBar = $(".a-target i");
  refs.hp = $(".hp i"); refs.en = $(".en i"); refs.od = $(".od i");
  refs.vhp = $(".v-hp"); refs.ven = $(".v-en"); refs.vod = $(".v-od");

  let on = {}, open = false, held = {}, edge = {}, noteT = 0, lastStage = 1, toastT = 0, resultT = 0;
  const text = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  const muteBtn = $('[data-a="mute"]');
  const showMute = () => text(muteBtn, muted ? "Bật tiếng" : "Tắt tiếng");
  showMute();

  const press = (k, v) => {
    if (v && !held[k] && EDGE.includes(k)) edge[k] = performance.now();
    held[k] = v;
  };
  const release = () => { held = {}; edge = {}; };
  window.addEventListener("keydown", (e) => {
    if (!open || e.ctrlKey || e.metaKey) return;
    if (e.code === "Escape") return on.exit?.();
    const k = KEYS[e.code];
    if (!k || !refs.result.classList.contains("hidden")) return;
    e.preventDefault();
    if (!e.repeat) press(k, true);
  });
  window.addEventListener("keyup", (e) => KEYS[e.code] && press(KEYS[e.code], false));
  window.addEventListener("blur", release);
  canvas.addEventListener("pointerdown", (e) => {
    if (!open) return;
    wakeAudio();
    canvas.setPointerCapture(e.pointerId);
    press(e.button === 2 ? "melee" : "fire", true);
  });
  canvas.addEventListener("pointermove", (e) => open && on.drag?.(e.movementX));
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { press("fire", false); press("melee", false); });
  canvas.addEventListener("contextmenu", (e) => open && e.preventDefault());
  el.addEventListener("click", (e) => {
    const a = e.target.dataset?.a;
    if (a === "mute") { setMuted(!muted); showMute(); }
    else if (a) on[a]?.();
    e.target.blur?.();
  });

  const nums = Array.from({ length: 28 }, () => {
    const d = document.createElement("span");
    refs.nums.appendChild(d);
    return { d, t: 0, p: new THREE.Vector3() };
  });
  let ni = 0;
  const v = new THREE.Vector3();
  const project = (p) => {
    v.copy(p).project(camera);
    return v.z < 1 ? [((v.x + 1) / 2) * canvas.clientWidth, ((1 - v.y) / 2) * canvas.clientHeight] : null;
  };
  const note = (t, time = 1.8) => { text(refs.note, t); refs.note.classList.add("show"); noteT = time; };

  return {
    get lastStage() { return lastStage; },
    on(h) { on = h; },
    toast(t) {
      clearTimeout(toastT);
      text(toastEl, t);
      toastEl.classList.toggle("hidden", !t);
      if (t) toastT = setTimeout(() => toastEl.classList.add("hidden"), 3500);
    },
    open(player, canForm) {
      this.canForm = canForm;
      open = true;
      clearTimeout(resultT);
      release();
      el.classList.remove("hidden");
      refs.result.classList.add("hidden");
      this.mode(player);
      nums.forEach((n) => { n.t = 0; n.d.style.opacity = 0; });
    },
    /** Skill bar for the mech or for the pilot on foot. */
    mode(player) {
      const p = player.p, sp = p.missiles + p.cannons;
      const items = [
        ["fire", "Bắn", p.ranged?.name || "Không có súng"], ["melee", "Chém", p.melee.name],
        ["special", "E", player.foot ? "Bom phá" : sp ? [p.missiles && `Tên lửa x${Math.min(10, p.missiles)}`, p.cannons && `Pháo x${Math.min(4, p.cannons)}`].filter(Boolean).join(" + ") : "Lao chém"],
        ["dash", "Shift", p.canFly ? "Lướt" : "Bước nhanh"], ...(p.canBlock ? [["block", "Q", "Đỡ khiên"]] : []),
        ...(this.canForm && !player.foot ? [["form", "T", "Biến hình"]] : []), ["pilot", "F", player.foot ? "Lên / gọi mech" : "Rời mech"],
      ];
      refs.skills.innerHTML = items.map(([k, key, n]) => `<div data-k="${k}"><i></i><b>${key}</b><span>${n}</span></div>`).join("");
      refs.cool = Object.fromEntries([...refs.skills.children].map((d) => [d.dataset.k, d.firstChild]));
    },
    close() { open = false; clearTimeout(resultT); release(); el.classList.add("hidden"); },
    input() {
      const now = performance.now(), i = { x: (held.r ? 1 : 0) - (held.l ? 1 : 0), z: (held.f ? 1 : 0) - (held.b ? 1 : 0), up: held.up, fire: held.fire, block: held.block };
      for (const k of EDGE) i[k] = edge[k] !== undefined && now - edge[k] < (k === "dash" || k === "melee" || k === "special" ? 180 : 40);
      for (const k of ["next", "pilot", "form", "cam"]) if (i[k]) delete edge[k];
      if (held.melee) i.melee = true;
      return i;
    },
    consume(k) { delete edge[k]; },
    // -- events from the simulation
    damage(p, n, kind) {
      const o = nums[(ni = (ni + 1) % nums.length)];
      o.p.copy(p);
      o.t = 0.8;
      o.d.className = kind;
      o.d.textContent = n;
    },
    note,
    loot: (k) => note(`Nhặt được: ${lootName(k)} +1`),
    wave(n, total, stage) {
      lastStage = stage;
      text(refs.wave, `STAGE ${stage}  ·  ĐỢT ${Math.max(1, n)}/${total}`);
      note(n === 0 ? `STAGE ${stage}: CHUẨN BỊ` : n === total ? "CẢNH BÁO: MÁY KHỔNG LỒ XUẤT HIỆN" : `ĐỢT ${n}`);
    },
    result(r) {
      on.result?.(r);
      release();
      const tally = {};
      r.loot.forEach((k) => (tally[k] = (tally[k] || 0) + 1));
      refs.result.innerHTML = `<div class="a-card"><div class="a-rank ${r.win ? "" : "lose"}">${r.rank}</div>
        <h2>${r.win ? "CHIẾN THẮNG" : "PILOT BỊ HẠ"}</h2>
        <p>Thời gian ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")}  ·  Hạ ${r.kills}  ·  Phá ${r.breaks} bộ phận</p>
        <div class="a-loot">${Object.entries(tally).map(([k, n]) => `<div><span>${lootName(k)}</span><b>+${n}</b></div>`).join("") || "<div><span>Không nhặt được bộ phận nào</span></div>"}</div>
        <p>Mỗi cấp tăng 8% chỉ số của đúng bộ phận đó khi bạn lắp nó.</p>
        <div class="a-go"><button data-a="exit">Về hangar lắp đồ</button><button data-a="retry">Đánh lại</button>${r.win ? '<button class="go" data-a="next">Stage tiếp</button>' : ""}</div></div>`;
      resultT = setTimeout(() => open && refs.result.classList.remove("hidden"), 1100);
    },
    update({ player: p, target: t, wave }, dt) {
      const bar = (n, k) => (n.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`);
      bar(refs.hp, p.hp / p.maxHp); bar(refs.en, p.en / p.p.maxEn); bar(refs.od, p.over > 0 ? p.over / 7 : p.sp / 100);
      text(refs.vhp, `${p.hp}`); text(refs.ven, `${Math.round(p.en)}`); text(refs.vod, p.over > 0 ? "BẬT" : p.sp >= 100 ? "NHẤN R" : `${Math.floor(p.sp)}%`);
      refs.vod.classList.toggle("ready", p.sp >= 100);
      const c = refs.cool;
      if (c) { bar(c.special, p.special / (p.specialMax || 7)); bar(c.dash, p.dashCd / 0.42); }
      refs.target.style.visibility = t ? "visible" : "hidden";
      let at = null;
      if (t) {
        text(refs.tName, `${t.name}  ${t.hp}/${t.maxHp}`);
        bar(refs.tBar, t.hp / t.maxHp);
        const key = Object.keys(t.partHp).map((k) => `${k}${t.broken[k] ? 1 : 0}`).join();
        if (refs.parts.dataset.key !== key) {
          refs.parts.dataset.key = key;
          refs.parts.innerHTML = Object.keys(t.partHp).map((k) => `<span class="${t.broken[k] ? "off" : ""}">${SLOT_NAME[k]}</span>`).join("");
        }
        const s = t.scale || 1;
        at = project(v.set(t.pos.x, t.pos.y + 2.2 * s, t.pos.z).clone());
      }
      refs.lock.style.opacity = at ? 1 : 0;
      if (at) refs.lock.style.transform = `translate(${at[0].toFixed(1)}px,${at[1].toFixed(1)}px)`;
      for (const n of nums) {
        if (n.t <= 0) continue;
        n.t -= dt;
        n.p.y += dt * 1.6;
        const q = project(n.p);
        n.d.style.opacity = q ? Math.min(1, Math.max(0, n.t) * 2.5) : 0;
        if (q) n.d.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
      }
      if (noteT > 0 && (noteT -= dt) <= 0) refs.note.classList.remove("show");
    },
  };
}
