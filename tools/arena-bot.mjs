// Plays the arena with a simple bot, without rendering, to check balance and stability.
// node tools/arena-bot.mjs
import { createRequire } from "module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const BUILDS = {
  valkyrie: "valkyrie", bastion: "bastion", ronin: "ronin", kiln: "kiln", tern: "tern", heron: "heron", stevedore: "stevedore",
  mixed: { head: "ronin", torso: "bastion", leftArm: "bastion", rightArm: "valkyrie", legs: "ronin", backpack: "valkyrie", rightWeapon: "bastion", leftWeapon: "bastion" },
  bare: { head: "none", torso: "valkyrie", leftArm: "none", rightArm: "none", legs: "ronin", backpack: "none", rightWeapon: "none", leftWeapon: "none" },
};
const queue = Object.entries(BUILDS);
await Promise.all([1, 2, 3, 4].map(async () => { for (let e; (e = queue.shift()); ) {
  const [name, build] = e;
  const pg = await b.newPage({ viewport: { width: 500, height: 400 } });
  pg.on("pageerror", (e) => console.log(name, "ERR", e.message));
  await pg.goto(process.env.BASE || "http://127.0.0.1:8780/");
  await pg.waitForSelector("body[data-ready]", { timeout: 40000 });
  for (const [style, stage] of [["skilled", 1], ["masher", 1], ["idle", 1], ["skilled", 4]]) {
    const r = await pg.evaluate(async ([build, style, stage]) => {
      const m = window.__mech, slots = Object.keys(m.state.parts);
      const parts = typeof build === "string" ? Object.fromEntries(slots.map((s) => [s, build])) : build;
      await m.loadBuild({ parts, kitbash: [] });
      m.progress.levels = {};
      m.manualArena(true);
      await m.enterArena(stage);
      const D = () => m.arena.debug;
      let i = 0, bad = "";
      const N = 60 * 240;
      for (; i < N && !D().over; i++) {
        const d = D(), p = d.player, t = d.target, dist = t ? Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z) : 99, melee = !p.p.ranged || p.p.ranged.wave;
        const inp = style === "idle" ? {} : style === "masher" ? { z: dist > 3 ? 1 : 0, fire: !melee, melee: dist < 5 }
          : { x: Math.sin(i / 70) > 0 ? 1 : -1, z: melee ? 1 : dist > 11 ? 1 : dist < 6 ? -1 : 0, fire: !!p.p.ranged && dist > 4, melee: dist < 5.5, special: true, burst: true, dash: i % 95 === 0, block: false };
        m.stepArena(1 / 60, inp);
        if (![p.pos.x, p.pos.y, p.hp, p.en].every(Number.isFinite) || d.enemies.some((e) => !Number.isFinite(e.pos.x + e.hp))) { bad = "NaN"; break; }
        if (Math.hypot(p.pos.x, p.pos.z) > 36.5) { bad = "outside"; break; }
        if (i % 1200 === 0) await new Promise((r) => setTimeout(r));
      }
      const d = D(), o = { win: d.over && d.player.hp > 0, over: d.over, time: +d.time.toFixed(0), foot: d.onFoot, hp: `${d.player.hp}/${d.player.maxHp}`, wave: d.wave, loot: d.loot.length, bad };
      m.leaveArena();
      return o;
    }, [build, style, stage]);
    console.log(name.padEnd(9), style.padEnd(8), "stage", stage, JSON.stringify(r));
  }
  await pg.close();
} }));
await b.close();
