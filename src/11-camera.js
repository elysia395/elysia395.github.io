/* =========================================================================
 * 11. CAMERA · 开场环绕 / 追车 / 到站侧拍 / 终章仰拍（可拖拽环视）
 * ========================================================================= */
/* 分镜导演：所有机位都定义在「以小红车为原点」的相对坐标里（x / y 为世界坐标，z 相对车身），
 * 每个镜头有起止两组 位置 / 注视点 / 焦距，按镜头时长做推轨或升降；切镜时触发快门闪切与场记牌。 */
const LM_FOCUS = { garage: 3.6, crystal: 6.6, mascot: 6.8, equalizer: 4.8, forge: 5.0, tower: 7.0, carousel: 5.4, bridge: 6.4, trophy: 6.2, harbor: 7.0, prism: 5.4, arch10k: 13.5 };
const cam = {
  pos: new THREE.Vector3(CAR_X + 6, 1.55, -6), look: new THREE.Vector3(CAR_X, 0.95, 0.5), fov: 40,
  phi: 2.45, uPhi: 0, uH: 0, lag: 0, dragT: 0, key: '', keyT: 0, snapNext: false, prevSoft: true
};
const director = { stationT: 0, stationIdx: -1, finaleT: -1 };
let zen = false, cutFlash = 0, slateTimer = 0;
const shotOut = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 44, rate: 2, cam: 'A', name: 'CHASE', soft: false };
const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _l0 = new THREE.Vector3(), _l1 = new THREE.Vector3(), _sv = new THREE.Vector3();
const ease = u => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
function dolly(u, p0, p1, l0, l1, f0, f1) {
  const e = ease(u);
  shotOut.p.lerpVectors(p0, p1, e); shotOut.l.lerpVectors(l0, l1, e); shotOut.fov = lerp(f0, f1, e);
}
const lensMM = fov => Math.round(36 / (2 * CINE_ASPECT * Math.tan(THREE.MathUtils.degToRad(fov) / 2))) + 'MM';
const STATION_SEQ_CRUISE = [['establish', 2.1], ['hero', 2.0], ['pair', 99]];
const STATION_SEQ_PARK = [['establish', 4.5], ['hero', 4.5], ['detail', 4.5], ['pair', 4.5]];
const CRUISE_INSERTS = ['lowside', 'drone', 'lead', 'wheel', 'sidetrack', 'rearlow'];

const heroFrames=[
  [4.65,12.8,2.55], [7.86,18.1,4.08], [7.68,16.9,4.1],
  [6.12,16.95,5.33], [6.53,15.9,4.65], [8.87,20.86,3.8],
  [7.28,19.88,3.46], [7.63,21.57,5.62], [6.88,18.18,3.18],
  [7.38,18.38,3.83], [6.65,17.21,4.38]
];
function stationShot(key, idx, u, t) {
  const m = monuments[idx], fin = !!m.st.isFinale, s = m.side, sc = fin ? 1 : 1.22;
  const F = LM_FOCUS[m.st.landmark] * sc;
  const Mx = fin ? 0 : s * (ROAD_HALF + 9.6), Mz = fin ? 16 : 8;
  shotOut.rate = 2.6; shotOut.soft = false;
  switch (key) {
    case 'establish':   // 建立镜头：车在近景一侧三分线，地标在另一侧
      _l0.set(lerp(CAR_X, Mx, 0.55), F * 0.45, lerp(0, Mz, 0.55));
      _l1.copy(_l0).add(_sv.set(0, F * 0.06, 0));
      dolly(u, _p0.set(CAR_X - s * 7.6, 2.1, -13.2), _p1.set(CAR_X - s * 6.2, 2.9, -10.6), _l0, _l1, 48, 45);
      shotOut.cam = 'A'; shotOut.name = 'ESTABLISH'; break;
    case 'hero':        // 英雄仰拍：贴地低机位推近地标
      {
        const [focus,distance,offset]=heroFrames[idx]||[F,15,4];
        const bias=idx===9?-2.74:idx===7?-.53:idx===4?-1.03:0;
        _l0.set(Mx+bias,focus-.23,Mz);_l1.set(Mx+bias,focus+.11,Mz);
        dolly(u,_p0.set(Mx-s*(offset+.9),idx===6?6.63:1.38,Mz-distance),_p1.set(Mx-s*(offset-.87),idx===6?9.68:1.69,Mz-distance+1.86),_l0,_l1,49,46.6);
      }
      shotOut.cam = 'B'; shotOut.name = 'HERO · LOW ANGLE'; break;
    case 'detail':      // 细节特写：长焦横移扫过地标上半部
      _l0.set(Mx + s * 0.8, F * 0.82, Mz); _l1.set(Mx - s * 0.4, F * 0.92, Mz);
      dolly(u, _p0.set(Mx + s * 3.2, F * 0.9, Mz - 14.5), _p1.set(Mx + s * 0.6, F * 1.0, Mz - 13.8), _l0, _l1, 30, 27);
      shotOut.cam = 'C'; shotOut.name = 'DETAIL · TRUCK'; break;
    case 'pair': {      // 人车同框：越过车身回望地标
      const dx = CAR_X - Mx, dz = 0 - Mz, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl;
      _l0.set(lerp(CAR_X, Mx, 0.32), F*.122+.76, lerp(0,Mz,.32)); _l1.copy(_l0);
      dolly(u, _p0.set(CAR_X+ux*7.2+uz*2.15,1.315,uz*7.2-ux*2.15), _p1.set(CAR_X+ux*6.32+uz*1.13,.96,uz*6.32-ux*1.13), _l0,_l1,idx===5?44:41,idx===5?43:39);
      shotOut.cam = 'A'; shotOut.name = 'TWO SHOT'; break;
    }
  }
}

function finaleShot(key, u, t) {
  shotOut.soft = false;
  switch (key) {
    case 'f-crane':     // 摇臂：从车尾低掠后拉抬升，为拱门顶端徽章与烟花留足天空余量
      dolly(u, _p0.set(CAR_X - 2.9, 0.85, -7.8), _p1.set(CAR_X - 1.2, 4.6, -24.5), _l0.set(CAR_X, 1.12, 3.5), _l1.set(0, 12.6, 16.0), 48, 61);
      shotOut.rate = 2.9; shotOut.cam = 'A'; shotOut.name = 'CRANE UP'; break;
    case 'f-wide':      // 大全景：小红车、终点线、万星拱门、冠顶徽章、高悬名人堂与满天烟花同框
      dolly(u, _p0.set(-2.2, 2.15, -24.0), _p1.set(1.2, 2.35, -21.8), _l0.set(0, 11.4, 13.5), _l1.set(0, 10.8, 14.0), 60, 59);
      {
        // 巨幅 icon 烟花绽放期间：镜头缓慢后拉并抬高，完整框住 4 倍大的 icon 图案
        const inIcon = smooth(4.72, 5.38, fwShow.t) * (1 - smooth(9.35, 10.25, fwShow.t));
        if (inIcon > 0.001) {
          shotOut.p.lerp(_p0.set(-1.4, 3.2, -46), inIcon);
          shotOut.l.lerp(_l0.set(0, 126, 132), inIcon);
          shotOut.fov = lerp(shotOut.fov, 62, inIcon);
        }
      }
      shotOut.rate = 2.4; shotOut.cam = 'D'; shotOut.name = 'WIDE · FIREWORKS'; break;
    case 'f-photo':     // 合影构图：无遮挡框住跑车、金拱门、冠顶徽章、名人堂与礼花
      dolly(u, _p0.set(-0.9, 2.4, -22.2), _p1.set(0.4, 2.25, -18.5), _l0.set(0, 8.6, 14.0), _l1.set(0, 7.6, 14.5), 53, 49);
      shotOut.rate = 2.12; shotOut.soft = true; shotOut.cam = 'C'; shotOut.name = 'GROUP PHOTO'; break;
    case 'f-orbit': {   // 环绕：慢速优雅摆动，留给观众自由环视
      const phi = Math.sin(t * 0.19) * 0.21 - 0.10;
      shotOut.p.set(CAR_X * 0.5 + Math.sin(phi) * 18.8, 2.42, -Math.cos(phi) * 18.8);
      shotOut.l.set(0, 7.8, 14.5); shotOut.fov = 54;
      shotOut.rate = 0.85; shotOut.soft = true; shotOut.cam = 'A'; shotOut.name = 'ORBIT'; break;
    }
    case 'f-manifesto': // 宣言：机位缓缓升起，镜头抬向星河
      dolly(u, _p0.set(CAR_X - 0.5, 2.2, -8), _p1.set(CAR_X - 2.5, 6.5, -24), _l0.set(0, 12, 26), _l1.set(0, 46, 120), 52, 64);
      shotOut.rate = 0.9; shotOut.soft = true; shotOut.cam = 'S'; shotOut.name = 'MANIFESTO · TILT UP'; break;
  }
}

function cruiseShot(key, u, t, sp) {
  shotOut.soft = false; shotOut.rate = 6;
  switch (key) {
    case 'chase': {
      // 低趴宽幅后 3/4 追车机位：兼顾宽体气动、OLED 尾灯条、湿地倒影与前方门架/地标
      const spNorm = smooth(0, 72, sp);
      const dist = 7.45 + sp * 0.015;
      const lat = (1 - festival) * (1.08 + Math.sin(t * 0.16) * 0.18);
      shotOut.p.set(CAR_X + lat, 1.66 + festival * 0.44 + spNorm * 0.08, -dist + cam.lag);
      shotOut.l.set(CAR_X * 0.44 - lat * 0.18, 1.32 + festival * 1.18, 12.2 + spNorm * 3.0);
      shotOut.fov = 46 + Math.min(13, sp * 0.15) + festival * 3.6;
      shotOut.rate = 2.6; shotOut.soft = true; shotOut.cam = 'A'; shotOut.name = 'CHASE'; break;
    }
    case 'lowside':
      dolly(u, _p0.set(CAR_X - 3.6, 0.42, 1.2), _p1.set(CAR_X - 3.3, 0.46, -0.8), _l0.set(CAR_X, 0.62, 1.4), _l1.set(CAR_X, 0.66, 0.6), 36, 34);
      shotOut.cam = 'B'; shotOut.name = 'LOW TRACK'; break;
    case 'drone':
      dolly(u, _p0.set(CAR_X - 5, 15, -18), _p1.set(CAR_X - 3, 17.5, -11), _l0.set(CAR_X, 0, 18), _l1.set(CAR_X, 0, 24), 52, 50);
      shotOut.cam = 'D'; shotOut.name = 'AERIAL'; break;
    case 'lead':
      dolly(u, _p0.set(CAR_X + 1.4, 1.0, 9.8), _p1.set(CAR_X + 0.7, 1.15, 7.6), _l0.set(CAR_X, 0.75, 0), _l1.set(CAR_X, 0.8, 0), 38, 36);
      shotOut.cam = 'C'; shotOut.name = 'FRONT LEAD'; break;
    case 'wheel':
      dolly(u, _p0.set(CAR_X + 1.95, 0.36, 3.6), _p1.set(CAR_X + 1.85, 0.4, 3.0), _l0.set(CAR_X + 0.9, 0.36, 1.3), _l1.set(CAR_X + 0.9, 0.38, 1.0), 30, 28);
      shotOut.cam = 'B'; shotOut.name = 'WHEEL MACRO'; break;
    case 'sidetrack':
      dolly(u, _p0.set(CAR_X + 6.5, 1.5, 2.0), _p1.set(CAR_X + 6.2, 1.7, -1.2), _l0.set(CAR_X, 0.85, 0.6), _l1.set(CAR_X, 0.9, -0.2), 34, 32);
      shotOut.cam = 'C'; shotOut.name = 'SIDE TRACK'; break;
    case 'rearlow':
      dolly(u, _p0.set(CAR_X - 0.9, 0.48, -5.6), _p1.set(CAR_X - 0.6, 0.55, -4.6), _l0.set(CAR_X, 0.8, 4), _l1.set(CAR_X, 0.85, 6), 40, 38);
      shotOut.cam = 'B'; shotOut.name = 'REAR LOW'; break;
  }
}

function showSlate() {
  if (!drive.started) return;
  el.shotCam.textContent = 'CAM ' + shotOut.cam;
  el.shotLens.textContent = lensMM(shotOut.fov);
  el.shotName.textContent = shotOut.name;
  el.shotTag.classList.add('show');
  slateTimer = 2.4;
}

function updateCamera(dt, t) {
  const sp = Math.abs(drive.vel) * SEG;
  const atStation = Math.abs(drive.pos - Math.round(drive.pos)) < 0.02 && Math.abs(drive.vel) < 0.01;
  cam.lag = damp(cam.lag, -sp * 0.035, 3, dt);
  let key, u = 0;
  if (!drive.started) {
    // 实时 3D 冷开场英雄机位：低趴后 3/4 视角前瞻湿地大道与远方车库/暮光地平线，上方留白承接标题
    cam.phi += dt * 0.19;
    const sweep = 0.50 + Math.sin(cam.phi - 2.45) * 0.24;
    const rad = 7.9;
    shotOut.p.set(CAR_X + Math.sin(sweep) * rad, 1.38 + Math.sin(cam.phi * 0.6) * 0.08, -Math.cos(sweep) * rad);
    shotOut.l.set(CAR_X - 0.65, 2.30, 11.5); shotOut.fov = 43; shotOut.rate = 0; shotOut.soft = true;
    shotOut.cam = 'A'; shotOut.name = 'OPENING';
    key = 'opening';
  } else if (drive.finale) {
    if (director.finaleT < 0) director.finaleT = 0;
    director.finaleT += dt;
    const ft = director.finaleT;
    if (mf.on) { key = 'f-manifesto'; u = mf.t / MF_TOTAL; }
    else if(ft<3.65){key='f-crane';u=ft/3.65}
    else if(ft<14.74){key='f-wide';u=(ft-3.65)/11.09}
    else if(ft<22.4){key='f-photo';u=(ft-14.74)/7.66}
    else key = 'f-orbit';
    finaleShot(key, u, t);
  } else if(freeDrive()){
    key=pilot.rear?'manual-back':'manual-'+settings.view;
    manualCamera(dt,sp,t);
  } else if (atStation && drive.pos>=-.02) {
    const idx = Math.round(drive.pos);
    if (director.stationIdx !== idx) { director.stationIdx = idx; director.stationT = 0; }
    director.stationT += dt;
    const seq = drive.cruise ? STATION_SEQ_CRUISE : STATION_SEQ_PARK;
    const total = seq.reduce((a, s) => a + Math.min(s[1], 50), 0);
    let st = drive.cruise ? director.stationT : director.stationT % total, k = 0;
    while (k < seq.length - 1 && st > seq[k][1]) { st -= seq[k][1]; k++; }
    key = seq[k][0] + '@' + idx; u = st / Math.min(seq[k][1], 4.5);
    stationShot(seq[k][0], idx, u, t);
  } else {
    director.stationIdx = -1;
    const seg = Math.floor(drive.pos), f = drive.pos - seg;
    // 自动巡航时，每段路中段插一个特殊机位；手动驾驶始终保持追车
    if (drive.cruise && drive.target !== null && seg >= 0 && f>.17 && f<.496 && sp>4 && sp<72 && drive.vel>0) {
      key = CRUISE_INSERTS[seg % CRUISE_INSERTS.length];
      u=(f-.17)/.326;
    } else key = 'chase';
    cruiseShot(key, u, t, sp);
  }

  if (key !== cam.key) {
    const wasOpening = cam.key === 'opening';
    const hardCut = !shotOut.soft || !cam.prevSoft || wasOpening || cam.snapNext;
    cam.key = key; cam.keyT = 0;
    if (hardCut) {
      cam.pos.copy(shotOut.p); cam.look.copy(shotOut.l); cam.fov = shotOut.fov;
      if (!cam.snapNext && !wasOpening) { cutFlash = .73; cutSound(); compU.uCutCol.value.copy(envState.accent); }
      cam.snapNext = false;
      showSlate();
    }
  }
  cam.keyT += dt;
  cam.prevSoft = shotOut.soft;
  if (shotOut.rate <= 0) { cam.pos.copy(shotOut.p); cam.look.copy(shotOut.l); }
  else {
    const r = shotOut.rate;
    cam.pos.x = damp(cam.pos.x, shotOut.p.x, r, dt); cam.pos.y = damp(cam.pos.y, shotOut.p.y, r, dt); cam.pos.z = damp(cam.pos.z, shotOut.p.z, r, dt);
    cam.look.x = damp(cam.look.x, shotOut.l.x, r, dt); cam.look.y = damp(cam.look.y, shotOut.l.y, r, dt); cam.look.z = damp(cam.look.z, shotOut.l.z, r, dt);
  }
  cam.fov = damp(cam.fov, shotOut.fov, 2.2, dt);
  updateOrbit(dt,sp,key);
  // 用户拖拽：围绕注视点做水平环绕 + 垂直升降
  const hood=freeDrive()&&settings.view===2&&!pilot.rear;
  const orbitCar=(freeDrive()&&!hood||key==='chase')?smooth(0,.35,Math.abs(cam.uPhi)):0;
  const pivotX=lerp(cam.look.x,CAR_X,orbitCar), pivotY=lerp(cam.look.y,.78,orbitCar), pivotZ=lerp(cam.look.z,0,orbitCar);
  _sv.set(cam.pos.x-pivotX,cam.pos.y-pivotY,cam.pos.z-pivotZ);
  const cs = Math.cos(cam.uPhi), sn = Math.sin(cam.uPhi);
  const rx = _sv.x * cs - _sv.z * sn, rz = _sv.x * sn + _sv.z * cs;
  const carZ = drive.pos * SEG;
  // 有机路面微震（多频非谐叠加，驻车平稳、高速质感鲜明）
  const spFactor = smooth(14, 70, sp);
  const shake = key === 'chase' ? spFactor : spFactor * 0.42;
  const shX = (Math.sin(t * 11.7) * 0.6 + Math.sin(t * 23.3 + 1.4) * 0.4) * 0.015 * shake;
  const shY = (Math.sin(t * 16.9 + 0.5) * 0.55 + Math.cos(t * 31.1 + 2.1) * 0.45) * 0.013 * shake;
  camera.position.set(
    pivotX + rx + shX,
    Math.max(0.32, pivotY + _sv.y + cam.uH + shY),
    carZ + pivotZ + rz
  );
  if(camShake>.001) {
    camera.position.x+=Math.sin(t*67)*.14*camShake;
    camera.position.y+=Math.sin(t*53+1.2)*.115*camShake;
    camShake=Math.max(0,camShake-dt*2.3);
  }
  if(hood){
    const yaw=clamp(cam.uPhi,-1.52,1.52);
    camera.position.set(cam.pos.x,cam.pos.y,carZ+cam.pos.z);
    camera.lookAt(cam.pos.x+(cam.look.x-cam.pos.x)*Math.cos(yaw)-(cam.look.z-cam.pos.z)*Math.sin(yaw),
      cam.look.y-cam.uH*1.6,carZ+cam.pos.z+(cam.look.x-cam.pos.x)*Math.sin(yaw)+(cam.look.z-cam.pos.z)*Math.cos(yaw));
  }else camera.lookAt(pivotX,pivotY,carZ+pivotZ);
  if(freeDrive()&&!restrained)camera.rotateZ(-pilot.roll*.18);
  camera.fov=cam.fov+pilot.zoom+clamp((2.21-W/H)*24,0,16);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  sky.position.copy(camera.position);

  cutFlash = Math.max(0, cutFlash - dt * 3.0);
  compU.uCut.value=cutFlash*cutFlash*mix.light*.52;
  if (slateTimer > 0 && (slateTimer -= dt) <= 0) el.shotTag.classList.remove('show');
}

