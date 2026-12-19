/* =========================================================================
 * 5. WORLD · Wet-Puddle Asphalt PBR / W-Beam Rails / Cobra LED Lamps /
 *            Curved Titanium LED Billboards / Eroded Alpine Ridges
 * ========================================================================= */
let _seed = 20261218;
const rnd = () => {
  _seed = _seed + 0x6D2B79F5 | 0;
  let t = Math.imul(_seed ^ _seed >>> 15, 1 | _seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const _m4 = new THREE.Matrix4(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _e = new THREE.Euler();
function setInst(mesh, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
  _m4.compose(_v3.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s3.set(sx, sy, sz));
  mesh.setMatrixAt(i, _m4);
}
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const cyl = (rt, rb, h, seg, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; };

const roadGroup = new THREE.Group();
scene.add(roadGroup);
const NOISE_GLSL = `
      float rh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }
      float rfbm(vec2 p){ return rn(p) * 0.52 + rn(p * 2.13 + 7.1) * 0.27 + rn(p * 4.71 + 13.3) * 0.14 + rn(p * 9.3 + 3.7) * 0.07; }`;

/* ── True Wet-Puddle Asphalt PBR (6 lanes + shoulders + cavity puddles + Poisson mirror) ── */
const roadU = {
  uGate: { value: 0 },
  uLaneColor: { value: new THREE.Color() },
  uClock: { value: 0 },
  uPulse: { value: 0 },
  tMirror: { value: null },
  uMirrorMatrix: { value: new THREE.Matrix4() },
  uRefl: { value: 1.0 },
  tAsphalt: { value: TEX.asphalt },
  uWetness: { value: 1.0 },
  uRain: { value: 0.5 }
};
const roadMat = new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.68, metalness: 0.04, envMapIntensity: 0.18 });
roadMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, roadU);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec4 vMirror;\nuniform mat4 uMirrorMatrix;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp4 = modelMatrix * vec4(transformed, 1.0);\nvWPos = wp4.xyz;\nvMirror = uMirrorMatrix * wp4;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vWPos; varying vec4 vMirror;
      uniform sampler2D tMirror; uniform float uRefl, uGate, uClock, uPulse, uWetness, uRain;
      uniform vec3 uLaneColor; uniform sampler2D tAsphalt;${NOISE_GLSL}
      float gPaint = 0.0, gTrack = 0.0, gPuddle = 0.0, gTar = 0.0, gRainAmt = 0.0, gEdgeShade = 1.0;
      vec3 gAsp = vec3(0.5);
      float rBiomeWet(float z) {
        float st = clamp(z / ${SEG.toFixed(1)}, 0.0, ${MAX_POS.toFixed(1)});
        float wet = 0.52;
        wet += 0.28 * (1.0 - smoothstep(0.0, 0.9, abs(st - 1.0)));   // liquid-glass
        wet += 0.34 * (1.0 - smoothstep(0.0, 1.1, abs(st - 3.0)));   // webwallgl-101
        wet -= 0.16 * (1.0 - smoothstep(0.0, 0.9, abs(st - 5.0)));   // sunny autumn
        wet += 0.36 * (1.0 - smoothstep(0.0, 1.2, abs(st - 9.0)));   // harbor
        wet += 0.40 * (1.0 - smoothstep(0.0, 1.2, abs(st - 10.0)));  // emerald-turbo
        wet += 0.44 * smoothstep(9.8, 11.0, st);                     // finale mirror avenue
        return clamp(wet * uWetness, 0.22, 1.0);
      }
      vec2 rRipple(vec2 p, float t) {
        vec2 g = p * 1.45;
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float h = rh(id);
        vec2 off = vec2(rh(id + 17.3), rh(id + 41.9)) - 0.5;
        vec2 d = f - off * 0.46;
        float dist = length(d);
        float phase = fract(t * (0.65 + 0.35 * h) + h * 7.3);
        float ring = sin((dist - phase * 0.48) * 58.0) * exp(-abs(dist - phase * 0.48) * 26.0) * (1.0 - phase);
        float mask = step(0.32, h) * smoothstep(0.50, 0.12, dist);
        return (d / max(0.001, dist)) * ring * mask;
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float ax = abs(vWPos.x);
        float biomeWet = rBiomeWet(vWPos.z);
        gRainAmt = clamp((biomeWet - 0.45) * 1.45, 0.0, 1.0) * uRain;
        // Multi-scale aggregate sampling prevents visible tiling
        vec3 aClose = texture2D(tAsphalt, vWPos.xz * 0.28).rgb;
        vec3 aMid   = texture2D(tAsphalt, vWPos.xz * 0.067 + 0.31).rgb;
        vec3 aFar   = texture2D(tAsphalt, vWPos.xz * 0.019 + 0.73).rgb;
        gAsp = aClose * 0.56 + aMid * 0.28 + aFar * 0.16;

        // Tar crack network (thin glossy dark snake seams)
        float cN1 = rfbm(vWPos.xz * vec2(0.11, 0.075) + 4.2);
        float cN2 = rn(vWPos.xz * 0.65 + 1.9);
        float crack = (1.0 - smoothstep(0.006, 0.022, abs(cN1 - 0.51))) * smoothstep(0.40, 0.78, cN2);
        float seam = (1.0 - smoothstep(0.015, 0.045, abs(ax - 3.8))) * smoothstep(0.35, 0.85, rn(vWPos.xz * 0.35));
        gTar = clamp(crack + seam * 0.55, 0.0, 1.0);

        // Markings: dashed lanes, crisp weathered double yellow center, solid edges, zebra & stop lines
        float dash = step(fract(vWPos.z / 12.0), 0.42);
        float yellow = (1.0 - smoothstep(0.048, 0.085, abs(ax - 0.26)));
        float lane = (1.0 - smoothstep(0.045, 0.082, abs(ax - 3.8))) * dash + (1.0 - smoothstep(0.045, 0.082, abs(ax - 7.3))) * dash;
        float edge = 1.0 - smoothstep(0.055, 0.095, abs(ax - 10.8));
        float zr = vWPos.z - ${SEG.toFixed(1)} * floor(vWPos.z / ${SEG.toFixed(1)} + 0.5);
        float onRoute = step(-10.0, vWPos.z) * step(vWPos.z, ${(MAX_POS * SEG - 10).toFixed(1)});
        float zebra = onRoute * (1.0 - smoothstep(1.65, 1.75, abs(zr - 6.6))) * step(fract(vWPos.x / 1.1), 0.54) * step(ax, 10.6);
        float stopL = onRoute * (1.0 - smoothstep(0.16, 0.23, abs(zr - 3.6))) * step(ax, 10.6) * step(0.4, ax);
        float wear = smoothstep(0.24, 0.66, gAsp.r * 0.58 + rfbm(vWPos.xz * 1.9) * 0.42);
        float white = clamp(lane + edge + zebra + stopL, 0.0, 1.0) * mix(0.52, 0.96, wear);
        yellow *= mix(0.58, 0.96, wear);
        gPaint = clamp(white + yellow, 0.0, 1.0);

        // Wheel-rut polishing tracks along all 6 lanes
        float lc = ax < 3.8 ? 2.04 : (ax < 7.3 ? 5.55 : 9.05);
        gTrack = exp(-pow(abs(abs(ax - lc) - 0.82) / 0.34, 2.0)) * (1.0 - gPaint);

        // Multi-octave puddle cavity mask (hugs drainage seams, shoulders & wheel ruts)
        float basin = rfbm(vWPos.xz * vec2(0.068, 0.026) + vec2(1.7, 3.3));
        float breakUp = rfbm(vWPos.xz * vec2(0.26, 0.14) + vec2(9.1, 2.4));
        float microEdge = rn(vWPos.xz * 1.15) * 0.08;
        float rutPool = gTrack * 0.15;
        float shoulderPool = smoothstep(8.4, 12.6, ax) * 0.16;
        float centerDry = smoothstep(0.0, 3.2, ax) * 0.06 - 0.04;
        float puddleField = basin * 0.72 + breakUp * 0.28 + microEdge + rutPool + shoulderPool + centerDry;
        float thresh = mix(0.76, 0.49, biomeWet);
        float puddleRaw = smoothstep(thresh, thresh + 0.12, puddleField);
        gPuddle = clamp(puddleRaw * (1.0 - gPaint * 0.42), 0.0, 1.0);

        // Subtle dark-basalt asphalt tonal variation + repair patches
        float macroTone = 0.72 + 0.40 * rfbm(vWPos.xz * vec2(0.09, 0.04));
        float grain = 0.68 + 0.56 * gAsp.r;
        float patchMask = smoothstep(0.66, 0.70, rfbm(vWPos.xz * 0.052 + 3.1));
        gEdgeShade = 1.0 - 0.20 * smoothstep(10.6, 13.1, ax);
        diffuseColor.rgb *= macroTone * grain * gEdgeShade;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.64, patchMask * 0.80);
        // Darken wheel ruts & tar seams
        diffuseColor.rgb *= 1.0 - gTrack * 0.26;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.032, 0.035, 0.042), gTar * 0.82);
        // Physically darker wet basalt albedo inside puddles
        diffuseColor.rgb *= mix(1.0, 0.50, gPuddle * 0.90 + biomeWet * 0.10);
        // Subtle fine specular grit sparkle in aggregate
        float grit = smoothstep(0.84, 0.99, rn(vWPos.xz * 9.5 + gAsp.g * 3.0));
        diffuseColor.rgb += grit * 0.025 * (1.0 - gPuddle);

        // Crisp worn road paint (slightly desaturated warm yellow)
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.94), white * 0.9);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.68, 0.24), yellow * 0.9);

        // FIA-style apex kerbs near stations
        float bend = mod(vWPos.z + 20.0 + 78.0, 156.0) - 78.0;
        float kMask = (1.0 - smoothstep(37.0, 45.0, abs(bend + 14.0))) * (1.0 - smoothstep(0.0, 0.12, abs(ax - 11.65) - 0.64));
        vec3 kerb = mix(vec3(0.76, 0.045, 0.065), vec3(0.88, 0.86, 0.80), step(0.48, fract(vWPos.z / 5.6)));
        kerb *= 0.82 + 0.26 * gAsp.r;
        diffuseColor.rgb = mix(diffuseColor.rgb, kerb, kMask * 0.92);

        // Sleek checkpoint approach lane LED chevrons
        float dz = uGate - vWPos.z;
        float wing = abs(ax - 9.14);
        float led = (1.0 - smoothstep(0.58, 0.72, wing)) * (1.0 - smoothstep(0.10, 0.19, abs(mod(dz - wing * 1.2 + 1.5, 3.0) - 1.5)));
        float path = 1.0 - smoothstep(34.0, 42.0, abs(dz - 9.0));
        diffuseColor.rgb += path * led * uLaneColor * (0.45 + 1.55 * uPulse) * (0.5 + 0.5 * cos(dz * 0.41 + uClock * 6.0));
        diffuseColor.rgb += path * (1.0 - smoothstep(0.04, 0.08, abs(ax - 12.65))) * uLaneColor * 1.65;
      }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        float dryAsp = mix(0.74, 0.46, smoothstep(0.28, 0.78, gAsp.g + gTrack * 0.32));
        float puddleR = mix(0.032, 0.075, rn(vWPos.xz * 2.2));
        roughnessFactor = mix(dryAsp, puddleR, gPuddle);
        roughnessFactor = mix(roughnessFactor, 0.18, gTar * 0.65);
        roughnessFactor = mix(roughnessFactor, mix(0.44, 0.22, gPuddle * 0.5), gPaint * 0.72);
        roughnessFactor = clamp(roughnessFactor, 0.03, 0.88);
      }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float camD = length(cameraPosition - vWPos);
        float e = 0.012;
        vec2 auv = vWPos.xz * 0.28;
        float h0 = texture2D(tAsphalt, auv).b;
        float hx = texture2D(tAsphalt, auv + vec2(e, 0.0)).b - h0;
        float hz = texture2D(tAsphalt, auv + vec2(0.0, e)).b - h0;
        float bump = mix(0.28, 0.06, gPaint) * (1.0 - smoothstep(10.0, 58.0, camD));
        bump *= (1.0 - gTrack * 0.34) * (1.0 - gPuddle * 0.94);
        vec2 grad = vec2(-hx, -hz) * (bump / e * 0.052);
        if (gPuddle > 0.12 && gRainAmt > 0.05 && camD < 75.0) {
          float ripFade = gPuddle * gRainAmt * (1.0 - smoothstep(14.0, 72.0, camD));
          vec2 rip = rRipple(vWPos.xz, uClock) + rRipple(vWPos.xz * 1.63 + 11.4, uClock * 1.17 + 0.4) * 0.65;
          grad += rip * (0.042 * ripFade);
        }
        vec3 nW = normalize(vec3(grad.x, 1.0, grad.y));
        normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      }`)
    .replace('#include <opaque_fragment>', `
      {
        vec3 rV = normalize(cameraPosition - vWPos);
        float ndotv = clamp(rV.y, 0.0, 1.0);
        // Controlled water/asphalt Fresnel so bright skies never blow the center lane white
        float rF = 0.03 + 0.54 * pow(1.0 - ndotv, 3.8);
        float dampF = 0.015 + 0.24 * pow(1.0 - ndotv, 4.6);
        float fresnel = min(mix(dampF, rF, gPuddle), 0.56);

        vec2 rUv = vMirror.xy / max(0.0001, vMirror.w);
        float camD = length(cameraPosition - vWPos);
        // Slight water ripple UV distortion inside wet puddles
        if (gPuddle > 0.15 && gRainAmt > 0.05 && camD < 72.0) {
          vec2 rRip = rRipple(vWPos.xz, uClock) * (0.0030 * gPuddle * gRainAmt * (1.0 - smoothstep(14.0, 72.0, camD)));
          rUv += rRip;
        }
        // Tight roughness-aware Poisson disc blur (razor-sharp puddles vs soft damp asphalt)
        float blurR = mix(0.026, 0.0014, smoothstep(0.08, 0.85, gPuddle));
        float rot = rh(vWPos.xz * 17.3) * 6.28318;
        mat2 rm = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
        vec2 aniso = vec2(0.46, 1.55) * blurR;
        vec3 rAcc = texture2D(tMirror, clamp(rUv, 0.002, 0.998)).rgb * 0.20;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2(-0.62,  0.18)) * aniso, 0.002, 0.998)).rgb * 0.10;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2( 0.58, -0.24)) * aniso, 0.002, 0.998)).rgb * 0.10;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2(-0.18, -0.78)) * aniso, 0.002, 0.998)).rgb * 0.10;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2( 0.22,  0.76)) * aniso, 0.002, 0.998)).rgb * 0.10;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2(-0.88, -0.42)) * aniso, 0.002, 0.998)).rgb * 0.10;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2( 0.86,  0.45)) * aniso, 0.002, 0.998)).rgb * 0.10;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2(-0.34,  0.92)) * aniso, 0.002, 0.998)).rgb * 0.10;
        rAcc += texture2D(tMirror, clamp(rUv + (rm * vec2( 0.36, -0.90)) * aniso, 0.002, 0.998)).rgb * 0.10;
        // Strong HDR roll-off keeps reflections jewel-like & crisp without washing out tarmac
        vec3 reflected = rAcc / (1.0 + rAcc * 0.72);
        float reflWeight = mix(0.08, 0.54, gPuddle) * fresnel * uRefl * gEdgeShade;
        float paintMask = 1.0 - gPaint * mix(0.78, 0.38, gPuddle);
        outgoingLight += reflected * reflWeight * paintMask;
      }
      #include <opaque_fragment>`);
};
const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, ROUTE_LEN), roadMat);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0, ROUTE_MID);
road.receiveShadow = true;
roadGroup.add(road);

/* ── Sculpted Concrete Curbs + Galvanized W-Beam Guardrails + Bolted I-Posts ── */
const railGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 1.0, 1.0) });
{
  const curbShape = new THREE.Shape();
  curbShape.moveTo(-0.26, -0.10);
  curbShape.lineTo(0.26, -0.10);
  curbShape.lineTo(0.26, 0.18);
  curbShape.lineTo(0.16, 0.21);
  curbShape.lineTo(-0.18, 0.21);
  curbShape.lineTo(-0.24, 0.06);
  curbShape.closePath();
  const curbGeo = new THREE.ExtrudeGeometry(curbShape, { depth: ROUTE_LEN, bevelEnabled: false });
  curbGeo.translate(0, 0, -ROUTE_LEN / 2);

  // Corrugated W-beam guardrail cross-section (1 mesh per side!)
  const wbShape = new THREE.Shape();
  wbShape.moveTo(-0.04, -0.16);
  wbShape.lineTo(0.03, -0.16);
  wbShape.lineTo(0.075, -0.08);
  wbShape.lineTo(0.015, 0.0);
  wbShape.lineTo(0.075, 0.08);
  wbShape.lineTo(0.03, 0.16);
  wbShape.lineTo(-0.04, 0.16);
  wbShape.lineTo(-0.02, 0.08);
  wbShape.lineTo(-0.06, 0.0);
  wbShape.lineTo(-0.02, -0.08);
  wbShape.closePath();
  const railGeo = new THREE.ExtrudeGeometry(wbShape, { depth: ROUTE_LEN, bevelEnabled: false });
  railGeo.translate(0, 0, -ROUTE_LEN / 2);

  const curbMat = new THREE.MeshStandardMaterial({ color: 0x7e8592, roughness: 0.86, metalness: 0.06, envMapIntensity: 0.35 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xadb6c4, roughness: 0.34, metalness: 0.82, envMapIntensity: 1.05 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x525a69, roughness: 0.46, metalness: 0.78, envMapIntensity: 0.85 });

  // Merge bolt spacer bracket onto I-post geometry via clean simple box
  const postGeo = new THREE.BoxGeometry(0.11, 0.90, 0.11); postGeo.translate(0, 0.43, 0);
  const nPosts = Math.floor(ROUTE_LEN / 6) * 2;
  const posts = new THREE.InstancedMesh(postGeo, postMat, nPosts);
  const glowGeo = new THREE.BoxGeometry(0.035, 0.032, 1.4);
  const nGlow = Math.floor(ROUTE_LEN / 8) * 2;
  const glows = new THREE.InstancedMesh(glowGeo, railGlowMat, nGlow);
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(s * (ROAD_HALF + 0.24), 0.0, ROUTE_MID);
    curb.receiveShadow = true;
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(s * (ROAD_HALF + 0.94), 0.72, ROUTE_MID);
    rail.rotation.y = s < 0 ? 0 : Math.PI;
    scene.add(curb, rail);
  }
  for (let i = 0; i < nPosts; i++) {
    const s = i % 2 ? 1 : -1;
    setInst(posts, i, s * (ROAD_HALF + 0.99), 0, ROUTE_Z0 + (i >> 1) * 6);
  }
  for (let i = 0; i < nGlow; i++) {
    const s = i % 2 ? 1 : -1;
    setInst(glows, i, s * (ROAD_HALF + 0.88), 0.90, ROUTE_Z0 + (i >> 1) * 8);
  }
  posts.frustumCulled = glows.frustumCulled = false;
  scene.add(posts, glows);
}

/* ── Sleek Recessed Cat-Eye Road Strips (single instanced draw call) ── */
{
  const xs = [
    { x: -10.8, c: '#ff4a58', k: 0.92 }, { x: -7.3, c: '#cad6ea', k: 0.72 }, { x: -3.8, c: '#cad6ea', k: 0.72 },
    { x: 0.0, c: '#e8a842', k: 0.95 },
    { x: 3.8, c: '#cad6ea', k: 0.72 }, { x: 7.3, c: '#cad6ea', k: 0.72 }, { x: 10.8, c: '#ff4a58', k: 0.92 }
  ];
  const per = Math.floor(ROUTE_LEN / 12);
  const studGeo = new THREE.BoxGeometry(0.068, 0.015, 0.34);
  const mesh = new THREE.InstancedMesh(studGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), xs.length * per);
  const cTmp = new THREE.Color();
  let k = 0;
  for (const lane of xs) {
    cTmp.set(lane.c).multiplyScalar(lane.k);
    for (let i = 0; i < per; i++) {
      setInst(mesh, k, lane.x, 0.008, ROUTE_Z0 + i * 12 + 3);
      mesh.setColorAt(k, cTmp);
      k++;
    }
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
}

/* ── Architectural Curved Cobra-Head LED Streetlamps (4 lean draw calls) ── */
const orbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.25, 1.05) });
{
  const GAP = 26, LX = ROAD_HALF + 2.55, HX = ROAD_HALF + 0.55, H = 6.2;
  const list = [];
  for (let z = ROUTE_Z0; z < ROUTE_Z1; z += GAP) {
    const at = z % SEG === 0 ? z - 14 : z;
    list.push({ z: at, s: -1 }, { z: at, s: 1 });
  }
  const n = list.length;
  // Curved tapered gooseneck pole (points inward toward -X in local space, rotated by side)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, H * 0.68, 0),
    new THREE.Vector3(-0.18, H * 0.89, 0),
    new THREE.Vector3(-(LX - HX) * 0.58, H * 0.99, 0),
    new THREE.Vector3(-(LX - HX), H, 0)
  ]);
  const poleGeo = new THREE.TubeGeometry(curve, 14, 0.072, 7, false);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x3f4756, roughness: 0.34, metalness: 0.84, envMapIntensity: 0.95 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x242a36, roughness: 0.32, metalness: 0.88, envMapIntensity: 1.0 });
  const headGeo = new THREE.BoxGeometry(0.92, 0.11, 0.38); headGeo.translate(-0.22, -0.02, 0);
  const lensGeo = new THREE.BoxGeometry(0.72, 0.03, 0.24); lensGeo.translate(-0.24, -0.075, 0);
  const baseGeo = new THREE.CylinderGeometry(0.14, 0.24, 0.52, 8); baseGeo.translate(0, 0.26, 0);

  const poles = new THREE.InstancedMesh(poleGeo, metalMat, n);
  const heads = new THREE.InstancedMesh(headGeo, darkMetal, n);
  const lenses = new THREE.InstancedMesh(lensGeo, orbMat, n);
  const bases = new THREE.InstancedMesh(baseGeo, darkMetal, n);
  list.forEach((l, i) => {
    const ry = l.s > 0 ? 0 : Math.PI;
    setInst(poles, i, l.s * LX, 0, l.z, 1, 1, 1, ry);
    setInst(heads, i, l.s * HX, H + 0.02, l.z, 1, 1, 1, ry);
    setInst(lenses, i, l.s * HX, H + 0.02, l.z, 1, 1, 1, ry);
    setInst(bases, i, l.s * LX, 0, l.z);
  });
  poles.frustumCulled = heads.frustumCulled = lenses.frustumCulled = bases.frustumCulled = false;
  scene.add(poles, heads, lenses, bases);

  // Sleek subtle glowing halo plane just beneath cobra head
  const haloTex = canvasTex(64, 64, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.32, 'rgba(255,255,255,0.28)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const haloMat = new THREE.MeshBasicMaterial({ map: haloTex, color: orbMat.color, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.8, 2.8), haloMat, n);
  list.forEach((l, i) => {
    const hx = l.s * (HX - 0.22);
    _m4.compose(_v3.set(hx, H - 0.16, l.z), _q.setFromEuler(_e.set(0, 0, 0)), _s3.set(1, 1, 1));
    halos.setMatrixAt(i, _m4);
  });
  halos.frustumCulled = false;
  halos.renderOrder = 4;
  scene.add(halos);
}

/* ── Roadside Delineator Posts (2 lean instanced draw calls) ── */
{
  const per = Math.floor(ROUTE_LEN / 20), n = per * 2;
  const postGeo = new THREE.CylinderGeometry(0.042, 0.055, 0.96, 6); postGeo.translate(0, 0.48, 0);
  const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: 0xc8d0dc, roughness: 0.55, metalness: 0.15 }), n);
  const refl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.15, 0.02), new THREE.MeshBasicMaterial({ color: hdr('#ff5a3c', 1.75) }), n);
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, z = ROUTE_Z0 + 10 + (i >> 1) * 20, x = s * (ROAD_HALF + 1.55);
    setInst(posts, i, x, 0, z);
    setInst(refl, i, x, 0.80, z - 0.055);
  }
  posts.frustumCulled = refl.frustumCulled = false;
  scene.add(posts, refl);
}

/* ── 11 Curved Titanium/Glass Highway LED Monoliths (with Easter-Egg Cameos) ── */
const worldAnim = [];
const BILLBOARDS = [
  ['13 → 592', 'FILES', '文件数一路长大'],
  ['60% → 15%', 'GPU DECODE', '显卡终于能喘口气'],
  ['154', 'COMMITS IN ONE DAY', '8 月 23–24 日的狂飙'],
  ['5 → 51', 'TESTS', '防护网织好啦'],
  ['74s → 0.6s', '336MB SCENE', '独立媒体源'],
  ['109 → 4', 'BLUR PASSES / FRAME', '光效合并绘制'],
  ['742', 'COMMITS IN OCTOBER', '跑车拆成八个零件'],
  ['#5', 'TRENDSHIFT DAILY', 'JavaScript 日榜'],
  ['131% → 1%', 'SETTINGS GPU', '风扇终于安静'],
  ['4.7s → 0.12s', 'LONG CHAT SWITCH', '丝滑是这样炼成的'],
  ['395', 'COMMITS AFTER MIDNIGHT', '夜猫子们辛苦啦']
];
{
  const CAMEO_KEYS = {
    2: 'memes/tired-whale-rice.webp',
    4: 'hero-dark.webp',
    8: 'memes/bully-fish.webp',
    9: 'memes/eating-rice.webp',
    10: 'memes/tired-whale-rice.webp'
  };
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.36, metalness: 0.84, envMapIntensity: 0.9 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.28, metalness: 0.88, envMapIntensity: 1.15 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x3f4654, roughness: 0.82, metalness: 0.12 });
  // Slight concave arc curved screen geometry (centered at z=0, concave facing -Z approaching driver)
  const ARC_R = 24, ARC_THETA = 0.50;
  const screenGeo = new THREE.CylinderGeometry(ARC_R - 0.14, ARC_R - 0.14, 6.0, 20, 1, true, -ARC_THETA / 2, ARC_THETA);
  screenGeo.scale(-1, 1, 1);
  screenGeo.translate(0, 8.6, -ARC_R);
  const bezelGeo = new THREE.CylinderGeometry(ARC_R + 0.12, ARC_R + 0.12, 6.55, 20, 1, true, -ARC_THETA / 2 - 0.015, ARC_THETA + 0.03);
  bezelGeo.translate(0, 8.6, -ARC_R);
  const backGeo = new THREE.CylinderGeometry(ARC_R + 0.22, ARC_R + 0.22, 6.45, 16, 1, true, -ARC_THETA / 2 - 0.01, ARC_THETA + 0.02);
  backGeo.translate(0, 8.6, -ARC_R);
  const stripGeo = new THREE.BoxGeometry(12.2, 0.08, 0.16);
  titaniumMat.side = THREE.DoubleSide;

  function drawBillboard(c, w, h, b, i, st, cameoImg) {
    const gr = c.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#050814'); gr.addColorStop(0.65, '#0c1326'); gr.addColorStop(1, '#121b33');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    // Crisp glass LED subtle horizontal scanlines
    c.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
    // Diagonal technical accent grid
    c.save(); c.globalAlpha = 0.14; c.strokeStyle = st.accent; c.lineWidth = 2;
    for (let k = -h; k < w; k += 42) { c.beginPath(); c.moveTo(k, h); c.lineTo(k + h, 0); c.stroke(); }
    c.restore();
    // Accent bar & bezel rim
    c.fillStyle = st.accent; c.fillRect(0, 0, 16, h); c.fillRect(0, h - 8, w, 8);
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 4; c.strokeRect(20, 18, w - 40, h - 36);

    const textW = cameoImg ? w * 0.62 : w - 120;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = 'rgba(196,214,244,0.82)'; c.font = '700 30px monospace';
    c.fillText(`DSH // ROAD FACT ${pad2(i + 1)}`, 56, 78);
    c.shadowColor = st.accent; c.shadowBlur = 14;
    c.fillStyle = '#ffffff'; c.font = `900 ${cameoImg ? 132 : 154}px monospace`;
    c.fillText(b[0], 54, 260, textW);
    c.shadowBlur = 0;
    c.fillStyle = st.accent; c.font = '700 42px monospace';
    c.fillText(b[1], 56, 336, textW);
    c.fillStyle = 'rgba(238,244,255,0.92)'; c.font = '700 50px sans-serif';
    c.fillText(b[2], 56, 424, textW);

    if (cameoImg) {
      const rx = w - 332, ry = 76, rw = 284, rh = 360;
      const ar = cameoImg.width / Math.max(1, cameoImg.height);
      const isWide = ar > 1.35;
      const cx = isWide ? w - 392 : rx, cy = isWide ? 148 : ry, cw = isWide ? 344 : rw, ch = isWide ? 216 : rh;
      c.save();
      rr(c, cx, cy, cw, ch, 18); c.clip();
      c.fillStyle = 'rgba(8,14,28,0.85)'; c.fillRect(cx, cy, cw, ch);
      const sc = isWide ? Math.max(cw / cameoImg.width, ch / cameoImg.height) : Math.min(cw / cameoImg.width, ch / cameoImg.height);
      const dw = cameoImg.width * sc, dh = cameoImg.height * sc;
      c.drawImage(cameoImg, cx + (cw - dw) / 2, cy + (ch - dh) / 2, dw, dh);
      c.restore();
      c.strokeStyle = st.accent; c.lineWidth = 4;
      rr(c, cx, cy, cw, ch, 18); c.stroke();
    } else {
      c.fillStyle = '#ffd859'; c.font = '800 38px monospace'; c.textAlign = 'right';
      c.fillText('10K ★', w - 48, 78);
    }
  }

  BILLBOARDS.forEach((b, i) => {
    const st = STATIONS[Math.min(MAX_POS, i + 1)];
    const side = i % 2 === 0 ? 1 : -1;
    const g = new THREE.Group();
    g.position.set(side * (ROAD_HALF + 15), 0, (i + 0.55) * SEG);
    g.rotation.y = side * 0.34;
    const tex = canvasTex(1024, 512, (c, w, h) => drawBillboard(c, w, h, b, i, st, null));
    tex.anisotropy = Math.min(8, MAX_ANISO);
    const cameoKey = CAMEO_KEYS[i];
    if (cameoKey && typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS[cameoKey]) {
      const img = new Image();
      img.onload = () => {
        const cv = tex.image, ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        drawBillboard(ctx, cv.width, cv.height, b, i, st, img);
        tex.needsUpdate = true;
      };
      img.src = EXTRA_ASSETS[cameoKey];
    }
    const screenMat = new THREE.MeshBasicMaterial({ map: tex, color: hdr('#ffffff', 1.24), side: THREE.DoubleSide });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    const bezel = new THREE.Mesh(bezelGeo, titaniumMat);
    const back = new THREE.Mesh(backGeo, titaniumMat);
    const accGlow = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: hdr(st.accent, 2.2) }));
    accGlow.position.set(0, 5.38, -0.35);
    const topCap = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: hdr(st.accent, 1.35) }));
    topCap.position.set(0, 11.78, -0.35);
    g.add(screen, bezel, back, accGlow, topCap);
    // Grounded concrete plinth + angled twin steel monolith piers + rear spine
    g.add(box(7.8, 0.42, 2.2, plinthMat, 0, 0.08, 0.35));
    for (const lx of [-2.9, 2.9]) {
      g.add(box(0.55, 5.6, 0.9, legMat, lx, 2.8, 0.25));
      const brace = box(0.24, 5.2, 0.32, titaniumMat, lx, 2.5, 1.15); brace.rotation.x = 0.32; g.add(brace);
    }
    g.add(box(8.8, 0.28, 0.55, titaniumMat, 0, 5.45, 0.25));
    scene.add(g);
  });
}

/* ── Sleek Tapered Wind Turbines (instanced towers/nacelles/beacons + airfoil rotors) ── */
{
  const TN = 14;
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xdce2ec, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.8 });
  const tipMat = new THREE.MeshBasicMaterial({ color: hdr('#ff3b3b', 3.4) });
  // Tapered airfoil blade silhouette
  const bShape = new THREE.Shape();
  bShape.moveTo(-0.32, 0); bShape.lineTo(0.32, 0);
  bShape.lineTo(0.56, 4.2); bShape.lineTo(0.14, 21.5); bShape.lineTo(-0.08, 21.5); bShape.lineTo(-0.36, 4.2); bShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bShape, { depth: 0.16, bevelEnabled: false });
  bladeGeo.translate(0, 0, -0.08);
  const towers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 1.65, 1, 12).translate(0, 0.5, 0), towerMat, TN);
  const nacelles = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 2.1, 4.9), towerMat, TN);
  const beacons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 8, 6), tipMat, TN);
  const rotorData = [];
  for (let i = 0; i < TN; i++) {
    const s = i % 2 ? 1 : -1;
    const x = s * (165 + rnd() * 175), z = ROUTE_Z0 + 60 + i * (ROUTE_LEN / TN) + rnd() * 30;
    const H = 38 + rnd() * 16, ry = s * 0.35;
    setInst(towers, i, x, -1.0, z, 1, H, 1, ry);
    const nx = x - Math.sin(ry) * 0.8, nz = z - Math.cos(ry) * 0.8;
    setInst(nacelles, i, nx, H - 0.5, nz, 1, 1, 1, ry);
    setInst(beacons, i, nx, H + 1.15, nz + Math.cos(ry) * 1.4, 1, 1, 1, 0);
    const rotor = new THREE.Group();
    rotor.position.set(x - Math.sin(ry) * 2.5, H - 0.5, z - Math.cos(ry) * 2.5);
    rotor.rotation.y = ry;
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(bladeGeo, towerMat); b.rotation.z = k * Math.PI * 2 / 3; rotor.add(b); }
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 10), towerMat); cone.rotation.x = -Math.PI / 2; cone.position.z = -0.7; rotor.add(cone);
    scene.add(rotor);
    rotorData.push({ rotor, sp: 0.32 + rnd() * 0.28, ph: rnd() * 6.28, i, x: nx, y: H + 1.15, z: nz + Math.cos(ry) * 1.4 });
  }
  towers.frustumCulled = nacelles.frustumCulled = beacons.frustumCulled = false;
  scene.add(towers, nacelles, beacons);
  worldAnim.push(t => {
    let dirty = false;
    for (const r of rotorData) {
      r.rotor.rotation.z = t * r.sp + r.ph;
      const on = Math.sin(t * 2.6 + r.ph) > 0.25 ? 1 : 0.001;
      setInst(beacons, r.i, r.x, r.y, r.z, on, on, on);
      dirty = true;
    }
    if (dirty) beacons.instanceMatrix.needsUpdate = true;
  });
}

const gardenTrees = [];
/* ── Eroded Smooth-Normal FBM Alpine Ridges + End-Horizon Amphitheater ── */
const ridgeMats = [175, 345, 520].map((hMax, index) => new THREE.ShaderMaterial({
  uniforms: {
    uLow: { value: new THREE.Color() },
    uHigh: { value: new THREE.Color() },
    uH: { value: hMax },
    uSun: { value: new THREE.Vector3(0.4, 0.5, 0.3) },
    uSnow: { value: 0 },
    uLayer: { value: index }
  },
  vertexShader: `
    varying vec3 vP; varying vec3 vW; varying vec3 vN;
    void main() {
      vP = position;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vW = wp.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: `
    uniform vec3 uLow, uHigh, uSun;
    uniform float uH, uSnow, uLayer;
    varying vec3 vP; varying vec3 vW; varying vec3 vN;
    ${NOISE_GLSL}
    void main() {
      float t = clamp((vP.y + 12.0) / (uH + 12.0), 0.0, 1.0);
      vec3 N = normalize(vN);
      if (N.y < 0.0) N = -N;
      // Organic 3D FBM basalt/slate rock texture (zero horizontal zebra sine stripes!)
      float macroR = rfbm(vP.xz * 0.0055 + vec2(uLayer * 2.7, vP.y * 0.0028));
      float detail = rfbm(vP.xz * 0.011 + vec2(vP.y * 0.0045, uLayer * 3.1));
      float fineRock = rfbm(vec2(vP.x * 0.026 - vP.z * 0.019, vP.y * 0.018) + detail * 1.4);
      vec3 nPert = normalize(N + vec3((fineRock - 0.5) * 0.20, (detail - 0.5) * 0.10, (macroR - 0.5) * 0.20));

      // Slope & altitude classification: scree foothills -> deep dark basalt cliffs -> organic snowcaps
      float slope = clamp(nPert.y, 0.0, 1.0);
      float cliffMask = 1.0 - smoothstep(0.55, 0.82, slope);
      float rockHue = mix(0.84, 1.12, macroR * 0.5 + fineRock * 0.5);
      vec3 basalt = mix(uLow * 0.34, uHigh * 0.54, 0.30 + detail * 0.40) * rockHue;
      vec3 foothill = mix(uLow * 0.58, uHigh * 0.48, smoothstep(0.06, 0.54, t)) * (0.86 + 0.24 * detail);
      vec3 base = mix(foothill, basalt, smoothstep(0.18, 0.68, t) * 0.66 + cliffMask * 0.52);

      // Smooth organic alpine snowcaps (multi-octave FBM snowline, zero striping)
      float glacierBoost = uLayer > 1.5 ? 0.26 : (uLayer > 0.5 ? 0.10 : 0.0);
      float snowAmt = clamp(uSnow + glacierBoost, 0.0, 1.0);
      float snowFbm = (rfbm(vP.xz * 0.0075 + vec2(4.1, vP.y * 0.003)) - 0.5) * 0.22 + (fineRock - 0.5) * 0.09;
      float snowLine = 0.78 - 0.18 * snowAmt + snowFbm + cliffMask * 0.14;
      float snowMask = smoothstep(snowLine, snowLine + 0.18, t) * smoothstep(0.46, 0.78, slope) * smoothstep(0.10, 0.40, snowAmt);
      vec3 snowCol = mix(uLow * 0.92, vec3(0.82, 0.88, 0.96), 0.48) * (0.90 + 0.16 * fineRock);

      // Directional sunlight + cool sky fill + subtle rim bounce
      vec3 L = normalize(uSun);
      float diff = max(dot(nPert, L), 0.0);
      float shadowSide = clamp(dot(nPert, -L) * 0.5 + 0.5, 0.0, 1.0);
      float rim = pow(clamp(1.0 - max(dot(normalize(cameraPosition - vW), nPert), 0.0), 0.0, 1.0), 2.8);
      vec3 litBase = base * (0.48 + diff * 0.74 + nPert.y * 0.14) + uHigh * shadowSide * 0.08 + uHigh * rim * 0.10 * smoothstep(0.28, 0.88, t);
      vec3 litSnow = snowCol * (0.56 + diff * 0.62 + uLow * 0.14);
      vec3 col = mix(litBase, litSnow, snowMask * 0.85);

      // Layered valley mist & aerial perspective haze hugging the foothills
      float valleyMist = exp(-max(vP.y + 8.0, 0.0) / (uH * 0.26));
      float layerHaze = mix(0.14, 0.54, uLayer * 0.5);
      float distHaze = smoothstep(320.0, 2200.0, length(cameraPosition - vW)) * 0.42;
      col = mix(col, uLow, clamp(valleyMist * 0.62 + layerHaze * 0.58 + distHaze * 0.35, 0.0, 0.88));
      gl_FragColor = vec4(col, 1.0);
    }`,
  side: THREE.DoubleSide,
  fog: false
}));
{
  const mHash = (x, z, seed) => {
    const k = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
    return k - Math.floor(k);
  };
  const mNoise = (x, z, seed) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    return lerp(
      lerp(mHash(ix, iz, seed), mHash(ix + 1, iz, seed), ux),
      lerp(mHash(ix, iz + 1, seed), mHash(ix + 1, iz + 1, seed), ux),
      uz
    );
  };
  // Ridged multifractal noise yields sharp alpine arêtes & glacial valleys
  const mRidged = (x, z, seed) => {
    let sum = 0, amp = 0.56, freq = 1.0, weight = 1.0;
    for (let o = 0; o < 4; o++) {
      let n = 1.0 - Math.abs(mNoise(x * freq, z * freq, seed + o * 37) * 2.0 - 1.0);
      n = n * n * weight;
      weight = clamp(n * 1.45, 0.25, 1.0);
      sum += n * amp;
      freq *= 2.12;
      amp *= 0.48;
    }
    return clamp(sum, 0, 1.25);
  };

  for (const side of [-1, 1]) for (let layer = 0; layer < 3; layer++) {
    const hMax = [175, 345, 520][layer];
    const xInner = [235, 520, 900][layer];
    const xWidth = [340, 560, 780][layer];
    const start = ROUTE_Z0 - 1600, len = ROUTE_LEN + 3200;
    const nZ = [168, 132, 108][layer], nX = [18, 16, 14][layer];
    const seed = 42 + side * 928 + layer * 761;
    const vertices = [], indices = [];
    for (let i = 0; i <= nZ; i++) {
      const z = start + (i / nZ) * len;
      const ridgeCrest = mRidged(layer * 3.1, z / (420 + layer * 180), seed);
      for (let j = 0; j <= nX; j++) {
        const r = j / nX;
        const xAbs = xInner + r * xWidth;
        const arch = Math.pow(Math.sin(r * Math.PI * 0.92), 1.35);
        const detail = mRidged(xAbs / (220 + layer * 95), z / (220 + layer * 95), seed + 17);
        const valley = mNoise(xAbs / 460, z / 380, seed + 91);
        const y = -18 + arch * (0.28 + 0.56 * ridgeCrest + 0.48 * detail) * hMax * (0.68 + 0.45 * valley);
        vertices.push(xAbs * side, y, z);
        if (i && j) {
          const k = i * (nX + 1) + j, l = k - nX - 1;
          if (side > 0) indices.push(k, l, k - 1, k - 1, l, l - 1);
          else indices.push(k, k - 1, l, k - 1, l - 1, l);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, ridgeMats[layer]);
    m.layers.set(1);
    scene.add(m);
  }

  // Distant horizon mountain amphitheater behind the finale arch (x centered, saddle dip at x=0)
  {
    const nA = 72, nR = 12, vertices = [], indices = [], seed = 8821;
    for (let i = 0; i <= nA; i++) {
      const ang = lerp(-Math.PI * 0.48, Math.PI * 0.48, i / nA);
      for (let j = 0; j <= nR; j++) {
        const rNorm = j / nR;
        const rad = 680 + rNorm * 560;
        const x = Math.sin(ang) * rad * 1.45;
        const z = ROUTE_Z1 - 60 + Math.cos(ang) * rad;
        const saddle = 0.22 + 0.78 * smooth(0.12, 0.52, Math.abs(Math.sin(ang)));
        const peak = mRidged(x / 460, z / 460, seed);
        const y = -22 + Math.pow(Math.sin(rNorm * Math.PI * 0.94), 1.35) * peak * 290 * saddle;
        vertices.push(x, y, z);
        if (i && j) {
          const k = i * (nR + 1) + j, l = k - nR - 1;
          indices.push(k, l, k - 1, k - 1, l, l - 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const cap = new THREE.Mesh(g, ridgeMats[2]);
    cap.layers.set(1);
    scene.add(cap);
  }
}

/* ── Subtle Localized Liquid-Glass Crystal Slivers (near M2 liquid-glass only) ── */
{
  const glassCount = 18;
  const shards = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.65, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xdff8ff, roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.32,
      envMapIntensity: 2.2, depthWrite: false
    }),
    glassCount
  );
  const cTmp = new THREE.Color('#8be9ff');
  for (let i = 0; i < glassCount; i++) {
    const side = i % 2 ? 1 : -1;
    const s = 0.45 + rnd() * 0.9;
    setInst(shards, i, side * (22 + rnd() * 32), 6 + rnd() * 14, SEG * 1 + (rnd() - 0.5) * 95, s * 0.42, s * 1.15, s * 0.25, rnd() * 6.28);
    shards.setColorAt(i, cTmp.clone().lerp(new THREE.Color('#ffffff'), rnd() * 0.5));
  }
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  shards.renderOrder = 4;
  scene.add(shards);
}

/* ── Planar Mirror Camera (wet road reflection target) ── */
const mirrorCam = new THREE.PerspectiveCamera();
const _camPos = new THREE.Vector3(), _rot = new THREE.Matrix4(), _look = new THREE.Vector3(), _up = new THREE.Vector3();
const _nUp = new THREE.Vector3(0, 1, 0);
function updateMirrorCamera() {
  _camPos.setFromMatrixPosition(camera.matrixWorld);
  if (_camPos.y < 0.08) return false;
  _rot.extractRotation(camera.matrixWorld);
  mirrorCam.position.set(_camPos.x, -_camPos.y, _camPos.z);
  _look.set(0, 0, -1).applyMatrix4(_rot).add(_camPos);
  _up.set(0, 1, 0).applyMatrix4(_rot).reflect(_nUp);
  mirrorCam.up.copy(_up);
  mirrorCam.lookAt(_look.x, -_look.y, _look.z);
  mirrorCam.near = camera.near; mirrorCam.far = camera.far;
  mirrorCam.updateMatrixWorld();
  mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
  mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  roadU.uMirrorMatrix.value
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(mirrorCam.projectionMatrix)
    .multiply(mirrorCam.matrixWorldInverse);
  return true;
}
