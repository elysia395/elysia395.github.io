# WE 10K Cinema · AAA Upgrade Asset & Creative Audit

> Scope: Read-only audit of the baseline road-movie HTML and `d:\test_dsh\dsh-wallpaper-engine` (`HEAD` `08f47c67`, `v1.5.4`, 2026-12-13).
> Target: Upgrade `we-10k-cinema(1).html` to **AAA game visual quality** (Forza Horizon / Need for Speed / Cyberpunk 2077 / Death Stranding road-movie bar) + **deep authenticity** to the real `dsh-wallpaper-engine` project while remaining a smooth, self-contained single-file HTML (budget **≤ 20–25 MB**).

---

## 1. Executive Summary

The baseline `we-10k-cinema(1).html` (**8.24 MB**, 9,905 lines, Three.js r160) already has a **strong narrative skeleton, camera language, audio suite, and procedural road-movie foundation** — including a lofted red hero car, 6-level Kawase bloom, ACES tone mapping, sky dome with clouds/stars/aurora/meteors, planar mirror reflection RT, instanced trees/grass, checkpoints, fireworks show, and a `window.__cinema` debug/seek hook (`L9888`).

However, **three core gaps** keep it well below AAA quality and authenticity:

1. **Zero real plugin visuals in the 3D world**: Aside from a downsampled `128×128` `ICON`, 42 small contributor avatars, and one `ALBUM_COVER` (`2520×1054`), **none** of the repo's rich art assets are used. Every iconic feature (liquid glass, 10+1 model-girl mascots, whale maid, "求个star喵!", thinking whale animation, real DSH interface) is rendered using crude spheres, cones, boxes, or synthetic canvas drawings.
2. **Dated rendering & lighting pipeline traps**:
   - **Static sunset PMREM** (`L1755–L1785`) baked once at startup with orange/blue gradients — car paint, chrome, and glass keep reflecting a fake sunset even in daylight glass (`liquid-glass`), cyan aurora (`webwallgl-101`), emerald night (`emerald-turbo`), and midnight finale (`arch10k`).
   - **Flat wet-road reflection** (`L2142–L2159`) — `rtMirror` has no mip blur / puddle height mask, uses only a 7-tap vertical jittered blur, crushes albedo with `outgoingLight/(1+0.69*outgoingLight)`, and lacks real normal maps, puddle cavities, headlight beam illumination, and contact AO.
   - **Washed-out post-processing** (`L1848–L1898`) — `uBloom` defaults to `0.025`, `uStreak` to `0.05`, and line 1894 lifts blacks (`+vec3(.013,.017,.029)`), starving night biomes of rich HDR punch and neon contrast.
   - **Static `±34m` directional shadow frustum** (`L2036–L2037`) re-rendered every frame (`shadowMap.needsUpdate = true`), clipping tall monuments and distant scenery.
3. **Inefficient base64 PNG bloat hides huge headroom**: Over **3.1 MB** is spent on raw PNGs (`asphalt` 1.39 MB at only 768², `ground` 873 KB at 640², `lensDirt` 342 KB, `flakes` 229 KB). Re-encoding textures & photos to WebP/JPEG frees ~3–4 MB immediately, leaving plenty of room inside **20–25 MB** for **real mascot cutouts, real live DSH screenshots, upgraded 1024–2048 PBR maps, and high-res icon/hero art**.

---

## 2. Original HTML Audit (`we-10k-cinema(1).html`)

- **Path**: `D:\xwechat_files\wxid_opjajxu7ct1w22_4a43\msg\file\2026-12\we-10k-cinema(1).html`
- **Size**: `8,239,501` bytes (8.24 MB), `9,905` lines
- **Engine**: Embedded Three.js r160 (`ASSETS.three`, 873 KB base64)
- **Aspect & Layout**: Forced `2.39:1` letterbox (`CINE_ASPECT = 2.39`), `SEG = 156m` per station, `ROAD_HALF = 13.2m` (26.4m 6-lane highway + shoulders), `ROUTE_Z0 = -260` to `ROUTE_Z1 = 2056`.
- **Existing API hook**: `window.__cinema` (`L9888`) already exposes `setPos(p)`, `drive`, `STATIONS`, `goTo`, `begin`, `toggleCruise`, `restartJourney`, `startManifesto`, `endManifesto`, `debugInfo()`, etc. Phase 2 should preserve and extend it (e.g. deterministic weather/time/camera lock).

### 2.1 Embedded Asset Footprint Breakdown (Base64 line lengths)

| Line | Asset | Format / Dims | Encoded Size | Raw Approx | Audit Note |
|---|---|---|---|---|---|
| `L11` | `HandScript` font | WOFF2 | 66.5 KB | — | Keep as-is |
| `L1335` | `BGM_SRC` | MP3 (53.2s loop) | 833.0 KB | — | Keep (or pair with engine/ambience polish) |
| `L1339` | `SMALL_FX_SRC` | MP3 (7.65s salvos) | 160.9 KB | — | Keep |
| `L1341` | `ICON_FX_SRC` | MP3 (6.55s finale) | 138.0 KB | — | Keep |
| `L1342` | `CONTRIBUTORS` | 42 JPEG avatars | 186.6 KB | — | **4 authors missing vs 46 repo authors** |
| `L1345` | `ICON` | PNG `128×128` | 53.0 KB | 39.7 KB | **Low-res!** Upgrade to repo `icon.png` (`320×320`) |
| `L1348` | `asphalt` | PNG `768×768` | 1,853.7 KB | 1,390.3 KB | **Bloated!** Convert to WebP + upgrade detail/puddle channels |
| `L1349` | `ground` | PNG `640×640` | 1,164.1 KB | 873.1 KB | **Bloated!** Convert to WebP |
| `L1350` | `clouds` | PNG `512×512` | 142.5 KB | 106.9 KB | Upgrade to 1024 WebP or volumetric noise |
| `L1351` | `lensDirt` | PNG `1024×512` | 456.6 KB | 342.4 KB | Convert to WebP |
| `L1352` | `tread` | PNG `512×128` | 94.6 KB | 70.9 KB | Keep / WebP |
| `L1353` | `flakes` | PNG `512×512` | 305.0 KB | 228.7 KB | Keep / WebP |
| `L1354` | `three` | JS r160 | 873.3 KB | — | Keep embedded for 100% offline self-containment |
| `L8422` | `ALBUM_COVER` | JPEG `2520×1054` | 1,173.2 KB | 879.8 KB | Re-encode WebP q82 (~220 KB) to save ~950 KB |

### 2.2 Narrative Elements (Opening Curtain, Manifesto, Credits, End Plate, Danmaku)

- **Opening Curtain (`#openCurtain`, L1281–L1306)**: Uses `openIcon` (`128px`), animated title `dsh-wallpaper-engine` + SVG swoosh + doodles (`✦ ♡ ✧ ★`), tagline *"万星之路 · 四个月 · 124 天 · 从 13 个文件到 10,000 颗星"*, two buttons: `#startPrompt` (*自动巡航*) and `#manualStart` (*亲自驾驶*), auto-dismissing after `5400ms` (`L9880`).
  - *Critique*: Decent charm, but feels like a flat CSS splash card rather than a cinematic AAA cold open showing the hero car rolling beneath wet reflections and real plugin identity.
- **Roadside Billboards (`BILLBOARDS`, L2264–L2276)**: 11 factual highway stat boards (`13 → 592 FILES`, `60% → 15% GPU DECODE`, `154 COMMITS IN ONE DAY`, `5 → 51 TESTS`, `74s → 0.6s 336MB SCENE`, `109 → 4 BLUR PASSES / FRAME`, `742 COMMITS IN OCTOBER`, `#5 TRENDSHIFT DAILY`, `131% → 1% SETTINGS GPU`, `4.7s → 0.12s LONG CHAT SWITCH`, `395 COMMITS AFTER MIDNIGHT`). Very strong concept — currently painted as flat 2D planes on simple twin posts; prime candidate for **AAA curved highway gantry LED boards / glass monoliths** with real glowing scanlines and wet-road reflections.
- **Manifesto (`MANIFESTO`, L8779–L8788)**: 8 poetic lines with gold highlights (`[[13 个文件]]`, `[[4.7 秒到 0.12 秒]]`, `[[一万行]]`, `[[153 道守卫]]`, `[[46 位同行者]]`, `[[2392 次提交]]`, `[[395 次]]`), followed by `CREDITS` (`['YV3507', 'oneincase', 'elysia395', 'Fish-under-sea', 'Rekk0', '0-007pro', 'Bochen Xue']`) and `以及全部 46 位贡献者 · 和每一位点亮星星的你`.
- **End Plate & Contributor Album (`#endPlate`, `#album`, L1192–L1196, L1309–L1324)**: Group photo modal with `#savePhoto` download button + `#holoDlg` holographic trading card flipper (`openHolo`, L8462).
  - *Critique*: Strong emotional payoff! Adding the real `assets/about/update-notice-star-1254x1254.png` / `hero-dark.png` lockup, real repo contributors count sync, and richer 3D lighting on the `arch10k` backdrop will make it unforgettable.
- **Danmaku / Voice**: Cute catgirl-flavored commentary (`喵`, `主人～`, `本喵`) mixed with real technical facts. Keep the authentic playful community voice while making sure **every numerical claim matches the repo** (see Section 3.1).

### 2.3 Audit of All 12 Milestone Scenes (`STATIONS`, L1362–L1630 & `LANDMARKS`, L3516–L4564)

| # | ID / Date / Version | Landmark (`L#`) | Current Visual Depiction | Biome / Atmosphere | Critique & Authenticity Flag |
|---|---|---|---|---|---|
| 1 | `genesis` · 08-16 · `v0.1.0–0.1.5` | `garage` (`L3518`) | Gable-roof garage, slatted roller door, workbench + laptop + lamp, cardboard boxes, red toolbox, string lights, flagpole, 13 floating file cards (`</>`) | Summer sunset (`#27356e → #e86a5a → #ffc77a`), warm fog | **Charming concept, dated execution.** Feels like low-poly indie diorama. Missing real `DSH` terminal/code glow & golden-hour god rays. |
| 2 | `liquid-glass` · 08-19–20 · `v0.2.1–0.3.6` | `crystal` (`L3610`) | 4 octahedral glass gems, 6 synthetic canvas-drawn floating panels (`SETTINGS`, `SIDEBAR`, `CHAT`, `BUBBLE`, `WALLPAPER`, `PLAYER`), blur slider `40→60PX`, spinning vinyl | Crisp cyan daylight (`#2a78cc → #e6f6ff`) | **Generic & misaligned!** Octahedrons scream "fantasy RPG," not iOS liquid glass UI. Canvas-drawn mock cards lack real DSH UI fidelity and real refraction/caustics. We have `docs/glass-optics-comparison.png` + live `DSH NEXT`! |
| 3 | `forge-week` · 08-21–25 · `v0.4.0–0.6.4` | `mascot` (`L3691`) | Gantry beam, wallpaper drawer, **primitive sphere/cone cat head** on pull-cord, **primitive sphere whale**, `SIZE 0.5×–2.5×` | Magenta/peach dusk (`#34256e → #d8489a → #ffad66`) | **CRITICAL authenticity miss!** Uses crude sphere blobs instead of the iconic real `assets/rope/deepseek.png`, `assets/rope/whale.png`, and `assets/mascot/rope-maid-source-1192x1320.png`! |
| 4 | `webwallgl-101` · 09-22–25 · `v0.7.6–1.0.1` | `equalizer` (`L3776`) | Ring spectrum equalizer, twin meshing gears, pair of box speakers, waveform torus, rising musical notes, `WebWallGL` / `v1.0.1` | Teal aurora night (`#04243a → #33bfae`, aurora 0.95) | **Visually generic.** Looks like a 2012 Winamp visualizer. WebWallGL's real magic is **live Scene wallpapers with water ripples, particles, parallax & shaders inside DSH** — replace/augment with a giant curved live WebGL shader cinema screen showing interactive water/particle/aurora wallpaper! |
| 5 | `sprint-154` · 09-27–29 · `v1.1.0` | `forge` (`L3874`) | Obelisk (`154 COMMITS/DAY`), anvil + hammer sparks, wooden `ARCHIVE` crate (`~10,000 LINES`), ring of 51 test shields | Fiery amber sunset (`#361c3c → #ff9c48`), falling leaves | **Strong narrative, toy-like assets.** The wooden crate & cartoon shields under-sell the drama of deleting 10K lines in one day. Could be a monumental **volcanic steel foundry / dissolving neon code-monolith** shattering into embers! |
| 6 | `sidebar-i18n` · 10-02 · `v1.2.0` | `tower` (`L3944`) | X-braced lattice radio tower, aviation lights, twin satellite dishes, floating `中 · EN` text, frosted 3-tab right panel (`壁纸/外观/播放`) | Clear golden autumn day (`#2564b0 → #ffe6be`) | **Partially generic.** Radio tower feels disconnected from "right sidebar + i18n + 74s→0.6s media origin." Better as a **glass architectural sky-bridge / sleek DSH control studio tower** showcasing real side-panel glass UI & fiber-optic speed stream! |
| 7 | `extensions-models` · 10-03–15 · `v1.3.0–1.3.3` | `carousel` (`L4030`) | Striped circus canopy carousel with **11 procedural sphere/cone cats** wearing colored hairclips, mirrored column, marquee lights | Violet/pink twilight (`#38226a → #ffb4c6`) | **BIGGEST missed opportunity!** We literally have **10 real cutout mascot PNGs** (`assets/rope/*.png`) + the 11th original `maid` (`assets/mascot/rope-maid-source-1192x1320.png`) + the iconic `"求个star喵!"` artwork (`assets/about/update-notice-star-1254x1254.png`) matching the exact "当晚撤回的求星按钮" story! |
| 8 | `eight-pack` · 10-22 · `v1.4.0` | `bridge` (`L4162`) | Cable-stayed bridge deck with railings, piers, and 8 floating box cards (`MAIN`, `FONTS`, `GLOW`, `PARALLAX`, `PET`, `MEDIA`, `AVATAR`, `ABOUT`) | Copper autumn dusk (`#2a2140 → #ffb65a`) | **Awesome metaphor, underwhelming geometry.** Floating flat text boxes feel like PowerPoint slides. Upgrade to a **monumental illuminated twin-pylon suspension bridge** with 8 glowing **3D glass server-pod/engine-core capsules** traveling/locking in sync along illuminated cables + real `icon.png` badges! |
| 9 | `trendshift-ninepack` · 10-26–11-19 · `v1.4.1–1.4.3` | `trophy` (`L4219`) | Lathe trophy cup, laurel leaf arcs, ranking pillars (`#5` / `#22`), crossing searchlight cones | Deep indigo dusk/first snow (`#0e1d46 → #efb266`, snow 0.75) | **Decent silhouette, needs grandeur.** Searchlights look flat, trophy feels isolated. Make it an **open-air global awards stadium / skyscraper holo-billboard plaza** with real `Trendshift` daily `#5` / weekly `#22` holographic ticker + 9 synchronized crystal rings (`ADR-0016` nine-pack lockstep)! |
| 10 | `workshop-harbor` · 12-02 · `v1.5.0–1.5.1` | `harbor` (`L4282`) | Striped lighthouse cylinder, stacked corrugated containers, gantry crane, small water disc + tiny boat, fake QR dot panel (`SCAN · 扫码登录`) | Dark icy coastal night (`#061a2c → #27a4ac`, snow 1.0) | **Great story idea, flat execution!** Harbor feels tiny and boxed-in. Upgrade to a **cinematic foggy neon container port** spanning the roadside with wet pier reflections, sweeping volumetric lighthouse beam, glowing glass containers carrying *actual wallpaper preview art frames*, and a crisp holographic QR scan gate! |
| 11 | `emerald-turbo` · 12-04–13 · `v1.5.2–1.5.4` | `prism` (`L4380`) | Glass prism dispersing rainbow beam, analog gauge (`4777ms → 122ms`), **primitive sphere/cone fish**, flowing veil ribbon | Deep emerald aurora night (`#04201e → #27d496`, aurora 1.0) | **Weakest authentic asset fidelity for "大肥鱼" & "翠色晨纱".** Replace the primitive cone-fish with the **real animated/cutout `default-whale.gif/.png`**, add volumetric emerald aurora curtains + `131%→1%` GPU cooling turbine holograms + real `翠色晨纱` translucent glass silk ribbons! |
| 12 | `ten-thousand-stars` · 12-18 · `10,000 ★` | `arch10k` (`L4466`) | Elliptic gold arch with spiral light tubes, 46 lamps, hanging stat banner (`124 DAYS / 46 CONTRIBUTORS / 2392 COMMITS / 153 GUARDS`), checkered finish line, rotating star cluster | Deep starry midnight (`#060a20 → #45305c`, gold 1.0) | **Good climax staging, can reach jaw-dropping AAA finale!** Needs a **soaring celestial megastructure arch**, wet mirror-lake road surface reflecting fireworks 1:1, real `icon.png` + `update-notice-star` hero hologram / drone-swarm formation, richer multi-stage gold/emerald/crimson pyro with smoke illumination, and crisp glowing typography! |

---

## 3. Real `dsh-wallpaper-engine` Repository Audit

### 3.1 Verified Git History & Facts vs HTML Claims

| Metric | Real Repo (`HEAD` `08f47c67`, 2026-12-13) | Baseline HTML Claim | Discrepancy / Action |
|---|---|---|---|
| **Total commits** | `2,392` | `2,392` | Exact match |
| **Active commit days** | `102` | `102` | Exact match |
| **Peak commit day** | `2026-09-27` (`154`), `2026-10-13` (`104`), `2026-09-29` (`94`), `2026-08-24` (`90`), `2026-10-01` (`80`) | `154` (09-27), `94` (09-29), `90` (08-24) | Exact match |
| **Monthly commits** | Aug `334`, Sep `542`, Oct `742`, Nov `355`, Dec `419` | Oct `742` | Exact match |
| **00:00–05:59 commits** (`%aI` local) | `447` (`00:00–06:59`: `486`) | `395` | **Verify timezone/bot filter** before changing text (likely UTC+8 or non-bot filter used originally) |
| **Unique `%an` authors** (no-merges) | `46` | `46` | Exact match, **but `CONTRIBUTORS` array only lists 42 avatars!** |
| **Packages** | 1 main (`dsh-plugin-wallpaper-engine@1.5.4`) + 8 subpackages (`about-notice`, `fonts`, `fx`, `glass`, `mascot-avatar`, `media-bridge`, `parallax`, `pet-link`) = **9 packages** | `9` packages (`8` at v1.4.0, `9` after glass split) | Exact match |
| **ADR docs** (`docs/adr/*.md`) | **`19`** | `18` | Slight drift (+1 ADR) — verify if 19th is post-story or update copy |
| **Verify scripts** (`test/verify-*.mjs`) | `144` files | `153` guards | Repo likely counts extra CI/contract guard checks (`npm run verify:all` reported 137/137 in v1.5.4 changelog) — verify exact count if updating copy |
| **Factory presets** (`lib/glass-presets/`) | 8 presets: `黑客绿`, `翠色晨纱`, `作者自用`, `重磨砂`, `浅色壁纸专用`, `暗夜釉色`, `原色直出`, `紫色心情` | `8` presets | Exact match |
| **First commit** | `2026-08-16` (`a6711edf` / `d34c0614`) | `2026-08-16` | Exact match |
| **Top contributors (no-merges)** | `YV3507` (1040), `oneincase` (346), `elysia395` (331), `Fish-under-sea` (138), `yuansu1145-qq` (37), `beefliuyuxi` (36), `宇` (19), `github-actions[bot]` (18), `levodoubt` (18), `nonentity303` (14) | `YV3507` (1040) highlighted | Exact match (consider showing real top 10–12 in Credits) |

*(Note: `screenshots.json` points to 5 GitHub Release `media-v1` assets: `main-interface.gif`, `settings-ui.gif`, `wallpaper-library.gif`, `mascot-drawer.png`, `better-sidebar-font.png` — external URLs, not cached locally in repo.)*

### 3.2 Complete High-Value Visual Asset Catalog on Disk

All paths are relative to `d:\test_dsh\dsh-wallpaper-engine\`.

#### A. Brand, Icons & README Key Art
| Path | Dims | Size | What It Shows (verified visually where noted) | Best AAA Usage |
|---|---|---|---|---|
| `icon.png` *(also copied in each `packages/*/icon.png`)* | `320×320` | 180.9 KB | **Visualized**: Transparent chibi blue-haired whale-tail maid holding up glowing blue WE gear icon, surrounded by whale bubbles & stars | Replace `128×128` `ICON`, favicon, opening curtain crest, finale drone/firework logo & `arch10k` keystone |
| `assets/readme/hero-dark.png` | `1440×560` | 283.0 KB | **Visualized**: Retro hardware-framed dark banner with `DSH // WALLPAPER ENGINE`, hanging Phoebe on rope, whale-maid icon, tagline *"把喜欢的壁纸，带进每一次对话"* | Cold-open tribute badge / Milestone 6 or 8 glowing gantry display screen |
| `assets/readme/hero-light.png` | `1440×560` | 283.0 KB | Light-theme twin of `hero-dark.png` | Milestone 2 (`liquid-glass` daylight) or light-glass showcase billboard |
| `assets/about/update-notice-star-1254x1254.png` | `1254×1254` | 1,950.6 KB | **Visualized**: Gorgeous night-sky illustration **"求个star喵!"** — Octocat + chibi whale maid hugging glowing golden star + GitHub repo UI card | **Hero easter egg** in Milestone 7 (the withdrawn star button!) AND compressed emblem for Milestone 12 finale! (Resize to 640² WebP ~60 KB) |
| `lib/about/update-notice.jpg` | `720×720` | 87.1 KB | Compact version of update-notice artwork | Quick fallback / reference |
| `docs/glass-optics-comparison.png` | `1100×900` | 152.5 KB | **Visualized**: Before/after liquid-glass capsule refraction comparison over diagonal stripes *(bottom third has JSON text artifact `{"ok":true,...}` — **crop top 60%!**)* | Milestone 2 (`liquid-glass`) holographic technical lens plaque |
| `assets/readme/mascot-eating-rice-1280x1784.jpg` | `1280×1784` | 166.3 KB | **Visualized**: Hilarious meme — chibi whale maid with rice-cooker lid on head stuffing rice | Subtle roadside easter-egg poster / Contributor Album bonus sticker / `forge-week` comic billboard |
| `assets/mascot/vector-960x1024.svg` | vector | 118.6 KB | Unreferenced pure vector SVG (14 paths) | Inspect before using; potential clean glowing stencil |

#### B. Real Mascots (`assets/rope/` — All 10 Built-in Forms + Source Art)
> ⚠️ **Attribution note** (`assets/readme/SOURCES.md`): AI-girl fan designs credited to B站 UP主 **ZipZipPipe**; Phoebe & others keep original character rights. Appropriate for this community non-commercial milestone tribute with credits preserved!

| Path | Dims | Size | What It Shows | Best AAA Usage |
|---|---|---|---|---|
| `assets/rope/deepseek.png` | `330×384` | 155.6 KB | **Visualized**: Transparent chibi whale-tail maid clinging to golden rope (default mascot) | **Milestone 3 (`mascot`) hero**, **Milestone 7 (`carousel`)**, hanging pull-cord cameo |
| `assets/rope/whale.png` | `384×576` | 314.4 KB | **Visualized**: Full-body graceful blue whale-tail maid holding rope (`Deepseek_Pro`) | **Milestone 3 (`mascot`) hero** beside `deepseek.png` (crop/WebP with alpha) |
| `assets/rope/phoebe.png` | `283×384` | 122.1 KB | **Visualized**: Transparent blonde chibi Phoebe (`菲比啾比`) holding golden rope | **Milestone 7 (`carousel`)** + opening curtain cameo |
| `assets/rope/claude.png` | `324×384` | 175.2 KB | Model-girl cutout (transparent PNG) | **Milestone 7 (`carousel`)** glass standee |
| `assets/rope/gemini.png` | `296×384` | 159.8 KB | Model-girl cutout (transparent PNG) | **Milestone 7 (`carousel`)** glass standee |
| `assets/rope/glm.png` | `308×384` | 157.6 KB | Model-girl cutout (transparent PNG) | **Milestone 7 (`carousel`)** glass standee |
| `assets/rope/gpt.png` | `320×384` | 165.8 KB | Model-girl cutout (transparent PNG) | **Milestone 7 (`carousel`)** glass standee |
| `assets/rope/grok.png` | `311×384` | 164.8 KB | Model-girl cutout (transparent PNG) | **Milestone 7 (`carousel`)** glass standee |
| `assets/rope/kimi.png` | `299×384` | 156.9 KB | Model-girl cutout (transparent PNG) | **Milestone 7 (`carousel`)** glass standee |
| `assets/rope/qwen.png` | `307×384` | 163.4 KB | Model-girl cutout (transparent PNG) | **Milestone 7 (`carousel`)** glass standee |
| `assets/mascot/rope-maid-source-1192x1320.png` | `1192×1320` | 1,475.5 KB | **Visualized**: Ultra-crisp original 11th mascot `maid` clinging to rope (later moved to `factory-author.json` easter egg!) | **Milestone 7 (`carousel`)** 11th slot + high-res **Milestone 3 (`mascot`)** centerpiece (resize to 420px WebP w/ alpha ~45 KB!) |
| `assets/mascot/rope-whale-source-1024x1536.png` | `1024×1536` | 2,031.3 KB | Source for `whale.png` | Downscale to 512×768 WebP alpha if extra crispness needed |
| `assets/mascot/alternate-portrait-937x1679.png` | `937×1679` | 1,639.3 KB | Unreferenced alternate portrait | Optional easter-egg frame |

#### C. Thinking Whale & Pet-Link Memes / Guides
| Path | Dims | Size | What It Shows | Best AAA Usage |
|---|---|---|---|---|
| `assets/thinking/default-whale.png` | `89×96` | 16.1 KB | **Visualized**: Tiny adorable whale-maid chibi sprite (thinking mode) | Subtle HUD badge or floating icon |
| `assets/thinking/default-whale.gif` | `96×95` | 725.0 KB | Animated thinking-state "大肥鱼" swimming GIF | **Milestone 11 (`prism`)** — extract 6–8 keyframes into a sprite-sheet atlas (~40 KB WebP) and animate in 3D instead of primitive sphere-fish! |
| `packages/pet-link/assets/memes/？！欺负一只肥鱼！？.png` | `1254×1254` | 2,296.7 KB | **Visualized**: Adorable crying whale maid hugging an "AI" whale plushie (*"不许骂AI / 不许超频加班 / 温柔对待AI!"*) | **Hilarious Milestone 5 (`sprint-154`) or Milestone 11 (`131%→1% GPU`) roadside meme billboard!** (Resize to 512² WebP ~45 KB) |
| `packages/pet-link/assets/memes/暴怒鲸尾女仆贴纸.png` | `512×512` | 656.6 KB | Angry whale-maid sticker *(by filename)* | Optional billboard / album sticker |
| `packages/pet-link/assets/memes/蓝发鲸尾女仆拒绝换壁纸.png` | `512×512` | 550.2 KB | Refusing wallpaper change sticker *(by filename)* | Optional Milestone 10/11 sticker |
| `packages/pet-link/assets/memes/累瘫鲸鱼的两碗饭.png` | `512×512` | 513.1 KB | Exhausted whale w/ two bowls of rice *(by filename)* | Great joke near `395 midnight commits` billboard! |
| `packages/pet-link/assets/memes/吓哭了.png` | `1254×1254` | 2,405.4 KB | Scared crying chibi sticker *(by filename)* | Optional |
| `packages/pet-link/assets/guide/step1..3-*.png` | `444×451` .. `922×688` | 77–165 KB | Real plugin install / pet-link dialog screenshots | Milestone 9 (`pet-link`) secondary holo card |
| `packages/pet-link/assets/webm/*.webm` | video | 0.8–3.5 MB each | 9 animated desktop-pet WebM clips (sidebar pull, crabwalk, drop, hiss) | Do **not** inline raw WebMs (too large); optionally grab 1–2 crisp poster frames |

*(Note: `assets/about/sponsor-fish.png`, `douyin-group-*.png`, `qq-group-*.png`, `lib/about/*.png` are QR codes — **skip** inside the cinematic film except optionally in a clean credits link so QRs don't clutter 3D vistas.)*

### 3.3 Local Runtime & Wallpaper Ecosystem Check (Read-Only)

- **`DSH NEXT` IS CURRENTLY RUNNING!**
  - Executable: `D:\dsh-application\DSH NEXT\DSH NEXT.exe` (window title: `DeepSeek Harness`)
  - Listening localhost ports observed (not probed or altered):
    - PID `11032`: `127.0.0.1:18940`
    - PID `125012`: `127.0.0.1:53977`, `55387`, `64467`, `64470`
  - Also running `node` processes listening on `127.0.0.1:3425` and `50397` (PID `27400`).
  - **Phase 2 opportunity**: A media worker (or manual capture using OS/Playwright against authorized local view if appropriate) can capture **authentic real DSH + liquid glass + wallpaper library + settings screenshots** directly from the running plugin UI to texture Milestone 2 (`liquid-glass`), Milestone 4 (`webwallgl-101`), Milestone 6 (`sidebar-i18n`), and Milestone 10 (`workshop-harbor`)! *(Always check no private chat content leaks before embedding!)*
- **`C:\Users\chensy\.dsh`** exists (`sessions`, `storages`, `profiles`, `desktop-locale.json`, etc. — do **not** read private session/credential files!).
- **`D:\SteamLibrary\steamapps\workshop\content\431960`** exists with **185 Wallpaper Engine workshop folders** on disk! *(Avoid embedding copyrighted third-party workshop wallpapers wholesale into a shareable HTML; prefer procedural WebWallGL-style live shader canvases + anonymized/blurred DSH-interface captures showing the plugin's real UI.)*
- **`贴图错误2\` (`5..9`) & `贴图错误壁纸\` (`1..4`)** exist in repo root as local debugging sample directories — skip for celebration film unless intentionally telling a bug-fix story.

---

## 4. Concrete AAA Art Direction & Engineering Blueprint

Target bar: **Unreal Engine 5 / Forza Horizon 5 / Need for Speed Unbound / Cyberpunk 2077 / Death Stranding** — *silky 60 fps on mid-range desktop GPUs, graceful auto-scale, single self-contained HTML ≤ 20–25 MB*.

### 4.1 Global Rendering, Lighting & Post-Processing Upgrades

1. **Dynamic Biome-Aware PMREM Environment Maps (CRITICAL #1 ROI)**
   - Replace the static startup sunset `envScene` (`L1755–L1785`) with **per-biome sky + light-strip PMREMs** (pre-bake 4–6 compact `CubeCamera`/`PMREMGenerator` targets once during init or smoothly blend between two env textures via shader uniform when crossing biomes: *Summer Sunset*, *Daylight Glass*, *Twilight Neon*, *Emerald Aurora*, *Starry Gold*).
   - Immediately makes the red car clearcoat, glass panels, chrome rails, and bridge steel react authentically to daylight blue skies, fiery autumn dusks, teal aurora ribbons, and golden finale fireworks!
2. **True Wet-Road PBR + Puddle Cavities + Volumetric Light Interaction**
   - Upgrade `roadMat` (`L2071–L2161`):
     - Re-bake or procedurally generate **tiled 1024² asphalt albedo + real Sobel normal + roughness/cavity map** (WebP q82).
     - Add **multi-octave puddle height mask** (`smoothstep` cavities with `roughness 0.03–0.08`, crisp planar reflections, subtle rain-ripple concentric shader rings in wet/stormy chapters).
     - Add **multi-tap Poisson/mip-aware reflection blur** modulated by `roughness` (razor-sharp puddles next to diffuse satin-damp asphalt!).
     - Remove the flattening `outgoingLight/(1+0.69*outgoingLight)` clamp before adding reflections; use physically plausible Fresnel (`F0 = 0.04`) + energy conservation so car shadows & lane markings stay razor-crisp!
     - Add **under-car soft dark contact-shadow quad** + **projected headlight pools** + **stretched red taillight reflections** smeared longitudinally across wet asphalt!
3. **True Cinematic Color Grading & HDR Bloom**
   - Remove the muddy black lift (`+vec3(.013,.017,.029)` at `L1894`) so nights drop into velvet obsidian `#03050c`.
   - Dial **bloom threshold `0.92`, bloom intensity `0.18–0.32` (night/finale)**, and **anamorphic horizontal blue/amber lens streak `0.18–0.35`** so headlights, taillights, neon gantries, fireworks, and `10,000 ★` arch glow like a Panavision anamorphic feature film!
   - Add subtle **aerial perspective / height-layered ground mist shader** hugging the wet valley & roadside meadows (Death Stranding / Forza Horizon morning haze).
   - Add **dynamic exposure adaptation** (eye-adapt lerp per biome) + crisp **filmic contrast curve** (AgX-inspired matrix or tuned ACES).
4. **Shadow Quality Upgrade**
   - Tighten or dual-cascade the directional shadow (`2048` tight `±22m` car-hero cascade + subtle ambient/baked monument contact-shadow blob planes under every landmark), eliminating shadow acne and half-clipped tower shadows.

### 4.2 Hero Red Car ("小红车 · DSH·10K") AAA Overhaul

The procedural loft (`82×64` rings, `L6891–L7070`) is already a great base — elevate it from "clean CGI" to **Forza Horizon hero car**:
- **Candy Metallic Automotive Clearcoat**: Switch to rich deep Rosso Corsa / Mazda Soul Red (`#b80714` + golden-crimson Fresnel flop via `onBeforeCompile` view-angle hue shift, `clearcoat: 1.0`, `clearcoatRoughness: 0.04`, `metalness: 0.65`, sharper flake micro-normal map). Fix the color-desaturating `outgoingLight/(1+outgoingLight*vec3(.16,.52,.45))` hack (`L6957`).
- **Tinted Semi-Transparent Cockpit + Interior Glow**: Replace opaque mirror `glassMat` (`L6963`) with dark smoked transmissive glass revealing subtle **sculpted bucket seats, roll-cage hoop, steering wheel, and glowing cyan/amber digital cockpit dash**! Add a tiny glowing **chibi whale-maid dash ornament** silhouette for instant fan delight!
- **Signature Lighting & VFX**:
  - **Sculpted OLED Rear Lightbar + Sequential LEDs** with subtle brake-light intensification when slowing into stations + intense crimson specular streaks across the wet road behind.
  - **Volumetric Twin Headlight Cones** (soft depth-faded additive shader cones + floating rain/dust/pollen sparkles caught in the beams!) + crisp **DRL signatures** + projected road-surface light-pool texture.
  - **Heat/Performance Details**: Animated **glowing carbon-ceramic brake discs** glowing orange on deceleration before every monument, **subtle twin exhaust crackle/afterburner blue-gold puffs** on acceleration/honk, **fine water-spray wake rooster-tails** kicked up by rear tires on wet biomes (`liquid-glass`, `webwallgl-101`, `harbor`, `emerald-turbo`, `arch10k`).
  - **Real Wheel Detail**: Deep-dish multi-spoke forged rims, visible red/gold calipers behind spokes, tire sidewall lettering & crisp WebP tread normals.
  - **Livery / Authenticity**: Subtle metallic **`DSH · 10K`** side badge + crisp illuminated rear plate + tiny `icon.png` hood crest reflection!

### 4.3 World, Road, Gantries & 4-Month Biome Storytelling

- **Highway Infrastructure Upgrade**:
  - Replace bare rail strips with **sculpted concrete Jersey dividers / W-beam galvanized guardrails** with weathered bolts + amber/cyan reflector chevrons pulsing ahead of checkpoints.
  - Add **overhead truss highway gantries** spanning all 6 lanes between milestones (`ACT I → ACT IV` biome gate signs, LED matrix speed/commit counters, hanging directional signs like `← STEAM WORKSHOP 200M`, `↑ 10,000 STARS`), casting real silhouettes against the sky!
  - Upgrade the 11 **roadside `BILLBOARDS`** into sleek **angled curved glass LED monoliths** with subtle scanline shimmer, wet-ground reflection, and occasional real repo meme/UI cameo strips (e.g., `？！欺负一只肥鱼！？.png`, `hero-dark.png`).
  - Replace low-poly flat village houses (`L7091`) with crisp **distant layered city skyline silhouettes / neon radio masts / lit viaducts** in later chapters so the world feels increasingly epic as the plugin grows from a lonely garage (`v0.1`) to global fame (`Trendshift #5`, `Workshop Harbor`, `10,000 ★`)!
- **4-Month Seasonal Biome Progression** (make every month unmistakably distinct!):
  - **Aug (Stations 1–3)**: Golden summer dusk → crisp ocean-glass midday → neon violet twilight. Drifting **fireflies & warm pollen dust**, lush green swaying grass.
  - **Sep (Stations 4–5)**: Deep northern-lights fjord teal → blazing forge-amber autumn canyon. **Volumetric sweeping aurora curtains**, billowing **autumn maple leaves** swirled by car slipstream vortex!
  - **Oct (Stations 6–8)**: Crisp golden ginkgo highway → sakura/magenta carnival twilight → misty copper suspension-bridge gorge. **Golden hour god rays**, floating lantern embers, drifting valley mist.
  - **Nov–Dec (Stations 9–12)**: First-snow indigo metropolis → foggy cyan neon container port → emerald crystal aurora glacier → obsidian-gold celestial finale sky. **Cinematic snowfall streaks rushing past headlights**, wet icy road puddles, towering Milky Way + comet streaks!
- **Sky, Clouds & Aurora Upgrade**:
  - Replace flat 2D sinusoidal aurora bands (`L2008–L2015`) with **ray-marched/multi-sheet vertical volumetric aurora curtains** showing vertical shimmer rays, emerald→violet→cyan height gradients, and motion parallax!
  - Upgrade clouds with **multi-layer parallax deck + forward Mie silver-lining scattering** around the low sun and subtle lightning/bloom glints inside dusk anvil clouds.
  - Add **moon disc + halo** in night biomes & **crepuscular god-ray shafts** fanning behind mountains/gantries during sunset chapters.

### 4.4 Per-Milestone AAA Upgrade Plan (All 12 Scenes)

| # | Milestone | Keep / Upgrade / Replace | AAA Visual Design + Real Assets Embedded |
|---|---|---|---|
| 1 | `genesis` · Garage | **UPGRADE** | **Moody photoreal midnight-to-dawn Indie Garage**: warm Edison filament string lights, corrugated steel walls, glowing dual-monitor desk showing tiny `DSH` terminal code (`13 files · 0 tests`), volumetric warm doorway sunbeam cutting through haze, wet driveway apron, 13 floating crisp translucent glass file cards orbiting into the sky. |
| 2 | `liquid-glass` · Crystal | **REPLACE centerpiece** | **Floating Architectural Liquid-Glass Pavilion**: remove fantasy octahedrons! Build **beveled refractive glass monolith frames** (Fresnel + chromatic edge rim + live `envMap`) displaying **real cropped `docs/glass-optics-comparison.png`**, **`assets/readme/hero-light.png`**, and **real captured `DSH NEXT` glass UI screenshot(s)** (anonymized!), anchored above a spinning mirror-black vinyl turntable + glowing `BLUR 40 → 60PX` optical slider. |
| 3 | `forge-week` · Mascot | **REPLACE primitives** | **Iconic Pull-Cord Mascot Stage**: replace crude sphere cat/whale with **high-res transparent cutouts** of `assets/mascot/rope-maid-source-1192x1320.png` (or `deepseek.png`) hanging from a swinging braided 3D gold rope above a sliding glass **wallpaper drawer**, flanked by the graceful full-body `assets/rope/whale.png` (`Deepseek_Pro`) inside a glowing holo-cylinder, with `60% → 15% GPU` holographic gauges! |
| 4 | `webwallgl-101` · WebWallGL | **REPLACE generic EQ** | **Giant Curved Live-Shader Cinema Wall**: replace Winamp speakers with a **towering 2.39:1 curved IMAX liquid-glass screen** running a **live custom WebGL fragment shader** (interactive swirling water ripples, aurora particles, neon bokeh, audio-reactive spectrum bars right inside the 3D scene!) flanked by gleaming machined aluminum WebWallGL turbine rings & `v1.0.1` laser projection! |
| 5 | `sprint-154` · 154 Commits | **UPGRADE dramatically** | **Molten Code Foundry**: soaring brushed-obsidian monolithic obelisk pulsing `154 / DAY` in molten amber LEDs; glowing wireframe cube of `~10,000 LINES` dissolving skyward into rising fiery embers (archive particles!), precision steel hydraulic hammer striking molten sparks across wet floor, `TESTS 5 → 51` laser-etched hexagonal shield barrier! Bonus roadside easter-egg: tiny `累瘫鲸鱼的两碗饭.png` or `？！欺负一只肥鱼！？.png` neon sign. |
| 6 | `sidebar-i18n` · Tower | **UPGRADE/RETHEME** | **Sleek Glass Broadcast Studio Tower**: glass-curtain architectural spire with fiber-optic data streams (`336MB: 74s → 0.6s`) shooting light pulses up into twin precision dish arrays; floating holographic **real DSH right-sidebar panel mockup** cycling `中 ↔ EN` with crisp typography and animated sliders; real `hero-dark.png` banner glowing along the base plinth. |
| 7 | `extensions-models` · 11 Mascots | **FULL SHOWSTOPPER REPLACE** | **3D Holographic Acrylic-Standee Carousel**: replace sphere-cats with ALL **10 real transparent `assets/rope/*.png` cutouts** (`claude`, `deepseek`, `gemini`, `glm`, `gpt`, `grok`, `kimi`, `phoebe`, `qwen`, `whale`) **+ the 11th original `maid` (`rope-maid-source`)** mounted inside **beveled glowing acrylic-glass showcase frames** with rim-lights, soft floor reflections, rotating marquee rings, and a **floating `"求个star喵!"` holographic plaque** (`assets/about/update-notice-star-1254x1254.png`) blinking playfully off to the side ("当晚撤回的求星按钮")! |
| 8 | `eight-pack` · Bridge | **UPGRADE dramatically** | **Monumental Twin-Pylon Cable-Stayed Highway Bridge**: giant steel/concrete pylons rising straight over the 6-lane road with harp-like illuminated stay cables, **8 sculpted 3D glass engine-core capsules** (each embossed with the crisp `icon.png` + subpackage label: `MAIN`, `FONTS`, `GLOW`, `PARALLAX`, `PET`, `MEDIA`, `AVATAR`, `ABOUT`) launching in sequential lockstep along the luminous arch, casting real streaks in the road puddles below! |
| 9 | `trendshift-ninepack` · Trophy | **UPGRADE** | **Global Awards Sky-Plaza**: monumental sculpted chrome/gold **Trendshift glass spire trophy**, soaring sweeping volumetric searchlights fanning into the falling snow, curved skyscraper LED screens flashing `#5 JS DAILY · #22 WEEKLY`, surrounded by **9 counter-rotating crystal lockstep rings** (`v1.4.3 · 9-Pack ADR-0016`) + optional `pet-link` guide holo-card! |
| 10 | `workshop-harbor` · Harbor | **UPGRADE dramatically** | **Cyberpunk Coastal Container Port**: massive silhouetted steel gantry cranes towering over stacked wet corrugated containers, sweeping **volumetric cyan lighthouse beam** slicing through swirling harbor snow/fog, real reflective harbor water basin beside the road, shipping containers framed as **illuminated wallpaper showcase pods** (using procedural live shader artwork thumbnails), and a giant floating holographic **Steam QR Sign-In Gate** over the pier! |
| 11 | `emerald-turbo` · Prism | **UPGRADE + REAL WHALE** | **Emerald Glass Prism & Turbine Lab**: giant dispersive optical prism splitting emerald-cyan light across billowing **translucent aurora silk ribbons ("翠色晨纱")**, sleek glowing digital chronometer racing `4777ms → 122ms`, spinning liquid-cooled GPU halo (`131% → 1%`), and the **real animated `default-whale.gif` sprite-sheet "大肥鱼"** gracefully swimming around the prism trailing emerald stardust! |
| 12 | `ten-thousand-stars` · 10K Arch | **GRAND FINALE UPGRADE** | **Celestial Megastructure `10,000 ★` Arch**: soaring multi-ribbed obsidian/champagne-gold arch with holographic floating **320×320 `icon.png` crest** crowning the apex, 46 warm-gold peer lanterns lighting up down the wet mirror-like boulevard, sweeping **drone-swarm formation** assembling `10,000 ★` + `icon.png` silhouette in the night sky, **illuminated multi-stage fireworks** reflecting 1:1 on ultra-wet asphalt, crisp `2026.08.16 — 12.18` monumental ticker, and dramatic tilt-up into a razor-sharp volumetric Milky Way for the Manifesto! |

---

## 5. Self-Contained Asset Strategy & Size Budget (Target ≤ 20–25 MB)

Keep everything **100% offline, single-file HTML** (no broken external URLs, zero CORS issues).

| Bucket | Strategy | Estimated Encoded Size (Base64) |
|---|---|---|
| Engine (`Three.js r160`) + Font (`HandScript`) + Audio (BGM + 2 FX) | Keep existing inline blobs | `~2.08 MB` |
| Upgraded PBR Maps (1024² asphalt albedo/normal/rough, 1024² ground, 1024² clouds, lensDirt, tread, flakes) | Convert PNG → **WebP q80–85** (saves ~2.2 MB vs current bloated PNGs!) | `~1.3–1.8 MB` |
| Real `icon.png` (`320×320` WebP/PNG) + `hero-dark`/`hero-light` (`1024w` WebP) | Replace low-res 128px icon | `~0.25 MB` |
| All 11 Real Mascot Cutouts (`assets/rope/*.png` ×10 + `rope-maid-source` resized to ~360–420px tall) | **WebP lossy q86 w/ alpha** (crisp hair outlines, huge savings!) | `~0.45–0.65 MB` |
| Key Community Art (`update-notice-star` 640² WebP, `glass-optics-comparison` cropped WebP, `default-whale` 8-frame sprite sheet, 2–3 meme posters 512² WebP) | WebP q82 | `~0.30–0.45 MB` |
| **Real captured DSH NEXT UI screenshots** (2–4 anonymized 1280×720 WebP captures from Phase 2) | WebP q80 | `~0.40–0.80 MB` |
| Contributor Avatars (update to all 46 if fetched or keep 42) + `ALBUM_COVER` (WebP q82) | Re-encode JPEG → WebP | `~0.45 MB` |
| **Total Self-Contained HTML** | Including ~0.5 MB JS/GLSL/CSS code | **≈ 6.0 – 7.5 MB** *(well under 20–25 MB limit, faster than the original 8.24 MB!)* |

> **Important takeaway**: Replacing bloated PNGs with WebP means we can **upgrade texture resolution AND embed ALL real mascots + hero art + DSH screenshots while actually making the final HTML *smaller* and *faster* to load than the 8.24 MB original!**

### External CC0 / Open-Source Ideas (Optional, Only If Needed)
- **Procedural / baked beats external downloads** for self-contained HTML: Three.js r160 procedural PBR maps (`asphalt`, `concrete`, `brushed metal`, `carbon weave`, `corrugated steel`) + dynamic shader PMREM sky strips give crisp, seam-free reflections with zero licensing or bundle bloat.
- If a Phase 2 author wants real photography-based **equirectangular HDRI** or **asphalt normal reference**, **Poly Haven (CC0)** (`kloofendal_48d_partly_cloudy`, `shanghai_bund`, `qwantani_night`, `asphalt_02`) are the gold-standard references — downscaled to 512×256 RGBE/WebP tonemapped radiance or baked directly into PMREM strips rather than huge 20 MB `.hdr` files.
- Real visual authenticity comes primarily from **this repo's own artwork + real captured `DSH NEXT` screenshots**, NOT generic stock 3D assets.

---

## 6. Key Risks & Guardrails for Phase 2

1. **Privacy check on live DSH captures**: Never capture real chat messages, usernames, API keys, or `C:\Users\chensy\.dsh` session files; capture a clean demo/settings/library/glass view or blur text regions.
2. **Copyright respect**: Avoid extracting/inlining random copyrighted Steam Workshop wallpapers from `D:\SteamLibrary\steamapps\workshop\content\431960` into the shareable HTML. Use procedural WebWallGL-style live shader canvases inside the DSH frame + clean repo assets. Keep `ZipZipPipe` / `dsh-wallpaper-engine` attribution intact in Credits!
3. **Alpha-edge hygiene on mascot WebPs**: Follow `assets/mascot/README.md` lesson #1 — always resize PNG cutouts in **premultiplied alpha space** (or use `sharp`/`canvas` with premultiplied compositing) to prevent dark/grey halos around hair edges in 3D additive/glow environments!
4. **GPU performance budget**: Keep MSAA/DPR dynamic (`quality` scaler at `L9847` already works nicely), cache PMREMs per biome instead of regenerating every frame, and use `InstancedMesh` for highway gantries, bridge cables, drones, and acrylic frames so draw calls stay lean (`< 250–350` calls).
5. **Preserve `window.__cinema` API** (especially `setPos`, `goTo`, `begin`, `STATIONS`, `debugInfo`) so Phase 2 Playwright verification can shoot exact before/after comparisons across all canonical views.
