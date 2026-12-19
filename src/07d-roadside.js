/* =========================================================================
 * 7b. ROADSIDE · Grounded Architectural Props:
 *     Dark-timber cable fences / silk station bunting (Aug–Oct) /
 *     concrete utility poles & catenary wires / titanium NEXT signs /
 *     weathered lane arrows / elongated warm-amber lamp pools
 * ========================================================================= */
const roadExtra = new THREE.Group();
scene.add(roadExtra);

let lampPoolMat = null;
{
  let _rs = 0x51ed2307;
  const rs = () => { _rs ^= _rs << 13; _rs ^= _rs >>> 17; _rs ^= _rs << 5; return ((_rs >>> 0) % 1000003) / 1000003; };
  const GY = -0.16;
  const stDist = z => { const m = ((z % SEG) + SEG) % SEG; return Math.min(m, SEG - m); };
  const _cA2 = new THREE.Color();

  /* 1) Grounded dark-timber & brushed-steel cable fencing outside stations */
  const fencePosts = [], fenceRails = [];
  for (let i = 0; i < MAX_POS; i++) {
    const z0 = i * SEG + 21.5;
    for (const side of [-1, 1]) {
      const fx = side * (ROAD_HALF + 3.25);
      for (let k = 0; k <= 8; k++) fencePosts.push({ x: fx, y: GY, z: z0 + k * 2.0 });
      for (let k = 0; k < 8; k++) {
        fenceRails.push({ x: fx, y: GY + 0.72, z: z0 + k * 2.0 + 1.0 });
        fenceRails.push({ x: fx, y: GY + 0.42, z: z0 + k * 2.0 + 1.0 });
      }
    }
  }
  const fpGeo = new THREE.BoxGeometry(0.10, 0.94, 0.10); fpGeo.translate(0, 0.47, 0);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x3b3632, roughness: 0.85, metalness: 0.08 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x6c7484, roughness: 0.38, metalness: 0.78 });
  const fps = new THREE.InstancedMesh(fpGeo, postMat, fencePosts.length);
  const frs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.032, 0.032, 2.0), cableMat, fenceRails.length);
  fencePosts.forEach((p, i) => setInst(fps, i, p.x, p.y, p.z));
  fenceRails.forEach((r, i) => setInst(frs, i, r.x, r.y, r.z));
  fps.frustumCulled = frs.frustumCulled = false;
  roadExtra.add(fps, frs);

  /* 2) Tasteful silk festival bunting (Aug–Oct chapters only; skip solemn winter/finale!) */
  const flags = [], ropePts = [];
  for (let i = 0; i < Math.min(8, STATIONS.length); i++) {
    const st = STATIONS[i];
    if (st.isFinale) continue;
    const dz = 32;
    const z = i * SEG + dz, sag = 1.15, ax = ROAD_HALF + 2.55;
    for (let k = 0; k < 16; k++) {
      const t0 = k / 16, t1 = (k + 1) / 16;
      ropePts.push(
        -ax + 2 * ax * t0, 5.75 - sag * Math.sin(Math.PI * t0), z,
        -ax + 2 * ax * t1, 5.75 - sag * Math.sin(Math.PI * t1), z
      );
    }
    const pal = [st.accent, '#e8c474', '#d9dde6', '#b84b5a'];
    for (let k = 0; k < 24; k++) {
      const t = (k + 0.5) / 24;
      flags.push({ x: -ax + 2 * ax * t, y: 5.75 - sag * Math.sin(Math.PI * t) - 0.02, z, s: 0.72 + rs() * 0.18, c: pal[k % 4] });
    }
  }
  const flagShape = new THREE.BufferGeometry();
  flagShape.setAttribute('position', new THREE.Float32BufferAttribute([-0.24, 0, 0, 0.24, 0, 0, 0, -0.56, 0], 3));
  const bunting = new THREE.InstancedMesh(flagShape, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.76, side: THREE.DoubleSide }), flags.length);
  flags.forEach((f, i) => {
    setInst(bunting, i, f.x, f.y, f.z, f.s, f.s, f.s);
    bunting.setColorAt(i, _cA2.set(f.c).multiplyScalar(0.82));
  });
  if (bunting.instanceColor) bunting.instanceColor.needsUpdate = true;
  bunting.frustumCulled = false;
  roadExtra.add(bunting);
  const ropeGeo = new THREE.BufferGeometry();
  ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropePts, 3));
  roadExtra.add(new THREE.LineSegments(ropeGeo, new THREE.LineBasicMaterial({ color: 0x161b28, transparent: true, opacity: 0.65 })));

  /* 3) Concrete/galvanized utility poles + catenary wires (outskirts Aug–Nov; clear finale sky!) */
  {
    const px = -(ROAD_HALF + 26.5), zs = [], wire = [];
    for (let z = ROUTE_Z0 + 10; z < 1460; z += 42) zs.push(z);
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.20, 9.4, 8); poleGeo.translate(0, 4.7, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x525763, roughness: 0.78, metalness: 0.22 });
    const armMat = new THREE.MeshStandardMaterial({ color: 0x2d3340, roughness: 0.5, metalness: 0.7 });
    const pm = new THREE.InstancedMesh(poleGeo, mat, zs.length);
    const am = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.12, 0.14), armMat, zs.length);
    zs.forEach((z, i) => {
      setInst(pm, i, px, GY, z, 1, 0.96 + (i % 3) * 0.025, 1);
      setInst(am, i, px, 8.2, z);
    });
    pm.frustumCulled = am.frustumCulled = false;
    roadExtra.add(pm, am);
    for (let i = 0; i < zs.length - 1; i++) {
      for (const ox of [-1.08, 1.08]) for (let k = 0; k < 8; k++) {
        const t0 = k / 8, t1 = (k + 1) / 8;
        wire.push(
          px + ox, 7.98 - 0.88 * Math.sin(Math.PI * t0), lerp(zs[i], zs[i + 1], t0),
          px + ox, 7.98 - 0.88 * Math.sin(Math.PI * t1), lerp(zs[i], zs[i + 1], t1)
        );
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    roadExtra.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x161b26, transparent: true, opacity: 0.58 })));
  }

  /* 4) Double-sided titanium NEXT checkpoint预告 signs (grounded concrete pads) */
  const hdCanvases = STATIONS.map((st, i) => {
    const fin = i === STATIONS.length - 1, next = STATIONS[Math.min(STATIONS.length - 1, i + 1)];
    const acc = fin ? '#ffd859' : next.accent;
    return canvasTex(768, 320, (c, w, h) => {
      rr(c, 8, 8, w - 16, h - 16, 20);
      c.fillStyle = 'rgba(6,10,20,0.95)'; c.fill();
      c.lineWidth = 5; c.strokeStyle = acc; c.shadowColor = acc; c.shadowBlur = 10; c.stroke(); c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,0.03)';
      for (let y = 16; y < h - 16; y += 8) c.fillRect(16, y, w - 32, 2);
      c.fillStyle = acc; c.fillRect(42, 38, w - 84, 4);
      c.textAlign = 'left';
      c.fillStyle = 'rgba(198,216,244,0.88)'; c.font = '700 26px monospace';
      c.fillText(fin ? 'FINISH LINE' : `NEXT CHECKPOINT · STOP ${pad2(i + 2)}`, 46, 86);
      c.textAlign = 'center';
      c.fillStyle = '#ffffff'; c.font = '900 88px monospace'; c.shadowColor = acc; c.shadowBlur = 10;
      c.fillText(fin ? '10,000 ★' : next.shortVer, w / 2 - 16, 184, w * 0.64);
      c.shadowBlur = 0; c.fillStyle = 'rgba(235,243,255,0.94)'; c.font = '700 42px sans-serif';
      c.fillText(fin ? '万星加冕 · 终点就在前方' : next.shortName, w / 2 - 16, 258, w * 0.66);
      c.strokeStyle = acc; c.lineWidth = 8;
      for (let k = 0; k < 2; k++) {
        const ax = w - 102 + k * 26, ay = 172;
        c.beginPath(); c.moveTo(ax, ay - 30); c.lineTo(ax + 24, ay); c.lineTo(ax, ay + 30); c.stroke();
      }
    });
  });
  const backTex = canvasTex(512, 216, (ctx, w, h) => {
    ctx.fillStyle = '#0a101d'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd859'; ctx.lineWidth = 4; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = 'center'; ctx.fillStyle = '#aeb9cc'; ctx.font = 'bold 21px monospace'; ctx.fillText('DSH // ROAD MOVIE', w * 0.5, 58);
    ctx.font = 'bold 62px monospace'; ctx.fillStyle = '#f5d48a'; ctx.fillText('10,000 ★', w * 0.5, 132);
    ctx.fillStyle = '#e5eefb'; ctx.font = '700 22px sans-serif'; ctx.fillText('谢谢每一位同行者', w * 0.5, 178);
  });
  const hdMat = new THREE.MeshStandardMaterial({ color: 0x1a202d, roughness: 0.34, metalness: 0.82, envMapIntensity: 0.9 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x3b414f, roughness: 0.88, metalness: 0.08 });
  const hdPostGeo = new THREE.BoxGeometry(0.18, 4.35, 0.22); hdPostGeo.translate(0, 2.15, 0);
  const hdPadGeo = new THREE.BoxGeometry(0.68, 0.28, 0.68); hdPadGeo.translate(0, -0.02, 0);
  const hdPostMesh = new THREE.InstancedMesh(hdPostGeo, hdMat, STATIONS.length * 2);
  const hdPadMesh = new THREE.InstancedMesh(hdPadGeo, padMat, STATIONS.length * 2);
  const backBoardGeo = new THREE.BoxGeometry(7.7, 3.25, 0.18);
  const frontPlaneGeo = new THREE.PlaneGeometry(7.45, 3.05);
  const westMat = new THREE.MeshBasicMaterial({ map: backTex, color: hdr('#ffffff', 1.05) });

  STATIONS.forEach((st, i) => {
    const side = -(i % 2 === 0 ? -1 : 1);
    const hx = side * (ROAD_HALF + 5.2), hz = i * SEG + 14.5;
    setInst(hdPostMesh, i * 2, hx - 2.65, -0.14, hz);
    setInst(hdPostMesh, i * 2 + 1, hx + 2.65, -0.14, hz);
    setInst(hdPadMesh, i * 2, hx - 2.65, -0.14, hz);
    setInst(hdPadMesh, i * 2 + 1, hx + 2.65, -0.14, hz);
    const back = new THREE.Mesh(backBoardGeo, hdMat);
    back.position.set(hx, 4.15, hz);
    const board = new THREE.Mesh(frontPlaneGeo, new THREE.MeshBasicMaterial({ map: hdCanvases[i], color: hdr('#ffffff', 1.24) }));
    board.position.set(hx, 4.15, hz - 0.11);
    board.rotation.y = Math.PI;
    const west = new THREE.Mesh(frontPlaneGeo, westMat);
    west.position.set(hx, 4.15, hz + 0.11);
    roadExtra.add(back, board, west);
  });
  hdPostMesh.frustumCulled = hdPadMesh.frustumCulled = false;
  roadExtra.add(hdPostMesh, hdPadMesh);

  /* 5) Weathered thermoplastic lane direction arrows */
  const arrowTex = canvasTex(128, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(225,232,244,0.88)';
    c.beginPath();
    c.moveTo(w / 2, 16); c.lineTo(w - 22, 108); c.lineTo(w / 2 + 16, 108);
    c.lineTo(w / 2 + 16, h - 18); c.lineTo(w / 2 - 16, h - 18); c.lineTo(w / 2 - 16, 108);
    c.lineTo(22, 108); c.closePath(); c.fill();
  });
  const arrowGeo = new THREE.PlaneGeometry(1.08, 3.15); arrowGeo.rotateX(-Math.PI / 2);
  const arrowPos = [];
  for (let z = ROUTE_Z0 + 26; z < ROUTE_Z1 - 20; z += 39) {
    if (stDist(z) < 30) continue;
    for (const x of [-5.55, -2.04, 2.04, 5.55]) arrowPos.push({ x, z });
  }
  const arrows = new THREE.InstancedMesh(
    arrowGeo,
    new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0.54, depthWrite: false, color: hdr('#d8e2f0', 0.96) }),
    arrowPos.length
  );
  arrowPos.forEach((a, i) => setInst(arrows, i, a.x, 0.019, a.z, 1, 1, 1, a.x > 0 ? Math.PI : 0));
  arrows.frustumCulled = false;
  arrows.renderOrder = 2;
  roadExtra.add(arrows);

  /* 6) Elongated warm-amber streetlamp pools on wet asphalt */
  {
    const poolTex = canvasTex(128, 128, (c, w, h) => {
      const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,0.92)');
      gr.addColorStop(0.38, 'rgba(255,244,218,0.34)');
      gr.addColorStop(1, 'rgba(255,244,218,0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    lampPoolMat = new THREE.MeshBasicMaterial({
      map: poolTex, color: new THREE.Color(0.2, 0.15, 0.1),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    const poolGeo = new THREE.PlaneGeometry(11.5, 16.5); poolGeo.rotateX(-Math.PI / 2);
    const list = [];
    for (let z = ROUTE_Z0; z < ROUTE_Z1; z += 26) {
      const at = z % SEG === 0 ? z - 14 : z;
      list.push({ x: ROAD_HALF - 1.35, z: at }, { x: -(ROAD_HALF - 1.35), z: at });
    }
    const poolMesh = new THREE.InstancedMesh(poolGeo, lampPoolMat, list.length);
    list.forEach((p, i) => setInst(poolMesh, i, p.x, 0.042, p.z));
    poolMesh.frustumCulled = false;
    poolMesh.renderOrder = 3;
    roadExtra.add(poolMesh);
  }
}
