/* =========================================================================
 * 6. PARTICLES · 烟花 / 尾焰 / 速度尘埃 + 四季天气（萤火 / 落叶 / 雪 / 星屑）
 * ========================================================================= */
const P_MAX=1800;
const pPos = new Float32Array(P_MAX * 3), pCol = new Float32Array(P_MAX * 3);
const pSize = new Float32Array(P_MAX), pAlpha = new Float32Array(P_MAX);
const pVel = new Float32Array(P_MAX * 3), pLife = new Float32Array(P_MAX), pMax = new Float32Array(P_MAX);
const pGrav = new Float32Array(P_MAX), pDrag = new Float32Array(P_MAX), pSize0 = new Float32Array(P_MAX), pPow = new Float32Array(P_MAX);
let pCount = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aColor', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aAlpha', new THREE.BufferAttribute(pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
const pMat = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 1000 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `
    attribute vec3 aColor; attribute float aSize; attribute float aAlpha; uniform float uScale;
    varying vec3 vC; varying float vA;
    void main(){
      vC = aColor; vA = aAlpha;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize=min(aSize*uScale/max(.1,-mv.z),26.);vA*=smoothstep(.72,2.6,-mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying vec3 vC; varying float vA;
    void main(){
      float d = length(gl_PointCoord - 0.5);
      float a = 1.0 - smoothstep(0.0, 0.5, d);
      gl_FragColor = vec4(vC * a * a * vA, 1.0);
    }`
});
const points = new THREE.Points(pGeo, pMat);
points.frustumCulled = false;
points.renderOrder = 10;
scene.add(points);

function spawn(x, y, z, vx, vy, vz, life, size, r, g, b, grav = 0, drag = 0, pow = 1) {
  if (pCount >= P_MAX) return;
  const i = pCount++, j = i * 3;
  pPos[j] = x; pPos[j + 1] = y; pPos[j + 2] = z;
  pVel[j] = vx; pVel[j + 1] = vy; pVel[j + 2] = vz;
  pCol[j] = r; pCol[j + 1] = g; pCol[j + 2] = b;
  pLife[i] = pMax[i] = life; pSize0[i] = size; pGrav[i] = grav; pDrag[i] = drag; pPow[i] = pow;
}
function updateParticles(dt) {
  for (let i = 0; i < pCount;) {
    pLife[i] -= dt;
    if (pLife[i] <= 0) {
      const k = --pCount;
      if (i !== k) {
        const a = i * 3, b = k * 3;
        for (let c = 0; c < 3; c++) { pPos[a + c] = pPos[b + c]; pVel[a + c] = pVel[b + c]; pCol[a + c] = pCol[b + c]; }
        pLife[i] = pLife[k]; pMax[i] = pMax[k]; pSize0[i] = pSize0[k]; pGrav[i] = pGrav[k]; pDrag[i] = pDrag[k]; pPow[i] = pPow[k];
      }
      continue;
    }
    const j = i * 3, k = Math.max(0, 1 - pDrag[i] * dt);
    pVel[j] *= k; pVel[j + 1] = pVel[j + 1] * k - pGrav[i] * dt; pVel[j + 2] *= k;
    pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
    const t = pLife[i] / pMax[i];
    pAlpha[i] = Math.pow(t, pPow[i]);
    pSize[i] = pSize0[i] * (0.45 + 0.55 * t);
    i++;
  }
  const at=pGeo.attributes;
  at.position.needsUpdate = at.aColor.needsUpdate = at.aSize.needsUpdate = at.aAlpha.needsUpdate = true;
  pGeo.setDrawRange(0, pCount);
}
/* ── 礼花：多形态烟花（牡丹 / 菊花 / 环形 / 垂柳 / 棕榈 / 星闪）+ 升空火箭 + 巨型图案烟花 ── */
const FW_COLORS = ['#ffd859', '#ff4d5e', '#58c4ff', '#8fd6a0', '#f472b6', '#ff9f1c', '#ffffff'];
const FW_N = 6400;
const fwPos = new Float32Array(FW_N * 3), fwCol = new Float32Array(FW_N * 3), fwSize = new Float32Array(FW_N);
const fwVel = new Float32Array(FW_N * 3), fwLife = new Float32Array(FW_N), fwMax = new Float32Array(FW_N), fwBase = new Float32Array(FW_N * 3);
const fwU = { uScale: { value: 1000 } };
const fwGeo = new THREE.BufferGeometry();
fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3).setUsage(THREE.DynamicDrawUsage));
fwGeo.setAttribute('aColor', new THREE.BufferAttribute(fwCol, 3).setUsage(THREE.DynamicDrawUsage));
fwGeo.setAttribute('aSize', new THREE.BufferAttribute(fwSize, 1).setUsage(THREE.DynamicDrawUsage));
const fwPoints = new THREE.Points(fwGeo, new THREE.ShaderMaterial({
  uniforms: fwU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `uniform float uScale; attribute vec3 aColor; attribute float aSize; varying vec3 vC;
    void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * uScale / max(1.0, -mv.z), 1.0, 46.0); }`,
  fragmentShader: `varying vec3 vC; void main(){
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float halo = exp(-r * r * 3.4);
    float core = exp(-r * r * 14.0);
    gl_FragColor = vec4(vC * (halo * 1.15 + core * 2.1), 1.0);
  }`
}));
fwPoints.frustumCulled = false;
fwPoints.renderOrder = 8;
scene.add(fwPoints);
let fwCursor = 0, fwDirty = false;
function fwSpawn(x, y, z, vx, vy, vz, life, size, r, g, b) {
  const i = fwCursor; fwCursor = (fwCursor + 1) % FW_N;
  const j = i * 3;
  fwPos[j] = x; fwPos[j + 1] = y; fwPos[j + 2] = z;
  fwVel[j] = vx; fwVel[j + 1] = vy; fwVel[j + 2] = vz;
  fwBase[j] = r; fwBase[j + 1] = g; fwBase[j + 2] = b;
  fwMax[i] = fwLife[i] = life;
  fwSize[i] = size;
}
const _fwC = new THREE.Color(), _fwC2 = new THREE.Color();
function fwBurst(x, y, z, hex, type = 'peony', scale=1) {
  _fwC.set(hex);
  _fwC2.copy(_fwC).offsetHSL(0.06, 0, 0.16);
  const k2=1.54+mix.light*.82, r0 = _fwC.r * k2, g0 = _fwC.g * k2, b0 = _fwC.b * k2;
  const r1 = _fwC2.r * k2, g1 = _fwC2.g * k2, b1 = _fwC2.b * k2;
  const add = (vx, vy, vz, life, size, mix2 = 0) => {
    const mx = Math.random() < mix2, w = 0.8 + Math.random() * 0.44;
    fwSpawn(x, y, z, vx*scale, vy*scale, vz*scale, life, size * .97 * scale, (mx ? r1 : r0) * w, (mx ? g1 : g0) * w, (mx ? b1 : b0) * w);
  };
  const plane = () => {
    const nx = Math.random() - .5, ny = Math.random() * .5 - .2, nz = .62 + Math.random() * .38;
    const nl = Math.hypot(nx, ny, nz) || 1, NX = nx / nl, NY = ny / nl, NZ = nz / nl;
    let ux = -NZ, uz = NX; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    return { ux, uy: 0, uz, vx: -NY * uz, vy: NX * uz - NZ * ux, vz: NY * ux };
  };
  if (type === 'ring') {
    const nx = Math.random() - .5, ny = Math.random()*.6-.25, nz = .84;
    const nl = Math.hypot(nx, ny, nz) || 1, NX = nx / nl, NY = ny / nl, NZ = nz / nl;
    let ux = -NZ, uz = NX; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const vx0 = NY * uz, vy0 = NZ * ux - NX * uz, vz0 = -NY * ux;
    const n = 92;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + Math.random() * 0.05, c = Math.cos(a), s = Math.sin(a);
      const sp = 17 + Math.random() * 4 + (Math.random() < 0.15 ? 5 : 0);
      add((ux * c + vx0 * s) * sp, (vy0 * s) * sp, (uz * c + vz0 * s) * sp, 1.5 + Math.random() * 0.9, 0.62 + Math.random() * 0.45, 0.22);
    }
  } else if (type === 'willow') {
    for (let k = 0; k < 150; k++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = (11 + Math.random() * 10)*scale;
      const s = Math.sin(ph), w = 0.8 + Math.random() * 0.3;
      fwSpawn(x, y, z, Math.cos(th) * s * sp, Math.cos(ph) * sp * 0.9, Math.sin(th) * s * sp,
        2.3 + Math.random() * 1.3, 0.66 + Math.random() * 0.5, 3.0 * w, 2.35 * w, 0.85 * w);
    }
  } else if (type === 'palm') {
    for (let k = 0; k < 74; k++) {
      const th = Math.random() * Math.PI * 2, sp = (10 + Math.random() * 15)*scale, up = 0.35 + Math.random() * 0.75, w = 0.82 + Math.random() * 0.38;
      fwSpawn(x, y, z, Math.cos(th) * sp * 0.8, up * sp, Math.sin(th) * sp * 0.8,
        1.8 + Math.random() * 1.0, 0.95 + Math.random() * 0.7, r0 * w, g0 * w, b0 * w);
    }
  } else if (type === 'chrys') {
    for (let k = 0; k < 128; k++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      const shell = k % 3 === 0 ? 0.55 : 1, sp = (19 + Math.random() * 5) * shell, s = Math.sin(ph);
      add(Math.cos(th) * s * sp, Math.cos(ph) * sp, Math.sin(th) * s * sp, 1.4 + Math.random() * 1.1, 0.6 + Math.random() * 0.5, k % 4 === 0 ? 0.9 : 0.18);
    }
  } else if (type === 'strobe') {
    for (let k = 0; k < 110; k++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 9 + Math.random() * 12, s = Math.sin(ph);
      const w = 0.75 + Math.random() * 0.25;
      fwSpawn(x, y, z, Math.cos(th) * s * sp, Math.cos(ph) * sp, Math.sin(th) * s * sp,
        1.8 + Math.random() * 1.2, 0.58 + Math.random() * 0.36, 3.4 * w, 3.2 * w, 2.4 * w);
    }
  } else if (type === 'heart') {
    const b = plane(), n = 132;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + Math.random() * .05;
      const hx = 16 * Math.pow(Math.sin(a), 3) / 17;
      const hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2) / 17;
      const sp = 19 + Math.random() * 4;
      add((b.ux * hx + b.vx * hy) * sp, b.vy * hy * sp, (b.uz * hx + b.vz * hy) * sp, 1.5 + Math.random() * .9, 0.62 + Math.random() * .45, 0.18);
    }
  } else if (type === 'star') {
    const b = plane(), P = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.44 : 1; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const n = 140;
    for (let k = 0; k < n; k++) {
      const f = k / n * 10, seg = Math.floor(f), u = f - seg;
      const A = P[seg % 10], Bp = P[(seg + 1) % 10];
      const px = lerp(A[0], Bp[0], u), py = lerp(A[1], Bp[1], u), sp = 21 + Math.random() * 4;
      add((b.ux * px + b.vx * py) * sp, b.vy * py * sp, (b.uz * px + b.vz * py) * sp, 1.5 + Math.random() * .9, 0.64 + Math.random() * .42, 0.16);
    }
  } else if (type === 'spiral') {
    const b = plane(), arms = 3, per = 50;
    for (let arm = 0; arm < arms; arm++) for (let k = 0; k < per; k++) {
      const t = k / per, ang = t * Math.PI * 3.1 + arm * Math.PI * 2 / 3, rad = .1 + t;
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad, sp = 23 + Math.random() * 4;
      add((b.ux * px + b.vx * py) * sp, b.vy * py * sp, (b.uz * px + b.vz * py) * sp, 1.5 + Math.random() * .95, 0.64 + Math.random() * .42, arm === 1 ? 0.9 : 0.12);
    }
  } else if (type === 'crossette') {
    const b = plane(), dirs = 6, per = 26;
    for (let d = 0; d < dirs; d++) {
      const ang0 = d / dirs * Math.PI * 2 + .26;
      for (let k = 0; k < per; k++) {
        const ang = ang0 + (Math.random() - .5) * .34, sp = 20 + Math.random() * 9;
        const px = Math.cos(ang) * sp, py = Math.sin(ang) * sp;
        add(b.ux * px + b.vx * py, b.vy * py, b.uz * px + b.vz * py, 1.6 + Math.random() * .9, 0.64 + Math.random() * .42, 0.3);
      }
    }
  } else if (type === 'biRing') {
    const b = plane();
    for (let k = 0; k < 80; k++) {
      const a = k / 80 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sp = 20 + Math.random() * 4;
      add((b.ux * c + b.vx * s) * sp, b.vy * s * sp, (b.uz * c + b.vz * s) * sp, 1.5 + Math.random() * .9, 0.64 + Math.random() * .44, 0.1);
    }
    for (let k = 0; k < 56; k++) {
      const a = k / 56 * Math.PI * 2 + .06, c = Math.cos(a), s = Math.sin(a), sp = 11 + Math.random() * 3, w = 1.0 + Math.random() * 0.3;
      fwSpawn(x, y, z, (b.ux * c + b.vx * s) * sp * scale, b.vy * s * sp * scale, (b.uz * c + b.vz * s) * sp * scale,
        1.4 + Math.random() * .8, (0.58 + Math.random() * .4) * .97 * scale, r1 * 1.25 * w, g1 * 1.25 * w, b1 * 1.25 * w);
    }
  } else if (type === 'dahlia') {
    for (let k = 0; k < 176; k++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      const shellIdx = k % 3, shell = [1, .72, .44][shellIdx], sp = (19 + Math.random() * 5) * shell, s = Math.sin(ph);
      add(Math.cos(th) * s * sp, Math.cos(ph) * sp, Math.sin(th) * s * sp, 1.35 + Math.random() * 1.05, 0.62 + Math.random() * .5, shellIdx === 1 ? 0.85 : 0.16);
    }
  } else {
    for (let k = 0; k < 112; k++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 14 + Math.random() * 11, s = Math.sin(ph);
      add(Math.cos(th) * s * sp, Math.cos(ph) * sp, Math.sin(th) * s * sp, 1.3 + Math.random() * 1.15, 0.55 + Math.random() * 0.55, 0.25);
    }
  }
  // Crisp core flash + wide soft colored atmospheric illumination halo (reflects in wet puddles!)
  fwSpawn(x, y, z, 0, 0, 0, 0.22, 7.2 * scale, _fwC.r * 2.1 + 0.9, _fwC.g * 2.1 + 0.9, _fwC.b * 2.1 + 0.9);
  fwSpawn(x, y, z, 0, 0, 0, 0.62, 16.5 * scale, _fwC.r * 0.42 + 0.06, _fwC.g * 0.42 + 0.06, _fwC.b * 0.42 + 0.06);
}
function updateFireworks(dt) {
  let alive = false;
  const drag = Math.exp(-1.55 * dt);
  for (let i = 0; i < FW_N; i++) {
    if (fwLife[i] <= 0) { if (fwSize[i] !== 0) { fwSize[i] = 0; alive = true; } continue; }
    alive = true;
    fwLife[i] -= dt;
    const j = i * 3;
    fwVel[j] *= drag; fwVel[j + 1] = fwVel[j + 1] * drag - 4.4 * dt; fwVel[j + 2] *= drag;
    fwPos[j] += fwVel[j] * dt; fwPos[j + 1] += fwVel[j + 1] * dt; fwPos[j + 2] += fwVel[j + 2] * dt;
    const f = Math.max(0, fwLife[i] / fwMax[i]);
    // Multi-stage blackbody cooling: white-hot core -> vivid hue -> glowing gold/crimson ember tail
    const hot = f > 0.84 ? (f - 0.84) / 0.16 : 0;
    const ember = f < 0.36 ? 1 - f / 0.36 : 0;
    const crackle = (f < 0.32 && (i % 5 === 0)) ? (0.45 + 0.55 * Math.sin(fwLife[i] * 46 + i * 3.1)) : 1;
    const tw = (0.82 + 0.18 * Math.sin(fwLife[i] * 14 + i * 1.7)) * crackle;
    const fade = Math.pow(f, 0.85) * tw;
    const br = fwBase[j], bg = fwBase[j + 1], bb = fwBase[j + 2];
    const peak = Math.max(br, bg, bb, 0.4);
    fwCol[j]     = (lerp(br, peak * 1.28, hot) + ember * peak * 0.24) * fade;
    fwCol[j + 1] = (lerp(bg, peak * 1.22, hot) * (1 - ember * 0.42)) * fade;
    fwCol[j + 2] = (lerp(bb, peak * 1.15, hot) * (1 - ember * 0.72)) * fade;
  }
  if (alive || fwDirty) {
    fwGeo.attributes.position.needsUpdate = true;
    fwGeo.attributes.aColor.needsUpdate = true;
    fwGeo.attributes.aSize.needsUpdate = true;
  }
  fwDirty = alive; fwPoints.visible = alive;
}

/* 巨型图案烟花：把品牌 icon 与文字采样成粒子，升空后展开成图案（摄像机朝 +Z，故世界 X 取反保持正字） */
const SHAPE_N = 36000;
const shpPos = new Float32Array(SHAPE_N * 3), shpCol = new Float32Array(SHAPE_N * 3), shpSize = new Float32Array(SHAPE_N);
const shpFrom = new Float32Array(SHAPE_N * 3), shpTo = new Float32Array(SHAPE_N * 3), shpBase = new Float32Array(SHAPE_N * 3), shpDelay = new Float32Array(SHAPE_N);
const shpU = { uScale: { value: 1000 } };
const shpGeo = new THREE.BufferGeometry();
shpGeo.setAttribute('position', new THREE.BufferAttribute(shpPos, 3).setUsage(THREE.DynamicDrawUsage));
shpGeo.setAttribute('aColor', new THREE.BufferAttribute(shpCol, 3).setUsage(THREE.DynamicDrawUsage));
shpGeo.setAttribute('aSize', new THREE.BufferAttribute(shpSize, 1).setUsage(THREE.DynamicDrawUsage));
const shapePts = new THREE.Points(shpGeo, new THREE.ShaderMaterial({
  uniforms: shpU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `uniform float uScale; attribute vec3 aColor; attribute float aSize; varying vec3 vC;
    void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(1.0, -mv.z); }`,
  fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r); gl_FragColor = vec4(vC * a * a * 2.3, 1.0); }`
}));
shapePts.frustumCulled = false; shapePts.visible=false;
shapePts.renderOrder = 10;
scene.add(shapePts);
let shapeT = -1, shapeOn = false;
function sampleShape(draw, w, h, stride, mask) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
  const d = g.getImageData(0, 0, w, h).data, out = [];
  for (let y = 0; y < h; y += stride) for (let x = 0; x < w; x += stride) {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 90 || d[i] + d[i + 1] + d[i + 2] < 70) continue;
    const u = (x + 0.5) / w - 0.5, v = 0.5 - (y + 0.5) / h;
    if (mask && !mask(u, v)) continue;
    out.push([u, v * h / w, d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]);
  }
  return out;
}
let iconShape = null, textShape = null;
/* 图案烟花采样：保留立绘原色 —— 跳过近白背景与暗部，提饱和/提亮，避免加色混合后糊成白团 */
function sampleIconShape(img) {
  const S = 128;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, S, S); g.drawImage(img, 0, 0, S, S);
  const d = g.getImageData(0, 0, S, S).data, out = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    if (d[i + 3] < 102) continue;
    const r = d[i] / 255, gc = d[i + 1] / 255, b = d[i + 2] / 255;
    const mx = Math.max(r, gc, b), mn = Math.min(r, gc, b), dl = mx - mn;
    if (mx < 0.08) continue;
    let hh = 0;
    if (dl > 1e-4) {
      if (mx === r) hh = ((gc - b) / dl) % 6; else if (mx === gc) hh = (b - r) / dl + 2; else hh = (r - gc) / dl + 4;
      hh /= 6; if (hh < 0) hh += 1;
    }
    const ss = mx === 0 ? 0 : dl / mx;
    if (mx > 0.78 && ss < 0.26) continue;
    const ns = Math.min(1, ss * 1.45 + 0.06), nv = Math.min(1, mx * 1.45);
    const h6 = hh * 6, k = Math.floor(h6), f = h6 - k;
    const p = nv * (1 - ns), q = nv * (1 - f * ns), tt = nv * (1 - (1 - f) * ns);
    let rr, gg, bb;
    switch (k % 6) {
      case 0: rr = nv; gg = tt; bb = p; break;
      case 1: rr = q; gg = nv; bb = p; break;
      case 2: rr = p; gg = nv; bb = tt; break;
      case 3: rr = p; gg = q; bb = nv; break;
      case 4: rr = tt; gg = p; bb = nv; break;
      default: rr = nv; gg = p; bb = q;
    }
    out.push([(x + 0.5) / S - 0.5, 0.5 - (y + 0.5) / S, rr, gg, bb]);
  }
  return out;
}
function buildShapes() {
  const img = $('brandIcon');
  if (img && img.complete && img.naturalWidth) iconShape = sampleIconShape(img);
  if (!iconShape || !iconShape.length) {
    iconShape = sampleShape((g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff';
      g.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = (k % 2 ? 0.22 : 0.47) * w; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); }
      g.closePath(); g.fill();
    }, 96, 96, 1, null);
  }
  textShape = sampleShape((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 200px "Microsoft YaHei","PingFang SC","Segoe UI",sans-serif';
    g.fillText('恭喜 10,000 ★', w / 2, h / 2 + 8, w * 0.94);
  }, 1536, 300, 3, null);
}
function launchShape(points, cx, cy, cz, size, tint) {
  if (!points || !points.length) return;
  const sub = tint ? 1 : 4;                 // icon 放大 4 倍：每像素 4 个抖动子粒子，维持点阵密度
  const n = Math.min(points.length * sub, SHAPE_N);
  for (let k = 0; k < SHAPE_N; k++) {
    if (k < n) {
      const p = points[k % points.length];
      const j = (k / points.length) | 0;
      let pu = p[0], pv = p[1];
      if (sub > 1) {
        pu += ((j & 1) - 0.5) * 0.0042 + (Math.random() - 0.5) * 0.0034;
        pv += (((j >> 1) & 1) - 0.5) * 0.0042 + (Math.random() - 0.5) * 0.0034;
      }
      const cw = sub > 1 ? 0.86 + Math.random() * 0.3 : 1;
      shpFrom[k * 3] = cx; shpFrom[k * 3 + 1] = cy; shpFrom[k * 3 + 2] = cz;
      shpTo[k * 3] = cx - pu * size; shpTo[k * 3 + 1] = cy + pv * size; shpTo[k * 3 + 2] = cz + (Math.random() - 0.5) * 1.6;
      shpBase[k * 3] = (tint ? tint[0] * (0.72 + 0.28 * p[2]) : p[2] * 1.55 + 0.08) * cw;
      shpBase[k * 3 + 1] = (tint ? tint[1] * (0.72 + 0.28 * p[3]) : p[3] * 1.55 + 0.08) * cw;
      shpBase[k * 3 + 2] = (tint ? tint[2] * (0.72 + 0.28 * p[4]) : p[4] * 1.55 + 0.08) * cw;
      shpDelay[k] = Math.random() * 0.3;
      shpSize[k] = tint ? .61 + Math.random() * .21 : .66 + Math.random() * .32;
    } else { shpSize[k] = 0; shpCol[k * 3] = shpCol[k * 3 + 1] = shpCol[k * 3 + 2] = 0; }
  }
  shapeT = 0; shapeOn = true; shapePts.visible=true; shpGeo.setDrawRange(0,n);
  fwSpawn(cx, cy, cz, 0, 0, 0, 0.26, 6, 1.8, 1.4, .8);
}
function updateShapes(dt) {
  if (!shapeOn) return;
  shapeT += dt;
  const TRAVEL = .96, HOLD = 2.66, FADE = 1.14;
  for (let k = 0; k < SHAPE_N; k++) {
    if (shpSize[k] === 0) continue;
    const t = (shapeT - shpDelay[k]) / TRAVEL;
    if (t <= 0) { shpCol[k * 3] = shpCol[k * 3 + 1] = shpCol[k * 3 + 2] = 0; continue; }
    const e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);
    const tt = Math.max(0, shapeT - TRAVEL - shpDelay[k]);
    shpPos[k * 3] = shpFrom[k * 3] + (shpTo[k * 3] - shpFrom[k * 3]) * e + Math.sin(shapeT * 2.1 + k) * 0.2;
    shpPos[k * 3 + 1] = shpFrom[k * 3 + 1] + (shpTo[k * 3 + 1] - shpFrom[k * 3 + 1]) * e - tt * tt * 0.55;
    shpPos[k * 3 + 2] = shpFrom[k * 3 + 2] + (shpTo[k * 3 + 2] - shpFrom[k * 3 + 2]) * e;
    const fade = clamp((HOLD + FADE - tt) / FADE, 0, 1) * (0.74 + 0.26 * Math.sin(shapeT * 7 + k * 1.7));
    shpCol[k * 3] = shpBase[k * 3] * fade; shpCol[k * 3 + 1] = shpBase[k * 3 + 1] * fade; shpCol[k * 3 + 2] = shpBase[k * 3 + 2] * fade;
  }
  shpGeo.attributes.position.needsUpdate = true;
  shpGeo.attributes.aColor.needsUpdate = true;
  shpGeo.attributes.aSize.needsUpdate = true;
  if (shapeT > TRAVEL + HOLD + FADE + .4) shapeOn = shapePts.visible = false;
}

/* 升空火箭：带金色拖尾，飞到顶点后触发图案烟花（可指定飞行时长，供 icon 烟花对齐原声） */
const rocket = { on: false, t: 0, dur: 1.7, x: 0, z: 0, y0: 4, y1: 44, y: 4, apex: null };
function launchRocket(x, z, y1, apex, dur) { rocket.on = true; rocket.t = 0; rocket.x = x; rocket.z = z; rocket.y0 = 4; rocket.y1 = y1; rocket.y = rocket.y0; rocket.dur = dur || 1.7; rocket.apex = apex || null; }
function updateRocket(dt) {
  if (!rocket.on) return;
  rocket.t += dt;
  const k = clamp(rocket.t / rocket.dur, 0, 1), e = 1 - Math.pow(1 - k, rocket.dur > 2.5 ? 1.55 : 2.2);
  rocket.y = lerp(rocket.y0, rocket.y1, e);
  for (let q = 0; q < 6; q++) {
    fwSpawn(rocket.x + (Math.random() - 0.5) * 0.55, rocket.y - Math.random() * 2.1, rocket.z + (Math.random() - 0.5) * 0.55,
      (Math.random() - 0.5) * 1.9, -2.4 - Math.random() * 3.6, (Math.random() - 0.5) * 1.9,
      0.5 + Math.random() * 0.65, 0.36 + Math.random() * 0.34, 3.0, 1.85, 0.62);
  }
  // Warm champagne-gold comet head (avoids stark solid-white stick silhouette)
  fwSpawn(rocket.x, rocket.y, rocket.z, 0, 0, 0, 0.10, 2.2, 3.6, 2.45, 1.15);
  if (k >= 1) { rocket.on = false; if (rocket.apex) { const fn = rocket.apex; rocket.apex = null; fn(); } }
}

/* 终章烟花秀：火箭 ICON 烟花 → 火箭 恭喜 10,000 ★ → 多形态齐放 */
const fwShow = { stage: -1, t: 0, z: 0, shellTimer: 0 };
const ICON_CUE_LEAD = 4.08;      // 素材二裁剪后：升空嘶鸣 → 绽放爆响的间隔（秒）
const ICON_APEX_AT = 5.60;       // 沿用原编排的 icon 绽放时刻（3.45 + 0.45 + 1.70）
const ICON_LAUNCH_AT = ICON_APEX_AT - ICON_CUE_LEAD; // 火箭提前 1.52s 升空，让爆响与展开卡点
let iconFxBuf = null, iconCueSrc = null, smallFxBuf = null, smallCueSrc = null, smallCueSrcGain = null;
function resetFireworksShow() { fwShow.stage = -1; fwShow.t = 0; shapeOn = shapePts.visible = false; shapeT = -1; rocket.on = false; rocket.apex = null; stopIconFireworkCue(); stopSmallFireworkCue(); fwShow.cueIdx = 0; fwShow.smallT0 = 0; }
function updateFinaleShow(dt, t, carZ) {
  if (!drive.finale) {
    if (fwShow.stage!==-1) {
      resetFireworksShow();
      endTimer=-1;director.finaleT=-1;
      if(mf.on)endManifesto(true,true);
      el.endPlate.classList.remove('show');
      cinema.classList.remove('finale','credits');
    }
    return;
  }
  if (fwShow.stage === -1) {
    director.finaleT=-1;
    endTimer=MANIFESTO_DELAY;
    fwShow.stage = 0; fwShow.t = 0; fwShow.seq = 0; fwShow.shellTimer = 0;
    fwShow.z = MAX_POS * SEG + 132;
    if(!iconShape || !textShape) buildShapes();
    cinema.classList.add('finale');
    clearDanmaku();
  }
  fwShow.t += dt;
  const zc=fwShow.z, tt=fwShow.t-3.45;
  const visible=smooth(14.45,16.32,fwShow.t);
  if(fwShow.t-dt<16.58&&fwShow.t>=16.58)shutter();
  if(contribWall) contribWall.group.position.y=-10.5*(1-visible);
  for(const [j,at] of [3.39,4.22,8.51,9.31,10.32].entries()){
    if(tt-dt<at && tt>=at){
      const sign=(j%2)?1:-1;
      for (const side of [-1,1]) {
        const x=side*(j%2?128:101);
        fwBurst(x,side*sign>0?75:61,zc+4,FW_COLORS[(j+(side>0?0:2))%6],['chrys','peony','ring','chrys','willow'][j],1.75);
      }
      fwBoom(.66,.12,sign*.36);
    }
  }
  if (fwShow.stage === 0 && fwShow.t > ICON_LAUNCH_AT) {
    fwShow.stage = 1;
    cueIconFirework();
    launchRocket(0, zc, 128, () => {
      launchShape(iconShape, 0, 128, zc, 176, null);   // 4 倍巨幅 icon（原 44）
      fwBurst(-136, 76, zc + 4, '#ffb62a', 'ring', 1.65);
      fwBurst(136, 82, zc - 2, '#58c4ff', 'peony', 1.75);
    }, ICON_CUE_LEAD);
  } else if (fwShow.stage === 1 && tt > 5.67) {
    fwShow.stage = 2;
    launchWhoosh();
    launchRocket(0, zc, 95, () => {
      launchShape(textShape, 0, 95, zc, 152, [1.67, .84, .155]);
      fwBurst(-116, 72, zc, '#ff4258', 'chrys',1.9);
      fwBurst(116, 72, zc, '#5afde9', 'chrys',1.9);
      fwBoom(1.21, 0); chime(true);
    });
  } else if (fwShow.stage === 2 && tt > 11.6) {
    fwShow.stage = 3;
    fwShow.smallT0 = fwShow.t;
    fwShow.cueIdx = 0;
    cueSmallFireworks();
  } else if (fwShow.stage >= 3) {
    if (mf.on) stopSmallFireworkCue(.24);
    else {
      const et = fwShow.t - fwShow.smallT0;
      while (fwShow.cueIdx < SMALL_FW_CUES.length && et >= SMALL_FW_CUES[fwShow.cueIdx][0]) {
        const cue = SMALL_FW_CUES[fwShow.cueIdx++];
        fireSmallShells(cue[1], fwShow.cueIdx - 1, zc);
      }
    }
  }
}
const SMALL_FW_TYPES = ['peony', 'chrys', 'ring', 'willow', 'palm', 'strobe', 'heart', 'star', 'spiral', 'crossette', 'biRing', 'dahlia'];
/* 小烟花齐放：按素材三音轨的爆点时间轴逐发点亮，规模更大、样式轮换更多 */
function fireSmallShells(power, idx, zc) {
  const multi = power >= .74 ? 3 : power >= .5 ? 2 : 1;
  for (let q = 0; q < multi; q++) {
    const side = ((idx + q) % 2) ? 1 : -1;
    const center = multi > 1 && q === multi - 1 && idx % 3 === 0;
    const sx = center ? (Math.random() - .5) * 46 : side * (58 + Math.random() * 62) * (multi > 1 ? (q === 0 ? 1 : .82) : 1);
    const sy = center ? 67 + Math.random() * 12 : 42 + Math.random() * 27 - (q > 1 ? 5 : 0);
    const sz = zc - 14 + Math.random() * 30;
    const type = SMALL_FW_TYPES[(idx + q * 4) % SMALL_FW_TYPES.length];
    const hex = ((idx * 3 + q * 2) % 5 === 0) ? STATIONS[(idx + q) % STATIONS.length].accent : FW_COLORS[(idx + q * 3) % FW_COLORS.length];
    const sc = (1.85 + power * .55 + Math.random() * .45) * (q === 0 ? 1 : .84);
    fwBurst(sx, sy, sz, hex, type, sc);
  }
  if (power >= .8) fwBurst((Math.random() - .5) * 36, 70 + Math.random() * 8, zc - 4 + Math.random() * 12, '#ffd859', 'strobe', 2.2 + Math.random() * .4);
}

/* ── 重点道路两侧的喷射焰火（火花喷泉）：12 个检查点引道 + 终章大道 ── */
const CP_OFF = -20;                        // 检查点门架相对站点的位置（米）
const SP_N = 3400;
const spPos = new Float32Array(SP_N * 3), spCol = new Float32Array(SP_N * 3), spSize = new Float32Array(SP_N);
const spVel = new Float32Array(SP_N * 3), spLife = new Float32Array(SP_N), spMax = new Float32Array(SP_N), spBase = new Float32Array(SP_N * 3);
const spU = { uScale: { value: 1000 } };
const spGeo = new THREE.BufferGeometry();
spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
spGeo.setAttribute('aColor', new THREE.BufferAttribute(spCol, 3));
spGeo.setAttribute('aSize', new THREE.BufferAttribute(spSize, 1));
const pyroPoints = new THREE.Points(spGeo, new THREE.ShaderMaterial({
  uniforms: spU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `uniform float uScale; attribute vec3 aColor; attribute float aSize; varying vec3 vC;
    void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(1.0, -mv.z); }`,
  fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r); gl_FragColor = vec4(vC * a * a * 1.5, 1.0); }`
}));
pyroPoints.frustumCulled = false;
pyroPoints.renderOrder = 9;
scene.add(pyroPoints);

/* 在相机空间展开带状尾迹。按速度回推弧线，视角和水面倒影共用同一套世界坐标。 */
function fireTrails(parent, count, velocity, life, max, fountain) {
  const g = new THREE.InstancedBufferGeometry(), seg = 6, vertices = [], ids = [];
  for (let a = 0; a <= seg; a++) {
    vertices.push(a / seg, -1, 0, a / seg, 1, 0);
    const k = a * 2;
    if (a) ids.push(k-2, k-1, k, k, k-1, k+1);
  }
  g.setIndex(ids);
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(count * 11), 11, 1);
  data.setUsage(THREE.DynamicDrawUsage);
  for (const [key, len, off] of [['head',3,0],['speed',3,3],['light',3,6],['span',2,9]]) {
    g.setAttribute(key, new THREE.InterleavedBufferAttribute(data, len, off));
  }
  const m = new THREE.ShaderMaterial({
    uniforms: {fountain:{value:fountain?1:0}, uHeight:{value:720}},
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
    vertexShader:`
      attribute vec3 head, speed, light;
      attribute vec2 span;
      uniform float fountain, uHeight;
      varying vec3 vTint;
      varying vec2 vUV;
      void main(){
        float f = position.x, t = f * span.x;
        float k = mix(1.55,0.35,fountain);
        float grav = mix(4.4,14.5,fountain);
        float dist = (exp(k*t)-1.)/k;
        vec3 v = speed * dist;
        v.y = mix(v.y + (dist-t)*grav/k, speed.y*t + .5*grav*t*t, fountain);
        vec4 p = modelViewMatrix * vec4(head-v,1.);
        vec3 vel = mat3(modelViewMatrix)*(speed+vec3(0.,t*grav,0.));
        vec2 tangent = vel.xy - p.xy * vel.z / min(-.25,p.z);
        vec2 norm = vec2(-tangent.y,tangent.x) / max(.001,length(tangent));
        float pix = max(.0,-p.z) / (uHeight*projectionMatrix[1][1]);
        float w = max(mix(.093,.031,fountain)*span.y,1.75*pix);
        p.xy += norm * w * position.y * (1.-.62*f);
        gl_Position = projectionMatrix*p;
        vUV = position.xy;
        vTint = light;
      }`,
    fragmentShader:`
      varying vec3 vTint;
      varying vec2 vUV;
      void main(){
        float strength = (1.-abs(vUV.y))*(1.-vUV.x);
        gl_FragColor = vec4(vTint*strength*(1.5-.75*vUV.x),1.);
      }`
  });
  m.forceSinglePass = true;
  const mesh = new THREE.Mesh(g,m);
  mesh.frustumCulled=false; mesh.renderOrder=7; scene.add(mesh);
  const pos=parent.geometry.attributes.position.array, col=parent.geometry.attributes.aColor.array;
  return function(refreshHeight) {
    m.uniforms.uHeight.value=refreshHeight;
    let n=0;
    const a=data.array;
    for (let i=0;i<count;i++) {
      if (life[i]<=0 || max[i]<.4) continue;
      const j=i*3, k=n*11;
      const x=velocity[j], y=velocity[j+1], z=velocity[j+2];
      if (x*x+y*y+z*z<1.2) continue;
      a[k]=pos[j]; a[k+1]=pos[j+1]; a[k+2]=pos[j+2];
      a[k+3]=x; a[k+4]=y; a[k+5]=z;
      a[k+6]=col[j]; a[k+7]=col[j+1]; a[k+8]=col[j+2];
      a[k+9]=Math.min(max[i]-life[i], fountain ? .055+(i%11)*.004 : .23+(i%13)*.018);
      a[k+10]=.72+(i%9)*.061;
      n++;
    }
    g.instanceCount=n; mesh.visible=n>0;
    if (n) {
      data.clearUpdateRanges();
      data.addUpdateRange(0,n*11);
      data.needsUpdate=true;
    }
  };
}
const drawSkyTrails=fireTrails(fwPoints,FW_N,fwVel,fwLife,fwMax,false);
const drawJets=fireTrails(pyroPoints,SP_N,spVel,spLife,spMax,true);

/* 每道门的烟花放在前方两侧。先打两枚信号弹，再错开放第二层。 */
const gateSalvos=[];
let festival=0, festivalAim=0;
function gateLaunch(gate, sp) {
  const fast=clamp((sp-42)/152,0,1);
  const layouts=['chrys','ring','peony','chrys','palm','peony'];
  for (const side of [1,-1]) {
    const primary = side===1;
    const size=1+fast*.56;
    const depth=(primary?45:50)*size+Math.max(0,sp-45)*(primary?.42:.51);
    const x=side*(primary?26:29)*size;
    const y=(primary?14:15.5)*size;
    gateSalvos.push({
      t:primary?0:-.10+fast*.06, dur:.225-fast*.055, start:side*16, x, y, z:gate.z+depth,
      tint:primary?gate.st.accent:'#ffb529', type:layouts[(gate.i+(primary?0:2))%layouts.length],
      size, accent:true
    });
    if (!gate.st.isFinale && sp<100) gateSalvos.push({
      t:primary?-.44:-.56,dur:.32,start:side*18,x:side*46, y:19+(primary?1:0),
      z:gate.z+76+sp*.48, tint:primary?'#ffb529':gate.st.accent,
      type:primary?'willow':'chrys',size:1.25,accent:false
    });
  }
}
function updateSalvos(dt, carZ) {
  for (let i=gateSalvos.length-1;i>=0;i--) {
    const s=gateSalvos[i];
    s.t+=dt;
    if (s.t<0) continue;
    if (s.t>=s.dur) {
      gateSalvos.splice(i,1);
      if(s.z<carZ+4)continue;
      fwBurst(s.x,s.y,s.z,s.tint,s.type,s.size);
      fwBoom(s.accent?.70:.49,.045,-Math.sign(s.x)*.62);
      continue;
    }
    // A substep keeps the gold ascent continuous on low frame rates.
    const n=Math.max(2,Math.ceil(dt*420));
    for(let k=0;k<n;k++) {
      const u=clamp((s.t-dt*k/n)/s.dur,0,1);
      const x=lerp(s.start,s.x,u), y=1+(s.y-1)*(1-(1-u)**1.45);
      fwSpawn(x,y,s.z,Math.random()-.5,-1.7,0,.16+Math.random()*.2,k===0?.85:.29,2.8,1.36,.28);
    }
  }
}
function clearSparks() {
  gateSalvos.length=0; festival=festivalAim=0;
  fwLife.fill(0); fwSize.fill(0); fwCol.fill(0); fwCursor=0; fwDirty=true;
  pCount=0;
  shpCol.fill(0); shpSize.fill(0); shpGeo.setDrawRange(0,0);
  shapePts.visible=false;
}
const pyroEmitters = [];
{
  const sideX = ROAD_HALF + 1.35;
  const mk = (x, z, accent, persistent, phase, dur, gap, rate) => pyroEmitters.push({
    x, z, accent, c1: new THREE.Color(accent), persistent, phase, dur, gap, rate,
    t: -1, acc: 0, armed: false, done: false, seed: Math.random() * 100, side: Math.sign(x)
  });
  for (let i = 0; i < STATIONS.length; i++) {
    const gz = i * SEG + CP_OFF, acc = STATIONS[i].accent;
    for (const s of [-1, 1]) {

      for (const [j,offset] of [-24,-5,14,33,52].entries()) {
        if (i === MAX_POS && j > 1) continue;
        mk(s*sideX, gz+offset, acc, false, j*.07, 1.72+j*.07, 0, 142);
        const e=pyroEmitters[pyroEmitters.length-1];
        e.gateZ=gz;
        e.pair=j;
      }
    }
  }
  for (let z = MAX_POS * SEG + 6; z <= MAX_POS * SEG + 39; z += 8) {
    for (const s of [-1, 1]) mk(s * (sideX + (z-MAX_POS*SEG-6)*.63), z, '#ffb53b', true, (z-MAX_POS*SEG-6)*.04, 1.65, 1.85, 122);
  }
}
/* 喷射口的固定底座（小口径礼花筒） */
{
  const n = pyroEmitters.length;
  const baseGeo = new THREE.CylinderGeometry(0.16, 0.25, 0.42, 8); baseGeo.translate(0, 0.21, 0);
  const bases = new THREE.InstancedMesh(baseGeo, new THREE.MeshStandardMaterial({ color: 0x20242e, roughness: 0.5, metalness: 0.65 }), n);
  const tipGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.07, 8); tipGeo.translate(0, 0.445, 0);
  const tips = new THREE.InstancedMesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  const cTmp = new THREE.Color();
  pyroEmitters.forEach((e, i) => {
    setInst(bases, i, e.x, -0.16, e.z);
    setInst(tips, i, e.x, -0.16, e.z);
    tips.setColorAt(i, cTmp.set(e.accent).multiplyScalar(2.4));
  });
  bases.frustumCulled = tips.frustumCulled = false;
  if (tips.instanceColor) tips.instanceColor.needsUpdate = true;
  scene.add(bases, tips);
}
let spCursor = 0, spDirty = false;
const _spC = new THREE.Color(), _spC2 = new THREE.Color();
function emitFlare(e) {
  spawn(e.x, 0.7, e.z, 0, 3.2, 0, 0.3, 1.1, 3.4, 2.6, 1.2, 0, 1.2, 1.4);
  jetSound(e);
  _spC.copy(e.c1);
  fwSpawn(e.x, 0.45, e.z, 0, 1.5, 0, 0.2, 3.0, _spC.r * 1.9 + 0.9, _spC.g * 1.9 + 0.9, _spC.b * 1.9 + 0.9);
}
function resetPyro() {
  for (const e of pyroEmitters) { e.t = -1; e.acc = 0; e.armed = false; e.done = false; }
  for (let i = 0; i < SP_N; i++) { spLife[i] = 0; spSize[i] = 0; }
  spDirty = true;
}
function updatePyro(dt, t, carZ) {

  const speed = Math.max(0,drive.vel*SEG);
  for (const e of pyroEmitters) {
    if (!drive.started) continue;
    if (e.persistent) {
      if (!drive.finale) { e.armed=false; e.t=-1; continue; }
      if (!e.armed) { e.armed=true; e.t=-e.phase-.001; e.acc=0; }
      const was=e.t;
      e.t+=dt;
      if (e.t>e.dur+e.gap) { e.t=0; e.acc=0; emitFlare(e); }
      else if(was<0 && e.t>=0) emitFlare(e);
    } else {
      const dz=e.z-carZ;
      if(e.done && carZ<e.gateZ-34 && dz>6) e.done=false;
      if (e.armed) {
        e.t+=dt;
        if (e.t>e.dur || dz< -18 || (drive.vel<0 && e.gateZ-carZ>34)) {
          e.armed=false; e.t=-1; e.done=true;
        }
      } else if (!e.done && speed>.4 && dz>1 && dz<=32+Math.min(43, speed*.36)-e.phase*12) {
        e.armed=true; e.t=0; e.acc=0; emitFlare(e);
      }
    }
    if (!e.armed || e.t<0 || e.t>e.dur) continue;
    const u = e.t / e.dur;
    const power = (.34 + .66 * Math.min(1, u * 8)) * (1 - smooth(0.66, 1, u) * 0.89);
    e.acc += dt * e.rate * power;
    while (e.acc >= 1) {
      e.acc -= 1;
      const i = spCursor; spCursor = (spCursor + 1) % SP_N;
      const j = i * 3;
      const a = Math.random() * Math.PI * 2, rr = Math.pow(Math.random(), 0.7);
      const boost = Math.random() < 0.15;
      spPos[j] = e.x + Math.cos(a) * rr * 0.34; spPos[j + 1] = 0.28; spPos[j + 2] = e.z + Math.sin(a) * rr * 0.34;
      const spread = (0.9 + Math.random() * 2.1) * (boost ? 0.5 : 1);
      spVel[j] = Math.cos(a)*spread + e.side * (e.persistent ? 2.8 : -1.85) + Math.sin(t*3+e.seed)*1.05;
      spVel[j + 1] = (10.0 + Math.random() * 9.6) * (boost ? 1.18 : 1) * (e.persistent ? 1.12 : 1);
      spVel[j + 2] = Math.sin(a) * spread;
      spMax[i] = spLife[i] = 0.8 + Math.random() * 0.95;
      const pick = Math.random();
      if (pick < 0.45) _spC.setRGB(1.0, 0.46, 0.085);
      else if (pick < 0.78) _spC.copy(e.c1).lerp(_spC2.setRGB(1, 0.9, 0.62), 0.35);
      else if (pick < 0.9) _spC.setRGB(1.0, 0.62, 0.28);
      else _spC.setRGB(1.0, 0.96, 0.86);
      const w=.89+Math.random()*.74+mix.light*.64;
      spBase[j] = _spC.r * w; spBase[j + 1] = _spC.g * w; spBase[j + 2] = _spC.b * w;
      spSize[i] = boost ? .26 + Math.random() * .2 : .12 + Math.random() * .17;
    }
  }
  let alive = false;
  for (let i = 0; i < SP_N; i++) {
    if (spLife[i] <= 0) { if (spSize[i] !== 0) { spSize[i] = 0; alive = true; } continue; }
    alive = true;
    spLife[i] -= dt;
    const j = i * 3;
    spVel[j + 1] -= 14.5 * dt;
    spVel[j] *= (1 - 0.35 * dt); spVel[j + 2] *= (1 - 0.35 * dt);
    spPos[j] += spVel[j] * dt; spPos[j + 1] += spVel[j + 1] * dt; spPos[j + 2] += spVel[j + 2] * dt;
    if (spPos[j + 1] < 0.04) { spPos[j + 1] = 0.04; spVel[j + 1] *= -0.3; spVel[j] *= 0.55; spVel[j + 2] *= 0.55; }
    const f = Math.max(0, spLife[i] / spMax[i]);
    const fl = .82+.18*Math.sin(spLife[i]*23+i);
    spCol[j] = spBase[j] * f * fl; spCol[j + 1] = spBase[j + 1] * f * fl; spCol[j + 2] = spBase[j + 2] * f * fl;
  }
  if (alive || spDirty) {
    spGeo.attributes.position.needsUpdate = true;
    spGeo.attributes.aColor.needsUpdate = true;
    spGeo.attributes.aSize.needsUpdate = true;
  }
  spDirty = alive; pyroPoints.visible=alive;
}


/* ── 四季天气粒子（普通混合：白天黑夜都看得见） ── */
const AMB_N = 480;
const ambPos = new Float32Array(AMB_N * 3), ambCol = new Float32Array(AMB_N * 3);
const ambSize = new Float32Array(AMB_N), ambAlpha = new Float32Array(AMB_N);
const ambSeed = new Float32Array(AMB_N), ambType = new Uint8Array(AMB_N);
const ambGeo = new THREE.BufferGeometry();
ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3).setUsage(THREE.DynamicDrawUsage));
ambGeo.setAttribute('aColor', new THREE.BufferAttribute(ambCol, 3).setUsage(THREE.DynamicDrawUsage));
ambGeo.setAttribute('aSize', new THREE.BufferAttribute(ambSize, 1).setUsage(THREE.DynamicDrawUsage));
ambGeo.setAttribute('aAlpha', new THREE.BufferAttribute(ambAlpha, 1).setUsage(THREE.DynamicDrawUsage));
ambGeo.setAttribute('kind',new THREE.BufferAttribute(ambType,1).setUsage(THREE.DynamicDrawUsage));
ambGeo.setAttribute('offsetSeed',new THREE.BufferAttribute(ambSeed,1).setUsage(THREE.DynamicDrawUsage));
const ambMat = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 800 }, uTime: { value: 0 }, uSpeed: { value: 0 } },
  transparent: true, depthWrite: false, blending: THREE.NormalBlending, fog: false,
  vertexShader: `
    attribute float aSize, aAlpha, kind, offsetSeed;
    attribute vec3 aColor;
    uniform float uScale, uTime, uSpeed;
    varying vec3 vC; varying float vA, vK, vTumble, vStreak; varying vec2 spin;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.);
      float z = max(.1, -mv.z), angle = uTime * (.68 + offsetSeed * 0.9) + offsetSeed * 59.;
      gl_Position = projectionMatrix * mv;
      vK = kind; spin = vec2(cos(angle), sin(angle));
      vTumble = 0.35 + 0.65 * abs(cos(uTime * (1.2 + offsetSeed * 1.6) + offsetSeed * 31.));
      vStreak = (kind > 1.5 && kind < 2.5) ? clamp(uSpeed / 70.0, 0.0, 1.0) : 0.0;
      vC = aColor;
      float size = aSize * uScale / z * (1.0 + vStreak * 0.65);
      gl_PointSize = min(clamp(size, 1.2, 24.), max(9., uScale * .036));
      vA = aAlpha * smoothstep(1.35, 5.55, z) * smoothstep(0., 1., size) * .88;
    }`,
  fragmentShader: `
    varying vec3 vC; varying float vA, vK, vTumble, vStreak; varying vec2 spin;
    void main(){
      vec2 p = (gl_PointCoord - .5) * 2.;
      p = mat2(spin.x, -spin.y, spin.y, spin.x) * p;
      float a = 1. - smoothstep(.05, 1., length(p));
      vec3 c = vC;
      if (vK > .5 && vK < 1.5) {
        // Tumbling leaf / sakura petal silhouette
        vec2 lp = vec2(p.x / max(0.32, vTumble), p.y);
        float blade = abs(lp.x + lp.y * lp.y * .14) / max(.06, .52 - .45 * lp.y * lp.y);
        a = (1. - smoothstep(.66, 1., blade)) * (1. - smoothstep(.62, .95, abs(lp.y)));
        c *= lp.x < 0. ? 1.05 : .74;
      } else if (vK > 1.5 && vK < 2.5) {
        // Crisp velocity-elongated winter snow flake
        vec2 sp = vec2(p.x * (1.0 + vStreak * 1.2), p.y / (1.0 + vStreak * 0.85));
        a = (1. - smoothstep(.08, 1., length(sp)));
      } else if (vK > 2.5) {
        // Delicate 4-point celestial stardust flare
        float star = pow(abs(p.x) + 0.001, 0.72) * pow(abs(p.y) + 0.001, 0.72);
        a = clamp((1. - smoothstep(.06, .42, star)) * (1. - smoothstep(.2, 1., length(p))), 0., 1.);
      } else {
        // Soft glowing firefly / aurora mote core + halo
        float r = length(p);
        a = exp(-r * r * 3.8);
      }
      gl_FragColor = vec4(c, a * vA);
    }`
});
const ambPoints = new THREE.Points(ambGeo, ambMat);
ambPoints.frustumCulled = false;
ambPoints.renderOrder = 8;
scene.add(ambPoints);

const envState = { w: [1, 0, 0, 0], accent: new THREE.Color('#ff5263'), gold: new THREE.Color('#ffd859'), night: 0 };
const _cLeafAmber = new THREE.Color('#ff8e3a');
const _cLeafCrimson = new THREE.Color('#d83d2e');
const _cSakura = new THREE.Color('#ffbfd8');
const _cSnow = new THREE.Color(0.90, 0.96, 1.0);
const _cMote = new THREE.Color('#ffd87a');
const _cAuroraMote = new THREE.Color('#5ef5e0');
const _cAmb = new THREE.Color();

/* ── Dedicated Wet-Road Rear-Tire Rooster-Tail Mist Spray (subtle Forza wake!) ── */
const SPRAY_N = 180;
const srPos = new Float32Array(SPRAY_N * 3), srVel = new Float32Array(SPRAY_N * 3);
const srLife = new Float32Array(SPRAY_N), srMax = new Float32Array(SPRAY_N), srSize = new Float32Array(SPRAY_N), srAlpha = new Float32Array(SPRAY_N);
const srGeo = new THREE.BufferGeometry();
srGeo.setAttribute('position', new THREE.BufferAttribute(srPos, 3).setUsage(THREE.DynamicDrawUsage));
srGeo.setAttribute('aSize', new THREE.BufferAttribute(srSize, 1).setUsage(THREE.DynamicDrawUsage));
srGeo.setAttribute('aAlpha', new THREE.BufferAttribute(srAlpha, 1).setUsage(THREE.DynamicDrawUsage));
const srU = { uScale: { value: 900 }, uTint: { value: new THREE.Color(0.75, 0.82, 0.92) } };
const sprayPoints = new THREE.Points(srGeo, new THREE.ShaderMaterial({
  uniforms: srU, transparent: true, depthWrite: false, blending: THREE.NormalBlending, fog: false,
  vertexShader: `uniform float uScale; attribute float aSize, aAlpha; varying float vA;
    void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * uScale / max(0.5, -mv.z), 1.0, 64.0); }`,
  fragmentShader: `uniform vec3 uTint; varying float vA;
    void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = exp(-r * r * 2.8) * vA; gl_FragColor = vec4(uTint, a); }`
}));
sprayPoints.frustumCulled = false; sprayPoints.renderOrder = 6; scene.add(sprayPoints);
let srCursor = 0, srAcc = 0, srDirty = false;
function updateTireSpray(dt, carZ) {
  const sp = typeof drive !== 'undefined' ? Math.abs(drive.vel) * SEG : 0;
  const stF = clamp(carZ / SEG, 0, MAX_POS);
  // Active strongly in wet biomes (liquid-glass, webwallgl, harbor, emerald, finale)
  const wetK = clamp(0.32 + 0.55 * (1 - smooth(0, 1.1, Math.abs(stF - 1))) + 0.65 * (1 - smooth(0, 1.2, Math.abs(stF - 3)))
    + 0.72 * (1 - smooth(0, 1.2, Math.abs(stF - 9))) + 0.75 * smooth(9.4, 10.6, stF), 0.15, 1.0);
  const spdK = smooth(14, 52, sp) * wetK;
  const cx = (typeof car !== 'undefined' && car && car.position) ? car.position.x : CAR_X;
  const cz = (typeof car !== 'undefined' && car && car.position) ? car.position.z : carZ;
  if (spdK > 0.04) {
    srAcc += dt * (48 + 115 * spdK);
    const sign = Math.sign(drive.vel || 1);
    while (srAcc >= 1) {
      srAcc -= 1;
      for (const side of [-1, 1]) {
        const i = srCursor; srCursor = (srCursor + 1) % SPRAY_N; const j = i * 3;
        srPos[j] = cx + side * (0.86 + (Math.random() - 0.5) * 0.18);
        srPos[j + 1] = 0.08 + Math.random() * 0.16;
        srPos[j + 2] = cz - sign * (1.42 + Math.random() * 0.35);
        srVel[j] = side * (0.55 + Math.random() * 1.15);
        srVel[j + 1] = 0.9 + Math.random() * 1.65 * spdK;
        srVel[j + 2] = -sign * (1.8 + sp * 0.14);
        srMax[i] = srLife[i] = 0.38 + Math.random() * 0.34;
        srSize[i] = 0.65 + Math.random() * 0.85;
        srAlpha[i] = 0.09 * spdK;
      }
    }
  }
  let alive = false;
  for (let i = 0; i < SPRAY_N; i++) {
    if (srLife[i] <= 0) { if (srAlpha[i] !== 0) { srAlpha[i] = 0; alive = true; } continue; }
    alive = true; srLife[i] -= dt; const j = i * 3;
    const f = Math.max(0, srLife[i] / srMax[i]);
    srVel[j] *= Math.exp(-1.8 * dt); srVel[j + 1] = srVel[j + 1] * Math.exp(-1.2 * dt) - 1.4 * dt; srVel[j + 2] *= Math.exp(-2.1 * dt);
    srPos[j] += srVel[j] * dt; srPos[j + 1] = Math.max(0.06, srPos[j + 1] + srVel[j + 1] * dt); srPos[j + 2] += srVel[j + 2] * dt;
    srSize[i] += dt * 1.85;
    srAlpha[i] = f * f * 0.11 * Math.max(0.25, spdK);
  }
  if (alive || srDirty) {
    srGeo.attributes.position.needsUpdate = true;
    srGeo.attributes.aSize.needsUpdate = true;
    srGeo.attributes.aAlpha.needsUpdate = true;
  }
  srDirty = alive; sprayPoints.visible = alive;
  if (typeof ambMat !== 'undefined') srU.uScale.value = ambMat.uniforms.uScale.value;
}
function pickWeatherType() {
  const w = envState.w, r = Math.random() * (w[0] + w[1] + w[2] + w[3] + 1e-5);
  let acc = 0;
  for (let k = 0; k < 4; k++) { acc += w[k]; if (r <= acc) return k; }
  return 0;
}
function respawnAmbient(i, carZ, topOnly) {
  const type = pickWeatherType();
  ambType[i] = type;
  let x, y, z;
  if (type === 0) { x = (Math.random() * 2 - 1) * 48; y = 0.7 + Math.random() * 7; z = carZ - 20 + Math.random() * 105; }
  else if (type === 1) { x = (Math.random() * 2 - 1) * 58; y = 1 + Math.random() * 22; z = carZ - 16 + Math.random() * 105; }
  else if (type === 2) { x = (Math.random() * 2 - 1) * 58; y = 0.6 + Math.random() * 26; z = carZ - 20 + Math.random() * 105; }
  else { x = (Math.random() * 2 - 1) * 52; y = 1 + Math.random() * 20; z = carZ - 16 + Math.random() * 105; }
  if (topOnly && type !== 0) y = 12 + Math.random() * 14;
  const j = i * 3, s = Math.random();
  ambPos[j] = x; ambPos[j + 1] = y; ambPos[j + 2] = z;
  ambSeed[i] = s;
  const stF = clamp(carZ / SEG, 0, MAX_POS);
  if (type === 0) {
    // Summer golden fireflies / M3 cyan aurora motes
    const isAurora = stF > 2.6 && stF < 3.6;
    _cAmb.copy(isAurora ? _cAuroraMote : _cMote).lerp(envState.accent, isAurora ? 0.25 : 0.30).multiplyScalar(1.65);
    ambCol[j] = _cAmb.r; ambCol[j + 1] = _cAmb.g; ambCol[j + 2] = _cAmb.b;
    ambSize[i] = 0.085 + s * 0.095;
  } else if (type === 1) {
    // M6 cherry blossom petals vs Sep–Oct crimson/amber autumn maple leaves
    if (stF > 5.5 && stF < 6.6) {
      _cAmb.copy(_cSakura).lerp(new THREE.Color('#fff5f8'), s * 0.45);
      ambSize[i] = 0.15 + s * 0.13;
    } else {
      _cAmb.copy(s < 0.42 ? _cLeafCrimson : _cLeafAmber).lerp(envState.accent, 0.28);
      ambSize[i] = 0.17 + s * 0.16;
    }
    ambCol[j] = _cAmb.r; ambCol[j + 1] = _cAmb.g; ambCol[j + 2] = _cAmb.b;
  } else if (type === 2) {
    ambCol[j] = _cSnow.r * 1.18; ambCol[j + 1] = _cSnow.g * 1.18; ambCol[j + 2] = _cSnow.b * 1.18;
    ambSize[i] = 0.06 + s * 0.07;
  } else {
    // M11 emerald/gold stardust
    _cAmb.copy(s < 0.3 ? _cAuroraMote : envState.gold).multiplyScalar(2.25);
    ambCol[j] = _cAmb.r; ambCol[j + 1] = _cAmb.g; ambCol[j + 2] = _cAmb.b;
    ambSize[i] = 0.09 + s * 0.115;
  }
  ambAlpha[i] = 0.72;
}
function initAmbient(carZ) {
  for (let i = 0; i < AMB_N; i++) { respawnAmbient(i, carZ, false); ambPos[i * 3 + 1] = Math.random() * 24; }
  ambGeo.setDrawRange(0, AMB_N);
}
function updateAmbient(dt, t, carZ) {
  for (let i = 0; i < AMB_N; i++) {
    const j = i * 3, type = ambType[i], s = ambSeed[i];
    if (type === 0) {
      ambPos[j] += Math.sin(t * 0.5 + s * 37) * 0.8 * dt;
      ambPos[j + 1] += (Math.sin(t * 0.8 + s * 61) * 0.5 + 0.12) * dt;
      ambPos[j + 2] += Math.cos(t * 0.4 + s * 23) * 0.6 * dt;
      ambAlpha[i] = 0.30 + 0.42 * (0.5 + 0.5 * Math.sin(t * 2.1 + s * 50));
    } else if (type === 1) {
      ambPos[j] += (1.2 + Math.sin(t * 1.4 + s * 40) * 2.1) * dt;
      ambPos[j + 1] -= (1.1 + s * 0.9) * dt;
      ambPos[j + 2] += Math.cos(t * 1.1 + s * 31) * 1.1 * dt;
      ambAlpha[i] = 0.82;
    } else if (type === 2) {
      ambPos[j] += (0.6 + Math.sin(t * 0.7 + s * 39) * 1.0) * dt;
      ambPos[j + 1] -= (1.6 + s * 1.5) * dt;
      ambPos[j + 2] += 0.25 * dt;
      ambAlpha[i] = 0.8;
    } else {
      ambPos[j] += Math.sin(t * 0.9 + s * 43) * 0.8 * dt;
      ambPos[j + 1] -= (1.0 + s * 1.0) * dt;
      ambPos[j + 2] += Math.cos(t * 0.7 + s * 27) * 0.5 * dt;
      ambAlpha[i] = 0.62 + 0.34 * (0.5 + 0.5 * Math.sin(t * 4.2 + s * 60));
    }
    if (ambPos[j + 1] < -0.4) respawnAmbient(i, carZ, true);
    else if (ambPos[j] > 62) ambPos[j] -= 124;
    else if (ambPos[j] < -62) ambPos[j] += 124;
    else if (ambPos[j + 2] < carZ - 26 || ambPos[j + 2] > carZ + 92) respawnAmbient(i, carZ, false);
  }
  ambMat.uniforms.uTime.value = t;
  ambMat.uniforms.uSpeed.value = typeof drive !== 'undefined' ? Math.abs(drive.vel) * SEG : 0;
  const at = ambGeo.attributes; at.kind.needsUpdate = at.offsetSeed.needsUpdate = true;
  at.position.needsUpdate = at.aColor.needsUpdate = at.aSize.needsUpdate = at.aAlpha.needsUpdate = true;
  updateTireSpray(dt, carZ);
}

