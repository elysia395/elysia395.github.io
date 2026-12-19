# `assets-extra/` Manifest — WE 10K Cinema AAA Upgrade

- **Contract keys**: 22 files (`21` WebP images + `1` JSON sprite metadata; `MANIFEST.md` is ignored by `build.mjs`).
- **Total raw size**: `956,719` bytes (`934.3 KB` / `0.91 MB`) — well under the `2.2 MB` raw budget.
- **Total base64 data-URI size** (exact `EXTRA_ASSETS` payload): `1,276,114` bytes (`1,246.2 KB` / `1.22 MB`).
- **Generator note**: Generated strictly from repo assets via PIL `12.3.0` + NumPy `2.2.2` (`method=6`). Zero local `DSH NEXT` ports probed, zero `C:\Users\chensy\.dsh` files read, zero Steam Workshop `431960` files embedded.

## Premultiplied-Alpha & Halo Hygiene Confirmation

- All RGBA cutouts (`icon.webp`, all 11 `mascots/*.webp`, `memes/tired-whale-rice.webp`) were processed in **premultiplied-alpha float32 space** (`rgb_pm = rgb * alpha`, independent Lanczos resampling of `R_pm`, `G_pm`, `B_pm`, `A`, then unpremultiply where `A > 1e-4`), followed by **16–20 pass alpha-edge color bleeding (dilation)** into `A == 0` pixels and saved with WebP `exact=True`.
- Why: All 11 source mascots carried pure black `[0, 0, 0]` RGB under `A == 0`, and `default-whale.gif` carried neon chroma green `[0, 255, 0]` under `A == 0`. Dilating valid foreground edge colors into `A == 0` + `exact=True` prevents dark/green fringes during GPU bilinear filtering and mipmapping in Three.js.
- `whale-sprite.webp` decoded sequentially from `assets/thinking/default-whale.gif` (`143` frames, `disposal=2`, `transparency=191`), sampled evenly at frames `[0, 18, 36, 54, 72, 89, 107, 125]`, alpha-bled **per tile** before stitching horizontally to `768×95`, and encoded as lossless WebP (`exact=True`) to avoid any blur or cross-tile bleed.
- `assets/rope/*.png` (`9` cutouts already tightly alpha-cropped to `384px` tall per `assets/mascot/README.md`) were kept at native `384px` height (no softening upscale) while `whale.png` (`384×576`) and `rope-maid-source-1192x1320.png` (`1192×1320`) were downscaled in premultiplied alpha space to `420px` tall.
- Visually inspected `glass-optics.webp`, `whale-sprite.webp`, `mascots/maid.webp`, `mascots/whale.webp`, `icon.webp`, `hero-dark.webp`, `hero-light.webp`, `update-notice-star.webp`, `memes/bully-fish.webp`, `memes/tired-whale-rice.webp`, `memes/eating-rice.webp`, `guide/pet-step1.webp`, plus a `#0b1428` dark-background composite contact sheet of all 13 transparent assets — **zero black/white/green halos, zero ghosting, zero JSON artifacts, zero private data**.

## Complete Asset Table

| Key | Source Path | Pixel Dims | Raw Bytes (KB) | Alpha Check | Processing |
|---|---|---|---:|---|---|
| `icon.webp` | `icon.png` | `320×320` | 61,876 (60.4 KB) | RGBA (zero=34.7%, semi=63.5%) | premul+bleed q90 exact |
| `hero-dark.webp` | `assets/readme/hero-dark.png` | `1280×498` | 54,440 (53.2 KB) | RGB (opaque) | RGB Lanczos 1440×560→1280×498 q84 |
| `hero-light.webp` | `assets/readme/hero-light.png` | `1280×498` | 54,976 (53.7 KB) | RGB (opaque) | RGB Lanczos 1440×560→1280×498 q84 |
| `update-notice-star.webp` | `assets/about/update-notice-star-1254x1254.png` | `640×640` | 82,708 (80.8 KB) | RGB (opaque) | RGB Lanczos 1254×1254→640×640 q85 |
| `glass-optics.webp` | `docs/glass-optics-comparison.png` | `960×498` | 46,762 (45.7 KB) | RGB (opaque) | crop `(0, 0, 1100, 571)` removes `{"ok":true,...}` JSON line (y=591..604), Lanczos→960×498 q85 |
| `whale-sprite.webp` | `assets/thinking/default-whale.gif` | `768×95` | 72,902 (71.2 KB) | RGBA (zero=49.3%, semi=0.0%) | lossless exact, frames `[0, 18, 36, 54, 72, 89, 107, 125]`, per-frame alpha bleed |
| `whale-sprite.json` | generated metadata | — | 83 (0.1 KB) | JSON | `{ "frames": 8, "frameW": 96, "frameH": 95, "cols": 8, "rows": 1 }` |
| `mascots/claude.webp` | `assets/rope/claude.png` | `324×384` | 37,744 (36.9 KB) | RGBA (zero=37.7%, semi=4.6%) | premul+bleed 324×384→324×384 q86 exact |
| `mascots/deepseek.webp` | `assets/rope/deepseek.png` | `330×384` | 34,776 (34.0 KB) | RGBA (zero=43.9%, semi=4.3%) | premul+bleed 330×384→330×384 q86 exact |
| `mascots/gemini.webp` | `assets/rope/gemini.png` | `296×384` | 34,902 (34.1 KB) | RGBA (zero=39.5%, semi=4.6%) | premul+bleed 296×384→296×384 q86 exact |
| `mascots/glm.webp` | `assets/rope/glm.png` | `308×384` | 29,928 (29.2 KB) | RGBA (zero=38.0%, semi=3.2%) | premul+bleed 308×384→308×384 q86 exact |
| `mascots/gpt.webp` | `assets/rope/gpt.png` | `320×384` | 38,032 (37.1 KB) | RGBA (zero=37.9%, semi=5.2%) | premul+bleed 320×384→320×384 q86 exact |
| `mascots/grok.webp` | `assets/rope/grok.png` | `311×384` | 36,070 (35.2 KB) | RGBA (zero=34.8%, semi=5.2%) | premul+bleed 311×384→311×384 q86 exact |
| `mascots/kimi.webp` | `assets/rope/kimi.png` | `299×384` | 33,284 (32.5 KB) | RGBA (zero=37.9%, semi=4.1%) | premul+bleed 299×384→299×384 q86 exact |
| `mascots/phoebe.webp` | `assets/rope/phoebe.png` | `283×384` | 27,610 (27.0 KB) | RGBA (zero=32.7%, semi=67.3%) | premul+bleed 283×384→283×384 q86 exact |
| `mascots/qwen.webp` | `assets/rope/qwen.png` | `307×384` | 34,792 (34.0 KB) | RGBA (zero=39.5%, semi=3.9%) | premul+bleed 307×384→307×384 q86 exact |
| `mascots/whale.webp` | `assets/rope/whale.png` | `280×420` | 45,110 (44.1 KB) | RGBA (zero=45.6%, semi=52.4%) | premul+bleed 384×576→280×420 q86 exact |
| `mascots/maid.webp` | `assets/mascot/rope-maid-source-1192x1320.png` | `379×420` | 47,496 (46.4 KB) | RGBA (zero=46.7%, semi=52.4%) | premul+bleed 1192×1320→379×420 q86 exact |
| `memes/bully-fish.webp` | `packages/pet-link/assets/memes/？！欺负一只肥鱼！？.png` | `512×512` | 61,988 (60.5 KB) | RGB (opaque) | RGB Lanczos 1254×1254→512×512 q82 |
| `memes/tired-whale-rice.webp` | `packages/pet-link/assets/memes/累瘫鲸鱼的两碗饭.png` | `512×512` | 81,424 (79.5 KB) | RGBA (zero=50.2%, semi=1.8%) | premul+bleed 512×512→512×512 q82 exact |
| `memes/eating-rice.webp` | `assets/readme/mascot-eating-rice-1280x1784.jpg` | `480×669` | 26,382 (25.8 KB) | RGB (opaque) | RGB Lanczos 1280×1784→480×669 q82 |
| `guide/pet-step1.webp` | `packages/pet-link/assets/guide/step1-plugin-entry.png` | `444×451` | 13,434 (13.1 KB) | RGB (opaque) | RGB Lanczos 444×451→444×451 q82 (generic UI, no private data) |

## Attribution Note

Per `assets/readme/SOURCES.md`, AI-girl fan mascot designs are credited to B站 UP主 **ZipZipPipe**; Phoebe and original character designs retain their respective owners' rights.
