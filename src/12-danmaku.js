/* =========================================================================
 * 12. DANMAKU · 从道路两侧空中浮现、由画面内部向外部飞出的 3D 弹幕
 * ========================================================================= */
const dmLayer = $('danmakuLayer');
const dmActive = [];
const dmPool = [];
const dmState = { queue: [], timer: 0.5, side: -1, ambTimer: 1.4, lane: 0 };
const DM_SPEED = 0.78;              // 弹幕飞行速度倍率（略缓，读起来更从容）
const _dmV = new THREE.Vector3();
const _camR = new THREE.Vector3(), _camU = new THREE.Vector3(), _camB = new THREE.Vector3();
function fmtDm(text, accent) {
  return text.replace(/\[\[(.+?)\]\]/g, `<b style="color:${accent}">$1</b>`);
}
function clearDanmaku() {
  for (const d of dmActive) { d.el.style.opacity = '0'; dmPool.push(d.el); }
  dmActive.length = 0;
}
function spawnDanmaku(item, side, isAmbient) {
  const kind = item[0], text = item[1];
  const accent = STATIONS[activeIdx].accent;
  let el = dmPool.pop();
  if (!el) { el = document.createElement('div'); dmLayer.appendChild(el); }
  el.className = 'dm ' + kind;
  el.style.setProperty('--dm-accent', accent);
  el.style.setProperty('--dm-glow', accent + '55');
  const paw = (kind === 'c' && !isAmbient && Math.random() < 0.4) ? '<span class="paw">ฅ</span>' : '';
  el.innerHTML = paw + fmtDm(text, accent);
  el.style.opacity = '0';
  camera.matrixWorld.extractBasis(_camR, _camU, _camB);
  _camB.negate();
  // 在画面中层安全带内浮现（避开顶部 HUD 按钮与底部时间轴/字幕），沿道路两侧缓缓向外飞出
  const laneIdx = dmState.lane++ % 3;
  const d0 = 28 + Math.random() * 6;
  const lat0 = 5.4 + Math.random() * 3.6;
  const up0 = 0.72 + laneIdx * 1.12 + Math.random() * 0.42;
  const pos = new THREE.Vector3().copy(camera.position)
    .addScaledVector(_camB, d0)
    .addScaledVector(_camR, side * lat0)
    .addScaledVector(_camU, up0);
  const vel = new THREE.Vector3()
    .addScaledVector(_camR, side * (2.6 + Math.random() * 1.4))
    .addScaledVector(_camB, -(6.6 + Math.random() * 2.2))
    .addScaledVector(_camU, 0.08 + Math.random() * 0.24)
    .multiplyScalar(DM_SPEED);
  const tilt = kind === 'w' ? (Math.random() - 0.5) * 3.2 : (Math.random() - 0.5) * 1.6;
  dmActive.push({ el, pos, vel, age: 0, max: 7.4, tilt });
}
function updateDanmaku(dt, t, carZ, sp) {
  if(!mix.comments || zen || mf.on || freeDrive())return;
  if (drive.started && !opening && !drive.finale && cpUI.timer<=0) {
    const atStation=drive.pos>-.03 && Math.abs(drive.pos-Math.round(drive.pos))<.02 && Math.abs(drive.vel)<.02;
    if (dmState.queue.length && (atStation || (sp<12 && drive.pos>activeIdx-.064))) {
      dmState.timer -= dt;
      if (dmState.timer <= 0 && dmActive.length < 4) {
        const item = dmState.queue.shift();
        dmState.side = -dmState.side;
        spawnDanmaku(item, dmState.side, false);
        dmState.timer = .74 + Math.random()*.18;
      }
    } else if (sp>10 && festival<.25) {
      dmState.ambTimer -= dt;
      if (dmState.ambTimer <= 0 && dmActive.length < 8) {
        spawnDanmaku(AMBIENT_LINES[Math.floor(Math.random() * AMBIENT_LINES.length)], Math.random() < 0.5 ? -1 : 1, true);
        dmState.ambTimer = 1.7 + Math.random() * 1.3;
      }
    }
  }
  const safeTop = Math.max(H * 0.185, 84);
  const safeBot = H * 0.72;
  for (let i = dmActive.length - 1; i >= 0; i--) {
    const d = dmActive[i];
    d.age += dt;
    d.pos.addScaledVector(d.vel, dt);
    d.vel.y += 0.08 * dt;
    _dmV.copy(d.pos).applyMatrix4(camera.matrixWorldInverse);
    const dist = -_dmV.z;
    const dead = d.age > d.max || dist < 1.1;
    _dmV.copy(d.pos).project(camera);
    const off = Math.abs(_dmV.x) > 1.35 || Math.abs(_dmV.y) > 1.35 || _dmV.z > 1;
    if (dead || (off && d.age > 1.2)) {
      d.el.style.opacity = '0';
      dmPool.push(d.el);
      dmActive.splice(i, 1);
      continue;
    }
    if (off) { d.el.style.opacity = '0'; continue; }
    const px = (_dmV.x * 0.5 + 0.5) * W;
    const rawPy = (-_dmV.y * 0.5 + 0.5) * H;
    // 严格锁定安全纵带（>= 19% 且 <= 74%），彻底杜绝压到顶部按钮或底部时间轴/字幕
    const py = clamp(rawPy, safeTop, safeBot);
    const sc = clamp(10.8 / Math.max(0.8, dist), 0.42, 1.52) * (H / 670) * (1 + smooth(0, 2.8, d.age) * 0.22);
    const edgeX = smooth(W * 0.02, W * 0.13, px) * (1 - smooth(W * 0.87, W * 0.98, px));
    const edgeY = smooth(safeTop - 22, safeTop + 26, rawPy) * (1 - smooth(safeBot - 24, safeBot + 24, rawPy));
    // 右上/左上 HUD 按钮与品牌区额外柔隐
    const hudKeep = (rawPy < Math.max(H * 0.24, 108) && (px > W * 0.46 || px < W * 0.30))
      ? smooth(Math.max(H * 0.17, 74), Math.max(H * 0.24, 108), rawPy) : 1;
    const alpha = smooth(0, 0.55, d.age) * (1 - smooth(d.max - 1.0, d.max, d.age)) * smooth(1.6, 3.4, dist) * edgeX * edgeY * hudKeep;
    const blur = dist > 25 ? Math.min(1.8, (dist - 25) * 0.08) : 0;
    d.el.style.opacity = alpha.toFixed(3);
    d.el.style.filter = blur > 0.25 ? `blur(${blur.toFixed(1)}px)` : 'none';
    d.el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${d.tilt.toFixed(2)}deg)`;
  }
}
