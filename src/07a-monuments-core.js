/* =========================================================================
 * 7. MONUMENTS · 12 座里程碑（AAA 建筑金属 + 液态玻璃 + 全息立牌核心套件）
 *    Shared helpers consumed by 07b-monuments-1to6.js & 07c-monuments-7to12.js
 * ========================================================================= */
function tube(a, b, r, mat, seg = 8) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, d.length());
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(len));
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, typeof MAX_ANISO !== 'undefined' ? MAX_ANISO : 8);
  return t;
}
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function glowText(text, color, wM, hM, font = 'monospace') {
  const cw = 1024, ch = Math.max(64, Math.round(1024 * hM / wM));
  const tex = canvasTex(cw, ch, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${Math.round(h * 0.66)}px ${font}`;
    g.lineJoin = 'round'; g.lineWidth = Math.max(1, h * 0.043); g.strokeStyle = '#050812d0';
    g.strokeText(text, w * 0.5, h * 0.5, w * 0.96);
    g.shadowColor = color; g.shadowBlur = h * 0.075; g.fillStyle = color;
    g.fillText(text, w / 2, h / 2, w * 0.96);
    g.shadowBlur = 0; g.fillStyle = '#fff6e4'; g.globalAlpha = 0.36;
    g.fillText(text, w / 2, h / 2, w * 0.96);
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(wM, hM),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: hdr('#ffffff', 1.12) })
  );
}

/* ── EXTRA_ASSETS 安全纹理加载器（缺失时优雅回退到程序化 Canvas 纹理） ── */
const _extraTexCache = new Map();
function extraTex(key, opts = {}) {
  const cacheKey = opts.noCache ? null : `${key}|${opts.srgb !== false ? 1 : 0}|${opts.wrap ? 1 : 0}`;
  if (cacheKey && _extraTexCache.has(cacheKey)) return _extraTexCache.get(cacheKey);
  const src = (typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS && EXTRA_ASSETS[key]) ? EXTRA_ASSETS[key] : null;
  let tex;
  if (src) {
    tex = texLoader.load(src, t => {
      if (opts.onLoad) opts.onLoad(t);
    });
    tex.userData = { hasAsset: true, key };
  } else {
    const fw = opts.fw || 256, fh = opts.fh || 256;
    tex = canvasTex(fw, fh, (c, w, h) => {
      if (opts.fallbackDraw) {
        opts.fallbackDraw(c, w, h);
      } else {
        const gr = c.createLinearGradient(0, 0, w, h);
        gr.addColorStop(0, '#10182a'); gr.addColorStop(1, '#1d2d4a');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.strokeStyle = opts.accent || '#4cc9f0'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = 'rgba(235,244,255,0.85)'; c.font = `700 ${Math.round(Math.min(w, h) * 0.11)}px monospace`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText((key || 'DSH').split('/').pop().replace(/\.\w+$/, '').toUpperCase(), w / 2, h / 2);
      }
    });
    tex.userData = { hasAsset: false, key };
    if (opts.onLoad) opts.onLoad(tex);
  }
  tex.wrapS = tex.wrapT = opts.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (opts.srgb !== false) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(opts.aniso || 8, typeof MAX_ANISO !== 'undefined' ? MAX_ANISO : 8);
  if (cacheKey) _extraTexCache.set(cacheKey, tex);
  return tex;
}

/* ── 基础共享材质（兼容 07c 与新增 AAA 建筑材质） ── */
const pearl = new THREE.MeshStandardMaterial({ color: 0xc8cddb, roughness: 0.44, metalness: 0.18, envMapIntensity: 0.78 });
const slate = new THREE.MeshStandardMaterial({ color: 0x1a2130, roughness: 0.38, metalness: 0.76, envMapIntensity: 1.18 });
const obsidian = new THREE.MeshPhysicalMaterial({
  color: 0x0b0f17, roughness: 0.24, metalness: 0.86, clearcoat: 0.58, clearcoatRoughness: 0.16, envMapIntensity: 1.32
});
const anodized = new THREE.MeshStandardMaterial({
  color: 0x1a2232, roughness: 0.32, metalness: 0.9, envMapIntensity: 1.38
});
const _brushedTex = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#aeb6c4'; c.fillRect(0, 0, w, h);
  let s = 42; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < h; y++) {
    const v = Math.round(150 + (r() - 0.5) * 44);
    c.fillStyle = `rgb(${v},${v + 3},${v + 9})`;
    c.fillRect(0, y, w, 1);
  }
  c.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 60; i++) c.fillRect(r() * w, r() * h, 40 + r() * 140, 1);
});
_brushedTex.wrapS = _brushedTex.wrapT = THREE.RepeatWrapping;
const brushedSteel = new THREE.MeshStandardMaterial({
  color: 0xc2cad6, map: _brushedTex, roughness: 0.28, metalness: 0.92, envMapIntensity: 1.48
});
const _concreteTex = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#252932'; c.fillRect(0, 0, w, h);
  let s = 1337; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2400; i++) {
    const v = Math.round(28 + r() * 26);
    c.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
    c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
  c.strokeStyle = 'rgba(10,12,18,0.35)'; c.lineWidth = 2;
  c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
});
_concreteTex.wrapS = _concreteTex.wrapT = THREE.RepeatWrapping; _concreteTex.repeat.set(3, 3);
const concreteMat = new THREE.MeshStandardMaterial({
  color: 0x6c7380, map: _concreteTex, roughness: 0.84, metalness: 0.06, envMapIntensity: 0.45
});

const neon = (hex, k = 2.0) => new THREE.MeshBasicMaterial({
  color: new THREE.Color(hex).multiplyScalar(k <= 1 ? k : 1.0 + Math.min(1.05, (k - 1) * 0.36))
});
const glassy = (hex, opacity = 0.55) => new THREE.MeshPhysicalMaterial({
  color: hex, metalness: 0.1, roughness: 0.06, transparent: true, opacity, envMapIntensity: 1.25,
  emissive: new THREE.Color(hex), emissiveIntensity: 0.12, flatShading: true
});
function glassPaneMat(tint = '#b8e8ff', opacity = 0.24) {
  return new THREE.MeshPhysicalMaterial({
    color: tint, metalness: 0.08, roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.04,
    reflectivity: 0.95, ior: 1.5, transparent: true, opacity, envMapIntensity: 1.65,
    emissive: new THREE.Color(tint), emissiveIntensity: 0.08, depthWrite: false, side: THREE.DoubleSide
  });
}
function holoShaderMat(color = '#4cc9f0', opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opts.opacity !== undefined ? opts.opacity : 0.42 },
      uScan: { value: opts.scan !== undefined ? opts.scan : 48.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: opts.additive !== false ? THREE.AdditiveBlending : THREE.NormalBlending,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uOpacity, uScan;
      uniform vec3 uColor;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float ndv = abs(dot(normalize(vN), normalize(vV)));
        float fres = pow(max(0.0, 1.0 - ndv), 2.2);
        float scan = 0.72 + 0.28 * sin(vUv.y * uScan - uTime * 3.8);
        float sweep = smoothstep(0.0, 0.14, 1.0 - abs(fract(vUv.y * 0.65 - uTime * 0.22) - 0.5) * 2.0);
        float edge = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float a = (0.18 + fres * 0.95 + sweep * 0.35) * scan * edge * uOpacity;
        vec3 col = uColor * (0.9 + fres * 1.45 + sweep * 0.65);
        gl_FragColor = vec4(col, a);
      }`
  });
}

const edgesOf = (mesh, hex, k = 2.2) => {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: hdr(hex, k) }));
  mesh.add(l);
  return l;
};
const starGeo = (() => {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1;
    if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  g.center();
  return g;
})();
const goldMat = new THREE.MeshPhysicalMaterial({
  color: 0xf0b548, metalness: 0.88, roughness: 0.24, clearcoat: 0.65, clearcoatRoughness: 0.12,
  envMapIntensity: 1.25, emissive: 0x6b4600, emissiveIntensity: 0.16
});

/* ── 地标通用部件：铬 / 墨色金属 / 木材 / 纸箱 / 软阴影 / 体积光束 ── */
const chrome = new THREE.MeshStandardMaterial({ color: 0xe6eaf2, roughness: 0.11, metalness: 1.0, envMapIntensity: 1.75 });
const ink = new THREE.MeshStandardMaterial({ color: 0x0d1019, roughness: 0.48, metalness: 0.52 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x704628, roughness: 0.72, metalness: 0.04 });
const cardMat = new THREE.MeshStandardMaterial({ color: 0xc29864, roughness: 0.88 });

const _aoDiscTex = canvasTex(128, 128, (c, w, h) => {
  const gr = c.createRadialGradient(w / 2, h / 2, w * 0.06, w / 2, h / 2, w * 0.5);
  gr.addColorStop(0, 'rgba(0,0,0,0.88)');
  gr.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  gr.addColorStop(0.84, 'rgba(0,0,0,0.10)');
  gr.addColorStop(1, 'rgba(0,0,0,0.0)');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
});
function contactShadow(radius, opacity = 0.58) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 36),
    new THREE.MeshBasicMaterial({
      map: _aoDiscTex, transparent: true, opacity, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.018;
  return m;
}

const bulbHaloTex = canvasTex(64, 64, (c, w, h) => {
  const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.28, 'rgba(255,244,210,0.55)');
  gr.addColorStop(0.65, 'rgba(255,220,160,0.12)');
  gr.addColorStop(1, 'rgba(255,220,160,0)');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
});

/* 软体积光锥：apex 在 y = 0（细端），向 +y 扩散到 y = height（宽端） */
function spotCone(color, height, rad, opacity = 0.16, opts = {}) {
  const tipR = opts.tipR !== undefined ? opts.tipR : 0.14;
  const geo = new THREE.CylinderGeometry(rad, tipR, height, 24, 1, true);
  geo.translate(0, height * 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float h = vUv.y;
        float fall = pow(clamp(1.0 - h, 0.0, 1.0), 1.65) * smoothstep(0.0, 0.06, h);
        float edge = pow(max(abs(dot(normalize(vN), normalize(vV))), 0.0001), 1.75);
        float a = fall * edge * uOpacity;
        gl_FragColor = vec4(uColor * (1.2 + 0.45 * (1.0 - h)), a);
      }`
  });
  return new THREE.Mesh(geo, mat);
}

/* 透明立绘亚克力展示立牌（无黑边，带背光层/斜切玻璃边/阳极底座） */
function standeeCutout(key, height, accent = '#4cc9f0', opts = {}) {
  const grp = new THREE.Group();
  let curW = height * (opts.aspect || 0.78);
  const framePad = 0.22;
  const plinthH = opts.noBase ? 0 : 0.24;

  const backGlowTex = canvasTex(128, 192, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h * 0.48, w * 0.04, w / 2, h * 0.48, w * 0.68);
    gr.addColorStop(0, accent);
    gr.addColorStop(0.55, 'rgba(20,28,48,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const backGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: backGlowTex, transparent: true, opacity: opts.glowOpacity || 0.36,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    })
  );
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    glassPaneMat(opts.glassTint || '#d8eeff', opts.glassOpacity || 0.14)
  );
  const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.09), anodized);
  const bezelBot = new THREE.Mesh(new THREE.BoxGeometry(1, 0.07, 0.11), anodized);
  const bezelL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.09), anodized);
  const bezelR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.09), anodized);
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(1, 0.032, 0.12), neon(accent, 2.8));
  const baseBlock = opts.noBase ? null : new THREE.Mesh(new THREE.BoxGeometry(1, plinthH, 0.48), obsidian);

  const spriteMat = new THREE.MeshBasicMaterial({
    transparent: true, alphaTest: 0.03, depthWrite: false,
    side: THREE.DoubleSide, color: hdr('#ffffff', opts.brightness || 1.08)
  });
  const sprite = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), spriteMat);
  sprite.renderOrder = 2;
  glassPane.renderOrder = 1;
  backGlow.renderOrder = 0;

  let labelMesh = null;
  if (opts.label && !opts.noBase) {
    labelMesh = glowText(opts.label, '#eaf4ff', Math.max(1.2, curW * 0.8), 0.24, 'monospace');
    labelMesh.position.set(0, plinthH * 0.5, 0.255);
    grp.add(labelMesh);
  }

  function applyLayout(aspect) {
    curW = THREE.MathUtils.clamp(height * aspect, height * 0.48, height * 1.15);
    const fw = curW + framePad * 2, fh = height + framePad * 1.4;
    const cy = plinthH + fh * 0.5;
    sprite.scale.set(curW, height, 1);
    sprite.position.set(0, plinthH + height * 0.5 + framePad * 0.45, 0.03);
    backGlow.scale.set(fw * 0.96, fh * 0.96, 1);
    backGlow.position.set(0, cy, -0.04);
    glassPane.scale.set(fw, fh, 1);
    glassPane.position.set(0, cy, -0.01);
    bezelTop.scale.set(fw + 0.06, 1, 1); bezelTop.position.set(0, plinthH + fh, -0.01);
    bezelBot.scale.set(fw + 0.08, 1, 1); bezelBot.position.set(0, plinthH + 0.02, -0.01);
    bezelL.scale.set(1, fh, 1); bezelL.position.set(-fw * 0.5, cy, -0.01);
    bezelR.scale.set(1, fh, 1); bezelR.position.set(fw * 0.5, cy, -0.01);
    ledStrip.scale.set(fw * 0.94, 1, 1); ledStrip.position.set(0, plinthH + 0.05, 0.02);
    if (baseBlock) {
      baseBlock.scale.set(fw + 0.14, 1, 1);
      baseBlock.position.set(0, plinthH * 0.5, 0);
    }
  }

  const tex = extraTex(key, {
    srgb: true,
    accent,
    fallbackDraw: opts.fallbackDraw || ((c, w, h) => {
      c.clearRect(0, 0, w, h);
      const gr = c.createRadialGradient(w / 2, h * 0.42, 12, w / 2, h * 0.48, w * 0.48);
      gr.addColorStop(0, accent); gr.addColorStop(1, 'rgba(30,45,78,0.2)');
      c.fillStyle = gr; c.beginPath(); c.arc(w / 2, h * 0.45, w * 0.34, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.font = '800 28px monospace'; c.textAlign = 'center';
      c.fillText((key || 'MASCOT').split('/').pop().replace(/\.\w+$/, '').toUpperCase(), w / 2, h * 0.85);
    }),
    onLoad: t => {
      if (t.image && t.image.width && t.image.height) {
        applyLayout(t.image.width / t.image.height);
      }
    }
  });
  spriteMat.map = tex;
  applyLayout(opts.aspect || 0.78);
  grp.add(backGlow, glassPane, sprite, bezelTop, bezelBot, bezelL, bezelR, ledStrip);
  if (baseBlock) grp.add(baseBlock);
  return grp;
}

const fadeUpTex = canvasTex(4, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#000000'); gr.addColorStop(0.65, '#3a3a3a'); gr.addColorStop(1, '#ffffff');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const UPLIGHT_GEO = (() => { const g = new THREE.CylinderGeometry(1.9, 0.32, 15, 20, 1, true); g.translate(0, 7.5, 0); return g; })();
function uplight(g, acc, x, z, tilt = 0, k = 1) {
  const fix = cyl(0.22, 0.3, 0.24, 12, anodized, x, 0.12, z);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), neon(acc, 4.5));
  lens.rotation.x = -Math.PI / 2; lens.position.set(x, 0.25, z);
  const beam = new THREE.Mesh(UPLIGHT_GEO, new THREE.MeshBasicMaterial({
    color: hdr(acc, 0.56 * k), alphaMap: fadeUpTex, transparent: true, opacity: 0.088, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false
  }));
  beam.position.set(x, 0.24, z); beam.rotation.z = tilt;
  g.add(fix, lens, beam);
  return beam;
}

/* ── 升级版阶梯建筑基座（Contact AO + 混凝土/曜石阶梯 + 内嵌灯带） ── */
function plinth(g, acc, R, seg = 48) {
  g.add(contactShadow(R + 2.4, 0.62));
  g.add(cyl(R + 1.38, R + 1.56, 0.18, seg, concreteMat, 0, 0.09, 0));
  g.add(cyl(R + 0.86, R + 0.96, 0.18, seg, obsidian, 0, 0.27, 0));
  g.add(cyl(R + 0.54, R + 0.58, 0.08, seg, anodized, 0, 0.40, 0));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 1.40, 0.032, 8, seg * 2), neon(acc, 2.8));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.19;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(R + 0.88, 0.022, 8, seg * 2), neon('#e8f2ff', 1.7));
  ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.37;
  g.add(ring, ring2);
}

/* ── 升级版斜切阳极铝铭牌（高对比度文字 + 玻璃面 + 软阴影） ── */
function plaque(g, st, x, z, rotY = 0) {
  const tex = canvasTex(640, 300, (c, w, h) => {
    rr(c, 6, 6, w - 12, h - 12, 20);
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, 'rgba(9,13,22,0.97)'); bg.addColorStop(1, 'rgba(16,22,36,0.95)');
    c.fillStyle = bg; c.fill();
    c.lineWidth = 3; c.strokeStyle = st.accent; c.stroke();
    c.fillStyle = st.accent; c.fillRect(32, 24, 96, 4);
    c.fillStyle = st.accent; c.font = '700 24px monospace'; c.textAlign = 'left';
    c.fillText(`STOP ${pad2(st.idx + 1)} · DAY ${st.day}`, 34, 60);
    c.fillStyle = '#ffffff'; c.font = '800 54px sans-serif';
    c.fillText(st.shortName, 34, 134, w - 68);
    c.fillStyle = 'rgba(216,228,248,0.92)'; c.font = '600 25px monospace';
    c.fillText(st.date, 34, 188, w - 68);
    c.fillText(st.ver, 34, 226, w - 68);
    c.fillStyle = 'rgba(255,216,89,0.94)'; c.font = '600 22px sans-serif';
    c.fillText(st.chapter, 34, 266, w - 68);
  });
  const p = new THREE.Group();
  p.add(contactShadow(1.05, 0.45));
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(2.04, 0.96),
    new THREE.MeshBasicMaterial({ map: tex, color: hdr('#ffffff', 1.2) })
  );
  face.position.set(0, 1.07, 0.072); face.rotation.x = -0.34;
  const back = box(2.18, 1.1, 0.11, anodized, 0, 1.05, 0.015); back.rotation.x = -0.34;
  const rim = box(2.08, 0.03, 0.04, neon(st.accent, 2.6), 0, 0.54, 0.2); rim.rotation.x = -0.34;
  p.add(face, back, rim, box(0.11, 0.92, 0.11, brushedSteel, 0, 0.46, -0.1), box(0.76, 0.07, 0.54, obsidian, 0, 0.035, -0.1));
  p.position.set(x, 0, z); p.rotation.y = rotY;
  g.add(p);
}

const _bbQ = new THREE.Quaternion();
const faceCamera = (obj, parent) => { parent.getWorldQuaternion(_bbQ).invert(); obj.quaternion.copy(_bbQ).multiply(camera.quaternion); };
function bulbString(g, pts, color, anim, mode = 'twinkle') {
  const n = pts.length;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  const base = new THREE.Color(color), c = new THREE.Color();
  pts.forEach((p, i) => { setInst(mesh, i, p.x, p.y, p.z, p.r || 0.085, p.r || 0.085, p.r || 0.085); mesh.setColorAt(i, base); });
  mesh.frustumCulled = false;
  g.add(mesh);
  // 附带柔和光晕点云（单次 draw call）
  const hPos = new Float32Array(n * 3);
  pts.forEach((p, i) => { hPos[i * 3] = p.x; hPos[i * 3 + 1] = p.y; hPos[i * 3 + 2] = p.z; });
  const hGeo = new THREE.BufferGeometry();
  hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
  const halos = new THREE.Points(hGeo, new THREE.PointsMaterial({
    map: bulbHaloTex, color: new THREE.Color(color).multiplyScalar(1.35),
    size: 0.62, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  halos.frustumCulled = false;
  g.add(halos);
  anim.push(t => {
    for (let i = 0; i < n; i++) {
      const k = mode === 'chase'
        ? 0.35 + 2.6 * Math.max(0, Math.sin(t * 5.0 - i * 0.55))
        : 1.2 + 1.35 * (0.5 + 0.5 * Math.sin(t * (1.4 + (i % 5) * 0.37) + i * 2.1));
      mesh.setColorAt(i, c.copy(base).multiplyScalar(k));
    }
    mesh.instanceColor.needsUpdate = true;
    halos.material.opacity = 0.42 + 0.16 * Math.sin(t * 1.9);
  });
  return mesh;
}
const sagLine = (a, b, n, sag) => Array.from({ length: n }, (_, i) => {
  const f = i / (n - 1);
  return new THREE.Vector3().lerpVectors(a, b, f).add(new THREE.Vector3(0, -Math.sin(f * Math.PI) * sag, 0));
});
function codeTex(acc, cols = 26, rows = 22, w = 512, h = 512, bg = '#090c16') {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return canvasTex(w, h, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    const lh = h / rows;
    for (let y = 0; y < rows; y++) {
      let x = 16 + Math.floor(r() * 4) * 18;
      const segs = 1 + Math.floor(r() * 4);
      for (let k = 0; k < segs && x < w - 30; k++) {
        const len = 20 + r() * 110;
        c.fillStyle = [acc, '#8fb7ff', '#ffffff', '#ffd859', '#7ee0b0'][Math.floor(r() * 5)];
        c.globalAlpha = 0.45 + r() * 0.5;
        c.fillRect(x, y * lh + lh * 0.3, Math.min(len, w - 20 - x), lh * 0.38);
        x += len + 12;
      }
    }
    c.globalAlpha = 1;
  });
}

const LANDMARKS = {
