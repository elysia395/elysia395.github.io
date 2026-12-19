/* =========================================================================
 * 15. RESIZE · 高清自适应 DPR + 安全 MSAA + 低帧率平滑降档
 * ========================================================================= */
let quality = 1, frameN = 0, fpsAcc = 0;
function resize() {
  layoutCinema();
  if (graphicsPaused) return;
  const maxDpr = Math.min(window.devicePixelRatio || 1, 2.0);
  const budgetDpr = Math.sqrt(4.2e6 / Math.max(1, W * H));
  const dpr = Math.max(0.65, Math.min(maxDpr, budgetDpr) * quality);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  const bw = Math.max(2, renderer.domElement.width), bh = Math.max(2, renderer.domElement.height);
  if (rtScene) {
    rtScene.dispose();
    if (rtMirror) rtMirror.dispose();
    bloomDown.forEach(r => r.dispose());
    bloomUp.forEach(r => r.dispose());
  }
  const maxSamples = renderer.capabilities.isWebGL2 ? Math.min(4, renderer.capabilities.maxSamples || 0) : 0;
  rtScene = makeRT(bw, bh, { depth: true, samples: quality < 0.8 ? 0 : maxSamples });
  const mirrorScale = Math.max(0.5, quality * 0.56);
  rtMirror = makeRT(bw * mirrorScale, bh * mirrorScale, { depth: true });
  bloomDown.length = 0; bloomUp.length = 0;
  for (let i = 0, w = bw / 2, h = bh / 2; i < BLOOM_LEVELS; i++, w /= 2, h /= 2) {
    bloomDown.push(makeRT(w, h));
    if (i < BLOOM_LEVELS - 1) bloomUp.push(makeRT(w, h));
  }
  roadU.tMirror.value = rtMirror.texture;
  compU.uRes.value.set(bw, bh);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
/* 在显卡切换或系统收回 WebGL 上下文时保留现场。 */
const graphicsMessage = $('graphicsStatus');
let graphicsTimer = 0;
canvas.addEventListener('webglcontextlost', ev => {
  ev.preventDefault();
  if (graphicsPaused) return;
  graphicsPaused = true;
  clearTimeout(openingTimer);
  pauseControls();
  bgm.pause(); if (actx) actx.suspend().catch(() => {});
  cinema.inert = true; el.openCurtain.inert = true;
  graphicsMessage.textContent = '画面暂时中断，正在恢复你的旅程…';
  graphicsMessage.hidden = false;
  graphicsTimer = setTimeout(() => {
    if (graphicsPaused) graphicsMessage.textContent = '正在等待显卡恢复。若仍无画面，请刷新页面重新启程。';
  }, 9500);
});
canvas.addEventListener('webglcontextrestored', () => {
  if (!graphicsPaused) return;
  clearTimeout(graphicsTimer);
  try {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rebuildReflections(true);
    // 旧上下文已经释放其显存，避免在新上下文中重复删除旧对象。
    rtScene = rtMirror = null; bloomDown.length = 0; bloomUp.length = 0;
    graphicsPaused = false; resize();
    graphicsMessage.hidden = true;
    cinema.inert = el.openCurtain.inert = false;
    if (opening && openingStarted && !openingLeft) openingTimer = setTimeout(() => leaveOpening(false), 3800);
    if (drive.started && !album.open) wakeUI();
    if (!document.hidden && audioOn && (actx || fallback)) unlockAudio();
    fpsAcc = frameN = 0;
    clock.getDelta();
  } catch {
    graphicsPaused = true;
    graphicsMessage.hidden = false;
    graphicsMessage.textContent = '画面恢复失败，请刷新页面重新启程。';
  }
});
