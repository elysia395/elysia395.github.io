  /* ACT III · 百花齐放：11 只真实模型娘亚克力立牌旋转木马 + 求星全息牌 */
  carousel(g, acc, anim, st) {
    const M = mb_mats();
    const spin = new THREE.Group(); spin.position.y = 1.05;
    const R_STAND = 5.05;
    const stageDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 6.2, 0.56, 64),
      M.obsidian
    );
    stageDeck.position.y = 0.62;
    const stageTrim = new THREE.Mesh(new THREE.TorusGeometry(5.96, 0.065, 10, 96), M.champagne);
    stageTrim.rotation.x = Math.PI / 2; stageTrim.position.y = 0.90;
    const stageMirror = new THREE.Mesh(
      new THREE.CylinderGeometry(5.55, 5.55, 0.08, 64),
      new THREE.MeshPhysicalMaterial({ color: 0x161224, metalness: 0.9, roughness: 0.07, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.75 })
    );
    stageMirror.position.y = 0.92;
    const ledRingLow = new THREE.Mesh(new THREE.TorusGeometry(6.18, 0.04, 8, 96), neon(acc, 2.2));
    ledRingLow.rotation.x = Math.PI / 2; ledRingLow.position.y = 0.36;
    const ledRingTop = new THREE.Mesh(new THREE.TorusGeometry(5.48, 0.03, 8, 96), neon('#ffd859', 1.8));
    ledRingTop.rotation.x = Math.PI / 2; ledRingTop.position.y = 0.97;
    g.add(stageDeck, stageTrim, stageMirror, ledRingLow, ledRingTop);
    plinth(g, acc, 5.8, 48);
    mb_contactShadow(g, 7.6, 7.6, 0.58, 0.03);

    // 中心镜面玫瑰曜石柱 + 11 条香槟金鳍片
    const colCore = cyl(1.08, 1.24, 6.1, 24, new THREE.MeshPhysicalMaterial({ color: 0x261224, roughness: 0.16, metalness: 0.88, clearcoat: 0.9, envMapIntensity: 1.7 }), 0, 3.05, 0);
    spin.add(colCore);
    for (const [y, r, h] of [[0.14, 1.48, 0.22], [1.4, 1.32, 0.1], [4.75, 1.22, 0.1], [5.95, 1.42, 0.24]]) {
      spin.add(cyl(r, r * 1.04, h, 32, M.brass, 0, y, 0));
    }
    const finGeo = new THREE.BoxGeometry(0.055, 5.75, 0.28);
    const fins = new THREE.InstancedMesh(finGeo, M.champagne, 11);
    const stripGeo = new THREE.BoxGeometry(0.025, 5.4, 0.03);
    const colStrips = new THREE.InstancedMesh(stripGeo, neon(acc, 1.9), 11);
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2;
      _m4.compose(_v3.set(Math.cos(a) * 1.22, 3.05, Math.sin(a) * 1.22), _q.setFromEuler(_e.set(0, -a + Math.PI / 2, 0)), _s3.set(1, 1, 1));
      fins.setMatrixAt(i, _m4);
      _m4.compose(_v3.set(Math.cos(a) * 1.36, 3.05, Math.sin(a) * 1.36), _q.setFromEuler(_e.set(0, -a + Math.PI / 2, 0)), _s3.set(1, 1, 1));
      colStrips.setMatrixAt(i, _m4);
    }
    fins.frustumCulled = colStrips.frustumCulled = false;
    spin.add(fins, colStrips);

    // 11 只真实透明模型娘立牌（10 内置 + 第 11 只初代女仆 maid）
    const MASCOTS = [
      { key: 'mascots/claude.webp',   en: 'CLAUDE',   zh: '克劳德', tint: '#fb923c', ar: 324 / 384 },
      { key: 'mascots/deepseek.webp', en: 'DEEPSEEK', zh: '深求娘', tint: '#58c4ff', ar: 330 / 384 },
      { key: 'mascots/gemini.webp',   en: 'GEMINI',   zh: '双子星', tint: '#60a5fa', ar: 296 / 384 },
      { key: 'mascots/glm.webp',      en: 'GLM',      zh: '智谱娘', tint: '#34d399', ar: 308 / 384 },
      { key: 'mascots/gpt.webp',      en: 'GPT',      zh: '小G',    tint: '#8fd6a0', ar: 320 / 384 },
      { key: 'mascots/grok.webp',     en: 'GROK',     zh: '格洛克', tint: '#f87171', ar: 311 / 384 },
      { key: 'mascots/kimi.webp',     en: 'KIMI',     zh: '基米',   tint: '#a78bfa', ar: 299 / 384 },
      { key: 'mascots/phoebe.webp',   en: 'PHOEBE',   zh: '菲比',   tint: '#ffd859', ar: 283 / 384 },
      { key: 'mascots/qwen.webp',     en: 'QWEN',     zh: '千问娘', tint: '#818cf8', ar: 307 / 384 },
      { key: 'mascots/whale.webp',    en: 'WHALE',    zh: '鲸御姐', tint: '#38bdf8', ar: 384 / 576 },
      { key: 'mascots/maid.webp',     en: 'MAID · 初', zh: '初代女仆', tint: '#f472b6', ar: 1192 / 1320 }
    ];
    const poleGeo = new THREE.CylinderGeometry(0.036, 0.036, 5.95, 10);
    const poles = new THREE.InstancedMesh(poleGeo, M.brass, 11);
    const baseRingGeo = new THREE.TorusGeometry(0.82, 0.028, 6, 32);
    const basePucks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.78, 0.88, 0.14, 24), M.obsidian, 11);
    const standees = [];
    MASCOTS.forEach((mc, i) => {
      const a = i / 11 * Math.PI * 2;
      const px = Math.cos(a) * R_STAND, pz = Math.sin(a) * R_STAND;
      setInst(poles, i, Math.cos(a) * (R_STAND - 0.56), 2.98, Math.sin(a) * (R_STAND - 0.56));
      setInst(basePucks, i, px, 0.07, pz);
      const sd = mb_standee(mc.key, mc.zh, mc.en, mc.tint, 2.04, 2.86, mc.ar);
      sd.position.set(px, 0.28, pz);
      sd.rotation.y = -a + Math.PI / 2;
      const haloRing = new THREE.Mesh(baseRingGeo, neon(mc.tint, 1.95));
      haloRing.rotation.x = Math.PI / 2; haloRing.position.set(px, 0.16, pz);
      spin.add(sd, haloRing);
      standees.push(sd);
    });
    poles.frustumCulled = basePucks.frustumCulled = false;
    spin.add(poles, basePucks);
    g.add(spin);

    // 穹顶：优雅通透的烟熏玻璃穹顶 + 11 根香槟金拱肋 + 暖色跑马灯
    const domeY = 7.05;
    const domePts = [];
    for (let k = 0; k <= 18; k++) {
      const u = k / 18;
      const r = 6.0 * Math.cos(u * Math.PI * 0.46) + 0.32;
      const y = Math.sin(u * Math.PI * 0.46) * 2.48;
      domePts.push(new THREE.Vector2(r, y));
    }
    const domeShell = new THREE.Mesh(
      new THREE.LatheGeometry(domePts, 44),
      new THREE.MeshPhysicalMaterial({ color: 0x261630, metalness: 0.22, roughness: 0.09, transparent: true, opacity: 0.42, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.85, side: THREE.DoubleSide, depthWrite: false })
    );
    domeShell.position.y = domeY;
    const domeGlow = new THREE.Mesh(new THREE.TorusGeometry(6.05, 0.055, 10, 96), neon(acc, 1.7));
    domeGlow.rotation.x = Math.PI / 2; domeGlow.position.y = domeY + 0.02;
    const eaveBand = cyl(6.06, 6.2, 0.46, 64, M.obsidian, 0, domeY - 0.18, 0);
    const eaveTrim = new THREE.Mesh(new THREE.TorusGeometry(6.14, 0.05, 8, 96), M.champagne);
    eaveTrim.rotation.x = Math.PI / 2; eaveTrim.position.y = domeY - 0.42;
    const ribGroup = new THREE.Group(); ribGroup.position.y = domeY;
    const ribCurve = new THREE.CatmullRomCurve3(
      Array.from({ length: 12 }, (_, k) => {
        const u = k / 11;
        return new THREE.Vector3(6.1 * Math.cos(u * Math.PI * 0.46) + 0.22, Math.sin(u * Math.PI * 0.46) * 2.52, 0);
      })
    );
    const ribGeo = new THREE.TubeGeometry(ribCurve, 22, 0.048, 6, false);
    for (let k = 0; k < 11; k++) {
      const rib = new THREE.Mesh(ribGeo, M.champagne);
      rib.rotation.y = k / 11 * Math.PI * 2;
      ribGroup.add(rib);
    }
    const bulbPts = Array.from({ length: 44 }, (_, k) => {
      const a = k / 44 * Math.PI * 2;
      return { x: Math.cos(a) * 6.24, y: domeY - 0.16, z: Math.sin(a) * 6.24, r: 0.088 };
    });
    bulbString(g, bulbPts, '#ffe6b0', anim, 'chase');
    const astrolabe = new THREE.Group(); astrolabe.position.y = domeY + 3.05;
    const aRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 48), M.champagne);
    const aRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 8, 40), neon(acc, 2.0));
    aRing2.rotation.x = Math.PI / 3;
    const finial = new THREE.Mesh(starGeo, goldMat); finial.scale.setScalar(0.68);
    astrolabe.add(aRing1, aRing2, finial);
    g.add(domeShell, domeGlow, eaveBand, eaveTrim, ribGroup, astrolabe);

    // 底座铭牌标题
    const header = glowText('11 MASCOTS · 3D CAROUSEL · v1.3.3', '#ffe4c4', 6.4, 0.58, 'monospace');
    header.position.set(0, 0.66, 6.52);
    g.add(box(6.7, 0.74, 0.18, M.obsidian, 0, 0.66, 6.40), box(6.84, 0.05, 0.24, M.champagne, 0, 1.05, 6.40), header);

    // 彩蛋全息牌：「求个star喵!」（当晚撤回的求星按钮，偏右朝镜头正对展示，不遮中心立柱）
    const starCard = new THREE.Group();
    starCard.position.set(-7.15, 3.35, 4.75);
    starCard.rotation.y = -0.18;
    const starTex = mb_extraTex('update-notice-star.webp', tex => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#121830'; ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#ffd859'; ctx.lineWidth = 10; rr(ctx, 18, 18, 476, 476, 36); ctx.stroke();
      ctx.fillStyle = '#ffd859'; ctx.font = '800 62px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('★ 求个star喵!', 256, 250);
      ctx.fillStyle = '#e2ecff'; ctx.font = '600 28px monospace'; ctx.fillText('v1.3.3 WITHDRAWN', 256, 325);
      tex.image = c; tex.needsUpdate = true;
    });
    const scFrame = box(2.85, 2.85, 0.1, M.obsidian, 0, 0, -0.06);
    const scTrim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.92, 2.92, 0.12)), new THREE.LineBasicMaterial({ color: hdr('#ffd859', 2.4) }));
    const scFace = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 2.58), new THREE.MeshBasicMaterial({ map: starTex, color: hdr('#ffffff', 1.15) }));
    scFace.position.z = 0.01;
    const scBack = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 2.58), new THREE.MeshBasicMaterial({ color: hdr('#ffd859', 0.16), transparent: true, opacity: 0.25 }));
    scBack.position.z = -0.12; scBack.rotation.y = Math.PI;
    const scTag = glowText('★ 求个star喵! · 当晚撤回', '#ffd859', 3.1, 0.44, 'sans-serif');
    scTag.position.set(0, 1.72, 0.04);
    const scSub = glowText('v1.3.3 SIDEBAR EASTER EGG', acc, 2.6, 0.28, 'monospace');
    scSub.position.set(0, -1.68, 0.04);
    starCard.add(scFrame, scTrim, scFace, scBack, scTag, scSub);
    const scPed = cyl(0.14, 0.22, 1.65, 16, M.titanium, -7.15, 0.82, 4.75);
    const scPad = cyl(0.85, 1.0, 0.16, 24, M.obsidian, -7.15, 0.08, 4.75);
    const scRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.025, 6, 36), neon('#ffd859', 2.2));
    scRing.rotation.x = Math.PI / 2; scRing.position.set(-7.15, 0.18, 4.75);
    g.add(starCard, scPed, scPad, scRing);

    // 柔和体积上射灯
    const c1 = mb_spotCone(acc, 11, 2.2, 0.35, 0.11); c1.position.set(-5.8, 0.2, 4.8); c1.rotation.z = -0.22;
    const c2 = mb_spotCone('#ffd859', 11, 2.2, 0.35, 0.10); c2.position.set(5.8, 0.2, 4.8); c2.rotation.z = 0.22;
    g.add(c1, c2);

    anim.push(t => {
      spin.rotation.y = t * 0.34;
      ribGroup.rotation.y = spin.rotation.y;
      for (let i = 0; i < 11; i++) {
        standees[i].position.y = 0.28 + Math.sin(t * 1.9 + i * 0.85) * 0.24;
      }
      astrolabe.rotation.y = t * 0.45;
      aRing2.rotation.z = t * 0.7;
      finial.rotation.y = -t * 0.9;
      starCard.position.y = 3.35 + Math.sin(t * 1.55) * 0.18;
      const blink = 0.92 + 0.26 * Math.sin(t * 3.8);
      scTrim.material.color.set('#ffd859').multiplyScalar(1.4 + 1.0 * Math.max(0, Math.sin(t * 2.2)));
      scFace.material.color.setScalar(blink);
    });
    uplight(g, acc, -5.8, 4.8, 0.18); uplight(g, acc, 5.8, 4.8, -0.18);
    plaque(g, st, 7.6, 4.6, -0.42);
  },

  /* ACT III · 架构史诗：双 A 字塔斜拉大桥 + 八枚 3D 玻璃引擎核心舱 */
  bridge(g, acc, anim, st) {
    const M = mb_mats();
    mb_contactShadow(g, 15.2, 4.6, 0.56, 0.03);

    // 雕塑感钢桁架桥面
    g.add(
      box(26.2, 0.62, 3.1, M.obsidian, 0, 1.05, 0),
      box(26.4, 0.14, 3.28, M.titanium, 0, 1.40, 0),
      box(26.0, 0.12, 0.12, neon(acc, 2.0), 0, 1.48, 1.62),
      box(26.0, 0.12, 0.12, neon(acc, 2.0), 0, 1.48, -1.62),
      box(25.4, 0.08, 0.22, neon('#ffb454', 1.5), 0, 0.68, 0.9),
      box(25.4, 0.08, 0.22, neon('#ffb454', 1.5), 0, 0.68, -0.9)
    );
    // 桥下沃伦桁架（InstancedMesh）
    const NT = 18;
    const struts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.95, 0.11), M.titanium, NT * 2);
    for (let i = 0; i < NT; i++) {
      const x = -11.8 + i * (23.6 / (NT - 1)), tilt = i % 2 ? 0.65 : -0.65;
      _m4.compose(_v3.set(x, 0.48, 1.25), _q.setFromEuler(_e.set(0, 0, tilt)), _s3.set(1, 1, 1));
      struts.setMatrixAt(i * 2, _m4);
      _m4.compose(_v3.set(x, 0.48, -1.25), _q.setFromEuler(_e.set(0, 0, tilt)), _s3.set(1, 1, 1));
      struts.setMatrixAt(i * 2 + 1, _m4);
    }
    struts.frustumCulled = false;
    g.add(struts);
    // 栏杆立柱（InstancedMesh）
    const NP = 64;
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, 0.72, 0.055), chrome, NP);
    for (let i = 0; i < NP; i++) setInst(posts, i, -12.6 + (i >> 1) * (25.2 / (NP / 2 - 1)), 1.82, i % 2 ? 1.52 : -1.52);
    posts.frustumCulled = false;
    g.add(posts, box(25.4, 0.055, 0.07, chrome, 0, 2.20, 1.52), box(25.4, 0.055, 0.07, chrome, 0, 2.20, -1.52));
    // 桥墩基础
    for (const x of [-11.4, -5.2, 5.2, 11.4]) {
      g.add(box(1.85, 0.68, 3.6, M.concrete, x, 0.34, 0), box(2.1, 0.14, 3.85, M.obsidian, x, 0.07, 0));
    }

    // 双 A 字斜拉索塔 + 脉冲同步斜拉索（单 shader 驱动追光）
    const cableU = { uTime: { value: 0 }, uColA: { value: new THREE.Color(acc) }, uColB: { value: new THREE.Color('#ffe0a0') } };
    const cableMat = new THREE.ShaderMaterial({
      uniforms: cableU,
      transparent: true, depthWrite: true,
      vertexShader: `varying vec2 vUv; varying float vPhase; attribute float aPhase;
        void main(){ vUv=uv; vPhase=aPhase; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime; uniform vec3 uColA, uColB; varying vec2 vUv; varying float vPhase;
        void main(){
          float pulse = pow(0.5 + 0.5 * sin((vUv.y * 8.0 - uTime * 3.4) + vPhase * 1.4), 22.0);
          float pulse2 = pow(0.5 + 0.5 * sin((vUv.y * 4.5 + uTime * 1.9) - vPhase), 28.0);
          vec3 col = mix(vec3(0.24, 0.27, 0.34), uColA * 0.55, 0.38) + uColB * pulse * 1.35 + uColA * pulse2 * 0.85;
          gl_FragColor = vec4(col, 0.72);
        }`
    });
    const navs = [];
    const cablePos = [], cableNrm = [], cableUv = [], cablePh = [], cableIdx = [];
    const pushCable = (a, b, r, phase) => {
      const geo = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 5, 1, false);
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const dir = new THREE.Vector3().subVectors(b, a).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const mat = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
      const base = cablePos.length / 3;
      const pAttr = geo.attributes.position, uAttr = geo.attributes.uv, v = new THREE.Vector3();
      for (let i = 0; i < pAttr.count; i++) {
        v.fromBufferAttribute(pAttr, i).applyMatrix4(mat);
        cablePos.push(v.x, v.y, v.z);
        cableNrm.push(0, 1, 0);
        cableUv.push(uAttr.getX(i), uAttr.getY(i));
        cablePh.push(phase);
      }
      if (geo.index) { for (const k of geo.index.array) cableIdx.push(base + k); }
      geo.dispose();
    };
    for (const s of [-1, 1]) {
      const px = s * 5.6;
      // 倾斜双腿 A-Frame
      for (const lz of [-1, 1]) {
        const leg = tube(new THREE.Vector3(px, 0.5, lz * 2.05), new THREE.Vector3(px, 14.3, lz * 0.42), 0.36, M.obsidian);
        g.add(leg);
        const legStrip = tube(new THREE.Vector3(px + s * 0.02, 1.4, lz * 2.24), new THREE.Vector3(px + s * 0.02, 13.8, lz * 0.66), 0.055, neon(acc, 1.9));
        g.add(legStrip);
      }
      // 塔冠 + 横梁
      g.add(
        box(1.15, 0.55, 2.7, M.obsidian, px, 5.4, 0),
        box(0.95, 0.52, 1.85, M.obsidian, px, 10.6, 0),
        box(1.2, 0.72, 1.35, M.champagne, px, 14.45, 0),
        cyl(0.05, 0.14, 1.6, 8, M.titanium, px, 15.6, 0)
      );
      const nav = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: hdr('#ff3b3b', 4.2) }));
      nav.position.set(px, 16.45, 0); g.add(nav); navs.push(nav);
      // 竖琴式双面斜拉索
      for (let k = 0; k < 7; k++) {
        const ay = 13.85 - k * 0.62;
        const outX = s * (7.3 + k * 1.02);
        const inX = s * (4.1 - k * 0.55);
        for (const lz of [-1, 1]) {
          pushCable(new THREE.Vector3(px, ay, lz * 0.52), new THREE.Vector3(outX, 1.45, lz * 1.52), 0.015, k + (s > 0 ? 0.5 : 0));
          pushCable(new THREE.Vector3(px, ay, lz * 0.52), new THREE.Vector3(inX, 1.45, lz * 1.52), 0.012, k * 0.8 + 3.0);
        }
      }
    }
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(cablePos, 3));
    cableGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cableNrm, 3));
    cableGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cableUv, 2));
    cableGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(cablePh, 1));
    cableGeo.setIndex(cableIdx);
    g.add(new THREE.Mesh(cableGeo, cableMat));

    // 高悬透明玻璃门架标题
    const headerBg = box(10.8, 1.45, 0.22, M.obsidian, 0, 11.4, 0.55);
    const headerTrim = box(11.0, 0.07, 0.28, M.champagne, 0, 12.16, 0.55);
    const headerTrimB = box(11.0, 0.07, 0.28, neon(acc, 2.2), 0, 10.64, 0.55);
    const txt = glowText('8 PACKS · 1 COMMAND · v1.4.0', '#ffe4b0', 10.2, 1.02, 'monospace');
    txt.position.set(0, 11.4, 0.72);
    g.add(headerBg, headerTrim, headerTrimB, txt);

    // 8 枚 3D 玻璃引擎核心舱
    const iconTex = mb_extraTex('icon.webp', tex => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#58c4ff'; ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#091022'; ctx.font = '800 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('WE', 64, 66);
      tex.image = c; tex.needsUpdate = true;
    });
    const PK = [['MAIN', '主包'], ['FONTS', '字体'], ['GLOW', '光效'], ['PARALLAX', '视差'], ['PET', '桌宠'], ['MEDIA', '媒体桥'], ['AVATAR', '头像'], ['ABOUT', '关于页']];
    const capGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.24, 24);
    const glassGeo = new THREE.CylinderGeometry(0.56, 0.56, 1.56, 24, 1, true);
    const coreGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.42, 16);
    const podRingGeo = new THREE.TorusGeometry(0.63, 0.028, 6, 32);
    const pods = PK.map(([en, zh], i) => {
      const tint = i === 0 ? '#ffd859' : acc;
      const pod = new THREE.Group();
      const shell = new THREE.Mesh(glassGeo, M.acrylic);
      const topCap = new THREE.Mesh(capGeo, M.obsidian); topCap.position.y = 0.88;
      const botCap = new THREE.Mesh(capGeo, M.obsidian); botCap.position.y = -0.88;
      const core = new THREE.Mesh(coreGeo, neon(tint, i === 0 ? 3.1 : 2.35));
      const ringA = new THREE.Mesh(podRingGeo, neon(tint, 2.2)); ringA.rotation.x = Math.PI / 2; ringA.position.y = 0.74;
      const ringB = new THREE.Mesh(podRingGeo, M.champagne); ringB.rotation.x = Math.PI / 2; ringB.position.y = -0.74;
      const iconBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshBasicMaterial({ map: iconTex, transparent: true, alphaTest: 0.02 }));
      iconBadge.position.set(0, 0.24, 0.62);
      const lblTex = canvasTex(256, 96, (c, w, h) => {
        rr(c, 4, 4, w - 8, h - 8, 16); c.fillStyle = 'rgba(10,14,24,0.94)'; c.fill();
        c.lineWidth = 5; c.strokeStyle = tint; c.stroke();
        c.fillStyle = tint; c.font = '800 30px monospace'; c.textAlign = 'center'; c.fillText(en, w / 2, 38);
        c.fillStyle = '#fff'; c.font = '700 28px sans-serif'; c.fillText(zh, w / 2, 74);
      });
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.51), new THREE.MeshBasicMaterial({ map: lblTex, transparent: true }));
      lbl.position.set(0, -0.44, 0.64);
      const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.14, 16), M.titanium);
      cradle.position.y = -1.04;
      pod.add(shell, topCap, botCap, core, ringA, ringB, iconBadge, lbl, cradle);
      const px = -10.5 + i * 3.0;
      pod.position.set(px, 2.86, 0.16);
      g.add(pod);
      return { pod, core, ringA, baseY: 2.86 };
    });

    const beamL = mb_spotCone(acc, 18, 2.8, 0.4, 0.09); beamL.position.set(-5.6, 0.2, 2.1);
    const beamR = mb_spotCone('#ffd859', 18, 2.8, 0.4, 0.09); beamR.position.set(5.6, 0.2, 2.1);
    g.add(beamL, beamR);

    anim.push(t => {
      cableU.uTime.value = t;
      const ph = (t * 0.65) % 5.0;
      pods.forEach(({ pod, core, ringA, baseY }, i) => {
        const order = i === 0 ? 7 : i - 1;
        const k = clamp((ph - order * 0.44) / 0.46, 0, 1);
        const lift = Math.sin(k * Math.PI);
        pod.position.y = baseY + lift * 0.82 + Math.sin(t * 2.0 + i * 0.8) * 0.06;
        pod.rotation.y = Math.sin(t * 0.7 + i) * 0.16;
        const pulse = 1.0 + lift * 1.15;
        core.scale.set(1 + lift * 0.18, 1, 1 + lift * 0.18);
        ringA.scale.setScalar(1 + lift * 0.12);
        core.material.color.set(i === 0 ? '#ffd859' : acc).multiplyScalar(pulse * 1.5);
      });
      navs.forEach((n, i) => { n.visible = ((t + i * 0.5) % 1.2) < 0.62; });
    });
    uplight(g, acc, -5.6, 2.1, 0.05); uplight(g, acc, 5.6, 2.1, -0.05);
    plaque(g, st, -15.4, 3.0, 0.45);
  },

  /* ACT IV · 声名远扬：全球榜单天空广场 + 水晶九包同心环 + 探索灯海 */
  trophy(g, acc, anim, st) {
    const M = mb_mats();
    mb_contactShadow(g, 9.8, 7.6, 0.56, 0.03);
    // 阶梯曜石大理石广场基座
    g.add(
      cyl(3.8, 4.4, 0.42, 12, M.obsidian, 0, 0.21, 0),
      cyl(2.85, 3.3, 0.9, 12, M.obsidian, 0, 0.86, 0),
      cyl(2.15, 2.55, 1.45, 12, new THREE.MeshPhysicalMaterial({ color: 0x161d2e, metalness: 0.78, roughness: 0.14, clearcoat: 0.9, envMapIntensity: 1.7 }), 0, 2.02, 0),
      cyl(2.3, 2.3, 0.14, 12, M.champagne, 0, 2.78, 0)
    );
    const baseLed1 = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.038, 6, 64), neon(acc, 2.1)); baseLed1.rotation.x = Math.PI / 2; baseLed1.position.y = 0.44;
    const baseLed2 = new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.04, 8, 64), neon('#ffd859', 2.2)); baseLed2.rotation.x = Math.PI / 2; baseLed2.position.y = 2.86;
    g.add(baseLed1, baseLed2);
    plinth(g, acc, 4.3, 12);

    // 雕塑感沟槽香槟金与水晶尖塔奖杯
    const cupGeo = new THREE.LatheGeometry([
      [0, 0], [1.05, 0], [1.08, 0.16], [0.5, 0.34], [0.28, 0.95], [0.34, 1.4],
      [0.62, 1.65], [1.28, 2.35], [1.58, 3.4], [1.72, 4.45], [1.62, 4.52],
      [1.46, 3.55], [1.14, 2.55], [0, 2.1]
    ].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const cup = new THREE.Mesh(cupGeo, M.champagne); cup.position.y = 2.84;
    // 外层透明水晶棱片
    const spireBlades = new THREE.Group(); spireBlades.position.y = 4.6;
    const bladeGeo = new THREE.CylinderGeometry(0.18, 0.56, 3.8, 3);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      const b = new THREE.Mesh(bladeGeo, new THREE.MeshPhysicalMaterial({ color: 0xc2e6ff, metalness: 0.18, roughness: 0.05, transparent: true, opacity: 0.46, clearcoat: 1.0, envMapIntensity: 2.0, depthWrite: false }));
      b.position.set(Math.cos(a) * 1.12, 1.35, Math.sin(a) * 1.12);
      b.rotation.z = -Math.cos(a) * 0.18; b.rotation.x = Math.sin(a) * 0.18;
      spireBlades.add(b);
    }
    for (const s of [-1, 1]) {
      const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.085, 10, 36, Math.PI * 1.35), M.champagne);
      hdl.position.set(s * 1.42, 5.45, 0); hdl.rotation.z = s < 0 ? 2.4 : -0.7; hdl.scale.set(0.85, 1.4, 1);
      g.add(hdl);
    }
    const star = new THREE.Mesh(starGeo, M.champagne); star.scale.setScalar(1.95); star.position.y = 9.05;
    g.add(cup, spireBlades, star);

    // 9 道纤细逆向同步旋转水晶锁步环（ADR-0016 · 9-PACK，突出中央金杯主体）
    const nineRings = [];
    for (let i = 0; i < 9; i++) {
      const r = 2.95 + i * 0.25;
      const mat = i % 3 === 0
        ? new THREE.MeshBasicMaterial({ color: hdr(acc, 1.35), transparent: true, opacity: 0.72 })
        : (i % 3 === 1 ? M.champagne : new THREE.MeshBasicMaterial({ color: hdr('#a8d8ff', 1.25), transparent: true, opacity: 0.66 }));
      const rg = new THREE.Mesh(new THREE.TorusGeometry(r, 0.017 + (i % 3 === 0 ? 0.005 : 0), 8, 64), mat);
      rg.position.y = 6.2 + (i - 4) * 0.28;
      rg.rotation.set(0.45 + i * 0.26, i * 0.55, (i % 2 ? 1 : -1) * 0.35);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), neon('#ffffff', 2.0));
      bead.position.x = r; rg.add(bead);
      g.add(rg);
      nineRings.push(rg);
    }

    // 桂冠金叶环（InstancedMesh）
    const LN = 44;
    const leaves = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), M.champagne, LN);
    for (let i = 0; i < LN; i++) {
      const s = i < LN / 2 ? -1 : 1, k = (i % (LN / 2)) / (LN / 2 - 1);
      const a = -Math.PI / 2 + s * (0.35 + k * 2.35), r = 2.55 + (i % 2) * 0.22;
      _m4.compose(_v3.set(Math.cos(a) * r, 9.05 + Math.sin(a) * r, 0.12), _q.setFromEuler(_e.set(0, 0, a + (i % 2 ? 0.55 : -0.55))), _s3.set(0.11, 0.35, 0.05));
      leaves.setMatrixAt(i, _m4);
    }
    leaves.frustumCulled = false; g.add(leaves);

    // 弧形高分全息榜单屏（#5 JS DAILY · #22 WEEKLY）
    const boardTex = canvasTex(1024, 384, (c, w, h) => {
      rr(c, 8, 8, w - 16, h - 16, 26); c.fillStyle = 'rgba(7,14,32,0.88)'; c.fill();
      c.lineWidth = 5; c.strokeStyle = acc; c.stroke();
      c.fillStyle = '#ffd859'; c.font = '800 30px monospace'; c.textAlign = 'left';
      c.fillText('TRENDSHIFT · GLOBAL AWARDS', 42, 58);
      c.fillStyle = '#ffffff'; c.font = '900 112px monospace'; c.fillText('#5', 42, 185);
      c.fillStyle = '#7dd3fc'; c.font = '700 38px monospace'; c.fillText('JS DAILY', 235, 148);
      c.fillStyle = '#ffe5a0'; c.font = '700 36px monospace'; c.fillText('WEEKLY #22', 235, 198);
      c.fillStyle = 'rgba(200,220,255,0.85)'; c.font = '600 26px monospace'; c.fillText('ADR-0016 · 9-PACK LOCKSTEP', 42, 268);
      // 榜单柱状图
      const heights = [180, 152, 130, 112, 96];
      heights.forEach((bh, i) => {
        const bx = 630 + i * 70, by = 320 - bh;
        c.fillStyle = i === 4 ? '#ffd859' : 'rgba(96,165,250,0.6)';
        c.fillRect(bx, by, 44, bh);
        c.fillStyle = i === 4 ? '#ffd859' : '#cbd5e1'; c.font = '700 24px monospace'; c.textAlign = 'center';
        c.fillText('#' + (i + 1), bx + 22, by - 14);
      });
    });
    const curvedBoardGeo = new THREE.CylinderGeometry(8.8, 8.8, 2.7, 32, 1, true, Math.PI * 0.80, Math.PI * 0.40);
    const boardMesh = new THREE.Mesh(curvedBoardGeo, new THREE.MeshBasicMaterial({ map: boardTex, transparent: true, side: THREE.DoubleSide, color: hdr('#ffffff', 1.18) }));
    boardMesh.position.set(-2.6, 5.4, 3.6);
    // Flip UV horizontally so inner/outer readable toward camera (-Z)
    const bUv = boardMesh.geometry.attributes.uv;
    for (let i = 0; i < bUv.count; i++) bUv.setX(i, 1 - bUv.getX(i));
    const bPostL = box(0.22, 4.1, 0.22, M.titanium, -2.6 + Math.sin(Math.PI * 1.14) * 8.8, 2.05, 3.6 + Math.cos(Math.PI * 1.14) * 8.8);
    const bPostR = box(0.22, 4.1, 0.22, M.titanium, -2.6 + Math.sin(Math.PI * 0.86) * 8.8, 2.05, 3.6 + Math.cos(Math.PI * 0.86) * 8.8);
    const trophyTag = glowText('#5', '#ffd859', 2.8, 1.3, 'monospace'); trophyTag.position.set(0, 1.9, 2.5);
    const topBanner = glowText('TRENDSHIFT · JS DAILY · 9-PACK', acc, 7.6, 0.68, 'monospace'); topBanner.position.set(0, 11.4, 0);
    g.add(boardMesh, bPostL, bPostR, trophyTag, topBanner);

    // 副玻璃牌：真实 guide/pet-step1.webp（pet-link 桌宠联动指南）
    const guideTex = mb_extraTex('guide/pet-step1.webp', tex => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 384;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0e172a'; ctx.fillRect(0, 0, 512, 384);
      ctx.strokeStyle = acc; ctx.lineWidth = 8; rr(ctx, 12, 12, 488, 360, 22); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '800 40px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PET-LINK 桌宠联动', 256, 192);
      tex.image = c; tex.needsUpdate = true;
    });
    const guideGroup = new THREE.Group();
    guideGroup.position.set(6.4, 2.75, 2.7); guideGroup.rotation.y = -0.38;
    const guideFace = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 2.15), new THREE.MeshBasicMaterial({ map: guideTex, color: hdr('#ffffff', 1.12) }));
    guideFace.position.z = 0.05;
    guideGroup.add(
      box(3.05, 2.35, 0.08, M.obsidian, 0, 0, -0.02),
      new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.1, 2.4, 0.1)), new THREE.LineBasicMaterial({ color: hdr(acc, 1.9) })),
      guideFace,
      glowText('PET-LINK · v1.4.2 GUIDE', acc, 2.9, 0.36, 'monospace').translateY(1.42)
    );
    g.add(guideGroup, cyl(0.11, 0.16, 1.65, 12, M.titanium, 6.4, 0.82, 2.7));

    // 4 束柔和体积探照灯切入飞雪
    const beams = [];
    const beamDefs = [[-6.2, 2.4, '#ffd859', 0.13], [-3.2, 2.8, '#8ec5ff', 0.12], [3.2, 2.8, '#8ec5ff', 0.12], [6.2, 2.4, '#ffd859', 0.13]];
    for (const [bx, bz, col, op] of beamDefs) {
      const bm = mb_spotCone(col, 34, 3.6, 0.4, op);
      bm.position.set(bx, 0.28, bz);
      g.add(bm, cyl(0.42, 0.56, 0.52, 16, M.obsidian, bx, 0.26, bz));
      beams.push(bm);
    }

    anim.push(t => {
      star.rotation.y = t * 0.6;
      star.position.y = 9.05 + Math.sin(t * 1.45) * 0.22;
      spireBlades.rotation.y = -t * 0.25;
      leaves.rotation.y = Math.sin(t * 0.55) * 0.22;
      nineRings.forEach((rg, i) => {
        rg.rotation.y = t * (i % 2 ? -0.45 : 0.45) * (0.75 + i * 0.08);
        rg.rotation.z += 0.002 * (i % 2 ? 1 : -1);
      });
      beams.forEach((b, i) => {
        b.rotation.z = Math.sin(t * 0.42 + i * 1.6) * 0.48;
        b.rotation.x = Math.cos(t * 0.31 + i * 1.1) * 0.22;
      });
      if (Math.random() < 0.14) {
        g.getWorldPosition(_v3);
        const c = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)], col = _cTmp.set(c);
        spawn(_v3.x + (Math.random() - 0.5) * 9, 13 + Math.random() * 5, _v3.z + (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 1.1, -0.5, (Math.random() - 0.5) * 1.1, 3.6, 0.13, col.r * 2.2, col.g * 2.2, col.b * 2.2, 0.5, 0.35, 0.75);
      }
    });
    uplight(g, acc, -2.5, 2.8, 0.12); uplight(g, '#ffd859', 2.5, 2.8, -0.12);
    plaque(g, st, 4.9, 4.2, -0.36);
  },

  /* ACT IV · 星海直通：赛博冬夜集装箱港 + 双龙门吊 + 实时壁纸舱 + 扫码门 */
  harbor(g, acc, anim, st) {
    const M = mb_mats();
    mb_contactShadow(g, 14.5, 9.5, 0.58, 0.02);
    // 码头水泥平台 + 警戒沿边（与左侧港池完全分离，防船体穿模）
    g.add(box(14.2, 0.44, 9.6, M.concrete, 2.5, 0.22, -0.4), box(14.4, 0.14, 0.26, neon('#ffd859', 1.25), 2.5, 0.46, 4.4));
    for (const bx of [-3.6, -0.4, 2.8, 6.0, 8.8]) {
      g.add(cyl(0.14, 0.18, 0.42, 12, M.obsidian, bx, 0.65, 4.05), cyl(0.2, 0.2, 0.08, 12, M.obsidian, bx, 0.86, 4.05));
    }

    // 现代条纹海岸灯塔 + 长距离体积青光束
    const stripeTex = canvasTex(128, 512, (c, w, h) => {
      for (let k = 0; k < 10; k++) {
        c.fillStyle = k % 2 ? '#e8edf5' : '#c82d3e';
        c.fillRect(0, k * h / 10, w, h / 10 + 1);
      }
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, 0, 20, h);
    });
    const lhMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.34, metalness: 0.22, envMapIntensity: 1.15 });
    g.add(
      cyl(1.02, 2.05, 11.4, 32, lhMat, -1.8, 5.7, -0.8),
      cyl(1.48, 1.62, 0.65, 32, M.obsidian, -1.8, 3.6, -0.8),
      cyl(1.26, 1.38, 0.55, 32, M.obsidian, -1.8, 7.6, -0.8),
      cyl(1.65, 1.65, 0.26, 32, M.obsidian, -1.8, 11.4, -0.8)
    );
    for (const y of [2.2, 5.2, 6.5, 9.4]) {
      const win = box(0.32, 0.56, 0.09, neon('#ffe8b0', 2.4), -1.8, y, -0.8 + 2.05 - 0.09 * y + 0.04);
      win.rotation.x = -0.09; g.add(win);
    }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.032, 6, 48), chrome);
    rail.rotation.x = Math.PI / 2; rail.position.set(-1.8, 12.0, -0.8); g.add(rail);
    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 1.35, 24, 1, true), M.smokedGlass);
    lGlass.position.set(-1.8, 12.22, -0.8);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), neon('#d8fffb', 5.0));
    lantern.position.set(-1.8, 12.22, -0.8);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.26, 1.25, 24), M.obsidian);
    cap.position.set(-1.8, 13.52, -0.8);
    const beams = new THREE.Group(); beams.position.set(-1.8, 12.22, -0.8);
    for (const ry of [0, Math.PI]) {
      const cone = mb_spotCone('#38f5e0', 48, 3.6, 0.36, 0.24);
      cone.rotation.x = Math.PI / 2;
      const coreBeam = mb_spotCone('#c8fff8', 38, 1.25, 0.18, 0.18);
      coreBeam.rotation.x = Math.PI / 2;
      const pivot = new THREE.Group(); pivot.rotation.y = ry; pivot.add(cone, coreBeam);
      beams.add(pivot);
    }
    g.add(lGlass, lantern, cap, beams, cyl(0.035, 0.035, 1.1, 6, chrome, -1.8, 14.4, -0.8));

    // 波纹钢集装箱（深海工业色 + 立体锁杆/角件）+ 3 座锐利暗框实时壁纸展示门舱
    const corrTex = canvasTex(256, 128, (c, w, h) => {
      c.fillStyle = '#c8d2df'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) {
        const gr = c.createLinearGradient(x, 0, x + 8, 0);
        gr.addColorStop(0, '#626d7c'); gr.addColorStop(0.5, '#dbe3ee'); gr.addColorStop(1, '#4f5866');
        c.fillStyle = gr; c.fillRect(x, 0, 8, h);
      }
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 0, w, 9); c.fillRect(0, h - 9, w, 9);
      c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h);
    });
    const wpU = { uTime: { value: 0 } };
    const mkWallDoorMat = mode => new THREE.ShaderMaterial({
      uniforms: { uTime: wpU.uTime, uMode: { value: mode } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime, uMode; varying vec2 vUv;
        void main(){
          vec2 p = vUv;
          float t = uTime * 0.7;
          vec3 col;
          if(uMode < 0.5){
            // 极光雪山剪影
            vec3 sky = mix(vec3(0.02,0.09,0.16), vec3(0.01,0.03,0.08), p.y);
            float cur = exp(-pow(abs(p.y - 0.62 - 0.08*sin(p.x*6.0+t)), 1.5)*9.0);
            float rays = 0.65 + 0.35*sin(p.x*26.0 - t*1.3);
            col = sky + mix(vec3(0.08,0.88,0.68), vec3(0.28,0.65,1.0), p.x)*cur*rays*0.95;
            float ridge = 0.28 + 0.14*sin(p.x*4.2+0.5) + 0.07*abs(sin(p.x*11.0));
            if(p.y < ridge) col = vec3(0.02,0.04,0.07) + vec3(0.06,0.24,0.28)*smoothstep(ridge-0.06,ridge,p.y);
          } else if(uMode < 1.5){
            // 赛博海平面落日网格
            vec3 sky = mix(vec3(0.18,0.05,0.22), vec3(0.02,0.03,0.11), smoothstep(0.38,1.0,p.y));
            float sd = length((p - vec2(0.5, 0.56)) * vec2(1.75, 1.0));
            float sun = smoothstep(0.27, 0.255, sd) * step(0.40, p.y);
            float stripe = step(0.22, fract((p.y - 0.40) * 16.0));
            vec3 sunCol = mix(vec3(1.0,0.28,0.38), vec3(1.0,0.82,0.32), (p.y-0.4)/0.45);
            col = mix(sky, sunCol, sun * mix(1.0, stripe, step(p.y, 0.58)));
            if(p.y < 0.40){
              float py = 0.40 - p.y;
              float gx = abs(fract((p.x-0.5)/(py+0.08)*0.65)-0.5);
              float gz = abs(fract(0.35/(py+0.05)-t*0.6)-0.5);
              float grid = (1.0-smoothstep(0.0,0.07,gx)) + (1.0-smoothstep(0.0,0.08,gz));
              col = vec3(0.02,0.03,0.09) + vec3(0.22,0.86,0.95)*clamp(grid,0.0,1.0)*0.75 + sunCol*exp(-abs(p.x-0.5)*7.0)*0.32;
            }
          } else {
            // 翠绿雨夜流光窗景
            col = mix(vec3(0.01,0.07,0.08), vec3(0.02,0.04,0.06), p.y);
            float st1 = exp(-abs(p.x - fract(0.18))*48.0) * smoothstep(0.0, 0.2, fract(p.y + t*0.35));
            float st2 = exp(-abs(p.x - 0.46)*48.0) * smoothstep(0.0, 0.2, fract(p.y + t*0.52 + 0.4));
            float st3 = exp(-abs(p.x - 0.76)*48.0) * smoothstep(0.0, 0.2, fract(p.y + t*0.42 + 0.7));
            float glow = exp(-pow(length((p-vec2(0.5,0.48))*vec2(1.4,1.0))*3.2,2.0));
            col += vec3(0.18,0.88,0.64)*(st1+st2+st3)*0.68 + vec3(0.12,0.58,0.62)*glow*0.42;
            float city = step(p.y, 0.14 + 0.14*step(0.25,sin(p.x*18.0)) + 0.08*step(0.4,sin(p.x*31.0)));
            col = mix(col, vec3(0.02,0.03,0.05), city*0.92);
          }
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    const tints = ['#1b5a68', '#283b52', '#6b2b38', '#2e4a44', '#3e3a66', '#214c59', '#2b5e4c', '#5c385a', '#2c3646'];
    const cGeo = new THREE.BoxGeometry(3.2, 1.62, 1.65);
    const doorGeo = new THREE.PlaneGeometry(2.74, 1.26);
    const ribGeoC = new THREE.BoxGeometry(0.05, 1.56, 0.05);
    const railGeoC = new THREE.BoxGeometry(3.26, 0.06, 1.72);
    const cBars = new THREE.InstancedMesh(ribGeoC, M.obsidian, 9 * 2);
    const cRails = new THREE.InstancedMesh(railGeoC, M.obsidian, 9 * 2);
    for (let i = 0; i < 9; i++) {
      const lvl = Math.floor(i / 3), colIdx = i % 3;
      const cx = 3.2 + colIdx * 3.38;
      const cy = 0.44 + 0.81 + lvl * 1.66;
      const cz = -1.6 + (lvl % 2) * 0.25 + (colIdx === 1 ? -0.35 : 0.15);
      const ct = new THREE.Mesh(cGeo, new THREE.MeshStandardMaterial({ color: tints[i], map: corrTex, roughness: 0.48, metalness: 0.38, envMapIntensity: 0.85 }));
      ct.position.set(cx, cy, cz);
      g.add(ct);
      setInst(cBars, i * 2, cx - 1.52, cy, cz + 0.83);
      setInst(cBars, i * 2 + 1, cx + 1.52, cy, cz + 0.83);
      setInst(cRails, i * 2, cx, cy + 0.79, cz);
      setInst(cRails, i * 2 + 1, cx, cy - 0.79, cz);
      if ((i === 1) || (i === 3) || (i === 8)) {
        const backing = box(2.96, 1.46, 0.06, M.obsidian, cx, cy, cz + 0.82);
        const door = new THREE.Mesh(doorGeo, mkWallDoorMat(i === 1 ? 0 : i === 3 ? 1 : 2));
        door.position.set(cx, cy, cz + 0.86);
        const bezel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.8, 1.32)), new THREE.LineBasicMaterial({ color: hdr(acc, 1.85) }));
        bezel.position.set(cx, cy, cz + 0.87);
        g.add(backing, door, bezel);
      }
    }
    cBars.frustumCulled = cRails.frustumCulled = false;
    g.add(cBars, cRails);

    // 暗枪灰重型钢桁架龙门吊 + 纤细琥珀警示灯带（防青光染成荧光绿）
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.36, metalness: 0.86, envMapIntensity: 1.15 });
    const hazardLed = neon('#ff9d2e', 1.65);
    const crane = new THREE.Group(); crane.position.set(6.4, 0.44, -1.0);
    for (const x of [-3.4, 3.4]) for (const z of [-2.8, 2.4]) {
      crane.add(box(0.28, 9.2, 0.28, steelMat, x, 4.6, z));
      crane.add(box(0.05, 8.8, 0.05, hazardLed, x + (x < 0 ? -0.15 : 0.15), 4.6, z + 0.15));
    }
    // 门架斜撑桁架（单 InstancedMesh）
    const trussBrace = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.45, 0.07), steelMat, 20);
    let tbi = 0;
    for (const x of [-3.4, 3.4]) {
      for (let k = 0; k < 5; k++) {
        _m4.compose(_v3.set(x, 9.45, -3.2 + k * 1.9), _q.setFromEuler(_e.set(k % 2 ? 0.68 : -0.68, 0, 0)), _s3.set(1, 1, 1));
        trussBrace.setMatrixAt(tbi++, _m4);
      }
    }
    for (let k = 0; k < 10; k++) {
      _m4.compose(_v3.set(-2.9 + (k % 5) * 1.45, 9.45, k < 5 ? -2.8 : 2.4), _q.setFromEuler(_e.set(0, 0, k % 2 ? 0.68 : -0.68)), _s3.set(1, 1, 1));
      trussBrace.setMatrixAt(tbi++, _m4);
    }
    trussBrace.frustumCulled = false;
    crane.add(
      trussBrace,
      box(7.3, 0.22, 0.24, steelMat, 0, 9.0, -2.8),
      box(7.3, 0.22, 0.24, steelMat, 0, 9.85, -2.8),
      box(7.3, 0.22, 0.24, steelMat, 0, 9.0, 2.4),
      box(7.3, 0.22, 0.24, steelMat, 0, 9.85, 2.4),
      box(7.2, 0.05, 0.06, hazardLed, 0, 8.88, 2.52),
      box(0.28, 0.24, 9.8, steelMat, -3.4, 9.0, 0.6),
      box(0.28, 0.24, 9.8, steelMat, -3.4, 9.85, 0.6),
      box(0.28, 0.24, 9.8, steelMat, 3.4, 9.0, 0.6),
      box(0.28, 0.24, 9.8, steelMat, 3.4, 9.85, 0.6),
      box(7.2, 0.2, 0.2, steelMat, 0, 6.2, -2.8),
      box(0.95, 0.72, 1.08, steelMat, -2.55, 8.15, 2.0),
      box(0.84, 0.34, 1.12, new THREE.MeshBasicMaterial({ color: hdr('#ffdca0', 1.35) }), -2.55, 8.2, 2.0)
    );
    // 顶部航空警示灯
    for (const [ax, az] of [[-3.4, 5.4], [3.4, 5.4], [-3.4, -4.2], [3.4, -4.2]]) {
      crane.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), neon('#ff3b3b', 3.4)).translateX(ax).translateY(10.05).translateZ(az));
    }
    const trolley = new THREE.Group(); trolley.position.y = 8.82;
    trolley.add(box(1.12, 0.26, 4.8, steelMat, 0, 0, 0.2), box(1.16, 0.05, 4.86, hazardLed, 0, -0.1, 0.2));
    const cable = cyl(0.022, 0.022, 1, 4, M.obsidian, 0, 0, 0.2);
    const spreader = box(2.8, 0.18, 1.22, steelMat, 0, 0, 0.2);
    spreader.add(box(2.84, 0.05, 1.26, hazardLed, 0, 0.08, 0));
    trolley.add(cable, spreader);
    crane.add(trolley);
    g.add(crane);

    // 反射港池水面 + 自定义波纹 Fresnel Shader + 系泊亮灯巡逻艇
    const waterU = { uTime: { value: 0 }, uAcc: { value: new THREE.Color(acc) } };
    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterU, transparent: true,
      vertexShader: `varying vec2 vUv; varying vec3 vW;
        void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `uniform float uTime; uniform vec3 uAcc; varying vec2 vUv; varying vec3 vW;
        void main(){
          float r1 = sin(vW.x*1.8 + uTime*1.7) * cos(vW.z*2.3 - uTime*1.4);
          float r2 = sin(vW.x*4.1 - uTime*2.4 + vW.z*3.2) * 0.5;
          float rip = 0.5 + 0.5 * (r1 + r2);
          float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
          vec3 deep = vec3(0.02, 0.09, 0.14);
          vec3 glint = uAcc * pow(rip, 3.2) * 0.95 + vec3(1.0, 0.82, 0.48) * pow(max(0.0, r1*r2), 4.0) * 0.9;
          gl_FragColor = vec4(deep + glint, 0.92 * edge);
        }`
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 11.2), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.set(-9.9, 0.12, 2.6);
    const boat = new THREE.Group(); boat.position.set(-10.1, 0.28, 3.0);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 3.3), M.obsidian);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.35, 4), M.obsidian);
    bow.rotation.x = Math.PI / 2; bow.rotation.z = Math.PI / 4; bow.position.z = 2.25; bow.scale.set(0.95, 1, 0.42);
    const cabin = box(0.86, 0.58, 1.25, M.titanium, 0, 0.48, -0.15);
    const cWin = box(0.76, 0.24, 1.28, neon('#ffe6a8', 2.4), 0, 0.54, -0.15);
    const mast = cyl(0.03, 0.03, 1.65, 6, chrome, 0, 1.2, -0.1);
    const mastL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), neon('#ff4d5e', 3.5)); mastL.position.set(0, 2.08, -0.1);
    boat.add(hull, bow, cabin, cWin, mast, mastL);
    g.add(water, boat);

    // 全息 Steam QR 扫码登录门
    const qrTex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#06141e'; c.fillRect(0, 0, w, h);
      const n = 25, s = (w - 28) / n; let seed = 433;
      const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
      c.fillStyle = '#d8fffb';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (r() < 0.46) c.fillRect(14 + x * s, 14 + y * s, s * 0.88, s * 0.88);
      for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
        c.fillStyle = '#06141e'; c.fillRect(14 + fx * s - s, 14 + fy * s - s, s * 9, s * 9);
        c.fillStyle = acc; c.fillRect(14 + fx * s, 14 + fy * s, s * 7, s * 7);
        c.fillStyle = '#06141e'; c.fillRect(14 + (fx + 1) * s, 14 + (fy + 1) * s, s * 5, s * 5);
        c.fillStyle = '#ffffff'; c.fillRect(14 + (fx + 2) * s, 14 + (fy + 2) * s, s * 3, s * 3);
      }
    });
    const qrGate = new THREE.Group(); qrGate.position.set(1.8, 0.44, 3.6); qrGate.rotation.y = -0.26;
    const qr = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: qrTex, transparent: true, opacity: 0.94, color: hdr('#ffffff', 1.25) }));
    qr.position.set(0, 2.45, 0.04);
    const scanLine = box(2.18, 0.045, 0.03, neon(acc, 4.0), 0, 2.45, 0.12);
    const qrTxt = glowText('STEAM · 扫码登录 PR #433', acc, 3.6, 0.46, 'sans-serif'); qrTxt.position.set(0, 3.92, 0.05);
    qrGate.add(
      box(0.18, 3.7, 0.22, M.obsidian, -1.28, 1.85, 0),
      box(0.18, 3.7, 0.22, M.obsidian, 1.28, 1.85, 0),
      box(2.74, 0.18, 0.24, M.obsidian, 0, 3.65, 0),
      box(2.6, 0.05, 0.08, neon(acc, 2.6), 0, 3.55, 0.12),
      qr, scanLine, qrTxt
    );
    g.add(qrGate);

    anim.push(t => {
      wpU.uTime.value = t;
      waterU.uTime.value = t;
      beams.rotation.y = t * 0.48;
      const tp = 0.5 + 0.5 * Math.sin(t * 0.36);
      trolley.position.x = -2.2 + tp * 4.4;
      const drop = 2.0 + Math.sin(t * 0.72) * 1.4;
      cable.scale.y = drop; cable.position.y = -drop / 2; spreader.position.y = -drop - 0.12;
      boat.position.y = 0.28 + Math.sin(t * 1.55) * 0.065;
      boat.rotation.z = Math.sin(t * 1.15) * 0.05;
      boat.rotation.x = Math.sin(t * 0.85) * 0.035;
      boat.position.x = -10.1 + Math.sin(t * 0.22) * 1.3;
      scanLine.position.y = 2.45 + Math.sin(t * 2.5) * 0.96;
    });
    uplight(g, acc, -1.8, 2.8, 0.06, 0.9); uplight(g, acc, 4.8, 2.8, -0.06, 0.9);
    plaque(g, st, -3.8, 5.4, 0.18);
  },

  /* ACT IV · 臻于至善：光学翡翠棱镜 + 翠色晨纱 + 真实游动大肥鱼 + 涡轮散热 */
  prism(g, acc, anim, st) {
    const M = mb_mats();
    mb_contactShadow(g, 8.2, 6.2, 0.56, 0.03);
    // 光学实验台基座
    g.add(cyl(1.85, 2.25, 1.18, 3, M.obsidian, 0, 0.59, 0));
    g.add(cyl(2.65, 3.05, 0.32, 3, M.concrete, 0, 0.16, 0));
    plinth(g, acc, 3.0, 3);

    // 耸立的翡翠水晶光学棱镜（收敛白光泛白，保翡翠通透切面）
    const tri = new THREE.Mesh(
      new THREE.CylinderGeometry(3.45, 3.45, 4.8, 3),
      new THREE.MeshPhysicalMaterial({ color: 0x10b981, metalness: 0.14, roughness: 0.06, transparent: true, opacity: 0.36, clearcoat: 1.0, envMapIntensity: 1.7, emissive: 0x052e22, emissiveIntensity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    tri.position.y = 5.05;
    edgesOf(tri, acc, 1.85);
    const triCore = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 3.4, 3), new THREE.MeshPhysicalMaterial({ color: 0x5eead4, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.16, clearcoat: 1.0, envMapIntensity: 1.65, depthWrite: false }));
    edgesOf(triCore, '#ffd859', 1.45);
    tri.add(triCore);
    g.add(tri);

    // 入射白光（压低至 y=4.55 避开上方大肥鱼面部）+ 体积折射光谱扇面
    g.add(tube(new THREE.Vector3(-12.2, 4.55, 0), new THREE.Vector3(-1.85, 4.55, 0), 0.085, neon('#d8fff4', 2.05)));
    const origin = new THREE.Vector3(1.5, 4.55, 0);
    const specCols = ['#34d399', '#2dd4bf', '#7dd3fc', '#fde68a', '#fb923c', '#c084fc'];
    const fanPos = [], fanCol = [];
    specCols.forEach((c, i) => {
      const a = -0.34 + i * 0.135;
      const end = new THREE.Vector3(origin.x + Math.cos(a) * 12.2, origin.y + Math.sin(a) * 12.2, 0);
      g.add(tube(origin, end, 0.068, neon(c, 1.85)));
      if (i < specCols.length - 1) {
        const a2 = a + 0.135, end2 = new THREE.Vector3(origin.x + Math.cos(a2) * 12.2, origin.y + Math.sin(a2) * 12.2, 0);
        const c1 = new THREE.Color(c), c2 = new THREE.Color(specCols[i + 1]);
        fanPos.push(origin.x, origin.y, 0, end.x, end.y, 0, end2.x, end2.y, 0);
        fanCol.push(c1.r, c1.g, c1.b, c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);
      }
    });
    const fanGeo = new THREE.BufferGeometry();
    fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(fanPos, 3));
    fanGeo.setAttribute('color', new THREE.Float32BufferAttribute(fanCol, 3));
    const fan = new THREE.Mesh(fanGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    g.add(fan);
    const txt = glowText('4777ms → 122ms', acc, 6.2, 0.92, 'monospace'); txt.position.set(0, 1.38, 2.25);
    g.add(txt);

    // 精密计时仪表
    const gauge = new THREE.Group(); gauge.position.set(-6.8, 3.15, 2.0); gauge.rotation.y = 0.34;
    gauge.add(cyl(1.72, 1.72, 0.26, 48, M.obsidian, 0, 0, 0).rotateX(Math.PI / 2));
    gauge.add(new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.068, 10, 64), M.champagne));
    const arc = new THREE.Mesh(new THREE.RingGeometry(1.32, 1.50, 48, 1, -Math.PI * 0.25, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: hdr(acc, 2.0), side: THREE.DoubleSide }));
    arc.position.z = 0.14; gauge.add(arc);
    for (let k = 0; k <= 12; k++) {
      const a = -Math.PI * 0.25 + k / 12 * Math.PI * 1.5;
      const tk = box(0.04, k % 3 ? 0.15 : 0.28, 0.02, neon('#eafff7', 2), Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0.15);
      tk.rotation.z = a - Math.PI / 2; gauge.add(tk);
    }
    const needle = new THREE.Group(); needle.position.z = 0.17;
    needle.add(box(0.065, 1.28, 0.03, neon('#ff4d5e', 3.2), 0, 0.58, 0), cyl(0.14, 0.14, 0.09, 16, M.champagne).rotateX(Math.PI / 2));
    gauge.add(needle, glowText('MS', '#d8fff0', 0.85, 0.34, 'monospace').translateY(-0.66).translateZ(0.16));
    g.add(gauge, cyl(0.1, 0.14, 2.5, 12, M.titanium, -6.8, 1.25, 1.8));

    // 液冷 GPU 涡轮散热环（GPU 131% → 1%）
    const turb = new THREE.Group(); turb.position.set(5.8, 3.65, 1.8); turb.rotation.y = -0.32;
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.14, 12, 48), M.obsidian);
    const turbLed = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.032, 8, 64), neon('#38bdf8', 2.4));
    turbLed.position.z = 0.15;
    const blades = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 1.05, 0.04), M.titanium, 12);
    const rotor = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      _m4.compose(_v3.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0), _q.setFromEuler(_e.set(0.35, 0, a + Math.PI / 2)), _s3.set(1, 1, 1));
      blades.setMatrixAt(i, _m4);
    }
    blades.frustumCulled = false;
    rotor.add(blades, cyl(0.36, 0.36, 0.16, 20, M.champagne).rotateX(Math.PI / 2));
    const gpuLbl = glowText('GPU 131% → 1%', '#7dd3fc', 3.4, 0.48, 'monospace'); gpuLbl.position.set(0, 1.88, 0.08);
    turb.add(shroud, turbLed, rotor, gpuLbl);
    g.add(turb, cyl(0.1, 0.14, 2.35, 12, M.titanium, 5.8, 1.18, 1.65));

    // 真实动画大肥鱼 Sprite Sheet（whale-sprite.webp + whale-sprite.json）
    const wMeta = (typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS['whale-sprite.json']) || { frames: 8, cols: 8, rows: 1, frameW: 96, frameH: 95 };
    const wCols = Math.max(1, wMeta.cols || wMeta.frames || 8);
    const wRows = Math.max(1, wMeta.rows || 1);
    const wFrames = Math.max(1, wMeta.frames || wCols * wRows);
    const wAr = (wMeta.frameW && wMeta.frameH) ? wMeta.frameW / wMeta.frameH : 1.0;
    const whaleTex = mb_extraTex('whale-sprite.webp', tex => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 64;
      const ctx = c.getContext('2d');
      for (let i = 0; i < 8; i++) {
        const cx = i * 64 + 32, cy = 32 + Math.sin(i * 0.8) * 3;
        ctx.fillStyle = '#58c4ff'; ctx.beginPath(); ctx.ellipse(cx, cy, 18, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#091426'; ctx.beginPath(); ctx.arc(cx + 8, cy - 3, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      tex.image = c; tex.needsUpdate = true;
    }, { noMips: true });
    whaleTex.repeat.set(1 / wCols, 1 / wRows);
    const whaleH = 2.65, whaleW = whaleH * wAr;
    const whaleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(whaleW, whaleH),
      new THREE.MeshBasicMaterial({ map: whaleTex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, depthWrite: false, color: hdr('#ffffff', 1.2) })
    );
    const whaleGlow = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 24),
      new THREE.MeshBasicMaterial({ color: hdr('#34d399', 0.25), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    whaleGlow.position.z = -0.08;
    const whaleGroup = new THREE.Group(); whaleGroup.add(whaleGlow, whaleMesh);
    g.add(whaleGroup);

    // 三层「翠色晨纱」半透明极光绸带
    const RS = 48;
    const silkLayers = [
      { yOff: 9.8, zOff: -1.8, h: 1.9, colA: '#34d399', colB: '#a7f3d0', spd: 1.25, op: 0.30 },
      { yOff: 10.6, zOff: -2.8, h: 2.3, colA: '#2dd4bf', colB: '#fde68a', spd: 0.92, op: 0.22 },
      { yOff: 8.6, zOff: -0.9, h: 1.4, colA: '#6ee7b7', colB: '#38bdf8', spd: 1.55, op: 0.24 }
    ].map(cfg => {
      const pos = new Float32Array((RS + 1) * 2 * 3);
      const uvs = new Float32Array((RS + 1) * 2 * 2);
      const idx = [];
      for (let i = 0; i <= RS; i++) {
        uvs[i * 4] = i / RS; uvs[i * 4 + 1] = 1;
        uvs[i * 4 + 2] = i / RS; uvs[i * 4 + 3] = 0;
        if (i < RS) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColA: { value: new THREE.Color(cfg.colA) }, uColB: { value: new THREE.Color(cfg.colB) }, uOp: { value: cfg.op } },
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 uColA, uColB; uniform float uOp; varying vec2 vUv;
          void main(){
            float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
            float vertFade = sin(vUv.y * 3.14159);
            float sheen = 0.65 + 0.35 * sin(vUv.x * 16.0 + vUv.y * 4.0);
            vec3 c = mix(uColA, uColB, vUv.y) * sheen * 1.45;
            gl_FragColor = vec4(c, endFade * vertFade * uOp);
          }`
      });
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
      g.add(mesh);
      return { cfg, pos, geo };
    });

    anim.push(t => {
      tri.rotation.y = Math.PI / 2 + Math.sin(t * 0.48) * 0.28;
      triCore.rotation.y = t * 0.55;
      const cyc = (t * 0.22) % 1, k = cyc < 0.7 ? smooth(0, 0.7, cyc) : 1 - smooth(0.85, 1, cyc);
      const angFor = v => Math.PI * 1.25 - v * Math.PI * 1.5;
      needle.rotation.z = lerp(angFor(1), angFor(122 / 4777), k) - Math.PI / 2;
      rotor.rotation.z = -t * (1.2 + (1 - k) * 4.8);

      // 动画大肥鱼绕棱镜优雅巡游 + 帧切换 + 翠星尾迹
      const wa = t * 0.46;
      const wx = Math.cos(wa) * 5.0, wy = 7.65 + Math.sin(t * 1.25) * 0.42, wz = Math.sin(wa) * 3.2;
      whaleGroup.position.set(wx, wy, wz);
      faceCamera(whaleGroup, g);
      const dirX = -Math.sin(wa);
      whaleMesh.scale.x = dirX < 0 ? 1 : -1;
      const fi = Math.floor(t * 7.5) % wFrames;
      const fc = fi % wCols, fr = Math.floor(fi / wCols);
      whaleTex.offset.set(fc / wCols, 1 - (fr + 1) / wRows);

      if (Math.random() < 0.24) {
        whaleGroup.getWorldPosition(_v3);
        spawn(_v3.x + (Math.random() - 0.5) * 0.7, _v3.y + (Math.random() - 0.5) * 0.5, _v3.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.5, 0.2 + Math.random() * 0.4, (Math.random() - 0.5) * 0.5, 1.35, 0.11, 0.55, 2.35, 1.65, 0.1, 0.15, 0.8);
      }

      silkLayers.forEach(({ cfg, pos, geo }, li) => {
        for (let i = 0; i <= RS; i++) {
          const u = i / RS, x = -9.5 + u * 19.0;
          const y = cfg.yOff + Math.sin(u * 5.2 + t * cfg.spd + li * 1.4) * 0.85 + Math.sin(u * 11.5 - t * 1.8) * 0.22;
          const z = cfg.zOff + Math.sin(u * 3.8 + t * 0.75 + li) * 1.75;
          pos.set([x, y, z, x, y - cfg.h - Math.sin(u * 8.0 + t + li) * 0.28, z + 0.35], i * 6);
        }
        geo.attributes.position.needsUpdate = true;
      });
      fan.material.opacity = 0.12 + Math.sin(t * 1.9) * 0.035;
    });
    uplight(g, acc, -2.5, 2.5, 0.1); uplight(g, acc, 2.5, 2.5, -0.1);
    plaque(g, st, 4.9, 4.4, -0.35);
  },

  /* FINALE · 星河交响：多肋香槟金凯旋穹门 + 悬浮徽章星盘 + 46 盏同行灯柱 */
  arch10k(g, acc, anim, st) {
    const M = mb_mats();
    const SPAN = 16.6;
    // 左右锥形曜石钛金巨柱（带香槟金竖肋、光槽、铭文玻璃牌）
    for (const s of [-1, 1]) {
      const px = s * SPAN;
      mb_contactShadow(g, 3.2, 3.2, 0.65, 0.03).position.x = px;
      g.add(
        box(2.55, 0.72, 2.75, M.obsidian, px, 0.36, 0),
        box(2.85, 0.24, 3.05, M.concrete, px, 0.12, 0),
        box(1.75, 13.8, 1.85, M.obsidian, px, 7.62, 0),
        box(0.42, 13.8, 2.15, M.champagne, px + s * 0.85, 7.62, 0),
        box(0.28, 13.8, 2.08, M.champagne, px - s * 0.82, 7.62, 0),
        box(0.11, 12.6, 0.11, neon('#ffd859', 2.4), px - s * 0.98, 7.5, 0.92),
        box(0.11, 12.6, 0.11, neon('#ffd859', 2.4), px - s * 0.98, 7.5, -0.92),
        box(2.2, 0.42, 2.35, M.champagne, px, 14.3, 0),
        box(2.4, 0.26, 2.55, M.obsidian, px, 14.62, 0)
      );
      const colTex = canvasTex(128, 1024, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#fff0c4'; c.font = '700 58px sans-serif'; c.textAlign = 'center';
        const words = s < 0 ? ['一', '百', '二', '十', '四', '天'] : ['两', '千', '三', '百', '九', '十', '二', '次'];
        words.forEach((ch, k) => c.fillText(ch, w / 2, 118 + k * (s < 0 ? 140 : 108)));
      });
      const colTxt = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 7.4), new THREE.MeshBasicMaterial({ map: colTex, transparent: true, color: hdr('#ffffff', 1.45), depthWrite: false }));
      colTxt.position.set(px, 7.8, 0.98);
      g.add(colTxt);
    }

    // 三重香槟金抛物线拱肋 + 桁架交叉腹杆（净空 13.4m，视野全通）
    const ribZs = [-0.82, 0, 0.82];
    const archCurve = zOff => new THREE.CatmullRomCurve3(
      Array.from({ length: 49 }, (_, k) => {
        const a = k / 48 * Math.PI;
        return new THREE.Vector3(Math.cos(a) * (SPAN - 0.85), 1.4 + Math.sin(a) * 12.15, zOff);
      })
    );
    ribZs.forEach((rz, ri) => {
      g.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve(rz), 96, ri === 1 ? 0.16 : 0.11, 8, false), M.champagne));
    });
    const BR = 34;
    const braces = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 1.66), M.titanium, BR);
    for (let i = 0; i < BR; i++) {
      const a = (i + 0.5) / BR * Math.PI;
      _m4.compose(_v3.set(Math.cos(a) * (SPAN - 0.85), 1.4 + Math.sin(a) * 12.15, 0), _q.setFromEuler(_e.set(0, 0, a)), _s3.set(1, 1, 1));
      braces.setMatrixAt(i, _m4);
    }
    braces.frustumCulled = false; g.add(braces);

    // 瘦长雕塑感冠梁（下沉 0.6m 为顶冠留足 2.39:1 天空余量）
    g.add(
      box(35.8, 1.96, 1.55, M.obsidian, 0, 14.66, 0),
      box(36.3, 0.15, 1.72, M.champagne, 0, 15.66, 0),
      box(36.3, 0.15, 1.72, M.champagne, 0, 13.66, 0),
      box(35.4, 0.055, 0.08, neon('#ffd859', 1.85), 0, 13.74, 0.84),
      box(35.4, 0.055, 0.08, neon('#ffd859', 1.85), 0, 15.58, 0.84)
    );
    const title = glowText('★ 10,000 STARS ★', '#ffd859', 23.5, 1.42, 'monospace'); title.position.set(0, 14.94, 0.82);
    const sub = glowText('2026.08.16 — 12.18 · DSH WALLPAPER ENGINE', '#ffecc0', 18.2, 0.56, 'sans-serif'); sub.position.set(0, 14.08, 0.82);
    title.material.color.setScalar(0.95); sub.material.color.setScalar(0.78);
    g.add(title, sub);

    // 冠顶悬浮 320px icon.webp 星盘徽章 + 双层逆旋星仪环（y=16.82 完整落在画幅内）
    const crest = new THREE.Group(); crest.position.set(0, 16.82, 0.1);
    const crestTex = mb_extraTex('icon.webp', tex => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffd859'; ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#091024'; ctx.font = '800 84px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 128, 134);
      tex.image = c; tex.needsUpdate = true;
    });
    const crestDisc = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 2.04), new THREE.MeshBasicMaterial({ map: crestTex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, color: hdr('#ffffff', 1.05) }));
    const astro1 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.048, 10, 64), M.champagne);
    const astro2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.032, 8, 64), neon('#ffd859', 1.65));
    astro2.rotation.x = 0.55;
    crest.add(crestDisc, astro1, astro2);
    const stars = [];
    for (const s of [-1, 1]) {
      const sm = new THREE.Mesh(starGeo, M.champagne);
      sm.scale.setScalar(1.0); sm.position.set(s * 7.8, 16.58, 0);
      g.add(sm); stars.push(sm);
    }
    g.add(crest);

    // 46 盏拱内同行者之灯（依次点亮）+ 46 盏夹道暖光灯柱（2 个 InstancedMesh）
    const BN = 46;
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), BN);
    for (let i = 0; i < BN; i++) {
      const a = (i + 0.5) / BN * Math.PI;
      setInst(bulbs, i, Math.cos(a) * (SPAN - 0.85), 1.4 + Math.sin(a) * 12.15, 0.94);
      bulbs.setColorAt(i, new THREE.Color(0.35, 0.25, 0.1));
    }
    bulbs.frustumCulled = false; g.add(bulbs);

    const bollardPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 1.05, 8), M.obsidian, BN);
    const bollardCaps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: hdr('#ffcf70', 1.75) }), BN);
    for (let i = 0; i < BN; i++) {
      const side = i < BN / 2 ? -1 : 1, k = i % (BN / 2);
      const bx = side * (ROAD_HALF + 0.72), bz = -24 + k * 2.85;
      setInst(bollardPosts, i, bx, 0.525, bz);
      setInst(bollardCaps, i, bx, 1.12, bz);
    }
    bollardPosts.frustumCulled = bollardCaps.frustumCulled = false;
    g.add(bollardPosts, bollardCaps);

    // 4 幅精简悬挂纪念旗（更靠高与外侧，让开拱心）
    const banners = [['124', 'DAYS'], ['46', 'CONTRIBUTORS'], ['2392', 'COMMITS'], ['153', 'GUARDS']].map(([n, l], i) => {
      const tex = canvasTex(192, 448, (c, w, h) => {
        c.fillStyle = '#6c1220'; c.fillRect(0, 0, w, h - 52);
        c.beginPath(); c.moveTo(0, h - 52); c.lineTo(w / 2, h); c.lineTo(w, h - 52); c.closePath(); c.fill();
        c.strokeStyle = '#ffd859'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 78);
        c.fillStyle = '#ffd859'; c.font = '800 62px monospace'; c.textAlign = 'center'; c.fillText(n, w / 2, 172);
        c.fillStyle = '#fff4dc'; c.font = '700 20px monospace'; c.fillText(l, w / 2, 222);
        c.font = '800 48px serif'; c.fillText('★', w / 2, 315);
      });
      const geo = new THREE.PlaneGeometry(1.58, 3.45, 1, 8); geo.translate(0, -1.72, 0);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, roughness: 0.65, emissive: 0x3a0a10, emissiveIntensity: 0.45 }));
      m.position.set([-11.6, -6.2, 6.2, 11.6][i], 13.62, 0.98);
      g.add(m);
      return m;
    });

    // 终点格纹线 + 两侧激光起步光条
    const chkTex = canvasTex(512, 32, (c, w, h) => {
      for (let x = 0; x < 32; x++) for (let y = 0; y < 2; y++) {
        c.fillStyle = (x + y) % 2 ? '#0e1118' : '#f4f6fa'; c.fillRect(x * 16, y * 16, 16, 16);
      }
    });
    const finish = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_HALF * 2 - 0.4, 1.7),
      new THREE.MeshStandardMaterial({ map: chkTex, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    finish.rotation.x = -Math.PI / 2; finish.position.set(0, 0.025, 0);
    g.add(finish);
    for (const s of [-1, 1]) {
      g.add(box(0.08, 0.08, 4.4, neon('#ffd859', 2.4), s * (ROAD_HALF - 0.2), 0.06, 0));
    }

    // 4 束宽阔庆典体积探照灯扫向夜空
    const beams = [];
    for (const [bx, bz, col] of [[-18.2, -1.6, '#ffd859'], [-14.8, 1.6, '#90c8ff'], [14.8, 1.6, '#90c8ff'], [18.2, -1.6, '#ffd859']]) {
      const bm = mb_spotCone(col, 48, 5.2, 0.45, 0.14);
      bm.position.set(bx, 0.24, bz);
      g.add(bm);
      beams.push(bm);
    }

    // 拱顶上方缓慢旋转星团
    const SC = 140;
    const cluster = new THREE.InstancedMesh(starGeo, M.champagne, SC);
    const cl = [];
    for (let i = 0; i < SC; i++) cl.push({ r: 8 + Math.random() * 19, a: Math.random() * 6.28, y: 20.5 + Math.random() * 11, s: 0.11 + Math.random() * 0.28, w: (Math.random() - 0.5) * 0.28, p: Math.random() * 6 });
    cluster.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cluster.frustumCulled = false;
    g.add(cluster);

    uplight(g, '#ffd859', -SPAN, 2.4, 0.05, 1.2); uplight(g, '#ffd859', SPAN, 2.4, -0.05, 1.2);
    const cOn = new THREE.Color();
    anim.push(t => {
      const parted = drive.finale ? smooth(13.4, 15.8, fwShow.t) : 0;
      const skyWindow = drive.finale ? smooth(3.24, 4.35, fwShow.t) * (1 - smooth(14.55, 16.6, fwShow.t)) : 0;
      astro1.rotation.y = t * 0.55;
      astro2.rotation.y = -t * 0.38; astro2.rotation.z = t * 0.2;
      crest.position.y = 16.82 + Math.sin(t * 1.15) * 0.14;
      crest.scale.setScalar(1 - 0.28 * skyWindow);
      stars.forEach((sm, i) => {
        sm.rotation.y = Math.sin(t * 0.96 + i) * 0.85;
        sm.position.y = 16.58 + Math.sin(t * 1.4 + i) * 0.18;
        sm.scale.setScalar(1.0 * (1 - 0.4 * skyWindow));
      });
      beams.forEach((b, i) => {
        const s = i < 2 ? -1 : 1;
        b.rotation.z = s * (-0.36 + Math.sin(t * 0.46 + i * 1.3) * 0.28);
        b.rotation.x = Math.cos(t * 0.32 + i) * 0.18;
      });
      const lit = drive.finale ? Math.min(BN + 8, fwShow.t * 10) : (t * 6) % (BN + 20);
      for (let i = 0; i < BN; i++) {
        const k = i < lit ? 1.0 + 1.15 * Math.max(0, 1 - (lit - i) / 6) : 0.14;
        bulbs.setColorAt(i, cOn.setRGB(1.32 * k, 0.84 * k, 0.22 * k));
      }
      bulbs.instanceColor.needsUpdate = true;
      banners.forEach((b, i) => {
        b.position.x = lerp([-11.6, -6.2, 6.2, 11.6][i], [-14.2, -12.3, 12.3, 14.2][i], parted);
        b.position.y = 13.62 + parted * 0.18; b.scale.setScalar(1 - parted * 0.22);
        b.rotation.y = Math.sin(t * 0.9 + i) * 0.1; b.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.04;
      });
      for (let i = 0; i < SC; i++) {
        const c = cl[i], a = c.a + t * c.w;
        _m4.compose(_v3.set(Math.cos(a) * c.r, c.y + Math.sin(t * 0.8 + c.p) * 0.4, Math.sin(a) * c.r * 0.48), _q.setFromEuler(_e.set(0, t + c.p, 0)), _s3.setScalar(c.s * (0.78 + 0.29 * Math.sin(t * 3 + c.p)) * (1 - 0.91 * skyWindow)));
        cluster.setMatrixAt(i, _m4);
      }
      cluster.instanceMatrix.needsUpdate = true;
    });
    plaque(g, st, -14.8, -2.2, 0.15);
  }
};

/* ── 07c 局部复用工具（无跨模块命名冲突） ── */
let _mbMats = null;
function mb_mats() {
  if (_mbMats) return _mbMats;
  const shadowTex = canvasTex(128, 128, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.36)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  _mbMats = {
    obsidian: new THREE.MeshPhysicalMaterial({ color: 0x0d121c, metalness: 0.86, roughness: 0.22, clearcoat: 0.55, clearcoatRoughness: 0.14, envMapIntensity: 1.55 }),
    titanium: new THREE.MeshStandardMaterial({ color: 0x7c879c, metalness: 0.90, roughness: 0.30, envMapIntensity: 1.45 }),
    brass: new THREE.MeshPhysicalMaterial({ color: 0xe6bb68, metalness: 0.95, roughness: 0.22, clearcoat: 0.65, clearcoatRoughness: 0.12, envMapIntensity: 1.72 }),
    champagne: new THREE.MeshPhysicalMaterial({ color: 0xf4d692, metalness: 0.92, roughness: 0.16, clearcoat: 0.82, clearcoatRoughness: 0.08, envMapIntensity: 1.9, emissive: 0x4b3208, emissiveIntensity: 0.18 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0x262f3d, metalness: 0.06, roughness: 0.74, envMapIntensity: 0.65 }),
    acrylic: new THREE.MeshPhysicalMaterial({ color: 0xd8f0ff, metalness: 0.08, roughness: 0.05, transparent: true, opacity: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.75, depthWrite: false, side: THREE.DoubleSide }),
    smokedGlass: new THREE.MeshPhysicalMaterial({ color: 0x102034, metalness: 0.24, roughness: 0.07, transparent: true, opacity: 0.52, clearcoat: 1.0, envMapIntensity: 1.85, depthWrite: false, side: THREE.DoubleSide }),
    shadowTex
  };
  return _mbMats;
}

function mb_contactShadow(g, rx, rz, opacity = 0.56, y = 0.03) {
  const M = mb_mats();
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: M.shadowTex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  );
  m.rotation.x = -Math.PI / 2; m.position.y = y;
  g.add(m);
  return m;
}

function mb_extraTex(key, fallbackFn, opts = {}) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, typeof MAX_ANISO !== 'undefined' ? MAX_ANISO : 8);
  tex.wrapS = opts.wrap || THREE.ClampToEdgeWrapping;
  tex.wrapT = opts.wrap || THREE.ClampToEdgeWrapping;
  if (opts.noMips) { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; }
  if (fallbackFn) fallbackFn(tex);
  const src = (typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS && EXTRA_ASSETS[key]) || null;
  if (typeof src === 'string' && src) {
    const im = new Image();
    im.onload = () => {
      tex.image = im;
      tex.needsUpdate = true;
      if (opts.onLoad) opts.onLoad(im, tex);
    };
    im.src = src;
  }
  return tex;
}

function mb_spotCone(color, height, farR, nearR, opacity = 0.14) {
  const geo = new THREE.CylinderGeometry(farR, nearR, height, 24, 1, true);
  geo.translate(0, height / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vNorm; varying vec3 vViewPos;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vViewPos=-mv.xyz; vNorm=normalMatrix*normal; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; varying vec3 vNorm; varying vec3 vViewPos;
      void main(){
        float ndv = abs(dot(normalize(vNorm), normalize(vViewPos)));
        float edge = pow(ndv, 1.45);
        float along = smoothstep(0.0, 0.11, vUv.y) * pow(max(0.0, 1.0 - vUv.y), 1.9);
        float a = edge * along * uOpacity;
        gl_FragColor = vec4(uColor * a * 1.4, a);
      }`
  });
  return new THREE.Mesh(geo, mat);
}

function mb_standee(key, zh, en, tint, frameW = 2.04, frameH = 2.86, arHint = 0.8) {
  const M = mb_mats();
  const group = new THREE.Group();
  const baseY = frameH / 2 + 0.16;
  // 亚克力背板与软背光渐变
  const glowTex = canvasTex(128, 192, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h * 0.48, 8, w / 2, h * 0.48, h * 0.56);
    gr.addColorStop(0, tint + '90'); gr.addColorStop(0.55, tint + '28'); gr.addColorStop(1, tint + '00');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const backGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(frameW - 0.16, frameH - 0.16),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  backGlow.position.set(0, baseY, -0.05);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.065), M.acrylic);
  pane.position.set(0, baseY, -0.02);
  // 阳极氧化细边框 + 霓虹边条
  const borderL = box(0.055, frameH + 0.06, 0.095, M.obsidian, -frameW / 2, baseY, -0.02);
  const borderR = box(0.055, frameH + 0.06, 0.095, M.obsidian, frameW / 2, baseY, -0.02);
  const borderT = box(frameW + 0.1, 0.055, 0.095, M.obsidian, 0, baseY + frameH / 2, -0.02);
  const edgeL = box(0.022, frameH - 0.1, 0.025, neon(tint, 2.2), -frameW / 2 + 0.015, baseY, 0.03);
  const edgeR = box(0.022, frameH - 0.1, 0.025, neon(tint, 2.2), frameW / 2 - 0.015, baseY, 0.03);

  // 真实透明模型娘立绘（按加载后自然比例自适应，防拉伸、防黑边）
  const maxW = frameW - 0.22, maxH = frameH - 0.26;
  const fitSize = ar => (ar > maxW / maxH ? [maxW, maxW / ar] : [maxH * ar, maxH]);
  const [iw, ih] = fitSize(arHint);
  const cutout = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.025, side: THREE.DoubleSide, color: hdr('#ffffff', 1.08) })
  );
  cutout.scale.set(iw, ih, 1);
  cutout.position.set(0, baseY - 0.04, 0.025);
  const tex = mb_extraTex(key, t => {
    const c = document.createElement('canvas'); c.width = 192; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = tint + '44'; rr(ctx, 24, 24, 144, 208, 30); ctx.fill();
    ctx.strokeStyle = tint; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 32px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(en.slice(0, 6), 96, 134);
    t.image = c; t.needsUpdate = true;
  }, {
    onLoad: im => {
      if (im.naturalWidth && im.naturalHeight) {
        const [nw, nh] = fitSize(im.naturalWidth / im.naturalHeight);
        cutout.scale.set(nw, nh, 1);
      }
    }
  });
  cutout.material.map = tex;

  // 底部姓名牌
  const tagTex = canvasTex(256, 72, (c, w, h) => {
    rr(c, 3, 3, w - 6, h - 6, 12); c.fillStyle = 'rgba(10,12,22,0.92)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = tint; c.stroke();
    c.fillStyle = '#ffffff'; c.font = '800 26px sans-serif'; c.textAlign = 'center'; c.fillText(zh, w / 2, 32);
    c.fillStyle = tint; c.font = '700 18px monospace'; c.fillText(en, w / 2, 58);
  });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.42), new THREE.MeshBasicMaterial({ map: tagTex, transparent: true }));
  tag.position.set(0, 0.22, 0.14); tag.rotation.x = -0.28;

  group.add(backGlow, pane, borderL, borderR, borderT, edgeL, edgeR, cutout, tag);
  return group;
}

function buildSign(st, i) {
  const M = mb_mats();
  const g = new THREE.Group();
  mb_contactShadow(g, 2.9, 1.3, 0.50, 0.02);
  const tex = canvasTex(768, 320, (c, w, h) => {
    rr(c, 10, 10, w - 20, h - 20, 28);
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, 'rgba(9,13,26,0.94)'); bg.addColorStop(1, 'rgba(14,20,38,0.90)');
    c.fillStyle = bg; c.fill();
    c.lineWidth = 6; c.strokeStyle = st.accent; c.shadowColor = st.accent; c.shadowBlur = 10; c.stroke();
    c.shadowBlur = 0;
    // 顶部细标尺 + 玻璃斜向高光
    c.fillStyle = st.accent; c.fillRect(46, 42, w - 92, 5);
    c.save(); c.beginPath(); rr(c, 10, 10, w - 20, h - 20, 28); c.clip();
    const gl = c.createLinearGradient(0, 0, w * 0.5, h);
    gl.addColorStop(0, 'rgba(255,255,255,0.08)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.fillRect(0, 0, w, h); c.restore();
    c.textAlign = 'center';
    c.fillStyle = 'rgba(205,222,248,0.94)'; c.font = '600 28px monospace';
    c.fillText(`STOP ${pad2(i + 1)} · DAY ${st.day}`, w / 2, 96);
    c.fillStyle = '#ffffff'; c.font = '800 94px monospace'; c.shadowColor = st.accent; c.shadowBlur = 10;
    c.fillText(st.shortVer, w / 2, 196, w - 80);
    c.shadowBlur = 0; c.fillStyle = 'rgba(238,245,255,0.96)'; c.font = '700 48px sans-serif';
    c.fillText(st.shortName, w / 2, 270, w - 80);
  });
  const panelMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: hdr('#ffffff', 1.3) });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(5.95, 2.48), panelMat);
  panel.position.set(0, 3.85, 0.14);
  const backInfo = panel.clone(); backInfo.rotation.y = Math.PI; backInfo.position.z = -0.14;
  // 倒角阳极氧化钢塔框 + 玻璃背光边条
  g.add(
    panel, backInfo,
    box(6.22, 2.74, 0.24, M.obsidian, 0, 3.85, 0),
    box(6.34, 0.08, 0.30, M.titanium, 0, 5.26, 0),
    box(6.34, 0.08, 0.30, M.titanium, 0, 2.44, 0),
    box(0.06, 2.52, 0.30, neon(st.accent, 2.4), -3.14, 3.85, 0),
    box(0.06, 2.52, 0.30, neon(st.accent, 2.4), 3.14, 3.85, 0),
    box(6.02, 0.05, 0.28, neon(st.accent, 2.2), 0, 2.38, 0),
    // 双锥形钢立柱 + 混凝土锚座
    box(0.28, 2.55, 0.32, M.obsidian, -2.32, 1.28, 0),
    box(0.28, 2.55, 0.32, M.obsidian, 2.32, 1.28, 0),
    box(0.86, 0.26, 0.86, M.concrete, -2.32, 0.13, 0),
    box(0.86, 0.26, 0.86, M.concrete, 2.32, 0.13, 0),
    box(0.92, 0.08, 0.92, M.obsidian, -2.32, 0.28, 0),
    box(0.92, 0.08, 0.92, M.obsidian, 2.32, 0.28, 0),
    // 顶部悬臂洗墙灯条 + 警示灯珠
    box(6.3, 0.07, 0.14, M.titanium, 0, 5.42, 0.28),
    box(5.6, 0.04, 0.06, neon('#fff3d4', 2.8), 0, 5.38, 0.32),
    box(0.14, 0.14, 0.14, neon(st.accent, 3.2), -2.95, 5.46, 0),
    box(0.14, 0.14, 0.14, neon(st.accent, 3.2), 2.95, 5.46, 0)
  );
  return g;
}

const monuments = STATIONS.map((st, i) => {
  const z = i * SEG;
  const side = i % 2 === 0 ? -1 : 1;
  const root = new THREE.Group();
  const anim = [];
  const sign = buildSign(st, i);
  sign.position.set(side * (ROAD_HALF + 4.2), 0, z + 20.76);
  sign.rotation.y = Math.PI + side * 0.19;
  sign.scale.setScalar(1.04);
  root.add(sign);
  const g = new THREE.Group();
  if (st.isFinale) {
    g.position.set(0, 0, z + 16);
  } else {
    g.position.set(side * (ROAD_HALF + 9.6), 0, z + 8);
  }
  g.rotation.y = Math.PI + side * (st.isFinale ? 0 : ({ garage: 0.39, prism: 0.17, mascot: 0.21, crystal: 0.1, forge: 0.11, bridge: 0.12, harbor: 0.11, equalizer: 0.16 })[st.landmark] || 0);
  g.scale.setScalar(st.isFinale ? 1.0 : 1.22);
  st.idx = i;
  LANDMARKS[st.landmark](g, st.accent, anim, st);
  root.add(g);
  scene.add(root);
  return { root, anim, z, st, side };
});
const stationLights = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 52, 2); scene.add(l); return l; });
