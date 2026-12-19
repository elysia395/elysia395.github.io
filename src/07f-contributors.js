/* =========================================================================
 * 7f. CONTRIBUTORS WALL · 终点站弧形半透明全息名人堂（高悬于拱门后上方）
 *     不遮挡小红车、终点线、拱门通道与烟花；保留 contribWall.board 点击射线契约。
 * ========================================================================= */
let contribWall = null;
{
  const W_C = 2560, H_C = 468;
  const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const wallZ = MAX_POS * SEG + 26.5;
  const ARC_R = 26.0, ARC_ANGLE = 1.04, RIBBON_H = 4.6, RIBBON_Y = 9.25;
  const mkRibbonGeo = (segX = 40, segY = 1) => {
    const pos = [], nrm = [], uv = [], idx = [];
    for (let j = 0; j <= segY; j++) {
      const v = j / segY, y = (v - 0.5) * RIBBON_H;
      for (let i = 0; i <= segX; i++) {
        const u = i / segX, ang = (u - 0.5) * ARC_ANGLE;
        // u=0 -> +X（屏幕左侧），u=1 -> -X（屏幕右侧）；两端轻微朝镜头弯回，法线指向 -Z。
        const x = -Math.sin(ang) * ARC_R;
        const z = (Math.cos(ang) - 1) * ARC_R;
        pos.push(x, y, z);
        nrm.push(Math.sin(ang), 0, -Math.cos(ang));
        uv.push(u, v);
      }
    }
    const stride = segX + 1;
    for (let j = 0; j < segY; j++) {
      for (let i = 0; i < segX; i++) {
        const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  };
  const arcPoint = (u, yOffset = 0, zPush = 0) => {
    const ang = (u - 0.5) * ARC_ANGLE;
    return new THREE.Vector3(
      -Math.sin(ang) * (ARC_R - zPush),
      RIBBON_Y + yOffset,
      (Math.cos(ang) - 1) * ARC_R - zPush * Math.cos(ang)
    );
  };

  Promise.all(CONTRIBUTORS.map(c => loadImg(c.a))).then(imgs => {
    const ringCols = ['#ffd859', '#67d4ff', '#ff9fc4', '#6ee7b7'];
    const n = CONTRIBUTORS.length;
    const rows = 2, cols = Math.ceil(n / rows);
    const padX = 86, headerH = 96, botPad = 24;
    const colW = (W_C - padX * 2) / cols;
    const rowH = (H_C - headerH - botPad) / rows;
    const radPx = Math.min(colW, rowH) * 0.39;
    const avatars = [];

    const tex = canvasTex(W_C, H_C, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      // 极轻的半透明玻璃星雾底衬，两端柔和羽化，让夜空和烟花自然透出
      const bg = c.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0.0, 'rgba(8, 16, 40, 0.00)');
      bg.addColorStop(0.07, 'rgba(10, 20, 48, 0.36)');
      bg.addColorStop(0.50, 'rgba(12, 24, 58, 0.44)');
      bg.addColorStop(0.93, 'rgba(10, 20, 48, 0.36)');
      bg.addColorStop(1.0, 'rgba(8, 16, 40, 0.00)');
      c.fillStyle = bg;
      c.fillRect(0, 12, w, h - 24);

      // 顶部标题行
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillStyle = '#ffe9b0';
      c.shadowColor = '#ffd859'; c.shadowBlur = 10;
      c.font = '800 44px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText('万星同行', padX, 50);
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(182, 218, 255, 0.90)';
      c.font = '700 24px monospace';
      c.fillText(`HALL OF FAME  ·  ${n} CONTRIBUTORS`, padX + 220, 52);
      c.textAlign = 'right';
      c.fillStyle = '#ffd859';
      c.font = '800 30px monospace';
      c.fillText('★ 10,000', w - padX, 50);

      // 极细渐变金线
      const lineGrad = c.createLinearGradient(padX, 0, w - padX, 0);
      lineGrad.addColorStop(0, 'rgba(255,216,89,0)');
      lineGrad.addColorStop(0.15, 'rgba(255,216,89,0.68)');
      lineGrad.addColorStop(0.85, 'rgba(255,216,89,0.68)');
      lineGrad.addColorStop(1, 'rgba(255,216,89,0)');
      c.fillStyle = lineGrad;
      c.fillRect(padX, 82, w - padX * 2, 2);

      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols), col = i % cols;
        const rowCount = Math.min(cols, n - r * cols);
        const off = padX + (w - padX * 2 - rowCount * colW) / 2;
        const cx = off + col * colW + colW / 2;
        const cy = headerH + r * rowH + rowH / 2;
        const ring = ringCols[i % ringCols.length];
        const u = cx / w, v = 1 - cy / h;
        const p3 = arcPoint(u, (v - 0.5) * RIBBON_H, 0.04);
        avatars.push({ index: i, name: CONTRIBUTORS[i].n, contributor: CONTRIBUTORS[i], u, v, pos: p3, color: ring });

        c.save();
        c.beginPath(); c.arc(cx, cy, radPx + 4, 0, Math.PI * 2);
        c.fillStyle = ring; c.shadowColor = ring; c.shadowBlur = 12; c.fill(); c.shadowBlur = 0;
        c.beginPath(); c.arc(cx, cy, radPx, 0, Math.PI * 2); c.closePath(); c.clip();
        c.fillStyle = '#14203e'; c.fillRect(cx - radPx, cy - radPx, radPx * 2, radPx * 2);
        const im = imgs[i];
        if (im) c.drawImage(im, cx - radPx, cy - radPx, radPx * 2, radPx * 2);
        else {
          c.fillStyle = '#ffffff'; c.font = `800 ${Math.round(radPx)}px sans-serif`; c.textAlign = 'center';
          c.fillText(String(CONTRIBUTORS[i].n || '?')[0].toUpperCase(), cx, cy + 2);
        }
        c.restore();
      }
    });

    const group = new THREE.Group();
    group.position.set(0, -10.5, wallZ);
    group.visible = false;

    const board = new THREE.Mesh(
      mkRibbonGeo(40, 1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false, color: hdr('#ffffff', 0.92) })
    );
    board.position.set(0, RIBBON_Y, 0);
    board.renderOrder = 5;
    board.userData = { contributors: avatars, hallOfFame: true };

    // 上下纤细弧形香槟金全息光导轨（不阻挡视野、无落地支柱）
    const railPtsTop = Array.from({ length: 33 }, (_, i) => arcPoint(i / 32, RIBBON_H / 2 + 0.04, 0.02));
    const railPtsBot = Array.from({ length: 33 }, (_, i) => arcPoint(i / 32, -RIBBON_H / 2 - 0.04, 0.02));
    const railMat = new THREE.MeshBasicMaterial({ color: hdr('#ffd859', 1.45), transparent: true, opacity: 0.72, depthWrite: false });
    const railTop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsTop), 64, 0.032, 6, false), railMat);
    const railBot = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsBot), 64, 0.032, 6, false), railMat);
    railTop.renderOrder = railBot.renderOrder = 5;

    // 单 draw call 实例化金属发光徽章外环，增加 3D 层次
    const worldRad = (radPx / H_C) * RIBBON_H + 0.03;
    const bezels = new THREE.InstancedMesh(
      new THREE.TorusGeometry(worldRad, 0.026, 6, 22),
      new THREE.MeshBasicMaterial({ color: hdr('#ffffff', 1.25), transparent: true, opacity: 0.85, depthWrite: false }),
      avatars.length
    );
    const tmpCol = new THREE.Color();
    avatars.forEach((av, i) => {
      const ang = (av.u - 0.5) * ARC_ANGLE;
      _m4.compose(av.pos, _q.setFromEuler(_e.set(0, -ang, 0)), _s3.set(1, 1, 1));
      bezels.setMatrixAt(i, _m4);
      bezels.setColorAt(i, tmpCol.set(av.color));
    });
    bezels.frustumCulled = false; bezels.renderOrder = 6;
    if (bezels.instanceColor) bezels.instanceColor.needsUpdate = true;

    group.add(railTop, railBot, board, bezels);
    scene.add(group);

    // 保留 { group, z, board, imgs } 契约兼容 13-ui.js 射线点击与 06-particles/09-atmosphere
    const pickContributor = uv => {
      if (!uv) return null;
      let best = null, bd = 1e9;
      for (const av of avatars) {
        const d = Math.hypot(av.u - uv.x, (av.v - uv.y) * (H_C / W_C));
        if (d < bd) { bd = d; best = av; }
      }
      return best;
    };
    contribWall = { group, z: wallZ, board, imgs, avatars, pickContributor };
  });
}
