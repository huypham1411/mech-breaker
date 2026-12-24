import * as THREE from "three";

/**
 * Turn a picture into a layered armour block, entirely in the browser.
 * The outline becomes a bevelled plate; brighter areas become raised plates on top.
 * A picture has no depth or back side, so the result is a relief, not a full model.
 * Only traced polygons are kept in the build, never the picture.
 */
const N = 112; // working resolution, longest side
export const LAYER_MATS = [null, "secondary", "accent"]; // null: the paint slot chosen for the block

export async function readImage(file) {
  const bmp = await createImageBitmap(file);
  const k = N / Math.max(bmp.width, bmp.height), w = Math.max(3, Math.round(bmp.width * k)), h = Math.max(3, Math.round(bmp.height * k));
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return { w, h, d: g.getImageData(0, 0, w, h).data };
}

/** Foreground: by alpha when the picture has it, else whatever differs from the border colour. */
function mask({ w, h, d }, tol) {
  const m = new Uint8Array(w * h);
  let clear = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 100) clear++;
  if (clear > w * h * 0.02) {
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] >= 100 ? 1 : 0;
    return m;
  }
  const edge = [[], [], []];
  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  for (const i of border) for (let c = 0; c < 3; c++) edge[c].push(d[i * 4 + c]);
  const bg = edge.map((a) => a.sort((p, q) => p - q)[a.length >> 1]);
  const like = (i) => Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]) < tol;
  m.fill(1);
  const stack = border.filter(like); // only background joined to the border is removed
  for (const i of stack) m[i] = 0;
  while (stack.length) {
    const i = stack.pop(), x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < m.length && m[j] && like(j)) { m[j] = 0; stack.push(j); }
  }
  return m;
}
/** Drop specks and fill pinholes. */
function clean(m, w, min) {
  for (const v of [1, 0]) {
    const seen = new Uint8Array(m.length);
    for (let s = 0; s < m.length; s++) {
      if (seen[s] || m[s] !== v) continue;
      const blob = [s];
      seen[s] = 1;
      for (let q = 0; q < blob.length; q++) {
        const i = blob[q], x = i % w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < m.length && !seen[j] && m[j] === v) { seen[j] = 1; blob.push(j); }
      }
      if (blob.length < min) for (const i of blob) m[i] = 1 - v;
    }
  }
  return m;
}
const area = (p) => p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0) / 2;
function simplify(p, tol) {
  const keep = new Uint8Array(p.length), run = [[0, p.length - 1]];
  keep[0] = keep[p.length - 1] = 1;
  while (run.length) {
    const [a, b] = run.pop();
    let best = tol, at = -1;
    const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) {
      const q = l ? Math.abs(dx * (p[i][1] - p[a][1]) - dy * (p[i][0] - p[a][0])) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]);
      if (q > best) { best = q; at = i; }
    }
    if (at > 0) { keep[at] = 1; run.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
/** Closed outlines along pixel edges. Solid outlines and holes wind in opposite directions. */
function trace(m, w, h) {
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;
  const next = new Map(), key = (x, y) => y * (w + 1) + x;
  const add = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!next.has(k)) next.set(k, []); next.get(k).push([x1, y1, x1 - x0, y1 - y0]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) {
    if (!on(x, y - 1)) add(x, y, x + 1, y);
    if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
    if (!on(x - 1, y)) add(x, y + 1, x, y);
  }
  const loops = [];
  for (const [k0, list] of next) while (list.length) {
    const loop = [];
    let k = k0, dir = null;
    for (;;) {
      const o = next.get(k);
      if (!o?.length) break;
      // At a corner shared by two diagonal pixels, turn right so outlines never cross
      let i = 0;
      if (o.length > 1 && dir) i = Math.max(0, o.findIndex((q) => dir[0] * q[3] - dir[1] * q[2] > 0));
      const [x, y, dx, dy] = o.splice(i, 1)[0];
      loop.push([x, y]);
      dir = [dx, dy];
      k = key(x, y);
      if (k === k0) break;
    }
    if (loop.length < 8) continue;
    // Soften the pixel staircase, then keep only the corners that matter
    const soft = loop.map((p, i) => { const a = loop.at(i - 1), b = loop[(i + 1) % loop.length], c = loop.at(i - 2), e = loop[(i + 2) % loop.length]; return [(a[0] + b[0] + p[0] + c[0] + e[0]) / 5, (a[1] + b[1] + p[1] + c[1] + e[1]) / 5]; });
    const far = soft.reduce((b, p, i) => (Math.hypot(p[0] - soft[0][0], p[1] - soft[0][1]) > Math.hypot(soft[b][0] - soft[0][0], soft[b][1] - soft[0][1]) ? i : b), 0);
    const s = [...simplify(soft.slice(0, far + 1), 0.75).slice(0, -1), ...simplify([...soft.slice(far), soft[0]], 0.75).slice(0, -1)];
    if (s.length >= 3 && Math.abs(area(s)) > 6) loops.push(s);
  }
  return loops;
}
const inside = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/** opts: { tol 10..160, layers 1..3, depth 0.03..0.4 } -> { depth, layers: [[{ o, h: [] }]] } or null */
export function traceImage(img, { tol = 48, layers = 3, depth = 0.1 } = {}) {
  const { w, h, d } = img, base = clean(mask(img, tol), w, 24);
  const lum = [];
  for (let i = 0; i < base.length; i++) if (base[i]) lum.push(0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]);
  if (lum.length < 40) return null;
  const s = lum.sort((a, b) => a - b), lo = s[Math.floor(s.length * 0.03)], hi = s[Math.floor(s.length * 0.97)];
  const out = [], span = Math.max(w, h);
  const norm = (p) => p.map(([x, y]) => [+(((x - w / 2) / span) * 0.9).toFixed(4), +(((h / 2 - y) / span) * 0.9).toFixed(4)]);
  for (let l = 0; l < layers; l++) {
    let m = base;
    if (l) {
      if (hi - lo < 24) break; // flat picture, nothing to raise
      const cut = lo + (hi - lo) * (l === 1 ? 0.45 : 0.78);
      m = new Uint8Array(base.length);
      for (let i = 0; i < m.length; i++) {
        const x = i % w; // stay one pixel inside the outline
        m[i] = base[i] && x > 0 && x < w - 1 && base[i - 1] && base[i + 1] && base[i - w] && base[i + w] && 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2] > cut ? 1 : 0;
      }
      m = clean(m, w, 20);
    }
    const loops = trace(m, w, h), solid = loops.filter((p) => area(p) > 0).sort((a, b) => area(b) - area(a)).slice(0, 24).map((p) => ({ o: p, h: [] }));
    for (const p of loops.filter((q) => area(q) < 0)) solid.filter((q) => inside(p[0], q.o)).at(-1)?.h.push(p);
    if (!solid.length) break;
    out.push(solid.map((q) => ({ o: norm(q.o), h: q.h.slice(0, 24).map(norm) })));
  }
  return out.length ? { depth, layers: out } : null;
}

/** Accept only sane polygons from a saved file. */
export function cleanImageBlock(raw) {
  if (!raw || !Array.isArray(raw.layers)) return null;
  let budget = 6000;
  const poly = (p) => {
    if (!Array.isArray(p) || p.length < 3 || (budget -= p.length) < 0) return null;
    return p.every((q) => Array.isArray(q) && q.length === 2 && q.every((n) => Number.isFinite(n) && Math.abs(n) <= 1)) ? p.map((q) => [...q]) : null;
  };
  const layers = raw.layers.slice(0, 3).map((l) => (Array.isArray(l) ? l.slice(0, 24) : []).map((s) => ({ o: poly(s?.o), h: (Array.isArray(s?.h) ? s.h.slice(0, 24) : []).map(poly).filter(Boolean) })).filter((s) => s.o)).filter((l) => l.length);
  return layers.length ? { depth: Number.isFinite(raw.depth) ? THREE.MathUtils.clamp(raw.depth, 0.03, 0.4) : 0.1, layers } : null;
}

export function buildImageBlock({ depth, layers }, mats, chosen) {
  const g = new THREE.Group();
  let z = 0;
  layers.forEach((shapes, l) => {
    const t = l ? 0.028 : depth, b = l ? 0.004 : Math.min(0.012, depth * 0.3);
    const geo = new THREE.ExtrudeGeometry(shapes.map((s) => {
      const sh = new THREE.Shape(s.o.map((p) => new THREE.Vector2(...p)));
      sh.holes = s.h.map((q) => new THREE.Path(q.map((p) => new THREE.Vector2(...p))));
      return sh;
    }), { depth: t - b * 2, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 1 });
    geo.translate(0, 0, z + b);
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
    const m = new THREE.Mesh(geo, (l && mats[LAYER_MATS[l]]) || chosen);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    z += t - 0.004;
  });
  return g;
}

/** Flat drawing of the traced layers for the import panel. */
export function drawPreview(canvas, traced, colors) {
  const g = canvas.getContext("2d"), s = canvas.width;
  g.clearRect(0, 0, s, canvas.height);
  if (!traced) return;
  const at = ([x, y]) => [(x / 0.96 + 0.5) * s, (0.5 - y / 0.96) * canvas.height];
  traced.layers.forEach((l, i) => {
    g.fillStyle = colors[i];
    for (const { o, h } of l) {
      g.beginPath();
      for (const p of [o, ...h]) p.forEach((q, j) => (j ? g.lineTo(...at(q)) : g.moveTo(...at(q))));
      g.fill("evenodd");
    }
  });
}
