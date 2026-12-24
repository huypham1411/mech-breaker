// Six-view contact sheets of the running app.
// node tools/shots.mjs <outDir> <pose> <preset...>     needs Playwright (PLAYWRIGHT=<path to module>) and Chrome
import { createRequire } from "module";
import fs from "fs";
const [, , out, pose, ...presets] = process.argv;
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const VIEWS = (process.env.VIEWS || "front,back,left,right,top,hero").split(",");
const size = Number(process.env.SIZE || 500);
fs.mkdirSync(out, { recursive: true });
await Promise.all(presets.map(async (p) => {
  const pg = await b.newPage({ viewport: { width: 360 + size, height: 54 + size } });
  pg.on("pageerror", (e) => console.log(p, "ERR", e.message));
  pg.on("console", (m) => ["error", "warning"].includes(m.type()) && !/404/.test(m.text()) && console.log(p, m.text().slice(0, 300)));
  await pg.goto(process.env.BASE || "http://127.0.0.1:8780/");
  await pg.waitForSelector("body[data-ready]", { timeout: 40000 });
  const shots = await pg.evaluate(async ([p, views, pose, zoom, form, formId]) => {
    const r = [], frame = () => new Promise((f) => requestAnimationFrame(f));
    for (const [i, v] of views.entries()) {
      window.__mech.shot(i ? null : p, v, pose, zoom, form, formId);
      for (let k = 0; k < 4; k++) await frame();
      r.push(document.getElementById("three-canvas").toDataURL("image/png"));
    }
    return r;
  }, [p, VIEWS, pose, process.env.ZOOM && JSON.parse(process.env.ZOOM), process.env.FORM ? Number(process.env.FORM) : undefined, process.env.FORM_ID]);
  const cols = Math.min(3, VIEWS.length);
  const s = await b.newPage({ viewport: { width: cols * size, height: Math.ceil(VIEWS.length / cols) * size } });
  await s.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${size}px)">${shots.map((u) => `<img style="width:${size}px;height:${size}px;object-fit:cover" src="${u}">`).join("")}</body>`);
  await s.screenshot({ path: `${out}/${p}_${pose}.png` });
}));
await b.close();
