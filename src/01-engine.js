/* =========================================================================
 * 1. ENGINE · 内嵌 Three.js r160 + 生物群系动态 PMREM 环境反射
 * ========================================================================= */
const $ = id => document.getElementById(id);
$('brandIcon').src = ICON;
$('openIcon').src = ICON;
$('favicon').href = ICON;
const ocSub = $('ocSub');

let THREE;
try {
  window.__setBootStage && window.__setBootStage('正在加载 Three.js 3D 引擎…');
  THREE = await import('data:text/javascript;base64,' + ASSETS.three);
} catch (error) {
  ocSub.textContent = '加载内置 3D 引擎失败，请用 Chrome 或 Edge 打开完整的 HTML 文件。';
  $('startChoices').hidden = true; $('openCurtain').classList.add('go', 'failed');
  window.__failBootLoader && window.__failBootLoader('加载 3D 引擎失败，请刷新重试或使用新版 Chrome / Edge / Safari 打开。');
  throw error;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const pad2 = n => String(n).padStart(2, '0');

const canvas = $('stage');
const cinema = $('cinema');
let renderer, graphicsPaused = false, rebuildReflections;
try {
  window.__setBootStage && window.__setBootStage('正在初始化 WebGL 渲染器…');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (err) {
  ocSub.textContent = '当前浏览器无法创建 WebGL2 上下文，请换用新版 Chrome / Edge 再试。';
  ocSub.style.color = '#ff9aa5';
  $('startChoices').hidden = true; $('openCurtain').classList.add('go', 'failed');
  window.__failBootLoader && window.__failBootLoader('当前浏览器无法创建 WebGL 上下文（可能未开启硬件加速或内置浏览器不支持），请换用新版 Chrome / Edge / Safari 打开。');
  throw err;
}
window.__setBootStage && window.__setBootStage('正在生成星海公路与光影贴图…');
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
/* 合成着色器统一完成 AgX 色调映射与线性→sRGB，关闭渲染器自带色调映射避免双重压暗 */
renderer.toneMapping = THREE.NoToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const HDR = (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'))
  ? THREE.HalfFloatType : THREE.UnsignedByteType;

/* ── 离线烘焙细节贴图（沥青骨料 / 原野草地 / 云层 / 镜头污渍 / 胎纹 / 金属漆片） ── */
const texLoader = new THREE.TextureLoader();
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
function assetTex(key, { wrap = true, srgb = false, fallback = [128, 128, 128, 255], aniso = 8 } = {}) {
  let t;
  if (ASSETS[key]) t = texLoader.load(ASSETS[key]);
  else { t = new THREE.DataTexture(new Uint8Array(fallback), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; }
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = Math.min(aniso, MAX_ANISO);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const TEX = {
  asphalt: assetTex('asphalt', { aniso: 16 }),
  ground: assetTex('ground', { aniso: 16 }),
  clouds: assetTex('clouds'),
  dirt: assetTex('lensDirt', { wrap: false, fallback: [0, 0, 0, 255] }),
  tread: assetTex('tread', { fallback: [128, 128, 255, 255] }),
  flakes: assetTex('flakes', { fallback: [128, 128, 255, 255] })
};

/* ── 电影宽幅银幕尺寸（默认 2.39:1，可动态切换无黑边全屏 full） ── */
const ASPECT_STORE_KEY = 'dsh.10k.cinema.aspect';
let cineAspectMode = '2.39';
try {
  const savedAspect = localStorage.getItem(ASPECT_STORE_KEY);
  if (savedAspect === 'full' || savedAspect === '2.39') cineAspectMode = savedAspect;
} catch {}
let CINE_ASPECT = cineAspectMode === 'full'
  ? Math.max(1.0, window.innerWidth / Math.max(1, window.innerHeight))
  : 2.39;
let W = 0, H = 0;
function layoutCinema() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const isFull = cineAspectMode === 'full';
  const aspect = isFull
    ? (vw / Math.max(1, vh))
    : (vw < 720 ? Math.min(2.39, Math.max(1.56, vw / vh)) : 2.39);
  let w = vw, h = isFull ? vh : w / aspect;
  if (!isFull && h > vh) { h = vh; w = h * aspect; }
  w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h));
  CINE_ASPECT = w / Math.max(1, h);
  cinema.style.width = w + 'px';
  cinema.style.height = h + 'px';
  cinema.style.left = isFull ? '0px' : Math.floor((vw - w) / 2) + 'px';
  cinema.style.top = isFull ? '0px' : Math.floor((vh - h) / 2) + 'px';
  W = w; H = h;
  const bar = isFull ? 0 : Math.floor((vh - h) / 2);
  cinema.style.setProperty('--bar', bar + 'px');
  cinema.classList.toggle('full-aspect', isFull);
  cinema.classList.toggle('bars', !isFull && bar >= Math.max(64, Math.min(96, w * 0.044)));
  cinema.classList.toggle('portrait', !isFull && bar >= 158 && vw / vh < 0.86);
  cinema.classList.toggle('compact-height', !isFull && bar < 192);
}
function getCinemaAspectMode() { return cineAspectMode; }
function setCinemaAspectMode(mode) {
  cineAspectMode = mode === 'full' ? 'full' : '2.39';
  try { localStorage.setItem(ASPECT_STORE_KEY, cineAspectMode); } catch {}
  if (typeof resize === 'function') resize();
  else layoutCinema();
  return cineAspectMode;
}

/* ── 旅程布局：更宽的大道 + 更舒展的站距 ── */
const SEG = 156;                       // 每站间距（米）
const MAX_POS = STATIONS.length - 1;   // 11
const MIN_POS = -0.55;
const END_POS = MAX_POS;
const ROUTE_Z0 = -260;
const ROUTE_Z1 = MAX_POS * SEG + 340;
const ROUTE_LEN = ROUTE_Z1 - ROUTE_Z0;
const ROUTE_MID = (ROUTE_Z0 + ROUTE_Z1) / 2;
const ROAD_HALF = 13.2;                // 26.4 米宽大道（双向六车道 + 路肩）
let CAR_X = 2.0;                       // 小红车行驶在右侧第一车道

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xdfa07a, 0.0022);
const camera = new THREE.PerspectiveCamera(44, CINE_ASPECT, 0.23, 6000);
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

/* ── 6 套生物群系 HDR PMREM 环境贴图：初始化预烘焙，行进中按站点无抖动切换 ── */
const BIOME_FOR_STATION = [
  'sunset',        // 0 genesis       盛夏初火
  'dayGlass',      // 1 liquid-glass  琉璃觉醒
  'twilightNeon',  // 2 forge-week    狂飙突进
  'emeraldAurora', // 3 webwallgl-101 极光实时渲染
  'forgeAmber',    // 4 sprint-154    154 提交日熔炉
  'dayGlass',      // 5 sidebar-i18n  金秋晴空侧栏
  'twilightNeon',  // 6 extensions    模型娘紫粉暮色
  'forgeAmber',    // 7 eight-pack    铜金斜拉桥
  'finaleGold',    // 8 trendshift    初雪蓝金都市
  'emeraldAurora', // 9 workshop      冰青工坊港口
  'emeraldAurora', // 10 emerald      翠色晨纱极光
  'finaleGold'     // 11 arch10k      万星曜金终章
];

const ENV_SPECS = {
  sunset: {
    top: '#182452', mid: '#c84b4e', bot: '#ffbe70', gnd: '#0d090a',
    sun: '#fff0c8', sunDir: [0.24, 0.16, 0.96], sunPow: 14.0, sunGain: 2.2,
    strips: [
      ['#fff6e6', 6.2, 0, 23, 2, 28, 3.2, 0],
      ['#ffcf8e', 5.8, 19, 8.5, 13, 18, 2.2, 0],
      ['#8fc4ff', 4.4, -19, 8.0, -11, 18, 2.0, 0],
      ['#ff6278', 3.8, 0, 3.6, -24, 24, 1.8, 0],
      ['#ffe2a6', 5.2, 0, 4.8, 25, 24, 1.6, 0]
    ]
  },
  dayGlass: {
    top: '#1f5fb8', mid: '#78bdf0', bot: '#eaf6ff', gnd: '#223228',
    sun: '#ffffff', sunDir: [-0.28, 0.45, 0.85], sunPow: 10.0, sunGain: 3.0,
    strips: [
      ['#f7fbff', 7.4, 0, 25, 0, 30, 4.5, 0],
      ['#ffffff', 6.8, -14, 16, 18, 20, 3.2, 0],
      ['#bfe4ff', 5.0, 21, 9, -8, 22, 2.6, 0],
      ['#d8f1ff', 4.2, 0, 5.2, -25, 24, 2.2, 0],
      ['#fff9ee', 5.0, 12, 6.5, 22, 18, 2.0, 0]
    ]
  },
  twilightNeon: {
    top: '#1a1242', mid: '#a8368e', bot: '#ff966e', gnd: '#0c0814',
    sun: '#ffd8ee', sunDir: [0.28, 0.14, 0.95], sunPow: 12.0, sunGain: 2.0,
    strips: [
      ['#ffdff5', 5.4, 0, 23, 0, 26, 2.6, 0],
      ['#d86cff', 5.2, 20, 8.8, 11, 20, 2.1, 0],
      ['#56cfff', 5.4, -20, 8.2, -9, 20, 2.2, 0],
      ['#ff68b2', 4.2, 0, 4.0, -24, 22, 1.8, 0],
      ['#ffb87a', 4.8, 4, 4.6, 25, 22, 1.6, 0]
    ]
  },
  forgeAmber: {
    top: '#1c1224', mid: '#9e3226', bot: '#ff9440', gnd: '#120b09',
    sun: '#ffd894', sunDir: [0.22, 0.14, 0.96], sunPow: 13.0, sunGain: 2.4,
    strips: [
      ['#ffe8be', 5.6, 0, 23, 2, 26, 2.8, 0],
      ['#ff8828', 6.4, 20, 7.6, 12, 22, 2.4, 0],
      ['#7eaee8', 3.8, -20, 8.8, -12, 18, 2.0, 0],
      ['#ff5430', 4.5, 0, 3.4, -24, 24, 1.6, 0],
      ['#ffd076', 5.8, -4, 4.8, 25, 22, 1.8, 0]
    ]
  },
  emeraldAurora: {
    top: '#021218', mid: '#084c4a', bot: '#28c4a4', gnd: '#040a0e',
    sun: '#b8fff0', sunDir: [-0.18, 0.18, 0.97], sunPow: 9.0, sunGain: 1.6,
    strips: [
      ['#7efae0', 5.4, -4, 21, 6, 30, 3.2, 0],
      ['#2be8a8', 5.8, 16, 10.5, 14, 24, 2.4, 0],
      ['#3ec8ff', 5.2, -19, 9.5, -6, 22, 2.4, 0],
      ['#8b68ff', 3.2, 2, 14, -20, 22, 2.0, 0],
      ['#9ffff0', 4.2, 0, 4.2, 25, 24, 1.6, 0]
    ]
  },
  finaleGold: {
    top: '#030616', mid: '#141a46', bot: '#563c68', gnd: '#04050c',
    sun: '#ffe8a8', sunDir: [0.08, 0.14, 0.98], sunPow: 11.0, sunGain: 1.9,
    strips: [
      ['#fff1cc', 6.4, 0, 23, 4, 28, 2.8, 0],
      ['#ffd466', 6.0, 19, 9.0, 14, 22, 2.2, 0],
      ['#6ea8ff', 4.8, -19, 9.0, -10, 20, 2.2, 0],
      ['#ffca62', 4.4, 0, 5.0, 25, 26, 1.8, 0],
      ['#ff7a8c', 3.0, 0, 3.4, -24, 20, 1.4, 0]
    ]
  }
};

const ENV_ORDER = ['sunset', 'dayGlass', 'twilightNeon', 'emeraldAurora', 'forgeAmber', 'finaleGold'];
const ENV_TARGETS = {};
let activeEnvBiome = 'sunset';
let pendingEnvBiomes = [];
let _envPmrem = null;
let _envBakeSkipFrames = 2;

function _buildEnvScene(spec) {
  const es = new THREE.Scene();
  const sunD = new THREE.Vector3(spec.sunDir[0], spec.sunDir[1], spec.sunDir[2]).normalize();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uTop: { value: new THREE.Color(spec.top) },
      uMid: { value: new THREE.Color(spec.mid) },
      uBot: { value: new THREE.Color(spec.bot) },
      uGnd: { value: new THREE.Color(spec.gnd) },
      uSun: { value: new THREE.Color(spec.sun) },
      uSunDir: { value: sunD },
      uSunPow: { value: spec.sunPow },
      uSunGain: { value: spec.sunGain }
    },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uTop, uMid, uBot, uGnd, uSun, uSunDir;
      uniform float uSunPow, uSunGain;
      varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        float h = d.y;
        vec3 c = mix(uBot, uMid, smoothstep(-0.04, 0.28, h));
        c = mix(c, uTop, smoothstep(0.22, 0.88, h));
        float sd = max(dot(d, uSunDir), 0.0);
        c += uSun * pow(sd, uSunPow) * uSunGain * smoothstep(-0.08, 0.06, h);
        c += uBot * exp(-abs(h) * 8.0) * 0.25;
        if (h < 0.0) c = mix(c, uGnd, smoothstep(0.0, -0.22, h));
        gl_FragColor = vec4(c, 1.0);
      }`
  })));
  /* 羽化边缘 HDR 摄影棚灯条：赋予车漆清漆与玻璃丝滑无锯齿的高光带 */
  const stripGeo = new THREE.PlaneGeometry(1, 1);
  for (const s of spec.strips) {
    const [col, k, x, y, z, w, h] = s;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uCol: { value: hdr(col, k) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 uCol; varying vec2 vUv;
        void main(){
          vec2 p = vUv * 2.0 - 1.0;
          float fx = smoothstep(1.0, 0.15, abs(p.x));
          float fy = smoothstep(1.0, 0.22, abs(p.y));
          float a = fx * fy * fy;
          gl_FragColor = vec4(uCol * a, a);
        }`
    });
    const m = new THREE.Mesh(stripGeo, mat);
    m.scale.set(w, h, 1);
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    es.add(m);
  }
  return es;
}

function _bakeEnvNow(name) {
  const spec = ENV_SPECS[name];
  if (!spec) return null;
  if (ENV_TARGETS[name]) return ENV_TARGETS[name];
  if (!_envPmrem) _envPmrem = new THREE.PMREMGenerator(renderer);
  const es = _buildEnvScene(spec);
  const rt = _envPmrem.fromScene(es, 0.015);
  es.traverse(obj => {
    if (obj.geometry && obj.geometry.dispose) obj.geometry.dispose();
    if (obj.material && obj.material.dispose) obj.material.dispose();
  });
  ENV_TARGETS[name] = rt;
  const idx = pendingEnvBiomes.indexOf(name);
  if (idx !== -1) pendingEnvBiomes.splice(idx, 1);
  if (pendingEnvBiomes.length === 0 && _envPmrem) {
    _envPmrem.dispose();
    _envPmrem = null;
  }
  return rt;
}

function ensureEnvBiome(name) {
  if (!ENV_SPECS[name]) return null;
  return ENV_TARGETS[name] || _bakeEnvNow(name);
}

/* 每帧最多在后台递增烘焙 1 套 PMREM（前 2 帧跳过，保证冷启动首屏秒开） */
function stepEnvBake() {
  if (pendingEnvBiomes.length === 0) return null;
  if (_envBakeSkipFrames > 0) { _envBakeSkipFrames--; return null; }
  const next = pendingEnvBiomes[0];
  _bakeEnvNow(next);
  return next;
}

function setEnvBiome(name, force = false) {
  if (!ENV_SPECS[name]) return false;
  let target = ENV_TARGETS[name];
  if (!target) {
    if (force) target = ensureEnvBiome(name);
    else {
      const idx = pendingEnvBiomes.indexOf(name);
      if (idx > 0) { pendingEnvBiomes.splice(idx, 1); pendingEnvBiomes.unshift(name); }
      return false;
    }
  }
  if (!target) return false;
  if (scene.environment === target.texture && activeEnvBiome === name) return false;
  activeEnvBiome = name;
  scene.environment = target.texture;
  return true;
}

rebuildReflections = (lostCtx = false) => {
  if (!lostCtx) {
    for (const k of Object.keys(ENV_TARGETS)) {
      try { ENV_TARGETS[k].dispose(); } catch {}
    }
    if (_envPmrem) {
      try { _envPmrem.dispose(); } catch {}
    }
  }
  for (const k of Object.keys(ENV_TARGETS)) delete ENV_TARGETS[k];
  _envPmrem = null;
  _envBakeSkipFrames = 2;
  const useKey = ENV_SPECS[activeEnvBiome] ? activeEnvBiome : 'sunset';
  pendingEnvBiomes = ENV_ORDER.filter(k => k !== useKey);
  _bakeEnvNow(useKey);
  activeEnvBiome = useKey;
  scene.environment = ENV_TARGETS[useKey].texture;
};
rebuildReflections(false);
