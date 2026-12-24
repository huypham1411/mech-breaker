// Checks transform editing, folding blocks and picture-to-block. node tools/studio.mjs <outDir>
import { createRequire } from "module";
import fs from "fs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const pg = await b.newPage({ viewport: { width: 1280, height: 760 }, acceptDownloads: true });
const errors = []; let bad = 0;
pg.on("pageerror", (e) => errors.push(e.message + (e.stack || "").split("\n")[1]));
pg.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n, x); };
const ev = (f, a) => pg.evaluate(f, a), shot = (n) => pg.screenshot({ path: `${out}/${n}.png` }), wait = (t) => pg.waitForTimeout(t);
await pg.goto(process.env.BASE); await pg.waitForSelector("body[data-ready]", { timeout: 60000 });

// Transform editor
await pg.click('[data-preset="tern"]'); await wait(200);
ok("button on Tern", await pg.isVisible("#btn-xf"));
await pg.click("#btn-xf-edit"); await wait(200);
await pg.click('.xf-steps [data-step="1"]'); await wait(300); await shot("1_xf_editor");
await pg.fill('[data-k="xf_wingL.2"]', "120"); await pg.keyboard.press("Enter"); await wait(200);
ok("edit stored", (await ev(() => __mech.state.xform.flight?.steps[1].rot.xf_wingL[2])) === 120);
await pg.click('[data-act="add"]'); await wait(100);
ok("step added", (await ev(() => __mech.sequence().steps.length)) === 5);
await pg.click("#btn-undo"); await pg.click("#btn-undo"); await wait(100);
ok("undo", await ev(() => !__mech.state.xform.flight));
await pg.click("#btn-redo"); await wait(100);
const dl = async () => { const [d] = await Promise.all([pg.waitForEvent("download"), pg.click("#btn-save-json")]); const p = `${out}/build.json`; await d.saveAs(p); return p; };
let f = await dl();
await ev(() => { __mech.state.xform = {}; });
await pg.setInputFiles("#input-load-json", f); await wait(500);
ok("xform json round trip", (await ev(() => __mech.state.xform.flight?.steps[1].rot.xf_wingL[2])) === 120);
await ev(() => __mech.loadBuild({ parts: { head: "kiln", torso: "bastion", leftArm: "ronin", rightArm: "kiln", legs: "stevedore", backpack: "heron" }, kitbash: [], xform: {} }));
await wait(200); await ev(() => __mech.setForm(true)); await wait(1900); await shot("2_mixed_flight");
ok("mixed build transforms", await ev(() => __mech.xf.at > 1.4));
await pg.click('[data-preset="bastion"]'); await wait(300);
ok("no button on Bastion", !(await pg.isVisible("#btn-xf")));
ok("body upright again", await ev(() => __mech.sockets.root.rotation.x === 0));

// Folding blocks
await pg.click('[data-tab="kitbash"]');
const add = (type, socket, pos, rot = [0, 0, 0]) => ev(async ([type, socket, pos, rot]) => { document.getElementById("kb-type").value = type; document.getElementById("kb-socket").value = socket; document.getElementById("btn-add-block").click(); const b = __mech.state.kitbash.at(-1); b.pos = pos; b.rot = rot; __mech.editor.sync(); }, [type, socket, pos, rot]);
await add("fold_wing", "backpack", [0.3, 0, -0.5], [0, 140, -60]); await pg.click("#btn-kb-mirror");
await add("track_unit", "torso", [0.4, 0.3, 0.35]); await add("nose_cone", "torso", [0, 0.55, 0.5]); await add("transform_core", "torso", [-0.3, 0.3, 0.45]); await add("v_antenna", "head", [0, 0.35, 0.1]);
ok("button from blocks", await pg.isVisible("#btn-xf"), await ev(() => __mech.xf.id));
await ev(() => { __mech.xf.hold = true; __mech.xf.at = 0; }); await wait(200); await shot("3_blocks_folded");
await ev(() => { __mech.xf.at = 5; }); await wait(300); await shot("4_blocks_open");
const folds = await ev(() => JSON.stringify(__mech.state.kitbash.map((k) => k.fold)));
f = await dl(); await ev(() => __mech.loadBuild({ kitbash: [] })); await wait(200);
ok("button gone without blocks", !(await pg.isVisible("#btn-xf")));
await pg.setInputFiles("#input-load-json", f); await wait(500);
ok("fold json round trip", (await ev(() => JSON.stringify(__mech.state.kitbash.map((k) => k.fold)))) === folds);

// Pictures
const pic = (alpha) => ev((alpha) => { const c = document.createElement("canvas"); c.width = 500; c.height = 400; const g = c.getContext("2d"); if (!alpha) { g.fillStyle = "#e9eef2"; g.fillRect(0, 0, 500, 400); }
  g.fillStyle = "#33414f"; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 130 : 180; g.lineTo(250 + Math.cos(a) * r, 200 + Math.sin(a) * r); } g.fill();
  g.fillStyle = "#8a97a3"; g.fillRect(170, 150, 160, 100); g.fillStyle = "#ffe9a0"; g.fillRect(200, 175, 40, 50);
  g.globalCompositeOperation = alpha ? "destination-out" : "source-over"; g.fillStyle = "#e9eef2"; g.beginPath(); g.arc(290, 200, 22, 0, 7); g.fill();
  return c.toDataURL(alpha ? "image/png" : "image/jpeg", 0.9).split(",")[1]; }, alpha);
fs.writeFileSync(`${out}/a.png`, Buffer.from(await pic(true), "base64")); fs.writeFileSync(`${out}/b.jpg`, Buffer.from(await pic(false), "base64"));
await pg.click('[data-preset="stevedore"]'); await ev(() => __mech.loadBuild({ kitbash: [] })); await wait(200);
for (const [i, n] of ["a.png", "b.jpg"].entries()) {
  await pg.setInputFiles("#input-import-img", `${out}/${n}`); await wait(500);
  ok(`traced ${n}`, !(await ev(() => document.getElementById("btn-img-add").disabled)), await pg.textContent("#img-note"));
  if (!i) await shot("5_img_panel");
  await pg.click("#btn-img-add"); await wait(200);
  await ev((i) => { const b = __mech.state.kitbash.at(-1); b.pos = [i ? 0.6 : -0.6, 0.6, 0.75]; b.scale = [1, 1, 1]; __mech.editor.sync(); }, i);
}
await pg.click("#btn-kb-mirror"); await wait(300); await shot("6_img_blocks");
const holes = await ev(() => __mech.state.kitbash[0].img.layers[0][0].h.length); ok("hole kept", holes === 1, holes);
f = await dl(); const kb = fs.statSync(f).size; await ev(() => __mech.loadBuild({ kitbash: [] })); await pg.setInputFiles("#input-load-json", f); await wait(500);
ok("image block json round trip", (await ev(() => __mech.state.kitbash.length)) === 3, `${kb} bytes`);
fs.writeFileSync(`${out}/bad.txt`, "x");
await ev(() => __mech.loadBuild({ kitbash: [{ type: "image_block", img: { layers: [[{ o: [[0, 0], [1e9, 1], [1, "a"]] }]] } }, { type: "image_block" }] }));
ok("bad image block refused", (await ev(() => __mech.state.kitbash.length)) === 0);
ok("no page errors", !errors.length, [...new Set(errors)].slice(0, 5).join("\n"));
console.log(bad ? `${bad} FAILED` : "ALL OK");
await b.close();
