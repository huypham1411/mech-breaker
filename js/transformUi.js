import { TRANSFORMS, JOINT_NAMES, cloneSequence, duration } from "./transform.js";

const LABEL = { torso: "Thân", head: "Đầu", rArm: "Vai phải", lArm: "Vai trái", rElbow: "Khuỷu phải", lElbow: "Khuỷu trái", rHip: "Hông phải", lHip: "Hông trái", rKnee: "Gối phải", lKnee: "Gối trái", rAnkle: "Cổ chân phải", lAnkle: "Cổ chân trái", grip: "Vũ khí", xf_nose: "Mũi gập", xf_wingL: "Cánh trái", xf_wingR: "Cánh phải", xf_tipL: "Đầu cánh trái", xf_tipR: "Đầu cánh phải", xf_tail: "Đuôi", xf_boom: "Cần cẩu", xf_hook: "Móc cẩu", xf_jaw: "Nắp mũi", xf_tower: "Tháp", xf_ductL: "Ống đẩy trái", xf_ductR: "Ống đẩy phải", xf_wheelFL: "Bánh vai trái", xf_wheelFR: "Bánh vai phải", xf_wheelRL: "Bánh chân trái", xf_wheelRR: "Bánh chân phải" };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Panel for playing, scrubbing and editing transform steps. `api` gives access to the current sequence. */
export function createTransformUi(el, api) {
  let step = 0;
  const seq = () => api.sequence();
  function edit(fn) {
    const id = api.id();
    if (!api.store[id]) api.store[id] = cloneSequence(TRANSFORMS[id]);
    fn(api.store[id]);
    // Hold the end of the edited step, so each change is visible
    api.scrub(seq().steps.slice(0, step + 1).reduce((a, s) => a + s.dur, 0));
  }
  function render() {
    const id = api.id();
    el.classList.toggle("hidden", !id || !api.open());
    if (!id || !api.open()) return;
    const s = seq();
    step = Math.min(step, s.steps.length - 1);
    const c = s.steps[step];
    const num = (k, v, st = 1) => `<input type="number" step="${st}" data-k="${k}" value="${Math.round(v * 100) / 100}">`;
    el.innerHTML = `<div class="xf-head">${api.ids().length > 1 ? api.ids().map((f) => `<button class="chip-btn ${f === id ? "active" : ""}" data-form="${f}">${TRANSFORMS[f].name}</button>`).join("") : `<b>${s.name}</b>`}<input type="range" id="xf-scrub" min="0" max="${duration(s)}" step="0.01" value="${api.time()}"></div>
      <div class="xf-steps">${s.steps.map((q, i) => `<button class="chip-btn ${i === step ? "active" : ""}" data-step="${i}">${i + 1}. ${esc(q.name)}</button>`).join("")}
        <button class="chip-btn" data-act="add" title="Thêm bước sau bước này">+</button><button class="chip-btn" data-act="del" title="Xóa bước này">✕</button></div>
      <div class="xf-row"><span>Thời gian (giây)</span>${num("dur", c.dur, 0.05)}<span>Nghiêng (độ)</span>${num("pitch", c.pitch)}<span>Nâng</span>${num("lift", c.lift, 0.05)}</div>
      <div class="xf-joints">${Object.entries(c.rot).map(([j, r]) => `<div class="xf-j"><span>${LABEL[j] || j}</span>${r.map((v, i) => num(`${j}.${i}`, v)).join("")}<button data-rm="${j}" title="Bỏ khớp này">✕</button></div>`).join("")}</div>
      <div class="xf-row"><select id="xf-add"><option value="">Thêm khớp vào bước</option>${JOINT_NAMES.filter((j) => !c.rot[j]).map((j) => `<option value="${j}">${LABEL[j]}</option>`).join("")}</select>
        <button class="chip-btn" data-act="reset">Về mặc định</button></div>`;
  }
  el.addEventListener("input", (e) => {
    if (e.target.id === "xf-scrub") api.scrub(Number(e.target.value));
  });
  el.addEventListener("change", (e) => {
    const k = e.target.dataset.k, v = Number(e.target.value);
    if (k && Number.isFinite(v)) {
      edit((s) => {
        const [j, i] = k.split(".");
        if (i !== undefined) s.steps[step].rot[j][i] = Math.max(-360, Math.min(360, v));
        else s.steps[step][j] = j === "dur" ? Math.max(0.05, Math.min(5, v)) : j === "lift" ? Math.max(-2, Math.min(4, v)) : Math.max(-180, Math.min(180, v));
      });
      api.commit();
      render();
    } else if (e.target.id === "xf-add" && e.target.value) {
      const j = e.target.value;
      edit((s) => (s.steps[step].rot[j] = [0, 0, 0]));
      api.commit();
      render();
    }
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.form) { step = 0; api.pick(b.dataset.form); }
    else if (b.dataset.step) { step = Number(b.dataset.step); api.scrub(seq().steps.slice(0, step + 1).reduce((a, s) => a + s.dur, 0)); }
    else if (b.dataset.rm) { edit((s) => delete s.steps[step].rot[b.dataset.rm]); api.commit(); }
    else if (b.dataset.act === "add") { if (seq().steps.length < 12) { edit((s) => { const c = s.steps[step]; s.steps.splice(++step, 0, { name: `Bước mới`, dur: 0.4, pitch: c.pitch, lift: c.lift, rot: {} }); }); api.commit(); } }
    else if (b.dataset.act === "del") { if (seq().steps.length > 1) { edit((s) => { s.steps.splice(step, 1); step = Math.max(0, step - 1); }); api.commit(); } }
    else if (b.dataset.act === "reset") { delete api.store[api.id()]; api.commit(); }
    render();
  });
  return { render, tick() { const r = el.querySelector("#xf-scrub"); if (r && document.activeElement !== r) r.value = api.time(); } };
}
