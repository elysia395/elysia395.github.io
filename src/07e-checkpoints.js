/* =========================================================================
 * 7c. CHECKPOINT GATES · Sleek Depth-Faded Holographic Light Arches
 *     Architectural translucent light-arches that fade cleanly beyond ~120m
 *     so only the next gate pops sharply against the horizon; shattering glass
 *     shards, shockwave ground rings & HUD banner preserved on crossing.
 * ========================================================================= */
const CP_R = 16.4;
const cpUI = { el: $('cpBanner'), kicker: $('cpKicker'), ver: $('cpVer'), sub: $('cpSub'), timer: 0 };
const cpRgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const cpFontSans = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';

function drawCheckpointCurtain(st, i) {
  return canvasTex(2048, 1024, (c, w, h) => {
    const cx = w / 2, cy = h, R = w / 2 - 14;
    c.save();
    c.beginPath(); c.arc(cx, cy, R, Math.PI, 0); c.closePath(); c.clip();
    // Ultra-light translucent architectural glass veil (keeps horizon & road clear!)
    const rg = c.createRadialGradient(cx, cy, w * 0.14, cx, cy, w * 0.5);
    rg.addColorStop(0, cpRgba(st.accent, 0.008));
    rg.addColorStop(0.68, cpRgba(st.accent, 0.032));
    rg.addColorStop(0.91, cpRgba(st.accent, 0.18));
    rg.addColorStop(1, cpRgba(st.accent, 0.58));
    c.fillStyle = rg; c.fillRect(0, 0, w, h);
    // Subtle precision glass scanlines near perimeter rim only
    c.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < h; y += 10) c.fillRect(0, y, w, 2);

    // Fine telemetry graduation ticks along the outer halo arc
    for (let k = 0; k <= 96; k++) {
      const a = Math.PI + (k / 96) * Math.PI, major = k % 8 === 0, mid = k % 4 === 0;
      const r0 = R - (major ? 44 : mid ? 26 : 16), r1 = R - 8;
      c.strokeStyle = major ? cpRgba(st.accent, 0.88) : `rgba(255,255,255,${mid ? 0.28 : 0.12})`;
      c.lineWidth = major ? 4 : 2;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke();
    }
    c.strokeStyle = cpRgba(st.accent, 0.42); c.lineWidth = 3;
    c.beginPath(); c.arc(cx, cy, R * 0.90, Math.PI, 0); c.stroke();
    c.setLineDash([12, 22]); c.strokeStyle = 'rgba(255,255,255,0.20)'; c.lineWidth = 2;
    c.beginPath(); c.arc(cx, cy, R * 0.84, Math.PI, 0); c.stroke(); c.setLineDash([]);
    // Delicate ground-edge anchor glow
    const bg = c.createLinearGradient(0, h * 0.72, 0, h);
    bg.addColorStop(0, cpRgba(st.accent, 0)); bg.addColorStop(1, cpRgba(st.accent, 0.24));
    c.fillStyle = bg; c.fillRect(0, h * 0.72, w, h * 0.28);
    c.restore();

    const sub = st.ver === st.shortVer ? `${st.shortName}  ·  ${st.date}` : `${st.ver}  ·  ${st.shortName}`;
    const top = `CHECKPOINT ${pad2(i + 1)} / ${pad2(STATIONS.length)}  ·  DAY ${String(st.day).padStart(3, '0')}`;
    const paint = (mode, color, alpha, blur = 0) => {
      c.save();
      c.globalAlpha = alpha; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      if (mode === 'stroke') { c.strokeStyle = color; c.lineWidth = 14; }
      else { c.fillStyle = color; c.shadowColor = color; c.shadowBlur = blur; }
      const put = (text, x, y, font, maxW) => {
        c.font = font;
        if (mode === 'stroke') c.strokeText(text, x, y, maxW);
        else c.fillText(text, x, y, maxW);
      };
      put(top, cx, h * 0.235, '700 44px monospace', w * 0.56);
      put(st.shortVer, cx, h * 0.435, '900 186px monospace', w * 0.46);
      put(sub, cx, h * 0.615, `700 62px ${cpFontSans}`, w * 0.60);
      put('››', cx - w * 0.255, h * 0.435, '800 72px monospace', w * 0.1);
      put('‹‹', cx + w * 0.255, h * 0.435, '800 72px monospace', w * 0.1);
      c.restore();
    };
    paint('stroke', 'rgba(4,8,20,0.72)', 0.78);
    paint('fill', 'rgba(255,255,255,0.96)', 0.96);
    c.save(); c.globalCompositeOperation = 'lighter';
    paint('fill', st.accent, 0.55, 28);
    c.restore();
  });
}

const cpCheckerTex = canvasTex(1024, 128, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  const cols = 32, rows = 2, cw = w / cols, ch = h / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    c.fillStyle = ((x + y) % 2 === 0) ? 'rgba(238,242,250,0.88)' : 'rgba(10,13,22,0.85)';
    c.fillRect(x * cw, y * ch, cw, ch);
  }
});
const cpCheckerGeo = new THREE.PlaneGeometry(ROAD_HALF * 2 - 1.4, 1.65); cpCheckerGeo.rotateX(-Math.PI / 2);
const cpPylonFlagTex = canvasTex(96, 416, (c, w, h) => {
  const s = 24;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
    c.fillStyle = ((x / s | 0) + (y / s | 0)) % 2 === 0 ? '#dce2ee' : '#0b0e17';
    c.fillRect(x, y, s, s);
  }
});
const cpPylonMat = new THREE.MeshStandardMaterial({ color: 0x1e2432, roughness: 0.34, metalness: 0.85, envMapIntensity: 1.0 });
const cpBaseMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.72, metalness: 0.25 });
const cpOuterGeo = new THREE.TorusGeometry(CP_R, 0.13, 10, 96, Math.PI);
const cpTrimGeo = new THREE.TorusGeometry(CP_R + 0.56, 0.036, 6, 96, Math.PI);
const cpInnerGeo = new THREE.TorusGeometry(CP_R - 0.42, 0.032, 6, 96, Math.PI);

const checkpoints = STATIONS.map((st, i) => {
  const z = i * SEG + CP_OFF;
  const root = new THREE.Group();
  root.position.set(0, 0, z);
  // Per-gate transparent materials allow clean distance-based fade of the ENTIRE arch!
  const accMat = new THREE.MeshBasicMaterial({ color: hdr(st.accent, 1.35), transparent: true, opacity: 1, depthWrite: false, fog: false });
  const rimMat = new THREE.MeshBasicMaterial({ color: hdr(st.accent, 1.05), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const whiteMat = new THREE.MeshBasicMaterial({ color: hdr('#eef6ff', 0.95), transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const lineMat = new THREE.MeshBasicMaterial({ map: cpCheckerTex, transparent: true, opacity: 0.88, depthWrite: false, color: hdr('#ffffff', 1.02) });

  root.add(
    new THREE.Mesh(cpOuterGeo, accMat),
    new THREE.Mesh(cpTrimGeo, rimMat),
    new THREE.Mesh(cpInnerGeo, whiteMat)
  );
  const curtainMat = new THREE.MeshBasicMaterial({
    map: drawCheckpointCurtain(st, i),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.FrontSide,
    fog: false,
    color: hdr('#ffffff', 1.15)
  });
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(CP_R * 2, CP_R), curtainMat);
  curtain.position.set(0, CP_R / 2, 0.02);
  curtain.rotation.y = Math.PI;
  const reverse = new THREE.Mesh(curtain.geometry, curtainMat);
  reverse.rotation.y = Math.PI;
  reverse.renderOrder = 6;
  curtain.add(reverse);
  curtain.renderOrder = 6;
  root.add(curtain);

  const flagMat = new THREE.MeshBasicMaterial({ map: cpPylonFlagTex, transparent: true, opacity: 0.88, color: hdr('#ffffff', 1.08), side: THREE.DoubleSide });
  const beaconMat = new THREE.MeshBasicMaterial({ color: hdr('#ffffff', 3.2), transparent: true, opacity: 1, fog: false });
  for (const s of [-1, 1]) {
    const px = s * (CP_R + 0.85);
    root.add(box(1.15, 0.56, 1.35, cpBaseMat, px, 0.14, 0));
    // Sleek angled dark-titanium aero pylon housing
    const pylon = box(0.42, 4.6, 0.62, cpPylonMat, px, 2.45, 0);
    pylon.rotation.z = s * 0.06;
    root.add(pylon);
    root.add(
      box(0.08, 4.3, 0.08, accMat, px - s * 0.18, 2.45, 0.33),
      box(0.08, 4.3, 0.08, accMat, px - s * 0.18, 2.45, -0.33)
    );
    const flagStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 3.8), flagMat);
    flagStrip.position.set(px + s * 0.05, 2.48, 0.32);
    root.add(flagStrip);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), beaconMat);
    beacon.position.set(px - s * 0.12, 4.92, 0);
    root.add(beacon);
  }
  const line = new THREE.Mesh(cpCheckerGeo, lineMat);
  line.position.set(0, 0.04, 0);
  line.renderOrder = 3;
  root.add(line);
  scene.add(root);
  return { i, st, z, root, curtain, curtainMat, archMats: { accMat, rimMat, whiteMat, lineMat, flagMat, beaconMat }, broken: false };
});

/* ── Glass Shatter Particles on Checkpoint Crossing ── */
const SH_N = 1280;
const shPos = new Float32Array(SH_N * 3), shVel = new Float32Array(SH_N * 3), shLife = new Float32Array(SH_N), shMax = new Float32Array(SH_N), shSize = new Float32Array(SH_N), shAlpha = new Float32Array(SH_N);
const shU = { uScale: { value: 1000 }, uTint: { value: new THREE.Color(1, 1, 1) } };
const shGeo = new THREE.BufferGeometry();
shGeo.setAttribute('position', new THREE.BufferAttribute(shPos, 3));
shGeo.setAttribute('aSize', new THREE.BufferAttribute(shSize, 1));
shGeo.setAttribute('aAlpha', new THREE.BufferAttribute(shAlpha, 1));
const glassShards = new THREE.Points(shGeo, new THREE.ShaderMaterial({
  uniforms: shU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `uniform float uScale; attribute float aSize; attribute float aAlpha; varying float vA;
    void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * uScale / max(1.0, -mv.z), 1.0, 26.0); }`,
  fragmentShader: `uniform vec3 uTint; varying float vA;
    void main(){
      vec2 d = abs(gl_PointCoord - 0.5);
      float diamond = d.x + d.y;
      float a = (1.0 - smoothstep(0.32, 0.46, diamond)) * vA;
      if (a < 0.02) discard;
      float core = 1.0 - smoothstep(0.0, 0.22, diamond);
      gl_FragColor = vec4(mix(uTint, vec3(1.2, 1.32, 1.5), 0.42 + 0.48 * core) * a * 1.15, a * 0.9);
    }`
}));
glassShards.frustumCulled = false;
glassShards.renderOrder = 9;
scene.add(glassShards);
let shDirty = false;
function updateShards(dt) {
  let alive = false;
  for (let k = 0; k < SH_N; k++) {
    if (shLife[k] <= 0) { if (shAlpha[k] !== 0) { shAlpha[k] = 0; alive = true; } continue; }
    alive = true;
    shLife[k] -= dt;
    const j = k * 3, drag = Math.exp(-1.05 * dt);
    shVel[j] *= drag; shVel[j + 1] = shVel[j + 1] * drag - 9.4 * dt; shVel[j + 2] *= drag;
    shPos[j] += shVel[j] * dt; shPos[j + 1] += shVel[j + 1] * dt; shPos[j + 2] += shVel[j + 2] * dt;
    if (shPos[j + 1] < 0.05) { shPos[j + 1] = 0.05; shVel[j + 1] *= -0.28; shVel[j] *= 0.62; shVel[j + 2] *= 0.62; }
    shAlpha[k] = clamp(shLife[k] / shMax[k] * 1.6, 0, 1);
  }
  if (alive || shDirty) {
    shGeo.attributes.position.needsUpdate = true;
    shGeo.attributes.aSize.needsUpdate = true;
    shGeo.attributes.aAlpha.needsUpdate = true;
  }
  shDirty = alive; glassShards.visible = alive;
}

/* ── Shockwave Ground Rings & Camera Shake ── */
const cpRings = [];
const cpRingGeo = new THREE.RingGeometry(0.84, 1.0, 72); cpRingGeo.rotateX(-Math.PI / 2);
function spawnCpRing(z, accent, delay, maxR) {
  const m = new THREE.Mesh(cpRingGeo, new THREE.MeshBasicMaterial({
    color: new THREE.Color(accent).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
  }));
  m.position.set(0, 0.075, z); m.visible = false; m.renderOrder = 4;
  scene.add(m);
  cpRings.push({ m, t: -(delay || 0), dur: 0.95, maxR: maxR || 28 });
}
let camShake = 0;
function showCheckpointBanner(gate) {
  const st = gate.st;
  cpUI.kicker.textContent = `CHECKPOINT ${pad2(gate.i + 1)} / ${pad2(STATIONS.length)} · PASSED`;
  cpUI.ver.textContent = st.shortVer;
  cpUI.sub.textContent = st.ver === st.shortVer ? `${st.shortName} · DAY ${String(st.day).padStart(3, '0')}` : `${st.ver} · ${st.shortName}`;
  cpUI.el.style.setProperty('--cp-accent', st.accent);
  cpUI.el.classList.add('show');
  el.toast.classList.remove('show'); el.chapterCard.classList.remove('show'); el.subtitle.classList.remove('show'); clearDanmaku();
  cpUI.timer = gate.st.isFinale ? 1.35 : 1.98;
}
function shatterCheckpoint(gate, sp) {
  gate.broken = true;
  gate.curtain.visible = false;
  shU.uTint.value.set(gate.st.accent);
  const R = CP_R;
  for (let k = 0; k < SH_N; k++) {
    const rr0 = Math.sqrt(Math.random()) * (R - 0.3), a = Math.random() * Math.PI;
    const x = Math.cos(a) * rr0, y = Math.sin(a) * rr0;
    const dd = Math.hypot(x, y - 1.5) + 0.001, spd = 3.5 + Math.random() * 11;
    const j = k * 3;
    shPos[j] = x; shPos[j + 1] = y; shPos[j + 2] = gate.z + (Math.random() - 0.5) * 0.5;
    shVel[j] = x / dd * spd + (Math.random() - 0.5) * 4;
    shVel[j + 1] = (y - 1.5) / dd * spd + 1.8 + Math.random() * 4.5;
    shVel[j + 2] = Math.max(5, sp) * (0.32 + Math.random() * 0.65) + 2.6;
    shMax[k] = shLife[k] = 1.0 + Math.random() * 1.55;
    shSize[k] = 0.04 + Math.random() * 0.11;
    shAlpha[k] = 1;
  }
  shDirty = true;
  camShake = restrained ? 0 : mix.light * 0.62;
  spawnCpRing(gate.z, gate.st.accent, 0, 29);
  spawnCpRing(gate.z, '#ffffff', 0.12, 19);
  gateLaunch(gate, sp);
  for (let k = 0; k < 28; k++) {
    const a = Math.random() * Math.PI * 2, r0 = Math.random() * 6;
    spawn(Math.cos(a) * r0, 1 + Math.random() * 0.5, gate.z + Math.sin(a) * 0.6, Math.cos(a) * (6 + Math.random() * 9), 4 + Math.random() * 8, 2 + Math.random() * 6,
      0.74 + Math.random() * 0.53, 0.119, 1.96, 1.2, 0.43, 3.5, 1.4, 1.02);
  }
  showCheckpointBanner(gate);
  cpImpactSound();
}
function resetCheckpoints() {
  for (const g of checkpoints) {
    g.broken = false; g.curtain.visible = true; g.curtainMat.opacity = 1; g.root.visible = true;
    const m = g.archMats;
    if (m) { m.accMat.opacity = 1; m.rimMat.opacity = 0.72; m.whiteMat.opacity = 0.78; m.lineMat.opacity = 0.88; m.flagMat.opacity = 0.88; m.beaconMat.opacity = 1; }
  }
  for (let k = 0; k < SH_N; k++) { shLife[k] = 0; shAlpha[k] = 0; shSize[k] = 0; }
  shDirty = true;
  for (const r of cpRings) { scene.remove(r.m); r.m.material.dispose(); }
  cpRings.length = 0;
  cpUI.timer = 0;
  cpUI.el.classList.remove('show');
  camShake = 0;
}
function updateCheckpoints(dt, t, carZ, sp) {
  if (cpUI.timer > 0) { cpUI.timer -= dt; if (cpUI.timer <= 0) cpUI.el.classList.remove('show'); }
  for (const gate of checkpoints) {
    const rel = gate.z - carZ;
    // Distance culling tight enough that at most the nearest gate pops crisply (zero stacked rings!)
    const inView = rel > -38 && rel < 178;
    gate.root.visible = inView;
    if (inView) {
      // Vivid within ~105m of car, gracefully fading to 0 by ~174m
      const aheadFade = 1.0 - smooth(105, 174, rel);
      const behindFade = smooth(-34, -8, rel);
      const distFade = aheadFade * behindFade;
      const m = gate.archMats;
      m.accMat.opacity = distFade;
      m.rimMat.opacity = 0.72 * distFade;
      m.whiteMat.opacity = 0.78 * distFade;
      m.lineMat.opacity = 0.88 * distFade;
      m.flagMat.opacity = 0.88 * distFade;
      m.beaconMat.opacity = distFade * (0.78 + 0.22 * Math.sin(t * 4.2 + gate.i));
      if (!gate.broken) {
        gate.curtainMat.opacity = (0.90 + 0.05 * Math.sin(t * 1.9 + gate.i)) * (0.16 + 0.84 * smooth(4, 18, Math.abs(rel))) * aheadFade;
      }
    }
    if (!gate.broken) {
      if (drive.started && drive.vel > 0 && rel <= 2.15 && rel > -(Math.max(15, sp * dt + 1))) shatterCheckpoint(gate, sp);
    } else if (carZ < gate.z - 34) {
      gate.broken = false;
      gate.curtain.visible = true;
      gate.root.visible = inView;
    }
  }
  for (let i = cpRings.length - 1; i >= 0; i--) {
    const r = cpRings[i];
    r.t += dt;
    if (r.t < 0) continue;
    const e = clamp(r.t / r.dur, 0, 1), ee = 1 - Math.pow(1 - e, 3);
    r.m.visible = true;
    r.m.scale.setScalar(1.5 + ee * r.maxR);
    r.m.material.opacity = (1 - e) * (0.14 + mix.light * 0.28);
    if (e >= 1) { scene.remove(r.m); r.m.material.dispose(); cpRings.splice(i, 1); }
  }
  updateShards(dt);
  updateSalvos(dt, carZ);
  const next = checkpoints[clamp(Math.round((carZ - CP_OFF) / SEG), 0, MAX_POS)];
  const dz = next.z - carZ;
  festivalAim = !drive.started || drive.finale ? 0 :
    (1 - smooth(12, 54, dz)) * smooth(-27, -12, dz);
  festival = damp(festival, festivalAim, 4.5, dt);
  roadU.uLaneColor.value.copy(next.st.cAccent);
  roadU.uClock.value = t;
  roadU.uGate.value = next.z;
  roadU.uPulse.value = festival;
  skyU.uShow.value = festival;
}
