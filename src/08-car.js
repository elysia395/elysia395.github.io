/* =========================================================================
 * 8. THE RED CAR · DSH·10K Hero Hyper-GT（Candy Soul Red + Swan-Neck Aero）
 * ========================================================================= */
const sgnpow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
function spline(keys) {
  return x => {
    let i = 0;
    while (i < keys.length - 2 && x > keys[i + 1][0]) i++;
    const p0 = keys[Math.max(0, i - 1)][1], p1 = keys[i][1], p2 = keys[i + 1][1], p3 = keys[Math.min(keys.length - 1, i + 2)][1];
    const t = clamp((x - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), 0, 1);
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  };
}
function loft(rings, wrap, caps) {
  const nR = rings.length, nP = rings[0].length, pos = [], idx = [], uv = [];
  rings.forEach((r, ri) => r.forEach((p, pi) => { pos.push(p[0], p[1], p[2]); uv.push(pi / nP, ri / (nR - 1)); }));
  const cols = wrap ? nP : nP - 1;
  for (let r = 0; r < nR - 1; r++) for (let p = 0; p < cols; p++) {
    const a = r * nP + p, b = r * nP + (p + 1) % nP, c = a + nP, d = b + nP;
    idx.push(a, b, c, b, d, c);
  }
  if (caps) {
    const cap = (ri, flip) => {
      const base = pos.length / 3;
      let cx = 0, cy = 0, cz = 0;
      for (const p of rings[ri]) { pos.push(p[0], p[1], p[2]); uv.push(0.5 + p[0] * 0.2, 0.5 + p[1] * 0.2); cx += p[0]; cy += p[1]; cz += p[2]; }
      pos.push(cx / nP, cy / nP, cz / nP); uv.push(0.5, 0.5);
      const c = base + nP;
      for (let p = 0; p < nP; p++) { const a = base + p, b = base + (p + 1) % nP; if (flip) idx.push(c, b, a); else idx.push(c, a, b); }
    };
    cap(0, true); cap(nR - 1, false);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ── Lean static geometry batcher (zero extra deps, cuts car draw calls ~3.5x) ── */
function carMergeGeos(list) {
  let totalVerts = 0;
  const norms = list.map(raw => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    totalVerts += g.attributes.position.count;
    return g;
  });
  const pos = new Float32Array(totalVerts * 3);
  const nrm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  let off = 0;
  for (const g of norms) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    pos.set(p.array, off * 3);
    nrm.set(n.array, off * 3);
    if (u) uv.set(u.array, off * 2);
    off += p.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}
function carXform(geo, o) {
  if (!o) return geo;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ'));
  m.compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), q, new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
  geo.applyMatrix4(m);
  return geo;
}
function carBatcher(parent) {
  const buckets = new Map();
  return {
    add(mat, geo, opt, castShadow = false) {
      if (opt) carXform(geo, opt);
      const key = `${mat.uuid}|${castShadow ? 1 : 0}`;
      let b = buckets.get(key);
      if (!b) { b = { mat, castShadow, geos: [] }; buckets.set(key, b); }
      b.geos.push(geo);
      return geo;
    },
    box(mat, w, h, d, opt, castShadow = false) {
      return this.add(mat, new THREE.BoxGeometry(w, h, d), opt, castShadow);
    },
    cyl(mat, rt, rb, h, seg, opt, open = false, castShadow = false) {
      return this.add(mat, new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), opt, castShadow);
    },
    tube(mat, pts, r, seg = 24, radSeg = 6, closed = false) {
      return this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, radSeg, closed));
    },
    flush() {
      for (const b of buckets.values()) {
        if (!b.geos.length) continue;
        const m = new THREE.Mesh(b.geos.length === 1 ? b.geos[0] : carMergeGeos(b.geos), b.mat);
        if (b.geos.length > 1) for (const g of b.geos) g.dispose();
        m.castShadow = b.castShadow;
        parent.add(m);
      }
      buckets.clear();
    }
  };
}

/* ── Sculpted hyper-GT proportions & wheel constants ── */
const bTop = spline([
  [-2.22, 0.76], [-2.02, 0.86], [-1.42, 0.91], [-0.58, 0.855],
  [0.48, 0.835], [1.22, 0.765], [1.80, 0.645], [2.10, 0.53], [2.22, 0.44]
]);
const bBot = spline([
  [-2.22, 0.255], [-1.92, 0.19], [-1.22, 0.155], [1.42, 0.155], [1.94, 0.185], [2.22, 0.215]
]);
const bHalf = spline([
  [-2.22, 0.72], [-2.02, 0.885], [-1.48, 0.955], [-0.72, 0.925],
  [-0.02, 0.895], [0.76, 0.91], [1.46, 0.935], [1.96, 0.84], [2.22, 0.62]
]);
const WHEEL_Z = 1.32, WHEEL_R = 0.36;
const bHalfAt = z => bHalf(z)
  + 0.056 * Math.exp(-(((z - WHEEL_Z) / 0.42) ** 2))
  + 0.068 * Math.exp(-(((z + WHEEL_Z - 0.02) / 0.46) ** 2));

const roofY = spline([
  [-1.52, 0.855], [-1.12, 1.045], [-0.56, 1.185], [-0.04, 1.205],
  [0.32, 1.15], [0.72, 0.985], [0.96, 0.815]
]);

// Hyper-GT body surface with coke-bottle door scallop, hood cooling channels & rear fascia dish
const bodyPt = (z, a, out = 1.0) => {
  const yt = bTop(z), yb = bBot(z), hw = bHalfAt(z), yc = yb + 0.52 * (yt - yb);
  const ca = Math.cos(a), sa = Math.sin(a);
  let x = hw * sgnpow(ca, 0.48);
  let y = sa >= 0 ? yc + (yt - yc) * Math.pow(sa, 0.58) : yc - (yc - yb) * Math.pow(-sa, 0.44);
  // Concave side door aero scallop feeding the rear haunch intake
  const zScallop = smooth(-0.98, -0.58, z) * (1 - smooth(0.50, 0.86, z));
  const yScallop = Math.exp(-(((sa + 0.04) / 0.44) ** 2));
  const flankMask = smooth(0.62, 0.94, Math.abs(ca));
  x *= 1 - 0.062 * zScallop * yScallop * flankMask;
  // Twin subtle sculpted hood channels flanking a crisp center ridge
  if (z > 0.92 && z < 2.02 && sa > 0.72) {
    const hz = smooth(0.92, 1.22, z) * (1 - smooth(1.76, 2.02, z));
    const hLat = Math.exp(-(((Math.abs(ca) - 0.34) / 0.16) ** 2));
    y -= 0.024 * hz * hLat * smooth(0.72, 0.96, sa);
    y += 0.012 * hz * Math.exp(-((ca / 0.12) ** 2)) * smooth(0.84, 1.0, sa);
  }
  // Subtle recessed rear fascia dish so lightbar & diffuser sit flush inside bodywork
  let zz = z;
  if (z < -2.06) {
    const rDish = smooth(-2.06, -2.22, z) * smooth(0.15, 0.82, 1 - Math.abs(ca)) * (1 - smooth(0.45, 0.92, Math.abs(sa - 0.05)));
    zz += 0.028 * rDish;
  }
  // Crisp muscular haunch shoulder crease above rear wheel
  const hRidge = Math.exp(-(((z + 1.28) / 0.56) ** 2)) * Math.exp(-(((sa - 0.55) / 0.24) ** 2)) * flankMask;
  x *= 1 + 0.024 * hRidge;
  // Recessed wheel-well pockets so candy-red bodywork never clips inside wheels, brake discs, or calipers
  if (Math.abs(ca) > 0.62 && y < WHEEL_R + 0.44) {
    const drF = Math.hypot(z - WHEEL_Z, y - WHEEL_R);
    const drR = Math.hypot(z + WHEEL_Z, y - WHEEL_R);
    const dr = Math.min(drF, drR);
    const well = smooth(0.45, 0.37, dr) * smooth(0.62, 0.84, Math.abs(ca)) * (1 - smooth(WHEEL_R + 0.34, WHEEL_R + 0.44, y));
    if (well > 0.001) {
      const absX = Math.abs(x);
      x = Math.sign(x) * lerp(absX, Math.min(absX, 0.755), well);
    }
  }
  return new THREE.Vector3(x * out, y, zz);
};

const cabPt = (z, a, out = 1.0) => {
  const base = bTop(z) - 0.045, h = Math.max(0.004, roofY(z) - base), hwB = bHalfAt(z) * 0.79;
  const sa = Math.sin(a), ca = Math.cos(a);
  // Subtle double-bubble roof recess in the center span
  const bubble = z > -0.78 && z < 0.32 ? -0.016 * Math.exp(-((ca / 0.22) ** 2)) * smooth(0.85, 1.0, sa) : 0;
  return new THREE.Vector3(
    hwB * sgnpow(ca, 0.74) * (1 - 0.245 * Math.pow(sa, 1.55)) * out,
    base + (h * Math.pow(sa, 0.61) + bubble) * (out > 1 ? 1 + (out - 1) * 0.5 : 1),
    z
  );
};

const bodyGeo = (() => {
  const NR = 96, NM = 64, rings = [];
  for (let i = 0; i <= NR; i++) {
    const z = -2.22 + 4.44 * (0.5 - 0.5 * Math.cos(Math.PI * i / NR));
    const ring = [];
    for (let j = 0; j < NM; j++) {
      const p = bodyPt(z, j / NM * Math.PI * 2, 1.0);
      ring.push([p.x, p.y, p.z]);
    }
    rings.push(ring);
  }
  return loft(rings, true, true);
})();

const { cabinGlassGeo, cabinRoofGeo } = (() => {
  const NG = 56, NK = 34, Z0 = -1.52, LEN = 2.48, pos = [], uv = [], gIdx = [], rIdx = [];
  for (let i = 0; i <= NG; i++) {
    const z = Z0 + LEN * i / NG;
    for (let k = 0; k <= NK; k++) {
      const a = k / NK * Math.PI;
      const p = cabPt(z, a, 1.0);
      pos.push(p.x, p.y, p.z);
      uv.push(k / NK, i / NG);
    }
  }
  for (let r = 0; r < NG; r++) for (let k = 0; k < NK; k++) {
    const a = r * (NK + 1) + k, b = a + 1, c = a + NK + 1, d = c + 1;
    const zm = Z0 + LEN * (r + 0.5) / NG, am = (k + 0.5) / NK * 180;
    const isRoof = zm > -0.76 && zm < 0.30 && am > 50 && am < 130;
    (isRoof ? rIdx : gIdx).push(a, b, c, b, d, c);
  }
  const full = new THREE.BufferGeometry();
  full.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  full.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  full.setIndex([...gIdx, ...rIdx]);
  full.computeVertexNormals();
  const makePart = indices => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', full.attributes.position);
    g.setAttribute('normal', full.attributes.normal);
    g.setAttribute('uv', full.attributes.uv);
    g.setIndex(indices);
    return g;
  };
  return { cabinGlassGeo: makePart(gIdx), cabinRoofGeo: makePart(rIdx) };
})();

/* ── Hero Materials: Candy Soul Red Clearcoat, Smoked Automotive Glass, Carbon & Titanium ── */
TEX.flakes.repeat.set(44, 36);
const paint = new THREE.MeshPhysicalMaterial({
  color: 0xb40615,
  metalness: 0.72,
  roughness: 0.16,
  clearcoat: 1.0,
  clearcoatRoughness: 0.035,
  envMapIntensity: 1.55,
  emissive: 0x260106,
  emissiveIntensity: 0.12,
  normalMap: TEX.flakes,
  normalScale: new THREE.Vector2(0.088, 0.088)
});
const panelTint = { value: new THREE.Color() }, panelPulse = { value: 0 };
paint.onBeforeCompile = sh => {
  sh.uniforms.panelTint = panelTint;
  sh.uniforms.panelPulse = panelPulse;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform vec3 panelTint;
      uniform float panelPulse;`)
    .replace('#include <opaque_fragment>', `
      {
        float carNdotV = max(0.0, dot(normalize(normal), normalize(vViewPosition)));
        float carFr = pow(1.0 - carNdotV, 2.2);
        float carEdge = pow(1.0 - carNdotV, 4.6);
        float carLuma = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        // Mazda Soul Red / Rosso Corsa: rich blood-ruby core + subtle amber-gold Fresnel metallic flop
        vec3 rubyCore = vec3(1.10, 0.85, 0.82);
        outgoingLight *= mix(vec3(1.0), rubyCore, (1.0 - carFr) * 0.42);
        vec3 flopTint = mix(vec3(1.0, 0.14, 0.05), vec3(1.0, 0.56, 0.16), carEdge);
        outgoingLight += flopTint * carFr * min(carLuma * 0.62, 0.48);
        outgoingLight += panelTint * panelPulse * carFr * 0.16;
      }
      #include <opaque_fragment>`);
};

const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x060b14,
  metalness: 0.14,
  roughness: 0.045,
  clearcoat: 1.0,
  clearcoatRoughness: 0.025,
  reflectivity: 0.96,
  envMapIntensity: 1.55,
  transparent: true,
  opacity: 0.66,
  depthWrite: false
});
glassMat.onBeforeCompile = sh => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
    {
      float gNdotV = max(0.0, dot(normalize(normal), normalize(vViewPosition)));
      float gFr = pow(1.0 - gNdotV, 2.4);
      diffuseColor.a = clamp(mix(0.46, 0.92, gFr), 0.42, 0.94);
    }
    #include <opaque_fragment>`);
};

const carbonFiber = canvasTex(128, 128, (g, w, h) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    g.fillStyle = (x + y) % 2 ? '#232833' : '#10141d'; g.fillRect(x * 8, y * 8, 8, 8);
    g.fillStyle = (x + y) % 2 ? '#3b4150' : '#2d323e'; g.fillRect(x * 8, y * 8, (x + y) % 2 ? 2 : 8, (x + y) % 2 ? 8 : 2);
  }
});
carbonFiber.wrapS = carbonFiber.wrapT = THREE.RepeatWrapping; carbonFiber.repeat.set(9, 3);
const carbon = new THREE.MeshPhysicalMaterial({
  map: carbonFiber, roughness: 0.28, metalness: 0.34, clearcoat: 0.72, clearcoatRoughness: 0.12, envMapIntensity: 1.05
});

const carTitanium = new THREE.MeshStandardMaterial({ color: 0xadb4c0, metalness: 0.94, roughness: 0.2, envMapIntensity: 1.45 });
const carMachined = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, metalness: 0.96, roughness: 0.12, envMapIntensity: 1.65 });
const carAnodized = new THREE.MeshStandardMaterial({ color: 0x1a1e28, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.1 });
const carHeatBlue = new THREE.MeshStandardMaterial({ color: 0x4b74d8, metalness: 0.96, roughness: 0.16, emissive: 0x162254, emissiveIntensity: 0.25, envMapIntensity: 1.55 });
const carGoldPin = new THREE.MeshStandardMaterial({ color: 0xf0c068, metalness: 0.85, roughness: 0.24, envMapIntensity: 1.35 });
const carCrimsonAno = new THREE.MeshStandardMaterial({ color: 0xc21424, metalness: 0.78, roughness: 0.22, envMapIntensity: 1.25 });
const carAlcantara = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.94, metalness: 0.04 });
const carEngineRed = new THREE.MeshStandardMaterial({ color: 0x8f0d19, roughness: 0.38, metalness: 0.42, emissive: 0x2a0306, emissiveIntensity: 0.28 });
const drlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.6, 1.9) });
const amberSide = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.48, 0.05) });
const runningRed = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.025, 0.02) });
const plateGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.48, 1.24) });
const darkTrim = new THREE.MeshBasicMaterial({ color: 0x040507 });
const trim = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.56, metalness: 0.38 });
const rubberSeal = new THREE.MeshStandardMaterial({ color: 0x08090e, roughness: 0.82, metalness: 0.03 });
const lensSmoke = new THREE.MeshPhysicalMaterial({ color: 0x0b060a, roughness: 0.14, metalness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.04, envMapIntensity: 1.0 });
const seamMat = new THREE.MeshBasicMaterial({ color: 0x160205 });
const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 5.1, 4.3) });
const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.045, 0.055) });
const fogLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.05, 0.04) });

let frontGrille;
const iconSrc = (typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS['icon.webp'])
  ? EXTRA_ASSETS['icon.webp'] : (typeof ICON !== 'undefined' ? ICON : null);
const iconCrestTex = (() => {
  if (iconSrc) {
    const t = texLoader.load(iconSrc);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, MAX_ANISO);
    return t;
  }
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#38bdf8';
    g.beginPath(); g.arc(w / 2, h / 2, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = '900 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('10K', w / 2, h / 2 + 2);
  });
})();

const car = new THREE.Group();
const chassis = new THREE.Group();
car.add(chassis);
scene.add(car);

const car_tailHaloMat = (() => {
  const tex = canvasTex(256, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,34,42,0.92)');
    gr.addColorStop(0.28, 'rgba(255,16,28,0.48)');
    gr.addColorStop(0.65, 'rgba(180,0,18,0.12)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(w / 2, h / 2); g.scale(1, h / w * 1.15); g.translate(-w / 2, -h / 2);
    g.fillStyle = gr; g.fillRect(0, -h, w, h * 3);
    g.restore();
  });
  return new THREE.MeshBasicMaterial({
    map: tex, color: new THREE.Color(1.8, 0.08, 0.10),
    transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  });
})();

const car_flames = [];
{
  // Core body + split opaque roof & smoked Fresnel cabin glass
  const body = new THREE.Mesh(bodyGeo, paint); body.castShadow = true;
  const cabinRoof = new THREE.Mesh(cabinRoofGeo, paint); cabinRoof.castShadow = true;
  const cabinGlass = new THREE.Mesh(cabinGlassGeo, glassMat);
  cabinGlass.castShadow = false; cabinGlass.renderOrder = 2;
  chassis.add(body, cabinRoof, cabinGlass);

  // Subtle panoramic carbon roof center insert
  const patchGeo = (U, V, point) => {
    const positions = [], texcoords = [], indices = [];
    for (let a = 0; a <= U; a++) for (let b = 0; b <= V; b++) {
      const u = a / U, v = b / V, p = point(u, v);
      positions.push(p.x, p.y, p.z); texcoords.push(u, v);
      if (a && b) { const k = a * (V + 1) + b; indices.push(k - 2 - V, k - 1, k, k - 2 - V, k, k - 1 - V); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2));
    g.setIndex(indices); g.computeVertexNormals();
    return g;
  };
  const extrudePanel = (w, h, r, depth, taper = 0) => {
    const hw = w * 0.5, hh = h * 0.5, s = new THREE.Shape();
    s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw + taper, hh - r); s.quadraticCurveTo(hw + taper, hh, hw + taper - r, hh);
    s.lineTo(-hw - taper + r, hh); s.quadraticCurveTo(-hw - taper, hh, -hw - taper, hh - r);
    s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return new THREE.ExtrudeGeometry(s, { depth, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2 });
  };

  const bat = carBatcher(chassis);

  // Double-bubble carbon roof inlay
  bat.add(carbon, patchGeo(12, 10, (u, v) => cabPt(-0.74 + u * 1.02, THREE.MathUtils.degToRad(62 + v * 56), 1.007)));

  /* ── Smoked Cockpit Interior: Bucket Seats, Roll-Cage, Steering Wheel, Digital Cluster, Whale-Maid Charm ── */
  {
    // Dark Alcantara cockpit tub + firewall + center console
    bat.box(carAlcantara, 1.18, 0.04, 1.48, { y: 0.49, z: -0.04 });
    bat.box(carAlcantara, 1.24, 0.44, 0.06, { y: 0.70, z: -0.76 });
    bat.box(carAlcantara, 0.16, 0.24, 1.08, { y: 0.63, z: 0.04 });
    bat.box(carbon, 0.14, 0.025, 0.72, { y: 0.755, z: 0.08 });
    // Sculpted dashboard cowl
    bat.box(carAlcantara, 1.22, 0.18, 0.34, { y: 0.78, z: 0.54, rx: -0.22 });
    bat.box(carbon, 1.16, 0.025, 0.20, { y: 0.865, z: 0.49, rx: -0.18 });

    // Twin sculpted sport bucket seats (LHD: driver +X)
    for (const s of [-1, 1]) {
      const sx = s * 0.34;
      bat.box(carAlcantara, 0.40, 0.075, 0.46, { x: sx, y: 0.54, z: 0.02, rx: -0.08 });
      bat.box(carAlcantara, 0.38, 0.48, 0.095, { x: sx, y: 0.78, z: -0.22, rx: -0.28 });
      bat.box(carAlcantara, 0.24, 0.19, 0.09, { x: sx, y: 1.03, z: -0.30, rx: -0.24 });
      for (const b of [-1, 1]) {
        bat.box(carAlcantara, 0.065, 0.36, 0.16, { x: sx + b * 0.185, y: 0.76, z: -0.15, rx: -0.28, ry: b * -0.26 });
      }
      // Subtle crimson harness bezel strips on seat shoulders
      bat.box(carCrimsonAno, 0.045, 0.025, 0.025, { x: sx - 0.075, y: 0.94, z: -0.215, rx: -0.24 });
      bat.box(carCrimsonAno, 0.045, 0.025, 0.025, { x: sx + 0.075, y: 0.94, z: -0.215, rx: -0.24 });
    }

    // Flat-bottom GT steering wheel (LHD driver at +X = +0.34)
    bat.cyl(carAnodized, 0.022, 0.026, 0.18, 10, { x: 0.34, y: 0.80, z: 0.40, rx: Math.PI / 2 - 0.22 });
    bat.add(carAlcantara, new THREE.TorusGeometry(0.132, 0.018, 8, 22), { x: 0.34, y: 0.815, z: 0.30, rx: -0.22 });
    bat.box(carCrimsonAno, 0.024, 0.03, 0.04, { x: 0.34, y: 0.945, z: 0.275, rx: -0.22 });
    bat.box(carAnodized, 0.24, 0.025, 0.016, { x: 0.34, y: 0.80, z: 0.305, rx: -0.22 });

    // Anodized crimson-titanium roll-cage main hoop + diagonal rear X-brace (clearly legible through rear glass)
    const hoop = [
      new THREE.Vector3(-0.56, 0.56, -0.58),
      new THREE.Vector3(-0.52, 0.96, -0.56),
      new THREE.Vector3(-0.34, 1.11, -0.54),
      new THREE.Vector3(0, 1.135, -0.535),
      new THREE.Vector3(0.34, 1.11, -0.54),
      new THREE.Vector3(0.52, 0.96, -0.56),
      new THREE.Vector3(0.56, 0.56, -0.58)
    ];
    bat.tube(carCrimsonAno, hoop, 0.022, 24, 8);
    bat.tube(carCrimsonAno, [new THREE.Vector3(-0.46, 0.78, -0.57), new THREE.Vector3(0.46, 0.78, -0.57)], 0.016, 8, 6);
    bat.tube(carTitanium, [new THREE.Vector3(-0.34, 1.07, -0.56), new THREE.Vector3(0.38, 0.62, -1.16)], 0.017, 10, 6);
    bat.tube(carTitanium, [new THREE.Vector3(0.34, 1.07, -0.56), new THREE.Vector3(-0.38, 0.62, -1.16)], 0.017, 10, 6);

    // Mid-engine bay silhouette under rear fastback glass
    bat.box(carAlcantara, 0.88, 0.06, 0.66, { y: 0.60, z: -1.12 });
    for (const s of [-1, 1]) {
      bat.box(carEngineRed, 0.16, 0.075, 0.52, { x: s * 0.24, y: 0.67, z: -1.12, rz: -s * 0.28 });
      bat.box(carMachined, 0.035, 0.02, 0.46, { x: s * 0.20, y: 0.715, z: -1.12, rz: -s * 0.28 });
    }
    bat.box(carbon, 0.16, 0.065, 0.48, { y: 0.70, z: -1.12 });
    bat.box(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.36, 0.08) }), 0.018, 0.008, 0.42, { y: 0.655, z: -1.12 });

    // Glowing cyan/amber digital cockpit gauge cluster
    const dashTex = canvasTex(512, 160, (g, w, h) => {
      g.fillStyle = '#040914'; g.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.64;
      g.lineWidth = 10; g.strokeStyle = 'rgba(38,224,255,0.22)';
      g.beginPath(); g.arc(cx, cy, 58, Math.PI * 0.9, Math.PI * 2.1); g.stroke();
      g.strokeStyle = '#36ecff'; g.beginPath(); g.arc(cx, cy, 58, Math.PI * 0.9, Math.PI * 1.72); g.stroke();
      g.strokeStyle = '#ff9f1c'; g.beginPath(); g.arc(cx, cy, 58, Math.PI * 1.72, Math.PI * 2.1); g.stroke();
      g.fillStyle = '#e8fbff'; g.font = '900 44px Consolas,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('10K', cx, cy - 2);
      g.fillStyle = '#ffb84d'; g.font = '700 18px monospace';
      g.fillText('DSH · GT', cx, cy + 28);
      for (const side of [-1, 1]) {
        g.fillStyle = side < 0 ? '#36ecff' : '#ffb84d';
        g.fillRect(cx + side * 120 - 38, 44, 76, 8);
        g.fillStyle = 'rgba(130,220,255,0.45)';
        g.fillRect(cx + side * 120 - 38, 66, 54, 6);
        g.fillRect(cx + side * 120 - 38, 84, 64, 6);
      }
    });
    const dashCluster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.115),
      new THREE.MeshBasicMaterial({ map: dashTex, color: new THREE.Color(1.4, 1.4, 1.4), side: THREE.DoubleSide })
    );
    dashCluster.position.set(0.34, 0.805, 0.45);
    dashCluster.rotation.set(-0.26, Math.PI, 0);
    chassis.add(dashCluster);

    // Slim center console telemetry screen
    const centerScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.28, 0.92, 1.25), side: THREE.DoubleSide })
    );
    centerScr.position.set(0, 0.775, 0.43);
    centerScr.rotation.set(-0.34, Math.PI, 0);
    chassis.add(centerScr);

    // Tiny cute glowing whale-maid dash charm on center cowl
    bat.cyl(carAnodized, 0.026, 0.032, 0.016, 12, { x: -0.02, y: 0.875, z: 0.44 });
    const charmMat = new THREE.MeshBasicMaterial({
      map: iconCrestTex, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide,
      color: new THREE.Color(1.25, 1.45, 1.65)
    });
    const charm = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.105), charmMat);
    charm.position.set(-0.02, 0.935, 0.44);
    charm.rotation.y = Math.PI;
    chassis.add(charm);
  }

  /* ── Honeycomb grille texture ── */
  const honey = canvasTex(256, 48, (g, w, h) => {
    g.fillStyle = '#040508'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#383e4c'; g.lineWidth = 1.6;
    for (let y = 0; y < h + 8; y += 7) for (let x = (y / 7) % 2 ? 4 : 0; x < w + 8; x += 8) {
      g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 4, y + Math.sin(a) * 4); }
      g.closePath(); g.stroke();
    }
  });
  frontGrille = honey;
  const ventMat = new THREE.MeshStandardMaterial({ map: honey, roughness: 0.62, metalness: 0.4, side: THREE.DoubleSide });

  /* ── Rear Fascia: Smoked Full-Width OLED Lightbar, Diffuser Strakes, Quad Titanium Exhausts ── */
  {
    // Recessed smoked lightbar cavity + lower carbon diffuser housing + anodized plate pocket
    bat.add(lensSmoke, extrudePanel(1.38, 0.118, 0.044, 0.052, 0.032), { y: 0.692, z: -2.238 });
    bat.add(carbon, extrudePanel(1.42, 0.215, 0.058, 0.13, 0.048), { y: 0.34, z: -2.275 });
    bat.add(carAnodized, extrudePanel(0.54, 0.148, 0.018, 0.045, 0.008), { y: 0.532, z: -2.24 });

    // Razor-sharp continuous upper OLED ruby blade spanning full rear width
    const barPts = [];
    for (let i = 0; i <= 24; i++) {
      const f = (i / 24) * 2 - 1;
      barPts.push(new THREE.Vector3(f * 0.685, 0.728 + Math.pow(Math.abs(f), 3.4) * 0.022, -2.256 + f * f * 0.032));
    }
    bat.tube(runningRed, barPts, 0.0085, 32, 6);

    // Lower razor ruby accent line + center high-mount 3rd brake LED bar
    bat.box(tailMat, 0.28, 0.011, 0.014, { y: 0.66, z: -2.26 });
    bat.box(tailMat, 0.34, 0.014, 0.018, { y: 0.858, z: -2.04 });

    // Precision segmented 3D OLED blades (10 per side) + inner amber accents + rear extractor grilles
    for (const s of [-1, 1]) {
      const lampCurve = [0.06, 0.24, 0.44, 0.58, 0.66, 0.69].map((x, i) =>
        new THREE.Vector3(s * x, 0.664 + (i > 3 ? (i - 3) * 0.016 : 0), -2.258 + x * x * 0.048)
      );
      bat.tube(tailMat, lampCurve, 0.0065, 18, 6);
      for (let i = 0; i < 10; i++) {
        const fx = 0.14 + i * 0.055;
        bat.box(tailMat, 0.026, 0.034 - i * 0.0008, 0.016, {
          x: s * fx, y: 0.694 + Math.pow(fx / 0.68, 2.2) * 0.01, z: -2.258 + fx * fx * 0.044, rz: -s * 0.28
        });
      }
      // Subtle amber end-tick inside outer corner
      bat.box(amberSide, 0.032, 0.009, 0.014, { x: s * 0.66, y: 0.678, z: -2.238, rz: -s * 0.2 });
      // Recessed rear bumper extractor vents
      bat.add(ventMat, new THREE.PlaneGeometry(0.28, 0.078), { x: s * 0.48, y: 0.542, z: -2.238, ry: Math.PI });
      bat.box(carbon, 0.295, 0.012, 0.032, { x: s * 0.48, y: 0.542, z: -2.244 });
      // Rear corner aero flick below diffuser
      bat.box(carbon, 0.18, 0.018, 0.055, { x: s * 0.66, y: 0.24, z: -2.24, rz: -s * 0.14 });
    }

    // 6 sculpted vertical carbon rear diffuser aero strakes
    for (const dx of [-0.62, -0.24, -0.11, 0.11, 0.24, 0.62]) {
      bat.box(carbon, 0.018, 0.155, 0.36, { x: dx, y: 0.255, z: -2.14, rx: -0.12 });
    }

    // Central F1-style triangular rain / fog LED light (apex pointing down)
    bat.box(carAnodized, 0.155, 0.068, 0.038, { y: 0.292, z: -2.275 });
    bat.add(fogLedMat, new THREE.CircleGeometry(0.023, 3), { y: 0.294, z: -2.297, ry: Math.PI, rz: -Math.PI / 2 });

    // Brushed-titanium QUAD exhaust tips with recessed soot bores, heat-blued outer lip rings & plasma flames
    const flameMatProto = () => new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uHeat: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `
        varying vec2 vUv; varying float vZ;
        void main(){ vUv = uv; vZ = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime, uHeat; varying vec2 vUv; varying float vZ;
        void main(){
          float flicker = 0.78 + 0.22 * sin(uTime * 52.0 + vUv.x * 18.84) * sin(uTime * 31.0 - vZ * 14.0);
          float along = pow(max(0.0, 1.0 - vZ), 1.35);
          vec3 core = vec3(1.9, 2.1, 2.9);
          vec3 mid = vec3(0.28, 0.72, 2.6);
          vec3 tip = vec3(2.2, 0.92, 0.18);
          vec3 col = mix(core, mid, smoothstep(0.0, 0.42, vZ));
          col = mix(col, tip, smoothstep(0.55, 0.95, vZ));
          float alpha = along * smoothstep(0.0, 0.12, vZ) * uHeat * flicker;
          gl_FragColor = vec4(col * alpha, alpha);
        }`
    });
    const flameGeo = new THREE.CylinderGeometry(0.008, 0.036, 0.56, 14, 1, true);
    flameGeo.translate(0, 0.28, 0);
    flameGeo.rotateX(-Math.PI / 2);

    for (const s of [-1, 1]) {
      for (const [exX, exZ, r] of [[0.355, -2.318, 0.044], [0.482, -2.298, 0.042]]) {
        bat.cyl(carTitanium, r, r * 1.06, 0.11, 24, { x: s * exX, y: 0.352, z: exZ + 0.045, rx: Math.PI / 2 }, true);
        bat.add(carHeatBlue, new THREE.TorusGeometry(r, 0.0065, 8, 24), { x: s * exX, y: 0.352, z: exZ - 0.008 });
        bat.add(darkTrim, new THREE.CircleGeometry(r * 0.92, 20), { x: s * exX, y: 0.352, z: exZ - 0.002, ry: Math.PI });
        const fm = flameMatProto();
        const flame = new THREE.Mesh(flameGeo, fm);
        flame.position.set(s * exX, 0.352, exZ - 0.01);
        flame.visible = false;
        chassis.add(flame);
        car_flames.push({ mesh: flame, mat: fm });
      }
    }

    // Crisp anodized DSH·10K rear license plate + tiny warm LED plate lamps
    const plateTex = canvasTex(512, 128, (g, w, h) => {
      rr(g, 4, 4, w - 8, h - 8, 12); g.fillStyle = '#0c0f16'; g.fill();
      g.lineWidth = 5; g.strokeStyle = '#d8b068'; g.stroke();
      g.fillStyle = '#ffebc2'; g.font = '900 80px Consolas,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('DSH·10K', w * 0.5, h * 0.5 + 5);
      for (const x of [30, w - 30]) {
        g.beginPath(); g.arc(x, h * 0.5, 6.5, 0, Math.PI * 2); g.fillStyle = '#8b92a0'; g.fill();
        g.fillStyle = '#181c24'; g.fillRect(x - 4, h * 0.5 - 1, 8, 2);
      }
    });
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.495, 0.128),
      new THREE.MeshBasicMaterial({ map: plateTex, color: hdr('#ffffff', 1.25) })
    );
    plate.position.set(0, 0.532, -2.266);
    plate.rotation.y = Math.PI;
    chassis.add(plate);
    for (const s of [-1, 1]) {
      bat.box(plateGlowMat, 0.055, 0.009, 0.018, { x: s * 0.13, y: 0.60, z: -2.255 });
    }

    // Soft additive crimson halo plane hugging the OLED lightbar
    const tailHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 0.28), car_tailHaloMat);
    tailHalo.position.set(0, 0.695, -2.275);
    tailHalo.rotation.y = Math.PI;
    tailHalo.renderOrder = 3;
    chassis.add(tailHalo);
  }

  /* ── Swan-Neck Active Carbon-Fiber Rear Wing (GT3-RS top-mounted aluminum pylons) ── */
  {
    const wingRings = [];
    for (let j = 0; j <= 38; j++) {
      const x = (j / 38 * 2 - 1) * 0.945, a = Math.abs(x) / 0.945, ring = [];
      for (let k = 0; k < 20; k++) {
        const t = k / 20 * Math.PI * 2;
        const dz = 0.175 * Math.cos(t);
        const camber = 0.028 * Math.sin(t) + 0.012 * (1 - Math.cos(t) * Math.cos(t));
        ring.push([x, 1.062 + 0.032 * a * a + camber - dz * 0.135, -1.97 - dz - 0.082 * a * a]);
      }
      wingRings.push(ring);
    }
    const mainFoil = new THREE.Mesh(loft(wingRings, true, true), carbon);
    mainFoil.castShadow = true;
    chassis.add(mainFoil);

    // Secondary active DRS upper flap hovering slightly above-aft
    const flapRings = [];
    for (let j = 0; j <= 28; j++) {
      const x = (j / 28 * 2 - 1) * 0.925, a = Math.abs(x) / 0.925, ring = [];
      for (let k = 0; k < 14; k++) {
        const t = k / 14 * Math.PI * 2;
        const dz = 0.068 * Math.cos(t);
        ring.push([x, 1.132 + 0.032 * a * a + 0.011 * Math.sin(t) - dz * 0.28, -2.14 - dz - 0.08 * a * a]);
      }
      flapRings.push(ring);
    }
    bat.add(carbon, loft(flapRings, true, true), null, true);

    // Gold trailing gurney edge strip
    const gurneyPts = Array.from({ length: 27 }, (_, i) => {
      const f = i / 13 - 1;
      return new THREE.Vector3(f * 0.925, 1.158 + 0.032 * f * f, -2.208 - 0.08 * f * f);
    });
    bat.tube(carGoldPin, gurneyPts, 0.0042, 30, 5);

    // Machined dark-aluminum swan-neck pylons curving over the top of the airfoil
    for (const s of [-1, 1]) {
      const swanCurve = [
        new THREE.Vector3(s * 0.40, 0.855, -1.78),
        new THREE.Vector3(s * 0.40, 0.975, -1.84),
        new THREE.Vector3(s * 0.40, 1.12, -1.91),
        new THREE.Vector3(s * 0.40, 1.148, -1.99),
        new THREE.Vector3(s * 0.40, 1.09, -2.01)
      ];
      bat.tube(carAnodized, swanCurve, 0.022, 22, 8);
      // Thin titanium leading spine highlight along pylon + top mounting shoe
      bat.box(carTitanium, 0.054, 0.016, 0.14, { x: s * 0.40, y: 1.095, z: -2.0, rx: -0.14 });
      bat.box(carAnodized, 0.05, 0.022, 0.15, { x: s * 0.40, y: 0.865, z: -1.785 });

      // Aggressive sculpted carbon endplate with crimson accent stripe
      const end = new THREE.Shape();
      end.moveTo(-0.24, 0.085); end.lineTo(-0.14, 0.125); end.lineTo(0.145, 0.09);
      end.quadraticCurveTo(0.23, 0.075, 0.21, -0.068);
      end.lineTo(-0.175, -0.088); end.quadraticCurveTo(-0.255, -0.078, -0.24, 0.085);
      const endGeo = new THREE.ExtrudeGeometry(end, { depth: 0.014, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 2 });
      bat.add(carbon, endGeo, { x: s > 0 ? 0.959 : -0.945, y: 1.105, z: -2.065, ry: -Math.PI / 2 }, true);
      bat.box(carCrimsonAno, 0.018, 0.016, 0.28, { x: s * 0.956, y: 1.148, z: -2.075, rx: -0.08 });
    }
  }

  /* ── Side Detail: Panel Seams, Intakes, Skirts, DSH·10K Crest, Mirrors, Trim ── */
  const chassisBadge = canvasTex(768, 320, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.translate(22, 0); g.transform(1, 0, -0.16, 1, 43, 0);
    g.fillStyle = '#fff2d2'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 182px "Segoe UI",sans-serif'; g.fillText('10K', 318, 134);
    g.fillStyle = '#d8e0ee'; g.font = '800 38px "Segoe UI",sans-serif'; g.fillText('D S H  ·  1 0 K', 318, 268);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2 === 0) g.fillRect(554 + i * 34, 54 + j * 34, 34, 34);
  });
  const badgeCoat = new THREE.MeshStandardMaterial({
    map: chassisBadge, metalness: 0.42, roughness: 0.28, transparent: true, depthWrite: false, envMapIntensity: 1.1, side: THREE.DoubleSide
  });

  for (const s of [-1, 1]) {
    const mx = v => v.set(v.x * s, v.y, v.z);
    // Door shut lines + lower sill seam
    for (const z0 of [0.80, -0.66]) {
      const pts = Array.from({ length: 11 }, (_, k) => mx(bodyPt(z0 + k * 0.004, -0.54 + k / 10 * 1.48, 1.005)));
      bat.tube(seamMat, pts, 0.005, 16, 4);
    }
    bat.tube(seamMat, Array.from({ length: 13 }, (_, k) => mx(bodyPt(0.80 - k / 12 * 1.46, -0.54, 1.005))), 0.005, 18, 4);

    // Chrome window beltline + anodized side-glass trim + B-pillar
    bat.tube(chrome, Array.from({ length: 24 }, (_, k) => {
      const z = -1.38 + k / 23 * 2.24;
      return new THREE.Vector3(s * bHalfAt(z) * 0.795 * 1.012, bTop(z) - 0.036, z);
    }), 0.01, 44, 5);
    const winEdge = Array.from({ length: 28 }, (_, i) => {
      const f = i / 27;
      return mx(cabPt(-1.31 + f * 2.12, 0.10 + 0.76 * Math.pow(Math.sin(f * Math.PI), 0.72), 1.018));
    });
    bat.tube(rubberSeal, winEdge, 0.013, 30, 5);
    bat.tube(carTitanium, winEdge.slice(5, 24), 0.005, 22, 5);
    bat.tube(darkTrim, Array.from({ length: 9 }, (_, k) => mx(cabPt(-0.28, 0.02 + k / 8 * 0.86, 1.012))), 0.028, 12, 5);
    bat.tube(trim, Array.from({ length: 10 }, (_, k) => mx(cabPt(0.59 - 0.034 * k, 0.077 + k * 0.072, 1.016))), 0.016, 12, 5);

    // Sculpted layered carbon vented side skirts + upright rear aero winglet + crimson lip
    bat.box(carbon, 0.095, 0.055, 1.88, { x: s * 0.905, y: 0.195, z: 0.02 });
    bat.box(carbon, 0.035, 0.16, 0.24, { x: s * 0.945, y: 0.275, z: -0.78, rz: -s * 0.16 });
    bat.box(carCrimsonAno, 0.012, 0.012, 1.86, { x: s * 0.955, y: 0.18, z: 0.02 });

    // Recessed mid-engine side air intake scoop (behind door scallop)
    bat.box(darkTrim, 0.055, 0.24, 0.34, { x: s * 0.89, y: 0.56, z: -0.76, ry: -s * 0.18 });
    bat.box(carbon, 0.072, 0.018, 0.32, { x: s * 0.92, y: 0.56, z: -0.76, ry: -s * 0.18 });
    bat.box(carbon, 0.03, 0.26, 0.05, { x: s * 0.935, y: 0.56, z: -0.64, rx: 0.16 });

    // Front fender extraction gills (behind front wheel arch)
    for (let j = 0; j < 3; j++) {
      bat.box(carbon, 0.018, 0.018, 0.17, { x: s * 0.928, y: 0.51 + j * 0.04, z: 0.84 - j * 0.02, rx: -0.22 });
    }

    // Flush metallic door handles
    for (const z of [0.22, -0.50]) {
      const p = mx(bodyPt(z, 0.42, 1.012));
      bat.box(carTitanium, 0.02, 0.026, 0.15, { x: p.x, y: p.y, z: p.z, rz: -s * 0.25 });
    }

    // Metallic DSH · 10K side crest
    bat.add(badgeCoat, patchGeo(14, 6, (u, v) => mx(bodyPt((0.5 - u) * 0.78 * s + 0.03, -0.30 + v * 0.48, 1.013))));
    for (const angle of [-0.46, -0.495]) {
      bat.tube(carGoldPin, Array.from({ length: 14 }, (_, j) => mx(bodyPt(-0.82 + j * 0.12, angle, 1.009))), angle === -0.46 ? 0.008 : 0.004, 16, 4);
    }

    // Aero twin-post door mirror + painted cap + thin amber LED repeater strip
    bat.box(carbon, 0.15, 0.026, 0.048, { x: s * 0.92, y: 0.88, z: 0.58 });
    bat.add(paint, new THREE.SphereGeometry(1, 16, 12), { x: s * 1.025, y: 0.925, z: 0.58, sx: 0.125, sy: 0.062, sz: 0.082 });
    bat.add(new THREE.MeshStandardMaterial({ color: 0x627386, metalness: 0.82, roughness: 0.16, envMapIntensity: 1.0 }),
      new THREE.CircleGeometry(1, 20), { x: s * 1.025, y: 0.925, z: 0.495, ry: Math.PI, sx: 0.098, sy: 0.048, sz: 1 });
    bat.box(amberSide, 0.125, 0.011, 0.018, { x: s * 1.025, y: 0.896, z: 0.64 });

    // Subtle wheel arch lip seals
    for (const z of [-WHEEL_Z, WHEEL_Z]) {
      const lip = Array.from({ length: 24 }, (_, j) => {
        const a = Math.PI * j / 23;
        return new THREE.Vector3(s * 1.018, WHEEL_R + 0.376 * Math.sin(a), z + 0.382 * Math.cos(a));
      });
      bat.tube(rubberSeal, lip, 0.011, 26, 5);
    }
  }

  // Shark-fin roof antenna with tiny red beacon tip
  bat.add(paint, new THREE.ConeGeometry(0.055, 0.23, 4), { y: roofY(-0.95) + 0.025, z: -0.95, rx: -Math.PI / 2 + 0.26, sx: 0.34, sy: 1, sz: 0.72 });
  // Windshield wipers
  for (const s of [-1, 1]) {
    bat.tube(trim, [
      new THREE.Vector3(s * 0.54, bTop(0.86) + 0.012, 0.91),
      new THREE.Vector3(s * 0.31, bTop(0.86) + 0.03, 0.88),
      new THREE.Vector3(s * 0.04, bTop(0.86) + 0.048, 0.85)
    ], 0.008, 8, 4);
  }
  // Subtle fastback heating veins
  const demistMat = new THREE.MeshBasicMaterial({ color: 0x8b6e4d, transparent: true, opacity: 0.18 });
  for (let row = 0; row < 5; row++) {
    bat.tube(demistMat, Array.from({ length: 17 }, (_, j) => cabPt(-1.24 + row * 0.088, 0.38 + j / 16 * 2.38, 1.01)), 0.0022, 18, 4);
  }

  /* ── Front Aero: Splitter, Canards, Honeycomb Grilles, Hood Vents, Icon Badge & LED Matrix Headlights ── */
  {
    const glassEdge = new THREE.MeshStandardMaterial({ color: 0x101c30, metalness: 0.8, roughness: 0.18, envMapIntensity: 1.25 });
    const lampEdge = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.52, 0.78) });

    // Wide carbon front splitter + recessed intake bezels + center aero chin
    bat.add(carbon, extrudePanel(1.56, 0.042, 0.018, 0.31, -0.045), { y: 0.182, z: 2.025 });
    bat.add(carbon, extrudePanel(1.02, 0.148, 0.04, 0.10, -0.052), { y: 0.285, z: 2.15 });
    bat.add(paint, extrudePanel(1.28, 0.064, 0.025, 0.14, 0.095), { y: 0.242, z: 2.095 });
    bat.add(ventMat, patchGeo(24, 5, (u, v) => {
      const x = (u - 0.5) * (0.92 - 0.08 * v);
      return new THREE.Vector3(x, 0.236 + 0.105 * v, 2.272 - 0.046 * x * x);
    }));
    // Crimson front splitter racing lip
    bat.tube(runningRed, Array.from({ length: 23 }, (_, i) => {
      const x = (i - 11) / 11 * 0.74;
      return new THREE.Vector3(x, 0.186 + 0.005 * x * x, 2.338 - 0.012 * x * x);
    }), 0.0045, 24, 4);
    // Upper titanium intake lip
    bat.tube(carTitanium, Array.from({ length: 19 }, (_, i) =>
      new THREE.Vector3((i - 9) * 0.047, 0.348 - 0.004 * Math.abs(i - 9) / 9, 2.278 - 0.009 * Math.abs(i - 9) / 9)
    ), 0.0055, 20, 4);

    // Hood cooling vents (dark recessed louvers along twin hood valleys)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        bat.box(darkTrim, 0.16, 0.008, 0.055, { x: s * 0.29, y: bTop(1.42 + k * 0.11) + 0.004, z: 1.42 + k * 0.11, rx: 0.18, ry: s * 0.08 });
      }
      // Aggressive twin front bumper dive planes / canards
      bat.box(carbon, 0.16, 0.014, 0.26, { x: s * 0.875, y: 0.265, z: 2.02, ry: s * 0.32, rz: -s * 0.18 });
      bat.box(carbon, 0.12, 0.012, 0.18, { x: s * 0.895, y: 0.335, z: 1.94, ry: s * 0.26, rz: -s * 0.26 });
    }

    // Hero Hood Emblem: gold bezel + guarded EXTRA_ASSETS['icon.webp'] / ICON crest
    bat.add(goldMat, new THREE.TorusGeometry(0.064, 0.009, 8, 28), { y: bTop(1.90) + 0.014, z: 1.90, rx: -Math.PI / 2 + 0.30 });
    const hoodCrest = new THREE.Mesh(
      new THREE.CircleGeometry(0.06, 28),
      new THREE.MeshBasicMaterial({ map: iconCrestTex, transparent: true, alphaTest: 0.1, color: hdr('#ffffff', 1.15) })
    );
    hoodCrest.position.set(0, bTop(1.90) + 0.018, 1.90);
    hoodCrest.rotation.set(-Math.PI / 2 + 0.30, 0, 0);
    chassis.add(hoodCrest);

    // Recessed LED Matrix Headlights + crisp DRL eyebrow & lower blade
    for (const s of [-1, 1]) {
      bat.add(lensSmoke, extrudePanel(0.47, 0.124, 0.048, 0.072, 0.04), { x: s * 0.43, y: 0.422, z: 2.155, ry: s * 0.062, rz: s * 0.086 });
      bat.add(glassEdge, extrudePanel(0.425, 0.095, 0.036, 0.016, 0.018), { x: s * 0.428, y: 0.422, z: 2.226, ry: s * 0.06, rz: s * 0.086 });
      const hp = (x, y, d = 0) => new THREE.Vector3(x * s, y + (x - 0.415) * 0.083, 2.252 - (x - 0.42) * 0.06 + d);
      bat.tube(drlMat, [hp(0.228, 0.438), hp(0.27, 0.466), hp(0.42, 0.471), hp(0.55, 0.469), hp(0.62, 0.463), hp(0.66, 0.445), hp(0.665, 0.415)], 0.0085, 28, 5);
      bat.tube(lampEdge, [hp(0.246, 0.391), hp(0.28, 0.38), hp(0.41, 0.375), hp(0.54, 0.374), hp(0.61, 0.378)], 0.006, 22, 4);
      bat.tube(amberSide, [hp(0.62, 0.393), hp(0.648, 0.405), hp(0.66, 0.42)], 0.007, 10, 4);
      for (const cx of [0.312, 0.434, 0.556]) {
        const rad = cx === 0.434 ? 0.04 : 0.035;
        const pos = hp(cx, 0.421, 0.003);
        bat.add(carTitanium, new THREE.TorusGeometry(rad + 0.002, 0.0065, 7, 24), { x: pos.x, y: pos.y, z: pos.z });
        bat.add(darkTrim, new THREE.CircleGeometry(rad + 0.001, 20), { x: pos.x, y: pos.y, z: pos.z });
        bat.add(lampEdge, new THREE.TorusGeometry(rad * 0.82, 0.0032, 6, 20), { x: pos.x, y: pos.y, z: pos.z + 0.004 });
        bat.add(headMat, new THREE.SphereGeometry(1, 16, 10), { x: pos.x, y: pos.y + 0.001, z: pos.z + 0.009, sx: rad * 0.64, sy: rad * 0.61, sz: rad * 0.28 });
      }
      // Corner brake-cooling ducts
      bat.add(darkTrim, extrudePanel(0.215, 0.084, 0.028, 0.058, 0.018), { x: s * 0.622, y: 0.296, z: 2.15, ry: s * 0.34 });
      bat.add(paint, extrudePanel(0.25, 0.132, 0.04, 0.155, 0.022), { x: s * 0.626, y: 0.286, z: 2.044, ry: s * 0.34 });
      for (let j = 0; j < 3; j++) {
        bat.box(carTitanium, 0.165, 0.0045, 0.028, { x: s * 0.618, y: 0.276 + j * 0.019, z: 2.228, ry: s * 0.34 });
      }
      // Hood seam line
      bat.tube(seamMat, Array.from({ length: 15 }, (_, j) => {
        const pt = bodyPt(1.035 + j * 0.072, 0.925 - 0.135 * j / 14, 1.005);
        pt.x *= s; pt.y += 0.003; return pt;
      }), 0.0038, 16, 4);
    }
  }

  bat.flush();
}

/* ── Forest & monument ground AO contact shades (boxy village houses & 1,850 cone pines handed off to 07g-env-overhaul.js) ── */
{
  const shadePoints = [];
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3();
  for (const group of gardenTrees) {
    for (let j = 0; j < group.count; j++) {
      group.getMatrixAt(j, matrix); position.setFromMatrixPosition(matrix);
      const width = clamp((matrix.elements[5] || 1) * 1.62, 3.2, 9.2);
      shadePoints.push([position.x, position.z, width * 1.27, width * 1.61]);
    }
  }
  for (const stop of monuments) if (!stop.st.isFinale) shadePoints.push([stop.side * (ROAD_HALF + 9.8), stop.z + 8, 19, 20]);
  if (shadePoints.length) {
    const underTrees = canvasTex(64, 64, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, '#080d19ed'); grad.addColorStop(0.23, '#030a16b2');
      grad.addColorStop(0.69, '#030b1331'); grad.addColorStop(1, '#030b1400');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    });
    const forestShades = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: underTrees, transparent: true, opacity: 0.61, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4
      }),
      shadePoints.length
    );
    shadePoints.forEach(([x, z, w, h], i) => setInst(forestShades, i, x, -0.139, z, w, 1, h));
    forestShades.frustumCulled = false; forestShades.renderOrder = 1;
    roadGroup.add(forestShades);
  }
}

/* ── Deep-Dish Forged Multi-Spoke Wheels, Glowing Carbon-Ceramic Discs & Crimson Brembo Calipers ── */
const wheels = [];
const car_discMat = (() => {
  const tex = canvasTex(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#383b44'; g.fillRect(0, 0, w, h);
    // Concentric brushed carbon-ceramic rotor face
    for (let r = 52; r < 122; r += 2) {
      g.strokeStyle = r % 6 === 0 ? 'rgba(130,138,154,0.35)' : 'rgba(28,31,38,0.45)';
      g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    // Cross-drilled cooling vents in curved motorsport pattern
    g.fillStyle = '#07080c';
    for (let i = 0; i < 16; i++) {
      const baseA = i / 16 * Math.PI * 2;
      for (let j = 0; j < 3; j++) {
        const rr = 66 + j * 18, a = baseA + j * 0.085;
        g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3.2, 0, Math.PI * 2); g.fill();
      }
    }
    // Dark rotor hat
    g.fillStyle = '#14171e'; g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.fill();
  });
  return new THREE.MeshStandardMaterial({
    map: tex, color: 0x454954, roughness: 0.42, metalness: 0.84, envMapIntensity: 0.85,
    emissive: new THREE.Color(1.0, 0.22, 0.02), emissiveIntensity: 0.0
  });
})();

{
  TEX.tread.repeat.set(6, 1);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.84, metalness: 0.04, normalMap: TEX.tread, normalScale: new THREE.Vector2(1.5, 1.5) });
  const caliperMat = new THREE.MeshPhysicalMaterial({
    color: 0xc91020, roughness: 0.22, metalness: 0.48, clearcoat: 0.9, clearcoatRoughness: 0.08,
    emissive: 0x2a0206, emissiveIntensity: 0.22, envMapIntensity: 1.25
  });
  const wallTex = canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.translate(w / 2, h / 2);
    const R = w / 2 * (0.314 / 0.36);
    g.fillStyle = 'rgba(220,224,232,0.88)'; g.font = '800 25px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const txt = 'DSH · 10K ROAD · 124 DAYS · ', chars = [...(txt + txt)];
    chars.forEach((ch, i) => { g.save(); g.rotate(i / chars.length * Math.PI * 2); g.fillText(ch, 0, -R); g.restore(); });
    g.strokeStyle = 'rgba(240,42,58,0.92)'; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 0, w / 2 * (0.272 / 0.36), 0, Math.PI * 2); g.stroke();
  });
  const wallGeo = new THREE.RingGeometry(0.244, 0.358, 56); wallGeo.rotateY(Math.PI / 2);
  {
    const uv = wallGeo.attributes.uv, p = wallGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 - p.getZ(i) / 0.72, 0.5 + p.getY(i) / 0.72);
  }
  const wallMat = new THREE.MeshBasicMaterial({ map: wallTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const rimGunmetal = new THREE.MeshStandardMaterial({ color: 0x383f4d, roughness: 0.24, metalness: 0.9, envMapIntensity: 1.35 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.62, metalness: 0.45, envMapIntensity: 0.25, side: THREE.DoubleSide });
  const linerMat = new THREE.MeshBasicMaterial({ color: 0x020203, side: THREE.DoubleSide });

  const tireGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.236, -0.14), new THREE.Vector2(0.328, -0.142), new THREE.Vector2(WHEEL_R, -0.102),
    new THREE.Vector2(WHEEL_R, 0.102), new THREE.Vector2(0.328, 0.142), new THREE.Vector2(0.236, 0.14)
  ], 44);
  tireGeo.rotateZ(Math.PI / 2);
  const barrelGeo = new THREE.CylinderGeometry(0.236, 0.236, 0.23, 48, 1, true); barrelGeo.rotateZ(Math.PI / 2);
  const faceBackGeo = new THREE.CircleGeometry(0.234, 32); faceBackGeo.rotateY(Math.PI / 2); faceBackGeo.translate(0.044, 0, 0);
  const lipGeo = new THREE.TorusGeometry(0.237, 0.011, 10, 52); lipGeo.rotateY(Math.PI / 2); lipGeo.translate(0.138, 0, 0);
  const flareGeo = new THREE.TorusGeometry(0.405, 0.036, 14, 44, Math.PI); flareGeo.rotateY(Math.PI / 2); flareGeo.scale(2.25, 1, 1);
  const linerGeo = new THREE.CircleGeometry(0.422, 32, 0, Math.PI); linerGeo.rotateY(Math.PI / 2);
  const wellArchGeo = new THREE.CylinderGeometry(0.416, 0.416, 0.27, 28, 1, true, 0, Math.PI);
  wellArchGeo.rotateZ(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.018, 44); discGeo.rotateZ(Math.PI / 2); discGeo.translate(0.072, 0, 0);

  // Merged concave forged Y-spoke rim + lugs geometry (1 draw call per wheel!)
  const rimSpokesGeo = (() => {
    const parts = [];
    const spokeBase = new THREE.BoxGeometry(0.022, 0.188, 0.024);
    const vp = spokeBase.attributes.position;
    for (let k = 0; k < vp.count; k++) {
      const outer = vp.getY(k) > 0;
      vp.setX(k, vp.getX(k) + (outer ? 0.044 : 0.0));
      vp.setZ(k, vp.getZ(k) * (outer ? 0.72 : 1.0));
    }
    spokeBase.translate(0.095, 0.144, 0);
    for (let k = 0; k < 10; k++) {
      const pair = Math.floor(k / 2), side = k % 2 ? 1 : -1;
      const g = spokeBase.clone();
      carXform(g, { rx: pair * Math.PI * 2 / 5 + side * 0.175 });
      parts.push(g);
    }
    spokeBase.dispose();
    // 5 titanium lug nuts
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2 + Math.PI / 5;
      const n = new THREE.CylinderGeometry(0.011, 0.011, 0.026, 6);
      n.rotateZ(Math.PI / 2);
      n.translate(0.106, Math.cos(a) * 0.072, Math.sin(a) * 0.072);
      parts.push(n);
    }
    const merged = carMergeGeos(parts);
    for (const p of parts) p.dispose();
    return merged;
  })();

  // Sculpted curved 6-piston Brembo caliper arc concentric with r=0.205 rotor (shared across all 4 wheels)
  const caliperGeo = (() => {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, 0.232, -0.46, 0.46, false);
    sh.absarc(0, 0, 0.158, 0.46, -0.46, true);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.068, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 });
    g.translate(0, 0, -0.034);
    g.rotateY(Math.PI / 2);
    return g;
  })();

  const capRingGeo = new THREE.TorusGeometry(0.044, 0.006, 6, 28); capRingGeo.rotateY(Math.PI / 2); capRingGeo.translate(0.118, 0, 0);
  const hubGeo = new THREE.CylinderGeometry(0.044, 0.048, 0.036, 16); hubGeo.rotateZ(Math.PI / 2); hubGeo.translate(0.102, 0, 0);

  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.915, WHEEL_R, sz * WHEEL_Z);
    const spin = new THREE.Group();

    const tireMesh = new THREE.Mesh(tireGeo, tireMat); tireMesh.castShadow = true;
    const barrelMesh = new THREE.Mesh(barrelGeo, barrelMat);
    const faceBack = new THREE.Mesh(faceBackGeo, darkTrim);
    const lipMesh = new THREE.Mesh(lipGeo, carMachined);
    const spokesMesh = new THREE.Mesh(rimSpokesGeo, rimGunmetal);
    const discMesh = new THREE.Mesh(discGeo, car_discMat);
    const hubMesh = new THREE.Mesh(hubGeo, carCrimsonAno);
    const capRing = new THREE.Mesh(capRingGeo, carMachined);
    const wall = new THREE.Mesh(wallGeo, wallMat); wall.position.x = 0.142;

    spin.add(tireMesh, barrelMesh, faceBack, lipMesh, spokesMesh, discMesh, hubMesh, capRing, wall);
    if (sx < 0) pivot.rotation.y = Math.PI;

    // Fixed multi-piston crimson Brembo caliper concentric on rotor, tucked slightly above axle toward chassis center
    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(0.072, 0, 0);
    // After rotateY(PI/2), caliper arc sits at local -Z; right-side local -Z is world -Z, left-side local -Z is world +Z
    const useLocalNegZ = (sz > 0) === (sx > 0);
    caliper.rotation.x = useLocalNegZ ? 0.18 : Math.PI - 0.18;
    pivot.add(caliper, spin);
    car.add(pivot);
    wheels.push({ pivot, spin, dir: sx < 0 ? -1 : 1 });

    const flare = new THREE.Mesh(flareGeo, paint); flare.position.set(sx * 0.992, WHEEL_R, sz * WHEEL_Z);
    const liner = new THREE.Mesh(linerGeo, linerMat); liner.position.set(sx * 0.775, WHEEL_R, sz * WHEEL_Z);
    const wellArch = new THREE.Mesh(wellArchGeo, linerMat); wellArch.position.set(sx * 0.905, WHEEL_R, sz * WHEEL_Z);
    chassis.add(flare, liner, wellArch);
  }
}

/* ── Automotive Lighting: Spot, Volumetric Fresnel Cones, Road Light Pools & Crimson Wet-Road Streaks ── */
const underLight = new THREE.PointLight(0xff1e34, 6.5, 6.0, 2);
underLight.position.set(0, 0.155, -0.2);
car.add(underLight);

const headSpot = new THREE.SpotLight(0xfff1d2, 820, 86, 0.46, 0.78, 2);
headSpot.position.set(0, 0.74, 1.92);
headSpot.target.position.set(0, -0.45, 24);
chassis.add(headSpot, headSpot.target);

// Custom Fresnel edge-faded volumetric twin headlight beam cones (zero hard cone silhouettes)
const beamMat = new THREE.ShaderMaterial({
  uniforms: {
    uOpacity: { value: 0.05 },
    uColor: { value: new THREE.Color(1.25, 1.15, 0.94) },
    uLen: { value: 18.0 }
  },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: `
    uniform float uLen;
    varying float vDist; varying vec3 vNormalV; varying vec3 vViewPos;
    void main(){
      vDist = clamp(position.z / uLen, 0.0, 1.0);
      vNormalV = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uOpacity; uniform vec3 uColor;
    varying float vDist; varying vec3 vNormalV; varying vec3 vViewPos;
    void main(){
      float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.75);
      float mouth = smoothstep(0.0, 0.07, vDist);
      float tail = pow(max(0.0, 1.0 - vDist), 1.85);
      float a = edge * mouth * tail * uOpacity;
      gl_FragColor = vec4(uColor * a, a);
    }`
});
for (const s of [-1, 1]) {
  const geo = new THREE.ConeGeometry(2.15, 18.0, 32, 1, true);
  geo.translate(0, -9.0, 0); geo.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(geo, beamMat);
  beam.position.set(s * 0.43, 0.42, 2.26);
  beam.rotation.set(0.042, s * 0.055, 0);
  beam.renderOrder = 3;
  chassis.add(beam);
}

/* ── Road-Surface Grounding Decals (excluded from planar mirror automatically via roadGroup) ── */
const blobTex = canvasTex(128, 256, (g, w, h) => {
  g.save(); g.translate(w / 2, h / 2); g.scale(1, h / w);
  const gr = g.createRadialGradient(0, 0, 4, 0, 0, w / 2);
  gr.addColorStop(0, 'rgba(0,0,0,0.96)'); gr.addColorStop(0.56, 'rgba(0,0,0,0.68)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(-w, -w, w * 2, w * 2);
  g.restore();
});
// Soft wide under-car ambient AO quad
const blob = new THREE.Mesh(
  new THREE.PlaneGeometry(3.25, 6.05),
  new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.88, depthWrite: false, fog: false })
);
blob.rotation.x = -Math.PI / 2;
blob.position.set(CAR_X, 0.011, 0);
blob.renderOrder = 1;
roadGroup.add(blob);

// Tight heavy floorpan shadow + 4 tire contact ovals
const contactShadows = [];
const shadeMaterial = new THREE.MeshBasicMaterial({ map: blobTex, depthWrite: false, transparent: true, opacity: 0.9, fog: false });
const shadeBody = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 5.12), shadeMaterial);
shadeBody.position.set(CAR_X, 0.014, 0); shadeBody.rotation.x = -Math.PI / 2;
shadeBody.renderOrder = 2; roadGroup.add(shadeBody);
for (const side of [-1, 1]) for (const z of [-WHEEL_Z, WHEEL_Z]) {
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.18), shadeMaterial);
  contact.position.set(CAR_X + side * 0.915, 0.016, z); contact.rotation.x = -Math.PI / 2;
  contact.renderOrder = 2; roadGroup.add(contact);
  contactShadows.push({ mesh: contact, z, side });
}

// Projected twin headlight road light pool on wet asphalt ahead of car
// Analytic Gaussian shader guarantees exact 0.0 on all 4 borders (zero visible quad edges)
const headPoolMat = new THREE.ShaderMaterial({
  uniforms: {
    uIntensity: { value: 0.16 },
    uColor: { value: new THREE.Color(1.05, 0.97, 0.84) }
  },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform float uIntensity; uniform vec3 uColor; varying vec2 vUv;
    void main(){
      // Plane rotated rx=-PI/2 maps vUv.y=1 -> world -Z (nose/headlights), vUv.y=0 -> world +Z (far road ahead)
      float d = 1.0 - vUv.y;
      float x = (vUv.x - 0.5) * 7.2;
      float lx = abs(x) - mix(0.46, 1.15, d);
      float sx = mix(0.42, 1.28, d);
      float beams = exp(-(lx * lx) / (2.0 * sx * sx));
      float edgeX = smoothstep(0.5, 0.30, abs(vUv.x - 0.5));
      float fadeIn = smoothstep(0.0, 0.14, d);
      float fadeOut = pow(max(0.0, 1.0 - d), 1.85) * smoothstep(1.0, 0.78, d);
      float a = beams * edgeX * fadeIn * fadeOut * uIntensity;
      gl_FragColor = vec4(uColor, a);
    }`
});
const headPool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 24.0), headPoolMat);
headPool.rotation.x = -Math.PI / 2; headPool.renderOrder = 1;
roadGroup.add(headPool);

// Narrow, ultra-soft feathered crimson taillight reflection ribbons aligned strictly under L & R OLED lamps
// Analytic 2D Gaussian shader guarantees exact 0.0 alpha well inside all 4 quad borders (no hard-edged rectangle!)
const tailStreakMat = new THREE.ShaderMaterial({
  uniforms: {
    uIntensity: { value: 0.18 },
    uTime: { value: 0.0 },
    uColor: { value: new THREE.Color(1.0, 0.055, 0.065) }
  },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform float uIntensity, uTime; uniform vec3 uColor; varying vec2 vUv;
    void main(){
      // Plane rotated rx=-PI/2 maps vUv.y=0 -> world +Z (rear bumper), vUv.y=1 -> world -Z (trailing aft)
      float d = vUv.y;
      float x = (vUv.x - 0.5) * 2.6;
      float lx = abs(x) - 0.52;
      float sx = mix(0.11, 0.30, d);
      float ribbon = exp(-(lx * lx) / (2.0 * sx * sx));
      // Soft wet-asphalt shimmer + guaranteed zero fade inside all 4 UV edges
      float shimmer = 0.86 + 0.14 * sin(d * 42.0 + uTime * 2.6 + abs(x) * 14.0);
      float edgeX = smoothstep(0.5, 0.28, abs(vUv.x - 0.5));
      float fadeIn = smoothstep(0.0, 0.16, d);
      float fadeOut = pow(max(0.0, 1.0 - d), 2.8) * smoothstep(1.0, 0.72, d);
      float a = ribbon * shimmer * edgeX * fadeIn * fadeOut * uIntensity;
      gl_FragColor = vec4(uColor, a);
    }`
});
const tailStreaks = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.2), tailStreakMat);
tailStreaks.rotation.x = -Math.PI / 2; tailStreaks.renderOrder = 2;
roadGroup.add(tailStreaks);

let honkFlash = 0;
let car_brakeHeat = 0;
let car_shiftFlare = 0;
let car_prevSpeed = 0;

function updateCar(dt, t, speed, accel) {
  const carZ = drive.pos * SEG;
  car.position.set(CAR_X, 0, carZ);
  car.rotation.y = pilot.heading;

  // Matched wheel spin & front steering lock
  const rot = Math.sign(speed) * Math.hypot(speed, pilot.vx) * dt / WHEEL_R;
  for (const w of wheels) {
    w.spin.rotation.x += rot * w.dir;
    w.pivot.rotation.y = (w.dir < 0 ? Math.PI : 0) + (w.pivot.position.z > 0 ? pilot.steering : 0);
  }

  // Smooth suspension squat / dive / roll / high-speed micro-vibration
  chassis.rotation.x = damp(chassis.rotation.x, clamp(-accel * 0.0014, -0.028, 0.036), 8.2, dt);
  chassis.rotation.z = pilot.roll + Math.sin(t * 1.3) * 0.002 * Math.min(1, Math.abs(speed) / 12);
  chassis.position.y = Math.sin(t * 9.0) * 0.003 * Math.min(1, Math.abs(speed) / 10);

  honkFlash = Math.max(0, honkFlash - dt * 2.6);
  const nk = envState.night;
  const hardBrake = (accel < -0.5 && Math.abs(speed) > 1.5) || (pilot.stop > 0.13 && Math.abs(speed) > 1.5);
  const braking = hardBrake || (Math.abs(speed) < 0.3 && drive.target === null);

  // Carbon-ceramic brake rotor orange glow heating & cooling
  car_brakeHeat = damp(car_brakeHeat, hardBrake ? clamp(0.65 + (-accel) * 0.06, 0.55, 1.0) : 0.0, hardBrake ? 3.2 : 0.55, dt);
  car_discMat.emissiveIntensity = car_brakeHeat * 1.85;

  // Dynamic headlight, volumetric beam, taillight OLED bar & wet-road streak response
  headMat.color.setRGB(lerp(3.2, 4.6, nk) + honkFlash * 4.2, lerp(3.05, 4.35, nk) + honkFlash * 3.9, lerp(2.7, 3.85, nk) + honkFlash * 3.4);
  headSpot.intensity = lerp(190, 480, nk) * (drive.finale ? 0.36 : 1) * (1 + honkFlash * 1.55);
  beamMat.uniforms.uOpacity.value = lerp(0.014, 0.068, nk) * (drive.finale ? 0.65 : 1) + honkFlash * 0.075;
  headPoolMat.uniforms.uIntensity.value = lerp(0.05, 0.22, nk) * (drive.finale ? 0.6 : 1) + honkFlash * 0.14;

  tailMat.color.setRGB(braking ? 4.4 : lerp(1.85, 2.35, nk), braking ? 0.08 : 0.032, braking ? 0.06 : 0.038);
  runningRed.color.setRGB(braking ? 2.4 : lerp(1.1, 1.55, nk), braking ? 0.032 : 0.016, braking ? 0.025 : 0.014);
  fogLedMat.color.setRGB(braking ? 3.4 : lerp(1.6, 2.2, nk), 0.04, 0.035);
  car_tailHaloMat.opacity = (braking ? 0.66 : lerp(0.20, 0.42, nk)) + honkFlash * 0.10;
  tailStreakMat.uniforms.uTime.value = t;
  tailStreakMat.uniforms.uIntensity.value = (lerp(0.09, 0.20, nk) + (braking ? 0.06 : 0)) * (drive.finale ? 0.85 : 1);
  underLight.intensity = lerp(0.45, 1.35, nk);

  // Quad titanium exhaust afterburner / backfire flames on hard accel, high-RPM shift or honk pop
  const shiftCross = (car_prevSpeed <= 32 && speed > 32) || (car_prevSpeed <= 53 && speed > 53);
  car_prevSpeed = speed;
  if (shiftCross || (pilot.shiftTime && pilot.shiftTime > 0.08)) car_shiftFlare = Math.max(car_shiftFlare, 0.95);
  car_shiftFlare = Math.max(0, car_shiftFlare - dt * 4.2);
  const hardAccel = accel > 2.5 ? clamp((accel - 2.5) / 5.5, 0.2, 1.0) : 0;
  const honkPop = honkFlash > 0.35 ? (honkFlash - 0.35) * 1.1 : 0;
  const flameHeat = Math.min(1.0, Math.max(hardAccel, car_shiftFlare, honkPop));
  for (let i = 0; i < car_flames.length; i++) {
    const f = car_flames[i];
    if (flameHeat > 0.03) {
      f.mesh.visible = true;
      f.mesh.scale.set(0.8 + flameHeat * 0.35, 0.8 + flameHeat * 0.35, 0.35 + flameHeat * (0.9 + 0.35 * Math.sin(t * 48 + i * 2.1)));
      f.mat.uniforms.uTime.value = t + i * 0.37;
      f.mat.uniforms.uHeat.value = flameHeat;
    } else {
      f.mesh.visible = false;
    }
  }

  // Keep Soul Red clearcoat & smoked glass drinking up dynamic biome PMREMs!
  panelTint.value.copy(envState.accent);
  panelPulse.value = festival;
  paint.envMapIntensity = lerp(1.65, 1.38, nk);
  glassMat.envMapIntensity = lerp(1.55, 1.32, nk);

  // Align ground shadows, headlight road pool & wet-asphalt crimson taillight ribbons to car heading
  const cy = Math.cos(pilot.heading), sy = Math.sin(pilot.heading);
  blob.position.set(CAR_X, 0.011, carZ);
  blob.rotation.set(-Math.PI / 2, pilot.heading, 0, 'YXZ');
  shadeBody.position.set(CAR_X, 0.014, carZ);
  shadeBody.rotation.copy(blob.rotation);
  for (const s of contactShadows) {
    s.mesh.position.x = CAR_X + s.side * 0.915 * cy + s.z * sy;
    s.mesh.position.z = carZ + s.z * cy - s.side * 0.915 * sy;
    s.mesh.rotation.copy(blob.rotation);
  }
  const poolZ = 13.0;
  headPool.position.set(CAR_X + poolZ * sy, 0.014, carZ + poolZ * cy);
  headPool.rotation.copy(blob.rotation);
  const streakZ = -6.0;
  tailStreaks.position.set(CAR_X + streakZ * sy, 0.015, carZ + streakZ * cy);
  tailStreaks.rotation.copy(blob.rotation);
}
