// Round 3 adversarial cross-test by Antigravity.
// Run:
//   $env:PLAYWRIGHT="D:/self/pinduoduo-crawl/node_modules/playwright"
//   $env:BASE="http://127.0.0.1:8791/"
//   node tools/shared/test_antigravity.mjs
import { createRequire } from "module";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8791/";

const t0 = Date.now();
const results = [];
const pageErrors = [];
const consoleErrors = [];
const dialogs = [];

function record(id, name, status, detail = "") {
  results.push({ id, name, status, detail });
  const tag = status === "PASS" ? "PASS" : status === "BUG " ? "BUG " : "INFO";
  console.log(`[${tag}] ${id} ${name}${detail ? " :: " + detail : ""}`);
}

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"],
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => pageErrors.push(e.message));
  pg.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text().slice(0, 300));
  });
  pg.on("dialog", (d) => {
    dialogs.push(d.message());
    d.dismiss();
  });

  await pg.goto(BASE, { waitUntil: "domcontentloaded" });
  await pg.waitForSelector("body[data-ready]", { timeout: 30000 });
  const ev = (fn, arg) => pg.evaluate(fn, arg);

  // =========================================================================
  // T1: Enter/Leave Arena mid-combat x5 (state cleanup & geometry leak check)
  // =========================================================================
  {
    const t1 = await ev(async () => {
      const m = window.__mech;
      m.manualArena(true);
      await m.loadBuild({
        parts: {
          head: "valkyrie", torso: "valkyrie", leftArm: "valkyrie", rightArm: "valkyrie",
          legs: "valkyrie", backpack: "valkyrie", rightWeapon: "valkyrie", leftWeapon: "valkyrie",
        },
        kitbash: [],
      });
      const memBefore = { ...m.renderer.info.memory };
      const issues = [];
      let sparkLeaked = false;
      for (let cycle = 0; cycle < 5; cycle++) {
        await m.enterArena(1);
        for (let i = 0; i < 180; i++) {
          m.stepArena(1 / 60, { z: 1, fire: true, melee: i % 40 === 0, special: i === 60, dash: i === 30 });
        }
        const midEnemies = m.arena.debug.enemies.length;
        if (cycle === 0 && midEnemies === 0) issues.push("wave1_did_not_spawn");
        m.leaveArena();
        if (m.arena.running) issues.push(`still_running_cycle_${cycle}`);
        if (m.arena.debug.enemies.length !== 0) issues.push(`enemies_left_${cycle}`);
        if (m.arena.debug.drops.length !== 0) issues.push(`drops_left_${cycle}`);
        if (Math.abs(m.camera.fov - 36) > 0.1) issues.push(`fov_not_restored_${m.camera.fov}`);
        if (document.body.classList.contains("in-arena")) issues.push(`in_arena_class_left_${cycle}`);
      }
      const memAfter = { ...m.renderer.info.memory };
      // Check if arena.exit() cleans up sparks: check non-zero instance scale right after re-entering
      await m.enterArena(1);
      const sparksMesh = m.arena.group.children.find((c) => c.isInstancedMesh);
      if (sparksMesh) {
        const mat4 = new m.camera.matrixWorld.constructor();
        let activeSparks = 0;
        for (let i = 0; i < sparksMesh.count; i++) {
          sparksMesh.getMatrixAt(i, mat4);
          if (Math.abs(mat4.elements[0]) + Math.abs(mat4.elements[5]) + Math.abs(mat4.elements[10]) > 0.001) activeSparks++;
        }
        if (activeSparks > 0) sparkLeaked = activeSparks;
      }
      m.leaveArena();
      return { memBefore, memAfter, issues, sparkLeaked };
    });
    const geomDelta = t1.memAfter.geometries - t1.memBefore.geometries;
    record(
      "T1",
      "Arena enter/leave mid-combat x5",
      t1.issues.length === 0 && geomDelta <= 2 ? "PASS" : "BUG ",
      `geom ${t1.memBefore.geometries}->${t1.memAfter.geometries} (delta=${geomDelta}), issues=${JSON.stringify(t1.issues)}, leftoverSparksOnReenter=${t1.sparkLeaked}`
    );
  }

  // =========================================================================
  // T2: Stale result modal timer (arenaUi.js:150) when retrying/re-entering <1.1s
  // =========================================================================
  {
    const stalePopup = await ev(async () => {
      const m = window.__mech;
      m.manualArena(true);
      await m.enterArena(1);
      // Force player death to trigger finish(false) -> arenaUi.result() -> 1100ms setTimeout
      for (let i = 0; i < 600 && !m.arena.debug.over; i++) {
        m.stepArena(1 / 60, {});
        if (i === 90 && m.arena.debug.player) {
          m.arena.debug.player.hp = 1;
          m.arena.debug.player.pos.set(0, 0, 0);
          if (m.arena.debug.enemies[0]) m.arena.debug.enemies[0].pos.set(0, 0, 1.5);
        }
      }
      const died = m.arena.debug.over;
      // Immediately exit and re-enter within 100ms
      m.leaveArena();
      await m.enterArena(1);
      const hiddenRightAfterReenter = document.querySelector(".a-result").classList.contains("hidden");
      await new Promise((r) => setTimeout(r, 1300));
      const hiddenAfter1300ms = document.querySelector(".a-result").classList.contains("hidden");
      m.leaveArena();
      return { died, hiddenRightAfterReenter, hiddenAfter1300ms };
    });
    record(
      "T2",
      "Stale result overlay after quick re-enter (<1.1s)",
      stalePopup.died && !stalePopup.hiddenAfter1300ms ? "BUG " : stalePopup.died ? "PASS" : "INFO",
      JSON.stringify(stalePopup)
    );
  }

  // =========================================================================
  // T3: Incomplete builds (missing arms / backpack / torso / legs)
  // =========================================================================
  {
    const t3 = await ev(async () => {
      const m = window.__mech;
      m.manualArena(true);
      // 3a: Missing torso should be blocked
      await m.loadBuild({
        parts: { head: "valkyrie", torso: "none", leftArm: "valkyrie", rightArm: "valkyrie", legs: "valkyrie", backpack: "valkyrie", rightWeapon: "valkyrie", leftWeapon: "valkyrie" },
        kitbash: [],
      });
      await m.enterArena(1);
      const blockedNoTorso = !m.arena.running;

      // 3b: Missing both arms + backpack (torso & legs present)
      await m.loadBuild({
        parts: { head: "valkyrie", torso: "valkyrie", leftArm: "none", rightArm: "none", legs: "valkyrie", backpack: "none", rightWeapon: "valkyrie", leftWeapon: "valkyrie" },
        kitbash: [],
      });
      await m.enterArena(1);
      const enteredNoArmsNoPack = m.arena.running;
      let canDashNoPack = false;
      let canFlyNoPack = false;
      let meleeName = "";
      let rangedWeapon = null;
      let nan = false;
      if (enteredNoArmsNoPack) {
        meleeName = m.arena.debug.player.p.melee.name;
        rangedWeapon = m.arena.debug.player.p.ranged;
        for (let i = 0; i < 90; i++) {
          m.stepArena(1 / 60, { z: 1, dash: i === 5, up: i >= 20 && i <= 50, fire: true, melee: i === 60, special: i === 70 });
          const p = m.arena.debug.player;
          if (p.dash > 0) canDashNoPack = true;
          if (p.pos.y > 0.5) canFlyNoPack = true;
          if (![p.pos.x, p.pos.y, p.pos.z, p.hp, p.en].every(Number.isFinite)) nan = true;
        }
        m.leaveArena();
      }
      return { blockedNoTorso, enteredNoArmsNoPack, meleeName, rangedWeapon, canDashNoPack, canFlyNoPack, nan };
    });
    record(
      "T3",
      "Incomplete build (no arms, no backpack)",
      t3.blockedNoTorso && t3.enteredNoArmsNoPack && !t3.nan && !t3.canDashNoPack ? "PASS" : "BUG ",
      JSON.stringify(t3)
    );
  }

  // =========================================================================
  // T4: 30 Kitbash blocks -> stats inflation + Arena combat stability
  // =========================================================================
  {
    const t4 = await ev(async () => {
      const m = window.__mech;
      m.manualArena(true);
      const types = ["missile_pod", "twin_cannon", "hex_shield", "thruster", "energy_core", "armor_plate"];
      const socks = ["torso", "leftArm", "rightArm", "backpack", "legs", "head"];
      const blocks = Array.from({ length: 30 }, (_, i) => ({
        type: types[i % types.length],
        socket: socks[i % socks.length],
        mat: ["primary", "primaryAlt", "accent", "gold"][i % 4],
        pos: [((i % 5) - 2) * 0.18, 0.2 + Math.floor(i / 10) * 0.2, 0.35],
        rot: [0, 0, 0],
        scale: [0.8, 0.8, 0.8],
      }));
      await m.loadBuild({
        parts: { head: "valkyrie", torso: "valkyrie", leftArm: "valkyrie", rightArm: "valkyrie", legs: "valkyrie", backpack: "valkyrie", rightWeapon: "valkyrie", leftWeapon: "valkyrie" },
        kitbash: blocks,
      });
      const count = m.editor.objects.size;
      await m.enterArena(1);
      const p = m.arena.debug.player;
      const stats30 = { maxHp: p.maxHp, power: +p.p.power.toFixed(1), missiles: p.p.missiles, cannons: p.p.cannons };
      const tStart = performance.now();
      let nan = false;
      for (let i = 0; i < 240; i++) {
        m.stepArena(1 / 60, { z: 1, fire: true, special: i === 65, melee: i % 50 === 0 });
        if (!Number.isFinite(p.pos.x + p.hp)) nan = true;
      }
      const stepMs = +(performance.now() - tStart).toFixed(1);
      const shotsLive = m.arena.debug.shots.filter((s) => s.live).length;
      m.leaveArena();
      return { count, stats30, stepMs240Frames: stepMs, shotsLive, nan };
    });
    record(
      "T4",
      "30 kitbash blocks into Arena",
      t4.count === 30 && !t4.nan ? "PASS" : "BUG ",
      JSON.stringify(t4)
    );
  }

  // =========================================================================
  // T5: Undo immediately after leaving Arena + Rapid preset switching
  // =========================================================================
  {
    const t5 = await ev(async () => {
      const m = window.__mech;
      m.manualArena(true);
      await m.loadBuild({
        parts: { head: "valkyrie", torso: "valkyrie", leftArm: "valkyrie", rightArm: "valkyrie", legs: "valkyrie", backpack: "valkyrie", rightWeapon: "valkyrie", leftWeapon: "valkyrie" },
        kitbash: [],
      });
      m.history.commit();
      // Swap head to bastion via UI button (which commits history)
      document.querySelector('.p-opt[data-slot="head"][data-val="bastion"]').click();
      const headBeforeArena = m.state.parts.head;
      await m.enterArena(1);
      for (let i = 0; i < 90; i++) m.stepArena(1 / 60, { z: 1, fire: true });
      m.leaveArena();
      const undone = m.history.undo();
      const headAfterUndo = m.state.parts.head;

      // Rapid preset cycling (6 x 3 = 18 switches)
      const mem0 = { ...m.renderer.info.memory };
      for (let i = 0; i < 6; i++) {
        for (const p of ["valkyrie", "bastion", "ronin"]) {
          document.querySelector(`.chip-btn[data-preset="${p}"]`).click();
        }
      }
      const mem1 = { ...m.renderer.info.memory };
      const finalPreset = m.state.parts.torso;
      // Undo after preset switch: check if blueprintKey reverts or stays stale
      const bpBeforeUndo = m.state.blueprintKey;
      m.history.undo();
      const bpAfterUndo = m.state.blueprintKey;
      const torsoAfterUndo = m.state.parts.torso;
      return {
        headBeforeArena, undone, headAfterUndo,
        geomDelta: mem1.geometries - mem0.geometries,
        finalPreset, bpBeforeUndo, bpAfterUndo, torsoAfterUndo,
      };
    });
    record(
      "T5",
      "Undo after leaving Arena + rapid preset switching",
      t5.headBeforeArena === "bastion" && t5.headAfterUndo === "valkyrie" && t5.geomDelta <= 0 ? "PASS" : "BUG ",
      JSON.stringify(t5)
    );
  }

  // =========================================================================
  // T6: Kitbash sidebar list click (app.js:627 shadow bug) + Mirror rotated + Custom GLB undo
  // =========================================================================
  {
    const errsBefore = pageErrors.length;
    await pg.click('[data-tab="kitbash"]');
    await ev(async () => {
      const m = window.__mech;
      await m.loadBuild({
        parts: { head: "valkyrie", torso: "valkyrie", leftArm: "valkyrie", rightArm: "valkyrie", legs: "valkyrie", backpack: "valkyrie", rightWeapon: "valkyrie", leftWeapon: "valkyrie" },
        kitbash: [
          { type: "wedge_fin", socket: "leftArm", mat: "primary", pos: [0.25, 0.1, 0.2], rot: [30, 45, 60], scale: [1, 1, 1] },
          { type: "thruster", socket: "torso", mat: "accent", pos: [0.3, 0.5, -0.2], rot: [20, 35, 15], scale: [1, 1, 1] },
        ],
      });
    });
    // Click first item in #kb-list (triggers app.js:622 -> shadowed `editor`!)
    await pg.click("#kb-list .kb-item >> nth=0");
    await pg.waitForTimeout(100);
    const sidebarErrs = pageErrors.slice(errsBefore);
    record(
      "T6a",
      "Click kitbash item in #kb-list sidebar",
      sidebarErrs.length === 0 ? "PASS" : "BUG ",
      sidebarErrs.length ? sidebarErrs.join(" | ") : "selected ok"
    );

    // Mirror rotated block via editor.select + #btn-kb-mirror
    const mirrorRes = await ev(() => {
      const m = window.__mech;
      const b0 = m.state.kitbash[0];
      m.editor.select(b0.id);
      document.getElementById("btn-kb-mirror").click();
      const b1 = m.state.kitbash.at(-1);
      const o0 = m.editor.objects.get(b0.id);
      const o1 = m.editor.objects.get(b1.id);
      m.scene.updateMatrixWorld(true);
      const V = m.camera.position.constructor;
      const fwd0 = new V(0, 0, 1).transformDirection(o0.matrixWorld);
      const fwd1 = new V(0, 0, 1).transformDirection(o1.matrixWorld);
      const p0 = o0.getWorldPosition(new V());
      const p1 = o1.getWorldPosition(new V());
      return {
        orig: { socket: b0.socket, pos: b0.pos, rot: b0.rot },
        mirr: { socket: b1.socket, pos: b1.pos, rot: b1.rot },
        worldPosSumX: +(p0.x + p1.x).toFixed(3),
        worldFwdXMirrorErr: +Math.hypot(fwd0.x + fwd1.x, fwd0.y - fwd1.y, fwd0.z - fwd1.z).toFixed(3),
      };
    });
    record(
      "T6b",
      "Mirror rotated block [30,45,60] on leftArm->rightArm",
      mirrorRes.mirr.socket === "rightArm" && mirrorRes.worldFwdXMirrorErr < 0.15 ? "PASS" : "BUG ",
      JSON.stringify(mirrorRes)
    );

    // Custom GLB import -> delete -> undo -> check if geometry was disposed!
    await pg.setInputFiles("#input-import-glb", "D:/self/mech-breaker/assets/shared/kitbash/thruster.glb");
    await pg.waitForFunction(() => window.__mech.state.kitbash.some((b) => b.type === "custom_glb"), { timeout: 5000 });
    const glbUndo = await ev(() => {
      const m = window.__mech;
      const b = m.state.kitbash.find((x) => x.type === "custom_glb");
      m.editor.select(b.id);
      // Spy on BufferGeometry.prototype.dispose during delete
      let disposedGeoms = 0;
      const o = m.editor.objects.get(b.id);
      const origGeoms = [];
      o.traverse((n) => n.geometry && origGeoms.push(n.geometry));
      const origDispose = origGeoms[0]?.dispose;
      if (origGeoms[0]) {
        for (const g of origGeoms) {
          const d = g.dispose.bind(g);
          g.dispose = () => { disposedGeoms++; return d(); };
        }
      }
      document.getElementById("btn-kb-del").click();
      const restored = m.history.undo();
      const after = m.state.kitbash.find((x) => x.type === "custom_glb");
      const objAfter = after ? m.editor.objects.get(after.id) : null;
      return { origGeomCount: origGeoms.length, disposedGeoms, restored, hasObjAfter: !!objAfter };
    });
    record(
      "T6c",
      "Custom GLB delete -> Undo geometry lifecycle (kitbash.js:47)",
      glbUndo.disposedGeoms === 0 ? "PASS" : "BUG ",
      JSON.stringify(glbUndo)
    );
  }

  // =========================================================================
  // T7: Adversarial / Malformed JSON payloads
  // =========================================================================
  {
    const t7 = await ev(async () => {
      const m = window.__mech;
      const cases = [
        ["null_root", null],
        ["array_with_null_block", { kitbash: [null, 123, "bad"] }],
        ["zero_and_huge_scale", { kitbash: [{ type: "piston", socket: "torso", pos: [9999, 0, 0], scale: [0, -5, 999] }] }],
        ["string_palette", { palette: "not-an-object" }],
        ["bad_base64_glb", { kitbash: [{ type: "custom_glb", glbData: "!!!not_base64!!!" }] }],
      ];
      const out = {};
      for (const [name, payload] of cases) {
        try {
          await m.loadBuild(payload);
          out[name] = { ok: true, kbLen: m.state.kitbash.length, firstScale: m.state.kitbash[0]?.scale };
        } catch (e) {
          out[name] = { ok: false, err: e.message };
        }
      }
      return out;
    });
    const nullBlockCrashed = t7.array_with_null_block && !t7.array_with_null_block.ok;
    const zeroScaleAccepted = t7.zero_and_huge_scale?.ok && t7.zero_and_huge_scale.firstScale?.[0] === 0;
    record(
      "T7",
      "Malformed JSON handling",
      !nullBlockCrashed && !zeroScaleAccepted ? "PASS" : "BUG ",
      JSON.stringify(t7)
    );
  }

  // =========================================================================
  // T8: 3-Mech Balance & Special Burst Damage Comparison (Stage 1 & Stage 3)
  // =========================================================================
  {
    const balance = await ev(async () => {
      const m = window.__mech;
      m.manualArena(true);
      m.progress.levels = {};
      const out = {};
      const slots = Object.keys(m.state.parts);
      for (const style of ["valkyrie", "bastion", "ronin"]) {
        const parts = Object.fromEntries(slots.map((s) => [s, style]));
        await m.loadBuild({ parts, kitbash: [] });
        out[style] = {};

        // Measure single Special (E) damage against wave 1 enemy #0 at range 10
        await m.enterArena(1);
        for (let i = 0; i < 60; i++) m.stepArena(1 / 60, {}); // wait wave 1 spawn
        const p = m.arena.debug.player;
        const e0 = m.arena.debug.enemies[0];
        const hp0 = e0.hp;
        p.pos.set(0, 0, 0);
        e0.pos.set(0, 0, 10);
        e0.vel.set(0, 0, 0);
        // Freeze enemy & fire only Special (E) once
        m.stepArena(1 / 60, { special: true });
        for (let i = 0; i < 150 && e0.hp > 0; i++) {
          e0.vel.set(0, 0, 0);
          e0.pos.set(0, 0, 10);
          m.stepArena(1 / 60, {});
        }
        out[style].specialBurstDmg = hp0 - e0.hp;
        out[style].specialKilledGrunt = e0.hp <= 0;
        out[style].maxHp = p.maxHp;
        out[style].speed = +p.p.speed.toFixed(2);
        out[style].power = +p.p.power.toFixed(1);
        m.leaveArena();

        // Full Stage 1 & Stage 3 skilled bot runs
        for (const stage of [1, 3]) {
          await m.enterArena(stage);
          const D = () => m.arena.debug;
          for (let i = 0; i < 60 * 150 && !D().over; i++) {
            const d = D(), pl = d.player, tg = d.target;
            const dist = tg ? Math.hypot(tg.pos.x - pl.pos.x, tg.pos.z - pl.pos.z) : 99;
            const isMelee = !pl.p.ranged || pl.p.ranged.wave;
            m.stepArena(1 / 60, {
              x: Math.sin(i / 70) > 0 ? 1 : -1,
              z: isMelee ? 1 : dist > 11 ? 1 : dist < 6 ? -1 : 0,
              fire: !!pl.p.ranged && dist > 4,
              melee: dist < 5.5,
              special: true,
              burst: true,
              dash: i % 95 === 0,
            });
          }
          const d = D();
          out[style][`stage${stage}`] = {
            win: d.over && d.player.hp > 0,
            time: +d.time.toFixed(1),
            hpLeft: `${d.player.hp}/${d.player.maxHp}`,
            hpPct: Math.round((d.player.hp / d.player.maxHp) * 100),
            kills: d.enemies.length === 0 ? 6 : 6 - d.enemies.length,
          };
          m.leaveArena();
        }
      }
      return out;
    });
    record("T8", "3-Mech Balance & Special Burst", "INFO", JSON.stringify(balance));
  }

  console.log(`\nSUMMARY: elapsed=${((Date.now() - t0) / 1000).toFixed(1)}s, pageErrors=${pageErrors.length}, consoleErrors=${consoleErrors.length}, dialogs=${dialogs.length}`);
  if (pageErrors.length) console.log("PAGE_ERRORS:", pageErrors);
  if (consoleErrors.length) console.log("CONSOLE_ERRORS:", consoleErrors);
} finally {
  await browser.close();
}
