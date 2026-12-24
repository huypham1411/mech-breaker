import { MECH_PRESETS, KITBASH_BLOCKS } from "./mechParts.js";

/** Build stats and everything combat derives from them. Pure functions: no scene, no DOM. */
export const BASE = { hp: 200, atk: 50, def: 40, mob: 40, en: 50 };
export const LEVEL_BONUS = 0.08;
export const KITBASH_CAP = 0.25;
export const partKey = (style, slot) => `${style}_${slot}`;

export function totalStats(parts, kitbash = [], levels = {}) {
  const t = { ...BASE };
  for (const [slot, style] of Object.entries(parts)) {
    const s = MECH_PRESETS[style]?.stats?.[slot];
    if (!s) continue;
    const mul = 1 + (levels[partKey(style, slot)] || 0) * LEVEL_BONUS;
    for (const k in t) t[k] += Math.round(s[k] * mul);
  }
  const add = { hp: 0, atk: 0, def: 0, mob: 0, en: 0 };
  for (const b of kitbash) {
    const st = KITBASH_BLOCKS.find((k) => k.id === b.type)?.stat;
    if (st) for (const k in t) add[k] += st[k] || 0;
  }
  // Blocks add at most a quarter of the parts' own value, so stacking hidden blocks cannot break the arena
  for (const k in t) t[k] += Math.min(add[k], Math.round(t[k] * KITBASH_CAP));
  t.mob = Math.max(10, t.mob);
  return t;
}

export const RANGED = {
  valkyrie: { name: "Beam Rifle", dmg: 1.2, rate: 0.36, speed: 46, spread: 0.004, size: 1, en: 5 },
  sigrun: { name: "Beam Rifle", dmg: 1.2, rate: 0.36, speed: 46, spread: 0.004, size: 1, en: 5 },
  bastion: { name: "Gatling", dmg: 0.2, rate: 0.075, speed: 40, spread: 0.035, size: 0.55, en: 1.1 },
  ronin: { name: "Sóng kiếm Plasma", dmg: 0.85, rate: 0.62, speed: 26, spread: 0, size: 1.5, en: 9, wave: true },
  kiln: { name: "Súng đinh tán", dmg: 1.1, rate: 0.5, speed: 34, spread: 0.01, size: 1.2, en: 6, splash: 1.4 },
  halcyon: { name: "Pháo ray ngắn", dmg: 1.5, rate: 0.42, speed: 60, spread: 0.003, size: 1.2, en: 6 },
  tern: { name: "Súng kim", dmg: 1.9, rate: 0.62, speed: 70, spread: 0.002, size: 1.3, en: 9 },
  none: null,
};
export const MELEE = {
  ronin: { name: "Plasma Katana", dmg: 1.5, reach: 3.4, combo: 3, time: 0.34, right: true },
  heron: { name: "Thương lau sậy", dmg: 1.75, reach: 4.1, combo: 3, time: 0.36, right: true },
  stevedore: { name: "Búa chốt", dmg: 2.3, reach: 3.5, combo: 2, time: 0.56, right: true },
  kiln: { name: "Càng phá dỡ", dmg: 1.8, reach: 2.8, combo: 2, time: 0.5 },
  halcyon: { name: "Húc khiên", dmg: 1.6, reach: 2.9, combo: 2, time: 0.42 },
  tern: { name: "Dao lông vũ", dmg: 1.1, reach: 2.8, combo: 3, time: 0.26 },
  bastion: { name: "Vuốt thủy lực", dmg: 1.7, reach: 2.6, combo: 2, time: 0.52 },
  valkyrie: { name: "Đòn khiên", dmg: 1.05, reach: 2.6, combo: 2, time: 0.42 },
  sigrun: { name: "Đòn khiên", dmg: 1.05, reach: 2.6, combo: 2, time: 0.42 },
  none: { name: "Đấm", dmg: 0.6, reach: 2.2, combo: 2, time: 0.4 },
};

/** What a build can do in the arena. */
export function combatProfile(parts, kitbash = [], levels = {}) {
  const s = totalStats(parts, kitbash, levels);
  const hasR = parts.rightArm !== "none";
  const hasL = parts.leftArm !== "none";
  const right = hasR ? parts.rightWeapon : "none";
  const left = hasL ? parts.leftWeapon : "none";
  const count = (id) => kitbash.filter((b) => b.type === id).length;
  // The blade in hand wins; otherwise the left-arm weapon decides the melee
  const melee = MELEE[right]?.right ? MELEE[right] : left === "ronin" ? { ...MELEE.ronin, dmg: 1.15, reach: 3 } : MELEE[left] && !MELEE[left].right ? MELEE[left] : MELEE.none;
  return {
    stats: s,
    maxHp: s.hp,
    power: s.atk * 0.16,
    armor: 100 / (100 + s.def * 0.16),
    speed: 3.4 + s.mob * 0.0062,
    dashSpeed: (11 + s.mob * 0.014) * (parts.backpack === "none" ? 0.6 : 1), // no backpack: a short step off the legs only
    maxEn: 60 + s.en * 0.16,
    enRegen: 13 + s.en * 0.03,
    ranged: RANGED[right] || null,
    melee,
    canFly: parts.backpack !== "none",
    canBlock: left === "valkyrie" || left === "sigrun" || left === "stevedore" || left === "halcyon",
    reflect: left === "halcyon", // a raised hull cover sends bullets and beams back; missiles and shells are only blocked
    missiles: (parts.leftArm === "bastion" ? 3 : 0) + (parts.rightArm === "bastion" ? 3 : 0) + count("missile_pod") * 2 + (left === "heron" ? 4 : 0),
    cannons: (parts.backpack === "bastion" ? 2 : 0) + count("twin_cannon"),
  };
}

export const damageAfterArmor = (raw, armor, blocking = false) => Math.max(1, Math.round(raw * armor * (blocking ? 0.25 : 1)));
