// End-to-end check of the running app. node tools/smoke.mjs <outDir>
import { createRequire } from "module";
import fs from "fs";
const out = process.argv[2] || "smoke";
fs.mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 860 }, acceptDownloads: true });
const pg = await ctx.newPage();
const errors = [];
let bad = 0;
const ok = (n, v, extra = "") => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n, extra); };
pg.on("pageerror", (e) => errors.push(e.message));
pg.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text().slice(0, 400)));
pg.on("dialog", (d) => { errors.push("dialog: " + d.message()); d.dismiss(); });
const ev = (f, a) => pg.evaluate(f, a);
const wait = (ms) => pg.waitForTimeout(ms);
await pg.goto(process.env.BASE || "http://127.0.0.1:8780/");
await pg.waitForSelector("body[data-ready]", { timeout: 40000 });
await wait(900);
await pg.screenshot({ path: `${out}/01_studio.png` });

// Parts, undo, redo
await pg.click('.p-opt[data-slot="leftArm"][data-val="bastion"]');
ok("swap part", (await ev(() => __mech.state.parts.leftArm)) === "bastion");
await pg.click("#btn-undo");
ok("undo part", (await ev(() => __mech.state.parts.leftArm)) === "valkyrie");
await pg.click("#btn-redo");
ok("redo part", (await ev(() => __mech.state.parts.leftArm)) === "bastion");
await pg.click("#btn-undo");

// Kitbash with real mouse input
await pg.click('[data-tab="kitbash"]');
await pg.click('.cam-btn[data-view="front"]');
await wait(1200);
const xy = (p) => ev(([x, y, z]) => {
  const v = new __mech.camera.position.constructor(x, y, z).project(__mech.camera), r = document.getElementById("three-canvas").getBoundingClientRect();
  return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
}, p);
const blockAt = () => ev(() => { const o = __mech.editor.objects.get(__mech.state.selectedBlockId); const v = o.getWorldPosition(new __mech.camera.position.constructor()); return v.toArray(); });
const block = () => ev(() => { const { glbScene, glbData, ...b } = __mech.state.kitbash.find((b) => b.id === __mech.state.selectedBlockId); return b; });
await pg.selectOption("#kb-type", "missile_pod");
await pg.click("#btn-place-block");
let [x, y] = await xy([0.2, 2.75, 0.4]);
await pg.mouse.click(x, y);
ok("place by click", (await ev(() => __mech.state.kitbash.length)) === 1);
let before = await block();
ok("seated on torso", before.socket === "torso" && before.pos[2] > 0.1, JSON.stringify(before.pos));
await pg.screenshot({ path: `${out}/02_placed.png` });
// slide over the surface to the thigh
[x, y] = await xy(await blockAt());
let [tx, ty] = await xy([0.34, 1.55, 0.3]);
await pg.mouse.move(x, y); await pg.mouse.down();
await pg.mouse.move((x + tx) / 2, (y + ty) / 2, { steps: 4 }); await pg.mouse.move(tx, ty, { steps: 4 }); await pg.mouse.up();
let after = await block();
ok("surface drag re-parents", after.socket === "legs", `${after.socket} ${after.pos}`);
const mechBuilds = await ev(() => { let n = 0; const s = __mech.sockets.torso.children.find((c) => c.userData.isPart); window.__torso = s; return !!s; });
// gizmo move along X
await pg.keyboard.press("w");
await wait(150);
[x, y] = await xy(await blockAt());
const step = await ev(() => __mech.camera.position.distanceTo(__mech.scene.position));
before = await block();
await pg.mouse.move(x + 45, y, { steps: 3 }); await wait(80); await pg.mouse.down();
await pg.mouse.move(x + 95, y, { steps: 6 }); await pg.mouse.up(); await wait(80);
after = await block();
ok("gizmo translate X", after.pos[0] - before.pos[0] > 0.05 && Math.abs(after.pos[1] - before.pos[1]) < 0.02, `${before.pos} to ${after.pos}`);
ok("slider follows gizmo", Math.abs(Number(await pg.inputValue("#kb-px")) - after.pos[0]) < 0.02);
await pg.screenshot({ path: `${out}/03_gizmo.png` });
ok("mech not rebuilt while editing", await ev(() => __mech.sockets.torso.children.includes(window.__torso)));
await pg.keyboard.press("Control+z");
ok("undo gizmo", (await block()).pos[0] === before.pos[0]);
await pg.click("#btn-kb-mirror");
ok("mirror", (await ev(() => __mech.state.kitbash.length)) === 2);
await pg.keyboard.press("Delete");
ok("delete key", (await ev(() => __mech.state.kitbash.length)) === 1);
[x, y] = await xy(await ev(() => { const o = [...__mech.editor.objects.values()][0]; return o.getWorldPosition(new __mech.camera.position.constructor()).toArray(); }));
await pg.keyboard.press("q");
await pg.mouse.click(x, y);
ok("click selects", (await ev(() => __mech.state.selectedBlockId)) !== null);

// Every block type on every socket
await ev(() => {
  const ids = [...document.querySelectorAll("#kb-type option")].map((o) => o.value), s = Object.keys(__mech.sockets);
  return __mech.loadBuild({ kitbash: ids.map((type, i) => ({ type, socket: s[i % s.length], mat: ["primary", "primaryAlt", "gold", "accent"][i % 4], pos: [0.3, 0.4, 0.4], rot: [0, 0, 0], scale: [1, 1, 1] })) });
});
ok("14 block types", (await ev(() => __mech.editor.objects.size)) === 14);

// JSON round trip, GLB export then import
const dl = async (sel) => { const [d] = await Promise.all([pg.waitForEvent("download"), pg.click(sel)]); const p = `${out}/${d.suggestedFilename()}`; await d.saveAs(p); return p; };
const glb = await dl("#btn-export-glb");
ok("export glb", fs.readFileSync(glb).subarray(0, 4).toString() === "glTF", `${(fs.statSync(glb).size / 1e6).toFixed(1)} MB`);
await pg.setInputFiles("#input-import-glb", "assets/shared/kitbash/thruster.glb");
await pg.waitForFunction(() => __mech.state.kitbash.length === 15);
const json = await dl("#btn-save-json");
await ev(() => __mech.loadBuild({ parts: { head: "ronin" }, kitbash: [] }));
await pg.setInputFiles("#input-load-json", json);
await pg.waitForFunction(() => __mech.state.kitbash.length === 15 && __mech.editor.objects.size === 15);
ok("json round trip with glb", (await ev(() => __mech.state.parts.head)) === "valkyrie");
const back = await ev(() => { try { return __mech.loadBuild({ parts: { head: "x", torso: "__proto__" }, palette: { primary: "red" }, kitbash: [{ type: "nope" }, { type: "piston", pos: ["a"], socket: "zzz" }] }).then(() => [__mech.state.parts.head, __mech.state.kitbash.length, __mech.state.kitbash[0].pos.join()]); } catch (e) { return e.message; } });
ok("bad json is sanitised", String(back) === "valkyrie,1,0,0,0", String(back));

// Paint
await pg.click('[data-tab="paint"]');
await ev(() => { const e = document.getElementById("col-primaryAlt"); e.value = "#ff0000"; e.dispatchEvent(new Event("input")); e.dispatchEvent(new Event("change")); });
ok("primaryAlt channel", (await ev(() => __mech.state.palette.primaryAlt)) === "#ff0000");
// Leaks: rebuild many times
const mem = () => ev(() => ({ ...__mech.renderer.info.memory }));
await ev(() => __mech.loadBuild({ kitbash: [] }));
await pg.click('[data-preset="bastion"]'); await wait(200);
const cycle = async () => { for (const p of ["valkyrie", "ronin", "bastion"]) { await pg.click(`[data-preset="${p}"]`); await wait(60); } };
await cycle();
const m0 = await mem();
for (let i = 0; i < 4; i++) await cycle();
const m1 = await mem();
ok("no geometry leak", m1.geometries <= m0.geometries, `${m0.geometries} to ${m1.geometries}`);

// Arena with real keyboard
await pg.click('[data-preset="valkyrie"]');
await pg.click("#btn-arena");
await pg.waitForFunction(() => __mech.arena.running);
await wait(1800);
await pg.screenshot({ path: `${out}/10_arena_start.png` });
const pos = () => ev(() => __mech.arena.debug.player.pos.toArray());
const p0 = await pos();
await pg.keyboard.down("w"); await wait(500); await pg.keyboard.press("Shift"); await wait(400); await pg.keyboard.up("w");
const p1 = await pos();
ok("move and dash", Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 3, Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(1));
await pg.keyboard.down("j"); await wait(1500);
await pg.screenshot({ path: `${out}/11_arena_fire.png` });
await pg.keyboard.up("j");
ok("beam hits", await ev(() => [...__mech.arena.debug.enemies, ...__mech.arena.debug.drones].some((e) => e.hp < e.maxHp) || __mech.arena.debug.kills > 0 || __mech.arena.debug.drones.length < 16));
await pg.keyboard.down("Space"); await wait(700);
ok("fly", (await pos())[1] > 1); await pg.keyboard.up("Space");
await pg.keyboard.press("e"); await wait(350);
await pg.screenshot({ path: `${out}/12_arena_special.png` });
await pg.keyboard.down("k"); await wait(900);
await pg.screenshot({ path: `${out}/13_arena_melee.png` }); await pg.keyboard.up("k");
const fps = await ev(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => (++n, performance.now() - t > 2000 ? r(n / 2) : requestAnimationFrame(f)); f(); }));
console.log("arena fps", fps);
await pg.keyboard.press("Escape");
await wait(500);
ok("back to hangar", !(await ev(() => __mech.arena.running)));
await pg.screenshot({ path: `${out}/20_after_arena.png` });
ok("no page errors", !errors.length, [...new Set(errors)].join("\n"));
console.log(bad ? `${bad} FAILED` : "ALL OK");
await b.close();
