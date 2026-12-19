# WE 10K Cinema AAA — Modular Architecture (`we-10k-aaa`)

Lossless modular split of `D:\xwechat_files\wxid_opjajxu7ct1w22_4a43\msg\file\2026-12\we-10k-cinema(1).html` (read-only original, untouched).

- **Original baseline**: `8,239,501` bytes, `9,905` lines, CRLF (`\r\n`), UTF-8, trailing newline
- **Original SHA-256**: `de22c7455c0e94506cfed71cc38596bc7a8b9337695060d9d15a8299e3b67a18`
- **Rebuilt baseline** (`assets-extra/` empty): `8,239,501` bytes, SHA-256 `de22c7455c0e94506cfed71cc38596bc7a8b9337695060d9d15a8299e3b67a18` (exact byte-for-byte match)

---

## 1. Build & Syntax-Check Commands

Zero external dependencies (pure Node.js):

```bash
# Assemble dist/we-10k-cinema-aaa.html from src/ + assets-inline/ + assets-extra/
node d:\test_dsh\dsh-wallpaper-engine\.artifacts\we-10k-aaa\build.mjs

# Validate concatenated ES module JS syntax (expands all tokens, writes temp .mjs, cleans up)
node d:\test_dsh\dsh-wallpaper-engine\.artifacts\we-10k-aaa\build.mjs --check

# Validate AND rebuild
node d:\test_dsh\dsh-wallpaper-engine\.artifacts\we-10k-aaa\build.mjs --check --build

# Build split-asset web bundle for HTTP/GitHub Pages (dist-web/index.html + dist-web/assets/* + public/*)
node d:\test_dsh\dsh-wallpaper-engine\.artifacts\we-10k-aaa\build.mjs --web

# Validate AND build both single-file offline HTML and split-asset web bundle
node d:\test_dsh\dsh-wallpaper-engine\.artifacts\we-10k-aaa\build.mjs --check --build --web
```

Note: `build.mjs` writes `dist/we-10k-cinema-aaa.html` when invoked with `--build` or no flags, and writes `dist-web/` when invoked with `--web` (auto-detecting WebP/PNG/JPG/WOFF2/MP3 extensions from decoded binary magic bytes, externalizing `three.mjs` via `import('./assets/three.mjs')`, `contributors.js` via a synchronous `<script src="./assets/contributors.js">` tag, all `assets-inline/` binaries, and `assets-extra/` images, while copying `public/` such as `og-cover.jpg` to `dist-web/`). Calling with only `--check` checks syntax without overwriting `dist/` or `dist-web/`. Ready-to-copy GitHub Pages workflow lives at `.github/workflows/deploy-we-10k.yml` (targets `source` branch of `elysia395/elysia395.github.io`, deploys `dist-web/` to `/we-10k/` with a root redirect and `.nojekyll`).

### `assets-extra/` Injection Hook

Place `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`, or `.json` files inside `assets-extra/` (nested subdirectories allowed; dotfiles and other extensions ignored).

- When `assets-extra/` contains **zero** supported asset files: `build.mjs` emits nothing (`""`) before `00-core-data.js`, preserving exact baseline byte-identity.
- When `assets-extra/` contains **one or more** supported asset files: `build.mjs` injects `const EXTRA_ASSETS = { ... };\r\n` between `00-inline-assets.js` and `00-core-data.js`.
  - Keys are sorted POSIX-style relative paths (e.g. `"hero/screen1.webp"`).
  - Image/SVG values are `data:<mime>;base64,...` data URIs.
  - `.json` values are parsed and embedded directly as JSON objects/arrays.
  - Always guard reads in module code with `typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS['...']` so builds with an empty `assets-extra/` remain valid.

---

## 2. Module Map (`src/`)

Every editable file stays lightweight (`maxLine <= 443` chars). All base64 payloads live in `assets-inline/` and are expanded via `{{INLINE:<file>}}` (CSS included via `{{STYLE:00-styles.css}}`).

| File | Orig Lines | Lines | Bytes | Owns |
| --- | ---: | ---: | ---: | --- |
| `00-shell.html` | 1–8, 1026–1333 | 316 | 18,550 | `<!DOCTYPE html>` shell, `<head>`, MIT license comment, DOM markup, HUD/dialogs/audio tags, `<style>{{STYLE:00-styles.css}}</style>`, opening `<script type="module">` |
| `00-styles.css` | 9–1025 | 1,017 | 66,952 | `@font-face` (`HandScript` tokenized), all layout/HUD/curtain/timeline/danmaku/dialog styles |
| `00-inline-assets.js` | 1334–1355 | 22 | 1,847 | Tokenized declarations for `BGM_SRC`, `SMALL_FX_SRC`, `SMALL_FW_CUES`, `ICON_FX_SRC`, `CONTRIBUTORS`, `ICON`, `ASSETS` (`asphalt`, `ground`, `clouds`, `lensDirt`, `tread`, `flakes`, `three`) |
| `00-core-data.js` | 1356–1653 | 298 | 20,457 | `STATIONS` (all 12 milestone definitions, per-stop `env` palettes, danmaku arrays), `HONK_QUOTES`, `AMBIENT_LINES` |
| `01-engine.js` | 1654–1786 | 133 | 6,056 | Three.js loader (`THREE`), math helpers (`clamp`, `lerp`, `smooth`, `damp`, `pad2`, `hdr`), `renderer`, `TEX`, `layoutCinema`, route metrics (`SEG`, `MAX_POS`, `ROAD_HALF`, `CAR_X`), `scene`, `camera`, PMREM `rebuildReflections` |
| `02-postprocess.js` | 1787–1921 | 135 | 7,554 | Fullscreen quad pipeline, `makeRT`, 6-level HDR bloom (`BLOOM_LEVELS`, `bloomDown`, `bloomUp`, `prefilterMat`, `downMat`, `upMat`, `renderBloom`), composite shader (`compU`, `compMat`: CA, radial speed blur, lens dirt, streak, light leak, warm tint, grain) |
| `03-sky.js` | 1922–2027 | 106 | 6,416 | Procedural sky dome (`sky`, `skyU`: twilight/day/aurora/stars/clouds/sun halo) |
| `04-lights.js` | 2028–2042 | 15 | 814 | `hemi` (`HemisphereLight`), `sunLight` (`DirectionalLight`, 2048×2048 shadow frustum ±34m) |
| `05-world.js` | 2043–2465 | 423 | 25,075 | Seeded RNG (`rnd`), geometry helpers (`setInst`, `box`, `cyl`), `roadGroup`, `roadU`/`roadMat` (wet-road mirror + asphalt + lane paint), rails/orbs, `worldAnim`, `BILLBOARDS`, `gardenTrees`, `ridgeMats`, planar `mirrorCam`/`updateMirrorCamera` |
| `06-particles.js` | 2466–3356 | 891 | 46,176 | General particles (`pMat`, `spawn`, `updateParticles`), fireworks (`fwU`, `fwSpawn`, `fwBurst`, `updateFireworks`), shape fireworks (`shpGeo`, `shpU`, `updateShapes`), finale show/pyro/rockets/trails/jets, seasonal weather ambient (`ambMat`, `initAmbient`, `updateAmbient`) |
| `07a-monuments-core.js` | 3357–3516 | 160 | 8,694 | Shared landmark primitives/materials (`tube`, `canvasTex`, `rr`, `glowText`, `pearl`, `slate`, `neon`, `glassy`, `edgesOf`, `starGeo`, `goldMat`, `chrome`, `ink`, `woodMat`, `cardMat`, `uplight`, `plinth`, `plaque`, `faceCamera`, `bulbString`, `sagLine`, `codeTex`). **Opens `const LANDMARKS = {`** |
| `07b-monuments-1to6.js` | 3517–4028 | 512 | 36,856 | Landmark builders #1–#6: `garage`, `crystal`, `mascot`, `equalizer`, `forge`, `tower` (zero overlap with `07c`) |
| `07c-monuments-7to12.js` | 4029–4625 | 597 | 39,929 | Landmark builders #7–#12: `carousel`, `bridge`, `trophy`, `harbor`, `prism`, `arch10k`. **Closes `};`**, then defines `buildSign`, `monuments`, `stationLights` |
| `07d-roadside.js` | 4626–4830 | 205 | 11,201 | `roadExtra`: roadside trees/shrubs/flowers, white fences, utility poles, bunting banners, NEXT预告 signs, lane arrows, `lampPoolMat` |
| `07e-checkpoints.js` | 4831–5104 | 274 | 14,003 | Racing-style version checkpoint gates (`checkpoints`), glass shatter particles (`shU`, `glassShards`, `updateShards`), shockwave rings (`cpRings`), banner trigger (`showCheckpointBanner`, `shatterCheckpoint`, `resetCheckpoints`, `updateCheckpoints`) |
| `07f-contributors.js` | 5105–5171 | 67 | 3,744 | `contribWall` 3D finale contributor photo board |
| `07g-env-overhaul.js` | 5172–6844 | 1,673 | 92,069 | `ENV_CONFIG`, `FoliageTextures`, `HEIGHT_FIELD`/`terrainHeightAt`, `terrainU`/`terrainMat`/`buildTerrainMeshes`/`buildGutterMesh`, `ENV_OBSTACLES`/`envClear`, `TREE_SPECIES`/`ProceduralTreeSystem`, instanced grass/sedge/bush/rock/leaf-litter systems, `updateEnvironment`, `window.__cinemaEnv` |
| `08-car.js` | 6845–7578 | 734 | 41,547 | Hero red car (`car`, `chassis`, lofted body/cabin, `paint`, `glassMat`, `carbon`, `headMat`, `tailMat`, `headSpot`, `wheels`, `updateCar`) |
| `09-atmosphere.js` | 7579–7713 | 135 | 6,834 | Biome/sky interpolation & lighting updates (`updateAtmosphere`, `updateStations`, `updateEffects`, `SKY_GAIN`) |
| `10-drive.js` | 7714–8078 | 365 | 16,776 | `HOLD_TIME`, `drive`, `laneX`, `input`, `settings`, `pilot`, manual/auto-cruise/gearbox/steering physics, `updateDrive`, `activeIdx`, `onArrive`, `goTo`, `restartJourney` |
| `11-camera.js` | 8079–8311 | 233 | 13,197 | `LM_FOCUS`, `cam`, `director`, `zen`, `STATION_SEQ_CRUISE`, `STATION_SEQ_PARK`, `CRUISE_INSERTS`, `heroFrames`, `stationShot`, `finaleShot`, `cruiseShot`, `showSlate`, `updateCamera` |
| `12-danmaku.js` | 8312–8404 | 93 | 4,532 | 3D-projected roadside danmaku (`dmLayer`, `clearDanmaku`, `spawnDanmaku`, `updateDanmaku`) |
| `13-ui.js` | 8405–9265 | 861 | 41,536 | DOM element refs (`el`), opening curtain, chapter cards, filmstrip timeline, album (`ALBUM_COVER` tokenized), hologram dialog (`openHolo`/`closeHolo`), wall raycasting, manifesto, `setActive`, `begin`, `toggleZen`, `honk`, `updateHUD` |
| `14-sound.js` | 9266–9741 | 476 | 21,642 | Web Audio mixer & media elements (`bgm`, `actx`, `bus`, `mix`, `iconFxBuf`, `smallFxBuf`, `smallCueSrc`, `initAudio`, `unlockAudio`, `replayScore`, `toggleAudio`, `updateAudio`, `movieAudioState`) |
| `15-resize.js` | 9742–9808 | 67 | 2,940 | Dynamic DPR & auto quality scaler (`quality`, `resize`), WebGL context-lost/restored handlers (`graphicsPaused`) |
| `16-mainloop.js` | 9809–9905 | 97 | 4,094 | `clock`, `movieTime`, `frame()` render loop, `window.__cinema` debug/automation hook, `requestAnimationFrame(frame)`, closing `</script></body></html>` |

> **Parallel editing boundary**: `07a-monuments-core.js` opens `const LANDMARKS = {` on its final line; `07b-monuments-1to6.js` holds methods 1–6 (each ending with `},`); `07c-monuments-7to12.js` holds methods 7–12, closes `};`, and mounts `buildSign`/`monuments`/`stationLights`. Two artists can edit `07b` and `07c` simultaneously with zero conflict.

---

## 3. Extracted Inline Assets (`assets-inline/`)

| File | Bytes | Tokenized Target |
| --- | ---: | --- |
| `handscript-font.b64` | 68,028 | `00-styles.css` (`@font-face` woff2) |
| `bgm.b64` | 852,976 | `00-inline-assets.js` (`BGM_SRC` mp3) |
| `small-fx.b64` | 164,668 | `00-inline-assets.js` (`SMALL_FX_SRC` mp3) |
| `icon-fx.b64` | 141,260 | `00-inline-assets.js` (`ICON_FX_SRC` mp3) |
| `contributors.json` | 191,012 | `00-inline-assets.js` (`CONTRIBUTORS` array with 46 contributor avatars) |
| `icon.b64` | 54,184 | `00-inline-assets.js` (`ICON` png) |
| `asphalt.b64` | 1,898,196 | `00-inline-assets.js` (`ASSETS.asphalt` png) |
| `ground.b64` | 1,192,032 | `00-inline-assets.js` (`ASSETS.ground` png) |
| `clouds.b64` | 145,896 | `00-inline-assets.js` (`ASSETS.clouds` png) |
| `lens-dirt.b64` | 467,480 | `00-inline-assets.js` (`ASSETS.lensDirt` png) |
| `tread.b64` | 96,824 | `00-inline-assets.js` (`ASSETS.tread` png) |
| `flakes.b64` | 312,280 | `00-inline-assets.js` (`ASSETS.flakes` png) |
| `three.b64` | 894,244 | `00-inline-assets.js` (`ASSETS.three` base64-encoded Three.js r160 ESM) |
| `album-cover.b64` | 1,201,268 | `13-ui.js` (`ALBUM_COVER` jpeg) |

---

## 4. Key Cross-Module Contracts & Shared State

All JS modules share one ES module scope (concatenated verbatim in numeric order).

- **Core engine & world constants** (`01-engine.js`):
  - `THREE`, `scene`, `camera`, `renderer`, `HDR`, `MAX_ANISO`, `rebuildReflections()`
  - `TEX = { asphalt, ground, clouds, dirt, tread, flakes }` (loaded from `ASSETS` with 1×1 fallbacks)
  - Route layout: `SEG = 156`, `MAX_POS = 11` (`STATIONS.length - 1`), `MIN_POS = -0.55`, `END_POS = 11`, `ROUTE_Z0 = -260`, `ROUTE_Z1 = 11*156 + 340 = 2056`, `ROUTE_LEN = 2316`, `ROAD_HALF = 13.2` (26.4m 6-lane road), `CAR_X = 2.0`
  - `CINE_ASPECT = 2.39`, `W`, `H`, `layoutCinema()`
- **Lighting** (`04-lights.js`): `hemi`, `sunLight` (2048² shadow map, ±34m frustum; target tracks car in `09-atmosphere.js`)
- **Sky uniforms** (`03-sky.js`): `skyU = { uShow, uTop, uMid, uBot, uSunCol, uAccent, uFog, uSunDir, uTime, uGain, uNight, uStars, uClouds, uAurora, uGold, tClouds }`
- **Road & mirror uniforms** (`05-world.js`): `roadGroup`, `roadU = { uGate, uLaneColor, uClock, uPulse, tMirror, uMirrorMatrix, uRefl, tAsphalt }`, `mirrorCam`, `updateMirrorCamera()`, `worldAnim` (array of `(t, dt) => void` hooks)
- **Post-processing** (`02-postprocess.js`): `BLOOM_LEVELS = 6`, `rtScene`, `rtMirror` (allocated in `15-resize.js`), `bloomDown`, `bloomUp`, `renderBloom()`, `compU = { tScene, tBloom, tStreak, tDirt, uRes, uTime, uBloom, uExposure, uBlur, uFade, uDirt, uStreak, uCut, uCutCol, uLeak, uWarm }`, `compMat`, `runPass(mat, target)`
- **Environment overhaul** (`07g-env-overhaul.js`): `ENV_CONFIG` (wind, grassCount `28000`, grassFade `[60,95]`, treeDensity, crownDensity, sssStrength, lod, leafLitter `1500`, shadow, `overrides.textures`), `FoliageTextures`, `terrainU`, `terrainHeightAt(x, z)`, `ENV_OBSTACLES`, `updateEnvironment(dt, t, carZ, sp)`, `window.__cinemaEnv = { config, textures, stats(), applyOverrides() }`
- **Monuments & station lights** (`07a`/`07b`/`07c`): `LANDMARKS` registry keyed by `st.landmark`; `monuments` array of `{ root, anim, z, st, side }`; `stationLights` (2 dynamic `PointLight`s following nearest stations)
- **Hero car** (`08-car.js`): `car`, `chassis`, `paint`, `glassMat`, `carbon`, `headMat`, `tailMat`, `headSpot`, `wheels`, `WHEEL_Z = 1.32`, `WHEEL_R = 0.36`, `updateCar(dt, t, speed, accel)`
- **Timeline / drive / camera** (`10-drive.js`, `11-camera.js`): `drive = { pos, vel, accel, target, cruise, hold, started, finale }`, `pilot`, `input`, `settings`, `laneX = [9.04, 5.55, 2, -2, -5.55, -9.04]`, `goTo(idx)`, `cam`, `director`, `zen`, `LM_FOCUS`
- **Quality & resize** (`15-resize.js`): `quality` (`0.73..1.0`, auto-adjusts when 90-frame avg `<29fps` or `>51fps`), `resize()`, `graphicsPaused`, `rtScene`/`rtMirror` MSAA samples (`4` at `quality >= 0.8`, else `0`)
- **Debug/automation API** (`16-mainloop.js`):
  - `window.__cinema = { drive, STATIONS, checkpoints, fwShow, pyroEmitters, monuments, begin, goTo, toggleCruise, restartJourney, director, cam, mf, startManifesto, endManifesto, pilot, input, settings, setPos(p), audioState(), debugInfo() }`
  - `window.__envRender = { calls, tris, points }` (updated each frame after `renderer.render(scene, camera)`)
  - `window.__cinemaEnv` (from `07g-env-overhaul.js`)

---

## 5. All 12 Milestones (`STATIONS`)

Station placement formula in `07c-monuments-7to12.js`:
- Station center `z = i * SEG` (`SEG = 156m`), `side = (i % 2 === 0 ? -1 : 1)` (`-1` = right/viewer-left, `+1` = left)
- Non-finale landmark group: `position = (side * (ROAD_HALF + 9.6), 0, z + 8)` (`±22.8m`), `scale = 1.22`
- Finale landmark (`i = 11`): `position = (0, 0, z + 16)` (spans road center), `scale = 1.0`
- Signpost: `position = (side * (ROAD_HALF + 4.2), 0, z + 20.76)` (`±17.4m`), `scale = 1.04`

| # | `id` | `landmark` | File | Date (`day`) | Version | Chapter · Title / Subtitle | Accent | Current 3D Model Summary | `z` (Station / Landmark) | Side · `x` |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- | ---: | ---: |
| 0 | `genesis` | `garage` | `07b` | `2026-08-16` (1) | `v0.1.0 – v0.1.5` | PROLOGUE · 盛夏初火 — 从一个念头开始的喵（「仲夏启程」） | `#ff5263` | 车库：13 张漂浮文件卡片从车库出发 | `0` / `8` | `-1` · `-22.8` |
| 1 | `liquid-glass` | `crystal` | `07b` | `2026-08-19 – 08-20` (5) | `v0.2.1 – v0.3.6` | ACT I · 琉璃觉醒 — 壁纸铺好了，却被界面挡住了喵（「液态玻璃」） | `#4cc9f0` | 玻璃宝石 + 漂浮的玻璃界面 + 黑胶唱片 | `156` / `164` | `+1` · `+22.8` |
| 2 | `forge-week` | `mascot` | `07b` | `2026-08-21 – 08-25` (10) | `v0.4.0 – v0.6.4` | ACT I · 狂飙突进 — 最硬核的一周，也是最可爱的一周（「硬核造物周」） | `#7b61ff` | 拉绳吉祥物 + 壁纸抽屉 + 鲸御姐 | `312` / `320` | `-1` · `-22.8` |
| 3 | `webwallgl-101` | `equalizer` | `07b` | `2026-09-22 – 09-25` (40) | `v0.7.6 – v1.0.1` | ACT II · 引擎破壁 — 壁纸活过来了喵，迈过 1.0（「实时渲染 1.0」） | `#00f5d4` | 环形频谱 + 双齿轮 + 音箱 + 波形环 | `468` / `476` | `+1` · `+22.8` |
| 4 | `sprint-154` | `forge` | `07b` | `2026-09-27 – 09-29` (44) | `v1.1.0` | ACT II · 破立之间 — 最忙的一天，我们删掉了一万行代码（「154 提交日」） | `#ff9f1c` | 方尖碑 + 铁砧锻打 + 归档木箱 + 51 面测试盾牌环 | `624` / `632` | `-1` · `-22.8` |
| 5 | `sidebar-i18n` | `tower` | `07b` | `2026-10-02` (47) | `v1.2.0` | ACT III · 精雕细琢 — 边看壁纸边调参数，还有了英文版喵（「侧栏与双语」） | `#38bdf8` | 信号塔 + 桁架 + 卫星天线 + 双语侧栏 | `780` / `788` | `+1` · `+22.8` |
| 6 | `extensions-models` | `carousel` | `07c` | `2026-10-03 – 10-15` (60) | `v1.3.0 – v1.3.3` | ACT III · 百花齐放 — 十一只模型娘，和一个当天撤回的按钮（「扩展与模型娘」） | `#f472b6` | 十一只模型娘的旋转木马 | `936` / `944` | `-1` · `-22.8` |
| 7 | `eight-pack` | `bridge` | `07c` | `2026-10-22` (67) | `v1.4.0` | ACT III · 架构史诗 — 把一辆跑车拆成八个零件喵（「八包拆解」） | `#fb923c` | 斜拉桥 + 八个同号子包 | `1092` / `1100` | `+1` · `+22.8` |
| 8 | `trendshift-ninepack` | `trophy` | `07c` | `2026-10-26 – 11-19` (95) | `v1.4.1 – v1.4.3` | ACT IV · 声名远扬 — 开进了全世界开发者的视野喵（「登榜与九包」） | `#60a5fa` | 奖杯 + 桂冠 + 榜单柱 + 探照灯 | `1248` / `1256` | `-1` · `-22.8` |
| 9 | `workshop-harbor` | `harbor` | `07c` | `2026-12-02` (108) | `v1.5.0 – v1.5.1` | ACT IV · 星海直通 — 把创意工坊搬进了对话框喵（「创意工坊」） | `#2dd4bf` | 灯塔港口 + 集装箱 + 龙门吊 + 扫码面板 | `1404` / `1412` | `+1` · `+22.8` |
| 10 | `emerald-turbo` | `prism` | `07c` | `2026-12-04 – 12-13` (119) | `v1.5.2 – v1.5.4` | ACT IV · 臻于至善 — 丝滑，是从 4.7 秒到 0.12 秒喵（「晨纱与极速」） | `#34d399` | 棱镜分光 + 计时仪表 + 大肥鱼 + 翠色晨纱 | `1560` / `1568` | `-1` · `-22.8` |
| 11 | `ten-thousand-stars` | `arch10k` | `07c` | `2026-12-18 · TODAY` (124) | `10,000 ★` | FINALE · 星河交响 — 一万颗星，和四十六位同行者喵（「万星加冕」） | `#ffd859` | 万星拱门 + 46 盏同行者之灯 + 终点线 | `1716` / `1732` | `0` (center) |
