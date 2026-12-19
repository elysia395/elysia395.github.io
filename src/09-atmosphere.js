/* =========================================================================
 * 9. ATMOSPHERE · 四个月光影流转、生物群系 PMREM 切换、电影调色与纹素对齐阴影
 * ========================================================================= */
STATIONS.forEach(s => {
  const e = s.env;
  s.cTop = new THREE.Color(e.top); s.cMid = new THREE.Color(e.mid); s.cBot = new THREE.Color(e.bot);
  s.cSun = new THREE.Color(e.sun); s.cFog = new THREE.Color(e.fog); s.cAccent = new THREE.Color(s.accent);
  s.cGround = new THREE.Color(e.gA).lerp(new THREE.Color(e.gB), 0.35);
  s.sunDirV = new THREE.Vector3(e.sunDir[0], e.sunDir[1], e.sunDir[2]).normalize();
});

/* 12 站专属电影级调色与光学参数表：昼清澈、暮绯金、夜深邃、极光与终章曜金 */
const BIOME_LOOK = [
  // expMul, bloom, streak, dirt, sat, contrast, vig, shadowTint, highlightTint, streakTint, wetRefl, fogMul
  { expMul: 1.00, bloom: 0.11, streak: 0.08, dirt: 0.10, sat: 1.22, con: 1.18, vig: 0.32, sh: '#1a1026', hi: '#fff1d8', st: '#ffbe78', refl: 0.62, fogMul: 0.64 }, // 0 genesis
  { expMul: 1.06, bloom: 0.055, streak: 0.035, dirt: 0.05, sat: 1.24, con: 1.18, vig: 0.22, sh: '#081c36', hi: '#f6fbff', st: '#b5e6ff', refl: 0.56, fogMul: 0.56 }, // 1 liquid-glass
  { expMul: 1.00, bloom: 0.13, streak: 0.095, dirt: 0.11, sat: 1.22, con: 1.20, vig: 0.34, sh: '#14082a', hi: '#ffeef6', st: '#c486ff', refl: 0.64, fogMul: 0.76 }, // 2 forge-week
  { expMul: 1.00, bloom: 0.15, streak: 0.11, dirt: 0.12, sat: 1.22, con: 1.22, vig: 0.36, sh: '#02121d', hi: '#e6fff9', st: '#36f2da', refl: 0.72, fogMul: 0.72 }, // 3 webwallgl-101
  { expMul: 1.02, bloom: 0.13, streak: 0.095, dirt: 0.12, sat: 1.24, con: 1.20, vig: 0.34, sh: '#18080e', hi: '#ffebd0', st: '#ff9c42', refl: 0.60, fogMul: 0.78 }, // 4 sprint-154
  { expMul: 1.04, bloom: 0.06, streak: 0.04, dirt: 0.06, sat: 1.22, con: 1.17, vig: 0.22, sh: '#0a1c30', hi: '#fff9ec', st: '#ffe2a6', refl: 0.54, fogMul: 0.60 }, // 5 sidebar-i18n
  { expMul: 1.00, bloom: 0.14, streak: 0.10, dirt: 0.12, sat: 1.22, con: 1.19, vig: 0.33, sh: '#180a26', hi: '#fff0f8', st: '#ff94cf', refl: 0.62, fogMul: 0.76 }, // 6 extensions-models
  { expMul: 1.02, bloom: 0.13, streak: 0.09, dirt: 0.11, sat: 1.22, con: 1.20, vig: 0.33, sh: '#120a1c', hi: '#ffedd4', st: '#ffb266', refl: 0.62, fogMul: 0.74 }, // 7 eight-pack
  { expMul: 0.98, bloom: 0.14, streak: 0.10, dirt: 0.11, sat: 1.20, con: 1.22, vig: 0.36, sh: '#040c22', hi: '#f2f6ff', st: '#78b8ff', refl: 0.68, fogMul: 0.72 }, // 8 trendshift-ninepack
  { expMul: 0.98, bloom: 0.15, streak: 0.11, dirt: 0.12, sat: 1.21, con: 1.24, vig: 0.38, sh: '#020e18', hi: '#e6fcff', st: '#36e8e0', refl: 0.74, fogMul: 0.76 }, // 9 workshop-harbor
  { expMul: 0.98, bloom: 0.16, streak: 0.115, dirt: 0.12, sat: 1.22, con: 1.24, vig: 0.38, sh: '#01100e', hi: '#e8fff5', st: '#34f5a6', refl: 0.76, fogMul: 0.72 }, // 10 emerald-turbo
  { expMul: 0.96, bloom: 0.14, streak: 0.10, dirt: 0.10, sat: 1.20, con: 1.26, vig: 0.38, sh: '#030612', hi: '#fff4d8', st: '#ffd86b', refl: 0.76, fogMul: 0.64 }  // 11 ten-thousand-stars
].map(o => ({
  ...o,
  cSh: new THREE.Color(o.sh),
  cHi: new THREE.Color(o.hi),
  cSt: new THREE.Color(o.st)
}));

const _cTop = new THREE.Color(), _cMid = new THREE.Color(), _cBot = new THREE.Color();
const _cSun = new THREE.Color(), _cFog = new THREE.Color(), _cAcc = new THREE.Color(), _cGnd = new THREE.Color(), _cTmp = new THREE.Color();
const _cSh = new THREE.Color(), _cHi = new THREE.Color(), _cSt = new THREE.Color();
const _sunDir = new THREE.Vector3(), _moonDir = new THREE.Vector3();
const _shRight = new THREE.Vector3(), _shUp = new THREE.Vector3(), _shBack = new THREE.Vector3(), _shWorldUp = new THREE.Vector3(0, 1, 0);
const SKY_GAIN = 1.0;

let _curBiomeIdx = 0;
let _adaptExp = 1.12;
let _lastAtmT = 0;
let _lastAtmPos = 0;
let _atmInited = false;

function _snapLightTarget(targetX, targetZ, dir) {
  /* 将阴影视锥中心对齐到纹素网格，消除行驶时路面阴影边缘闪烁蠕动 */
  _shBack.copy(dir).normalize();
  if (Math.abs(_shBack.y) > 0.99) _shRight.set(1, 0, 0);
  else _shRight.crossVectors(_shWorldUp, _shBack).normalize();
  _shUp.crossVectors(_shBack, _shRight).normalize();
  const texel = 56.0 / 2048.0; // ±28m / 2048
  const u = Math.round((targetX * _shRight.x + targetZ * _shRight.z) / texel) * texel;
  const v = Math.round((targetX * _shUp.x + targetZ * _shUp.z) / texel) * texel;
  const w = targetX * _shBack.x + targetZ * _shBack.z;
  sunLight.target.position.set(
    _shRight.x * u + _shUp.x * v + _shBack.x * w,
    _shRight.y * u + _shUp.y * v + _shBack.y * w,
    _shRight.z * u + _shUp.z * v + _shBack.z * w
  );
  sunLight.position.copy(sunLight.target.position).addScaledVector(_shBack, 58);
  sunLight.target.updateMatrixWorld();
}

function updateAtmosphere(pos, t) {
  const p = clamp(pos, 0, MAX_POS);
  const i0 = Math.min(MAX_POS, Math.floor(p)), i1 = Math.min(MAX_POS, i0 + 1), f = p - i0;
  const sf = f * f * (3 - 2 * f);
  const ea = STATIONS[i0].env, eb = STATIONS[i1].env;
  const la = BIOME_LOOK[i0], lb = BIOME_LOOK[i1];

  /* 带滞回的 PMREM 生物群系切换：跳站时按需同步烘焙确保精准反射，巡航时每帧渐进预烘 */
  const dtAtm = clamp(t - _lastAtmT, 0, 0.12);
  const jumped = _atmInited && (Math.abs(p - _lastAtmPos) > 0.6 || dtAtm === 0);
  if (Math.abs(p - _curBiomeIdx) > 0.68 || jumped) {
    _curBiomeIdx = clamp(Math.round(p), 0, MAX_POS);
  }
  setEnvBiome(BIOME_FOR_STATION[_curBiomeIdx], jumped);
  stepEnvBake();

  _cTop.copy(STATIONS[i0].cTop).lerp(STATIONS[i1].cTop, sf);
  _cMid.copy(STATIONS[i0].cMid).lerp(STATIONS[i1].cMid, sf);
  _cBot.copy(STATIONS[i0].cBot).lerp(STATIONS[i1].cBot, sf);
  _cSun.copy(STATIONS[i0].cSun).lerp(STATIONS[i1].cSun, sf);
  _cFog.copy(STATIONS[i0].cFog).lerp(STATIONS[i1].cFog, sf);
  _cAcc.copy(STATIONS[i0].cAccent).lerp(STATIONS[i1].cAccent, sf);
  _cGnd.copy(STATIONS[i0].cGround).lerp(STATIONS[i1].cGround, sf);
  _sunDir.copy(STATIONS[i0].sunDirV).lerp(STATIONS[i1].sunDirV, sf).normalize();
  _moonDir.set(-_sunDir.x * 1.15, clamp(0.32 - _sunDir.y * 0.25, 0.20, 0.42), 0.88).normalize();

  const night = lerp(ea.night, eb.night, sf);
  const fogD = lerp(ea.fogD, eb.fogD, sf) * lerp(la.fogMul, lb.fogMul, sf);

  skyU.uTop.value.copy(_cTop); skyU.uMid.value.copy(_cMid); skyU.uBot.value.copy(_cBot);
  skyU.uSunCol.value.copy(_cSun).multiplyScalar(1 - night * 0.72);
  skyU.uAccent.value.copy(_cAcc);
  skyU.uFog.value.copy(_cFog);
  skyU.uSunDir.value.copy(_sunDir);
  if (skyU.uMoonDir) skyU.uMoonDir.value.copy(_moonDir);
  skyU.uTime.value = t;
  skyU.uGain.value = SKY_GAIN;
  skyU.uNight.value = night;
  skyU.uStars.value = lerp(ea.stars, eb.stars, sf);
  skyU.uClouds.value = lerp(ea.clouds, eb.clouds, sf);
  skyU.uAurora.value = lerp(ea.aurora, eb.aurora, sf);
  skyU.uGold.value = lerp(ea.gold, eb.gold, sf);

  /* 暗夜雾色沉向深邃曜石蓝黑 #030612，保留通透夜空与宝石般建筑对比 */
  scene.fog.color.copy(_cFog).multiplyScalar(lerp(1.0, 0.24, night));
  scene.fog.density = fogD;

  /* 半球环境弹光：地面色取自真实生物群系草地/雪地/熔炉/翠色基色 */
  hemi.color.copy(_cMid).lerp(_cTop, 0.40);
  hemi.groundColor.copy(_cGnd).lerp(_cBot, 0.16).multiplyScalar(lerp(0.68, 0.34, night));
  hemi.intensity = lerp(ea.hemiI, eb.hemiI, sf) * lerp(1.08, 0.88, night);

  const carZ = drive.pos * SEG;
  sunLight.color.copy(_cSun);
  sunLight.intensity = lerp(ea.sunI, eb.sunI, sf) * lerp(1.05, 0.92, night);
  _snapLightTarget(CAR_X, carZ + 2, _sunDir);

  /* 光学强度：默认 mix.light=0.24 恰好映射至 AAA 基准 1.0，拖到 0 可完全关闭 */
  const rawOpt = mix.light;
  const isRestr = typeof restrained !== 'undefined' && restrained;
  const optScale = isRestr
    ? rawOpt * 0.45
    : (rawOpt <= 0.001 ? 0.0 : clamp(0.78 + rawOpt * 0.92, 0.0, 1.7));

  compU.uBloom.value = lerp(la.bloom, lb.bloom, sf) * optScale;
  compU.uStreak.value = lerp(la.streak, lb.streak, sf) * optScale;
  compU.uDirt.value = lerp(la.dirt, lb.dirt, sf) * optScale;
  compU.uNight.value = night;
  compU.uSat.value = lerp(la.sat, lb.sat, sf);
  compU.uContrast.value = lerp(la.con, lb.con, sf);
  compU.uVignette.value = lerp(la.vig, lb.vig, sf);
  compU.uShadowTint.value.copy(_cSh.copy(la.cSh).lerp(lb.cSh, sf));
  compU.uHighlightTint.value.copy(_cHi.copy(la.cHi).lerp(lb.cHi, sf));
  compU.uStreakTint.value.copy(_cSt.copy(la.cSt).lerp(lb.cSt, sf));

  /* 湿地反射按群系动态增强，同时尊重滑块 */
  roadU.uRefl.value = lerp(la.refl, lb.refl, sf) * lerp(0.82, 1.16, clamp(rawOpt, 0, 1));

  /* 远山大气透视与雪线：夜晚压成深邃剪影衬托极光与烟花 */
  const mtnDark = lerp(0.96, 0.36, night);
  for (const [j, mat] of ridgeMats.entries()) {
    mat.uniforms.uSun.value.copy(_sunDir);
    mat.uniforms.uSnow.value = smooth(4.5, 9.4, pos) * (0.24 + j * 0.36);
  }
  ridgeMats[0].uniforms.uLow.value.copy(_cFog).lerp(_cMid, 0.36).multiplyScalar(mtnDark * 0.94);
  ridgeMats[0].uniforms.uHigh.value.copy(_cMid).lerp(_cTop, 0.30).multiplyScalar(mtnDark * 0.72);
  ridgeMats[1].uniforms.uLow.value.copy(_cFog).lerp(_cBot, 0.14).multiplyScalar(mtnDark * 0.98);
  ridgeMats[1].uniforms.uHigh.value.copy(_cFog).lerp(_cMid, 0.44).multiplyScalar(mtnDark * 0.84);
  ridgeMats[2].uniforms.uLow.value.copy(_cFog).lerp(_cBot, 0.18).multiplyScalar(mtnDark * 1.02);
  ridgeMats[2].uniforms.uHigh.value.copy(_cFog).lerp(_cTop, 0.24).multiplyScalar(mtnDark * 0.90);

  /* 路灯、护栏霓虹灯带与地面光池：HDR 高光驱动 AgX 泛光与宽银幕拉丝 */
  orbMat.color.copy(_cTmp.setRGB(1.35, 1.18, 0.92)).lerp(_cAcc, 0.20 + night * 0.38).multiplyScalar(0.55 + night * 1.85);
  railGlowMat.color.copy(_cAcc).lerp(_cTmp.setRGB(1, 1, 1), 0.38).multiplyScalar(0.45 + night * 1.25);
  if (lampPoolMat) lampPoolMat.color.copy(_cTmp.set('#ffba70')).lerp(_cAcc, night * 0.22).multiplyScalar(0.06 + night * 1.05);

  /* 生物群系自适应人眼曝光：跳站/瞬移立刻落位，正常巡航柔顺过渡 */
  const targetExp = lerp(ea.exp, eb.exp, sf) * lerp(la.expMul, lb.expMul, sf) * (0.94 - night * 0.04);
  if (!_atmInited || jumped) _adaptExp = targetExp;
  else _adaptExp = damp(_adaptExp, targetExp, 2.8, dtAtm);
  _atmInited = true;
  _lastAtmT = t;
  _lastAtmPos = p;
  compU.uExposure.value = _adaptExp;

  envState.w[0] = lerp(ea.weather[0], eb.weather[0], sf);
  envState.w[1] = lerp(ea.weather[1], eb.weather[1], sf);
  envState.w[2] = lerp(ea.weather[2], eb.weather[2], sf);
  envState.w[3] = lerp(ea.weather[3], eb.weather[3], sf);
  envState.accent.copy(_cAcc);
  envState.gold.set('#ffd859');
  envState.night = night;
}

function updateStations(carZ, t, dt) {
  const a = clamp(Math.round(carZ / SEG), 0, MAX_POS);
  const b = carZ > a * SEG ? Math.min(MAX_POS, a + 1) : Math.max(0, a - 1);
  const pair = a === b ? [a] : [a, b];
  for (let k = 0; k < 2; k++) {
    const m = monuments[pair[Math.min(k, pair.length - 1)]], l = stationLights[k];
    l.color.copy(m.st.cAccent);
    l.position.set(m.side * (ROAD_HALF + 7), 4.8, m.z + 9);
    l.intensity = (k && a === b ? 0 : 1) * lerp(48, 175, envState.night) * (m.st.isFinale ? 0.25 : 1) * (1 - smooth(20, 56, Math.abs(carZ - m.z)));
  }
  for (const m of monuments) {
    const vis = Math.abs(m.z - carZ) < 235;
    m.root.visible = vis;
    if (vis) for (const fn of m.anim) fn(t, dt);
  }
  if (contribWall) contribWall.group.visible = drive.finale && fwShow.t >= 14.45;
}

function updateEffects(dt, t, carZ, sp) {
  /* 加速时后轮碾过积水扬起细雾与高光水珠，换挡时迸发短促排气火星 */
  const spray = smooth(11, 47, sp), sign = Math.sign(drive.vel);
  if (spray > 0) {
    const count = (spray * 66 + 26) * dt, n = Math.floor(count + Math.random());
    for (const side of [-1, 1]) for (let j = 0; j < n; j++) {
      const u = Math.random(), speed = Math.min(68, sp);
      const z = carZ - sign * (WHEEL_Z + 0.14 + u * speed * dt), x = CAR_X + side * (0.819 + Math.random() * 0.16);
      const mist = 0.028 + spray * 0.048, glint = Math.random() < 0.34;
      const a = glint ? 0.34 : mist;
      spawn(x, 0.06 + u * 0.16, z, side * (0.65 + Math.random() * 1.45), 0.45 + Math.random() * 1.5, -sign * (0.65 + speed * 0.1),
        0.22 + Math.random() * 0.26, glint ? 0.032 + Math.random() * 0.04 : 0.22 + Math.random() * 0.48, a * 0.78, a * 0.92, a, 7, 2.7, 1.21);
    }
  }
  if (drive.vel > 0 && drive.accel > 0 && sp > 20) {
    const prev = sp - drive.accel * SEG * dt;
    if ((prev <= 32 && sp > 32) || (prev <= 53 && sp > 53))
      for (const side of [-1, 1]) for (let j = 0; j < 6; j++)
        spawn(CAR_X + side * 0.42, 0.4, carZ - 2.3, (Math.random() - 0.5) * 0.95, Math.random() * 0.94 - 0.27,
          sp * 0.92 - 5.0 - Math.random() * 3, 0.095 + Math.random() * 0.09, 0.046 + Math.random() * 0.027, 2.1, 0.68, 0.16, 0.72, 0.8, 0.82);
  }
  if (sp > 22 && Math.random() < dt * sp * 0.28) {
    spawn(CAR_X + (Math.random() - 0.5) * 26, 0.3 + Math.random() * 5, carZ + 40 + Math.random() * 45, 0, 0, 0, 3.2, 0.1, 1.2, 1.5, 2.2, 0, 0, 0.6);
  }
  if (drive.finale) {
    if (Math.random() < dt * 5) {
      spawn(CAR_X + (Math.random() - 0.5) * 34, 9 + Math.random() * 10, carZ - 10 + Math.random() * 48, 0, -0.9 - Math.random(), 0,
        5 + Math.random() * 3, 0.08 + Math.random() * 0.075, 2.2, 1.55, 0.48, 0, 0, 0.8);
    }
  }
}
