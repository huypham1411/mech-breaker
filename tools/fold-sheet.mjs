// Labelled mechanism sheet from the folding study. node tools/fold-sheet.mjs <out.png>
import { createRequire } from "module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const br = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const W = 760, H = 520;
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
await pg.goto((process.env.BASE || "http://127.0.0.1:8791/") + "proto/"); await pg.waitForFunction(() => window.P); await pg.addStyleTag({ content: "#ui{display:none!important}" });
// dir = camera direction, marks = [part, text, side]
const shot = (o) => pg.evaluate(async (o) => {
  window.hold = true; const { THREE, m, cam, r, sc, route, FORMS } = P;
  let pose = FORMS[o.form]; if (o.at) { const k = route(o.at[0], o.at[1]), i = k.findIndex((x) => x.label.startsWith(o.at[2])); pose = o.at[3] ? P.sampleMix(k, i, o.at[3]) : k[i].pose; }
  m.pose(pose);
  const box = new THREE.Box3(); for (const p of m.parts) if (!o.only || o.only.some((n) => p.name.startsWith(n))) box.expandByObject(p.mesh);
  const c = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2, d = new THREE.Vector3(...o.dir).normalize();
  cam.fov = 22; cam.position.copy(c).addScaledVector(d, (R / Math.tan(cam.fov * Math.PI / 360)) * (o.zoom || 1)); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  r.render(sc, cam); const url = r.domElement.toDataURL("image/jpeg", 0.93);
  const marks = (o.marks || []).map(([n, text, side]) => { const v = m.parts.find((p) => p.name === n).mesh.getWorldPosition(new THREE.Vector3()).project(cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, text, side }; });
  return { url, marks };
}, o);
await pg.evaluate(async () => { const f = await import("./fold.js"); P.sampleMix = (k, i, t) => f.mix(k[i - 1].pose, k[i].pose, t); });
const fly = [-1.05, 0.75, 1.35];
const P = [
  ["01", "Robot, mặt trước", { form: "robot", dir: [0, 0.05, 1], marks: [["blade_r", "Giáp ống chân: mũi xe", "l"], ["wing_r", "Tấm hông: cánh", "l"], ["fin_r", "Tấm vai: đuôi đứng, cánh lái", "l"], ["latch", "Khóa khiên trên ngực", "r"], ["shield_l", "Khiên trên cẳng tay", "r"], ["scabbard", "Đao trong vỏ", "r"]] }],
  ["02", "Robot, mặt sau", { form: "robot", dir: [0, 0.05, -1], marks: [["pod_l", "2 động cơ, lật 180°", "l"], ["backpan", "Khoang 2 bánh sau", "r"], ["calfpan_l", "Khoang bánh trước", "l"], ["wing_r", "Tấm hông: cánh", "r"]] }],
  ["03", "Robot, mặt bên", { form: "robot", dir: [-1, 0.05, 0.02], marks: [["rifle", "Súng cầm tay phải", "r"], ["rwheel_r", "Bánh sau xếp phẳng", "l"], ["fwheel_r", "Bánh trước trong bắp chân", "l"]] }],
  ["04", "Xe địa hình", { form: "rover", dir: fly, marks: [["blade_r", "Mũi từ hai giáp ống chân", "r"], ["fwheel_r", "Bánh trước từ bắp chân", "r"], ["rwheel_r", "Bánh sau từ khoang lưng", "l"], ["shield_r", "Khiên là nóc xe", "l"], ["rifle", "Súng khóa hông, hướng tới trước", "r"]] }],
  ["05", "Máy bay", { form: "jet", dir: fly, marks: [["wing_r", "Cánh từ tấm hông", "r"], ["fin_r", "Đuôi đứng từ tấm vai", "l"], ["fwheel_r", "Bánh nằm ngang làm quạt nâng", "r"], ["rwheel_r", "Quạt nâng sau", "l"]] }],
  ["06", "Tàu ngầm", { form: "sub", dir: fly, marks: [["blade_r", "Mũi từ hai giáp ống chân", "r"], ["fin_r", "Cánh lái từ tấm vai", "l"], ["wing_r", "Cánh gấp sát thân", "r"], ["fdoor_r", "Cửa khoang bánh đóng", "r"], ["shield_r", "Khiên là nắp thân", "l"]] }],
];
const strip = { A: [["Trước ngực", { at: ["robot", "rover", "Đưa khiên"], dir: [0.5, 0.25, 1] }], ["Khóa vào ngực", { at: ["robot", "rover", "Trượt khiên"], dir: [0.5, 0.25, 1] }], ["Ngả thân", { at: ["robot", "rover", "Ngả thân", 0.5], dir: [-1, 0.25, 0.7] }], ["Khép mũi", { at: ["robot", "rover", "Trượt hai giáp", 0.5], dir: fly }], ["Mở cửa, ra bánh", { at: ["robot", "rover", "Bốn bánh"], dir: fly }]],
  B: [["Tàu ngầm", { form: "sub", dir: fly }], ["Thu cánh lái", { at: ["sub", "jet", "Xoay cánh lái về", 0.5], dir: fly }], ["Bánh ra khoang", { at: ["sub", "jet", "Bốn bánh", 0.6], dir: fly }], ["Lật, mở cánh", { at: ["sub", "jet", "Mở cánh", 0.5], dir: fly }], ["Máy bay", { form: "jet", dir: fly }]] };
const esc = (s) => s.replace(/&/g, "&amp;");
const panel = async ([n, title, o]) => { const s = await shot({ zoom: 0.93, ...o }); const L = {}; let svg = "";
  for (const side of ["l", "r"]) { const ms = s.marks.filter((m) => m.side === side).sort((a, b) => a.y - b.y); let y = -1; for (const m of ms) { y = Math.max(m.y * H, y + 44, 70); m.ty = y; }
    const over = ms.length ? Math.max(0, ms[ms.length - 1].ty - (H - 24)) : 0; for (const m of ms) { m.ty -= over; const x0 = side === "l" ? 14 : W - 14, w = m.text.length * 8.4 + 6, x1 = side === "l" ? x0 + w : x0 - w;
      svg += `<path d="M${x1} ${m.ty - 5}L${m.x * W} ${m.y * H}" stroke="#8e1420" stroke-width="1.6" fill="none"/><circle cx="${m.x * W}" cy="${m.y * H}" r="4" fill="#8e1420" stroke="#fff"/><text x="${x0}" y="${m.ty}" text-anchor="${side === "l" ? "start" : "end"}">${esc(m.text)}</text>`; } }
  return `<figure><figcaption><b>${n}</b> ${title}</figcaption><svg viewBox="0 0 ${W} ${H}"><image href="${s.url}" width="${W}" height="${H}"/>${svg}</svg></figure>`; };
let html = ""; for (const p of P) html += await panel(p);
const row = async (n, title, list) => { let h = ""; for (const [t, o] of list) h += `<div><img src="${(await shot({ zoom: 0.93, ...o })).url}"><span>${t}</span></div>`; return `<section><figcaption><b>${n}</b> ${title}</figcaption><div class="row">${h}</div></section>`; };
html += await row("07", "Robot sang xe địa hình", strip.A) + await row("08", "Tàu ngầm sang máy bay, không cần về robot", strip.B);
const out = await br.newPage({ viewport: { width: 1920, height: 1000 }, deviceScaleFactor: 1.5 });
await out.setContent(`<style>body{margin:0;padding:36px;background:#f3f4f6;font:16px "Segoe UI",sans-serif;color:#1b1d22;display:grid;grid-template-columns:repeat(3,1fr);gap:22px}h1{grid-column:1/-1;margin:0;font-size:32px}h1 small{display:block;font-size:18px;font-weight:400;margin-top:6px}figure{margin:0;background:#dfe3e7}figcaption{background:#1b1d22;color:#fff;padding:8px 14px;font-size:18px}figcaption b{color:#dcb55a;margin-right:6px}svg{display:block;width:100%}text{font:600 17px "Segoe UI";fill:#1b1d22;paint-order:stroke;stroke:#dfe3e7;stroke-width:4px}section{grid-column:1/-1;background:#dfe3e7}.row{display:grid;grid-template-columns:repeat(5,1fr)}.row img{width:100%;display:block}.row span{display:block;text-align:center;padding:2px 0 12px;font-weight:600}</style><h1>Halcyon: bảng cơ chế biến hình<small>Khối đơn giản để kiểm tra khớp và chỗ chứa. Đây chưa phải thiết kế ngoại hình.</small></h1>${html}`);
await out.waitForTimeout(400); await out.screenshot({ path: process.argv[2], fullPage: true }); await br.close();
