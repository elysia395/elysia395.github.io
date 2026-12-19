/* =========================================================================
 * 16. MAIN LOOP
 * ========================================================================= */
const clock = new THREE.Clock();
let movieTime=0, smoothFps=60, lowGpuNotified=false;
function frame() {
  requestAnimationFrame(frame);
  const rawDt = clock.getDelta();
  if(graphicsPaused)return;
  if(document.hidden || album.open)return;
  const dt = clamp(rawDt, 1e-4, .0667), t = (movieTime+=dt);
  updateDrive(dt);
  const carZ = drive.pos * SEG, sp = Math.abs(drive.vel) * SEG;
  updateCar(dt, t, drive.vel * SEG, drive.accel * SEG);
  updateAtmosphere(drive.pos, t);
  updateEnvironment(dt, t, carZ, sp);
  updateStations(carZ, t, dt);
  updateAmbient(dt, t, carZ);
  updateEffects(dt, t, carZ, sp);
  updateCheckpoints(dt, t, carZ, sp);
  updateFinaleShow(dt, t, carZ);
  updatePyro(dt, t, carZ);
  updateRocket(dt);
  updateShapes(dt);
  updateFireworks(dt);
  drawSkyTrails(rtScene.height); drawJets(rtScene.height);
  updateParticles(dt);
  updateDanmaku(dt, t, carZ, sp);
  updateCamera(dt, t);
  updateHUD(dt);
  updateManifesto(dt);
  updateAudio(sp);
  for (const fn of worldAnim) fn(t, dt);

  if (rawDt > 0 && rawDt < 0.5) {
    smoothFps = damp(smoothFps, Math.min(240, 1 / rawDt), 3.0, dt);
    fpsAcc += rawDt; frameN++;
    if (frameN >= 90) {
      const average=fpsAcc/frameN;
      if(average>1/29 && quality>.73){quality=Math.max(.73,quality*.88);resize();if(quality<=.78&&!lowGpuNotified&&drive.started){lowGpuNotified=true;showToast('已自动平衡画质以保持流畅；桌面端开启硬件加速观感更佳');}}
      else if(average<1/51 && quality<1 && !drive.finale){quality=Math.min(1,quality+.06);resize();}
      fpsAcc = 0; frameN = 0;
    }
  }

  fade = Math.min(1, fade + dt * 0.8);
  const uScale = rtScene.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  pMat.uniforms.uScale.value = uScale;
  ambMat.uniforms.uScale.value = uScale;
  fwU.uScale.value=shpU.uScale.value=shU.uScale.value=spU.uScale.value=uScale;
  renderer.shadowMap.needsUpdate = true;
  if (updateMirrorCamera()) {
    roadGroup.visible = false;
    renderer.setRenderTarget(rtMirror);
    renderer.render(scene, mirrorCam);
    roadGroup.visible = true;
  }
  renderer.setRenderTarget(rtScene);
  renderer.render(scene, camera);
  window.__envRender = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, points: renderer.info.render.points };
  compU.tScene.value = rtScene.texture;
  compU.tBloom.value = renderBloom();
  compU.uTime.value = t;
  compU.uBlur.value = Math.min(.06,sp*.00086)*(1-festival*.82)*(restrained?0:.52+mix.light);
  compU.uFade.value = fade;
  compU.uLeak.value = damp(compU.uLeak.value, mix.light*(mf.on?.092:drive.finale?.016:0), 1.5, dt);
  compU.uWarm.value = damp(compU.uWarm.value, drive.finale ? 0.45 : 0.12, 1.5, dt);
  runPass(compMat, null);
  if (!openingStarted) {
    openingStarted = true;
    if (window.__dismissBootLoader) window.__dismissBootLoader();
    else {
      const loader = $('bootLoader');
      if (loader) {
        loader.classList.add('done');
        setTimeout(() => loader.remove(), 550);
      }
    }
    el.openCurtain.classList.add('go');
    if(!audioOn) $('startCue').textContent='点击屏幕任意处或选择模式启程 · 静音播放';
    // 不再倒计时自动发车，等待用户观看完手写片头后点击交互再启程（同步解锁音频）
  }
}

initAmbient(drive.pos * SEG);
setActive(0);
updateCruiseBtn();
resize();
window.__cinema={
  drive, STATIONS, checkpoints, fwShow, pyroEmitters, monuments, begin, goTo, toggleCruise, restartJourney,
  director, cam, mf, startManifesto, endManifesto, pilot, input, settings,
  setPos(p) {
    resetHandling();
    drive.pos = clamp(p,MIN_POS,MAX_POS);drive.vel=0;drive.target=null;drive.cruise=false;
    drive.finale=drive.pos>MAX_POS-.06; fade=1;
    const i=Math.round(clamp(p,0,MAX_POS));
    setActive(i);updateCruiseBtn();cam.snapNext=true;
  },
  audioState() { return { ...movieAudioState(), iconBuf: !!iconFxBuf, smallBuf: !!smallFxBuf, smallCue: !!smallCueSrc, duck: (bus&&bus.duck)?+bus.duck.gain.value.toFixed(2):null, 
wall: !!(contribWall&&contribWall.group.visible),contributors:CONTRIBUTORS.length,ecImgs: el.ecRow.querySelectorAll('img').length }; },
  setAspect(mode){
    const next=mode==='full'?'full':'2.39';
    if(typeof setCinemaAspectMode==='function')setCinemaAspectMode(next);
    if(typeof syncAspectUI==='function')syncAspectUI();
    return typeof getCinemaAspectMode==='function'?getCinemaAspectMode():next;
  },
  debugInfo(){return {n:shpGeo.drawRange.count, shapeT,shapeOn, cam:cam.key,fov:cam.fov,quality,carZ:drive.pos*SEG, calls:renderer.info.render.calls, tris:renderer.info.render.triangles};},
  perfStats(){
    const st=STATIONS[activeIdx]||STATIONS[0];
    return {
      calls:renderer.info.render.calls,
      tris:renderer.info.render.triangles,
      points:renderer.info.render.points,
      fps:Math.round(smoothFps*10)/10,
      quality,
      dpr:renderer.getPixelRatio(),
      station:activeIdx,
      biome:st?st.id:''
    };
  },
  snapShot(pos, mode='chase'){
    const p=clamp(Number.isFinite(pos)?pos:drive.pos,MIN_POS,MAX_POS);
    const m=String(mode||'chase').toLowerCase();
    resetHandling();
    if(m!=='opening'){
      openingLeft=true; opening=false;
      clearTimeout(openingTimer);
      el.openCurtain.classList.add('leave','gone');
      cinema.classList.remove('veil','pre');
      drive.started=true;
    } else {
      drive.started=false; opening=true; openingLeft=false;
      el.openCurtain.classList.remove('leave','gone');
      el.openCurtain.classList.add('go');
      cinema.classList.add('veil','pre');
    }
    drive.pos=p; drive.vel=0; drive.accel=0; drive.target=null; drive.cruise=false;
    drive.finale=(m==='finale'||m==='end'||m==='end-plate'||m.startsWith('f-')||p>MAX_POS-.06);
    fade=1;
    const idx=Math.round(clamp(p,0,MAX_POS));
    setActive(idx);
    if(drive.finale){
      if(m==='f-crane')director.finaleT=1.8;
      else if(m==='f-wide')director.finaleT=6.5;
      else if(m==='f-photo'||m==='end'||m==='end-plate')director.finaleT=17.5;
      else if(m==='f-orbit')director.finaleT=24;
      else if(director.finaleT<0)director.finaleT=6.5;
      if(m==='end'||m==='end-plate')el.endPlate.classList.add('show');
    } else {
      director.finaleT=-1;
      el.endPlate.classList.remove('show');
    }
    updateCruiseBtn();
    cam.snapNext=true; cam.uPhi=cam.uH=cam.lag=cam.dragT=0; cam.key='';
    if(m==='opening')cam.phi=2.45;
    const carZ=drive.pos*SEG;
    updateCar(0.016,movieTime,0,0);
    updateAtmosphere(drive.pos,movieTime);
    updateEnvironment(0.016,movieTime,carZ,0);
    updateStations(carZ,movieTime,0.016);
    if(['establish','hero','detail','pair'].includes(m)||m==='chase'){
      if(m==='chase')cruiseShot('chase',0,movieTime,0);
      else stationShot(m,idx,0.45,movieTime);
      cam.pos.copy(shotOut.p);cam.look.copy(shotOut.l);cam.fov=shotOut.fov;cam.key=m==='chase'?'chase':m+'@'+idx;
      camera.position.set(cam.pos.x,cam.pos.y,carZ+cam.pos.z);
      camera.lookAt(cam.look.x,cam.look.y,carZ+cam.look.z);
      camera.fov=cam.fov+clamp((2.21-W/H)*24,0,16);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      sky.position.copy(camera.position);
    } else {
      updateCamera(0.016,movieTime);
    }
    return this.perfStats();
  }
};
requestAnimationFrame(frame);
</script>
</body>
</html>
