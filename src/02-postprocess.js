/* =========================================================================
 * 2. POST-PROCESSING · AgX 电影级色调映射 / 13-tap Dual-Kawase HDR 泛光 / 变形拉丝光斑
 * ========================================================================= */
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
fsGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsMesh = new THREE.Mesh(fsGeo);
fsMesh.frustumCulled = false;
const fsScene = new THREE.Scene();
fsScene.add(fsMesh);
const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mkPass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
function runPass(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
function makeRT(w, h, opts = {}) {
  return new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w)), Math.max(2, Math.floor(h)), {
    type: HDR, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!opts.depth, samples: opts.samples || 0
  });
}

const BLOOM_LEVELS = 6;
let rtScene = null, rtMirror = null;
const bloomDown = [], bloomUp = [];

/* Karis 加权亮部预滤波 + 软高光滚落肩部：防止烟花与群星炸亮导致全屏乳白泛光 */
const prefilterMat = mkPass(`
  uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee; varying vec2 vUv;
  float karisW(vec3 c){ return 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
  void main(){
    vec3 a = min(texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb, vec3(16.0));
    vec3 b = min(texture2D(tSrc, vUv + uTexel * vec2( 0.5, -0.5)).rgb, vec3(16.0));
    vec3 c = min(texture2D(tSrc, vUv + uTexel * vec2(-0.5,  0.5)).rgb, vec3(16.0));
    vec3 d = min(texture2D(tSrc, vUv + uTexel * vec2( 0.5,  0.5)).rgb, vec3(16.0));
    float wa = karisW(a), wb = karisW(b), wc = karisW(c), wd = karisW(d);
    vec3 col = max((a * wa + b * wb + c * wc + d * wd) / max(wa + wb + wc + wd, 1e-4), vec3(0.0));
    float br = max(col.r, max(col.g, col.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4);
    float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
    vec3 outB = col * contrib;
    /* 软上限压缩：防止大面积亮群淹没暗夜黑丝绒天空 */
    float oLum = dot(outB, vec3(0.2126, 0.7152, 0.0722));
    outB /= (1.0 + oLum * 0.24);
    gl_FragColor = vec4(min(outB, vec3(4.5)), 1.0);
  }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 1.28 }, uKnee: { value: 0.44 } });

/* 能量守恒 13-tap Dual-Kawase 降采样（无运动锯齿与闪点） */
const downMat = mkPass(`
  uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
  void main(){
    vec2 t = uTexel * 2.0;
    vec3 a = texture2D(tSrc, vUv + t * vec2(-1.0,  1.0)).rgb;
    vec3 b = texture2D(tSrc, vUv + t * vec2( 0.0,  1.0)).rgb;
    vec3 c = texture2D(tSrc, vUv + t * vec2( 1.0,  1.0)).rgb;
    vec3 d = texture2D(tSrc, vUv + t * vec2(-1.0,  0.0)).rgb;
    vec3 e = texture2D(tSrc, vUv).rgb;
    vec3 f = texture2D(tSrc, vUv + t * vec2( 1.0,  0.0)).rgb;
    vec3 g = texture2D(tSrc, vUv + t * vec2(-1.0, -1.0)).rgb;
    vec3 h = texture2D(tSrc, vUv + t * vec2( 0.0, -1.0)).rgb;
    vec3 i = texture2D(tSrc, vUv + t * vec2( 1.0, -1.0)).rgb;
    vec3 j = texture2D(tSrc, vUv + t * vec2(-0.5,  0.5)).rgb;
    vec3 k = texture2D(tSrc, vUv + t * vec2( 0.5,  0.5)).rgb;
    vec3 l = texture2D(tSrc, vUv + t * vec2(-0.5, -0.5)).rgb;
    vec3 m = texture2D(tSrc, vUv + t * vec2( 0.5, -0.5)).rgb;
    vec3 outC = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
    gl_FragColor = vec4(outC, 1.0);
  }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });

/* 9-tap 帐篷滤波上采样 + 分级能量均衡：核心清晰、外晕丝绒柔美 */
const upMat = mkPass(`
  uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; varying vec2 vUv;
  void main(){
    vec2 t = uTexel * 2.25;
    vec3 s = texture2D(tLow, vUv + vec2(-t.x,  t.y)).rgb;
    s += texture2D(tLow, vUv + vec2(0.0,  t.y)).rgb * 2.0;
    s += texture2D(tLow, vUv + vec2( t.x,  t.y)).rgb;
    s += texture2D(tLow, vUv + vec2(-t.x, 0.0)).rgb * 2.0;
    s += texture2D(tLow, vUv).rgb * 4.0;
    s += texture2D(tLow, vUv + vec2( t.x, 0.0)).rgb * 2.0;
    s += texture2D(tLow, vUv + vec2(-t.x, -t.y)).rgb;
    s += texture2D(tLow, vUv + vec2(0.0, -t.y)).rgb * 2.0;
    s += texture2D(tLow, vUv + vec2( t.x, -t.y)).rgb;
    vec3 hi = texture2D(tHigh, vUv).rgb;
    gl_FragColor = vec4(hi * 0.34 + (s / 16.0) * 0.48, 1.0);
  }`, { tLow: { value: null }, tHigh: { value: null }, uTexel: { value: new THREE.Vector2() } });

const compU = {
  tScene: { value: null }, tBloom: { value: null }, tStreak: { value: null }, tDirt: { value: TEX.dirt },
  uRes: { value: new THREE.Vector2(1, 1) },
  uTime: { value: 0 }, uBloom: { value: 0.12 }, uExposure: { value: 1.05 }, uBlur: { value: 0 }, uFade: { value: 0 },
  uDirt: { value: 0.12 }, uStreak: { value: 0.09 }, uCut: { value: 0 }, uCutCol: { value: new THREE.Color('#ff5263') },
  uLeak: { value: 0 }, uWarm: { value: 0 },
  /* AAA 生物群系调色扩展（全部带安全默认值） */
  uNight: { value: 0 },
  uStreakTint: { value: new THREE.Color('#5ea8ff') },
  uShadowTint: { value: new THREE.Color('#040814') },
  uHighlightTint: { value: new THREE.Color('#fff7eb') },
  uSat: { value: 1.14 },
  uContrast: { value: 1.18 },
  uVignette: { value: 0.34 },
  uGrain: { value: 0.0085 }
};

const compMat = mkPass(`
  uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tStreak; uniform sampler2D tDirt;
  uniform vec2 uRes;
  uniform float uTime, uBloom, uExposure, uBlur, uFade, uDirt, uStreak, uCut, uLeak, uWarm;
  uniform float uNight, uSat, uContrast, uVignette, uGrain;
  uniform vec3 uCutCol, uStreakTint, uShadowTint, uHighlightTint;
  varying vec2 vUv;

  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

  /* Blender 4 / Troy Sobotka AgX 色调映射（列主序）：保持糖果红车漆饱满不偏橘粉，高光丝滑滚落 */
  const mat3 LINEAR_SRGB_TO_REC2020 = mat3(
    0.6274, 0.0691, 0.0164,
    0.3293, 0.9195, 0.0880,
    0.0433, 0.0113, 0.8956
  );
  const mat3 LINEAR_REC2020_TO_SRGB = mat3(
     1.6605, -0.1246, -0.0182,
    -0.5876,  1.1329, -0.1006,
    -0.0728, -0.0083,  1.1187
  );
  const mat3 AGX_INSET = mat3(
    0.856627153315983,  0.137318972929847,  0.11189821299995,
    0.0951212405381588, 0.761241990602591,  0.0767994186031903,
    0.0482516061458583, 0.101439036467562,  0.811302368396859
  );
  const mat3 AGX_OUTSET = mat3(
     1.1271005818144368, -0.1413297634984383, -0.14132976349843826,
    -0.11060664309660323, 1.157823702216272,  -0.11060664309660294,
    -0.016493938717834573,-0.016493938717834257, 1.2519364065950405
  );
  vec3 agxPoly(vec3 x){
    vec3 x2 = x * x;
    vec3 x4 = x2 * x2;
    return + 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
  }
  vec3 agxTonemap(vec3 col, float powerVal, float satVal){
    const float minEv = -12.47393;
    const float maxEv = 4.026069;
    col = max(col, vec3(0.0));
    col = LINEAR_SRGB_TO_REC2020 * col;
    col = AGX_INSET * col;
    col = max(col, vec3(1e-10));
    col = (log2(col) - minEv) / (maxEv - minEv);
    col = clamp(col, 0.0, 1.0);
    col = max(agxPoly(col), vec3(0.0));
    col = pow(max(col, vec3(1e-6)), vec3(powerVal));
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = vec3(luma) + (col - vec3(luma)) * satVal;
    col = AGX_OUTSET * col;
    col = pow(max(col, vec3(1e-6)), vec3(2.2));
    col = LINEAR_REC2020_TO_SRGB * col;
    return clamp(col, 0.0, 1.0);
  }
  vec3 linToSRGB(vec3 c){
    c = clamp(c, 0.0, 1.0);
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  void main(){
    vec2 d = vUv - 0.5;
    float r2 = dot(d, d);
    /* 边缘微色差 + 切镜镜头呼吸 */
    vec2 ca = d * r2 * (0.0014 + uCut * 0.014);
    vec3 col = vec3(
      texture2D(tScene, vUv - ca).r,
      texture2D(tScene, vUv).g,
      texture2D(tScene, vUv + ca).b
    );
    float blurK = uBlur + uCut * 0.22;
    if (blurK > 0.0005) {
      vec3 acc = vec3(0.0);
      for (int i = 1; i <= 6; i++) {
        acc += texture2D(tScene, vUv - d * r2 * blurK * float(i) / 6.0).rgb;
      }
      col = mix(col, acc / 6.0, clamp(r2 * 7.2 + uCut * 0.6, 0.0, 1.0));
    }

    /* 收敛丝绒 Dual-Kawase HDR 泛光 + 极克制镜头污渍（避免亮场拉灰天空） */
    vec3 bloom = max(texture2D(tBloom, vUv).rgb, vec3(0.0));
    vec3 softBloom = bloom / (1.0 + bloom * 0.22);
    vec3 dirt = texture2D(tDirt, vUv).rgb;
    col += softBloom * (uBloom + dirt * uDirt * uBloom * 0.95);

    /* Panavision 变形宽银幕双色横向拉丝光斑（带阈值门控：只拉丝真正极亮的灯核与烟花芯） */
    if (uStreak > 0.001) {
      vec3 wideS = vec3(0.0);
      vec3 coreS = vec3(0.0);
      for (int i = -7; i <= 7; i++) {
        float fi = float(i);
        vec3 s = max(texture2D(tStreak, vUv + vec2(fi * 0.014, 0.0)).rgb - 0.36, vec3(0.0));
        wideS += s * exp(-abs(fi) * 0.48);
        coreS += s * exp(-abs(fi) * 0.78);
      }
      vec3 panTint = mix(vec3(0.32, 0.64, 1.38), uStreakTint * 1.10, 0.48);
      vec3 warmCore = mix(vec3(1.25, 0.90, 0.50), uStreakTint * 1.22, 0.35);
      vec3 streakCol = min(wideS * 0.24, vec3(1.4)) * panTint + min(coreS * 0.22, vec3(1.2)) * warmCore;
      col += streakCol * uStreak;
    }

    /* 切镜 / 终章侧边漏光 */
    float leak = smoothstep(0.60, 0.0, vUv.x + sin(vUv.y * 3.0 + uTime * 0.4) * 0.05) * (uLeak + uCut * 0.55);
    col += uCutCol * leak * 0.42 + vec3(1.0, 0.82, 0.52) * leak * 0.20;

    /* 曝光 + 轻微生物群系高光/暗部色彩分离（保持黑位纯净，不抬灰底） */
    col = max(col, vec3(0.0)) * (uExposure * (1.0 + uCut * 0.16));
    float preLum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col *= mix(vec3(1.0), uHighlightTint, smoothstep(0.65, 3.2, preLum) * 0.22);
    vec3 shBias = mix(vec3(0.95, 0.99, 1.07), uShadowTint * 1.8 + 0.82, 0.35);
    col = mix(col, col * shBias, (1.0 - smoothstep(0.0, 0.26, preLum)) * (0.35 + uNight * 0.35));

    /* AgX 电影色调映射（零黑位灰抬） */
    col = agxTonemap(col, uContrast, uSat);

    /* 极轻微终章暖金润色 */
    col = mix(col, col * vec3(1.045, 0.995, 0.935), clamp(uWarm * 0.55, 0.0, 0.38));

    /* 柔和宽银幕暗角 */
    float vig = 1.0 - smoothstep(0.46, 1.08, length(d * vec2(1.08, 1.0)) * 1.28);
    col *= mix(1.0 - uVignette, 1.0, vig);

    /* 精确线性→sRGB：暗夜直达 #03060f 深邃天鹅绒黑 */
    col = linToSRGB(col);

    /* 暗部极轻度冷调，锚定纯黑不泛灰 */
    float tone = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = max(col + vec3(-0.002, 0.0005, 0.005) * smoothstep(0.015, 0.14, tone) * (1.0 - smoothstep(0.18, 0.52, tone)) * uNight, vec3(0.0));

    /* 三角分布 35mm 细胶片颗粒 + 消除 8-bit 暗夜天空色带 */
    vec2 gUv = vUv * uRes + fract(uTime * 1.37) * 97.3;
    float tri = (h21(gUv) + h21(gUv + 17.3)) - 1.0;
    float grainAmt = uGrain * (0.45 + 0.55 * (1.0 - smoothstep(0.05, 0.75, tone)));
    col = clamp(col + tri * grainAmt, 0.0, 1.0);

    gl_FragColor = vec4(col * uFade, 1.0);
  }`, compU);

function renderBloom() {
  let src = rtScene, sw = src.width, sh = src.height;
  for (let i = 0; i < BLOOM_LEVELS; i++) {
    const m = i === 0 ? prefilterMat : downMat;
    m.uniforms.tSrc.value = src.texture;
    m.uniforms.uTexel.value.set(0.5 / sw, 0.5 / sh);
    runPass(m, bloomDown[i]);
    src = bloomDown[i]; sw = src.width; sh = src.height;
  }
  let low = bloomDown[BLOOM_LEVELS - 1];
  for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
    upMat.uniforms.tLow.value = low.texture;
    upMat.uniforms.tHigh.value = bloomDown[i].texture;
    upMat.uniforms.uTexel.value.set(0.5 / low.width, 0.5 / low.height);
    runPass(upMat, bloomUp[i]);
    low = bloomUp[i];
  }
  compU.tStreak.value = bloomUp[2].texture;
  return bloomUp[0].texture;
}
