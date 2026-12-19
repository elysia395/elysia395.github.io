/* =========================================================================
 * 3. SKY DOME · 瑞利/米氏散射、多层视差体积云、立体极光幕帘、银河与月亮
 * ========================================================================= */
const skyU = {
  uShow: { value: 0 }, uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
  uSunCol: { value: new THREE.Color() }, uAccent: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0.2, 0.12, 1).normalize() },
  uMoonDir: { value: new THREE.Vector3(-0.34, 0.30, 0.89).normalize() },
  uTime: { value: 0 }, uGain: { value: 1.0 }, uNight: { value: 0 }, uStars: { value: 0.2 },
  uClouds: { value: 0.5 }, uAurora: { value: 0 }, uGold: { value: 0 }, tClouds: { value: TEX.clouds }
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 64, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform vec3 uTop, uMid, uBot, uSunCol, uAccent, uFog, uSunDir, uMoonDir;
    uniform float uTime, uGain, uNight, uStars, uClouds, uAurora, uGold, uShow;
    uniform sampler2D tClouds;
    varying vec3 vDir;

    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float h31(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
    vec3 h33(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yxz + 19.19); return fract((p.xxy + p.yxx) * p.zyx); }
    float vn(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = 0.52;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) { v += a * vn(p); p = rot * p * 2.04 + 1.7; a *= 0.48; }
      return v;
    }
    float hgPhase(float cosTheta, float g){
      float g2 = g * g;
      return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.0001), 1.5));
    }

    /* 无极点拉伸的 3D 球面方向星点层 */
    vec3 starLayer(vec3 d, float scale, float density, float sizePx, float t){
      vec3 p = d * scale;
      vec3 id = floor(p);
      vec3 f = fract(p) - 0.5;
      float r = h31(id);
      if (r < density) return vec3(0.0);
      vec3 jit = (h33(id + 13.7) - 0.5) * 0.62;
      vec3 rel = f - jit;
      float dist = length(rel - d * dot(rel, d));
      float core = smoothstep(sizePx, 0.0, dist);
      float halo = exp(-dist * dist * 160.0) * 0.25;
      float tw = 0.66 + 0.34 * sin(t * (0.9 + r * 3.4) + r * 91.0);
      /* 真实黑体星色温：蓝巨星 / 纯白 / 琥珀橙 */
      float temp = fract(r * 17.3);
      vec3 sc = mix(vec3(0.66, 0.82, 1.0), vec3(1.0, 0.96, 0.92), smoothstep(0.0, 0.55, temp));
      sc = mix(sc, vec3(1.0, 0.78, 0.48), smoothstep(0.68, 1.0, temp));
      float bright = mix(0.55, 2.2, pow(max(fract(r * 41.7), 0.001), 2.2));
      return sc * (core * bright + halo) * tw;
    }

    /* 单层立体垂直极光幕帘（含底部电离亮边、垂直射线褶皱与色彩高度渐变） */
    vec3 auroraCurtain(float az, float h, float t, float freq, float phase, float baseH, float spanH, float speed, vec3 cLow, vec3 cMid, vec3 cTop){
      float wave = sin(az * freq + t * speed + phase) * 0.055
                 + sin(az * (freq * 2.31) - t * speed * 1.4 + phase * 1.9) * 0.028
                 + (fbm(vec2(az * 1.8 + phase, t * 0.045)) - 0.5) * 0.085;
      float y = (h - (baseH + wave)) / spanH;
      if (y < -0.05 || y > 1.15) return vec3(0.0);
      /* 底部陡峭电离亮边 + 向上柔散衰减 */
      float lower = smoothstep(0.0, 0.11, y);
      float upper = exp(-max(y - 0.08, 0.0) * 2.75) * (1.0 - smoothstep(0.82, 1.08, y));
      float profile = lower * upper;
      /* 垂直高能射线褶皱 */
      float rayU = az * 14.0 + wave * 9.0 + t * 0.09;
      float rays = fbm(vec2(rayU, y * 0.42 - t * 0.06));
      float fine = 0.55 + 0.45 * sin(az * 38.0 + rays * 6.5 - t * 0.72);
      float intensity = profile * mix(0.28, 1.35, smoothstep(0.26, 0.78, rays) * fine);
      vec3 gCol = mix(cLow, cMid, smoothstep(0.05, 0.42, y));
      gCol = mix(gCol, cTop, smoothstep(0.36, 0.92, y));
      return gCol * intensity;
    }

    void main(){
      vec3 d = normalize(vDir);
      float h = d.y;
      float up = max(h, 0.0);
      float cosSun = dot(d, uSunDir);
      float sd = max(cosSun, 0.0);

      /* 1. 瑞利大气梯度 + 地平线光学厚度（暗夜沉入深邃曜石蓝黑 #030612，晴昼透出清澈蔚蓝） */
      float airmass = pow(max(1.0 - up, 0.001), 4.0);
      float dayClean = 1.0 - smoothstep(0.05, 0.45, uNight);
      vec3 zenithCol = mix(uTop * mix(vec3(1.0), vec3(0.76, 0.96, 1.38), dayClean * 0.58), vec3(0.0018, 0.0038, 0.016), uNight * 0.86);
      vec3 midCol = mix(uMid * mix(vec3(1.0), vec3(0.86, 0.98, 1.24), dayClean * 0.42), uTop * 0.26 + vec3(0.003, 0.007, 0.022), uNight * 0.72);
      vec3 botCol = mix(uBot, uMid * 0.34 + uBot * 0.10, uNight * 0.74);
      vec3 col = mix(midCol, zenithCol, smoothstep(0.07, 0.62, up));
      col = mix(col, botCol, clamp(airmass * 0.82 + exp(-abs(h) * 10.5) * 0.18, 0.0, 1.0));

      /* 黄昏反向金星带（背日面玫瑰紫余晖） */
      float belt = (1.0 - uNight) * smoothstep(0.0, 0.35, -cosSun) * exp(-abs(h - 0.075) * 14.0) * (1.0 - smoothstep(0.25, 0.48, uSunDir.y));
      col += mix(vec3(0.85, 0.44, 0.58), uMid * 1.1, 0.45) * belt * 0.22;

      /* 2. Henyey-Greenstein 米氏前向散射与日轮 */
      float dayVis = 1.0 - uNight * 0.90;
      float mieBroad = hgPhase(cosSun, 0.68) * (0.28 + airmass * 0.95);
      float mieTight = hgPhase(cosSun, 0.92) * 0.14;
      float sunAng = acos(clamp(cosSun, -1.0, 1.0));
      float sunDisc = (1.0 - smoothstep(0.018, 0.024, sunAng));
      float sunLimb = smoothstep(0.024, 0.0, sunAng);
      col += uSunCol * ((mieBroad * 0.78 + mieTight * 0.85) * dayVis + sunDisc * (2.6 + sunLimb * 1.4) * dayVis);
      col += uSunCol * pow(sd, 4.0) * exp(-abs(h) * 6.0) * 0.38 * dayVis;

      /* 3. 深邃星空、3D 球面双尺度星场、倾斜银河暗尘带与流星 */
      if (uStars > 0.01 && h > -0.02) {
        float starVis = smoothstep(0.0, 0.20, h) * (0.28 + 0.72 * clamp(uNight + 0.25, 0.0, 1.0));
        vec3 st = starLayer(d, 56.0, 0.968, 0.11, uTime) * 1.45
                + starLayer(d, 104.0, 0.955, 0.13, uTime * 0.7) * 0.62;
        col += st * starVis * uStars;

        /* 倾斜银河带（银心暖琥珀 + 外臂湛蓝 + 有机暗尘裂隙） */
        vec3 mwNormal = normalize(vec3(0.46, 0.58, -0.67));
        float galLat = dot(d, mwNormal);
        float mwBand = exp(-galLat * galLat * 14.5);
        vec3 coreDir = normalize(vec3(-0.32, 0.28, 0.90));
        float coreGlow = pow(max(dot(d, coreDir), 0.0), 6.0) * mwBand;
        float mwCloud = fbm(d.xz * 4.6 + vec2(d.y * 2.8, -d.y * 1.9));
        float dustRift = smoothstep(0.40, 0.74, fbm(d.xz * 8.4 + d.y * 5.2 + 3.1));
        vec3 mwBase = mix(vec3(0.24, 0.38, 0.86), vec3(0.96, 0.76, 0.52), clamp(coreGlow * 2.4 + uGold * 0.45, 0.0, 1.0));
        float mwEnergy = mwBand * (0.22 + 0.78 * mwCloud) * (1.0 - dustRift * 0.68);
        col += mwBase * mwEnergy * (0.14 + coreGlow * 0.22) * starVis * uStars;

        /* 流星：偶发亮绿色-银白离子尾迹 */
        float mslot = floor(uTime / 4.3), mf = fract(uTime / 4.3);
        float mOn = step(0.52, h21(vec2(mslot, 9.1))) * (1.0 - smoothstep(0.11, 0.19, mf));
        if (mOn > 0.001) {
          float az = atan(d.x, d.z);
          vec2 m0 = vec2((h21(vec2(mslot, 1.7)) - 0.5) * 1.5, 0.34 + h21(vec2(mslot, 4.3)) * 0.32);
          vec2 mdir = normalize(vec2(h21(vec2(mslot, 2.2)) > 0.5 ? 1.0 : -1.0, -0.52));
          vec2 head = m0 + mdir * mf * 2.6;
          vec2 rel = vec2(az, h) - head;
          float along = dot(rel, -mdir);
          float across = abs(rel.x * mdir.y - rel.y * mdir.x);
          float trail = step(0.0, along) * exp(-along * 16.0) * (1.0 - smoothstep(0.0, 0.0032, across));
          float headFlash = exp(-length(rel) * 120.0) * 1.4;
          col += (vec3(0.68, 0.96, 0.92) * trail * 2.8 + vec3(1.0, 0.98, 0.92) * headFlash) * mOn * starVis * uStars;
        }
      }

      /* 4. 夜晚银月 + 环形山纹理 + 冰晶薄晕 */
      float moonVis = smoothstep(0.22, 0.65, uNight);
      if (moonVis > 0.005 && h > -0.01) {
        float cosM = dot(d, uMoonDir);
        float mAng = acos(clamp(cosM, -1.0, 1.0));
        float mRad = 0.025;
        float mDisc = 1.0 - smoothstep(mRad * 0.90, mRad, mAng);
        if (mDisc > 0.001) {
          vec3 mRight = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
          vec3 mUp = cross(uMoonDir, mRight);
          vec2 mUv = vec2(dot(d, mRight), dot(d, mUp)) / mRad;
          float maria = fbm(mUv * 2.4 + 4.1);
          float limb = sqrt(max(1.0 - dot(mUv, mUv), 0.0));
          vec3 mCol = mix(vec3(0.46, 0.54, 0.68), vec3(0.95, 0.98, 1.06), maria * 0.62 + 0.38) * (0.62 + 0.38 * limb);
          col = mix(col, mCol * 1.08, mDisc * moonVis * (1.0 - uShow * 0.35));
        }
        float mHalo = exp(-mAng * 16.0) * 0.14 + exp(-pow((mAng - 0.13) / 0.016, 2.0)) * 0.025;
        col += vec3(0.56, 0.72, 0.98) * mHalo * moonVis * (1.0 - uShow * 0.45);
      }

      /* 5. 多层立体垂直极光幕帘（绿→青→品红/紫红跃动，终章适度收敛不遮蔽星空） */
      if (uAurora > 0.01 && h > 0.01) {
        float az = atan(d.x, d.z);
        float auFade = smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.62, 0.92, h));
        float auCalm = mix(1.0, 0.52, uGold * uNight);
        vec3 c1Low = mix(vec3(0.08, 1.12, 0.66), mix(uAccent, vec3(0.22, 0.96, 0.70), 0.5), 0.45);
        vec3 c1Mid = mix(vec3(0.06, 0.74, 0.96), vec3(0.92, 0.70, 0.36), uGold * 0.32);
        vec3 c1Top = mix(vec3(0.58, 0.16, 0.92), vec3(0.84, 0.22, 0.62), uGold * 0.45);
        vec3 au = auroraCurtain(az, h, uTime, 2.6, 0.2, 0.18, 0.36, 0.09, c1Low, c1Mid, c1Top) * 0.46
                + auroraCurtain(az, h, uTime, 3.8, 2.1, 0.25, 0.42, -0.07, vec3(0.10, 0.88, 0.92), vec3(0.30, 0.54, 0.98), vec3(0.80, 0.18, 0.84)) * 0.32
                + auroraCurtain(az, h, uTime, 5.1, 4.4, 0.15, 0.28, 0.12, c1Low * 0.85, c1Mid * 0.80, vec3(0.38, 0.22, 0.94)) * 0.18;
        col += au * auFade * uAurora * auCalm * (0.42 + 0.50 * uNight + 0.08);
      }

      /* 6. 多层视差体积感云层（晴昼雕塑感白积云配蔚蓝晴隙，暗夜轻盈剪影不糊成灰片） */
      if (uClouds > 0.01 && h > 0.0) {
        float cFade = smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.58, 0.96, h));
        /* 高空卷云丝 */
        vec2 ciUv = d.xz / (h + 0.18) * 0.45 + vec2(uTime * 0.0085, uTime * 0.0025);
        float cirrus = smoothstep(0.58, 0.88, fbm(vec2(ciUv.x * 2.4, ciUv.y * 0.65))) * 0.28;
        vec3 ciCol = mix(uSunCol * 0.98 + uBot * 0.28, vec3(0.10, 0.16, 0.28), uNight * 0.84);
        col = mix(col, ciCol, cirrus * cFade * uClouds * 0.40);

        /* 中层雕塑感积云：提高阈值留出清晰蓝天间隙 */
        vec2 cUv = d.xz / (h + 0.20) * 0.58 + vec2(uTime * 0.0052, uTime * 0.0018);
        float warp = fbm(cUv * 0.85 + vec2(0.0, uTime * 0.001));
        vec2 wUv = cUv + (warp - 0.5) * 0.22;
        float n = fbm(wUv * 1.42);
        float ct = texture2D(tClouds, wUv * 0.24 + vec2(uTime * 0.0012, 0.0)).r;
        float ct2 = texture2D(tClouds, wUv * 0.68 + vec2(0.31, uTime * 0.0017)).r;
        float density = n * 0.56 + ct * 0.28 + ct2 * 0.16;
        float alpha = smoothstep(0.56, 0.83, density);
        if (alpha > 0.002) {
          vec2 sunStep = uSunDir.xz * 0.095;
          float nSh = fbm((wUv + sunStep) * 1.42) * 0.6 + texture2D(tClouds, (wUv + sunStep) * 0.24).r * 0.4;
          float lit = clamp(0.46 + (density - nSh) * 3.6, 0.0, 1.0);
          vec3 darkBase = mix(uTop * 0.52 + uMid * 0.34, vec3(0.009, 0.014, 0.036), uNight * 0.90);
          vec3 sunTop = mix(uSunCol * 1.28 + uBot * 0.22, vec3(0.06, 0.10, 0.20), uNight * 0.84);
          vec3 cCol = mix(darkBase, sunTop, lit);
          /* 前向散射银边 */
          float silver = (1.0 - smoothstep(0.55, 0.72, density)) * pow(sd, 4.0) * dayVis;
          cCol += uSunCol * silver * 1.8;
          /* 暗夜月光与极光微染 */
          float moonRim = (1.0 - smoothstep(0.56, 0.74, density)) * pow(max(dot(d, uMoonDir), 0.0), 3.0) * uNight;
          cCol += vec3(0.34, 0.54, 0.84) * moonRim * 0.24;
          cCol += uAccent * uAurora * 0.04 * (1.0 - lit);
          col = mix(col, cCol, alpha * cFade * uClouds * 0.86);
        }
      }

      /* 7. 烟花秀期间温和压暗天幕，保持深邃黑丝绒质感与星星闪烁 */
      col = mix(col, col * 0.28 + vec3(0.0008, 0.0016, 0.0065), uShow * 0.74 * smoothstep(0.0, 0.24, h));
      col *= uGain;

      /* 8. 克制地平线薄雾衔接远山（避免全屏发白乳雾） */
      float horizMist = exp(-abs(h - 0.004) * 24.0) * mix(0.22, 0.08, uNight);
      vec3 mistCol = mix(uFog * (1.0 - uNight * 0.62), uBot * 0.24 + uFog * 0.30, uNight);
      col = mix(col, mistCol, horizMist);
      col = mix(col, uFog * mix(1.0, 0.22, uNight), smoothstep(0.0, -0.24, h));
      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }`
}));
sky.renderOrder = -100;
sky.frustumCulled = false;
scene.add(sky);
