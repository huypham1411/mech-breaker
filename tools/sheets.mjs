// Turn six-view PNGs from shots.mjs into the JPG sheets shown in the studio.
// node tools/sheets.mjs <pngDir> <preset...>
import { createRequire } from "module";
import fs from "fs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const [, , dir, ...ids] = process.argv;
const b = await chromium.launch({ channel: "chrome" });
const pg = await b.newPage();
for (const id of ids) {
  const src = "data:image/png;base64," + fs.readFileSync(`${dir}/${id}_idle.png`).toString("base64");
  const jpg = await pg.evaluate(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = Object.assign(document.createElement("canvas"), { width: i.width, height: i.height });
    c.getContext("2d").drawImage(i, 0, 0);
    return c.toDataURL("image/jpeg", 0.88).split(",")[1];
  }, src);
  fs.writeFileSync(`assets/blueprints/${id}_sheet.jpg`, Buffer.from(jpg, "base64"));
}
await b.close();
