  /* PROLOGUE · M1 车库：波纹钢车库 + 双屏终端 + 爱迪生串灯 + 13 块浮空玻璃代码板 */
  garage(g, acc, anim, st) {
    const m = neon(acc, 2.2);
    // 湿润混凝土前坪 + 接地软阴影
    g.add(contactShadow(7.2, 0.66));
    g.add(box(10.6, 0.34, 7.6, concreteMat, 0, 0.17, 0.5));
    const wetApron = new THREE.Mesh(
      new THREE.PlaneGeometry(9.8, 3.2),
      new THREE.MeshPhysicalMaterial({
        color: 0x10141e, roughness: 0.16, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.08,
        envMapIntensity: 1.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
      })
    );
    wetApron.rotation.x = -Math.PI / 2; wetApron.position.set(0, 0.348, 2.4);
    g.add(wetApron);
    // 门槛警示线
    g.add(box(7.8, 0.02, 0.18, neon('#ffb86b', 1.4), 0, 0.345, 0.85));

    // 波纹钢板材质（侧墙/后墙/屋面）
    const corrTex = canvasTex(256, 256, (c, w, h) => {
      for (let x = 0; x < w; x += 16) {
        const gr = c.createLinearGradient(x, 0, x + 16, 0);
        gr.addColorStop(0, '#141926'); gr.addColorStop(0.35, '#2b3348');
        gr.addColorStop(0.65, '#1d2436'); gr.addColorStop(1, '#0e131e');
        c.fillStyle = gr; c.fillRect(x, 0, 16, h);
      }
      c.fillStyle = 'rgba(255,220,180,0.03)';
      for (let y = 0; y < h; y += 36) c.fillRect(0, y, w, 2);
    });
    corrTex.wrapS = corrTex.wrapT = THREE.RepeatWrapping; corrTex.repeat.set(2.5, 1.5);
    const corrMat = new THREE.MeshStandardMaterial({ map: corrTex, roughness: 0.44, metalness: 0.78, envMapIntensity: 1.15 });
    const warmInteriorMat = new THREE.MeshStandardMaterial({
      color: 0x261d18, roughness: 0.75, metalness: 0.25, emissive: 0xffa04a, emissiveIntensity: 0.18
    });

    // 重型工字钢框架立柱 + 横梁
    for (const sx of [-3.9, 3.9]) {
      g.add(box(0.38, 5.4, 0.42, anodized, sx, 3.04, 0.65));
      g.add(box(0.38, 5.4, 0.42, anodized, sx, 3.04, -3.1));
      g.add(box(0.26, 5.2, 3.7, corrMat, sx * 1.03, 2.94, -1.22));
      // 侧边窄高磨砂灯条
      g.add(box(0.05, 4.4, 0.08, neon('#ffd29a', 1.5), sx - Math.sign(sx) * 0.21, 2.8, 0.65));
    }
    // 后墙（内壁暖光反射 + 外部波纹钢）
    g.add(box(8.1, 5.4, 0.28, corrMat, 0, 3.04, -3.18));
    g.add(box(7.6, 4.9, 0.06, warmInteriorMat, 0, 2.82, -2.98));

    // 人字坡钢梁屋顶 + 悬挑檐口 + 内部钢桁架
    for (const s of [-1, 1]) {
      const roof = box(4.75, 0.2, 4.6, corrMat, s * 1.98, 6.26, -1.2); roof.rotation.z = -s * 0.46;
      const soffit = box(4.5, 0.05, 4.3, warmInteriorMat, s * 1.92, 6.14, -1.2); soffit.rotation.z = -s * 0.46;
      const fascia = box(4.75, 0.24, 0.26, m, s * 1.98, 6.22, 1.02); fascia.rotation.z = -s * 0.46;
      const eaveLed = box(4.6, 0.05, 0.06, neon('#ffe1a8', 2.6), s * 1.94, 6.06, 0.94); eaveLed.rotation.z = -s * 0.46;
      g.add(roof, soffit, fascia, eaveLed);
    }
    // 山墙三角形填充 + 钢梁脊
    const gableSh = new THREE.Shape();
    gableSh.moveTo(-4.0, 0); gableSh.lineTo(4.0, 0); gableSh.lineTo(0, 1.86); gableSh.closePath();
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gableSh, { depth: 0.24, bevelEnabled: false }), corrMat);
    gable.position.set(0, 5.45, -3.28);
    g.add(gable, box(0.24, 0.26, 4.7, anodized, 0, 7.22, -1.2));
    // 门楣钢梁 + 半卷起的金属卷帘门（露出内部暖光工作区）
    g.add(box(7.8, 0.42, 0.46, anodized, 0, 5.42, 0.62));
    const doorTex = canvasTex(256, 256, (c, w, h) => {
      for (let y = 0; y < h; y += 20) {
        const gr = c.createLinearGradient(0, y, 0, y + 20);
        gr.addColorStop(0, '#3a4254'); gr.addColorStop(0.5, '#202636'); gr.addColorStop(1, '#10141e');
        c.fillStyle = gr; c.fillRect(0, y, w, 19);
      }
      c.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 24; i++) c.fillRect((i * 47) % w, 0, 2, h);
    });
    const rollDoor = new THREE.Mesh(
      new THREE.BoxGeometry(7.35, 1.05, 0.14),
      new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.42, metalness: 0.82 })
    );
    rollDoor.position.set(0, 4.78, 0.56);
    const rollCoil = cyl(0.32, 0.32, 7.36, 16, brushedSteel, 0, 4.92, 0.34); rollCoil.rotation.z = Math.PI / 2;
    g.add(rollDoor, rollCoil);

    // 侧墙水平钢梁加强肋（增加工业立体层次）
    for (const sx of [-3.9, 3.9]) {
      for (const ry of [1.85, 3.65]) {
        g.add(box(0.12, 0.14, 3.85, anodized, sx + Math.sign(sx) * 0.24, ry, -1.22));
      }
      g.add(cyl(0.085, 0.085, 0.85, 10, neon('#ffb84d', 1.4), sx * 1.06, 0.76, 1.1));
    }
    // 室内暖光主墙板：`</>` + `13 FILES · 0 TESTS` + 小 icon 徽章
    const board = box(4.95, 2.4, 0.12, obsidian, 0, 3.65, -2.84);
    const code = glowText('</>', '#ff6472', 3.7, 1.72, 'monospace'); code.position.set(0, 3.88, -2.73);
    const files = glowText('13 FILES · 0 TESTS · v0.1', '#fff0cf', 4.65, 0.48, 'monospace'); files.position.set(0, 2.84, -2.73);
    const iconBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.76),
      new THREE.MeshBasicMaterial({ map: extraTex('icon.webp', { accent: acc }), transparent: true, depthWrite: false })
    );
    iconBadge.position.set(-3.0, 4.28, -2.8);
    g.add(board, code, files, iconBadge);

    // 双屏开发者工作台（胡桃木桌 + 双曲面终端屏 + 键盘微光 + 黄铜台灯）
    const bench = new THREE.Group(); bench.position.set(-1.75, 0.34, -1.65);
    bench.add(box(3.15, 0.1, 1.15, woodMat, 0, 0.96, 0));
    bench.add(box(2.95, 0.05, 0.9, anodized, 0, 0.32, 0));
    for (const lx of [-1.45, 1.45]) for (const lz of [-0.46, 0.46]) bench.add(box(0.08, 0.96, 0.08, anodized, lx, 0.48, lz));
    const termTex = canvasTex(512, 288, (c, w, h) => {
      c.fillStyle = '#070b14'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#121a2c'; c.fillRect(0, 0, w, 34);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.arc(20 + k * 20, 17, 6, 0, 7); c.fill(); });
      c.fillStyle = '#8fa4c8'; c.font = '700 16px monospace'; c.fillText('dsh-wallpaper-engine — init', 92, 22);
      const lines = [
        ['#ff7a8a', '$ git init && git commit -m "v0.1.0"'],
        ['#7ee0b0', '  create 13 files (7 code, 0 tests)'],
        ['#ffd859', 'PR #1  Rekk0    auto Steam path'],
        ['#4cc9f0', 'PR #2  Rekk0    glass selector fix'],
        ['#c4d4f2', 'PR #3  0-007pro auto slideshow'],
        ['#ff9f1c', '>> launching live desktop canvas...'],
        ['#ffffff', ' _']
      ];
      c.font = '600 20px monospace';
      lines.forEach(([col, txt], i) => { c.fillStyle = col; c.fillText(txt, 22, 72 + i * 31); });
    });
    const m1 = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.72), new THREE.MeshBasicMaterial({ map: termTex, color: hdr('#ffffff', 1.45) }));
    const m1Back = box(1.32, 0.78, 0.04, anodized, -0.58, 1.54, -0.32); m1Back.rotation.y = 0.22;
    m1.position.set(-0.57, 1.54, -0.295); m1.rotation.y = 0.22;
    const m2 = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.68), new THREE.MeshBasicMaterial({ map: codeTex(acc, 24, 16, 384, 224), color: hdr('#ffffff', 1.5) }));
    const m2Back = box(1.24, 0.74, 0.04, anodized, 0.66, 1.52, -0.32); m2Back.rotation.y = -0.22;
    m2.position.set(0.65, 1.52, -0.295); m2.rotation.y = -0.22;
    bench.add(m1Back, m1, m2Back, m2, box(0.14, 0.22, 0.12, brushedSteel, -0.58, 1.12, -0.36), box(0.14, 0.22, 0.12, brushedSteel, 0.66, 1.12, -0.36));
    // 机械键盘微光 + 暖色工作台灯
    bench.add(box(0.86, 0.04, 0.28, anodized, 0.02, 1.03, 0.18), box(0.78, 0.015, 0.2, neon('#7ac8ff', 1.25), 0.02, 1.055, 0.18));
    bench.add(tube(new THREE.Vector3(-1.26, 1.0, -0.1), new THREE.Vector3(-1.3, 1.62, -0.05), 0.022, goldMat));
    bench.add(tube(new THREE.Vector3(-1.3, 1.62, -0.05), new THREE.Vector3(-0.98, 1.76, 0.06), 0.022, goldMat));
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.22, 14, 1, true), anodized);
    lampShade.position.set(-0.95, 1.72, 0.08); lampShade.rotation.z = 0.75;
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), neon('#ffdf9e', 5.5));
    lampBulb.position.set(-0.88, 1.64, 0.08);
    bench.add(lampShade, lampBulb);
    g.add(bench);

    // 纸箱堆 + 绯红金属工具车
    [[2.45, 0.74, -1.75, 0.96, 0.42], [3.15, 0.66, -1.35, 0.76, -0.2], [2.65, 1.46, -1.68, 0.72, 0.15]].forEach(([x, y, z, s, r]) => {
      const b = box(s, s * 0.8, s, cardMat, x, y, z); b.rotation.y = r;
      const tape = box(s * 1.01, 0.03, 0.11, new THREE.MeshStandardMaterial({ color: 0xdcc598, roughness: 0.6 }), x, y + s * 0.4, z); tape.rotation.y = r;
      g.add(b, tape);
    });
    const chest = new THREE.Group(); chest.position.set(1.5, 0.34, -0.95);
    chest.add(box(1.1, 0.76, 0.56, new THREE.MeshStandardMaterial({ color: 0xb61626, roughness: 0.3, metalness: 0.58 }), 0, 0.4, 0));
    for (let k = 0; k < 3; k++) chest.add(box(0.86, 0.035, 0.04, chrome, 0, 0.22 + k * 0.2, 0.29));
    g.add(chest);

    // 室内暖光灯管 + 门口体积阳光光束斜射湿地面
    const shopLight = box(5.4, 0.07, 0.14, neon('#ffe6bc', 3.4), 0, 4.95, -0.95);
    g.add(shopLight);
    const sunBeam = spotCone('#ffbf72', 8.4, 3.8, 0.16, { tipR: 1.65 });
    sunBeam.position.set(-0.2, 4.65, 0.1);
    sunBeam.rotation.x = Math.PI - 0.42;
    sunBeam.rotation.z = 0.08;
    g.add(sunBeam);

    // 门楣爱迪生暖黄串灯（含光晕）
    bulbString(g, sagLine(new THREE.Vector3(-3.65, 5.26, 0.86), new THREE.Vector3(3.65, 5.26, 0.86), 19, 0.62), '#ffd28e', anim);

    // 旗杆 v0.1（微风摆动）
    const flagPole = cyl(0.045, 0.055, 3.0, 10, brushedSteel, 4.75, 1.5, 1.9);
    const flagTex = canvasTex(256, 160, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff455b'); gr.addColorStop(1, '#c81c36');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.font = '800 72px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('v0.1', w / 2, h / 2 + 4);
    });
    const flagGeo = new THREE.PlaneGeometry(1.28, 0.78, 12, 1); flagGeo.translate(0.64, 0, 0);
    const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ map: flagTex, color: hdr('#ffffff', 1.3), side: THREE.DoubleSide }));
    flag.position.set(4.78, 2.55, 1.9);
    g.add(flagPole, flag);
    const fp = flagGeo.attributes.position, fx = Float32Array.from(fp.array);

    // 13 块倒角发光玻璃 `</>` 浮空代码板（收拢在门楣上方，高对比边框不融进背景山）
    const slabTex = canvasTex(192, 248, (c, w, h) => {
      rr(c, 5, 5, w - 10, h - 10, 20);
      c.fillStyle = 'rgba(10,16,30,0.88)'; c.fill();
      c.lineWidth = 6; c.strokeStyle = '#ff6b7a'; c.stroke();
      c.fillStyle = '#ff8592'; c.font = '800 46px monospace'; c.textAlign = 'center'; c.fillText('</>', w / 2, 66);
      c.fillStyle = 'rgba(240,248,255,0.92)';
      for (let i = 0; i < 7; i++) c.fillRect(28, 96 + i * 20, 52 + ((i * 53) % 86), 8);
    });
    const slabGroup = new THREE.Group(); slabGroup.position.set(0, 7.1, 0.25); g.add(slabGroup);
    const slabGeo = new THREE.BoxGeometry(0.84, 1.08, 0.05);
    const slabPaneMat = glassPaneMat('#ff9aa6', 0.28);
    const slabFaceMat = new THREE.MeshBasicMaterial({ map: slabTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: hdr('#ffffff', 1.42) });
    const slabs = [];
    for (let i = 0; i < 13; i++) {
      const holder = new THREE.Group();
      const glass = new THREE.Mesh(slabGeo, slabPaneMat);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.02), slabFaceMat);
      face.position.z = 0.032;
      holder.add(glass, face);
      const a = i / 13 * Math.PI * 2;
      holder.position.set(Math.cos(a) * 4.1, (i % 3) * 0.34, Math.sin(a) * 1.85);
      slabGroup.add(holder); slabs.push(holder);
    }

    anim.push(t => {
      for (let i = 0; i < fp.count; i++) {
        const x = fx[i * 3];
        fp.setZ(i, Math.sin(t * 4.2 - x * 4.0) * 0.11 * x);
      }
      fp.needsUpdate = true;
      slabGroup.rotation.y = t * 0.2;
      slabs.forEach((s, i) => {
        s.position.y = (i % 3) * 0.42 + Math.sin(t * 1.15 + i * 0.82) * 0.36;
        faceCamera(s, slabGroup);
      });
      shopLight.material.color.setRGB(1.9 + Math.sin(t * 11) * 0.04, 1.65, 1.3);
    });
    uplight(g, acc, -3.9, 1.8, 0.1, 0.9); uplight(g, '#ffc27a', 3.9, 1.8, -0.1, 0.8);
    plaque(g, st, -5.6, 2.2, 0.35);
  },

  /* ACT I · M2 琉璃觉醒：弧形液态玻璃展亭（真实光学对比 + hero-light + 悬浮玻璃 UI + 黑胶唱片） */
  crystal(g, acc, anim, st) {
    plinth(g, acc, 4.4, 48);
    // 镜面玻璃内台
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(4.0, 4.0, 0.06, 48),
      new THREE.MeshPhysicalMaterial({ color: 0x0b1628, roughness: 0.06, metalness: 0.88, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7 })
    );
    pool.position.y = 0.46;
    g.add(pool);

    // 弧形液态玻璃展亭骨架（无八面体！现代苹果旗舰店质感）
    const glassShellMat = glassPaneMat('#c8efff', 0.20);
    const ribArcs = [-3.6, -1.2, 1.2, 3.6];
    for (const rx of ribArcs) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 0.45, -3.4),
        new THREE.Vector3(rx, 4.6, -3.6),
        new THREE.Vector3(rx, 7.6, -1.6),
        new THREE.Vector3(rx, 8.2, 1.1)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.095, 8, false), brushedSteel));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.03, 6, false), neon(acc, 2.1)));
    }
    // 曲面玻璃穹顶（手动弯曲 PlaneGeometry 保证法线与 UV 正确）
    const canopyGeo = new THREE.PlaneGeometry(7.8, 7.2, 24, 16);
    const cp = canopyGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i); // y: -3.6 (rear) -> +3.6 (front)
      const u = (y + 3.6) / 7.2;
      const cz = -3.45 + u * 4.55;
      const cy = 4.2 + Math.sin(u * Math.PI * 0.68) * 3.95 + (1 - Math.abs(x) / 3.9) * 0.18;
      cp.setXYZ(i, x, cy, cz);
    }
    canopyGeo.computeVertexNormals();
    g.add(new THREE.Mesh(canopyGeo, glassShellMat));
    // 横向压条
    for (const [y, z] of [[4.6, -3.55], [7.58, -1.58], [8.16, 1.05]]) {
      g.add(box(7.6, 0.08, 0.12, chrome, 0, y, z));
    }

    // 中央主展示板：真实 docs/glass-optics-comparison.png（glass-optics.webp）
    const opticsFrame = new THREE.Group(); opticsFrame.position.set(0, 3.65, 0.05);
    const opticsTex = extraTex('glass-optics.webp', {
      srgb: true, accent: acc,
      fallbackDraw: (c, w, h) => {
        c.fillStyle = '#0c1c2e'; c.fillRect(0, 0, w, h);
        for (let i = -h; i < w + h; i += 32) {
          c.strokeStyle = 'rgba(76,201,240,0.35)'; c.lineWidth = 10;
          c.beginPath(); c.moveTo(i, 0); c.lineTo(i - h, h); c.stroke();
        }
        rr(c, w * 0.12, h * 0.25, w * 0.76, h * 0.5, 42);
        c.fillStyle = 'rgba(220,246,255,0.28)'; c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke();
        c.fillStyle = '#ffffff'; c.font = '800 30px monospace'; c.textAlign = 'center';
        c.fillText('LIQUID GLASS OPTICS', w / 2, h / 2 + 10);
      }
    });
    const opW = 5.0, opH = 2.6;
    opticsFrame.add(box(opW + 0.34, opH + 0.34, 0.2, anodized, 0, 0, -0.08));
    opticsFrame.add(box(opW + 0.4, 0.05, 0.24, neon(acc, 2.2), 0, opH * 0.5 + 0.16, 0));
    opticsFrame.add(box(opW + 0.4, 0.05, 0.24, neon('#88dcff', 1.6), 0, -opH * 0.5 - 0.16, 0));
    // 直接渲染高对比原图，避免前覆透明玻璃板导致日光下发灰发雾
    const opScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(opW, opH),
      new THREE.MeshBasicMaterial({ map: opticsTex, color: new THREE.Color('#dfe6f0') })
    );
    opScreen.position.z = 0.04;
    opticsFrame.add(opScreen);
    // 顶部 `hero-light.webp` 亮色宽幅玻璃横幅（深色压边提高日间对比）
    const hlTex = extraTex('hero-light.webp', {
      srgb: true, accent: acc,
      fallbackDraw: (c, w, h) => {
        const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#eaf7ff'); gr.addColorStop(1, '#a8dcff');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = '#0c2340'; c.font = '800 32px monospace'; c.textAlign = 'center';
        c.fillText('DSH // WALLPAPER ENGINE · LIGHT GLASS', w / 2, h / 2 + 10);
      }
    });
    const hlGroup = new THREE.Group(); hlGroup.position.set(0, 6.22, -0.92);
    hlGroup.add(box(6.0, 2.42, 0.16, obsidian, 0, 0, -0.06));
    const hlFace = new THREE.Mesh(new THREE.PlaneGeometry(5.68, 2.18), new THREE.MeshBasicMaterial({ map: hlTex, color: new THREE.Color('#dde6f2') }));
    hlFace.position.z = 0.03;
    hlGroup.add(hlFace);
    const opLab = glowText('OPTICAL REFRACTION · v0.3', '#e2f7ff', 4.4, 0.42, 'monospace');
    opLab.position.set(0, 5.02, 0.2);
    g.add(opticsFrame, hlGroup, opLab, box(0.28, 1.9, 0.28, brushedSteel, -1.6, 1.4, -0.1), box(0.28, 1.9, 0.28, brushedSteel, 1.6, 1.4, -0.1));

    // 4 块悬浮折射 DSH 玻璃 UI 面板（深色通透玻璃底，日间天空清晰可读，远离护栏）
    const panelNames = ['SETTINGS', 'SIDEBAR', 'CHAT', 'PLAYER'];
    const panelPos = [
      [-4.1, 4.95, 0.85, 0.24],
      [-3.95, 3.0, 1.75, 0.28],
      [4.25, 4.85, 0.8, -0.26],
      [4.05, 2.85, 1.85, -0.3]
    ];
    const panels = [];
    panelNames.forEach((nm, i) => {
      const tex = canvasTex(448, 296, (c, w, h) => {
        rr(c, 4, 4, w - 8, h - 8, 28);
        const gr = c.createLinearGradient(0, 0, w, h);
        gr.addColorStop(0, 'rgba(12,30,58,0.86)'); gr.addColorStop(1, 'rgba(22,64,104,0.72)');
        c.fillStyle = gr; c.fill();
        c.lineWidth = 4; c.strokeStyle = 'rgba(155,228,255,0.95)'; c.stroke();
        ['#ff5f57', '#febc2e', '#28c840'].forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.arc(34 + k * 24, 34, 8, 0, 7); c.fill(); });
        c.fillStyle = '#eef8ff'; c.font = '800 30px monospace'; c.fillText(nm, 118, 44);
        c.fillStyle = 'rgba(190,228,255,0.48)';
        for (let y = 84; y < h - 66; y += 34) rr(c, 32, y, 160 + ((y * 41 + i * 73) % 190), 14, 7), c.fill();
        c.fillStyle = 'rgba(255,255,255,0.28)'; rr(c, 32, h - 54, w - 64, 16, 8); c.fill();
        c.fillStyle = acc; rr(c, 32, h - 54, (w - 64) * (0.42 + i * 0.14), 16, 8); c.fill();
      });
      const grp = new THREE.Group();
      const ui = new THREE.Mesh(
        new THREE.PlaneGeometry(2.42, 1.6),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color('#eef4fa'), side: THREE.DoubleSide, depthWrite: false })
      );
      grp.add(ui);
      const [px, py, pz, ry] = panelPos[i];
      grp.position.set(px, py, pz); grp.rotation.y = ry;
      g.add(grp); panels.push({ grp, baseY: py });
    });

    // 前置发光光学滑杆 `BLUR 40 → 60PX`
    const rail = box(4.6, 0.22, 0.22, glassPaneMat('#d8f4ff', 0.35), 0, 1.38, 3.35);
    const barBg = box(4.2, 0.08, 0.08, anodized, 0, 1.38, 3.42);
    const fill = box(1, 0.09, 0.11, neon(acc, 2.8), 0, 1.38, 3.44);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 24), glassPaneMat('#ffffff', 0.68));
    knob.rotation.x = Math.PI / 2; knob.position.set(0, 1.38, 3.48);
    knob.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 24), neon(acc, 3.2)));
    const lab = glowText('BLUR 40 → 60PX', '#ffffff', 3.4, 0.44, 'monospace'); lab.position.set(0, 1.88, 3.35);
    g.add(rail, barBg, fill, knob, lab);

    // 镜面黑胶唱片机 + 铬金唱臂（致敬老用户想念的旋转唱片）
    const vinylTex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#06070c'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, 7); c.fill();
      for (let r = 74; r < w / 2 - 6; r += 3) {
        c.strokeStyle = `rgba(190,235,255,${0.035 + ((r * 13) % 7) * 0.008})`; c.lineWidth = 1;
        c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.stroke();
      }
      const gr = c.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0.28, 'rgba(76,201,240,0)'); gr.addColorStop(0.48, 'rgba(200,245,255,0.22)'); gr.addColorStop(0.68, 'rgba(76,201,240,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, 7); c.fill();
      c.fillStyle = acc; c.beginPath(); c.arc(w / 2, h / 2, 68, 0, 7); c.fill();
      c.fillStyle = '#061526'; c.font = '800 22px monospace'; c.textAlign = 'center'; c.fillText('DSH', w / 2, h / 2 - 10);
      c.font = '700 13px monospace'; c.fillText('LIQUID GLASS', w / 2, h / 2 + 16);
      c.fillStyle = '#000'; c.beginPath(); c.arc(w / 2, h / 2, 7, 0, 7); c.fill();
    });
    const deckStand = cyl(0.24, 0.36, 0.78, 16, anodized, -3.55, 0.82, 2.55);
    const deck = new THREE.Group(); deck.position.set(-3.55, 1.25, 2.55); deck.rotation.set(0.26, 0.28, 0.02);
    deck.add(box(2.75, 0.22, 2.35, obsidian, 0, -0.12, 0), box(2.8, 0.03, 2.4, neon(acc, 1.8), 0, -0.01, 0));
    const vinyl = new THREE.Mesh(
      new THREE.CircleGeometry(1.02, 64),
      new THREE.MeshPhysicalMaterial({ map: vinylTex, roughness: 0.14, metalness: 0.52, clearcoat: 1, clearcoatRoughness: 0.04 })
    );
    vinyl.rotation.x = -Math.PI / 2; vinyl.position.set(-0.18, 0.01, 0);
    const arm = new THREE.Group(); arm.position.set(1.04, 0.1, -0.78);
    arm.add(cyl(0.12, 0.15, 0.18, 14, brushedSteel), tube(new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(-0.62, 0.12, 0.78), 0.024, chrome));
    arm.add(box(0.07, 0.07, 0.14, neon('#ff5f57', 2.4), -0.64, 0.11, 0.8));
    deck.add(vinyl, arm);
    g.add(deckStand, deck);

    // 柔和青白体积洗墙光锥
    const washL = spotCone('#8ee8ff', 9.2, 3.2, 0.09); washL.position.set(-3.2, 0.45, -1.8); washL.rotation.z = -0.18;
    const washR = spotCone('#ffffff', 9.2, 3.2, 0.08); washR.position.set(3.2, 0.45, -1.8); washR.rotation.z = 0.18;
    g.add(washL, washR);

    anim.push(t => {
      panels.forEach((p, i) => {
        p.grp.position.y = p.baseY + Math.sin(t * 0.95 + i * 1.4) * 0.22;
      });
      const f = 0.5 + 0.5 * Math.sin(t * 0.85);
      knob.position.x = -2.0 + f * 4.0;
      fill.scale.x = 0.08 + f * 4.0;
      fill.position.x = -2.0 + f * 2.0;
      vinyl.rotation.z = -t * 3.1;
    });
    uplight(g, acc, -3.2, 3.1, 0.14, 0.8); uplight(g, acc, 3.2, 3.1, -0.14, 0.8);
    plaque(g, st, 4.9, 3.8, -0.32);
  },

  /* ACT I · M3 狂飙突进：钢玻拉绳龙门架 + 真实吉祥物立绘（maid/deepseek/whale）+ 全息舱 + GPU 仪表 */
  mascot(g, acc, anim, st) {
    plinth(g, acc, 4.3, 48);

    // 钢与玻璃拉绳龙门架
    for (const s of [-1, 1]) {
      g.add(box(0.56, 10.6, 0.56, brushedSteel, s * 3.7, 5.4, -0.4));
      g.add(box(1.38, 0.36, 1.38, obsidian, s * 3.7, 0.56, -0.4));
      g.add(box(0.08, 9.8, 0.1, neon(acc, 2.5), s * 3.7, 5.5, -0.09));
      g.add(tube(new THREE.Vector3(s * 3.7, 7.6, -0.4), new THREE.Vector3(s * 1.9, 10.2, -0.4), 0.065, chrome));
    }
    g.add(box(8.8, 0.58, 0.72, anodized, 0, 10.45, -0.4));
    g.add(box(8.6, 0.06, 0.08, neon(acc, 2.8), 0, 10.16, -0.02));
    const headBan = glowText('FORGE WEEK · v0.4 → v0.6.4', '#eef0ff', 5.8, 0.48, 'monospace');
    headBan.position.set(0, 10.48, 0.02);
    g.add(headBan);

    // 滑动磨砂玻璃壁纸抽屉（拉绳下拽时缓缓展开）
    const drawerTex = canvasTex(512, 320, (c, w, h) => {
      rr(c, 4, 4, w - 8, h - 8, 22); c.fillStyle = 'rgba(20,24,48,0.68)'; c.fill();
      c.lineWidth = 3; c.strokeStyle = 'rgba(200,190,255,0.9)'; c.stroke();
      const cols = [['#ff9a8b', '#ff6a88'], ['#8ec5fc', '#e0c3fc'], ['#43e97b', '#38f9d7'], ['#fa709a', '#fee140'],
        ['#30cfd0', '#330867'], ['#f6d365', '#fda085'], ['#a18cd1', '#fbc2eb'], ['#4facfe', '#00f2fe']];
      cols.forEach((cc, k) => {
        const x = 22 + (k % 4) * 120, y = 30 + Math.floor(k / 4) * 136;
        const gr = c.createLinearGradient(x, y, x + 108, y + 116); gr.addColorStop(0, cc[0]); gr.addColorStop(1, cc[1]);
        c.fillStyle = gr; rr(c, x, y, 108, 118, 12); c.fill();
      });
    });
    const drawer = new THREE.Group(); drawer.position.set(-1.15, 10.1, -0.12);
    const dFrame = new THREE.Mesh(new THREE.PlaneGeometry(3.48, 2.15), glassPaneMat('#e4dfff', 0.2));
    dFrame.geometry.translate(0, -1.075, 0);
    const dPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.32, 2.02),
      new THREE.MeshBasicMaterial({ map: drawerTex, transparent: true, color: hdr('#ffffff', 1.2), depthWrite: false, side: THREE.DoubleSide })
    );
    dPanel.geometry.translate(0, -1.01, 0.03);
    drawer.add(dFrame, dPanel);
    g.add(drawer);

    // 主拉绳吉祥物：编织金色 3D 麻花绳 + 真实透明 maid.webp 立牌
    const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 10, 24), goldMat);
    pulley.position.set(0.85, 10.12, -0.12);
    g.add(pulley);
    const pend = new THREE.Group(); pend.position.set(0.85, 10.12, -0.12);
    for (let s = 0; s < 2; s++) {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, ang = u * Math.PI * 10 + s * Math.PI;
        pts.push(new THREE.Vector3(Math.cos(ang) * 0.045, -u * 3.15, Math.sin(ang) * 0.045));
      }
      pend.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.032, 6, false), goldMat));
    }
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20), goldMat);
    knot.position.y = -3.1; pend.add(knot);
    const maidCard = standeeCutout('mascots/maid.webp', 3.7, acc, {
      noBase: true, aspect: 0.9, glassOpacity: 0.04, glowOpacity: 0.34, brightness: 1.06
    });
    maidCard.position.set(0, -6.9, 0.04);
    pend.add(maidCard);
    g.add(pend);

    // 副拉绳迷你挂件：真实 deepseek.webp 小女仆（移到右侧龙门内侧，彻底避免遮挡鲸御姐圆柱舱顶部）
    const miniPend = new THREE.Group(); miniPend.position.set(2.75, 10.12, 0.08);
    miniPend.add(cyl(0.025, 0.025, 2.35, 6, goldMat, 0, -1.17, 0));
    const dsMini = standeeCutout('mascots/deepseek.webp', 1.65, '#4cc9f0', {
      noBase: true, aspect: 0.86, glassOpacity: 0.05, glowOpacity: 0.28, brightness: 1.05
    });
    dsMini.position.set(0, -4.02, 0.04);
    miniPend.add(dsMini);
    g.add(miniPend);

    // 左侧背光全息玻璃圆柱舱：真实 whale.webp 鲸御姐
    const pod = new THREE.Group(); pod.position.set(-4.65, 0.44, 2.15);
    pod.add(contactShadow(1.9, 0.55));
    pod.add(cyl(1.48, 1.62, 0.34, 32, obsidian, 0, 0.17, 0));
    pod.add(cyl(1.42, 1.48, 0.14, 32, anodized, 0, 5.42, 0));
    const topHalo = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.036, 8, 48), neon('#4cc9f0', 2.4));
    topHalo.rotation.x = Math.PI / 2; topHalo.position.y = 5.42;
    const botHalo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.04, 8, 48), neon(acc, 2.4));
    botHalo.rotation.x = Math.PI / 2; botHalo.position.y = 0.36;
    const holoMat = holoShaderMat('#4cc9f0', { opacity: 0.14, scan: 38.0 });
    const holoShell = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 5.0, 32, 1, true), holoMat);
    holoShell.position.y = 2.86;
    const whaleCard = standeeCutout('mascots/whale.webp', 4.35, '#4cc9f0', {
      noBase: true, aspect: 0.67, glassOpacity: 0.01, glowOpacity: 0.36, brightness: 1.06
    });
    whaleCard.position.set(0, 0.44, 0);
    // 舱内上升气泡微粒
    const BN = 28, bPos = new Float32Array(BN * 3);
    for (let i = 0; i < BN; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.35 + Math.random() * 0.85;
      bPos[i * 3] = Math.cos(a) * r; bPos[i * 3 + 1] = Math.random() * 4.6; bPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const bGeo = new THREE.BufferGeometry(); bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    const bubbles = new THREE.Points(bGeo, new THREE.PointsMaterial({
      map: bulbHaloTex, color: 0xaef4ff, size: 0.19, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    bubbles.position.y = 0.55;
    pod.add(topHalo, botHalo, holoShell, whaleCard, bubbles);
    g.add(pod);

    // 发光 `GPU 60% → 15%` 遥测仪表板 + `SIZE 0.5× — 2.5×`
    const gpuTex = canvasTex(512, 260, (c, w, h) => {
      rr(c, 6, 6, w - 12, h - 12, 24);
      c.fillStyle = 'rgba(10,14,28,0.88)'; c.fill(); c.lineWidth = 3; c.strokeStyle = acc; c.stroke();
      const drawGauge = (cx, cy, pct, col, lbl) => {
        c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 18;
        c.beginPath(); c.arc(cx, cy, 64, Math.PI * 0.78, Math.PI * 2.22); c.stroke();
        c.strokeStyle = col; c.lineWidth = 18; c.lineCap = 'round';
        c.beginPath(); c.arc(cx, cy, 64, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * pct)); c.stroke();
        c.fillStyle = '#fff'; c.font = '800 32px monospace'; c.textAlign = 'center';
        c.fillText(`${Math.round(pct * 100)}%`, cx, cy + 10);
        c.fillStyle = col; c.font = '700 18px monospace'; c.fillText(lbl, cx, cy + 56);
      };
      drawGauge(138, 134, 0.60, '#ff5d73', 'BEFORE');
      drawGauge(374, 134, 0.15, '#34d399', 'AFTER');
      c.fillStyle = '#ffffff'; c.font = '800 34px sans-serif'; c.textAlign = 'center'; c.fillText('→', w / 2, 142);
      c.fillStyle = '#c8c4ff'; c.font = '700 18px monospace'; c.fillText('GPU VIDEO DECODE', w / 2, 40);
    });
    const gauge = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.62),
      new THREE.MeshBasicMaterial({ map: gpuTex, transparent: true, color: hdr('#ffffff', 1.28), side: THREE.DoubleSide })
    );
    gauge.position.set(4.1, 2.3, 2.55); gauge.rotation.y = -0.32;
    const sizeTxt = glowText('SIZE 0.5× — 2.5×', '#d4ccff', 3.4, 0.44, 'monospace');
    sizeTxt.position.set(0.3, 1.22, 2.45);
    g.add(gauge, sizeTxt);

    anim.push((t, dt = 1 / 60) => {
      holoMat.uniforms.uTime.value = t;
      pend.rotation.z = Math.sin(t * 1.55) * 0.14;
      pend.rotation.x = Math.sin(t * 1.05 + 0.8) * 0.05;
      miniPend.rotation.z = Math.sin(t * 2.0 + 1.2) * 0.18;
      const pull = Math.max(0, Math.sin(t * 0.72));
      pend.position.y = 10.12 - pull * 0.48;
      drawer.scale.y = 0.06 + pull * 0.94;
      dPanel.material.opacity = 0.25 + pull * 0.75;
      whaleCard.position.y = 0.44 + Math.sin(t * 1.3) * 0.14;
      whaleCard.rotation.y = Math.sin(t * 0.45) * 0.22;
      const bp = bGeo.attributes.position;
      for (let i = 0; i < BN; i++) {
        let y = bp.getY(i) + dt * (0.45 + (i % 5) * 0.12);
        if (y > 4.7) y = 0;
        bp.setY(i, y);
      }
      bp.needsUpdate = true;
    });
    uplight(g, acc, -3.7, 1.8, 0.06, 0.85); uplight(g, '#4cc9f0', 3.7, 1.8, -0.06, 0.85);
    plaque(g, st, 5.2, 3.6, -0.32);
  },

  /* ACT II · M4 引擎破壁：2.39:1 曲面 IMAX WebWallGL 实时着色器巨幕 + 双精密黄铜涡轮 + 线阵音箱 */
  equalizer(g, acc, anim, st) {
    plinth(g, acc, 6.1, 48);
    // 镜面暗色反射圆台
    const stageFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(5.85, 5.85, 0.08, 64),
      new THREE.MeshPhysicalMaterial({ color: 0x050811, roughness: 0.07, metalness: 0.94, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.8 })
    );
    stageFloor.position.y = 0.46;
    g.add(stageFloor);

    // 曲面 2.39:1 IMAX 液态玻璃巨幕（手动弯曲 PlaneGeometry：法线朝 +Z，UV 精确 0..1）
    const screenW = 13.4, screenH = 5.6;
    const scrGeo = new THREE.PlaneGeometry(screenW, screenH, 44, 2);
    const sp = scrGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      sp.setZ(i, x * x * 0.024 - 1.35);
    }
    scrGeo.computeVertexNormals();
    const wallShaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uAccent: { value: new THREE.Color(acc) } },
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main(){
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uAccent;
        varying vec2 vUv;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
                     mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float caustic(vec2 uv, float t){
          vec2 p = uv * 7.5;
          float c = 0.0;
          for (int i = 0; i < 3; i++){
            float fi = float(i) + 1.0;
            p += vec2(sin(p.y * 1.1 + t * 0.7 * fi), cos(p.x * 1.2 - t * 0.6 * fi)) * 0.45;
            c += 1.0 / max(0.22, abs(sin(p.x + t * 0.4) + cos(p.y - t * 0.5)) + 0.14);
          }
          return clamp(c * 0.065, 0.0, 1.6);
        }
        void main(){
          vec2 uv = vUv;
          float t = uTime;
          // 深邃午夜极光背景（克制高光不过曝，凸显青蓝焦散与细频谱）
          vec3 col = mix(vec3(0.01, 0.04, 0.095), vec3(0.015, 0.105, 0.195), smoothstep(0.0, 0.55, uv.y));
          // 上半部流动极光丝带（翠绿 -> 天青 -> 电紫）
          float a1 = sin(uv.x * 5.2 + t * 0.55 + noise(uv * 2.5 + t * 0.15) * 2.2) * 0.11 + 0.68;
          float d1 = (uv.y - a1) * 9.0;
          float band1 = exp(-d1 * d1);
          float ray1 = 0.65 + 0.35 * sin(uv.x * 38.0 - t * 1.8 + uv.y * 6.0);
          col += vec3(0.0, 0.85, 0.72) * band1 * ray1 * 0.62;
          float a2 = sin(uv.x * 3.8 - t * 0.4 + 1.4) * 0.09 + 0.76;
          float d2 = (uv.y - a2) * 11.0;
          float band2 = exp(-d2 * d2);
          col += mix(vec3(0.16, 0.62, 0.96), vec3(0.48, 0.28, 0.92), uv.x) * band2 * 0.52;
          // 下半部水波焦散反射
          float waterMask = 1.0 - smoothstep(0.32, 0.48, uv.y);
          vec2 wuv = vec2(uv.x * 1.8, (0.48 - uv.y) * 2.8);
          float cau = caustic(wuv / (0.28 + max(0.0, 0.48 - uv.y)), t);
          col += uAccent * cau * waterMask * 0.46;
          col += vec3(0.28, 0.82, 0.98) * (cau * cau) * waterMask * 0.24;
          // 柔和光斑散景（Bokeh）
          for (int k = 0; k < 6; k++){
            float fk = float(k);
            vec2 bc = vec2(fract(0.13 + fk * 0.167 + sin(t * 0.18 + fk * 2.1) * 0.06),
                           fract(0.24 + fk * 0.13 + t * (0.04 + fk * 0.008)));
            float d = length((uv - bc) * vec2(2.39, 1.0));
            float b = smoothstep(0.11, 0.0, d);
            vec3 bcol = mix(vec3(0.0, 0.92, 0.78), vec3(0.8, 0.62, 0.96), fract(fk * 0.37));
            col += bcol * b * 0.16;
          }
          // 超细腻水际频谱微光线（替代笨重青色柱子）
          float barId = floor(uv.x * 72.0);
          float bx = fract(uv.x * 72.0);
          float thinBar = smoothstep(0.22, 0.42, bx) * (1.0 - smoothstep(0.58, 0.78, bx));
          float bh = (0.025 + 0.12 * (0.5 + 0.5 * sin(t * 3.8 + barId * 0.52)) * (0.5 + 0.5 * cos(t * 2.1 - barId * 0.29)));
          float specMask = step(abs(uv.y - 0.38), bh * 0.5) * thinBar;
          col += mix(uAccent, vec3(0.95, 1.0, 1.0), 0.38) * specMask * (0.68 + 0.38 * abs(uv.y - 0.38) / max(0.01, bh));
          // 细微斜向玻璃高光扫掠 + 四周暗角边框
          float ds = ((uv.x + uv.y * 0.45) - fract(t * 0.09) * 2.2 + 0.4) * 5.2;
          float sheen = exp(-ds * ds);
          col += vec3(0.75, 0.92, 1.0) * sheen * 0.07;
          float vig = smoothstep(0.0, 0.04, uv.x) * smoothstep(1.0, 0.96, uv.x) * smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.94, uv.y);
          col *= 0.25 + 0.75 * vig;
          gl_FragColor = vec4(min(col * 0.92, vec3(1.15)), 1.0);
        }`
    });
    const screen = new THREE.Mesh(scrGeo, wallShaderMat);
    screen.position.y = 4.6;
    g.add(screen);

    // 曲面拉丝钛金属上下边框 + 发光细刃
    const frameGeo = (dy, r) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const x = -screenW * 0.51 + (i / 24) * screenW * 1.02;
        pts.push(new THREE.Vector3(x, dy, x * x * 0.024 - 1.32));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 8, false);
    };
    g.add(new THREE.Mesh(frameGeo(7.48, 0.22), brushedSteel));
    g.add(new THREE.Mesh(frameGeo(1.72, 0.24), brushedSteel));
    g.add(new THREE.Mesh(frameGeo(7.32, 0.036), neon(acc, 2.8)));
    g.add(new THREE.Mesh(frameGeo(1.88, 0.036), neon(acc, 2.8)));
    // 两侧立柱 + 后方支撑桁架
    for (const s of [-1, 1]) {
      const ez = (screenW * 0.5) * (screenW * 0.5) * 0.024 - 1.35;
      g.add(box(0.42, 6.9, 0.42, anodized, s * 6.82, 4.15, ez));
      g.add(tube(new THREE.Vector3(s * 6.82, 6.6, ez), new THREE.Vector3(s * 6.2, 0.48, ez - 2.3), 0.09, brushedSteel));
      g.add(tube(new THREE.Vector3(s * 3.4, 7.3, -1.3), new THREE.Vector3(s * 3.4, 0.48, -3.5), 0.085, brushedSteel));
      g.add(tube(new THREE.Vector3(s * 3.4, 3.8, -1.3), new THREE.Vector3(s * 3.4, 0.48, -3.5), 0.06, anodized));
    }

    // 双精密倒角黄铜/玻璃同心涡轮环（替代平庸白色齿轮；InstancedMesh 精炼 draw calls）
    const makeTurbine = (cx, cy, cz, scale, blades, dir) => {
      const grp = new THREE.Group(); grp.position.set(cx, cy, cz); grp.scale.setScalar(scale);
      grp.add(new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.16, 12, 48), goldMat));
      grp.add(new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.08, 10, 40), brushedSteel));
      grp.add(new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.032, 8, 40), neon(acc, 2.3)));
      const statorGlass = new THREE.Mesh(new THREE.RingGeometry(0.46, 1.24, 32), glassPaneMat('#98f8ec', 0.22));
      grp.add(statorGlass);
      const bladeGeo = new THREE.BoxGeometry(0.16, 0.48, 0.22);
      const bladeInst = new THREE.InstancedMesh(bladeGeo, goldMat, blades);
      for (let i = 0; i < blades; i++) {
        const a = i / blades * Math.PI * 2;
        _m4.compose(_v3.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0), _q.setFromEuler(_e.set(0, 0.26, a + Math.PI / 2)), _s3.set(1, 1, 1));
        bladeInst.setMatrixAt(i, _m4);
      }
      grp.add(bladeInst);
      const hub = cyl(0.42, 0.42, 0.46, 20, anodized); hub.rotation.x = Math.PI / 2;
      const hubLed = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 24), neon(acc, 3.0)); hubLed.position.z = 0.24;
      grp.add(hub, hubLed);
      g.add(grp);
      return { grp, dir };
    };
    const turbL = makeTurbine(-7.3, 8.2, -1.6, 0.85, 16, 1);
    const turbR = makeTurbine(7.3, 8.2, -1.6, 0.85, 16, -1);

    // 线阵演出音箱塔（J 型弧面吊挂阵列，替代笨重方块）
    const spkGeo = new THREE.BoxGeometry(1.12, 0.34, 0.62);
    const slitGeo = new THREE.BoxGeometry(0.96, 0.04, 0.03);
    for (const s of [-1, 1]) {
      const tw = new THREE.Group(); tw.position.set(s * 7.65, 0, 1.55); tw.rotation.y = -s * 0.36;
      tw.add(box(0.18, 6.2, 0.18, anodized, 0, 3.1, -0.35), box(1.2, 0.18, 1.2, obsidian, 0, 0.09, -0.15));
      for (let k = 0; k < 5; k++) {
        const cab = new THREE.Mesh(spkGeo, obsidian);
        const tilt = k * 0.08;
        cab.position.set(0, 5.2 - k * 0.42, Math.sin(tilt) * 0.35);
        cab.rotation.x = tilt;
        const slit = new THREE.Mesh(slitGeo, neon(acc, 2.3)); slit.position.set(0, 0, 0.315);
        cab.add(slit);
        tw.add(cab);
      }
      g.add(tw);
    }

    // 4 束柔和体积青色激光锥（缓缓扫过极光夜空）
    const lasers = [-4.6, -1.6, 1.6, 4.6].map((lx, i) => {
      const c = spotCone(i % 2 ? '#70e8ff' : acc, 15.5, 1.45, 0.092, { tipR: 0.08 });
      c.position.set(lx, 0.52, 0.9);
      g.add(c);
      return c;
    });

    const brand = glowText('WebWallGL', acc, 5.8, 1.15, 'monospace'); brand.position.set(0, 8.6, -0.9);
    const ver = glowText('v1.0.1 · COMPAT / ENHANCED / EXTENDED', '#d6ffff', 5.8, 0.46, 'monospace'); ver.position.set(0, 1.12, 0.25);
    g.add(brand, ver);

    anim.push(t => {
      wallShaderMat.uniforms.uTime.value = t;
      turbL.grp.rotation.z = t * 0.28 * turbL.dir;
      turbR.grp.rotation.z = t * 0.32 * turbR.dir;
      lasers.forEach((l, i) => {
        l.rotation.z = Math.sin(t * 0.52 + i * 1.35) * 0.36;
        l.rotation.x = -0.18 + Math.cos(t * 0.4 + i) * 0.12;
      });
    });
    uplight(g, acc, -5.2, 4.6, 0.18, 0.8); uplight(g, acc, 5.2, 4.6, -0.18, 0.8);
    plaque(g, st, 0, 7.6, 0);
  },

  /* ACT II · M5 破立之间：熔融曜石方尖碑 + 溶解线框代码矩阵 + 液压锻压机 + 51 面六角盾阵 + 梗灯箱 */
  forge(g, acc, anim, st) {
    plinth(g, acc, 4.7, 8);
    // 灼热钢铁内台
    g.add(cyl(3.8, 4.1, 0.1, 8, obsidian, 0, 0.46, 0));

    // 高耸倒角曜石方尖碑（熔融琥珀 LED 核心缝隙）
    const obMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b0f16, roughness: 0.26, metalness: 0.88, clearcoat: 0.65, envMapIntensity: 1.35,
      emissive: new THREE.Color(acc), emissiveMap: codeTex(acc, 24, 38, 512, 1024, '#080504'), emissiveIntensity: 0.78
    });
    const ob = cyl(0.92, 1.88, 9.2, 4, obMat, 0, 5.0, -0.5); ob.rotation.y = Math.PI / 4;
    edgesOf(ob, acc, 2.2);
    for (const s of [-1, 1]) {
      const fin = box(0.24, 7.6, 0.75, brushedSteel, s * 1.35, 4.3, -0.5); fin.rotation.z = s * 0.11;
      const seam = box(0.05, 7.2, 0.08, neon('#ff7b1c', 3.4), s * 1.24, 4.3, -0.05); seam.rotation.z = s * 0.11;
      g.add(fin, seam);
    }
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), goldMat);
    cap.scale.set(1, 1.35, 1); cap.position.set(0, 10.65, -0.5);
    // 深色嵌板底衬让 `154 / COMMITS / DAY` 熔融琥珀字高对比跃出
    const numBack = box(3.45, 2.38, 0.12, obsidian, 0, 4.92, 0.86);
    const numTrim = box(3.52, 0.05, 0.16, neon('#ff8a18', 2.8), 0, 6.12, 0.88);
    const numTrimB = box(3.52, 0.05, 0.16, neon('#ff8a18', 2.8), 0, 3.72, 0.88);
    const txt = glowText('154', '#ff9e1c', 3.45, 1.72, 'monospace'); txt.position.set(0, 5.26, 0.98);
    const sub = glowText('COMMITS / DAY', '#ffecc4', 3.3, 0.5, 'monospace'); sub.position.set(0, 4.08, 0.98);
    g.add(ob, cap, numBack, numTrim, numTrimB, txt, sub);

    // 工业液压锻压机 + 铁砧（周期冲压溅射炽热火花）
    const press = new THREE.Group(); press.position.set(-4.35, 0.48, 1.45); press.rotation.y = 0.45;
    press.add(box(1.9, 0.48, 1.35, anodized, 0, 0.24, 0));
    for (const sx of [-0.82, 0.82]) press.add(cyl(0.14, 0.14, 3.85, 12, brushedSteel, sx, 2.1, 0));
    press.add(box(2.2, 0.55, 1.15, obsidian, 0, 4.05, 0));
    press.add(box(1.8, 0.06, 0.08, neon('#ff7b1c', 2.6), 0, 3.82, 0.58));
    // 锻造铁砧与炽热钢坯
    const iron = new THREE.MeshStandardMaterial({ color: 0x353b46, roughness: 0.34, metalness: 0.92 });
    press.add(box(1.2, 0.46, 0.72, iron, 0, 0.7, 0), box(0.76, 0.34, 0.5, iron, 0, 1.08, 0));
    const hot = box(0.78, 0.16, 0.34, neon('#ff8c1c', 4.0), 0, 1.32, 0);
    // 液压冲头
    const ram = new THREE.Group(); ram.position.set(0, 2.75, 0);
    ram.add(cyl(0.24, 0.24, 1.4, 14, chrome, 0, 0.7, 0), box(1.28, 0.44, 0.76, anodized, 0, 0, 0), box(0.95, 0.14, 0.56, iron, 0, -0.28, 0));
    press.add(hot, ram);
    g.add(press);

    // 溶解中的线框代码矩阵立方体 `~10,000 LINES → ARCHIVE` + 上升炽热体素火星
    const matrixPed = cyl(1.25, 1.45, 0.75, 6, anodized, 4.1, 0.82, 1.2);
    const cubeGrp = new THREE.Group(); cubeGrp.position.set(4.1, 2.95, 1.2);
    const wire1 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.1, 2.1, 2.1)), new THREE.LineBasicMaterial({ color: hdr('#ff9f1c', 2.6) }));
    const wire2 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.35, 1.35, 1.35)), new THREE.LineBasicMaterial({ color: hdr('#ffe08a', 2.8) }));
    const coreGlow = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), holoShaderMat('#ff8a1c', { opacity: 0.24, scan: 32 }));
    cubeGrp.add(wire1, wire2, coreGlow);
    const VN = 40;
    const voxels = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xffffff }), VN);
    const vData = Array.from({ length: VN }, (_, i) => ({
      x: (rnd() - 0.5) * 1.9, z: (rnd() - 0.5) * 1.9,
      phase: i / VN, spd: 0.24 + rnd() * 0.28, spin: rnd() * 3
    }));
    const vcOn = new THREE.Color();
    voxels.frustumCulled = false;
    g.add(matrixPed, cubeGrp, voxels);
    const archLab = glowText('~10,000 LINES → ARCHIVE', '#ffc06a', 4.6, 0.46, 'monospace');
    archLab.position.set(4.1, 5.1, 1.2);
    g.add(archLab);

    // 51 面激光蚀刻六边形能量盾阵（InstancedMesh 单次 draw call）
    const SN = 51;
    const shields = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.055, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), SN);
    for (let i = 0; i < SN; i++) {
      const a = -1.25 + (i / (SN - 1)) * 2.5;
      _m4.compose(_v3.set(Math.sin(a) * 4.95, 0.72, Math.cos(a) * 4.95 - 0.2), _q.setFromEuler(_e.set(Math.PI / 2, 0, -a)), _s3.set(1, 1, 1));
      shields.setMatrixAt(i, _m4); shields.setColorAt(i, new THREE.Color(0.12, 0.24, 0.18));
    }
    shields.frustumCulled = false; g.add(shields);
    const tests = glowText('TESTS 5 → 51', '#6effba', 3.1, 0.48, 'monospace');
    tests.position.set(0, 1.25, 5.25); tests.rotation.x = -0.5; g.add(tests);

    // 趣味霓虹梗灯箱：带稳固底座立柱 + 放大清晰度 + 克制亮度防日落过曝
    const makeMemeBox = (key, size, x, y, z, ry, rimCol, label) => {
      const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry;
      grp.add(box(size + 0.22, size + 0.22, 0.14, anodized, 0, 0, -0.05));
      grp.add(box(size + 0.26, 0.045, 0.17, neon(rimCol, 2.2), 0, size * 0.5 + 0.11, 0));
      grp.add(box(size + 0.26, 0.045, 0.17, neon(rimCol, 2.2), 0, -size * 0.5 - 0.11, 0));
      const postH = Math.max(0.2, y - size * 0.5 - 0.1);
      grp.add(box(0.16, postH, 0.16, obsidian, 0, -size * 0.5 - 0.1 - postH * 0.5, -0.05));
      const pic = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ map: extraTex(key, { srgb: true, accent: rimCol }), color: new THREE.Color('#e2e8f0') })
      );
      pic.position.z = 0.035;
      grp.add(pic);
      if (label) {
        const lm = glowText(label, '#ffe8b8', size * 1.12, 0.3, 'monospace');
        lm.position.set(0, -size * 0.5 - 0.32, 0.05);
        grp.add(lm);
      }
      g.add(grp);
    };
    makeMemeBox('memes/tired-whale-rice.webp', 2.08, 6.05, 2.38, 2.85, -0.34, acc, 'MIDNIGHT CODING');
    makeMemeBox('memes/bully-fish.webp', 1.68, -6.05, 2.15, 2.9, 0.32, '#4cc9f0', 'GENTLE WITH AI');

    const cOn = new THREE.Color(), green = new THREE.Color('#4effa6');
    let lastStrike = 0;
    anim.push((t, dt = 1 / 60) => {
      cap.rotation.y = t * 0.7; cap.position.y = 10.65 + Math.sin(t * 1.5) * 0.18;
      coreGlow.material.uniforms.uTime.value = t;
      cubeGrp.rotation.y = t * 0.28; wire2.rotation.x = -t * 0.65;
      // 溶解上升的体素余烬
      for (let i = 0; i < VN; i++) {
        const v = vData[i];
        const p = (t * v.spd + v.phase) % 1;
        const sc = Math.max(0.01, (1 - p) * 1.1);
        _m4.compose(
          _v3.set(4.1 + v.x * (1 + p * 0.55), 2.1 + p * 5.2, 1.2 + v.z * (1 + p * 0.55)),
          _q.setFromEuler(_e.set(t * v.spin, t * v.spin * 0.7, 0)),
          _s3.setScalar(sc)
        );
        voxels.setMatrixAt(i, _m4);
        voxels.setColorAt(i, vcOn.setRGB(3.2 * (1 - p * 0.4), 1.4 * (1 - p * 0.7), 0.25 * (1 - p)));
      }
      voxels.instanceMatrix.needsUpdate = true; voxels.instanceColor.needsUpdate = true;

      // 液压锤冲压循环 + 准确世界坐标火花
      const cyc = (t * 0.95) % 1;
      const stroke = cyc < 0.72 ? Math.sin(cyc / 0.72 * Math.PI * 0.5) * 0.85 : 0.85 - Math.pow((cyc - 0.72) / 0.28, 2) * 1.98;
      ram.position.y = 2.75 + stroke;
      hot.material.color.setRGB(3.6 + Math.sin(t * 10) * 0.6, 1.35, 0.22);
      if (cyc > 0.96 && t - lastStrike > 0.6) {
        lastStrike = t;
        g.localToWorld(_v3.set(-4.35, 1.9, 1.45));
        const wx = _v3.x, wy = _v3.y, wz = _v3.z;
        for (let i = 0; i < 28; i++) {
          spawn(wx + (Math.random() - 0.5) * 0.5, wy, wz + (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 7.5, 2.2 + Math.random() * 5.2, (Math.random() - 0.5) * 7.5,
            0.5 + Math.random() * 0.6, 0.16, 6.2, 2.7, 0.5, 9, 0.6, 1.1);
        }
      }
      // 51 面测试盾牌充能波
      const lit = Math.floor((t * 10) % (SN + 14));
      for (let i = 0; i < SN; i++) {
        shields.setColorAt(i, i <= lit ? cOn.copy(green).multiplyScalar(i === lit ? 4.2 : 1.75) : cOn.setRGB(0.1, 0.2, 0.15));
      }
      shields.instanceColor.needsUpdate = true;
      if (Math.random() < dt * 20) {
        g.localToWorld(_v3.set((Math.random() - 0.5) * 2.8, 1.2 + Math.random() * 7.5, (Math.random() - 0.5) * 2.8));
        spawn(_v3.x, _v3.y, _v3.z, (Math.random() - 0.5) * 0.7, 1.5 + Math.random() * 2.2, (Math.random() - 0.5) * 0.7,
          1.3 + Math.random(), 0.2, 4.8, 2.1, 0.45, -0.5, 0.3, 1.2);
      }
    });
    uplight(g, acc, -2.1, 2.8, 0.1, 0.9); uplight(g, '#ff6d1c', 2.1, 2.8, -0.1, 0.9);
    plaque(g, st, -2.2, 5.2, 0.28);
  },

  /* ACT III · M6 精雕细琢：玻璃幕墙演播塔 + 光纤脉冲束 + 云台碟形天线 + 双语侧栏 + hero-dark */
  tower(g, acc, anim, st) {
    plinth(g, acc, 4.4, 48);

    // 建筑玻璃幕墙主塔（拉丝钛外骨骼 + 半透明吸烟蓝玻璃核心）
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.85, 10.6, 8),
      glassPaneMat('#88d6ff', 0.36)
    );
    core.position.y = 5.75;
    const innerGlow = cyl(0.22, 0.72, 10.2, 12, holoShaderMat(acc, { opacity: 0.45, scan: 62 }), 0, 5.55, 0);
    g.add(core, innerGlow);

    // 四向锥形外骨骼钛金属翅肋
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      const p0 = new THREE.Vector3(Math.sin(a) * 2.15, 0.45, Math.cos(a) * 2.15);
      const p1 = new THREE.Vector3(Math.sin(a) * 1.48, 4.4, Math.cos(a) * 1.48);
      const p2 = new THREE.Vector3(Math.sin(a) * 0.52, 11.0, Math.cos(a) * 0.52);
      const finCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(finCurve, 20, 0.14, 6, false), brushedSteel));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(finCurve, 20, 0.03, 6, false), neon(k % 2 ? '#ffd86b' : acc, 2.2)));
    }
    // 两层悬挑玻璃观景演播平台 + 航空灯
    const blinkers = [];
    for (const [y, R] of [[3.85, 2.05], [7.35, 1.35]]) {
      g.add(cyl(R, R + 0.1, 0.18, 24, anodized, 0, y, 0));
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.34, 24, 1, true), glassPaneMat('#c8eeff', 0.28)).translateY(y + 0.26));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 8, 36), neon(acc, 2.2));
      rim.rotation.x = Math.PI / 2; rim.position.y = y + 0.43; g.add(rim);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: hdr('#ff3238', 4.0) }));
        b.position.set(Math.cos(a) * R, y + 0.52, Math.sin(a) * R);
        g.add(b); blinkers.push(b);
      }
    }
    // 尖塔发射天线 + 广播波纹
    g.add(cyl(0.06, 0.12, 2.4, 8, brushedSteel, 0, 12.15, 0));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), neon('#ffffff', 4.8)); tip.position.y = 13.4;
    g.add(tip);
    // 纤细无线电脉冲波纹（RingGeometry 细刃替代缩放后变粗的圆环甜甜圈）
    const rings = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.972, 1.0, 64), new THREE.MeshBasicMaterial({
        color: hdr(i % 2 ? '#ffd86b' : acc, 1.9), transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
      }));
      r.rotation.x = Math.PI / 2; r.position.y = 13.4;
      g.add(r); rings.push(r);
    }

    // 上升光纤脉冲数据流（InstancedMesh 青/金高速流光，象征 336MB: 74s → 0.6s）
    const PN = 36;
    const pulses = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.85, 0.075), new THREE.MeshBasicMaterial({ color: 0xffffff }), PN);
    const pMeta = Array.from({ length: PN }, (_, i) => ({
      ang: (i % 6) * (Math.PI * 2 / 6), off: i / PN, spd: 0.36 + (i % 4) * 0.11, isGold: i % 3 === 0
    }));
    const pc = new THREE.Color();
    pulses.frustumCulled = false; g.add(pulses);
    const speedTag = glowText('336MB: 74s → 0.6s', '#ffd86b', 3.7, 0.44, 'monospace');
    speedTag.position.set(-3.4, 5.4, 1.35); speedTag.rotation.y = 0.28;
    g.add(speedTag);

    // 双云台精密卫星抛物面天线
    const dishes = [];
    for (const s of [-1, 1]) {
      const d = new THREE.Group(); d.position.set(s * 1.48, 8.15, 0.15);
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 24, 12, 0, Math.PI * 2, 0, 0.78),
        new THREE.MeshStandardMaterial({ color: 0xf0f4fa, roughness: 0.28, metalness: 0.5, side: THREE.DoubleSide })
      );
      dish.rotation.z = s * Math.PI / 2; dish.position.x = s * 0.14;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.025, 8, 28), neon(acc, 2.2));
      rim.rotation.y = Math.PI / 2; rim.position.x = s * 0.68;
      const feed = tube(new THREE.Vector3(s * 0.16, 0, 0), new THREE.Vector3(s * 0.86, 0, 0), 0.022, brushedSteel);
      const lnb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), neon(acc, 3.2)); lnb.position.x = s * 0.88;
      d.add(dish, rim, feed, lnb, cyl(0.06, 0.07, 0.55, 8, anodized, 0, -0.35, 0));
      g.add(d); dishes.push(d);
    }

    // 浮空双语磨砂玻璃右侧栏（中 ↔ EN 交叉淡入切换）
    const makeSideTex = (isEn) => canvasTex(320, 560, (c, w, h) => {
      rr(c, 4, 4, w - 8, h - 8, 26);
      const bg = c.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, 'rgba(18,32,56,0.88)'); bg.addColorStop(1, 'rgba(30,62,102,0.72)');
      c.fillStyle = bg; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(200,235,255,0.9)'; c.stroke();
      const tabs = isEn ? ['WALL', 'GLASS', 'AUDIO'] : ['壁纸', '外观', '播放'];
      tabs.forEach((tb, k) => {
        c.fillStyle = k === 0 ? acc : 'rgba(255,255,255,0.22)';
        rr(c, 18 + k * 96, 22, 88, 42, 12); c.fill();
        c.fillStyle = '#fff'; c.font = '700 20px sans-serif'; c.textAlign = 'center';
        c.fillText(tb, 62 + k * 96, 49);
      });
      c.textAlign = 'left';
      const labels = isEn ? ['OPACITY', 'BLUR', 'SPEED', 'TINT', 'PARALLAX', 'LANG: EN'] : ['不透明度', '模糊强度', '播放速度', '主题色调', '鼠标视差', '语言: 中文'];
      labels.forEach((lb, k) => {
        const y = 104 + k * 72;
        c.fillStyle = 'rgba(235,245,255,0.94)'; c.font = '700 20px sans-serif'; c.fillText(lb, 24, y);
        c.fillStyle = 'rgba(255,255,255,0.22)'; rr(c, 24, y + 16, w - 48, 12, 6); c.fill();
        c.fillStyle = k === 5 ? '#ffd86b' : acc;
        rr(c, 24, y + 16, (w - 48) * (0.32 + ((k * 37) % 58) / 100), 12, 6); c.fill();
      });
    });
    const sideGrp = new THREE.Group(); sideGrp.position.set(3.55, 4.45, 2.05); sideGrp.rotation.y = -0.2;
    sideGrp.add(new THREE.Mesh(new THREE.PlaneGeometry(2.38, 4.18), glassPaneMat('#1e3d62', 0.34)));
    const sideZh = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 3.96), new THREE.MeshBasicMaterial({ map: makeSideTex(false), transparent: true, color: new THREE.Color('#eef5fc'), depthWrite: false, side: THREE.DoubleSide }));
    const sideEn = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 3.96), new THREE.MeshBasicMaterial({ map: makeSideTex(true), transparent: true, opacity: 0, color: new THREE.Color('#eef5fc'), depthWrite: false, side: THREE.DoubleSide }));
    sideZh.position.z = 0.03; sideEn.position.z = 0.04;
    sideGrp.add(sideZh, sideEn);
    g.add(sideGrp);

    // 浮空 `中 / EN / 文 / Aa` 双语字符（加深描边对比，亮天空下同样清晰）
    const glyphs = ['中', 'EN', '文', 'Aa'].map((ch, i) => {
      const m = glowText(ch, i % 2 ? '#ffc840' : '#0ea5e9', 1.38, 1.38, 'sans-serif');
      g.add(m); return m;
    });

    // 底座正面横幅：真实 `hero-dark.webp`（1440×560 宽幅 2.57:1 比例）
    const hdTex = extraTex('hero-dark.webp', {
      srgb: true, accent: acc,
      fallbackDraw: (c, w, h) => {
        const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0b1428'); gr.addColorStop(1, '#182b4d');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = '#38bdf8'; c.font = '800 32px monospace'; c.textAlign = 'center';
        c.fillText('DSH // WALLPAPER ENGINE', w / 2, h / 2 + 10);
      }
    });
    const podium = new THREE.Group(); podium.position.set(0, 1.38, 2.85);
    podium.add(box(4.78, 1.94, 0.22, obsidian, 0, 0, -0.08));
    podium.add(box(4.84, 0.04, 0.25, neon(acc, 2.4), 0, 0.98, 0));
    podium.add(box(4.84, 0.04, 0.25, neon('#ffd86b', 2.0), 0, -0.98, 0));
    const hdFace = new THREE.Mesh(new THREE.PlaneGeometry(4.56, 1.77), new THREE.MeshBasicMaterial({ map: hdTex, color: hdr('#ffffff', 1.18) }));
    hdFace.position.z = 0.045;
    podium.add(hdFace);
    g.add(podium);

    anim.push(t => {
      innerGlow.material.uniforms.uTime.value = t;
      for (let i = 0; i < rings.length; i++) {
        const p = (t * 0.45 + i / rings.length) % 1;
        rings[i].scale.setScalar(0.35 + p * 6.2);
        rings[i].material.opacity = (1 - p) * 0.42;
      }
      blinkers.forEach((b, i) => { b.visible = ((t * 1.25 + i * 0.17) % 1) < 0.5; });
      dishes.forEach((d, i) => { d.rotation.y = Math.sin(t * 0.35 + i * 1.9) * 0.58; });
      // 光纤脉冲自底座高速射向塔尖
      for (let i = 0; i < PN; i++) {
        const pm = pMeta[i];
        const u = (t * pm.spd + pm.off) % 1;
        const y = 0.65 + u * 10.6;
        const r = 1.65 - u * 1.28;
        setInst(pulses, i, Math.cos(pm.ang) * r, y, Math.sin(pm.ang) * r, 1, 0.7 + (1 - u) * 0.6, 1, -pm.ang);
        pulses.setColorAt(i, pm.isGold ? pc.setRGB(2.6, 2.0, 0.65) : pc.setRGB(0.45, 2.2, 3.0));
      }
      pulses.instanceMatrix.needsUpdate = true; pulses.instanceColor.needsUpdate = true;
      // 双语侧栏平滑切换
      const mixEn = Math.min(1, Math.max(0, Math.sin(t * 0.55) * 1.6 + 0.5));
      sideZh.material.opacity = 1 - mixEn;
      sideEn.material.opacity = mixEn;
      sideGrp.position.y = 4.45 + Math.sin(t * 0.85) * 0.14;
      glyphs.forEach((m, i) => {
        const a = t * 0.58 + i * Math.PI / 2;
        m.position.set(Math.cos(a) * 3.1, 9.2 + Math.sin(t * 1.2 + i) * 0.38, Math.sin(a) * 3.1);
        faceCamera(m, g);
        m.material.opacity = 0.5 + 0.5 * Math.sin(t * 1.45 + i * 1.6);
      });
    });
    uplight(g, acc, -2.6, 2.5, 0.1, 0.8); uplight(g, '#ffd86b', 2.6, 2.5, -0.1, 0.65);
    plaque(g, st, -4.1, 3.6, 0.32);
  },
