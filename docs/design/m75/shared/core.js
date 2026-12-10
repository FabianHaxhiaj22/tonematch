/*
 * M7.5 prototypes: shared engine (no dependencies).
 * - prototype chrome (screens, theme, reduced-motion simulation)
 * - colour maths (sRGB <-> CIELAB, D65) and a simplified copy of the scoring rules (SPEC §6.6, §7)
 * - a synthetic, abstract face mesh (Delaunay) and a mannequin illustration: no real faces
 * - the scan stage (canvas), particles, springs, count-ups, gem/metal art, the visual quiz
 * Numbers mirror the app's config where it matters (55° neutral hue, tanh(Δh/20°), cap 0.6,
 * fusion weights, 85% cap); everything else is illustrative.
 */
(function () {
  "use strict";
  const TM = (window.TM = {});
  const root = document.documentElement;

  /* ---------------- basics ---------------- */
  TM.reduced = () =>
    root.classList.contains("force-rm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (TM.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)));
  const lerp = (TM.lerp = (a, b, t) => a + (b - a) * t);
  TM.ease = {
    out: (t) => 1 - Math.pow(1 - t, 3),
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    expo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  };
  TM.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /** Tween 0→1 over `duration` ms. Reduced motion: jumps to the end. Returns a promise. */
  TM.tween = (duration, onUpdate, ease = TM.ease.out, token) =>
    new Promise((resolve) => {
      if (TM.reduced() || duration <= 0) { onUpdate(1); resolve(); return; }
      const t0 = performance.now();
      const frame = (now) => {
        if (token && token.cancelled) { onUpdate(1); resolve(); return; }
        const t = clamp((now - t0) / duration);
        onUpdate(ease(t));
        if (t < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
  /** Damped spring from→to (needles that overshoot a little and settle). */
  TM.spring = (from, to, onUpdate, { stiffness = 90, damping = 11, token } = {}) =>
    new Promise((resolve) => {
      if (TM.reduced()) { onUpdate(to); resolve(); return; }
      let x = from, v = 0, last = performance.now();
      const frame = (now) => {
        const dt = Math.min(0.032, (now - last) / 1000); last = now;
        const a = -stiffness * (x - to) - damping * v;
        v += a * dt; x += v * dt;
        if ((token && token.cancelled) || (Math.abs(v) < 0.002 && Math.abs(x - to) < 0.002)) { onUpdate(to); resolve(); return; }
        onUpdate(x); requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  TM.countUp = (el, to, { duration = 900, decimals = 0, suffix = "", from = 0 } = {}) =>
    TM.tween(duration, (t) => { el.textContent = (from + (to - from) * t).toFixed(decimals) + suffix; });
  function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  /* ---------------- colour (D65, Lindbloom matrix as in src/lib/color) ---------------- */
  const WHITE = [0.95047, 1, 1.08883];
  const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const fromLin = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const fi = (t) => (t * t * t > 216 / 24389 ? t * t * t : (116 * t - 16) / (24389 / 27));
  TM.srgbToLab = (r, g, b) => {
    const R = toLin(r), G = toLin(g), B = toLin(b);
    const X = 0.4124564 * R + 0.3575761 * G + 0.1804375 * B;
    const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
    const Z = 0.0193339 * R + 0.119192 * G + 0.9503041 * B;
    const fx = f(X / WHITE[0]), fy = f(Y / WHITE[1]), fz = f(Z / WHITE[2]);
    return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  };
  TM.labToRgb = ({ L, a, b }) => {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
    const X = fi(fx) * WHITE[0], Y = fi(fy) * WHITE[1], Z = fi(fz) * WHITE[2];
    const R = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
    const G = -0.969266 * X + 1.8760108 * Y + 0.041556 * Z;
    const B = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
    return [R, G, B].map((c) => Math.round(clamp(fromLin(c), 0, 255)));
  };
  TM.labToHex = (lab) => "#" + TM.labToRgb(lab).map((c) => c.toString(16).padStart(2, "0")).join("");
  TM.hue = ({ a, b }) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  TM.chroma = ({ a, b }) => Math.hypot(a, b);
  /** Illustrative skin colour: depth 0 (light) … 1 (deep), undertone −1 (cool) … +1 (warm). */
  TM.skinLab = (depth, undertone) => {
    const L = 76 - depth * 50;
    const C = 13 + 8 * Math.sin(Math.PI * clamp(depth * 0.95 + 0.05));
    const h = ((55 + undertone * 15) * Math.PI) / 180;
    return { L, a: C * Math.cos(h), b: C * Math.sin(h) };
  };
  TM.shiftLab = (lab, da, db, dL = 0) => ({ L: lab.L + dL, a: lab.a + da, b: lab.b + db });

  /* ---------------- scoring (simplified mirror of SPEC §6.5–§7) ---------------- */
  TM.photoScore = (lab, calibrated = false) => {
    let dh = TM.hue(lab) - 55; dh = ((dh + 540) % 360) - 180;
    return (calibrated ? 1 : 0.6) * Math.tanh(dh / 20);
  };
  TM.bucket = (s) => (s < -0.25 ? "cool" : s < -0.1 ? "neutral-cool" : s <= 0.1 ? "neutral" : s <= 0.25 ? "neutral-warm" : "warm");
  TM.UNDERTONE = { cool: "Cool", "neutral-cool": "Neutral, leaning cool", neutral: "Neutral", "neutral-warm": "Neutral, leaning warm", warm: "Warm" };
  TM.depthOf = (L) => {
    const mst = Math.round(clamp(1 + ((78 - L) / 52) * 9, 1, 10));
    const label = mst <= 2 ? "Very light" : mst <= 4 ? "Light" : mst === 5 ? "Medium" : mst === 6 ? "Tan" : mst <= 8 ? "Deep" : "Very deep";
    return { mst, label };
  };
  /** answers: array of −1 | 0 | 1 | null (null = not sure / unanswered, skipped). */
  TM.fuse = (p, photoConf, answers, calibrated = false) => {
    const vals = answers.filter((v) => v !== null && v !== undefined);
    const n = vals.length;
    const q = n ? vals.reduce((s, v) => s + v, 0) / n : 0;
    const variance = n ? vals.reduce((s, v) => s + (v - q) * (v - q), 0) / n : 0;
    const consistency = 1 - variance;
    let s = p;
    if (n) { const wp = 0.6 * photoConf; s = (wp * p + (1 - wp) * q) * (1 - 0.5 * (1 - consistency)); }
    const gap = n ? Math.abs(p - q) : 0;
    const agreement = gap <= 0.5 ? 1 : lerp(1, 0.4, clamp((gap - 0.5) / 1.5));
    let conf = (0.6 * photoConf + 0.4 * (n / 4) * consistency) * agreement * (1 - 0.25 * (1 - consistency));
    if (!calibrated) conf = Math.min(conf, 0.85);
    return { s, q, n, consistency, confidence: conf, disagree: n >= 2 && gap > 1 };
  };
  TM.METALS = [
    { id: "yellow-gold", name: "Yellow gold", family: "warm", swatch: "#d4af37", grad: "linear-gradient(135deg,#8f6a2a,#d9b45e 35%,#f6e7b8 50%,#c99b45 65%,#7d5a22)", aff: { cool: 0.35, neutral: 0.85, warm: 1 }, why: "Warm metal echoes the golden notes in your skin." },
    { id: "silver", name: "Silver", family: "cool", swatch: "#c0c0c0", grad: "linear-gradient(135deg,#7d7f82,#cfd1d3 40%,#fff 52%,#b6b8bb 70%,#6e7073)", aff: { cool: 1, neutral: 0.85, warm: 0.35 }, why: "Bright and crisp: it sharpens cooler skin." },
    { id: "rose-gold", name: "Rose gold", family: "warm", swatch: "#b76e79", grad: "linear-gradient(135deg,#8a4b4f,#c88a86 40%,#f1d1c8 52%,#b9737a 70%,#7b4246)", aff: { cool: 0.6, neutral: 0.85, warm: 0.95 }, why: "A soft blush of copper that flatters most warmth." },
    { id: "white-gold", name: "White gold", family: "cool", swatch: "#d9d9d6", grad: "linear-gradient(135deg,#8d8c86,#dcdbd5 40%,#fbfaf4 52%,#c6c5bf 70%,#7f7e78)", aff: { cool: 0.95, neutral: 0.85, warm: 0.35 }, why: "Quiet and luminous; lovely on cool skin." },
    { id: "copper-brass", name: "Copper & brass tones", family: "warm", swatch: "#b87333", grad: "linear-gradient(135deg,#6e3d16,#b87333 40%,#f0b583 52%,#a8622a 70%,#5e3311)", aff: { cool: 0.25, neutral: 0.6, warm: 0.75 }, why: "Earthy and warm; beautiful as small details." },
    { id: "platinum", name: "Platinum", family: "cool", swatch: "#e5e4e2", grad: "linear-gradient(135deg,#8f9093,#e5e4e2 40%,#fff 52%,#cfd0d2 70%,#86878a)", aff: { cool: 0.95, neutral: 0.85, warm: 0.35 }, why: "The coolest white metal, cleanly bright." },
  ];
  TM.metalById = (id) => TM.METALS.find((m) => m.id === id);
  const blend = (aff, bucket) => {
    if (bucket === "neutral-warm") return 0.5 * aff.warm + 0.5 * aff.neutral;
    if (bucket === "neutral-cool") return 0.5 * aff.cool + 0.5 * aff.neutral;
    return aff[bucket];
  };
  TM.rankMetals = (s, confidence = 1) => {
    const bucket = confidence < 0.5 ? "neutral" : TM.bucket(s);
    const rows = TM.METALS.map((m, order) => {
      const score = blend(m.aff, bucket);
      let tier = score >= 0.8 ? "best" : score >= 0.55 ? "good" : "care";
      if ((bucket === "neutral-warm" && m.family === "cool") || (bucket === "neutral-cool" && m.family === "warm")) if (tier === "care") tier = "good";
      return { ...m, score, tier, order };
    });
    const tierRank = { best: 0, good: 1, care: 2 };
    const balanced = bucket === "neutral";
    rows.sort((a, b) => tierRank[a.tier] - tierRank[b.tier] || (balanced ? a.order - b.order : b.score - a.score || a.order - b.order));
    return rows;
  };
  TM.GEMS = [
    { name: "Citrine", c: "#e4a829", w: 1 }, { name: "Amber", c: "#c8761d", w: 1 }, { name: "Peridot", c: "#9cba3a", w: 0.9 },
    { name: "Garnet", c: "#7d1d2c", w: 0.6 }, { name: "Coral", c: "#e8735d", w: 0.9 }, { name: "Turquoise", c: "#3fb5ac", w: 0.4 },
    { name: "Sapphire", c: "#244a9b", w: -1 }, { name: "Amethyst", c: "#8a5bb5", w: -0.9 }, { name: "Emerald", c: "#1f8a5b", w: -0.6 },
    { name: "Aquamarine", c: "#7fc8d6", w: -1 }, { name: "Ruby", c: "#a3173a", w: -0.5 }, { name: "Pearl", c: "#efe9dc", w: -0.3 },
  ];
  TM.gemsFor = (s) => TM.GEMS.map((g) => ({ ...g, fit: 1 - Math.abs(g.w - clamp(s * 3, -1, 1)) / 2 })).sort((a, b) => b.fit - a.fit).slice(0, 6);
  TM.computeResult = ({ skinLab, photoConf = 0.72, answers = [null, null, null, null], calibrated = false }) => {
    const p = TM.photoScore(skinLab, calibrated);
    const fused = TM.fuse(p, photoConf, answers, calibrated);
    const bucket = TM.bucket(fused.s);
    const depth = TM.depthOf(skinLab.L);
    return { p, ...fused, bucket, uncertain: fused.confidence < 0.5, label: TM.UNDERTONE[bucket], depth, metals: TM.rankMetals(fused.s, fused.confidence), gems: TM.gemsFor(fused.confidence < 0.5 ? 0 : fused.s), skinHex: TM.labToHex(skinLab), skinLab };
  };

  /* ---------------- geometry ---------------- */
  TM.pointInPoly = (x, y, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  TM.convexHull = (pts) => {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  TM.centroid = (poly) => ({ x: poly.reduce((s, p) => s + p.x, 0) / poly.length, y: poly.reduce((s, p) => s + p.y, 0) / poly.length });
  /** Bowyer–Watson Delaunay triangulation; fine for a few hundred points. */
  TM.delaunay = (pts) => {
    const n = pts.length;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }
    const d = Math.max(maxX - minX, maxY - minY) * 20, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
    const P = pts.map((p) => [p.x, p.y]).concat([[mx - d, my - d], [mx, my + d], [mx + d, my - d]]);
    const circ = (a, b, c) => {
      const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
      const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / D;
      const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / D;
      return { a, b, c, x: ux, y: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 };
    };
    let tris = [circ(n, n + 1, n + 2)];
    for (let i = 0; i < n; i++) {
      const [px, py] = P[i];
      const bad = [], keep = [];
      for (const t of tris) ((px - t.x) ** 2 + (py - t.y) ** 2 < t.r2 ? bad : keep).push(t);
      const edges = new Map();
      for (const t of bad) for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
        const k = u < v ? u + "," + v : v + "," + u;
        edges.set(k, edges.has(k) ? null : [u, v]);
      }
      tris = keep;
      for (const e of edges.values()) if (e) tris.push(circ(e[0], e[1], i));
    }
    return tris.filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
  };

  /* ---------------- synthetic abstract face (units: canvas height = 1) ---------------- */
  TM.syntheticFace = (seed = 7) => {
    const rnd = seeded(seed);
    const aspect = 0.75, cx = aspect / 2, cy = 0.42, rx = 0.19, ry = 0.27;
    const contourAt = (t, k = 1, oy = 0) => {
      const c = Math.cos(t), s = Math.sin(t);
      let w = 1 - 0.24 * Math.pow(Math.max(0, -c), 2.2);
      w *= 1 - 0.06 * Math.pow(Math.max(0, c), 3);
      return { x: cx + rx * k * s * w, y: cy + oy + ry * k * -c };
    };
    const contour = [];
    for (let i = 0; i < 40; i++) contour.push(contourAt((i / 40) * Math.PI * 2));
    const eyeY = cy - 0.08 * ry, browY = eyeY - 0.14 * ry, lipY = cy + 0.43 * ry, noseY = cy + 0.2 * ry;
    const ell = (ex, ey, ax, ay, n, rot = 0) => Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2 + rot;
      return { x: ex + ax * Math.cos(t), y: ey + ay * Math.sin(t) };
    });
    const eyeL = ell(cx - 0.4 * rx, eyeY, 0.15 * rx, 0.05 * ry, 10), eyeR = ell(cx + 0.4 * rx, eyeY, 0.15 * rx, 0.05 * ry, 10);
    const lips = ell(cx, lipY, 0.36 * rx, 0.075 * ry, 12);
    const browArc = (sx) => Array.from({ length: 6 }, (_, i) => {
      const u = i / 5; return { x: cx + sx * (0.2 * rx + u * 0.38 * rx), y: browY - Math.sin(u * Math.PI) * 0.035 * ry };
    });
    const browL = browArc(-1).reverse(), browR = browArc(1);
    const nose = [
      { x: cx, y: eyeY + 0.02 * ry }, { x: cx, y: eyeY + 0.12 * ry }, { x: cx, y: noseY - 0.05 * ry }, { x: cx, y: noseY + 0.02 * ry },
      { x: cx - 0.13 * rx, y: noseY }, { x: cx + 0.13 * rx, y: noseY }, { x: cx - 0.07 * rx, y: noseY + 0.05 * ry }, { x: cx + 0.07 * rx, y: noseY + 0.05 * ry },
    ];
    const near = (p, list, d) => list.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < d);
    const featurePts = [...eyeL, ...eyeR, ...ell(cx - 0.4 * rx, eyeY, 0.25 * rx, 0.1 * ry, 10, 0.3), ...ell(cx + 0.4 * rx, eyeY, 0.25 * rx, 0.1 * ry, 10, 0.3), ...lips, ...ell(cx, lipY, 0.5 * rx, 0.14 * ry, 12, 0.25), ...browL, ...browR, ...nose];
    const pts = contour.slice();
    const rings = [[0.9, 36], [0.79, 32], [0.68, 28], [0.57, 24], [0.46, 20], [0.35, 16], [0.24, 12], [0.13, 7]];
    rings.forEach(([k, n], r) => {
      for (let i = 0; i < n; i++) {
        const p = contourAt(((i + (r % 2) * 0.5) / n) * Math.PI * 2, k, 0.04 * ry * (1 - k));
        p.x += (rnd() - 0.5) * 0.006; p.y += (rnd() - 0.5) * 0.006;
        if (!near(p, featurePts, 0.022)) pts.push(p);
      }
    });
    pts.push(...featurePts);
    for (const p of pts) {
      const u = (p.x - cx) / rx, v = (p.y - cy) / ry;
      p.z = Math.sqrt(Math.max(0, 1 - u * u * 0.85 - v * v * 0.5)) * rx * 0.95 + 0.25 * rx * Math.exp(-((u / 0.12) ** 2) - (((v - 0.05) / 0.35) ** 2));
    }
    const holes = [eyeL, eyeR, lips];
    const tris = TM.delaunay(pts).filter(([a, b, c]) => {
      const m = { x: (pts[a].x + pts[b].x + pts[c].x) / 3, y: (pts[a].y + pts[b].y + pts[c].y) / 3 };
      return TM.pointInPoly(m.x, m.y, contour) && !holes.some((h) => TM.pointInPoly(m.x, m.y, h));
    });
    const edgeSet = new Map();
    for (const [a, b, c] of tris) for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = u < v ? u * 4096 + v : v * 4096 + u; if (!edgeSet.has(k)) edgeSet.set(k, [Math.min(u, v), Math.max(u, v)]); }
    const cheek = (sx) => ell(cx + sx * 0.44 * rx, cy + 0.15 * ry, 0.15 * rx, 0.11 * ry, 7, 0.2);
    const fBot = cy - 0.28 * ry, hairline = cy - 0.8 * ry, fTop = (fBot + hairline) / 2;
    const forehead = [-0.4, -0.2, 0, 0.2, 0.4].map((u) => ({ x: cx + u * rx, y: fBot - (0.04 - Math.abs(u) * 0.06) * ry }))
      .concat([0.36, 0.18, 0, -0.18, -0.36].map((u) => ({ x: cx + u * rx, y: fTop + Math.abs(u) * 0.08 * ry })));
    return {
      kind: "synthetic", aspect, cx, cy, rx, ry, points: pts, edges: [...edgeSet.values()], tris, contour,
      features: { eyeL, eyeR, lips, browL, browR },
      regions: { rightCheek: cheek(-1), leftCheek: cheek(1), forehead },
      hairline,
    };
  };

  /** Abstract mannequin (eyes closed, no identity) painted into a canvas at height H. */
  TM.paintMannequin = (ctx, W, H, face, skinHex, { garment = "#cbbfae", hair = "#2b221d", backdrop } = {}) => {
    const ox = (W - face.aspect * H) / 2;
    const X = (x) => ox + x * H, Y = (y) => y * H;
    const { cx, cy, rx, ry } = face;
    if (backdrop) { ctx.fillStyle = backdrop; ctx.fillRect(0, 0, W, H); }
    const [r, g, b] = hexToRgb(skinHex);
    const shade = (k) => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
    // hair (back): a soft full shape behind the head and neck, reads as a bob
    ctx.beginPath(); ctx.ellipse(X(cx), Y(cy + 0.02 * ry), 1.2 * rx * H, 1.12 * ry * H, 0, 0, Math.PI * 2); ctx.fillStyle = hair; ctx.fill();
    // shoulders + garment
    ctx.beginPath();
    ctx.moveTo(X(cx - 0.5), H); ctx.bezierCurveTo(X(cx - 0.42), Y(0.84), X(cx - 0.26), Y(0.79), X(cx - 0.09), Y(0.78));
    ctx.lineTo(X(cx + 0.09), Y(0.78)); ctx.bezierCurveTo(X(cx + 0.26), Y(0.79), X(cx + 0.42), Y(0.84), X(cx + 0.5), H); ctx.closePath();
    ctx.fillStyle = garment; ctx.fill();
    // neck
    const ng = ctx.createLinearGradient(0, Y(cy + 0.6 * ry), 0, Y(0.82));
    ng.addColorStop(0, shade(0.72)); ng.addColorStop(0.4, shade(0.9)); ng.addColorStop(1, shade(0.95));
    ctx.beginPath(); ctx.moveTo(X(cx - 0.42 * rx), Y(cy + 0.55 * ry));
    ctx.lineTo(X(cx - 0.47 * rx), Y(0.79)); ctx.quadraticCurveTo(X(cx), Y(0.83), X(cx + 0.47 * rx), Y(0.79));
    ctx.lineTo(X(cx + 0.42 * rx), Y(cy + 0.55 * ry)); ctx.closePath(); ctx.fillStyle = ng; ctx.fill();
    // face
    ctx.beginPath(); face.contour.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y)))); ctx.closePath();
    const fg = ctx.createRadialGradient(X(cx - 0.25 * rx), Y(cy - 0.3 * ry), rx * H * 0.1, X(cx), Y(cy), ry * H * 1.15);
    fg.addColorStop(0, shade(1.08)); fg.addColorStop(0.55, shade(1)); fg.addColorStop(1, shade(0.8));
    ctx.fillStyle = fg; ctx.fill();
    // hair (front fringe over the hairline)
    ctx.beginPath();
    const tl = face.contour[34], tr = face.contour[6];
    ctx.moveTo(X(tl.x) - 0.04 * rx * H, Y(tl.y));
    ctx.bezierCurveTo(X(cx - 0.9 * rx), Y(cy - 1.15 * ry), X(cx + 0.9 * rx), Y(cy - 1.15 * ry), X(tr.x) + 0.04 * rx * H, Y(tr.y));
    ctx.bezierCurveTo(X(cx + 0.55 * rx), Y(face.hairline - 0.06 * ry), X(cx + 0.25 * rx), Y(face.hairline + 0.03 * ry), X(cx - 0.1 * rx), Y(face.hairline));
    ctx.bezierCurveTo(X(cx - 0.45 * rx), Y(face.hairline - 0.02 * ry), X(cx - 0.8 * rx), Y(cy - 0.5 * ry), X(tl.x) - 0.04 * rx * H, Y(tl.y));
    ctx.fillStyle = hair; ctx.fill();
    // serene features: closed-eye arcs, soft brows, lips, nose shadow
    ctx.lineCap = "round"; ctx.strokeStyle = shade(0.55); ctx.lineWidth = Math.max(1, H * 0.003);
    for (const sx of [-1, 1]) {
      const ex = cx + sx * 0.4 * rx, ey = cy - 0.08 * ry;
      ctx.beginPath(); ctx.ellipse(X(ex), Y(ey), 0.14 * rx * H, 0.035 * ry * H, 0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    ctx.strokeStyle = shade(0.5); ctx.lineWidth = Math.max(1.2, H * 0.006);
    for (const br of [face.features.browL, face.features.browR]) { ctx.beginPath(); br.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y)))); ctx.stroke(); }
    ctx.strokeStyle = shade(0.72); ctx.lineWidth = Math.max(1, H * 0.0025);
    ctx.beginPath(); ctx.moveTo(X(cx + 0.03 * rx), Y(cy + 0.02 * ry)); ctx.quadraticCurveTo(X(cx + 0.09 * rx), Y(cy + 0.17 * ry), X(cx + 0.02 * rx), Y(cy + 0.22 * ry)); ctx.stroke();
    ctx.fillStyle = `rgb(${Math.round(r * 0.78 + 30)},${Math.round(g * 0.62)},${Math.round(b * 0.62)})`;
    ctx.beginPath(); ctx.ellipse(X(cx), Y(cy + 0.43 * ry), 0.3 * rx * H, 0.055 * ry * H, 0, 0, Math.PI * 2); ctx.fill();
  };
  function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  TM.hexToRgb = hexToRgb;

  /* ---------------- scan stage (canvas) ---------------- */
  /**
   * Draws a face source (synthetic mannequin or the user's own photo with real MediaPipe
   * landmarks) plus the analysis overlays. Everything is driven by `state`, so a direction can
   * choreograph it however it likes. Redraws only when asked (no idle loop).
   */
  class ScanStage {
    constructor(canvas, style = {}) {
      this.canvas = canvas; this.ctx = canvas.getContext("2d");
      this.style = Object.assign({ mesh: "rgba(236,217,168,0.9)", meshWidth: 0.7, node: "rgba(255,248,230,0.95)", nodeSize: 1.1, region: "rgba(236,217,168,0.28)", regionStroke: "rgba(255,240,200,0.95)", scan: "rgba(255,236,190,0.9)", dim: "rgba(20,16,12,0.45)", order: "scan", backdrop: null, garment: "#cbbfae", hair: "#2b221d" }, style);
      this.state = { mesh: 0, regions: 0, scan: null, dim: 0, yaw: 0, pitch: 0, nodes: 1, pulse: 0 };
      // The picture is painted once on a canvas underneath; each frame only redraws the overlay.
      this.bgCanvas = document.createElement("canvas");
      this.bgCanvas.setAttribute("aria-hidden", "true");
      this.bgCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      const parent = canvas.parentNode;
      if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
      parent.insertBefore(this.bgCanvas, canvas);
      canvas.style.position = "relative";
      this.resize(); this.bg = null;
      this._ro = new ResizeObserver(() => { this.resize(); this.prepare(); this.draw(); });
      this._ro.observe(canvas);
    }
    resize() {
      const r = this.canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      this.W = Math.max(1, r.width); this.H = Math.max(1, r.height); this.dpr = dpr;
      this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
      if (this.bgCanvas) {
        const c = this.canvas, b = this.bgCanvas.style;
        b.inset = "auto"; b.left = c.offsetLeft + "px"; b.top = c.offsetTop + "px"; b.width = c.offsetWidth + "px"; b.height = c.offsetHeight + "px";
      }
    }
    setSynthetic(face, skinHex) { this.src = { kind: "synthetic", face, skinHex }; this.prepare(); this.draw(); }
    setPhoto(img, lm) { this.src = { kind: "photo", img, lm }; this.prepare(); this.draw(); }
    /** Map source coordinates to canvas CSS pixels (cover-fit for photos). */
    map(p) {
      const s = this.src;
      if (s.kind === "synthetic") {
        const ox = (this.W - s.face.aspect * this.H) / 2, z = this.style.zoom || 1, fy = this.style.focusY ?? s.face.cy;
        const x = ox + p.x * this.H, y = p.y * this.H;
        return z === 1 ? { x, y } : { x: this.W / 2 + (x - this.W / 2) * z, y: this.H / 2 + (y - fy * this.H) * z };
      }
      const k = Math.max(this.W / s.img.naturalWidth, this.H / s.img.naturalHeight);
      const w = s.img.naturalWidth * k, h = s.img.naturalHeight * k;
      return { x: (this.W - w) / 2 + p.x * w, y: (this.H - h) / 2 + p.y * h };
    }
    geometry() { return this.src.kind === "synthetic" ? this.src.face : this.src.lm; }
    prepare() {
      if (!this.src) return;
      const off = this.bgCanvas;
      off.width = this.canvas.width; off.height = this.canvas.height;
      const c = off.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, off.width, off.height); c.scale(this.dpr, this.dpr);
      if (this.src.kind === "synthetic" && (this.style.zoom || 1) !== 1) {
        const z = this.style.zoom, fy = this.style.focusY ?? this.src.face.cy;
        if (this.style.backdrop) { c.fillStyle = this.style.backdrop; c.fillRect(0, 0, this.W, this.H); }
        c.translate(this.W / 2, this.H / 2); c.scale(z, z); c.translate(-this.W / 2, -fy * this.H);
      }
      if (this.src.kind === "synthetic") TM.paintMannequin(c, this.W, this.H, this.src.face, this.src.skinHex, { garment: this.style.garment, hair: this.style.hair, backdrop: this.style.backdrop });
      else { const { img } = this.src; const k = Math.max(this.W / img.naturalWidth, this.H / img.naturalHeight); c.drawImage(img, (this.W - img.naturalWidth * k) / 2, (this.H - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k); }
      this.bg = off;
      const g = this.geometry();
      // projected points (with optional head turn for the hero illustration)
      this._project();
      const key = (e) => {
        const a = g.points[e[0]], b = g.points[e[1]];
        if (this.style.order === "radial") { const c0 = g.centre || { x: g.cx, y: g.cy }; return Math.hypot((a.x + b.x) / 2 - c0.x, ((a.y + b.y) / 2 - c0.y) * 0.8); }
        return (a.y + b.y) / 2;
      };
      const keys = g.edges.map(key), lo = Math.min(...keys), hi = Math.max(...keys);
      this.edgeKey = keys.map((k) => (k - lo) / (hi - lo || 1));
      const ys = g.points.map((p) => p.y); this.yLo = Math.min(...ys); this.yHi = Math.max(...ys);
    }
    _project() {
      const g = this.geometry(), { yaw, pitch } = this.state;
      if (!yaw && !pitch) { this.P = g.points.map((p) => ({ ...this.map(p), z: p.z || 0 })); return; }
      const cx = g.cx, cy = g.cy, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      this.P = g.points.map((p) => {
        let x = p.x - cx, y = p.y - cy, z = p.z || 0;
        [x, z] = [x * cyw + z * syw, -x * syw + z * cyw];
        [y, z] = [y * cp - z * sp, y * sp + z * cp];
        return { ...this.map({ x: x + cx, y: y + cy }), z };
      });
    }
    set(partial) { Object.assign(this.state, partial); if ("yaw" in partial || "pitch" in partial) this._project(); this.draw(); }
    regionPolys() {
      const g = this.geometry(), R = g.regions;
      return Object.fromEntries(Object.entries(R).map(([k, poly]) => [k, poly.map((p) => this.map(p))]));
    }
    regionCentres() { return Object.fromEntries(Object.entries(this.regionPolys()).map(([k, p]) => [k, TM.centroid(p)])); }
    draw() {
      if (!this.src || !this.bg) return;
      const { ctx, W, H, style: st, state: s } = this, g = this.geometry(), P = this.P;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      const vis = s.hideBg ? "hidden" : "visible";
      if (this.bgCanvas.style.visibility !== vis) this.bgCanvas.style.visibility = vis;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (s.dim > 0) { ctx.fillStyle = st.dim; ctx.globalAlpha = s.dim; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      // mesh, batched into alpha buckets
      if (s.mesh > 0) {
        const band = 0.12, buckets = [[], [], [], []];
        g.edges.forEach((e, i) => {
          const k = this.edgeKey[i], a = clamp((s.mesh * (1 + band) - k) / band);
          if (a <= 0) return;
          let za = 1;
          if (s.yaw || s.pitch) za = clamp(0.25 + ((P[e[0]].z + P[e[1]].z) / 2) * 6);
          buckets[Math.min(3, Math.floor(a * za * 3.999))].push(e);
        });
        ctx.strokeStyle = st.mesh; ctx.lineWidth = st.meshWidth;
        buckets.forEach((list, bi) => {
          if (!list.length) return;
          ctx.globalAlpha = (bi + 1) / 4 * (s.meshAlpha ?? 1);
          ctx.beginPath();
          for (const [u, v] of list) { ctx.moveTo(P[u].x, P[u].y); ctx.lineTo(P[v].x, P[v].y); }
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
        if (s.nodes && st.nodeSize > 0) {
          ctx.fillStyle = st.node;
          const cut = this.yLo + (this.yHi - this.yLo) * s.mesh * 1.05;
          ctx.globalAlpha = s.nodes * (s.meshAlpha ?? 1);
          ctx.beginPath();
          g.points.forEach((p, i) => { if (st.order === "radial" || p.y <= cut) { ctx.moveTo(P[i].x + st.nodeSize, P[i].y); ctx.arc(P[i].x, P[i].y, st.nodeSize, 0, Math.PI * 2); } });
          ctx.fill(); ctx.globalAlpha = 1;
        }
      }
      // scan line
      if (s.scan !== null && s.scan !== undefined && s.scan > 0 && s.scan < 1) {
        const y = lerp(this.map({ x: 0, y: this.yLo }).y - 10, this.map({ x: 0, y: this.yHi }).y + 10, s.scan);
        const gr = ctx.createLinearGradient(0, y - 40, 0, y + 2);
        gr.addColorStop(0, "rgba(255,236,190,0)"); gr.addColorStop(1, st.scan);
        ctx.fillStyle = gr; ctx.globalAlpha = 0.35; ctx.fillRect(0, y - 40, W, 42); ctx.globalAlpha = 1;
        ctx.fillStyle = st.scan; ctx.fillRect(0, y, W, 1.2);
      }
      // regions
      if (s.regions > 0) {
        const polys = this.regionPolys();
        for (const poly of Object.values(polys)) {
          ctx.beginPath(); poly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
          ctx.globalAlpha = s.regions; ctx.fillStyle = st.region; ctx.fill();
          ctx.lineWidth = 1.4 + (s.pulse || 0) * 1.5; ctx.strokeStyle = st.regionStroke; ctx.setLineDash(st.regionDash || []); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.globalAlpha = 1;
      }
    }
    destroy() { this._ro.disconnect(); }
  }
  TM.ScanStage = ScanStage;

  /** Fly little colour drops from points in `container` to the centre of `target`. */
  TM.flyDrops = (container, from, target, colour, { n = 6, duration = 1000, stagger = 60, size = 9, arc = -60 } = {}) => {
    if (TM.reduced()) return Promise.resolve();
    const cr = container.getBoundingClientRect(), tr = target.getBoundingClientRect();
    const tx = tr.left - cr.left + tr.width / 2, ty = tr.top - cr.top + tr.height / 2;
    const jobs = [];
    for (let i = 0; i < n; i++) {
      const p = from[i % from.length];
      const x0 = p.x + (Math.random() - 0.5) * 16, y0 = p.y + (Math.random() - 0.5) * 12;
      const mx = (x0 + tx) / 2 + (Math.random() - 0.5) * 40, my = Math.min(y0, ty) + arc;
      const d = document.createElement("span");
      d.setAttribute("aria-hidden", "true");
      d.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;margin:-${size / 2}px 0 0 -${size / 2}px;border-radius:50%;background:${colour};box-shadow:0 0 0 1px rgba(255,255,255,.7),0 2px 8px rgba(0,0,0,.25);pointer-events:none;z-index:5;will-change:transform,opacity`;
      container.appendChild(d);
      const a = d.animate([
        { transform: `translate(${x0}px,${y0}px) scale(.2)`, opacity: 0 },
        { transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${mx}px,${my}px) scale(1.1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${tx}px,${ty}px) scale(.5)`, opacity: 0.2 },
      ], { duration, delay: i * stagger, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" });
      jobs.push(a.finished.then(() => d.remove()).catch(() => d.remove()));
    }
    return Promise.all(jobs);
  };

  /* ---------------- art helpers ---------------- */
  TM.gemSVG = (colour, size = 56, extra = "") => `
    <svg class="gem ${extra}" width="${size}" height="${size}" viewBox="0 0 56 56" aria-hidden="true">
      <polygon points="17,3 39,3 53,17 53,39 39,53 17,53 3,39 3,17" fill="${colour}"/>
      <polygon points="21,12 35,12 44,21 44,35 35,44 21,44 12,35 12,21" fill="#fff" opacity=".16"/>
      <path d="M17 3 21 12M39 3 35 12M53 17 44 21M53 39 44 35M39 53 35 44M17 53 21 44M3 39 12 35M3 17 12 21" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>
      <polygon points="17,3 39,3 35,12 21,12" fill="#fff" opacity=".28"/>
      <polygon points="3,39 12,35 21,44 17,53" fill="#000" opacity=".14"/>
      <polygon class="glint" points="22,14 30,14 26,22" fill="#fff" opacity=".0"/>
    </svg>`;
  TM.metalEl = (m, size = 48) => {
    const d = document.createElement("span");
    d.className = "metal"; d.style.width = d.style.height = size + "px"; d.style.background = m.grad;
    d.setAttribute("aria-hidden", "true");
    return d;
  };
  /** Confidence ring: returns {el, set(v 0..1)}. */
  TM.ring = (size = 132, stroke = 3) => {
    const r = (size - stroke * 2) / 2 - 6, C = 2 * Math.PI * r;
    const wrap = document.createElement("div");
    wrap.className = "conf-ring"; wrap.style.cssText = `position:relative;width:${size}px;height:${size}px`;
    wrap.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="transform:rotate(-90deg)">
      <defs><linearGradient id="rg${size}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="var(--tm-gold-a)"/><stop offset=".5" stop-color="var(--tm-gold-b)"/><stop offset="1" stop-color="var(--tm-accent)"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--tm-line)" stroke-width="${stroke}"/>
      <circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#rg${size})" stroke-width="${stroke + 1}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/>
    </svg>`;
    const arc = wrap.querySelector(".arc");
    return { el: wrap, set: (v) => arc.setAttribute("stroke-dashoffset", String(C * (1 - clamp(v)))) };
  };

  /* ---------------- quiz: "Refine your result" with visual answers ---------------- */
  const veinArt = (skin, cols, unsure) => unsure ? unsureArt() : `
    <svg viewBox="0 0 120 90" aria-hidden="true"><defs><linearGradient id="arm${cols.join("").replace(/#/g, "")}" x1="0" x2="1"><stop offset="0" stop-color="${skin}"/><stop offset="1" stop-color="${skin}" stop-opacity=".88"/></linearGradient></defs>
      <path d="M-5 70 C30 52 70 46 125 30 L125 72 C80 84 40 90 -5 96Z" fill="url(#arm${cols.join("").replace(/#/g, "")})"/>
      <path d="M-5 70 C30 52 70 46 125 30" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="2"/>
      ${cols.map((c, i) => `<path d="M${4 + i * 6} ${82 - i * 2} C40 ${70 - i * 6} 72 ${64 - i * 8} 122 ${48 - i * 4}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>`).join("")}
    </svg>`;
  const unsureArt = () => `<svg viewBox="0 0 120 90" aria-hidden="true"><circle cx="60" cy="45" r="28" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 5"/><text x="60" y="57" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="34" fill="currentColor" fill-opacity=".55">?</text></svg>`;
  const castArt = (lab, da, db, unsure) => {
    if (unsure) return unsureArt();
    const tinted = TM.labToHex(TM.shiftLab(lab, da, db, 2)), base = TM.labToHex(lab);
    return `<svg viewBox="0 0 120 90" aria-hidden="true"><defs><radialGradient id="c${da}${db}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <circle cx="60" cy="45" r="32" fill="${tinted}"/><circle cx="60" cy="45" r="32" fill="url(#c${da}${db})"/>
      <circle cx="92" cy="70" r="11" fill="${base}" stroke="var(--tm-surface)" stroke-width="3"/></svg>`;
  };
  const metalArt = (skin, metals, unsure) => unsure ? unsureArt() : `
    <svg viewBox="0 0 120 90" aria-hidden="true"><circle cx="${metals.length > 1 ? 60 : 52}" cy="45" r="27" fill="${skin}"/>
      ${metals.map((m, i) => `<defs><linearGradient id="mg${m.id}${i}" x1="0" x2="1" y1="0" y2="1">${m.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient></defs>
      <circle cx="${metals.length > 1 ? 34 + i * 52 : 80}" cy="${metals.length > 1 ? 68 : 58}" r="${metals.length > 1 ? 15 : 19}" fill="none" stroke="url(#mg${m.id}${i})" stroke-width="6"/>`).join("")}
    </svg>`;
  const GOLD = { id: "g", stops: [[0, "#8f6a2a"], [0.4, "#d9b45e"], [0.5, "#f6e7b8"], [0.65, "#c99b45"], [1, "#7d5a22"]] };
  const SILV = { id: "s", stops: [[0, "#7d7f82"], [0.4, "#cfd1d3"], [0.52, "#ffffff"], [0.7, "#b6b8bb"], [1, "#6e7073"]] };
  const fabricArt = (skin, fabrics, unsure) => unsure ? unsureArt() : `
    <svg viewBox="0 0 120 90" aria-hidden="true">
      ${fabrics.map((c, i) => `<g transform="translate(${fabrics.length > 1 ? 14 + i * 34 : 28},14)"><path d="M0 0h${fabrics.length > 1 ? 34 : 50}v62H0z" fill="${c}" stroke="rgba(0,0,0,.12)"/><path d="M${fabrics.length > 1 ? 34 : 50} 0l-10 14v48" fill="none" stroke="rgba(0,0,0,.08)"/></g>`).join("")}
      <circle cx="${fabrics.length > 1 ? 96 : 92}" cy="58" r="17" fill="${skin}" stroke="var(--tm-surface)" stroke-width="3"/></svg>`;
  TM.quizQuestions = (lab) => {
    const skin = TM.labToHex(lab);
    return [
      { id: "veins", prompt: "Look at the veins on the inside of your wrist. They look…", options: [
        { v: -1, label: "Blue or purple", art: veinArt(skin, ["#4f5fae", "#7a58a8"]) },
        { v: 1, label: "Green or olive", art: veinArt(skin, ["#5f7f45", "#7d8640"]) },
        { v: 0, label: "A mix of both", art: veinArt(skin, ["#4f5fae", "#6a8048"]) },
        { v: null, label: "Not sure / doesn’t apply", art: unsureArt() } ] },
      { id: "daylight", prompt: "In daylight, does your skin look more…", options: [
        { v: -1, label: "Pink or rosy", art: castArt(lab, 7, -3) },
        { v: 1, label: "Golden or peachy", art: castArt(lab, 1, 8) },
        { v: 0, label: "Neither", art: castArt(lab, 0, 0) },
        { v: null, label: "Not sure / doesn’t apply", art: unsureArt() } ] },
      { id: "metal", prompt: "Which looks better next to your face?", options: [
        { v: -1, label: "Silver", art: metalArt(skin, [SILV]) },
        { v: 1, label: "Gold", art: metalArt(skin, [GOLD]) },
        { v: 0, label: "Both", art: metalArt(skin, [GOLD, SILV]) },
        { v: null, label: "Not sure / doesn’t apply", art: unsureArt() } ] },
      { id: "white", prompt: "Which suits you better: pure white or off-white clothing?", options: [
        { v: -1, label: "Pure white", art: fabricArt(skin, ["#ffffff"]) },
        { v: 1, label: "Off-white or cream", art: fabricArt(skin, ["#f1e6cc"]) },
        { v: 0, label: "Both", art: fabricArt(skin, ["#ffffff", "#f1e6cc"]) },
        { v: null, label: "Not sure / doesn’t apply", art: unsureArt() } ] },
    ];
  };
  /**
   * Builds the one-question-per-screen visual quiz inside `host`.
   * Pointer taps advance automatically after a short beat; keyboard users change answers with
   * the arrow keys (native radios) and press Next, so arrows never jump to the next question.
   */
  TM.buildQuiz = (host, { lab, onChange, onDone, cardClass = "", enter = "rise" }) => {
    const Q = TM.quizQuestions(lab);
    const answers = [undefined, undefined, undefined, undefined];
    let idx = 0, pointer = false, advTimer = 0;
    host.innerHTML = `<div class="quiz-stage" aria-live="off"></div>
      <div class="quiz-nav"><button type="button" class="btn quiz-back">Back</button><button type="button" class="btn btn-primary quiz-next">Next <span class="arrow" aria-hidden="true">→</span></button></div>`;
    const stage = host.querySelector(".quiz-stage"), back = host.querySelector(".quiz-back"), next = host.querySelector(".quiz-next");
    host.addEventListener("pointerdown", () => { pointer = true; });
    host.addEventListener("keydown", () => { pointer = false; });
    const render = (dir = 1) => {
      const q = Q[idx];
      const fs = document.createElement("fieldset");
      fs.className = "quiz-q";
      fs.innerHTML = `<legend><span class="eyebrow">Question ${idx + 1} of 4</span><span class="quiz-prompt">${q.prompt}</span></legend>
        <div class="quiz-cards">${q.options.map((o, i) => `
          <label class="quiz-card ${cardClass}" data-sheen style="--i:${i}">
            <input type="radio" name="q-${q.id}" value="${i}" ${answers[idx] !== undefined && q.options[i].v === answers[idx] ? "checked" : ""}>
            <span class="quiz-art">${o.art}</span>
            <span class="quiz-label">${o.label}</span>
            <svg class="quiz-check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>
          </label>`).join("")}</div>`;
      const old = stage.firstElementChild;
      stage.appendChild(fs);
      if (old) {
        if (TM.reduced()) old.remove();
        else {
          old.style.position = "absolute"; old.style.inset = "0 0 auto 0";
          old.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-24 * dir}px)` }], { duration: 260, easing: "ease-in", fill: "forwards" }).finished.then(() => old.remove());
          fs.animate([{ opacity: 0, transform: `translateX(${32 * dir}px)` }, { opacity: 1, transform: "none" }], { duration: 420, delay: 80, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
        }
      }
      fs.querySelectorAll("input").forEach((inp) => inp.addEventListener("change", () => {
        answers[idx] = q.options[+inp.value].v;
        next.disabled = false;
        onChange && onChange(idx, answers.slice());
        clearTimeout(advTimer);
        if (pointer) advTimer = setTimeout(() => go(1), TM.reduced() ? 250 : 520);
      }));
      back.disabled = idx === 0;
      next.disabled = answers[idx] === undefined;
      next.innerHTML = idx === 3 ? `See my result <span class="arrow" aria-hidden="true">→</span>` : `Next <span class="arrow" aria-hidden="true">→</span>`;
      const focusTarget = fs.querySelector("input:checked") || fs.querySelector("input");
      if (host.dataset.started) focusTarget.focus({ preventScroll: true });
      onChange && onChange(idx, answers.slice(), true);
    };
    const go = (d) => {
      clearTimeout(advTimer);
      if (d > 0 && answers[idx] === undefined) return;
      if (d > 0 && idx === 3) { onDone && onDone(answers.map((a) => (a === undefined ? null : a))); return; }
      idx = clamp(idx + d, 0, 3); host.dataset.started = "1"; render(d);
    };
    back.addEventListener("click", () => go(-1));
    next.addEventListener("click", () => go(1));
    render();
    return { reset: () => { answers.fill(undefined); idx = 0; delete host.dataset.started; stage.innerHTML = ""; render(); }, answers };
  };

  /* ---------------- real photo (optional; MediaPipe loaded by photo-landmarks.js) ---------------- */
  /** Median Lab of each region polygon (source coords normalised 0..1 of the image). */
  TM.sampleRegions = (img, regions) => {
    const maxSide = 900, k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const out = {};
    for (const [name, polyN] of Object.entries(regions)) {
      const poly = polyN.map((p) => ({ x: p.x * w, y: p.y * h }));
      const xs = poly.map((p) => p.x), ys = poly.map((p) => p.y);
      const labs = [];
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(h, Math.max(...ys)); y += 1)
        for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(w, Math.max(...xs)); x += 1) {
          if (!TM.pointInPoly(x + 0.5, y + 0.5, poly)) continue;
          const i = (y * w + x) * 4; labs.push(TM.srgbToLab(data[i], data[i + 1], data[i + 2]));
        }
      labs.sort((a, b) => a.L - b.L);
      const trimmed = labs.slice(Math.floor(labs.length * 0.1), Math.ceil(labs.length * 0.9));
      const med = (key) => { const v = trimmed.map((l) => l[key]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)] ?? 0; };
      out[name] = { L: med("L"), a: med("a"), b: med("b"), n: trimmed.length };
    }
    const wts = { rightCheek: 0.4, leftCheek: 0.4, forehead: 0.2 };
    const overall = ["L", "a", "b"].reduce((o, key) => { o[key] = Object.entries(out).reduce((s, [n, v]) => s + v[key] * wts[n], 0); return o; }, {});
    return { regions: out, overall };
  };
  /** Prototype stand-in for the synthetic face's region colours (used for the drops). */
  TM.syntheticSamples = (lab) => ({
    regions: { rightCheek: TM.shiftLab(lab, 1.2, 0.4, -1.5), leftCheek: TM.shiftLab(lab, 0.8, 0.2, -2.5), forehead: TM.shiftLab(lab, -0.4, 0.6, 1.8) },
    overall: lab,
  });

  /* ---------------- chrome, reveal, sheen ---------------- */
  TM.SCREENS = [["landing", "Landing"], ["analysis", "Analysis"], ["refine", "Refine"], ["results", "Results"]];
  TM.initChrome = ({ name, letter }) => {
    const saved = localStorage.getItem("tm-proto-theme");
    if (saved) root.dataset.theme = saved;
    else if (matchMedia("(prefers-color-scheme: dark)").matches) root.dataset.theme = "dark";
    const bar = document.createElement("header");
    bar.className = "proto-bar";
    bar.innerHTML = `
      <a class="brand" href="index.html" title="All directions">
        <svg width="30" height="20" viewBox="0 0 30 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="var(--tm-ink)" stroke-width="1.6"/><circle cx="19" cy="10" r="7.5" fill="none" stroke="var(--tm-gold-a)" stroke-width="1.6"/></svg>
        ToneMatch <small>${letter} · ${name}</small></a>
      <nav class="proto-tabs" aria-label="Prototype screens">${TM.SCREENS.map(([id, label]) => `<a href="#${id}" data-screen="${id}">${label}</a>`).join("")}</nav>
      <div class="proto-tools">
        <button type="button" data-tool="theme" aria-pressed="${root.dataset.theme === "dark"}">Dark</button>
        <button type="button" data-tool="rm" aria-pressed="false" title="Simulate prefers-reduced-motion">Reduced motion</button>
        <button type="button" data-tool="replay">Replay</button>
      </div>`;
    document.body.prepend(bar);
    const tool = (t) => bar.querySelector(`[data-tool="${t}"]`);
    tool("theme").addEventListener("click", (e) => {
      const dark = root.dataset.theme !== "dark";
      root.dataset.theme = dark ? "dark" : "light"; localStorage.setItem("tm-proto-theme", root.dataset.theme);
      e.currentTarget.setAttribute("aria-pressed", String(dark));
      window.dispatchEvent(new CustomEvent("tm:theme"));
    });
    if (TM.reduced()) tool("rm").setAttribute("aria-pressed", "true");
    tool("rm").addEventListener("click", (e) => {
      const on = !root.classList.contains("force-rm");
      root.classList.toggle("force-rm", on); e.currentTarget.setAttribute("aria-pressed", String(on));
    });
    tool("replay").addEventListener("click", () => show(current, true));
    let current = null;
    const show = (id, replay) => {
      if (!TM.SCREENS.some(([s]) => s === id)) id = "landing";
      if (id === current && !replay) return;
      const prev = current; current = id;
      document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === "screen-" + id));
      bar.querySelectorAll("[data-screen]").forEach((a) => (a.dataset.screen === id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      if (!replay || prev !== id) window.scrollTo({ top: 0, behavior: "instant" });
      window.dispatchEvent(new CustomEvent("tm:screen", { detail: { id, replay: !!replay } }));
      requestAnimationFrame(() => TM.initReveal(document.getElementById("screen-" + id)));
    };
    TM.go = (id) => { if (location.hash === "#" + id) show(id, true); else location.hash = id; };
    window.addEventListener("hashchange", () => show(location.hash.slice(1)));
    TM.currentScreen = () => current;
    requestAnimationFrame(() => show(location.hash.slice(1) || "landing"));
  };
  /** Hide only elements that are below the fold right now, then fade them in on entry. */
  TM.initReveal = (scope) => {
    if (!scope || TM.reduced()) return;
    const els = scope.querySelectorAll("[data-reveal]:not(.reveal-in)");
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, d = +(el.dataset.revealDelay || 0);
      setTimeout(() => { el.classList.add("reveal-in"); el.classList.remove("reveal-pre"); }, d);
      io.unobserve(el);
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { if (el.getBoundingClientRect().top > innerHeight * 0.95) { el.classList.add("reveal-pre"); io.observe(el); } });
  };
  // Pointer-tracked light for buttons, metals and anything with [data-sheen].
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest && e.target.closest(".btn, .metal, [data-sheen]");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
    el.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
  }, { passive: true });
  /** Calls cb(progress 0..1) as `el` scrolls through the viewport (rAF-throttled). */
  TM.onScroll = (el, cb) => {
    let raf = 0;
    const run = () => { raf = 0; const r = el.getBoundingClientRect(); const total = r.height - innerHeight; cb(clamp(total > 0 ? -r.top / total : r.top < 0 ? 1 : 0), r); };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); run();
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
  };
  /* ---------------- analysis choreography (shared by all directions) ---------------- */
  TM.STEPS = ["Preparing your photo", "Finding your face", "Checking the photo", "Sampling cheeks and forehead", "Reading undertone and depth"];
  /**
   * Runs the visible scan. In the app each step would start when the worker reports that stage
   * (preparing → finding-face → checking → sampling), with these durations as *minimums* so the
   * choreography never delays a result by more than ~2.5 s, and "Skip" jumps to the end.
   */
  TM.runAnalysis = async (o) => {
    const token = (o.token = o.token || { cancelled: false });
    const sp = o.speed || 1, st = o.stage;
    const samples = TM.state.samples || TM.syntheticSamples(TM.state.skinLab);
    const result = TM.computeResult({ skinLab: samples.overall, photoConf: TM.state.photoConf, calibrated: TM.state.calibrated });
    const step = (i) => { o.setStep(i, TM.STEPS[i]); };
    st.set({ mesh: 0, regions: 0, dim: 0, scan: null, pulse: 0 });
    o.reset && o.reset();
    step(0);
    await TM.tween(500 * sp, (t) => st.set({ dim: (o.dimTo ?? 0.18) * t }), TM.ease.out, token);
    step(1);
    await TM.tween(1500 * sp, (t) => st.set({ mesh: t, scan: token.cancelled ? null : t }), TM.ease.inOut, token);
    st.set({ scan: null });
    step(2);
    if (o.onCheck) await o.onCheck(token); else await TM.wait(token.cancelled ? 0 : 600 * sp);
    step(3);
    await TM.tween(500 * sp, (t) => st.set({ regions: t, meshAlpha: 1 - 0.55 * t }), TM.ease.out, token);
    const cr = o.container.getBoundingClientRect(), kr = st.canvas.getBoundingClientRect();
    const shift = (p) => ({ x: p.x + kr.left - cr.left, y: p.y + kr.top - cr.top });
    const centres = Object.fromEntries(Object.entries(st.regionCentres()).map(([k, p]) => [k, shift(p)]));
    const polys = Object.fromEntries(Object.entries(st.regionPolys()).map(([k, p]) => [k, p.map(shift)]));
    const flights = Object.entries(o.swatches || {}).map(([name, el], i) => {
      if (name === "overall") return null;
      const colour = TM.labToHex(samples.regions[name]);
      const from = polys[name];
      const land = () => { el.style.setProperty("--c", colour); el.classList.add("filled"); };
      if (token.cancelled || TM.reduced()) { land(); return null; }
      return TM.wait(i * 140).then(() => TM.flyDrops(o.container, from.concat([centres[name]]), el, colour, { n: 7, duration: 950 * sp })).then(land);
    });
    await Promise.all(flights);
    if (o.swatches && o.swatches.overall) { o.swatches.overall.style.setProperty("--c", result.skinHex); o.swatches.overall.classList.add("filled"); }
    step(4);
    if (o.onReadings) await o.onReadings(result, token);
    o.setStep(5, "Done");
    o.onDone && o.onDone(result);
    return result;
  };
  /** Wires a file input to the optional real-photo path (photo stays in this tab). */
  TM.bindPhoto = ({ input, remove, status, onReady, onCleared }) => {
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!window.TMPhoto) { status.textContent = "The photo helper is still loading. Try again in a moment."; return; }
      status.textContent = "Reading your photo. It stays in this tab.";
      try {
        const out = await window.TMPhoto.analyse(file, (m) => (status.textContent = m + "…"));
        if (out.error) { status.textContent = out.error === "NO_FACE" ? "No face found. Try a closer, front-facing photo." : "More than one face. Use a photo with only you in it."; return; }
        TM.state.samples = out.samples; TM.state.skinLab = out.samples.overall; TM.state.usedPhoto = true;
        status.textContent = "Your photo is ready. It never left this tab.";
        remove.hidden = false;
        onReady(out);
      } catch (e) {
        console.error(e);
        status.textContent = "Couldn’t load MediaPipe from the CDN (offline, or the browser blocks module imports from a file). Serve the folder with “npx serve” and try again; the illustration still works.";
      } finally { input.value = ""; }
    });
    remove.addEventListener("click", () => {
      window.TMPhoto && window.TMPhoto.release();
      TM.state.samples = null; TM.state.usedPhoto = false; TM.state.skinLab = TM.skinLab(0.42, 0.35);
      remove.hidden = true; status.textContent = "Your photo was removed from this page.";
      onCleared();
    });
  };

  /** Small shared state between screens (the "analysis result" lives in memory, as in the app). */
  TM.state = { skinLab: TM.skinLab(0.42, 0.35), photoConf: 0.72, calibrated: false,
    // Demo answers so jumping straight to Results shows a confident result; the quiz overwrites them.
    answers: [1, 1, 0, 1], usedPhoto: false, samples: null };
  TM.faceGeometry = () => (TM._face = TM._face || TM.syntheticFace(7));
  /** Shared quiz/results CSS-agnostic helpers. */
  TM.tierName = { best: "Best for you", good: "Also good", care: "Use with care" };
})();
