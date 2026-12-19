#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.join(ROOT, 'src');
const INLINE_DIR = path.join(ROOT, 'assets-inline');
const EXTRA_DIR = path.join(ROOT, 'assets-extra');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');
const DIST_WEB_DIR = path.join(ROOT, 'dist-web');
const OUT_FILE = path.join(DIST_DIR, 'we-10k-cinema-aaa.html');

const JS_BEFORE_EXTRA = [
  '00-inline-assets.js',
];

const JS_AFTER_EXTRA = [
  '00-core-data.js',
  '01-engine.js',
  '02-postprocess.js',
  '03-sky.js',
  '04-lights.js',
  '05-world.js',
  '06-particles.js',
  '07a-monuments-core.js',
  '07b-monuments-1to6.js',
  '07c-monuments-7to12.js',
  '07d-roadside.js',
  '07e-checkpoints.js',
  '07f-contributors.js',
  '07g-env-overhaul.js',
  '08-car.js',
  '09-atmosphere.js',
  '10-drive.js',
  '11-camera.js',
  '12-danmaku.js',
  '13-ui.js',
  '14-sound.js',
  '15-resize.js',
  '16-mainloop.js',
];

const EXTRA_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const INLINE_WEB_SLUG = {
  'handscript-font.b64': 'handscript',
  'bgm.b64': 'bgm',
  'small-fx.b64': 'small-fx',
  'icon-fx.b64': 'icon-fx',
  'icon.b64': 'icon',
  'asphalt.b64': 'asphalt',
  'ground.b64': 'ground',
  'clouds.b64': 'clouds',
  'lens-dirt.b64': 'lens-dirt',
  'tread.b64': 'tread',
  'flakes.b64': 'flakes',
  'album-cover.b64': 'album-cover',
};

function detectExtFromBytes(buf, mimeHint = '') {
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (buf.length >= 4 && buf.toString('ascii', 0, 4) === 'wOF2') {
    return 'woff2';
  }
  if (
    (buf.length >= 3 && buf.toString('ascii', 0, 3) === 'ID3') ||
    (buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  ) {
    return 'mp3';
  }
  const head = buf.slice(0, 128).toString('utf8').trimStart();
  if (head.startsWith('<svg') || head.startsWith('<?xml')) {
    return 'svg';
  }
  const fallbackMap = {
    'image/webp': 'webp',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/svg+xml': 'svg',
    'font/woff2': 'woff2',
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
  };
  return fallbackMap[mimeHint.toLowerCase()] || 'bin';
}

function walkExtraAssets(dir, prefix = '') {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const abs = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...walkExtraAssets(abs, rel));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (ext === '.json' || Object.prototype.hasOwnProperty.call(EXTRA_MIME, ext)) {
        files.push({ abs, rel, ext });
      }
    }
  }
  return files;
}

function expandInlineTokens(text, origin) {
  let out = text.replace(/\{\{STYLE:([^}]+)\}\}/g, (_, rel) => {
    const file = path.join(SRC_DIR, rel);
    if (!fs.existsSync(file)) throw new Error(`Missing style include "${rel}" referenced from ${origin}`);
    return expandInlineTokens(fs.readFileSync(file, 'utf8'), rel);
  });
  out = out.replace(/\{\{INLINE:([^}]+)\}\}/g, (_, rel) => {
    const file = path.join(INLINE_DIR, rel);
    if (!fs.existsSync(file)) throw new Error(`Missing inline asset "${rel}" referenced from ${origin}`);
    return fs.readFileSync(file, 'utf8');
  });
  return out;
}

function buildInlineExtraAssets() {
  const files = walkExtraAssets(EXTRA_DIR);
  if (files.length === 0) return { snippet: '', count: 0 };
  const map = {};
  for (const { abs, rel, ext } of files) {
    if (ext === '.json') {
      map[rel] = JSON.parse(fs.readFileSync(abs, 'utf8'));
    } else {
      const b64 = fs.readFileSync(abs).toString('base64');
      map[rel] = `data:${EXTRA_MIME[ext]};base64,${b64}`;
    }
  }
  return { snippet: `const EXTRA_ASSETS = ${JSON.stringify(map)};\r\n`, count: files.length };
}

function readInlineModule(name) {
  const file = path.join(SRC_DIR, name);
  if (!fs.existsSync(file)) throw new Error(`Missing module: ${file}`);
  return expandInlineTokens(fs.readFileSync(file, 'utf8'), name);
}

function assertNoLeftoverTokens(text, label) {
  const m = text.match(/\{\{(?:STYLE|INLINE):[^}]+\}\}/);
  if (m) throw new Error(`Unexpanded token "${m[0]}" found in ${label}`);
}

function assembleSingleFile() {
  const shell = expandInlineTokens(fs.readFileSync(path.join(SRC_DIR, '00-shell.html'), 'utf8'), '00-shell.html');
  const beforeExtra = JS_BEFORE_EXTRA.map(readInlineModule).join('');
  const { snippet: extraSnippet, count: extraCount } = buildInlineExtraAssets();
  const afterExtra = JS_AFTER_EXTRA.map(readInlineModule).join('');
  const jsWithClosing = beforeExtra + extraSnippet + afterExtra;

  const closingIdx = jsWithClosing.lastIndexOf('</script>');
  if (closingIdx === -1) throw new Error('Could not locate closing </script> tag in 16-mainloop.js');
  const jsOnly = jsWithClosing.slice(0, closingIdx);
  const fullHtml = shell + jsWithClosing;
  assertNoLeftoverTokens(fullHtml, 'single-file build');
  return { fullHtml, jsOnly, extraCount };
}

function expandWebTokens(text, origin, webCtx) {
  let out = text.replace(/\{\{STYLE:([^}]+)\}\}/g, (_, rel) => {
    const file = path.join(SRC_DIR, rel);
    if (!fs.existsSync(file)) throw new Error(`Missing style include "${rel}" referenced from ${origin}`);
    return expandWebTokens(fs.readFileSync(file, 'utf8'), rel, webCtx);
  });

  // Replace full data:<mime>;base64,{{INLINE:<file>}} data URIs with cached HTTP URLs.
  out = out.replace(/data:([^;,'")]+);base64,\{\{INLINE:([^}]+)\}\}/g, (_, mime, rel) => {
    if (!Object.prototype.hasOwnProperty.call(INLINE_WEB_SLUG, rel)) {
      throw new Error(`No --web slug mapping for inline asset "${rel}" (from ${origin})`);
    }
    const url = webCtx.writeInlineBinary(rel, INLINE_WEB_SLUG[rel], mime);
    return url;
  });

  // Handle non-data-URI inline tokens (contributors.json, three.b64).
  out = out.replace(/\{\{INLINE:([^}]+)\}\}/g, (_, rel) => {
    if (rel === 'contributors.json') {
      const jsonText = fs.readFileSync(path.join(INLINE_DIR, rel), 'utf8').trim();
      JSON.parse(jsonText); // validate JSON
      webCtx.writeTextAsset('contributors.js', `window.__WE_CONTRIBUTORS__ = ${jsonText};\n`);
      return 'window.__WE_CONTRIBUTORS__';
    }
    if (rel === 'three.b64') {
      const b64 = fs.readFileSync(path.join(INLINE_DIR, rel), 'utf8').trim();
      const buf = Buffer.from(b64, 'base64');
      webCtx.writeBufferAsset('three.mjs', buf);
      return '';
    }
    const file = path.join(INLINE_DIR, rel);
    if (!fs.existsSync(file)) throw new Error(`Missing inline asset "${rel}" referenced from ${origin}`);
    return fs.readFileSync(file, 'utf8');
  });

  return out;
}

function buildWebAssets() {
  fs.rmSync(DIST_WEB_DIR, { recursive: true, force: true });
  const assetsDir = path.join(DIST_WEB_DIR, 'assets');
  const extraOutDir = path.join(assetsDir, 'extra');
  fs.mkdirSync(assetsDir, { recursive: true });

  const emitted = new Map();
  const webCtx = {
    writeBufferAsset(name, buf) {
      const outPath = path.join(assetsDir, name);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, buf);
      emitted.set(`./assets/${name}`, buf.length);
      return `./assets/${name}`;
    },
    writeTextAsset(name, text) {
      return webCtx.writeBufferAsset(name, Buffer.from(text, 'utf8'));
    },
    writeInlineBinary(rel, slug, mimeHint) {
      const file = path.join(INLINE_DIR, rel);
      if (!fs.existsSync(file)) throw new Error(`Missing inline asset "${rel}"`);
      const b64 = fs.readFileSync(file, 'utf8').trim();
      const buf = Buffer.from(b64, 'base64');
      const ext = detectExtFromBytes(buf, mimeHint);
      const name = `${slug}.${ext}`;
      return webCtx.writeBufferAsset(name, buf);
    },
  };

  let shell = expandWebTokens(fs.readFileSync(path.join(SRC_DIR, '00-shell.html'), 'utf8'), '00-shell.html', webCtx);
  const beforeExtra = JS_BEFORE_EXTRA.map(name => {
    const file = path.join(SRC_DIR, name);
    if (!fs.existsSync(file)) throw new Error(`Missing module: ${file}`);
    return expandWebTokens(fs.readFileSync(file, 'utf8'), name, webCtx);
  }).join('');

  // Copy assets-extra/ binaries as external cached files; inline tiny JSON metadata directly.
  const extraFiles = walkExtraAssets(EXTRA_DIR);
  let extraSnippet = '';
  if (extraFiles.length > 0) {
    fs.mkdirSync(extraOutDir, { recursive: true });
    const map = {};
    for (const { abs, rel, ext } of extraFiles) {
      if (ext === '.json') {
        map[rel] = JSON.parse(fs.readFileSync(abs, 'utf8'));
      } else {
        const dest = path.join(extraOutDir, rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        const buf = fs.readFileSync(abs);
        fs.writeFileSync(dest, buf);
        const url = `./assets/extra/${rel}`;
        emitted.set(url, buf.length);
        map[rel] = url;
      }
    }
    extraSnippet = `const EXTRA_ASSETS = ${JSON.stringify(map)};\r\n`;
  }

  let afterExtra = JS_AFTER_EXTRA.map(name => {
    const file = path.join(SRC_DIR, name);
    if (!fs.existsSync(file)) throw new Error(`Missing module: ${file}`);
    return expandWebTokens(fs.readFileSync(file, 'utf8'), name, webCtx);
  }).join('');

  // Switch Three.js dynamic import in dist-web/ output only (keeps src/01-engine.js offline-pure).
  const threeImportRe = /import\(\s*['"]data:text\/javascript;base64,['"]\s*\+\s*ASSETS\.three\s*\)/;
  if (!threeImportRe.test(afterExtra)) {
    throw new Error('Could not locate Three.js base64 import in 01-engine.js for --web externalization');
  }
  afterExtra = afterExtra.replace(threeImportRe, "import('./assets/three.mjs')");

  // Load contributors synchronously before the ES module executes so init code sees CONTRIBUTORS immediately.
  if (emitted.has('./assets/contributors.js')) {
    const scriptTag = '<script type="module">';
    const idx = shell.lastIndexOf(scriptTag);
    if (idx === -1) throw new Error('Could not locate <script type="module"> in 00-shell.html');
    shell = shell.slice(0, idx) + '<script src="./assets/contributors.js"></script>\r\n' + shell.slice(idx);
  }

  const jsWithClosing = beforeExtra + extraSnippet + afterExtra;
  const closingIdx = jsWithClosing.lastIndexOf('</script>');
  if (closingIdx === -1) throw new Error('Could not locate closing </script> tag in 16-mainloop.js');
  const jsOnly = jsWithClosing.slice(0, closingIdx);
  const fullHtml = shell + jsWithClosing;
  assertNoLeftoverTokens(fullHtml, 'dist-web/index.html');

  const indexPath = path.join(DIST_WEB_DIR, 'index.html');
  fs.writeFileSync(indexPath, fullHtml, 'utf8');

  // Copy public/og-cover.jpg (and any other public static files) if present.
  let publicCopied = 0;
  if (fs.existsSync(PUBLIC_DIR)) {
    const copyDir = (from, to) => {
      for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        const srcPath = path.join(from, entry.name);
        const dstPath = path.join(to, entry.name);
        if (entry.isDirectory()) {
          fs.mkdirSync(dstPath, { recursive: true });
          copyDir(srcPath, dstPath);
        } else if (entry.isFile()) {
          fs.mkdirSync(path.dirname(dstPath), { recursive: true });
          fs.copyFileSync(srcPath, dstPath);
          publicCopied++;
        }
      }
    };
    copyDir(PUBLIC_DIR, DIST_WEB_DIR);
  }

  const htmlBytes = Buffer.byteLength(fullHtml, 'utf8');
  const assetBytes = [...emitted.values()].reduce((a, b) => a + b, 0);
  return { indexPath, htmlBytes, assetBytes, assetCount: emitted.size, extraCount: extraFiles.length, publicCopied, jsOnly };
}

function checkSyntax(jsOnly, label = 'module') {
  const tmpFile = path.join(os.tmpdir(), `we-10k-aaa-check-${process.pid}-${Date.now()}.mjs`);
  fs.writeFileSync(tmpFile, jsOnly, 'utf8');
  try {
    execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'inherit' });
    console.log(`[check] OK (${label}) — JS syntax valid (${Buffer.byteLength(jsOnly, 'utf8')} bytes)`);
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
  }
}

const args = new Set(process.argv.slice(2));
const wantCheck = args.has('--check');
const wantWeb = args.has('--web');
const wantBuild = args.has('--build') || (!wantCheck && !wantWeb);

if (wantCheck) {
  const { jsOnly } = assembleSingleFile();
  checkSyntax(jsOnly, 'single-file');
}

if (wantBuild) {
  const { fullHtml, extraCount } = assembleSingleFile();
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, fullHtml, 'utf8');
  const buf = fs.readFileSync(OUT_FILE);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  console.log(`[build] wrote ${OUT_FILE}`);
  console.log(`[build] bytes=${buf.length}  extraAssets=${extraCount}  sha256=${sha256}`);
}

if (wantWeb) {
  const web = buildWebAssets();
  if (wantCheck) checkSyntax(web.jsOnly, 'dist-web');
  const htmlSha = crypto.createHash('sha256').update(fs.readFileSync(web.indexPath)).digest('hex');
  console.log(`[web] wrote ${web.indexPath}`);
  console.log(`[web] indexBytes=${web.htmlBytes}  assets=${web.assetCount} (${web.assetBytes} bytes)  extra=${web.extraCount}  public=${web.publicCopied}  indexSha256=${htmlSha}`);
}
