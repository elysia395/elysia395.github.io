/* =========================================================================
 * 7e. ENVIRONMENT OVERHAUL · Biome-True Flora, Eroded Valley Backdrop,
 *     Hillside Studios, Layered City Skyline & Steel Highway Gantries
 *     Modules:
 *       1) FoliageTextures      —— Neutral-rich leaf/bark/ground/conifer/sedge textures
 *       2) RoadsideTerrain      —— Micro-relief terrain + biome-tinted 3-layer splat + gutter
 *       3) ProceduralTreeSystem —— Branching trunks + curved 2×1 cards + per-Z biome + frost
 *       4) InstancedGrassSystem —— Biome-tinted Z-wrap grass + sedge + bushes + rocks + leaves
 *       5) DistantForestBelt    —— 1-call soft organic layered conifer silhouettes (no pyramids!)
 *       6) ArchitectureBackdrop —— Hillside studios + glittering city skyline + 5 truss gantries
 * ========================================================================= */
const ENV_CONFIG = {
  windSpeed: 1.0,
  windDir: [0.92, 0.38],
  grassCount: 22000,
  grassFade: [62, 98],
  grassWindow: [14, 112],
  treeDensity: 0.92,
  crownDensity: 1.0,
  sssStrength: 0.85,
  lod: { cardStart: 82, cardEnd: 205 },
  leafLitter: 1350,
  shadow: { mapSize: 2048, extent: 34 },
  overrides: { textures: {}, treeTemplates: {} }
};

const envClamp = (v, a, b) => Math.min(b, Math.max(a, v));
function envRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function envMixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}
function envHexA(hex, a) {
  const p = parseInt(hex.slice(1), 16);
  return `rgba(${(p >> 16) & 255},${(p >> 8) & 255},${p & 255},${a})`;
}
function envCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return { c, g: c.getContext('2d', { willReadFrequently: true }) };
}
function envTex(canvas, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = Math.min(aniso, MAX_ANISO);
  t.needsUpdate = true;
  return t;
}

/* Curated natural foliage palettes keyed per STATIONS[0..11] (fixes repeating autumn trees!) */
const BIOME_FLORA = [
  ['#2a6b3e', '#4c8e45', '#1d4d34'], // 0 genesis (Aug summer lush emerald)
  ['#2f7e4d', '#58aa68', '#266146'], // 1 liquid-glass (crisp sunlit green)
  ['#2c5856', '#56787e', '#384664'], // 2 forge-week (violet twilight sage)
  ['#1b5c58', '#3c968d', '#19454e'], // 3 webwallgl-101 (blue-green aurora conifer!)
  ['#a8321e', '#dc6a28', '#e6a032'], // 4 sprint-154 (blazing crimson/amber maple!)
  ['#c48e24', '#e8c448', '#b86820'], // 5 sidebar-i18n (golden ginkgo highway!)
  ['#d87ca0', '#f4b4ca', '#a84e7e'], // 6 extensions-models (sakura blossom pink/magenta!)
  ['#9a4a24', '#d28438', '#783c24'], // 7 eight-pack (copper & rust gorge!)
  ['#36526c', '#6a8ba8', '#c8dce8'], // 8 trendshift-ninepack (frosted slate blue + first snow)
  ['#1f4852', '#3a7a82', '#b8d8de'], // 9 workshop-harbor (boreal coastal spruce + frost)
  ['#1c584c', '#469e86', '#b8e8dc'], // 10 emerald-turbo (emerald glacier conifers)
  ['#22304c', '#48587e', '#d6c89a']  // 11 arch10k (midnight frost spruce + gold shimmer)
];
function sampleBiomeFlora(z, jitter, out) {
  const p = envClamp(z / SEG, 0, MAX_POS);
  const i0 = Math.floor(p), i1 = Math.min(MAX_POS, i0 + 1), f = p - i0;
  const pickSlot = (idx, j) => {
    const arr = BIOME_FLORA[idx];
    if (j < 0.44) return arr[0];
    if (j < 0.82) return arr[1];
    return arr[2];
  };
  const c0 = new THREE.Color(pickSlot(i0, jitter));
  const c1 = new THREE.Color(pickSlot(i1, jitter));
  out.copy(c0).lerp(c1, f);
  out.offsetHSL((jitter - 0.5) * 0.03, (jitter - 0.5) * 0.08, (jitter - 0.5) * 0.08);
  return out;
}

/* ─────────────────────────────────────────────────────────────────────────
 * 模块 1 · FoliageTextures —— High-Value Neutral Botanical Leaf Maps
 *          (allows per-instance biome coloring from emerald to sakura to frost!)
 * ───────────────────────────────────────────────────────────────────────── */
const FoliageTextures = (() => {
  const S = 512;

  function drawMapleLeaf(g, cx, cy, size, rot, col, R) {
    const edge = [
      [0, 1.0], [0.14, 0.60], [0.42, 0.74], [0.32, 0.40], [0.82, 0.52], [0.58, 0.22], [1.0, 0.12],
      [0.64, -0.04], [0.78, -0.34], [0.38, -0.18], [0.22, -0.24], [0.16, -0.56], [0.06, -0.40], [0, -0.78],
      [-0.06, -0.40], [-0.16, -0.56], [-0.22, -0.24], [-0.38, -0.18], [-0.78, -0.34], [-0.64, -0.04], [-1.0, 0.12],
      [-0.58, 0.22], [-0.82, 0.52], [-0.32, 0.40], [-0.42, 0.74], [-0.14, 0.60]
    ];
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(size / 2.05, size / 2.05);
    g.beginPath();
    for (let i = 0; i < edge.length; i++) {
      const x = edge[i][0] + (R() - 0.5) * 0.04, y = -edge[i][1] + (R() - 0.5) * 0.04;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    const gr = g.createLinearGradient(0, 0.7, 0, -0.8);
    gr.addColorStop(0, envMixHex(col, '#3d3d42', 0.42));
    gr.addColorStop(0.55, col);
    gr.addColorStop(1, envMixHex(col, '#ffffff', 0.35));
    g.fillStyle = gr; g.fill();
    g.lineWidth = 0.022; g.strokeStyle = envMixHex(col, '#26282e', 0.45); g.stroke();
    g.strokeStyle = envMixHex(col, '#26282e', 0.26); g.lineWidth = 0.016;
    g.beginPath(); g.moveTo(0, 0.55); g.lineTo(0, -0.62); g.stroke();
    g.restore();
  }

  function drawOvateLeaf(g, cx, cy, size, rot, col, R, narrow = 1.0) {
    const len = size * 0.62, wid = size * 0.31 * narrow;
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.beginPath();
    const N = 18, pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const w = Math.sin(Math.pow(t, 0.8) * Math.PI) * wid * (1 + 0.14 * Math.sin(t * Math.PI * 8 + R() * 1.4));
      pts.push([w, -len * (t - 0.16)]);
    }
    for (let i = N; i >= 0; i--) pts.push([-pts[i][0] * 0.93, pts[i][1]]);
    pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.closePath();
    const gr = g.createLinearGradient(0, len * 0.8, 0, -len * 0.9);
    gr.addColorStop(0, envMixHex(col, '#36383d', 0.42));
    gr.addColorStop(0.58, col);
    gr.addColorStop(1, envMixHex(col, '#ffffff', 0.36));
    g.fillStyle = gr; g.fill();
    g.strokeStyle = envMixHex(col, '#25262b', 0.42); g.lineWidth = 1.4; g.stroke();
    g.strokeStyle = envMixHex(col, '#25262b', 0.28); g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(0, len * 0.72); g.lineTo(0, -len * 0.76); g.stroke();
    g.restore();
  }

  function drawNeedleSpray(g, cx, cy, ang, len, palette, R) {
    g.save(); g.translate(cx, cy); g.rotate(ang);
    g.strokeStyle = '#3b3732'; g.lineWidth = 2.1;
    g.beginPath(); g.moveTo(-len * 0.25, 0); g.lineTo(len * 0.5, 0); g.stroke();
    const needles = 36 + Math.floor(R() * 16);
    for (let i = 0; i < needles; i++) {
      const bx = -len * 0.18 + R() * len * 0.74;
      const side = R() < 0.5 ? -1 : 1;
      const a = side * (0.42 + R() * 0.85);
      const nl = len * (0.36 + R() * 0.44);
      g.strokeStyle = palette[Math.floor(R() * palette.length)];
      g.lineWidth = 1.6 + R() * 1.4;
      g.beginPath(); g.moveTo(bx, (R() - 0.5) * 3.2); g.lineTo(bx + Math.cos(a) * nl, Math.sin(a) * nl); g.stroke();
    }
    g.restore();
  }

  function bezierPoint(tw, t) {
    const u = 1 - t;
    return {
      x: u * u * u * tw.bx + 3 * u * u * t * tw.c1x + 3 * u * t * t * tw.c2x + t * t * t * tw.ex,
      y: u * u * u * tw.by + 3 * u * u * t * tw.c1y + 3 * u * t * t * tw.c2y + t * t * t * tw.ey
    };
  }
  function bezierTangent(tw, t) {
    const u = 1 - t;
    return {
      x: 3 * u * u * (tw.c1x - tw.bx) + 6 * u * t * (tw.c2x - tw.c1x) + 3 * t * t * (tw.ex - tw.c2x),
      y: 3 * u * u * (tw.c1y - tw.by) + 6 * u * t * (tw.c2y - tw.c1y) + 3 * t * t * (tw.ey - tw.c2y)
    };
  }

  function makeLeafCluster(kind, seed, palette) {
    const R = envRng(seed);
    const { c: mc, g } = envCanvas(S, S);
    g.clearRect(0, 0, S, S);
    g.lineCap = 'round'; g.lineJoin = 'round';

    const twigs = [];
    const twigCount = kind === 'pine' ? 4 : 3;
    for (let k = 0; k < twigCount; k++) {
      const bx = S * (0.34 + k * 0.16 + (R() - 0.5) * 0.08), by = S * 0.99;
      const ex = S * (0.16 + k * 0.32 + (R() - 0.5) * 0.16), ey = S * (0.08 + R() * 0.18);
      const c1x = bx + (ex - bx) * (0.18 + R() * 0.25) + (R() - 0.5) * S * 0.2, c1y = S * (0.58 + R() * 0.22);
      const c2x = bx + (ex - bx) * (0.62 + R() * 0.25) + (R() - 0.5) * S * 0.16, c2y = S * (0.28 + R() * 0.22);
      const sub = { sx: (c2x + ex) * 0.5 + (R() - 0.5) * 90, sy: (c2y + ey) * 0.5 - 24, ex: ex + (R() - 0.5) * 96, ey: ey - 36 };
      twigs.push({ bx, by, c1x, c1y, c2x, c2y, ex, ey, sub });
    }
    for (const pass of [0, 1]) {
      for (const tw of twigs) {
        g.strokeStyle = pass ? '#544a42' : '#2f2924';
        g.lineWidth = (pass ? 5.2 : 8.0) * (S / 512);
        g.beginPath(); g.moveTo(tw.bx, tw.by); g.bezierCurveTo(tw.c1x, tw.c1y, tw.c2x, tw.c2y, tw.ex, tw.ey); g.stroke();
        g.lineWidth = (pass ? 3.0 : 5.0) * (S / 512);
        g.beginPath(); g.moveTo(tw.c2x, tw.c2y); g.quadraticCurveTo(tw.sub.sx, tw.sub.sy, tw.sub.ex, tw.sub.ey); g.stroke();
      }
    }

    for (const tw of twigs) {
      const n = kind === 'pine' ? 10 : kind === 'birch' ? 17 : 15;
      for (let i = 0; i < n; i++) {
        const t = 0.10 + (i / (n - 1)) * 0.86;
        const p = bezierPoint(tw, t), tan = bezierTangent(tw, t);
        const ang = Math.atan2(tan.y, tan.x);
        for (const side of [-1, 1]) {
          if (kind !== 'pine' && R() < 0.10) continue;
          const la = ang + side * (0.55 + R() * 0.62) + (R() - 0.5) * 0.3;
          const dist = S * (0.035 + R() * 0.07);
          const cx = envClamp(p.x + Math.cos(la) * dist, 34, S - 34), cy = envClamp(p.y + Math.sin(la) * dist, 34, S - 34);
          const col = palette[Math.floor(R() * palette.length)];
          if (kind === 'pine') {
            drawNeedleSpray(g, cx, cy, la, S * (0.11 + R() * 0.07), palette, R);
          } else {
            const baseSize = kind === 'birch' ? 50 : kind === 'maple' ? 72 : 66;
            const size = baseSize * (0.72 + R() * 0.62) * (S / 512);
            if (kind === 'birch') drawOvateLeaf(g, cx, cy, size, la + (R() - 0.5) * 0.5, col, R, 0.82);
            else if (kind === 'maple') drawMapleLeaf(g, cx, cy, size, la + (R() - 0.5) * 0.45, col, R);
            else drawOvateLeaf(g, cx, cy, size, la + (R() - 0.5) * 0.5, col, R, 1.0);
          }
        }
      }
      const tips = [{ x: tw.ex, y: tw.ey, a: Math.atan2(tw.ey - tw.c2y, tw.ex - tw.c2x) }, { x: tw.sub.ex, y: tw.sub.ey, a: Math.atan2(tw.sub.ey - tw.sub.sy, tw.sub.ex - tw.sub.sx) }];
      for (const tip of tips) {
        if (kind === 'pine') drawNeedleSpray(g, envClamp(tip.x, 30, S - 30), envClamp(tip.y, 30, S - 30), tip.a, S * 0.16, palette, R);
        else {
          for (let j = 0; j < 2; j++) {
            const col = palette[Math.floor(R() * palette.length)];
            const x = envClamp(tip.x + (R() - 0.5) * 26, 32, S - 32), y = envClamp(tip.y + (R() - 0.5) * 26, 32, S - 32);
            const size = (kind === 'birch' ? 46 : 66) * (0.78 + R() * 0.42) * (S / 512);
            if (kind === 'maple') drawMapleLeaf(g, x, y, size, tip.a + (R() - 0.5) * 1.1, col, R);
            else drawOvateLeaf(g, x, y, size, tip.a + (R() - 0.5) * 1.1, col, R, kind === 'birch' ? 0.82 : 1);
          }
        }
      }
    }

    const fillerN = kind === 'pine' ? 14 : 22;
    for (let i = 0; i < fillerN; i++) {
      const a = R() * Math.PI * 2, rr = Math.pow(R(), 0.7) * S * 0.36;
      const cx = envClamp(S * 0.5 + Math.cos(a) * rr * 0.86, 44, S - 44);
      const cy = envClamp(S * 0.48 + Math.sin(a) * rr, 44, S - 52);
      const col = palette[Math.floor(R() * palette.length)];
      if (kind === 'pine') drawNeedleSpray(g, cx, cy, R() * 6.283, S * (0.12 + R() * 0.06), palette, R);
      else {
        const size = (kind === 'birch' ? 50 : kind === 'maple' ? 72 : 66) * (0.72 + R() * 0.55) * (S / 512);
        const rot = R() * 6.283;
        if (kind === 'birch') drawOvateLeaf(g, cx, cy, size, rot, col, R, 0.82);
        else if (kind === 'maple') drawMapleLeaf(g, cx, cy, size, rot, col, R);
        else drawOvateLeaf(g, cx, cy, size, rot, col, R, 1.0);
      }
    }

    const src = g.getImageData(0, 0, S, S).data;
    const { c: rc, g: rg } = envCanvas(S, S);
    const img = rg.createImageData(S, S), rd = img.data;
    for (let i = 0; i < S * S; i++) {
      const a = src[i * 4 + 3];
      const lum = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.5 + src[i * 4 + 2] * 0.2) / 255;
      const n = (((i * 2654435761) >>> 0) & 255) / 255;
      const v = a < 16 ? 255 : Math.round(envClamp(0.58 + (0.55 - lum) * 0.16 + n * 0.05, 0.42, 0.88) * 255);
      const k = i * 4; rd[k] = rd[k + 1] = rd[k + 2] = v; rd[k + 3] = 255;
    }
    rg.putImageData(img, 0, 0);
    return {
      map: envTex(mc, { srgb: true, repeat: false, aniso: 8 }),
      rough: envTex(rc, { srgb: false, repeat: false, aniso: 4 })
    };
  }

  /* Soft organic layered conifer silhouette card for distant alpine forests */
  function makeDistantConiferCard() {
    const R = envRng(4441);
    const { c, g } = envCanvas(256, 384);
    g.clearRect(0, 0, 256, 384);
    g.fillStyle = 'rgba(54,48,44,0.88)';
    g.fillRect(123, 128, 10, 256);
    const tiers = 13;
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const y = 34 + f * 268;
      const span = 16 + Math.pow(f, 0.86) * 86 + (R() - 0.5) * 28;
      const tufts = 10 + Math.floor(f * 16);
      for (let k = 0; k < tufts; k++) {
        const u = (k / Math.max(1, tufts - 1)) * 2 - 1;
        const px = 128 + u * span * (0.64 + R() * 0.46);
        const py = y + Math.abs(u) * (15 + R() * 18) + (R() - 0.5) * 18;
        const rad = 9 + R() * 15 * (0.65 + f * 0.45);
        const shade = Math.round(135 + (1 - f) * 52 + (R() - 0.5) * 40);
        const gr = g.createRadialGradient(px, py, rad * 0.15, px, py, rad * 1.15);
        gr.addColorStop(0, `rgba(${shade},${shade},${shade},0.88)`);
        gr.addColorStop(0.68, `rgba(${shade},${shade},${shade},0.62)`);
        gr.addColorStop(1, `rgba(${shade},${shade},${shade},0)`);
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(px, py, rad * (0.85 + R() * 0.55), rad * (0.52 + R() * 0.36), (u * 0.42) + (R() - 0.5) * 0.5, 0, Math.PI * 2);
        g.fill();
      }
    }
    return envTex(c, { srgb: true, repeat: false, aniso: 4 });
  }

  function makeBark(kind) {
    const R = envRng({ maple: 311, birch: 419, broadleaf: 523, pine: 631 }[kind] || 7);
    const { c: mc, g: mg } = envCanvas(S, S);
    const { c: bc, g: bg } = envCanvas(S, S);
    const B = S;
    const put = (ctx, x, y, fn) => { for (const ox of [-B, 0, B]) for (const oy of [-B, 0, B]) { const nx = x + ox, ny = y + oy; if (nx > -100 && nx < B + 100 && ny > -100 && ny < B + 100) fn(nx, ny); } };
    let base, dark, light, ridge;
    if (kind === 'birch') { base = '#d6cfbe'; dark = '#2b2723'; light = '#f2ecde'; ridge = '#514a42'; }
    else if (kind === 'pine') { base = '#5d4232'; dark = '#2b1c15'; light = '#8b684e'; ridge = '#a48265'; }
    else if (kind === 'maple') { base = '#534338'; dark = '#251c16'; light = '#7d6858'; ridge = '#927c6a'; }
    else { base = '#4e463e'; dark = '#231f1a'; light = '#797065'; ridge = '#8c8376'; }
    mg.fillStyle = base; mg.fillRect(0, 0, S, S);
    bg.fillStyle = '#8a8a8a'; bg.fillRect(0, 0, S, S);

    for (let i = 0; i < 800; i++) {
      const x = R() * B, y = R() * B, r = 6 + R() * 26;
      put(mg, x, y, (nx, ny) => { mg.fillStyle = envHexA(R() < 0.5 ? dark : light, 0.05 + R() * 0.06); mg.beginPath(); mg.ellipse(nx, ny, r * (0.5 + R() * 0.7), r * (0.4 + R() * 0.6), R() * 3, 0, 6.283); mg.fill(); });
      put(bg, x, y, (nx, ny) => { bg.fillStyle = envHexA(R() < 0.5 ? '#5a5a5a' : '#b0b0b0', 0.07); bg.beginPath(); bg.ellipse(nx, ny, r, r * 0.6, R() * 3, 0, 6.283); bg.fill(); });
    }
    if (kind === 'birch') {
      for (let i = 0; i < 120; i++) {
        const x = R() * B, y = R() * B, w = 24 + R() * 140, h = 3 + R() * 9, rot = (R() - 0.5) * 0.08;
        put(mg, x, y, (nx, ny) => { mg.save(); mg.translate(nx, ny); mg.rotate(rot); mg.fillStyle = envHexA(R() < 0.75 ? dark : '#5b5348', 0.55 + R() * 0.35); mg.beginPath(); mg.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, 6.283); mg.fill(); mg.restore(); });
        put(bg, x, y, (nx, ny) => { bg.fillStyle = envHexA('#303030', 0.65); bg.beginPath(); bg.ellipse(nx, ny, w * 0.5, h * 0.5, rot, 0, 6.283); bg.fill(); });
      }
    } else {
      for (let i = 0; i < 40; i++) {
        let x = R() * B, y = -20;
        const pts = [];
        for (let k = 0; k < 14; k++) { pts.push([x, y]); x += (R() - 0.5) * 16; y += B / 12; }
        const lw = 2 + R() * 5;
        for (const [ctx, col, wMul] of [[mg, envHexA(dark, 0.62 + R() * 0.25), 1], [mg, envHexA(ridge, 0.14 + R() * 0.16), 0.55], [bg, '#383838', 1]]) {
          const off = ctx === bg ? 0 : (wMul < 1 ? lw * 0.9 : 0);
          ctx.strokeStyle = col; ctx.lineWidth = lw * wMul; ctx.lineCap = 'round';
          for (const ox of [-B, 0, B]) {
            ctx.beginPath();
            for (let k = 0; k < pts.length; k++) { const fx = pts[k][0] + ox + off; k ? ctx.lineTo(fx, pts[k][1]) : ctx.moveTo(fx, pts[k][1]); }
            ctx.stroke();
          }
        }
      }
    }
    return { map: envTex(mc, { srgb: true, repeat: true, aniso: 8 }), bump: envTex(bc, { srgb: false, repeat: true, aniso: 4 }) };
  }

  function makeGround(kind) {
    const R = envRng({ gravel: 733, litter: 839, turf: 947 }[kind]);
    const { c, g } = envCanvas(S, S);
    const put = (x, y, fn) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const nx = x + ox, ny = y + oy; if (nx > -90 && nx < S + 90 && ny > -90 && ny < S + 90) fn(nx, ny); } };
    if (kind === 'gravel') {
      g.fillStyle = '#33302c'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 1200; i++) {
        const x = R() * S, y = R() * S, r = 3 + R() * 22;
        put(x, y, (nx, ny) => { g.fillStyle = envHexA(R() < 0.5 ? '#201e1c' : '#58524a', 0.08); g.beginPath(); g.ellipse(nx, ny, r, r * 0.7, R() * 3, 0, 6.283); g.fill(); });
      }
      const cols = ['#68635b', '#7a7369', '#524e47', '#898176', '#44403a', '#968f84'];
      for (let i = 0; i < 2200; i++) {
        const x = R() * S, y = R() * S, r = 1.6 + Math.pow(R(), 1.8) * 5.2, col = cols[Math.floor(R() * cols.length)], rot = R() * 3;
        put(x, y, (nx, ny) => { g.fillStyle = col; g.beginPath(); g.ellipse(nx, ny, r * (0.8 + R() * 0.5), r * (0.55 + R() * 0.45), rot, 0, 6.283); g.fill(); });
      }
    } else if (kind === 'litter') {
      // Neutral luminance base so shader tints it cleanly per biome!
      g.fillStyle = '#5a5a56'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 650; i++) {
        const x = R() * S, y = R() * S, r = 8 + R() * 26;
        put(x, y, (nx, ny) => { g.fillStyle = envHexA(R() < 0.5 ? '#363634' : '#7d7d78', 0.14); g.beginPath(); g.ellipse(nx, ny, r, r * 0.6, R() * 3, 0, 6.283); g.fill(); });
      }
      const cols = ['#a8a8a4', '#b8b8b2', '#8e8e8a', '#c6c6c0', '#7c7c78'];
      for (let i = 0; i < 2600; i++) {
        const x = R() * S, y = R() * S, a = R() * 6.283, l = 8 + R() * 22, col = cols[Math.floor(R() * cols.length)], lw = 1.2 + R() * 1.8;
        put(x, y, (nx, ny) => {
          g.strokeStyle = envHexA(col, 0.58 + R() * 0.3); g.lineWidth = lw; g.lineCap = 'round';
          g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a) * l, ny + Math.sin(a) * l); g.stroke();
        });
      }
    } else {
      g.fillStyle = '#686a64'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 700; i++) {
        const x = R() * S, y = R() * S, r = 10 + R() * 40;
        put(x, y, (nx, ny) => { g.fillStyle = envHexA(R() < 0.55 ? '#484a45' : '#8d9088', 0.12); g.beginPath(); g.ellipse(nx, ny, r, r * 0.62, R() * 3, 0, 6.283); g.fill(); });
      }
      const cols = ['#989b94', '#a8aba2', '#7e817a', '#b6b9b0', '#6e706a'];
      for (let i = 0; i < 2600; i++) {
        const x = R() * S, y = R() * S, a = R() * 6.283, l = 7 + R() * 18, col = cols[Math.floor(R() * cols.length)], lw = 1.1 + R() * 1.5;
        put(x, y, (nx, ny) => {
          g.strokeStyle = envHexA(col, 0.5 + R() * 0.32); g.lineWidth = lw; g.lineCap = 'round';
          g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a) * l, ny + Math.sin(a) * l); g.stroke();
        });
      }
    }
    return envTex(c, { srgb: true, repeat: true, aniso: 8 });
  }

  function makeFallenLeaf() {
    const R = envRng(1177);
    const { c, g } = envCanvas(256, 256);
    g.clearRect(0, 0, 256, 256);
    drawMapleLeaf(g, 128, 132, 178, 0.2, '#f0ece4', R);
    return envTex(c, { srgb: true, repeat: false, aniso: 4 });
  }

  function makeSedge() {
    const R = envRng(1313);
    const { c, g } = envCanvas(S, S);
    g.clearRect(0, 0, S, S); g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const bx = S * (0.42 + R() * 0.16), a = -Math.PI / 2 + (R() - 0.5) * 1.5, len = S * (0.32 + R() * 0.36);
      g.strokeStyle = envHexA(R() < 0.5 ? '#b4b2a8' : '#cccab8', 0.9); g.lineWidth = 3 + R() * 3;
      g.beginPath(); g.moveTo(bx, S); g.quadraticCurveTo(bx + Math.cos(a) * len * 0.5, S + Math.sin(a) * len * 0.5, bx + Math.cos(a) * len * 1.15, S + Math.sin(a) * len * 1.05); g.stroke();
    }
    for (let k = 0; k < 4; k++) {
      const bx = S * (0.36 + k * 0.09 + (R() - 0.5) * 0.05), topX = S * (0.22 + k * 0.19 + (R() - 0.5) * 0.1), topY = S * (0.08 + R() * 0.12);
      const midX = (bx + topX) * 0.5 + (R() - 0.5) * 34, midY = S * 0.55;
      g.strokeStyle = '#c4c2b8'; g.lineWidth = 3.0;
      g.beginPath(); g.moveTo(bx, S); g.quadraticCurveTo(midX, midY, topX, topY); g.stroke();
      for (let i = 0; i < 54; i++) {
        const t = 0.55 + R() * 0.45;
        const bx2 = lerp(midX, topX, t) + (R() - 0.5) * 20;
        const by2 = lerp(midY, topY, t) + (R() - 0.5) * 22;
        const side = R() < 0.5 ? -1 : 1, len = 14 + R() * 30;
        g.strokeStyle = envHexA('#e8e6de', 0.72 + R() * 0.22);
        g.lineWidth = 1.6 + R() * 2.0;
        g.beginPath(); g.moveTo(bx2, by2); g.lineTo(bx2 + side * len * 0.6, by2 - len * 0.7); g.stroke();
      }
    }
    return envTex(c, { srgb: true, repeat: false, aniso: 4 });
  }

  function makeConcrete() {
    const R = envRng(1511);
    const { c, g } = envCanvas(256, 256);
    g.fillStyle = '#8b8d92'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      const x = R() * 256, y = R() * 256, r = 1 + R() * 9;
      g.fillStyle = envHexA(R() < 0.5 ? '#64666c' : '#aaacb2', 0.14); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
    g.strokeStyle = 'rgba(42,44,48,0.52)'; g.lineWidth = 2;
    for (const y of [0, 128]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    return envTex(c, { srgb: true, repeat: true, aniso: 4 });
  }

  // Neutral-botanical high-value leaf base shades (tinted accurately per station biome!)
  const neutralLeaves = ['#d8dad6', '#c6cac4', '#e8eae4', '#b6bab4', '#f2f4f0', '#ced2cc', '#dfe2dc'];
  const leaf = {
    maple: makeLeafCluster('maple', 2111, neutralLeaves),
    broadleaf: makeLeafCluster('broadleaf', 2237, neutralLeaves),
    birch: makeLeafCluster('birch', 2351, neutralLeaves),
    pine: makeLeafCluster('pine', 2473, neutralLeaves)
  };
  const bark = {
    maple: makeBark('maple'), birch: makeBark('birch'),
    broadleaf: makeBark('broadleaf'), pine: makeBark('pine')
  };
  const ground = {
    gravel: makeGround('gravel'), litter: makeGround('litter'), turf: makeGround('turf')
  };
  return { leaf, bark, ground, distantConifer: makeDistantConiferCard(), fallenLeaf: makeFallenLeaf(), sedge: makeSedge(), concrete: makeConcrete() };
})();

/* ─────────────────────────────────────────────────────────────────────────
 * 模块 2 · RoadsideTerrain —— Heightfield + Biome-Aware 3-Layer Splat + Gutter
 * ───────────────────────────────────────────────────────────────────────── */
const HEIGHT_SIZE = 256, HEIGHT_TILE = 160;
const T_HILL = { flatEnd: ROAD_HALF + 27.0, rampEnd: ROAD_HALF + 52.0, outerEnd: ROAD_HALF + 232.0, amp: 1.5 };
function envHash2(ix, iy, seed) {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function envPeriodicNoise(u, v, period, seed) {
  const x = u * period, y = v * period;
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const w = i => ((i % period) + period) % period;
  const a = envHash2(w(x0), w(y0), seed), b = envHash2(w(x0 + 1), w(y0), seed);
  const c = envHash2(w(x0), w(y0 + 1), seed), d = envHash2(w(x0 + 1), w(y0 + 1), seed);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}
const HEIGHT_FIELD = (() => {
  const S = HEIGHT_SIZE, data = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S, v = j / S;
    let n = envPeriodicNoise(u, v, 3, 7) * 0.55 + envPeriodicNoise(u, v, 7, 23) * 0.28 + envPeriodicNoise(u, v, 15, 51) * 0.17;
    n = envClamp(0.5 + (n - 0.5) * 1.35, 0, 1);
    const val = Math.round(n * 255), k = (j * S + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = val; data[k + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false; tex.needsUpdate = true;
  return { tex, data, S };
})();
function sampleHeightField(x, z) {
  const S = HEIGHT_FIELD.S, d = HEIGHT_FIELD.data;
  let u = (x / HEIGHT_TILE) % 1, v = (z / HEIGHT_TILE) % 1;
  if (u < 0) u += 1; if (v < 0) v += 1;
  const fx = u * S - 0.5, fy = v * S - 0.5;
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const gg = (ix, iy) => { ix = ((ix % S) + S) % S; iy = ((iy % S) + S) % S; return d[(iy * S + ix) * 4] / 255; };
  return lerp(lerp(gg(x0, y0), gg(x0 + 1, y0), tx), lerp(gg(x0, y0 + 1), gg(x0 + 1, y0 + 1), tx), ty);
}
function terrainHeightAt(x, z) {
  const ax = Math.abs(x);
  const mask = smooth(T_HILL.flatEnd, T_HILL.rampEnd, ax) * (1 - smooth(T_HILL.outerEnd - 50, T_HILL.outerEnd - 6, ax));
  if (mask <= 0) return -0.16;
  const n = sampleHeightField(x, z), n2 = sampleHeightField(x * 2.7 + 40, z * 2.7 + 13);
  return -0.16 + mask * ((n - 0.5) * 2 * T_HILL.amp + (n2 - 0.5) * 0.35 * mask);
}

const envU = {
  uTime: { value: 0 }, uWind: { value: ENV_CONFIG.windSpeed },
  uWindDir: { value: new THREE.Vector2(ENV_CONFIG.windDir[0], ENV_CONFIG.windDir[1]) },
  uSSS: { value: ENV_CONFIG.sssStrength },
  uSunCol: { value: new THREE.Color(1, 0.9, 0.75) }, uSunDir: { value: new THREE.Vector3(0.2, 0.12, 1) },
  uFogCol: { value: new THREE.Color(0.7, 0.6, 0.55) }, uFogD: { value: 0.0024 }, uNight: { value: 0 },
  uAccent: { value: new THREE.Color() },
  uCarZ: { value: 0 }, uCarX: { value: 2 }, uCarSpeed: { value: 0 },
  uGrassFade: { value: new THREE.Vector2(ENV_CONFIG.grassFade[0], ENV_CONFIG.grassFade[1]) },
  uGrassWindow: { value: new THREE.Vector2(ENV_CONFIG.grassWindow[0], ENV_CONFIG.grassWindow[1]) },
  uLod: { value: new THREE.Vector2(ENV_CONFIG.lod.cardStart, ENV_CONFIG.lod.cardEnd) },
  tHeight: { value: HEIGHT_FIELD.tex }, uHeightTile: { value: HEIGHT_TILE },
  uHillFlat: { value: T_HILL.flatEnd }, uHillRamp: { value: T_HILL.rampEnd },
  uHillOuter: { value: T_HILL.outerEnd }, uHillAmp: { value: T_HILL.amp }
};

const BIOME_GROUND_GLSL = `
  vec3 biomeGroundTint(float z) {
    float s = clamp(z / ${SEG.toFixed(1)}, 0.0, ${MAX_POS.toFixed(1)});
    vec3 summer  = vec3(0.30, 0.46, 0.25); // Aug emerald meadow
    vec3 aurora  = vec3(0.18, 0.36, 0.34); // Sep fjord moss
    vec3 autumn  = vec3(0.56, 0.36, 0.20); // Sep-Oct amber maple
    vec3 sakura  = vec3(0.42, 0.32, 0.42); // Oct twilight petal meadow
    vec3 copper  = vec3(0.46, 0.32, 0.20); // Oct copper gorge
    vec3 winter  = vec3(0.28, 0.36, 0.44); // Nov first-snow slate
    vec3 emerald = vec3(0.16, 0.38, 0.32); // Dec emerald glacier
    vec3 nightG  = vec3(0.19, 0.22, 0.32); // Dec midnight avenue
    vec3 c = summer;
    c = mix(c, aurora,  smoothstep(2.2, 3.2, s));
    c = mix(c, autumn,  smoothstep(3.3, 4.3, s));
    c = mix(c, sakura,  smoothstep(5.4, 6.2, s));
    c = mix(c, copper,  smoothstep(6.4, 7.2, s));
    c = mix(c, winter,  smoothstep(7.6, 8.7, s));
    c = mix(c, emerald, smoothstep(9.3, 10.1, s));
    c = mix(c, nightG,  smoothstep(10.3, 11.0, s));
    return c;
  }`;

const terrainU = {
  tGravel: { value: FoliageTextures.ground.gravel },
  tLitter: { value: FoliageTextures.ground.litter },
  tTurf: { value: FoliageTextures.ground.turf },
  uTime: envU.uTime, uAccent: envU.uAccent, uNight: { value: 0 }
};
const terrainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0 });
terrainMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, terrainU);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vTWPos;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTWPos = (modelMatrix * vec4(position, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vTWPos;
      uniform sampler2D tGravel, tLitter, tTurf;
      uniform float uTime, uNight; uniform vec3 uAccent;
      ${NOISE_GLSL}
      ${BIOME_GROUND_GLSL}
      float gW_gravel = 0.0, gW_litter = 0.0, gW_turf = 1.0, gSnow = 0.0;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vTWPos.xz;
        float rel = abs(p.x) - ${(ROAD_HALF).toFixed(2)};
        float n1 = rfbm(p * 0.16);
        float n2 = rfbm(p * 0.52 + 7.3);
        float gravelW = 1.0 - smoothstep(1.2, 5.2 + n1 * 2.8, rel);
        float litterEnd = 23.0 + n1 * 13.0;
        float litterW = smoothstep(1.4, 5.6 + n1 * 2.2, rel) * (1.0 - smoothstep(litterEnd - 8.0, litterEnd + 5.0, rel));
        float turfW = smoothstep(18.0 + n1 * 8.0, 40.0 + n1 * 10.0, rel);
        float sum = max(0.001, gravelW + litterW + turfW);
        vec3 gravel = texture2D(tGravel, p * 0.33).rgb;
        vec3 bTint = biomeGroundTint(p.y);
        vec3 litter = texture2D(tLitter, p * 0.19).rgb * mix(vec3(0.95), bTint * 1.9, 0.72);
        vec3 turf = texture2D(tTurf, p * 0.085).rgb * bTint * (1.65 + 0.55 * rfbm(p * 0.028));
        vec3 col = (gravel * gravelW + litter * litterW + turf * turfW) / sum;
        // Patchy wind-swept snow blanket across Nov–Dec stations
        float st = clamp(p.y / ${SEG.toFixed(1)}, 0.0, ${MAX_POS.toFixed(1)});
        float snowPatch = smoothstep(0.32, 0.68, rfbm(p * 0.045 + 2.7)) * smoothstep(7.7, 9.8, st) * smoothstep(2.4, 9.5, rel);
        gSnow = snowPatch * 0.85;
        col = mix(col, vec3(0.76, 0.83, 0.92), gSnow);
        col *= 0.84 + 0.30 * n2;
        col = mix(col, col * (1.0 + uAccent * 0.18), 0.06);
        col *= 1.0 - uNight * 0.18;
        diffuseColor.rgb *= col;
        gW_gravel = gravelW / sum; gW_litter = litterW / sum; gW_turf = turfW / sum;
      }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(mix(0.96 * gW_gravel + 0.9 * gW_litter + 0.86 * gW_turf, 0.55, gSnow) + (rfbm(vTWPos.xz * 0.8) - 0.5) * 0.1, 0.45, 1.0);`);
};
terrainMat.customProgramCacheKey = () => 'env-terrain-v2';

function buildTerrainMeshes() {
  const cols = [0.45, 0.9, 1.5, 2.3, 3.2, 4.3, 5.6, 7.2, 9.1, 11.4, 14.2, 17.6, 21.6, 26.4, 32, 39, 48, 59, 73, 91, 114, 142, 176, 212, 238];
  const zStart = ROUTE_Z0 - 70, zEnd = ROUTE_Z1 + 70, zStep = 6.0;
  const rows = Math.ceil((zEnd - zStart) / zStep) + 1, C = cols.length;
  const pos = new Float32Array(rows * C * 2 * 3), idx = [];
  let p = 0;
  for (const side of [-1, 1]) {
    const base = p / 3;
    for (let r = 0; r < rows; r++) {
      const z = zStart + r * zStep;
      for (let c = 0; c < C; c++) {
        const x = side * (ROAD_HALF + cols[c]);
        pos[p++] = x; pos[p++] = terrainHeightAt(x, z); pos[p++] = z;
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < C - 1; c++) {
      const a = base + r * C + c, b = a + 1, d = a + C, e = d + 1;
      if (side > 0) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const corridor = new THREE.Mesh(geo, terrainMat);
  corridor.receiveShadow = true;
  corridor.layers.set(1);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(3800, ROUTE_LEN + 3800), terrainMat);
  far.rotation.x = -Math.PI / 2;
  far.position.set(0, -0.175, ROUTE_MID);
  far.receiveShadow = false;
  far.layers.set(1);
  return { corridor, far };
}
const terrainMeshes = buildTerrainMeshes();
roadGroup.add(terrainMeshes.corridor, terrainMeshes.far);

function buildGutterMesh() {
  const prof = [[0.43, 0.015], [0.55, -0.055], [0.70, -0.105], [0.95, -0.05], [1.28, -0.16]];
  const zStart = ROUTE_Z0, zEnd = ROUTE_Z1, zStep = 6.0;
  const rows = Math.ceil((zEnd - zStart) / zStep) + 1, P = prof.length;
  const pos = [], uv = [], idx = [];
  for (const side of [-1, 1]) {
    const base = pos.length / 3;
    for (let r = 0; r < rows; r++) {
      const z = zStart + r * zStep;
      for (let i = 0; i < P; i++) {
        const x = side * (ROAD_HALF + prof[i][0]);
        pos.push(x, prof[i][1], z); uv.push(i / (P - 1), z / 4.0);
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let i = 0; i < P - 1; i++) {
      const a = base + r * P + i, b = a + 1, d = a + P, e = d + 1;
      if (side > 0) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: FoliageTextures.concrete, color: 0xbec2ca, roughness: 0.88, metalness: 0.04, envMapIntensity: 0.25 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}
roadGroup.add(buildGutterMesh());

/* ─────────────────────────────────────────────────────────────────────────
 * Obstacle Avoidance
 * ───────────────────────────────────────────────────────────────────────── */
const ENV_OBSTACLES = (() => {
  const list = [];
  STATIONS.forEach((st, i) => list.push({ x: 0, z: i * SEG, rx: ROAD_HALF + 36, rz: 31, station: true }));
  BILLBOARDS.forEach((b, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    list.push({ x: side * (ROAD_HALF + 15), z: (i + 0.55) * SEG, rx: 9.5, rz: 6.8 });
  });
  STATIONS.forEach((st, i) => {
    const side = -(i % 2 === 0 ? -1 : 1);
    list.push({ x: side * (ROAD_HALF + 5.2), z: i * SEG + 14.5, rx: 5.2, rz: 3.4 });
  });
  for (let i = 0; i < MAX_POS; i++) for (const s of [-1, 1]) list.push({ x: s * (ROAD_HALF + 3.25), z: i * SEG + 29.5, rx: 1.2, rz: 8.8 });
  for (let z = ROUTE_Z0; z < ROUTE_Z1; z += 26) {
    const at = z % SEG === 0 ? z - 14 : z;
    for (const s of [-1, 1]) list.push({ x: s * (ROAD_HALF + 2.55), z: at, rx: 1.0, rz: 1.0 });
  }
  for (let z = ROUTE_Z0 + 10; z < 1460; z += 42) list.push({ x: -(ROAD_HALF + 26.5), z, rx: 2.2, rz: 2.2 });
  // Highway gantries clearance
  for (const gz of [58, 370, 682, 1150, 1618]) {
    for (const s of [-1, 1]) list.push({ x: s * (ROAD_HALF + 2.2), z: gz, rx: 2.0, rz: 2.5 });
  }
  return list;
})();
function envStationDist(z) { const m = ((z % SEG) + SEG) % SEG; return Math.min(m, SEG - m); }
function envClear(x, z, rad, skipStation = false) {
  for (const o of ENV_OBSTACLES) {
    if (skipStation && o.station) continue;
    if (Math.abs(x - o.x) < o.rx + rad && Math.abs(z - o.z) < o.rz + rad) return false;
  }
  return true;
}

/* ─────────────────────────────────────────────────────────────────────────
 * 模块 3 · ProceduralTreeSystem —— Biome-True Species + Frost-Dusted Crowns
 *          (2×1 curved leaf cards cut ~50% tree triangle count!)
 * ───────────────────────────────────────────────────────────────────────── */
const TREE_SPECIES = [
  { id: 'maple', name: 'Maple', height: 11.2, trunkTop: 0.88, trunkR: 0.34, lean: 0.42, wobbleAmp: 0.34, branchStart: 0.40, branchEnd: 0.86, primaries: 4, secondaries: 2, elevMin: 0.36, elevMax: 0.62, branchLen: 0.36, droopUp: 0.10, cards: 9, cardSize: 1.32, fill: 8, sway: 0.52, seed: 101, bark: 'maple', leaf: 'maple' },
  { id: 'broadleaf', name: 'Broadleaf', height: 9.6, trunkTop: 0.86, trunkR: 0.37, lean: 0.36, wobbleAmp: 0.28, branchStart: 0.33, branchEnd: 0.84, primaries: 5, secondaries: 2, elevMin: 0.26, elevMax: 0.5, branchLen: 0.4, droopUp: 0.08, cards: 8, cardSize: 1.42, fill: 8, sway: 0.46, seed: 211, bark: 'broadleaf', leaf: 'broadleaf' },
  { id: 'birch', name: 'Birch', height: 12.2, trunkTop: 0.92, trunkR: 0.21, lean: 0.5, wobbleAmp: 0.32, branchStart: 0.48, branchEnd: 0.9, primaries: 5, secondaries: 2, elevMin: 0.55, elevMax: 0.82, branchLen: 0.24, droopUp: 0.12, cards: 8, cardSize: 1.12, fill: 7, sway: 0.64, seed: 307, bark: 'birch', leaf: 'birch' },
  { id: 'pine', name: 'Conifer', height: 13.0, trunkTop: 0.98, trunkR: 0.29, lean: 0.18, wobbleAmp: 0.16, branchStart: 0.3, branchEnd: 0.92, primaries: 8, secondaries: 2, elevMin: 0.02, elevMax: 0.2, branchLen: 0.26, droopUp: -0.03, cards: 7, cardSize: 1.48, fill: 6, sway: 0.36, seed: 409, bark: 'pine', leaf: 'pine' }
];
const ENV_WIND_GLSL = `
  vec3 envIW = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 envWD = normalize(vec3(uEnvWindDir.x, 0.0, uEnvWindDir.y));
  vec2 envLD = vec2(dot(envWD, normalize(instanceMatrix[0].xyz)), dot(envWD, normalize(instanceMatrix[2].xyz)));
  envLD = normalize(envLD + vec2(1e-4, 0.0));
  float envPhase = envIW.x * 0.21 + envIW.z * 0.137;
  float envT = uEnvTime * uEnvWind;
  float envH = clamp(position.y / uEnvTreeH, 0.0, 1.0);
  float envSway = sin(envT * 0.85 + envPhase) * 0.62 + sin(envT * 0.43 + envPhase * 1.7) * 0.38;
  vec2 envOff = envLD * (envSway * uEnvSway * (0.1 + 0.9 * envH * envH));
`;
let _evA = new THREE.Vector3(), _evB = new THREE.Vector3(), _evC = new THREE.Vector3();
const _evEuler = new THREE.Euler(), _evQuat = new THREE.Quaternion();

function envPointOnPolyline(pts, t) {
  const f = envClamp(t, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i;
  return pts[i].clone().lerp(pts[i + 1], k);
}
function envTangentOnPolyline(pts, t) {
  const f = envClamp(t, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f));
  return pts[i + 1].clone().sub(pts[i]).normalize();
}

/* Lean curved 2×1 cards (4 tris per card instead of 8 — doubles speed, zero silhouette loss!) */
function appendTreeCards(out, cl, cards, cardSize, R, pine) {
  for (let c = 0; c < cards; c++) {
    const size = cardSize * cl.s * (0.82 + R() * 0.38);
    if (pine) _evEuler.set((R() - 0.55) * 0.8, R() * 6.283, (R() - 0.5) * 0.7);
    else _evEuler.set((R() - 0.5) * 1.3, R() * 6.283, (R() - 0.5) * 1.15);
    _evQuat.setFromEuler(_evEuler);
    const rx = _evA.set(1, 0, 0).applyQuaternion(_evQuat);
    const uy = _evB.set(0, 1, 0).applyQuaternion(_evQuat);
    const nz = _evC.set(0, 0, 1).applyQuaternion(_evQuat);
    const jx = rx.x, jy = rx.y, jz = rx.z, ux = uy.x, uy2 = uy.y, uz = uy.z, nx = nz.x, ny = nz.y, nz2 = nz.z;
    const cx = cl.p.x + (R() - 0.5) * size * 0.9;
    const cy = cl.p.y + (R() - 0.5) * size * 0.72 + (pine ? -0.1 * size : 0);
    const cz = cl.p.z + (R() - 0.5) * size * 0.9;
    const rank = R();
    const flexBase = 0.35 + R() * 0.65;
    const base = out.pos.length / 3;
    for (let v = 0; v <= 2; v++) for (let u = 0; u <= 1; u++) {
      const fu = u, fv = v / 2;
      const lx = (fu - 0.5) * size, ly = (fv - 0.5) * size;
      const bend = ((fv - 0.5) * (fv - 0.5) * 0.55 - 0.08) * size;
      out.pos.push(cx + jx * lx + ux * ly + nx * bend, cy + jy * lx + uy2 * ly + ny * bend, cz + jz * lx + uz * ly + nz2 * bend);
      out.uv.push(fu, fv);
      out.flex.push(flexBase * (0.25 + 0.75 * fv));
      out.rank.push(rank);
      out.center.push(cx, cy, cz);
    }
    for (let v = 0; v < 2; v++) {
      const a = base + v * 2, b = a + 1, c2 = a + 2, d = c2 + 1;
      out.idx.push(a, c2, b, b, c2, d);
    }
  }
}

function buildProceduralTree(spec) {
  const R = envRng(spec.seed);
  const H = spec.height, isPine = spec.id === 'pine';
  const trunkTopY = H * spec.trunkTop;
  const tv = [], tuv = [], ti = [];

  function addTube(pts, r0, r1, radial, flare = 0) {
    const base = tv.length / 3, n = pts.length;
    const cum = [0]; let total = 0;
    for (let i = 1; i < n; i++) { total += pts[i].distanceTo(pts[i - 1]); cum.push(total); }
    const right = new THREE.Vector3(), fwd = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const t = new THREE.Vector3().subVectors(b, a).normalize();
      if (i === 0) {
        const ref = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        right.crossVectors(t, ref).normalize(); fwd.crossVectors(t, right).normalize();
      } else {
        right.addScaledVector(t, -right.dot(t));
        if (right.lengthSq() < 1e-5) right.crossVectors(t, new THREE.Vector3(1, 0, 0));
        right.normalize(); fwd.crossVectors(t, right).normalize();
      }
      const f = i / (n - 1);
      let radius = lerp(r0, r1, Math.pow(f, 0.85));
      if (flare) radius *= 1 + flare * Math.exp(-f * 3.6);
      const v = cum[i] / 2.1;
      for (let j = 0; j <= radial; j++) {
        const ang = j / radial * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
        const nx = right.x * ca + fwd.x * sa, ny = right.y * ca + fwd.y * sa, nz = right.z * ca + fwd.z * sa;
        tv.push(pts[i].x + nx * radius, pts[i].y + ny * radius, pts[i].z + nz * radius);
        tuv.push(j / radial, v);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
      const a = base + i * (radial + 1) + j, b = a + 1, c = a + radial + 1, d = c + 1;
      ti.push(a, c, b, b, c, d);
    }
  }

  const trunkPts = [];
  const segs = 7;
  const leanX = (R() - 0.5) * spec.lean, leanZ = (R() - 0.5) * spec.lean;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs, y = f * trunkTopY;
    const wob = Math.sin(f * Math.PI * 1.6) * spec.wobbleAmp;
    trunkPts.push(new THREE.Vector3(leanX * f + Math.sin(f * 4.7 + spec.seed * 0.13) * wob, y, leanZ * f + Math.cos(f * 3.9 + spec.seed * 0.17) * wob));
  }
  addTube(trunkPts, spec.trunkR * 1.03, spec.trunkR * 0.18, 7, 0.72);
  const rootN = isPine ? 3 : 4;
  for (let k = 0; k < rootN; k++) {
    const a = k / rootN * 6.283 + R() * 0.8, len = spec.trunkR * (2.1 + R() * 1.3);
    addTube([
      new THREE.Vector3(Math.cos(a) * spec.trunkR * 0.25, 0.26, Math.sin(a) * spec.trunkR * 0.25),
      new THREE.Vector3(Math.cos(a) * len * 0.55, 0.03, Math.sin(a) * len * 0.55),
      new THREE.Vector3(Math.cos(a) * len, -0.16, Math.sin(a) * len)
    ], spec.trunkR * 0.52, spec.trunkR * 0.1, 4, 0);
  }
  const trunkAtY = y => {
    if (y <= 0) return trunkPts[0].clone();
    for (let i = 1; i < trunkPts.length; i++) {
      if (trunkPts[i].y >= y) { const k = (y - trunkPts[i - 1].y) / Math.max(1e-4, trunkPts[i].y - trunkPts[i - 1].y); return trunkPts[i - 1].clone().lerp(trunkPts[i], k); }
    }
    return trunkPts[trunkPts.length - 1].clone();
  };
  const trunkRadAtFrac = f => spec.trunkR * (1 - 0.82 * envClamp(f, 0, 1));
  const polyline = (start, dir, len, upBias, steps, wob) => {
    const pts = [start.clone()], p = start.clone(), d = dir.clone().normalize();
    for (let i = 1; i <= steps; i++) {
      d.y += upBias * 0.16; d.x += (R() - 0.5) * wob; d.z += (R() - 0.5) * wob; d.normalize();
      p.addScaledVector(d, len / steps); pts.push(p.clone());
    }
    return { pts, dir: d.clone() };
  };

  const clusters = [];
  for (let bi = 0; bi < spec.primaries; bi++) {
    const tH = spec.primaries > 1 ? bi / (spec.primaries - 1) : 0.5;
    const hf = envClamp(lerp(spec.branchStart, spec.branchEnd, tH) + (R() - 0.5) * 0.03, 0.18, 0.96);
    const y = hf * H;
    const tp = trunkAtY(Math.min(y, trunkTopY * 0.98));
    const az = bi * 2.39996 + R() * 0.7 + (isPine ? 0.4 : 0);
    const elev = spec.elevMin + R() * (spec.elevMax - spec.elevMin);
    const dir = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev));
    const lenScale = isPine ? (1.0 - tH * 0.52) : (1.05 - tH * 0.42);
    const len = H * spec.branchLen * lenScale * (0.82 + R() * 0.32);
    const r0 = trunkRadAtFrac(hf) * (isPine ? 0.5 : 0.62) + 0.02;
    const pl = polyline(tp, dir, len, spec.droopUp, 3, 0.23);
    addTube(pl.pts, r0, r0 * 0.24, 4, 0);
    if (isPine) for (const ct of [0.52, 0.78, 1.0]) clusters.push({ p: envPointOnPolyline(pl.pts, ct), d: pl.dir.clone(), s: (0.9 + R() * 0.35) * (1.0 - ct * 0.14) });
    else clusters.push({ p: pl.pts[pl.pts.length - 1].clone(), d: pl.dir.clone(), s: 0.92 + R() * 0.36 });
    for (let si = 0; si < spec.secondaries; si++) {
      const t = 0.3 + (si / Math.max(1, spec.secondaries - 1)) * 0.5 + (R() - 0.5) * 0.08;
      const sp = envPointOnPolyline(pl.pts, t);
      const pdir = envTangentOnPolyline(pl.pts, t);
      const sideSign = (bi + si) % 2 ? 1 : -1;
      const ang = sideSign * ((isPine ? 0.52 : 0.6) + R() * 0.5) + (R() - 0.5) * 0.25;
      const sd = pdir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      sd.y += isPine ? (-0.08 + R() * 0.12) : (0.14 + R() * 0.24); sd.normalize();
      const slen = len * (0.38 + R() * 0.22) * (1 - t * 0.25);
      const sr = r0 * Math.max(0.16, 0.42 - t * 0.22);
      const sl = polyline(sp, sd, slen, spec.droopUp * 0.8, 2, 0.3);
      addTube(sl.pts, sr, sr * 0.22, 3, 0);
      clusters.push({ p: sl.pts[sl.pts.length - 1].clone(), d: sl.dir.clone(), s: 0.86 + R() * 0.36 });
      if (isPine) clusters.push({ p: envPointOnPolyline(sl.pts, 0.58), d: sl.dir.clone(), s: 0.84 + R() * 0.3 });
    }
  }
  clusters.push({ p: trunkPts[trunkPts.length - 1].clone().add(new THREE.Vector3(0, isPine ? 0.1 : 0.25, 0)), d: new THREE.Vector3(0, 1, 0), s: 0.96 + R() * 0.3 });
  for (let i = 0; i < (spec.fill || 6); i++) {
    const a = R() * 6.283, rr = Math.pow(R(), 0.65) * H * spec.branchLen * 1.02;
    clusters.push({ p: new THREE.Vector3(Math.cos(a) * rr, H * (0.5 + R() * 0.32), Math.sin(a) * rr), d: new THREE.Vector3((R() - 0.5) * 0.6, 1, (R() - 0.5) * 0.6).normalize(), s: 0.82 + R() * 0.34 });
  }

  let usable = clusters;
  const cd = envClamp(ENV_CONFIG.crownDensity, 0.3, 1.6);
  if (cd < 1) usable = clusters.filter(() => R() < cd);
  const out = { pos: [], uv: [], flex: [], rank: [], center: [], idx: [] };
  for (const cl of usable) appendTreeCards(out, cl, spec.cards, spec.cardSize, R, isPine);
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
  fg.setAttribute('aCardFlex', new THREE.Float32BufferAttribute(out.flex, 1));
  fg.setAttribute('aCardRank', new THREE.Float32BufferAttribute(out.rank, 1));
  fg.setAttribute('aCardCenter', new THREE.Float32BufferAttribute(out.center, 3));
  fg.setIndex(out.idx); fg.computeVertexNormals();
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(tv, 3));
  tg.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2));
  tg.setIndex(ti); tg.computeVertexNormals();
  const crown = new THREE.Vector3(0, H * 0.66, 0);
  if (usable.length) {
    let sx = 0, sy = 0, sz = 0;
    for (const cl of usable) { sx += cl.p.x; sy += cl.p.y; sz += cl.p.z; }
    crown.set(sx / usable.length, sy / usable.length, sz / usable.length);
  }
  return { trunkGeo: tg, foliageGeo: fg, crown, height: H, clusters: usable.length, cards: out.pos.length / 6 };
}

/* Foliage shader: spherical crown normals + SSS rim backlight + wind + snow-dusting in Nov–Dec! */
function makeFoliageMaterial(leafTex, cfg, cacheKey = 'env-foliage-v2') {
  const mat = new THREE.MeshStandardMaterial({
    map: leafTex.map, roughnessMap: leafTex.rough, roughness: 1.0, metalness: 0,
    alphaTest: 0.42, transparent: false, side: THREE.DoubleSide,
    color: 0xffffff, envMapIntensity: 0.28
  });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      uEnvTime: envU.uTime, uEnvWind: envU.uWind, uEnvWindDir: envU.uWindDir,
      uEnvSway: { value: cfg.sway }, uEnvTreeH: { value: cfg.height },
      uEnvCrown: { value: cfg.crown }, uEnvLod: envU.uLod,
      uEnvSSS: envU.uSSS, uEnvSunCol: envU.uSunCol, uEnvSunDir: envU.uSunDir, uEnvNight: envU.uNight
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aCardFlex; attribute float aCardRank; attribute vec3 aCardCenter;
        uniform float uEnvTime, uEnvWind, uEnvSway, uEnvTreeH;
        uniform vec2 uEnvWindDir, uEnvLod;
        uniform vec3 uEnvCrown;
        varying vec3 vEnvWPos; varying vec3 vEnvCrown; varying float vEnvFrost;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          ${ENV_WIND_GLSL}
          vec3 envCenterW = (modelMatrix * instanceMatrix * vec4(uEnvCrown, 1.0)).xyz;
          float envDist = distance(cameraPosition, envCenterW);
          float envKeep = mix(1.0, 0.44, smoothstep(uEnvLod.x, uEnvLod.y, envDist));
          if (aCardRank > envKeep) {
            transformed = aCardCenter;
          } else {
            float envFlut = sin(envT * 4.6 + envPhase * 2.3 + position.x * 1.7 + position.y * 2.4) + 0.45 * sin(envT * 7.3 + envPhase * 1.1 + position.z * 3.1);
            transformed.xz += envLD * (envFlut * aCardFlex * 0.072) + envOff * 0.42;
            transformed.y += envFlut * aCardFlex * 0.026;
          }
          vEnvWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          vEnvCrown = envCenterW;
          vEnvFrost = smoothstep(7.8, 9.8, envCenterW.z / ${SEG.toFixed(1)});
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vEnvWPos; varying vec3 vEnvCrown; varying float vEnvFrost;
        uniform vec3 uEnvSunDir; uniform vec3 uEnvSunCol; uniform float uEnvSSS; uniform float uEnvNight;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 envRadial = normalize(vEnvWPos - vEnvCrown);
        normal = normalize((viewMatrix * vec4(envRadial, 0.0)).xyz);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 envRadL = normalize(vEnvWPos - vEnvCrown);
          // Crisp snow/frost dusting on upper crown branches in Nov–Dec stations!
          float topCap = smoothstep(0.18, 0.72, envRadL.y) * vEnvFrost;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.90, 0.98), topCap * 0.72);
        }`)
      .replace('#include <opaque_fragment>', `
        {
          vec3 envV = normalize(cameraPosition - vEnvWPos);
          vec3 envL = normalize(uEnvSunDir);
          float envBack = pow(clamp(dot(envV, -envL), 0.0, 1.0), 2.1);
          float envRim = pow(1.0 - clamp(dot(normalize(vEnvWPos - cameraPosition), envRadial), 0.0, 1.0), 2.0);
          float envTrans = (envBack * 0.85 + 0.14 + envRim * 0.45) * uEnvSSS * (1.0 - uEnvNight * 0.65);
          outgoingLight += diffuseColor.rgb * uEnvSunCol * envTrans * 0.56;
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => cacheKey;
  return mat;
}

function makeFoliageDepthMaterial(leafTex, cfg) {
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex.map, alphaTest: 0.42, side: THREE.DoubleSide });
  dm.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      uEnvTime: envU.uTime, uEnvWind: envU.uWind, uEnvWindDir: envU.uWindDir,
      uEnvSway: { value: cfg.sway }, uEnvTreeH: { value: cfg.height }
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aCardFlex; uniform float uEnvTime, uEnvWind, uEnvSway, uEnvTreeH; uniform vec2 uEnvWindDir;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          ${ENV_WIND_GLSL}
          float envFlut = sin(envT * 4.6 + envPhase * 2.3 + position.x * 1.7 + position.y * 2.4) + 0.45 * sin(envT * 7.3 + envPhase * 1.1 + position.z * 3.1);
          transformed.xz += envLD * (envFlut * aCardFlex * 0.072) + envOff * 0.42;
          transformed.y += envFlut * aCardFlex * 0.026;
        }`);
  };
  dm.customProgramCacheKey = () => 'env-foliage-depth-v2';
  return dm;
}

function makeBarkMaterial(kind, cfg) {
  const tex = FoliageTextures.bark[kind];
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: 1.2, roughness: 0.93, metalness: 0, color: 0xffffff, envMapIntensity: 0.22 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      uEnvTime: envU.uTime, uEnvWind: envU.uWind, uEnvWindDir: envU.uWindDir,
      uEnvSway: { value: cfg.sway * 0.55 }, uEnvTreeH: { value: cfg.height }
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uEnvTime, uEnvWind, uEnvSway, uEnvTreeH; uniform vec2 uEnvWindDir;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          ${ENV_WIND_GLSL}
          transformed.xz += envLD * (envSway * uEnvSway * envH * envH * 0.24);
        }`);
  };
  mat.customProgramCacheKey = () => 'env-bark-v2';
  return mat;
}

const ProceduralTreeSystem = (() => {
  const species = TREE_SPECIES;
  const templates = {}, parts = {};
  for (const spec of species) {
    const custom = ENV_CONFIG.overrides.treeTemplates && ENV_CONFIG.overrides.treeTemplates[spec.id];
    const tpl = (custom && custom.trunkGeo && custom.foliageGeo)
      ? { trunkGeo: custom.trunkGeo, foliageGeo: custom.foliageGeo, crown: new THREE.Vector3(...(custom.crown || [0, spec.height * 0.66, 0])), height: custom.height || spec.height, clusters: 0, cards: 0 }
      : buildProceduralTree(spec);
    templates[spec.id] = tpl;
    const leafTex = FoliageTextures.leaf[spec.leaf];
    const cfg = { crown: tpl.crown, height: tpl.height, sway: spec.sway };
    parts[spec.id] = {
      foliageMat: makeFoliageMaterial(leafTex, cfg),
      depthMat: makeFoliageDepthMaterial(leafTex, cfg),
      barkMat: makeBarkMaterial(spec.bark, cfg)
    };
  }

  function buildPlacements() {
    const R = envRng(9001);
    const dens = Math.max(0.3, ENV_CONFIG.treeDensity || 1);
    const hero = { maple: [], broadleaf: [], birch: [], pine: [] };
    const forest = { broadleaf: [], pine: [] };
    const placed = [];
    const tooClose = (x, z, r) => {
      for (const p of placed) { const dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz < (p.r + r) * (p.r + r)) return true; }
      return false;
    };
    for (const side of [-1, 1]) {
      let z = ROUTE_Z0 - 34 + R() * 8;
      while (z < ROUTE_Z1 + 34) {
        z += (16.5 + R() * 5.2) / dens;
        if (envStationDist(z) < 33) continue;
        const x = side * (ROAD_HALF + 5.6 + R() * 3.6);
        if (!envClear(x, z, 2.2, true) || tooClose(x, z, 2.6)) continue;
        // Biome-appropriate species mix along route Z!
        const stF = clamp(z / SEG, 0, MAX_POS), r = R();
        let sp;
        if (stF < 2.5) sp = r < 0.45 ? 'broadleaf' : r < 0.78 ? 'birch' : 'pine';
        else if (stF < 3.6) sp = r < 0.65 ? 'pine' : 'birch'; // aurora fjord conifers
        else if (stF < 5.6) sp = r < 0.52 ? 'maple' : r < 0.80 ? 'birch' : 'broadleaf'; // golden/crimson autumn
        else if (stF < 6.8) sp = r < 0.62 ? 'broadleaf' : r < 0.88 ? 'maple' : 'birch'; // sakura blossoms
        else if (stF < 7.8) sp = r < 0.48 ? 'maple' : r < 0.82 ? 'broadleaf' : 'pine'; // copper gorge
        else sp = r < 0.74 ? 'pine' : 'birch'; // winter frosted evergreens!
        hero[sp].push({ x, z, s: 0.84 + R() * 0.36, rot: R() * 6.283, tint: R(), y: terrainHeightAt(x, z) });
        placed.push({ x, z, r: 3.0 });
      }
    }
    const forestTotal = Math.round(145 * dens);
    let tries = 0, added = 0;
    while (added < forestTotal && tries < 4500) {
      tries++;
      const side = R() < 0.5 ? -1 : 1;
      const z = ROUTE_Z0 - 34 + R() * (ROUTE_LEN + 68);
      if (envStationDist(z) < 33) continue;
      const x = side * (ROAD_HALF + 15.0 + Math.pow(R(), 1.2) * 82);
      if (!envClear(x, z, 2.6, true) || tooClose(x, z, 3.2)) continue;
      const stF = clamp(z / SEG, 0, MAX_POS);
      const sp = (stF >= 2.7 && stF < 3.7) || stF >= 7.8 ? (R() < 0.78 ? 'pine' : 'broadleaf') : (R() < 0.58 ? 'broadleaf' : 'pine');
      forest[sp].push({ x, z, s: 0.88 + R() * 0.44, rot: R() * 6.283, tint: R(), y: terrainHeightAt(x, z) });
      placed.push({ x, z, r: 3.4 });
      added++;
    }
    return { hero, forest };
  }
  const placements = buildPlacements();

  const _tm = new THREE.Matrix4(), _tp = new THREE.Vector3(), _tq = new THREE.Quaternion(), _ts = new THREE.Vector3(), _te = new THREE.Euler(), _tcol = new THREE.Color();
  const treeMeshes = [], heroTrunkMeshes = [];

  function makeInstanced(spec, list, layer, castShadow, isHero) {
    if (!list.length) return;
    const tpl = templates[spec.id], pt = parts[spec.id];
    const trunks = new THREE.InstancedMesh(tpl.trunkGeo, pt.barkMat, list.length);
    const foliage = new THREE.InstancedMesh(tpl.foliageGeo, pt.foliageMat, list.length);
    list.forEach((p, i) => {
      _tp.set(p.x, p.y, p.z); _te.set(0, p.rot, 0); _tq.setFromEuler(_te);
      const sy = p.s * (0.9 + ((p.tint * 5.7) % 1) * 0.22);
      _ts.set(p.s, sy, p.s);
      _tm.compose(_tp, _tq, _ts);
      trunks.setMatrixAt(i, _tm); foliage.setMatrixAt(i, _tm);
      // True per-station biome color (fixes uniform orange-brown autumn trees!)
      sampleBiomeFlora(p.z, p.tint, _tcol);
      foliage.setColorAt(i, _tcol);
      _tcol.setRGB(0.72 + ((p.tint * 3.1) % 1) * 0.26, 0.70 + ((p.tint * 3.1) % 1) * 0.24, 0.68 + ((p.tint * 3.1) % 1) * 0.24);
      trunks.setColorAt(i, _tcol);
    });
    if (trunks.instanceColor) trunks.instanceColor.needsUpdate = true;
    if (foliage.instanceColor) foliage.instanceColor.needsUpdate = true;
    for (const m of [trunks, foliage]) { m.frustumCulled = false; m.receiveShadow = castShadow; m.layers.set(layer); treeMeshes.push(m); roadExtra.add(m); }
    trunks.castShadow = false; foliage.castShadow = castShadow;
    foliage.customDepthMaterial = pt.depthMat;
    if (isHero) { heroTrunkMeshes.push(trunks); gardenTrees.push(trunks); }
  }
  const castShadow = !!ENV_CONFIG.shadow;
  for (const spec of species) makeInstanced(spec, placements.hero[spec.id] || [], 0, castShadow, true);
  for (const id of ['broadleaf', 'pine']) {
    const spec = species.find(s => s.id === id);
    makeInstanced(spec, placements.forest[id] || [], 1, false, false);
  }

  const stats = {
    hero: Object.values(placements.hero).reduce((a, b) => a + b.length, 0),
    forest: placements.forest.broadleaf.length + placements.forest.pine.length,
    clusters: species.reduce((a, s) => a + templates[s.id].clusters, 0),
    cards: species.reduce((a, s) => a + templates[s.id].cards, 0)
  };
  return { species, templates, parts, placements, meshes: treeMeshes, stats };
})();

/* ─────────────────────────────────────────────────────────────────────────
 * 模块 4 · InstancedGrassSystem —— Biome-Tinted Grass, Sedge, Bushes, Rocks & Litter
 * ───────────────────────────────────────────────────────────────────────── */
camera.layers.enable(1);

function buildGrassBladeGeometry(segments = 3) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const w = 0.5 * Math.pow(1 - t, 0.72);
    const z = 0.24 * t * t;
    pos.push(-w, t, z, w, t, z);
    uv.push(0, t, 1, t);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const grassMat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: {
    uTime: envU.uTime, uWind: envU.uWind, uWindDir: envU.uWindDir, uWindAmp: { value: 0.44 },
    uCarZ: envU.uCarZ, uCarX: envU.uCarX, uCarSpeed: envU.uCarSpeed,
    uGrassFade: envU.uGrassFade, uGrassWindow: envU.uGrassWindow,
    uSunCol: envU.uSunCol, uSunDir: envU.uSunDir, uFogCol: envU.uFogCol, uFogD: envU.uFogD,
    uNight: envU.uNight, uAccent: envU.uAccent,
    tHeight: envU.tHeight, uHeightTile: envU.uHeightTile,
    uHillFlat: envU.uHillFlat, uHillRamp: envU.uHillRamp, uHillOuter: envU.uHillOuter, uHillAmp: envU.uHillAmp
  },
  vertexShader: `
    uniform float uTime, uWind, uWindAmp, uCarZ, uCarX, uCarSpeed, uHeightTile, uHillFlat, uHillRamp, uHillOuter, uHillAmp;
    uniform vec2 uWindDir, uGrassFade, uGrassWindow;
    uniform sampler2D tHeight;
    varying float vT; varying float vSeed; varying vec3 vWPos;
    float ego_hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ego_noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(ego_hash(i), ego_hash(i + vec2(1.0, 0.0)), f.x), mix(ego_hash(i + vec2(0.0, 1.0)), ego_hash(i + vec2(1.0, 1.0)), f.x), f.y); }
    float ego_terrainY(vec2 p){
      float ax = abs(p.x);
      float mask = smoothstep(uHillFlat, uHillRamp, ax) * (1.0 - smoothstep(uHillOuter - 50.0, uHillOuter - 6.0, ax));
      float n = texture2D(tHeight, p / uHeightTile).r;
      float n2 = texture2D(tHeight, (p * 2.7 + vec2(40.0, 13.0)) / uHeightTile).r;
      return -0.16 + mask * ((n - 0.5) * 2.0 * uHillAmp + (n2 - 0.5) * 0.35 * mask);
    }
    void main(){
      vec3 baseT = instanceMatrix[3].xyz;
      vec4 lv = instanceMatrix * vec4(position, 1.0);
      vec3 local = lv.xyz - baseT;
      float windowStart = uCarZ - uGrassWindow.x;
      float wz = mod(baseT.z - windowStart, uGrassWindow.y) + windowStart;
      float wx = baseT.x;
      float seed = ego_hash(floor(baseT.xz * 17.3) + 3.1);
      float forward = wz - uCarZ;
      float fade = 1.0 - smoothstep(uGrassFade.x, uGrassFade.y, forward);
      fade *= smoothstep(-uGrassWindow.x, -uGrassWindow.x + 4.0, forward);
      float stD = abs(mod(wz + ${(SEG / 2).toFixed(1)}, ${SEG.toFixed(1)}) - ${(SEG / 2).toFixed(1)});
      fade *= smoothstep(14.0, 21.0, stD);
      float hy = ego_terrainY(vec2(wx, wz));
      float t = uTime * uWind;
      float w1 = ego_noise(vec2(wx * 0.055 - t * 0.55, wz * 0.042 - t * 0.34));
      float w2 = ego_noise(vec2(wx * 0.17 - t * 0.92, wz * 0.14 - t * 0.63));
      float wave = smoothstep(0.24, 0.86, w1 * 0.72 + w2 * 0.28);
      float bend = uv.y * uv.y;
      float lean = (0.14 + wave * 0.78) * (0.55 + 0.45 * seed) * uWindAmp * 0.62;
      vec2 offs = uWindDir * (bend * lean);
      float speedK = smoothstep(14.0, 52.0, uCarSpeed);
      float wake = exp(-pow((wz - uCarZ + 1.2) / 7.2, 2.0)) * exp(-max(0.0, abs(wx - uCarX) - 4.5) / 11.0) * speedK;
      offs.x += sign(wx) * (wake * bend * 0.85);
      local.y *= fade; local.z *= fade;
      vec3 wp = vec3(wx + local.x + offs.x * fade, hy + local.y - wake * bend * 0.14 * fade, wz + local.z + offs.y * fade);
      vT = uv.y; vSeed = seed; vWPos = wp;
      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 uSunCol, uSunDir, uFogCol, uAccent;
    uniform float uFogD, uNight;
    varying float vT; varying float vSeed; varying vec3 vWPos;
    ${BIOME_GROUND_GLSL}
    void main(){
      vec3 bCol = biomeGroundTint(vWPos.z);
      float s = clamp(vWPos.z / ${SEG.toFixed(1)}, 0.0, ${MAX_POS.toFixed(1)});
      float frost = smoothstep(8.0, 10.1, s);
      vec3 rootCol = bCol * 0.24;
      vec3 midCol  = bCol * (0.95 + 0.28 * vSeed);
      vec3 tipCol  = mix(bCol * 1.55, vec3(0.84, 0.90, 0.98), frost * 0.58 + 0.12 * vSeed);
      vec3 col = mix(rootCol, midCol, smoothstep(0.0, 0.55, vT));
      col = mix(col, tipCol, smoothstep(0.42, 1.0, vT));
      col *= 0.82 + 0.34 * vT;
      vec3 V = normalize(cameraPosition - vWPos);
      float back = pow(clamp(dot(V, -normalize(uSunDir)), 0.0, 1.0), 2.0);
      vec3 light = uSunCol * (0.48 + vT * 0.32 + back * 0.52) + vec3(0.06, 0.07, 0.09);
      col *= light;
      col += uSunCol * back * vT * 0.18;
      col = mix(col, col * (1.0 + uAccent * 0.22), 0.07);
      col *= 1.0 - uNight * 0.62;
      float dist = length(vWPos - cameraPosition);
      float fog = 1.0 - exp(-uFogD * uFogD * dist * dist);
      col = mix(col, uFogCol, clamp(fog, 0.0, 0.97));
      gl_FragColor = vec4(col, 1.0);
    }`
});

const GRASS_COUNT = Math.round(envClamp(ENV_CONFIG.grassCount, 6000, 40000));
const _gm = new THREE.Matrix4(), _gp = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gs = new THREE.Vector3(), _ge = new THREE.Euler();
const grassMesh = (() => {
  const geo = buildGrassBladeGeometry(3);
  const mesh = new THREE.InstancedMesh(geo, grassMat, GRASS_COUNT);
  const R = envRng(5051), L = ENV_CONFIG.grassWindow[1];
  for (let i = 0; i < GRASS_COUNT; i++) {
    const side = (i & 1) ? 1 : -1;
    let xo, h, w;
    if (R() < 0.055) { xo = 0.6 + R() * 1.35; h = 0.18 + R() * 0.26; w = 0.036 + R() * 0.034; }
    else {
      const rr = Math.pow(R(), 2.05);
      xo = 1.02 + rr * 44.0 + R() * 0.3;
      h = 0.32 + R() * 0.52 + (1.0 - Math.min(1, rr * 1.4)) * 0.09;
      w = 0.042 + R() * 0.042;
    }
    const x = side * (ROAD_HALF + Math.min(xo, 70)), z = R() * L;
    _gm.compose(_gp.set(x, 0, z), _gq.setFromEuler(_ge.set(0, R() * 6.283, 0)), _gs.set(w, h, h));
    mesh.setMatrixAt(i, _gm);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false; mesh.layers.set(1); mesh.renderOrder = 1;
  scene.add(mesh);
  return mesh;
})();

function buildCrossedCardGeometry(w, h, planes = 2, segW = 1, segH = 3) {
  const pos = [], uv = [], idx = [];
  for (let p = 0; p < planes; p++) {
    const a = p * Math.PI / planes, ca = Math.cos(a), sa = Math.sin(a);
    const base = pos.length / 3, cols = segW + 1;
    for (let j = 0; j <= segH; j++) {
      const fv = j / segH, ly = fv * h, bend = Math.sin(fv * Math.PI) * 0.06 * h;
      for (let i = 0; i <= segW; i++) {
        const fu = i / segW, lx = (fu - 0.5) * w;
        pos.push(lx * ca + bend * (-sa), ly, lx * sa + bend * ca);
        uv.push(fu, fv);
      }
    }
    for (let j = 0; j < segH; j++) for (let i = 0; i < segW; i++) {
      const a0 = base + j * cols + i, b0 = a0 + 1, c0 = a0 + cols, d0 = c0 + 1;
      idx.push(a0, c0, b0, b0, c0, d0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const sedgeMat = (() => {
  const mat = new THREE.MeshStandardMaterial({ map: FoliageTextures.sedge, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9, metalness: 0, color: 0xffffff, envMapIntensity: 0.2 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uEnvTime: envU.uTime, uEnvWind: envU.uWind, uEnvWindDir: envU.uWindDir });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uEnvTime, uEnvWind; uniform vec2 uEnvWindDir;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec3 envIW = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 envWD = normalize(vec3(uEnvWindDir.x, 0.0, uEnvWindDir.y));
          vec2 envLD = normalize(vec2(dot(envWD, normalize(instanceMatrix[0].xyz)), dot(envWD, normalize(instanceMatrix[2].xyz))) + vec2(1e-4, 0.0));
          float envPhase = envIW.x * 0.21 + envIW.z * 0.137;
          float envH = clamp(position.y / 1.45, 0.0, 1.0);
          float envWave = sin(uEnvTime * uEnvWind * 0.85 + envPhase) * 0.6 + sin(uEnvTime * uEnvWind * 0.43 + envPhase * 1.7) * 0.4;
          transformed.xz += envLD * (envWave * envH * envH * 0.3);
        }`);
  };
  mat.customProgramCacheKey = () => 'env-sedge-v2';
  return mat;
})();
const SEDGE_COUNT = 380;
const sedgeMesh = (() => {
  const geo = buildCrossedCardGeometry(1.05, 1.45, 2, 1, 3);
  const mesh = new THREE.InstancedMesh(geo, sedgeMat, SEDGE_COUNT);
  const R = envRng(6067), col = new THREE.Color();
  let placed = 0, tries = 0;
  while (placed < SEDGE_COUNT && tries < 4500) {
    tries++;
    const side = R() < 0.5 ? -1 : 1;
    const z = ROUTE_Z0 - 20 + R() * (ROUTE_LEN + 40);
    if (envStationDist(z) < 24) continue;
    const xo = R() < 0.55 ? 1.35 + R() * 1.45 : 3.8 + R() * 2.8;
    const x = side * (ROAD_HALF + xo);
    if (!envClear(x, z, 0.6, true)) continue;
    const sc = 0.72 + R() * 0.62;
    _gm.compose(_gp.set(x, terrainHeightAt(x, z), z), _gq.setFromEuler(_ge.set(0, R() * 6.283, 0)), _gs.set(sc, sc * (0.85 + R() * 0.3), sc));
    mesh.setMatrixAt(placed, _gm);
    sampleBiomeFlora(z, R(), col);
    col.lerp(new THREE.Color('#dde2e6'), z > 1200 ? 0.55 : 0.25);
    mesh.setColorAt(placed, col);
    placed++;
  }
  mesh.count = placed;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.layers.set(1);
  roadExtra.add(mesh);
  return mesh;
})();

function buildBushTemplate() {
  const R = envRng(7187);
  const out = { pos: [], uv: [], flex: [], rank: [], center: [], idx: [] };
  const clusters = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.283 + R() * 0.6, rr = 0.18 + R() * 0.38;
    clusters.push({ p: new THREE.Vector3(Math.cos(a) * rr, 0.3 + R() * 0.32, Math.sin(a) * rr), d: new THREE.Vector3(0, 1, 0), s: 0.8 + R() * 0.35 });
  }
  clusters.push({ p: new THREE.Vector3(0, 0.46, 0), d: new THREE.Vector3(0, 1, 0), s: 1.0 });
  for (const cl of clusters) appendTreeCards(out, cl, 6, 0.52, R, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
  g.setAttribute('aCardFlex', new THREE.Float32BufferAttribute(out.flex, 1));
  g.setAttribute('aCardRank', new THREE.Float32BufferAttribute(out.rank, 1));
  g.setAttribute('aCardCenter', new THREE.Float32BufferAttribute(out.center, 3));
  g.setIndex(out.idx); g.computeVertexNormals();
  return g;
}
const BUSH_COUNT = 220;
const bushMesh = (() => {
  const geo = buildBushTemplate();
  const cfg = { crown: new THREE.Vector3(0, 0.45, 0), height: 1.2, sway: 0.34 };
  const mat = makeFoliageMaterial(FoliageTextures.leaf.broadleaf, cfg, 'env-bush-foliage-v2');
  const mesh = new THREE.InstancedMesh(geo, mat, BUSH_COUNT);
  const R = envRng(8291), col = new THREE.Color();
  let placed = 0, tries = 0;
  while (placed < BUSH_COUNT && tries < 4000) {
    tries++;
    const side = R() < 0.5 ? -1 : 1;
    const z = ROUTE_Z0 - 20 + R() * (ROUTE_LEN + 40);
    if (envStationDist(z) < 24) continue;
    const x = side * (ROAD_HALF + 1.85 + Math.pow(R(), 1.4) * 8.6);
    if (!envClear(x, z, 1.1, true)) continue;
    const sc = 0.65 + R() * 0.68;
    _gm.compose(_gp.set(x, terrainHeightAt(x, z), z), _gq.setFromEuler(_ge.set(0, R() * 6.283, 0)), _gs.set(sc * (0.9 + R() * 0.35), sc * (0.82 + R() * 0.3), sc * (0.9 + R() * 0.35)));
    mesh.setMatrixAt(placed, _gm);
    sampleBiomeFlora(z, R(), col);
    mesh.setColorAt(placed, col);
    placed++;
  }
  mesh.count = placed;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
  roadExtra.add(mesh);
  return mesh;
})();

function buildRockGeometry() {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const pos = g.attributes.position, n = pos.count;
  const cols = new Float32Array(n * 3);
  const rock = new THREE.Color('#686d76'), moss = new THREE.Color('#4a5846'), dark = new THREE.Color('#2c3038');
  const tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len, ny = y / len, nz = z / len;
    const n1 = Math.sin(nx * 7.3 + ny * 11.7 + nz * 5.1) * 0.5 + 0.5;
    const n2 = Math.sin(nx * 19.1 + ny * 23.3 - nz * 17.7) * 0.5 + 0.5;
    const rad = 1 + 0.24 * n1 + 0.1 * n2;
    pos.setXYZ(i, nx * rad, ny * rad * 0.80, nz * rad);
    const mossK = envClamp((ny * 0.55 + 0.45) * (0.55 + n1 * 0.65) - 0.32, 0, 1);
    tmp.copy(rock).lerp(dark, 0.25 + 0.3 * (1 - n1)).lerp(moss, mossK * 0.58);
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}
const ROCK_COUNT = 110;
const rockMesh = (() => {
  const mesh = new THREE.InstancedMesh(buildRockGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.04, color: 0xffffff, envMapIntensity: 0.28 }), ROCK_COUNT);
  const R = envRng(9311), col = new THREE.Color();
  let placed = 0, tries = 0;
  while (placed < ROCK_COUNT && tries < 3600) {
    tries++;
    const side = R() < 0.5 ? -1 : 1;
    const z = ROUTE_Z0 - 20 + R() * (ROUTE_LEN + 40);
    if (envStationDist(z) < 22) continue;
    const x = side * (ROAD_HALF + 3.9 + Math.pow(R(), 1.4) * 40);
    if (!envClear(x, z, 1.5, true)) continue;
    const sc = 0.28 + Math.pow(R(), 1.8) * 1.25;
    _gm.compose(_gp.set(x, terrainHeightAt(x, z) + sc * 0.18, z), _gq.setFromEuler(_ge.set(R() * 0.5, R() * 6.283, R() * 0.5)), _gs.set(sc * (0.8 + R() * 0.6), sc * (0.55 + R() * 0.4), sc * (0.8 + R() * 0.6)));
    mesh.setMatrixAt(placed, _gm);
    const wg = 0.78 + R() * 0.24;
    col.setRGB(wg, wg * 0.99, wg * (z > 1200 ? 1.08 : 0.96));
    mesh.setColorAt(placed, col);
    placed++;
  }
  mesh.count = placed;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.layers.set(1);
  roadExtra.add(mesh);
  return mesh;
})();

const LEAF_SWARM_N = 52;
const LEAF_STATIC_N = Math.round(envClamp(ENV_CONFIG.leafLitter, 400, 3000));
const LEAF_TOTAL = LEAF_STATIC_N + LEAF_SWARM_N;
const fallLeafPalette = ['#d99a32', '#c97626', '#b8551f', '#a53a1f', '#d6a13c', '#9c3a1e'];
const leafSwarm = [];
const leafMesh = (() => {
  const geo = new THREE.PlaneGeometry(0.24, 0.20, 1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ map: FoliageTextures.fallenLeaf, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, color: 0xffffff, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.InstancedMesh(geo, mat, LEAF_TOTAL);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const R = envRng(10429), col = new THREE.Color();
  for (let i = 0; i < LEAF_STATIC_N; i++) {
    const side = R() < 0.5 ? -1 : 1;
    const xo = -0.5 + Math.pow(R(), 1.35) * 5.6;
    const x = side * (ROAD_HALF + xo);
    const z = ROUTE_Z0 + R() * ROUTE_LEN;
    const y = xo < 0.02 ? 0.024 : (xo < 0.44 ? 0.196 : -0.138);
    const sc = 0.82 + R() * 0.8;
    _gm.compose(_gp.set(x, y, z), _gq.setFromEuler(_ge.set((R() - 0.5) * 0.18, R() * 6.283, (R() - 0.5) * 0.18)), _gs.set(sc, sc, sc));
    mesh.setMatrixAt(i, _gm);
    sampleBiomeFlora(z, R(), col);
    if (z > 840 && z < 1030) col.set(R() < 0.6 ? '#f4a8c4' : '#ffe2ec'); // sakura petals!
    else if (z > 1220) col.set(R() < 0.7 ? '#dce8f6' : '#a8c2d8');       // winter frost chips
    mesh.setColorAt(i, col);
  }
  for (let i = 0; i < LEAF_SWARM_N; i++) {
    leafSwarm.push({ x: 0, y: 0.4, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, tilt: 0, spin: 0, s: 1, phase: R() * 6.283 });
    col.set(fallLeafPalette[Math.floor(R() * fallLeafPalette.length)]);
    mesh.setColorAt(LEAF_STATIC_N + i, col);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.layers.set(1);
  roadExtra.add(mesh);
  return mesh;
})();
function envRespawnSwarmLeaf(l, carZ) {
  const side = Math.random() < 0.5 ? -1 : 1;
  l.x = side * (ROAD_HALF - 1.4 + Math.random() * 4.6);
  l.z = carZ + 10 + Math.random() * 70;
  l.y = 0.05 + Math.random() * 1.4;
  l.vx = (Math.random() - 0.5) * 0.8; l.vy = 0; l.vz = 0;
  l.rot = Math.random() * 6.283; l.tilt = (Math.random() - 0.5) * 0.5; l.spin = (Math.random() - 0.5) * 3;
  l.s = 0.85 + Math.random() * 0.65;
}
function updateEnvLeafSwarm(dt, t, carZ, sp) {
  const wd = envU.uWindDir.value, wind = ENV_CONFIG.windSpeed;
  const speedK = envMathSmooth(14, 52, sp);
  for (let i = 0; i < LEAF_SWARM_N; i++) {
    const l = leafSwarm[i];
    if (!l._init) { envRespawnSwarmLeaf(l, carZ); l._init = true; }
    if (l.z < carZ - 24 || l.z > carZ + 96) envRespawnSwarmLeaf(l, carZ);
    const groundY = Math.abs(l.x) < ROAD_HALF ? 0.028 : terrainHeightAt(l.x, l.z) + 0.03;
    const wakeK = Math.exp(-Math.pow((l.z - carZ - 1.6) / 6.8, 2)) * Math.exp(-Math.max(0, Math.abs(l.x - CAR_X) - 4.5) / 9.5) * speedK;
    if (l.y > groundY + 0.015) {
      l.vy -= 2.4 * dt;
      l.x += (wd.x * wind * 1.1 + l.vx + Math.sin(t * 2.3 + l.phase) * 0.7) * dt;
      l.z += (wd.y * wind * 1.1 + l.vz + Math.cos(t * 1.9 + l.phase) * 0.5) * dt;
      l.y += l.vy * dt; l.vx *= (1 - 0.55 * dt); l.vz *= (1 - 0.4 * dt); l.rot += l.spin * dt; l.tilt *= (1 - 0.6 * dt);
    }
    if (wakeK > 0.02) {
      if (l.y <= groundY + 0.04) l.vy += wakeK * 5.2;
      l.vy += wakeK * (4.4 + Math.sin(t * 9 + i) * 1.4) * dt;
      l.vx += Math.sign(l.x || 1) * wakeK * 5.5 * dt;
      l.vz += (2.0 + Math.max(0, sp - 24) * 0.08) * wakeK * dt;
      l.spin += wakeK * 6.5 * dt; l.tilt += wakeK * 2.2 * dt;
    }
    if (l.y < groundY) { l.y = groundY; l.vy = 0; l.vx *= 0.8; l.vz *= 0.8; l.tilt *= 0.85; l.spin *= 0.85; }
    const lift = Math.abs(l.y - groundY) > 0.035;
    _gm.compose(
      _gp.set(l.x, l.y, l.z),
      _gq.setFromEuler(_ge.set(l.tilt + (lift ? Math.sin(t * 5.2 + l.phase) * 0.55 : 0), l.rot, l.tilt * 0.7)),
      _gs.set(l.s, l.s, l.s)
    );
    leafMesh.setMatrixAt(LEAF_STATIC_N + i, _gm);
  }
  leafMesh.instanceMatrix.needsUpdate = true;
}
function envMathSmooth(a, b, x) { const t = envClamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

/* ─────────────────────────────────────────────────────────────────────────
 * 模块 5 · DistantForestBelt —— 1 Draw Call Soft Organic Layered Conifers
 *          (replaces the 1,850 boxy 4-sided pyramids removed from 08-car.js!)
 * ───────────────────────────────────────────────────────────────────────── */
{
  const DF_COUNT = 880;
  const dfGeo = buildCrossedCardGeometry(1.0, 1.0, 2, 1, 1);
  const dfMat = new THREE.MeshStandardMaterial({
    map: FoliageTextures.distantConifer,
    alphaTest: 0.24,
    side: THREE.DoubleSide,
    roughness: 0.94,
    metalness: 0,
    envMapIntensity: 0.14
  });
  dfMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uEnvSunDir: envU.uSunDir, uEnvSunCol: envU.uSunCol, uEnvNight: envU.uNight, uEnvFogCol: envU.uFogCol });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDFPos; varying float vDFSnow; varying float vDFH;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 dfCenter = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vDFPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vDFSnow = smoothstep(7.9, 9.8, dfCenter.z / ${SEG.toFixed(1)});
        vDFH = uv.y;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uEnvSunDir, uEnvSunCol, uEnvFogCol; uniform float uEnvNight;\nvarying vec3 vDFPos; varying float vDFSnow; varying float vDFH;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 0.68 + 0.34 * vDFH;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.95), smoothstep(0.58, 0.96, vDFH) * vDFSnow * 0.58);`)
      .replace('#include <opaque_fragment>', `
        {
          vec3 dfV = normalize(cameraPosition - vDFPos);
          float dfRim = pow(clamp(dot(dfV, -normalize(uEnvSunDir)), 0.0, 1.0), 2.8) * vDFH;
          outgoingLight += diffuseColor.rgb * uEnvSunCol * dfRim * 0.24 * (1.0 - uEnvNight * 0.68);
          // Blend distant conifer silhouettes softly into valley mist
          outgoingLight = mix(outgoingLight, uEnvFogCol * 0.82, 0.28 + (1.0 - vDFH) * 0.16);
        }
        #include <opaque_fragment>`);
  };
  dfMat.customProgramCacheKey = () => 'env-dist-conifer-v2';
  const dfMesh = new THREE.InstancedMesh(dfGeo, dfMat, DF_COUNT);
  const R = envRng(31193), col = new THREE.Color();
  for (let i = 0; i < DF_COUNT; i++) {
    const side = i % 2 ? 1 : -1;
    const z = ROUTE_Z0 - 240 + R() * (ROUTE_LEN + 480);
    const x = side * (118 + Math.pow(R(), 1.15) * 185);
    const h = 11 + R() * 14, w = h * (0.48 + R() * 0.22);
    _gm.compose(_gp.set(x, -0.45, z), _gq.setFromEuler(_ge.set(0, R() * Math.PI, 0)), _gs.set(w, h, w));
    dfMesh.setMatrixAt(i, _gm);
    sampleBiomeFlora(z, R(), col);
    col.multiplyScalar(0.75 + R() * 0.28);
    dfMesh.setColorAt(i, col);
  }
  if (dfMesh.instanceColor) dfMesh.instanceColor.needsUpdate = true;
  dfMesh.frustumCulled = false; dfMesh.layers.set(1);
  scene.add(dfMesh);
}

/* ─────────────────────────────────────────────────────────────────────────
 * 模块 6 · ArchitectureBackdrop —— Hillside Studios, City Skyline & 5 Highway Gantries
 *          (lean merged/instanced draw calls, zero duplicate boxy houses!)
 * ───────────────────────────────────────────────────────────────────────── */
let _skylineBeaconData = null, _skylineBeacons = null, _skylineWinMat = null, _cabinWinMat = null;
{
  const R = envRng(77213);

  /* A) Varied Architectural Hillside Cabins & Modern Glass Studios (2 draw calls total!) */
  const verts = [], cols = [], lit = [], litCols = [];
  const pushTri = (arr, carr, a, b, c, cr, cg, cb) => {
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (let k = 0; k < 3; k++) carr.push(cr, cg, cb);
  };
  const pushQuad = (arr, carr, a, b, c, d, col, shade = 1) => {
    pushTri(arr, carr, a, b, c, col.r * shade, col.g * shade, col.b * shade);
    pushTri(arr, carr, a, c, d, col.r * shade, col.g * shade, col.b * shade);
  };
  const wallPals = [0x3d3834, 0x4c4640, 0x323946, 0x5c524a, 0x2c323c, 0x6c655d];
  const roofPals = [0x1c212b, 0x2b2422, 0x202b32, 0x382824];
  const cWall = new THREE.Color(), cRoof = new THREE.Color(), cWin = new THREE.Color(), cBase = new THREE.Color(0x23262e);
  for (const side of [-1, 1]) {
    for (let iz = -1; iz <= 8; iz++) {
      if ((iz + side) % 4 === 0) continue;
      const bz = (iz + 0.35 + R() * 0.4) * SEG, bx = 92 + R() * 98;
      const n = 3 + Math.floor(R() * 4);
      for (let j = 0; j < n; j++) {
        const z = bz + (j - n * 0.5) * (12 + R() * 5);
        const x = side * (bx + (R() - 0.5) * 28);
        const w = 3.8 + R() * 3.8, d = 2.6 + R() * 2.4, levels = R() < 0.36 ? 2 : 1;
        const h = levels * 2.9 + 0.6, ridge = h + w * (0.30 + R() * 0.16), ang = (R() - 0.5) * 0.65;
        const co = Math.cos(ang), si = Math.sin(ang);
        const p = (a, b, c) => [x - side * co * c + si * a, b - 0.16, z + co * a + side * si * c];
        cWall.set(wallPals[Math.floor(R() * wallPals.length)]);
        cRoof.set(roofPals[Math.floor(R() * roofPals.length)]);
        if (iz >= 7) cRoof.lerp(new THREE.Color('#c8d4e4'), 0.55); // snow-dusted winter roofs!
        cWin.set(R() < 0.72 ? 0xffcb80 : 0xa0dcff);
        // Dark plinth foundation
        pushQuad(verts, cols, p(-w * 1.04, 0, d * 1.04), p(w * 1.04, 0, d * 1.04), p(w * 1.04, 0.38, d * 1.04), p(-w * 1.04, 0.38, d * 1.04), cBase, 0.9);
        for (const s of [-1, 1]) {
          const b = s * d, a = s * w;
          pushQuad(verts, cols, p(-w, 0.38, b), p(w, 0.38, b), p(w, h, b), p(-w, h, b), cWall, 0.92);
          pushTri(verts, cols, p(-w, h, b), p(w, h, b), p(0, ridge, b), cWall.r * 0.78, cWall.g * 0.78, cWall.b * 0.78);
          pushQuad(verts, cols, p(a, 0.38, -d), p(a, 0.38, d), p(a, h, d), p(a, h, -d), cWall, 0.68);
          // Generous overhanging architectural eaves
          pushQuad(verts, cols, p(a * 1.18, h - 0.24, -d - 0.65), p(a * 1.18, h - 0.24, d + 0.65), p(0, ridge + 0.14, d + 0.65), p(0, ridge + 0.14, -d - 0.65), cRoof, 1.0);
        }
        // Horizontal architectural warm window bands facing road
        for (let lv = 0; lv < levels; lv++) {
          const y0 = 0.95 + lv * 2.85, y1 = y0 + 1.32;
          const xL = -w * (0.45 + R() * 0.32), xR = w * (0.45 + R() * 0.32);
          if (R() > 0.22) pushQuad(lit, litCols, p(xL, y0, d + 0.06), p(xR, y0, d + 0.06), p(xR, y1, d + 0.06), p(xL, y1, d + 0.06), cWin, 0.55 + R() * 0.55);
        }
      }
    }
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  cGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  cGeo.computeVertexNormals();
  const cMesh = new THREE.Mesh(cGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.08, side: THREE.DoubleSide }));
  cMesh.layers.set(1); scene.add(cMesh);

  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.Float32BufferAttribute(lit, 3));
  lGeo.setAttribute('color', new THREE.Float32BufferAttribute(litCols, 3));
  _cabinWinMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: hdr('#ffffff', 0.95) });
  const lMesh = new THREE.Mesh(lGeo, _cabinWinMat);
  lMesh.layers.set(1); scene.add(lMesh);

  /* B) Layered Distant Skyscraper City Skyline Silhouettes (2 draw calls!) */
  const TOWERS = 135;
  const tGeo = new THREE.BoxGeometry(1, 1, 1); tGeo.translate(0, 0.5, 0);
  _skylineWinMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: envU.uTime, uFogCol: envU.uFogCol, uFogD: envU.uFogD, uNight: envU.uNight
    },
    vertexShader: `
      varying vec3 vW; varying vec3 vL; varying vec3 vN; varying float vSeed;
      void main() {
        vL = position;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vec3 base = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vSeed = fract(sin(dot(base.xz, vec2(12.9898, 78.233))) * 43758.5453);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uFogD, uNight;
      uniform vec3 uFogCol;
      varying vec3 vW; varying vec3 vL; varying vec3 vN; varying float vSeed;
      float th(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        // Dark matte anodized glass skyscraper silhouette + ground-level AO
        float baseAO = 0.52 + 0.48 * smoothstep(0.0, 26.0, vW.y);
        vec3 base = vec3(0.036, 0.048, 0.076) * (0.68 + 0.50 * vSeed) * baseAO;
        // Fine dense photographic office window grid (~2.5x finer than R1!)
        float wall = 1.0 - step(0.55, abs(vN.y));
        float row = floor(vW.y / 1.9);
        float horiz = (abs(vN.x) > 0.5 ? vW.z : vW.x);
        float colU = floor(horiz / 1.35);
        vec2 winId = vec2(colU, row) + vSeed * 91.0;
        float wy = fract(vW.y / 1.9);
        float wx = fract(horiz / 1.35);
        float gridMask = smoothstep(0.24, 0.34, wy) * smoothstep(0.82, 0.70, wy) * smoothstep(0.18, 0.28, wx) * smoothstep(0.82, 0.72, wx);
        // Dark mechanical floors every ~14 levels break up repetition
        float mechFloor = 1.0 - step(13.2, mod(row + floor(vSeed * 10.0), 14.0));
        float floorBand = step(0.36, th(vec2(row, vSeed * 13.7)));
        float roomOcc = step(0.58, th(winId)) * (0.55 + 0.45 * th(winId + 17.3));
        float lit = roomOcc * floorBand * mechFloor * gridMask * wall;
        // Mix warm amber + soft ivory with occasional cool accent offices
        vec3 warm = vec3(1.0, 0.76, 0.44);
        vec3 ivory = vec3(0.95, 0.92, 0.84);
        vec3 cool = vec3(0.42, 0.80, 1.0);
        float palettePick = th(vec2(row * 1.3, colU * 0.17 + vSeed * 29.0));
        vec3 wCol = palettePick < 0.48 ? warm : (palettePick < 0.80 ? ivory : cool);
        // Razor-thin vertical parapet trim only (matte dark flat roof tops!)
        float trim = wall * smoothstep(0.986, 0.998, vL.y) * (0.55 + 0.35 * sin(uTime * 0.7 + vSeed * 6.28));
        vec3 cAccent = vSeed > 0.60 ? vec3(0.45, 0.78, 1.0) : vec3(1.0, 0.82, 0.46);
        vec3 col = base + wCol * lit * (0.18 + 0.68 * uNight) + cAccent * trim * (0.20 + 0.48 * uNight);
        float d = length(vW - cameraPosition);
        float fog = 1.0 - exp(-uFogD * uFogD * d * d * 0.64);
        col = mix(col, uFogCol * (0.72 + 0.22 * uNight), clamp(fog, 0.0, 0.92));
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const skyline = new THREE.InstancedMesh(tGeo, _skylineWinMat, TOWERS);
  const bGeo = new THREE.SphereGeometry(0.48, 6, 4);
  _skylineBeacons = new THREE.InstancedMesh(bGeo, new THREE.MeshBasicMaterial({ color: hdr('#ff3248', 3.6) }), TOWERS);
  _skylineBeaconData = [];
  for (let i = 0; i < TOWERS; i++) {
    const isHorizon = i >= 110;
    let x, z, h, w, d;
    if (isHorizon) {
      // Flank distant skyscrapers framing the finale horizon (keep center |x| < 130 clear for arch & stars!)
      const side = i % 2 ? 1 : -1;
      x = side * (145 + R() * 260);
      z = ROUTE_Z1 - 60 + R() * 240;
      h = 65 + Math.pow(R(), 0.75) * 165;
      w = 18 + R() * 22; d = 18 + R() * 22;
    } else {
      const side = i % 2 ? 1 : -1;
      const tProg = R();
      z = lerp(920, ROUTE_Z1 + 120, tProg);
      x = side * (168 + R() * 205);
      // Gradually grows from quiet Oct outskirts into towering Dec metropolis!
      const actScale = smooth(880, 1650, z);
      h = lerp(24, 155, Math.pow(R(), 0.85)) * (0.35 + 0.78 * actScale);
      w = 14 + R() * 20; d = 14 + R() * 20;
    }
    setInst(skyline, i, x, -0.5, z, w, h, d, 0);
    setInst(_skylineBeacons, i, x, h - 0.1, z, 1, 1, 1, 0);
    _skylineBeaconData.push({ x, y: h - 0.1, z, ph: R() * 6.28 });
  }
  skyline.frustumCulled = _skylineBeacons.frustumCulled = false;
  skyline.layers.set(1); _skylineBeacons.layers.set(1);
  scene.add(skyline, _skylineBeacons);

  /* C) 5 Monumental Overhead Steel-Truss Highway Gantries Spanning All 6 Lanes */
  const GANTRIES = [
    { z: 58,   kicker: 'ACT I  ·  AUG 2026',    title: '琉璃觉醒 & 硬核造物周  →',   ver: 'v0.2 – v0.6',  acc: '#4cc9f0' },
    { z: 370,  kicker: 'ACT II  ·  SEP 2026',   title: 'WebWallGL 1.0 & 154日  →',  ver: 'v0.7 – v1.1',  acc: '#00f5d4' },
    { z: 682,  kicker: 'ACT III  ·  OCT 2026',  title: '双语侧栏 · 模型娘 · 八包  →', ver: 'v1.2 – v1.4',  acc: '#f472b6' },
    { z: 1150, kicker: 'ACT IV  ·  NOV–DEC',    title: 'TRENDSHIFT #5 & 创意工坊 →', ver: 'v1.4.3 – 1.5', acc: '#60a5fa' },
    { z: 1618, kicker: 'FINALE  ·  2026.12.18', title: '10,000 STARS AHEAD  ↑',     ver: '万星加冕',     acc: '#ffd859' }
  ];
  const gPos = [], gIdx = [];
  let gVBase = 0;
  const addBoxVerts = (cx, cy, cz, sx, sy, sz) => {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const b = gVBase;
    gPos.push(
      x0,y0,z0, x1,y0,z0, x1,y1,z0, x0,y1,z0,
      x0,y0,z1, x1,y0,z1, x1,y1,z1, x0,y1,z1
    );
    const faces = [
      [0,2,1],[0,3,2], [4,5,6],[4,6,7],
      [0,1,5],[0,5,4], [2,3,7],[2,7,6],
      [0,4,7],[0,7,3], [1,2,6],[1,6,5]
    ];
    for (const f of faces) gIdx.push(b + f[0], b + f[1], b + f[2]);
    gVBase += 8;
  };
  const gMat = new THREE.MeshStandardMaterial({ color: 0x262d3c, roughness: 0.36, metalness: 0.85, envMapIntensity: 1.0 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const beacons = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.22, 0.22), beaconMat, GANTRIES.length * 4);
  const bcTmp = new THREE.Color();
  let bIdx = 0;
  GANTRIES.forEach(gt => {
    const z = gt.z, X = ROAD_HALF + 2.2, H = 10.6;
    // Twin steel legs + cross bracing
    for (const s of [-1, 1]) {
      addBoxVerts(s * X, H / 2, z - 0.55, 0.48, H, 0.48);
      addBoxVerts(s * X, H / 2, z + 0.55, 0.48, H, 0.48);
      addBoxVerts(s * X, 0.25, z, 1.4, 0.7, 2.0);
      for (let y = 1.6; y < H; y += 2.2) addBoxVerts(s * X, y, z, 0.22, 0.22, 1.2);
    }
    // Overhead box-truss chords + vertical struts spanning all 6 lanes
    const span = X * 2 + 1.0;
    addBoxVerts(0, H, z - 0.55, span, 0.38, 0.38);
    addBoxVerts(0, H, z + 0.55, span, 0.38, 0.38);
    addBoxVerts(0, H + 1.65, z - 0.55, span, 0.34, 0.34);
    addBoxVerts(0, H + 1.65, z + 0.55, span, 0.34, 0.34);
    for (let x = -X; x <= X + 0.1; x += 3.85) {
      addBoxVerts(x, H + 0.82, z - 0.55, 0.20, 1.65, 0.20);
      addBoxVerts(x, H + 0.82, z + 0.55, 0.20, 1.65, 0.20);
      addBoxVerts(x, H, z, 0.18, 0.18, 1.2);
      addBoxVerts(x, H + 1.65, z, 0.18, 0.18, 1.2);
    }
    // Crisp high-res highway matrix LED signboard centered over the highway
    const tex = canvasTex(1024, 224, (c, w, h) => {
      rr(c, 6, 6, w - 12, h - 12, 14);
      c.fillStyle = '#070b16'; c.fill();
      c.strokeStyle = gt.acc; c.lineWidth = 5; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.03)';
      for (let y = 12; y < h - 12; y += 6) c.fillRect(12, y, w - 24, 2);
      c.fillStyle = gt.acc; c.fillRect(26, 26, 10, h - 52);
      c.textAlign = 'left';
      c.fillStyle = gt.acc; c.font = '700 28px monospace'; c.fillText(gt.kicker, 58, 72);
      c.fillStyle = '#ffffff'; c.font = '800 58px "PingFang SC","Microsoft YaHei",sans-serif'; c.fillText(gt.title, 58, 152, w - 270);
      c.textAlign = 'right';
      c.fillStyle = 'rgba(220,235,255,0.9)'; c.font = '800 34px monospace'; c.fillText(gt.ver, w - 38, 134);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 3.8), new THREE.MeshBasicMaterial({ map: tex, color: hdr('#ffffff', 1.28) }));
    sign.position.set(0, H + 0.85, z - 0.82);
    sign.rotation.y = Math.PI;
    const signBack = new THREE.Mesh(new THREE.BoxGeometry(18.8, 4.0, 0.16), gMat);
    signBack.position.set(0, H + 0.85, z - 0.68);
    scene.add(sign, signBack);
    // Lane accent beacons under the span
    bcTmp.set(gt.acc).multiplyScalar(2.4);
    for (const bx of [-7.3, -2.04, 2.04, 7.3]) {
      setInst(beacons, bIdx, bx, H - 0.30, z - 0.56);
      beacons.setColorAt(bIdx, bcTmp);
      bIdx++;
    }
  });
  const gantryGeo = new THREE.BufferGeometry();
  gantryGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
  gantryGeo.setIndex(gIdx); gantryGeo.computeVertexNormals();
  const gantryMesh = new THREE.Mesh(gantryGeo, gMat);
  if (beacons.instanceColor) beacons.instanceColor.needsUpdate = true;
  beacons.frustumCulled = false;
  scene.add(gantryMesh, beacons);
}

/* ─────────────────────────────────────────────────────────────────────────
 * Per-frame Uniform Sync
 * ───────────────────────────────────────────────────────────────────────── */
function updateEnvironment(dt, t, carZ, sp) {
  const cfg = ENV_CONFIG;
  envU.uTime.value = t;
  envU.uWind.value = cfg.windSpeed;
  const wl = Math.hypot(cfg.windDir[0], cfg.windDir[1]) || 1;
  envU.uWindDir.value.set(cfg.windDir[0] / wl, cfg.windDir[1] / wl);
  envU.uSSS.value = cfg.sssStrength;
  envU.uSunDir.value.copy(_sunDir);
  envU.uSunCol.value.copy(sunLight.color).multiplyScalar(lerp(1.04, 0.28, envState.night));
  envU.uFogCol.value.copy(scene.fog.color);
  envU.uFogD.value = scene.fog.density;
  envU.uNight.value = envState.night;
  envU.uAccent.value.copy(envState.accent);
  envU.uCarZ.value = carZ;
  envU.uCarX.value = CAR_X;
  envU.uCarSpeed.value = sp;
  envU.uGrassFade.value.set(cfg.grassFade[0], cfg.grassFade[1]);
  envU.uGrassWindow.value.set(cfg.grassWindow[0], cfg.grassWindow[1]);
  envU.uLod.value.set(cfg.lod.cardStart, cfg.lod.cardEnd);
  terrainU.uTime.value = t;
  terrainU.uNight.value = envState.night;
  terrainU.uAccent.value.copy(envState.accent);
  if (_cabinWinMat) _cabinWinMat.color.setScalar(0.18 + envState.night * 0.92);
  if (_skylineBeacons && _skylineBeaconData) {
    for (let i = 0; i < _skylineBeaconData.length; i++) {
      const b = _skylineBeaconData[i];
      const on = Math.sin(t * 2.1 + b.ph) > 0.35 ? 1 : 0.001;
      setInst(_skylineBeacons, i, b.x, b.y, b.z, on, on, on);
    }
    _skylineBeacons.instanceMatrix.needsUpdate = true;
  }
  updateEnvLeafSwarm(dt, t, carZ, sp);
}

window.__cinemaEnv = {
  config: ENV_CONFIG,
  uniforms: envU,
  textures: FoliageTextures,
  stats() {
    return {
      trees: ProceduralTreeSystem.stats,
      grass: GRASS_COUNT, sedge: sedgeMesh.count, bushes: bushMesh.count, rocks: rockMesh.count, leaves: LEAF_TOTAL,
      treeMeshCount: ProceduralTreeSystem.meshes.length,
      terrains: 2, gutter: 1
    };
  },
  async applyOverrides() {
    const loader = new THREE.TextureLoader();
    const load = url => new Promise((res, rej) => loader.load(url, res, undefined, rej));
    for (const [key, url] of Object.entries(ENV_CONFIG.overrides.textures || {})) {
      const parts = key.split('.');
      const t = await load(url);
      const group = parts[0], name = parts[1], kind = parts[2];
      if (group === 'leaf') {
        t.colorSpace = kind === 'rough' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        const mat = ProceduralTreeSystem.parts[name] && ProceduralTreeSystem.parts[name].foliageMat;
        if (mat) {
          if (kind === 'rough') mat.roughnessMap = t;
          else {
            mat.map = t;
            if (ProceduralTreeSystem.parts[name].depthMat) { ProceduralTreeSystem.parts[name].depthMat.map = t; ProceduralTreeSystem.parts[name].depthMat.needsUpdate = true; }
          }
          mat.needsUpdate = true;
        }
      } else if (group === 'bark') {
        t.colorSpace = kind === 'bump' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        const mat = ProceduralTreeSystem.parts[name] && ProceduralTreeSystem.parts[name].barkMat;
        if (mat) { if (kind === 'bump') mat.bumpMap = t; else mat.map = t; mat.needsUpdate = true; }
      } else if (group === 'ground') {
        t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (name === 'gravel') terrainU.tGravel.value = t;
        else if (name === 'litter') terrainU.tLitter.value = t;
        else if (name === 'turf') terrainU.tTurf.value = t;
      }
    }
    return true;
  }
};
