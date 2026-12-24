// Walks every conversion of the folding study and reports blocks that pass through each other.
import { createRequire } from "module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const br = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle"] }), pg = await br.newPage();
pg.on("pageerror", (e) => console.log("ERR", e.message));
await pg.goto((process.env.BASE || "http://127.0.0.1:8791/") + "proto/"); await pg.waitForFunction(() => window.P);
const N = +process.env.N || 160;
const res = await pg.evaluate((N) => {
  window.hold = true; const { m, route, sample, FORMS } = P, out = [], ids = Object.keys(FORMS);
  for (const a of ids) for (const b of ids) { const g = (x) => x === "side" || x === "guard"; if (a === b || (g(a) && b !== "robot") || (g(b) && a !== "robot")) continue;
    const k = route(a, b), hit = {}; let low = 9;
    for (let i = 0; i <= N; i++) { const s = sample(k, i / N); m.pose(s.pose); const c = m.clashes(); if (c.low < low) low = c.low;
      for (const [x, y, d] of c.out) { const q = x + " x " + y; if (!hit[q] || hit[q].d < d) hit[q] = { d, at: s.label }; } }
    // hand-over: the rifle must not jump when the hip lock takes it
    let jump = 0; const at = (p) => { m.pose(p); return m.rifle.getWorldPosition(new P.THREE.Vector3()); };
    for (let i = 1; i < k.length; i++) { const p = k[i - 1].pose, q = k[i].pose; if (p.rifleOn !== q.rifleOn) { const [h, n] = p.rifleOn === "hand" ? [p, { ...p, rifleOn: "hip" }] : [q, { ...q, rifleOn: "hip" }]; jump = Math.max(jump, at(h).distanceTo(at(n))); } }
    out.push({ way: a + " > " + b, steps: k.length - 1, low: +low.toFixed(3), jump: +jump.toFixed(4), hit }); }
  return out;
}, N);
let bad = 0;
for (const r of res) { const h = Object.entries(r.hit); const ok = !h.length && r.low > -0.02 && r.jump < 0.001; bad += !ok; console.log(ok ? "ok  " : "FAIL", r.way, `steps ${r.steps}, lowest ${r.low}, jump ${r.jump}`); for (const [q, v] of h) console.log("      ", q, v.d, "|", v.at); }
console.log(bad ? bad + " FAILED" : `ALL OK, ${N + 1} poses per conversion`); await br.close();
