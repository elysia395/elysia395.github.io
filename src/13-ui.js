/* =========================================================================
 * 13. UI · 开屏片头 / 章节字幕 / 胶片时间轴 / 鸣笛 / 纯享
 * ========================================================================= */
const el = {
  chKicker: $('chKicker'), chTitle: $('chTitle'), chapterCard: $('chapterCard'), subtitle: $('subtitle'),
  endPlate: $('endPlate'), btnReplay: $('btnReplay'),
  tlStop: $('tlStop'), tlChapter: $('tlChapter'), tlDay: $('tlDay'), tlSpeed: $('tlSpeed'), tlStars: $('tlStars'),
  tlFill: $('tlFill'), tlNodes: $('tlNodes'),
  btnCruise: $('btnCruise'), cruiseIcon: $('cruiseIcon'), cruiseLabel: $('cruiseLabel'),
  btnZen: $('btnZen'), zenRestore: $('zenRestore'), btnHonk: $('btnHonk'), btnAudio: $('btnAudio'), audioIcon: $('audioIcon'),
  toast: $('toast'), bubble: $('bubble'), openCurtain: $('openCurtain'), ocTitle: $('ocTitle'),
  shotTag: $('shotTag'), shotCam: $('shotCam'), shotLens: $('shotLens'), shotName: $('shotName'),
  manifesto: $('manifesto'), mfScroll: $('mfScroll'), mfLines: $('mfLines'), mfSign: $('mfSign'), mfCredits: $('mfCredits'),
  ecRow: $('ecRow'),mfSkip: $('mfSkip'), btnManifesto: $('btnManifesto')
};

/* 优先使用高清 320px icon.webp（缺省回退内置 ICON），并为合影册挂载星愿纪念徽章 */
if (typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS['icon.webp']) {
  const hiIcon = EXTRA_ASSETS['icon.webp'];
  if ($('openIcon')) $('openIcon').src = hiIcon;
  if ($('brandIcon')) $('brandIcon').src = hiIcon;
  if ($('favicon')) $('favicon').href = hiIcon;
}
if (typeof EXTRA_ASSETS !== 'undefined' && EXTRA_ASSETS['update-notice-star.webp']) {
  const badge = $('albumStarBadge');
  if (badge) { badge.src = EXTRA_ASSETS['update-notice-star.webp']; badge.hidden = false; }
}

/* 可单独打开的合影册，与终点三维合影墙使用同一份头像数据。 */
const ALBUM_COVER='data:image/webp;base64,{{INLINE:album-cover.b64}}';
const album=$('album');
const albumShot=new Image();
if(typeof ALBUM_COVER!=='undefined' && ALBUM_COVER) {
  albumShot.src=ALBUM_COVER;
  album.style.setProperty('--photo','url("'+ALBUM_COVER+'")');
}
const portraits=CONTRIBUTORS.map(({n,a},i)=>{
  const tile=document.createElement('figure'), portrait=new Image(), name=document.createElement('figcaption');
  portrait.alt=n;portrait.src=a;portrait.draggable=false;
  name.textContent=n;
  tile.append(portrait,name);tile.title=n+' · 点击打开全息闪卡';
  tile.tabIndex=0;tile.setAttribute('role','button');tile.setAttribute('aria-label',n+' · 打开全息闪卡');
  tile.style.setProperty('--glow',['#ffac81','#a3d9fb','#ffdb87','#ada9ff','#ffd5de'][i%5]);
  tile.addEventListener('click',()=>openHolo(tile,i));
  tile.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openHolo(tile,i);}});
  tile.addEventListener('pointerenter',()=>{$('thanks').textContent='✦  '+n+' · 点击打开全息闪卡';});
  tile.addEventListener('pointerleave',()=>{$('thanks').textContent='谢谢每一位同行者';});
  el.ecRow.append(tile);
  return portrait;
});
function openAlbum(){
  if(!drive.started || album.open)return;
  mixerVisible(false);
  releaseControls();
  if (eng) for(const g of [eng.air,eng.road,eng.motor])listen(g.gain,0,.095);
  album.showModal();
  album.querySelector('.photo-scroll').scrollTop=0;
  $('thanks').textContent='谢谢每一位同行者';
  tone(784,.45,'sine',.046);tone(1174.66,.6,'sine',.035,0,.09);
}
$('btnAlbum').addEventListener('click',openAlbum);
$('endPhoto').addEventListener('click',openAlbum);
$('closeAlbum').addEventListener('click',()=>album.close());
album.addEventListener('click',e=>{if(e.target===album)album.close()});
album.addEventListener('close',()=>{wakeUI(); if(mf.on)mfScrollTo(mf.credits?el.mfCredits:mf.sign?el.mfSign:el.mfLines.children[mf.shown]||el.manifesto.querySelector('.mf-title'));});
/* ── 全息闪卡：点击合影头像，浮层加载参考站对应贡献者的 3D 闪卡 ── */
const HOLO_BASE='https://elysia395.github.io/dsh-wallpaper-engine/cards/';
const HOLO_MISSING=new Set(['宇','github-actions[bot]','jassdingk','bochen xue']);
const holoDlg=$('holoDlg'), holoFrame=holoDlg.querySelector('.holo-frame');
let holoLast=null, holoTimer=0;
function openHolo(tile,i){
  const c=CONTRIBUTORS[i]; if(!c||holoDlg.open)return;
  const slug=String(c.n||'').toLowerCase();
  if(HOLO_MISSING.has(slug)){showToast('感谢 '+c.n+' 同行！（专属 3D 闪卡暂未收录）');return;}
  holoLast=tile||document.activeElement;
  clearTimeout(holoTimer);
  holoDlg.classList.remove('closing');
  const r=tile&&tile.getBoundingClientRect?tile.getBoundingClientRect():null;
  holoDlg.style.setProperty('--ox',r&&r.width?(((r.left+r.width/2)/innerWidth)*100).toFixed(1)+'%':'50%');
  holoDlg.style.setProperty('--oy',r&&r.height?(((r.top+r.height/2)/innerHeight)*100).toFixed(1)+'%':'50%');
  holoFrame.innerHTML='';
  const iframe=document.createElement('iframe');
  iframe.className='holo-iframe';
  iframe.title=(c.n||'贡献者')+' 的全息闪卡：拖动旋转，点击翻面';
  iframe.setAttribute('allowtransparency','true');
  iframe.src=HOLO_BASE+encodeURIComponent(slug)+'/index.html?embed=1';
  holoFrame.appendChild(iframe);
  holoDlg.showModal();
  try{holoDlg.querySelector('.holo-close').focus({preventScroll:true})}catch(_){}
}
function closeHolo(){
  if(!holoDlg.open||holoDlg.classList.contains('closing'))return;
  holoDlg.classList.add('closing');
  clearTimeout(holoTimer);
  holoTimer=setTimeout(()=>{holoDlg.classList.remove('closing');holoDlg.close()},210);
}
holoDlg.addEventListener('cancel',e=>{e.preventDefault();closeHolo()});
holoDlg.addEventListener('close',()=>{
  clearTimeout(holoTimer);holoDlg.classList.remove('closing');
  holoFrame.innerHTML='';
  if(holoLast&&holoLast.focus){try{holoLast.focus({preventScroll:true})}catch(_){}}
  holoLast=null;
});
holoDlg.addEventListener('click',e=>{if(e.target===holoDlg||e.target.classList.contains('holo-halo')||e.target.classList.contains('holo-floor'))closeHolo()});
holoDlg.querySelector('.holo-close').addEventListener('click',closeHolo);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&holoDlg.open&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();closeHolo();}},true);
window.addEventListener('message',e=>{if(e.data&&e.data.type==='holo-close')closeHolo()});
const wallRay=new THREE.Raycaster(), screenPoint=new THREE.Vector2();
function pickWallHit(e){
  if(!drive.finale || mf.on || !contribWall?.group.visible || fwShow.t<16.24)return null;
  const rect=canvas.getBoundingClientRect();
  screenPoint.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
  wallRay.setFromCamera(screenPoint,camera);
  const targets=[];
  if(Array.isArray(contribWall.avatars)&&contribWall.avatars.length)targets.push(...contribWall.avatars);
  if(contribWall.board)targets.push(contribWall.board);
  const hits=wallRay.intersectObjects(targets,true);
  return hits.length?hits[0]:null;
}
function hitsWall(e){ return !!pickWallHit(e); }
function resolveContribIdx(obj){
  for(let o=obj;o;o=o.parent){
    const ud=o.userData;
    if(!ud)continue;
    for(const k of ['contributorIdx','contribIdx','avatarIdx','index','idx']){
      if(Number.isInteger(ud[k])&&ud[k]>=0&&ud[k]<CONTRIBUTORS.length)return ud[k];
    }
  }
  return -1;
}
let wallPress=null;
canvas.addEventListener('pointerdown',e=>{wallPress=hitsWall(e)?[e.clientX,e.clientY]:null;});
canvas.addEventListener('pointerup',e=>{
  if(wallPress && Math.hypot(e.clientX-wallPress[0],e.clientY-wallPress[1])<6){
    const hit=pickWallHit(e);
    if(hit){
      const idx=resolveContribIdx(hit.object);
      if(idx>=0)openHolo(null,idx);else openAlbum();
    }
  }
  wallPress=null;
});
canvas.addEventListener('pointercancel',()=>{wallPress=null});
canvas.addEventListener('pointermove',e=>{canvas.style.cursor=hitsWall(e)?'pointer':drag?'grabbing':'grab'});
async function souvenir(){
  await Promise.allSettled([...portraits,albumShot].map(im=>im.decode()));
  const c=document.createElement('canvas');
  c.width=2520; c.height=960+Math.ceil(portraits.length/7)*192+120;
  const g=c.getContext('2d'),w=c.width,h=c.height, gold='#ffda91', ivory='#fff8eb';
  const bg=g.createLinearGradient(0,865,0,h);
  bg.addColorStop(0,'#111a34'); bg.addColorStop(.53,'#0e1730');bg.addColorStop(1,'#171226');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  const label=(text,x,y,font,color,align='left',max=w)=>{
    g.fillStyle=color;g.font=font;g.textAlign=align;g.textBaseline='middle';g.fillText(text,x,y,max);
  };
  if(albumShot.naturalWidth){
    const sh=albumShot.height,sw=albumShot.width,fh=w*sh/sw;
    g.drawImage(albumShot,0,-55,w,fh);
    const grad=g.createLinearGradient(0,0,0,840);
    grad.addColorStop(0,'#040c210a');grad.addColorStop(.57,'#080e2200');grad.addColorStop(.9,'#111a34');grad.addColorStop(1,'#111a34');
    
    const side=g.createLinearGradient(0,0,w*.54,0);
    side.addColorStop(0,'#071026fa');side.addColorStop(.58,'#071026b8');side.addColorStop(1,'#07102600');
    g.fillStyle=side;g.fillRect(0,0,w*.54,fh);
    g.fillStyle=grad;g.fillRect(0,0,w,fh+1);
    g.fillStyle=bg;g.fillRect(0,840,w,h-840);
  }
  let seed=1218;
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  for(let i=0;i<930;i++){
    const x=random()*w,y=random()*h,r=random()*1.85;
    if(y<730&&x>w*.39)continue;
    g.fillStyle=i%4===0?'#ffde9052':'#ade3ff44';
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  g.lineWidth=2;g.strokeStyle='#ffe1ad77';rr(g,34,34,w-68,h-68,16);g.stroke();
  label('DSH  WALLPAPER  ENGINE     /     ROAD  MOVIE',139,124,'700 29px Consolas,monospace',ivory);
  g.fillStyle='#ec4d4d';g.fillRect(139,185,123,8);
  label('万星同行',122,329,'bold 160px KaiTi,serif',ivory);
  label('10,000 Stars',141,482,'700 101px HandScript, cursive',gold);
  label('2026.08.16   —   2026.12.18',142,596,'500 34px Consolas,monospace','#dfecff');
  label('贡献者合影',w/2,782,'bold 54px "Microsoft YaHei",sans-serif',ivory,'center');
  g.lineWidth=2;g.strokeStyle='#edd19c93';
  for(const x of [122,w/2+226]){
    g.beginPath();g.moveTo(x,782);g.lineTo(x+w/2-348,782);g.stroke();
  }
  for(let i=0;i<portraits.length;i++){
    const x=132+(i%7+.5)*(w-264)/7,y=928+Math.floor(i/7)*192,r=62;
    const im=portraits[i],name=CONTRIBUTORS[i].n;
    g.beginPath();g.arc(x,y,r+6,0,2*Math.PI);
    g.lineWidth=2.5;g.strokeStyle=['#f2b28e','#9eddf9','#edcc88','#b1acff','#ffb6c6'][i%5];g.stroke();
    if(im.naturalWidth){
      g.save();g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.clip();
      g.drawImage(im,x-r,y-r,2*r,2*r);g.restore();
    }else label(name[0],x,y,'700 46px sans-serif',gold,'center');
    label(name,x,y+101,'600 29px "Segoe UI",sans-serif','#f0f3ff','center',290);
  }
  label('✦　谢谢每一位陪小红车走到这里的你　✦',w/2,h-88,'bold 43px KaiTi,serif',gold,'center');
  return c;
}
$('savePhoto').addEventListener('click',async()=>{
  const btn=$('savePhoto');btn.disabled=true;
  try {
    const c=await souvenir();
    const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));
    if (!blob) throw new Error('PNG');
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.download='万星同行-贡献者合影.png';a.href=url;btn.parentNode.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    shutter();
    $('thanks').textContent='已生成合影  ·  PNG';
  }catch(err){$('thanks').textContent='生成失败，请重试'}finally{btn.disabled=false}
});

/* ── 4K 纪念壁纸导出（3840×2160 PNG，含背景视觉与全员头像） ── */
async function exportWallpaper4k(){
  await Promise.allSettled([...portraits,albumShot].map(im=>im.decode()));
  const c=document.createElement('canvas');
  c.width=3840; c.height=2160;
  const g=c.getContext('2d'), w=c.width, h=c.height, gold='#ffdc8e', ivory='#fff9ef';
  const base=g.createLinearGradient(0,0,0,h);
  base.addColorStop(0,'#050814'); base.addColorStop(0.55,'#0a1126'); base.addColorStop(1,'#060916');
  g.fillStyle=base; g.fillRect(0,0,w,h);
  if(albumShot.naturalWidth){
    const ar=albumShot.naturalWidth/albumShot.naturalHeight, tr=w/h;
    let dw=w, dh=h, dx=0, dy=0;
    if(ar>tr){dw=h*ar;dx=(w-dw)/2;}else{dh=w/ar;dy=(h-dh)/2-h*0.04;}
    g.drawImage(albumShot,dx,dy,dw,dh);
  }
  const vig=g.createLinearGradient(0,0,0,h);
  vig.addColorStop(0,'rgba(4,7,18,0.68)'); vig.addColorStop(0.28,'rgba(4,7,18,0.22)');
  vig.addColorStop(0.58,'rgba(5,9,22,0.52)'); vig.addColorStop(0.76,'rgba(5,8,20,0.92)'); vig.addColorStop(1,'rgba(4,6,16,0.98)');
  g.fillStyle=vig; g.fillRect(0,0,w,h);
  const sideVig=g.createLinearGradient(0,0,w,0);
  sideVig.addColorStop(0,'rgba(3,5,14,0.62)'); sideVig.addColorStop(0.32,'rgba(3,5,14,0.08)'); sideVig.addColorStop(0.68,'rgba(3,5,14,0.08)'); sideVig.addColorStop(1,'rgba(3,5,14,0.62)');
  g.fillStyle=sideVig; g.fillRect(0,0,w,h);
  g.lineWidth=3; g.strokeStyle='rgba(255,220,142,0.42)'; rr(g,56,56,w-112,h-112,24); g.stroke();
  g.lineWidth=1; g.strokeStyle='rgba(255,255,255,0.14)'; rr(g,72,72,w-144,h-144,18); g.stroke();
  g.textAlign='center'; g.textBaseline='middle';
  g.fillStyle=gold; g.font='700 32px Consolas,monospace';
  g.fillText('DSH WALLPAPER ENGINE   ·   10,000 ★ ROAD MOVIE',w/2,168);
  g.fillStyle=ivory; g.font='bold 156px KaiTi,serif';
  g.fillText('万星之路',w/2,312);
  g.fillStyle=gold; g.font='700 94px HandScript,cursive';
  g.fillText('10,000 Stars',w/2,448);
  g.fillStyle='rgba(232,242,255,0.92)'; g.font='600 32px Consolas,monospace';
  g.fillText('2026.08.16 — 2026.12.18   ·   124 DAYS   ·   2,392 COMMITS   ·   '+CONTRIBUTORS.length+' CONTRIBUTORS',w/2,538);
  const n=portraits.length, cols=Math.ceil(n/2), rows=Math.ceil(n/cols);
  const gridW=w-300, stepX=gridW/cols, topY=1596, stepY=176, rad=46;
  const ringPal=['#f2b28e','#9eddf9','#edcc88','#b1acff','#ffb6c6'];
  for(let i=0;i<n;i++){
    const r=Math.floor(i/cols), col=i%cols, rowCnt=Math.min(cols,n-r*cols);
    const startX=(w-rowCnt*stepX)/2+stepX/2, cx=startX+col*stepX, cy=topY+r*stepY;
    g.beginPath(); g.arc(cx,cy,rad+5,0,Math.PI*2);
    g.lineWidth=3; g.strokeStyle=ringPal[i%ringPal.length]; g.stroke();
    const im=portraits[i], nm=CONTRIBUTORS[i].n;
    if(im.naturalWidth){
      g.save(); g.beginPath(); g.arc(cx,cy,rad,0,Math.PI*2); g.clip();
      g.drawImage(im,cx-rad,cy-rad,rad*2,rad*2); g.restore();
    }else{g.fillStyle='#1a2548';g.beginPath();g.arc(cx,cy,rad,0,Math.PI*2);g.fill();g.fillStyle=gold;g.font='700 32px sans-serif';g.fillText(String(nm||'?')[0],cx,cy+2);}
    g.fillStyle='rgba(232,238,252,0.88)'; g.font='500 18px "Segoe UI","Microsoft YaHei",sans-serif';
    g.fillText(String(nm||''),cx,cy+rad+28,stepX-14);
  }
  g.fillStyle='rgba(218,228,248,0.72)'; g.font='500 24px "Microsoft YaHei",sans-serif';
  g.fillText('鸣谢与声明：致敬 dsh-wallpaper-engine 全部 '+CONTRIBUTORS.length+' 位贡献者  ·  模型娘二创原设计 ZipZipPipe  ·  Three.js r160 (MIT)',w/2,2022);
  return c;
}
const wpBtn=$('saveWallpaper4k');
if(wpBtn)wpBtn.addEventListener('click',async()=>{
  wpBtn.disabled=true;
  try{
    const c=await exportWallpaper4k();
    const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));
    if(!blob)throw new Error('PNG');
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.download='we-10k-wallpaper-4k.png'; a.href=url;
    wpBtn.parentNode.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    shutter(); $('thanks').textContent='已导出 4K 壁纸  ·  3840×2160 PNG';
  }catch(err){$('thanks').textContent='壁纸导出失败，请重试'}finally{wpBtn.disabled=false}
});

/* ── 2.39:1 电影宽银幕 ↔ 无黑边全屏切换 ── */
function syncAspectUI(){
  const mode=typeof getCinemaAspectMode==='function'?getCinemaAspectMode():'2.39';
  const bc=$('aspectCine'), bf=$('aspectFull');
  if(bc)bc.setAttribute('aria-pressed',String(mode!=='full'));
  if(bf)bf.setAttribute('aria-pressed',String(mode==='full'));
}
for(const [id,mode] of [['aspectCine','2.39'],['aspectFull','full']]){
  const b=$(id);
  if(b)b.addEventListener('click',()=>{if(typeof setCinemaAspectMode==='function')setCinemaAspectMode(mode);syncAspectUI();});
}
syncAspectUI();

/* ── 竖屏移动端轻量提示（可关闭） ── */
let mobileHintDismissed=false;
function syncMobileHint(){
  const elH=$('mobileHint'); if(!elH)return;
  const portraitMobile=innerWidth<680 && innerWidth/Math.max(1,innerHeight)<0.85;
  elH.hidden=mobileHintDismissed||!portraitMobile;
}
if($('mobileHintClose'))$('mobileHintClose').addEventListener('click',()=>{mobileHintDismissed=true;syncMobileHint();});
window.addEventListener('resize',syncMobileHint,{passive:true});
syncMobileHint();
/* ── 开屏：手书标题逐字落墨 ── */
const TITLE_STR = 'dsh-wallpaper-engine';
el.ocTitle.innerHTML = [...TITLE_STR].map((ch, i) => {
  const r = (((i * 7) % 9) - 4.2).toFixed(1);
  const y = ((((i * 5) % 7) - 3) * 0.012).toFixed(3);
  return `<span class="ch" style="--i:${i};--r:${r}deg;--y:${y}em">${ch}</span>`;
}).join('');

let openingManual=false;
let opening = true, openingLeft = false, openingTimer = 0, openingStarted = false;
function leaveOpening(skipped) {
  if (openingLeft) return;
  openingLeft = true;
  unlockAudio();
  clearTimeout(openingTimer);
  el.openCurtain.classList.add('leave');
  cinema.classList.remove('veil');
  setTimeout(() => {
    el.openCurtain.classList.add('gone');
  }, 1350);
  setTimeout(() => {
    if(!drive.started)begin(!openingManual);
  }, skipped ? 160 : 560);
}

/* ── 胶片时间轴 ── */
el.tlNodes.innerHTML = STATIONS.map((s, i) =>
  `<button class="tl-node${s.isFinale ? ' finale' : ''}" data-i="${i}" title="${s.shortName} · ${s.ver}"><span class="tl-dot"></span><span class="tl-label">${s.shortVer}</span></button>`
).join('');
el.tlNodes.addEventListener('click', e => {
  const n = e.target.closest('.tl-node');
  if (n) goTo(+n.dataset.i);
});
function aimAtNode(e){
  const n=e.target.closest('.tl-node');
  if(!n)return;
  const st=STATIONS[+n.dataset.i];
  $('aimStation').textContent=st.shortName+' · '+st.ver;
  cinema.classList.add('seeking');
}
for(const evt of ['pointerover','focusin'])el.tlNodes.addEventListener(evt,aimAtNode);
for(const evt of ['pointerleave','focusout','click'])el.tlNodes.addEventListener(evt,()=>cinema.classList.remove('seeking'));

let chapterTimer = 0, subTimer = 0, endTimer = -1, lastChapterIdx = -1;
function showChapter(i) {
  const s = STATIONS[i];
  if(lastChapterIdx===i)return;
  lastChapterIdx=i;
  if(s.isFinale)return;
  el.chKicker.textContent = `STOP ${pad2(i + 1)} · DAY ${pad2(s.day)} · ${s.date} · ${s.ver}`;
  el.chTitle.textContent = s.title;
  el.chapterCard.style.setProperty('--ch-accent', s.accent);
  el.chapterCard.classList.add('show');

  chapterTimer=cinema.classList.contains('bars')?5600:2070;


  el.subtitle.classList.remove('show');
  el.subtitle.textContent = `「${s.quote}」`;
  subTimer=cinema.classList.contains('bars')?460:1590;
}
function setActive(i) {
  if(activeIdx!==i){
    lastChapterIdx=-1;chapterTimer=subTimer=0;el.chapterCard.classList.remove('show');el.subtitle.classList.remove('show');
  }
  activeIdx = i;
  const s = STATIONS[i];
  el.tlNodes.querySelectorAll('.tl-node').forEach((n, k) => {
    n.classList.toggle('active', k === i);
    n.classList.toggle('passed', k < i);
  });
  el.tlStop.textContent = `STOP ${pad2(i + 1)} / ${STATIONS.length}`;
  el.tlChapter.textContent = s.chapter;

  clearDanmaku();
  dmState.queue = s.danmaku.slice();
  dmState.timer = 0.55;
  dmState.side = i % 2 === 0 ? -1 : 1;
  dmState.ambTimer = 1.4;

  if (!s.isFinale) {
    cinema.classList.remove('finale','credits');
    endTimer = -1;
    el.endPlate.classList.remove('show');
    if (mf.on) endManifesto(false, true);
    director.finaleT = -1;
  }
}

function updateCruiseBtn() {
  el.btnCruise.classList.toggle('active', drive.cruise);
  el.cruiseIcon.textContent = drive.cruise ? '⏸' : '▶';
  el.cruiseLabel.textContent = drive.cruise ? '巡航中' : '自动巡航';
}
function toggleZen() {
  zen = !zen;
  if(zen){mixerVisible(false);if(mf.on)endManifesto(true);}
  $('hudTop').inert=$('timeline').inert=zen;
  clearDanmaku();
  cinema.classList.toggle('zen', zen);
  el.btnZen.classList.toggle('active', zen);
  wakeUI();
}
function begin(cruise) {
  if (drive.started) return;
  drive.started = true;
  opening = false;
  unlockAudio(); ignition();
  // 在虚化转场中切到车后方的全新构图，再由镜头缓缓落位
  cam.uPhi = 0; cam.uH = 0; cam.lag = 0; cam.dragT = 0; cam.snapNext = true;
  director.finaleT = -1; director.stationIdx = -1;
  cinema.classList.remove('pre');
  setActive(activeIdx);
  if (cruise) toggleCruise(true);
  wakeUI();
  if(!cruise){takeControl();refreshInput();showDriveCoach()}
  drawPrefs();
}

let toastTimer = 0, bubbleTimer = 0;
function showToast(text) { el.toast.textContent = text; el.toast.classList.add('show'); toastTimer = 3.8; }
function showBubble(text) { el.bubble.textContent = text; el.bubble.classList.add('show'); bubbleTimer = 2.8; }
function honk(custom) {
  if (!drive.started) return;
  honkFlash = 1;
  showBubble(custom || HONK_QUOTES[honkCount++ % HONK_QUOTES.length]);
  honkSound();
  const carZ = drive.pos * SEG;
  for (let i = 0; i < 56; i++) {
    const a = i / 56 * Math.PI * 2;
    spawn(CAR_X + Math.cos(a) * 1.2, 0.2, carZ + Math.sin(a) * 1.2, Math.cos(a) * 10, 0.4, Math.sin(a) * 10, 0.75, 0.34, 3.2, 2.5, 0.7, 0, 2.2, 0.8);
  }
  if (drive.finale || Math.random() < 0.4) {
    fwBoom(.62,.075);
    const side=Math.random()<.5?1:-1;
    fwBurst(side*(drive.finale?88:28), drive.finale?52:16, carZ+(drive.finale?115:66),FW_COLORS[Math.floor(Math.random()*FW_COLORS.length)],'chrys',drive.finale?1.9:1.1);
  }
}

const _hud = { day: -1, kmh: -1, stars: -1, fill: -1 };
function updateHUD(dt) {
  updateDash(dt);
  const p = clamp(drive.pos, 0, MAX_POS);
  const i0 = Math.min(MAX_POS, Math.floor(p)), i1 = Math.min(MAX_POS, i0 + 1);
  const day = Math.round(lerp(STATIONS[i0].day, STATIONS[i1].day, p - i0));
  if (day !== _hud.day) { _hud.day = day; el.tlDay.textContent = `DAY ${String(day).padStart(3, '0')}`; }
  const kmh = Math.round(Math.abs(drive.vel) * SEG * 3.6);
  if (kmh !== _hud.kmh) { _hud.kmh = kmh; el.tlSpeed.textContent = `${kmh} KM/H`; }
  const prog = p / MAX_POS;
  const stars = prog >= 0.999 ? 10000 : Math.max(1, Math.round(Math.pow(prog, 1.55) * 9999) + 1);
  if (stars !== _hud.stars) { _hud.stars = stars; el.tlStars.textContent = `★ ${stars.toLocaleString('en-US')}`; }
  const fill = Math.round(prog * 1000) / 10;
  if (fill !== _hud.fill) { _hud.fill = fill; el.tlFill.style.width = `${fill}%`; }
  if (toastTimer > 0 && (toastTimer -= dt) <= 0) el.toast.classList.remove('show');
  if (bubbleTimer > 0) {
    bubbleTimer -= dt;
    _v3.set(CAR_X, 1.66, drive.pos * SEG + 0.1).project(camera);
    el.bubble.style.transform = `translate(-50%, -100%) translate(${((_v3.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-_v3.y * 0.5 + 0.5) * H - 12).toFixed(1)}px)`;
    if (bubbleTimer <= 0) el.bubble.classList.remove('show');
  }
  if(chapterTimer>0 && (chapterTimer-=dt*1000)<=0)el.chapterCard.classList.remove('show');
  if(subTimer>0 && (subTimer-=dt*1000)<=0 && Math.abs(drive.vel)<.08 && !drive.finale)el.subtitle.classList.add('show');
  if(chapterTimer>0&&Math.abs(drive.vel)>.075){
    chapterTimer=subTimer=0;el.chapterCard.classList.remove('show');
  }
  const lineup=drive.finale && fwShow.t>15.85 && !mf.on;
  el.endPlate.inert=zen || mf.on || !el.endPlate.classList.contains('show');
  el.mfSkip.inert=zen||!mf.on;
  const credit=$('creditLine');
  let label='';
  if(drive.finale&&!mf.on){
    const tt=fwShow.t, st=STATIONS[MAX_POS];
    if(tt>.42 && tt<3.14) label=st.title;
    if(tt>16.42&&tt<22.32) {
      const sentences=st.quote.match(/[^。！？]+[。！？]?/g);
      label=(!cinema.classList.contains('bars') && sentences?.length>1) ? sentences[tt<19.55?0:1]:st.quote;
    }
    if(tt>22.4 && el.endPlate.classList.contains('show')) {
      const index=Math.floor((tt-22.4)/5.1)%(st.danmaku.length+1);
      label=index?st.danmaku[index-1][1].replace(/\[\[|\]\]/g,''):'感谢收看 · 下一万颗星的公路，就在前方';
    }
  }
  if(credit.textContent!==label) credit.textContent=label;
  credit.classList.toggle('show',Boolean(label));
  cinema.classList.toggle('lineup',lineup);
  if (endTimer >= 0) {
    endTimer -= dt;
    if (endTimer <= 0) {
      endTimer = -1;
      if (drive.started && drive.finale) {if(!zen)startManifesto();else el.endPlate.classList.add('show');}
    }
  }
  if (Math.abs(drive.vel) > .09 && el.subtitle.classList.contains('show')) el.subtitle.classList.remove('show');
}

/* ── 结尾宣言 · 万星宣言：逐行落墨、镜头抬向星河、致谢同行者 ── */
const MANIFESTO = [
  '我们相信，桌面不只是工具栏与窗口——它是每天醒来，第一眼看见的风景。',
  '我们相信，从 [[13 个文件]] 出发的小项目，也配拥有一条通往星海的公路。',
  '我们相信，快不是炫耀：从 [[4.7 秒到 0.12 秒]]，是对每一次等待的温柔。',
  '我们相信，亲手删掉 [[一万行]] 旧代码的勇气，和写下它们一样珍贵。',
  '我们相信，[[153 道守卫]] 守护的不只是代码，更是每一位主人的信任。',
  '我们相信，[[46 位同行者]]、[[2392 次提交]]、凌晨里的 [[395 次]] 敲击，都值得被郑重记住。',
  { oath: true, text: '一万颗星不是终点——是我们向下一段旅程，立下的约定。' },
  { oath: true, text: '把喜欢的壁纸，带进每一次对话。小红车，继续出发喵 ฅ' }
];
const CREDITS = ['YV3507', 'oneincase', 'elysia395', 'Fish-under-sea', 'Rekk0', '0-007pro', 'Bochen Xue'];
const MANIFESTO_DELAY = 22.4;          // 到站后先给摇臂 / 大全景 / 弹幕留时间
const MF_INTRO = 1.8, MF_GAP = 3.4;
const MF_SIGN_AT = MF_INTRO + MANIFESTO.length * MF_GAP + 0.6;
const MF_CREDITS_AT = MF_SIGN_AT + 2.4;
const MF_TOTAL = MF_CREDITS_AT + CREDITS.length * 0.32 + 5.6;
const MF_CHORDS = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]];
const mf = { on: false, t: 0, shown: -1, sign: false, credits: 0, built: false };
function buildManifesto() {
  if (mf.built) return;
  mf.built = true;
  el.mfLines.innerHTML = MANIFESTO.map(l => {
    const o = typeof l === 'string' ? { text: l } : l;
    return `<div class="mf-line${o.oath ? ' oath' : ''}">${fmtDm(o.text, '#ffd859')}</div>`;
  }).join('');
  el.mfCredits.innerHTML = CREDITS.map(n => `<span>${n}</span>`).join('') + '<span class="all">以及全部 46 位贡献者 · 和每一位点亮星星的你</span>';
}
function mfScrollTo(node) {
  if (!node) return;
  const y = node.offsetTop + node.offsetHeight / 2;
  el.mfScroll.style.transform = `translateY(${(-y).toFixed(1)}px)`;
}
function startManifesto(restart) {
  buildManifesto();
  if (mf.on && !restart) return;
  mf.on = true; mf.t = 0; mf.shown = -1; mf.sign = false; mf.credits = 0;
  endTimer = -1;
  el.mfLines.querySelectorAll('.mf-line').forEach(n => n.classList.remove('on', 'cur', 'past'));
  el.mfSign.classList.remove('on');
  el.mfCredits.querySelectorAll('span').forEach(n => n.classList.remove('on'));
  el.endPlate.classList.remove('show'); el.subtitle.classList.remove('show'); el.chapterCard.classList.remove('show');
  clearDanmaku(); dmState.queue.length = 0;
  cinema.classList.add('manifesto');
  el.manifesto.classList.add('show');
  el.mfScroll.style.transition = 'none';
  mfScrollTo(el.manifesto.querySelector('.mf-title'));
  void el.mfScroll.offsetHeight;
  el.mfScroll.style.transition = '';
  if (drive.cruise) toggleCruise(false);
  mixerVisible(false);duckMusic(.7,1.6);
}
function endManifesto(skipped, silent) {
  if (!mf.on) return;
  mf.on = false;
  cinema.classList.remove('manifesto');
  el.manifesto.classList.remove('show');
  if (!silent && drive.started) { el.endPlate.classList.add('show'); wakeUI(); }
}
function updateManifesto(dt) {
  if (!mf.on) return;
  mf.t += dt;
  const lines = el.mfLines.children;
  const want = Math.min(lines.length - 1, Math.floor((mf.t - MF_INTRO) / MF_GAP));
  while (mf.shown < want) {
    mf.shown++;
    for (let i = 0; i < lines.length; i++) {
      lines[i].classList.toggle('on', i <= mf.shown);
      lines[i].classList.toggle('cur', i === mf.shown);
      lines[i].classList.toggle('past', i < mf.shown);
    }
    lines[mf.shown].style.setProperty('--mf-accent', STATIONS[Math.min(MAX_POS, mf.shown + 4)].accent);
    mfScrollTo(lines[mf.shown]);
    MF_CHORDS[mf.shown % MF_CHORDS.length].forEach((f, k) => tone(f, 3.0, 'sine', 0.016, 0, k * 0.06));
    if (mf.shown===lines.length-1) {
      for(let i=0;i<3;i++) fwBurst(CAR_X+(i-1)*48,44+i*5,drive.pos*SEG+79,FW_COLORS[i],'chrys',1.42);
      fwBoom(.84);
    }
  }
  if (!mf.sign && mf.t > MF_SIGN_AT) {
    mf.sign = true;
    lines[lines.length - 1].classList.remove('cur');
    el.mfSign.classList.add('on');
    mfScrollTo(el.mfSign);
    tone(523.25, 1.6, 'triangle', 0.03); tone(783.99, 1.8, 'sine', 0.025, 0, 0.12);
  }
  if (mf.t > MF_CREDITS_AT) {
    const spans = el.mfCredits.children;
    const n = Math.min(spans.length, Math.floor((mf.t - MF_CREDITS_AT) / 0.32) + 1);
    if (n > mf.credits) {
      for (let i = mf.credits; i < n; i++) spans[i].classList.add('on');
      if (mf.credits === 0) mfScrollTo(el.mfCredits);
      mf.credits = n;
    }
  }
  if (mf.t > MF_TOTAL) endManifesto(false);
}

/* ── 交互：按钮 / 键盘 / 滚轮 / 拖拽 / 空闲淡出 ── */
let idleTimer = 0;
function wakeUI() {
  cinema.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if(drive.started) cinema.classList.add('idle'); }, zen?2300:5500);
}
el.openCurtain.addEventListener('pointerdown',e=>{
  if(!openingLeft){openingManual=!!e.target.closest('#manualStart');leaveOpening(true)}
});
el.btnCruise.addEventListener('click', () => { if (!drive.started) return; toggleCruise(); });
el.btnZen.addEventListener('click', toggleZen);
el.zenRestore.addEventListener('click', toggleZen);
el.btnHonk.addEventListener('click',quickHonk);
el.btnAudio.addEventListener('click', toggleAudio);
el.btnCruise.title='自动巡航 (Space) · 方向键或滚轮驾驶 · 拖拽环视 · 重播 (R)';
el.btnHonk.setAttribute('aria-label','鸣笛');
el.btnZen.setAttribute('aria-label','纯享画面');
function mixerVisible(show) {
  $('mixer').hidden=!show;
  if(show) wakeUI();
  $('btnMix').setAttribute('aria-expanded',String(show));
  cinema.classList.toggle('mixing',show);
  if (!show) wakeUI();
}
$('btnMix').addEventListener('click',()=>mixerVisible($('mixer').hidden));
document.addEventListener('pointerdown',e=>{
  if(!$('mixer').hidden&&!e.target.closest('.audio-group'))mixerVisible(false);
});
document.addEventListener('focusin',e=>{
  if(!$('mixer').hidden&&!e.target.closest('.audio-group'))mixerVisible(false);
});

el.btnReplay.addEventListener('click', () => { restartJourney(); if (!drive.cruise) toggleCruise(true); });
el.btnManifesto.addEventListener('click', () => startManifesto(true));
el.mfSkip.addEventListener('click', e => { e.stopPropagation(); endManifesto(true); });

/* 键盘、触屏、滚轮及标准手柄共用输入，失焦、切换标签和开合影时立即释放按键。 */
let drag=null,nextHonk=0,lastWheel=0,scrollSign=0,scrollDebt=0,tapStamp=0;
const pinches=new Map(),isTouch=matchMedia('(pointer:coarse), (any-pointer:coarse)');
let lastDistance=0,lastPointer='mouse',padPress=[];
const keysRace={KeyW:'fwd',ArrowUp:'fwd',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
const keysLegacy={KeyD:'fwd',ArrowRight:'fwd',KeyW:'fwd',ArrowUp:'fwd',KeyA:'back',ArrowLeft:'back',KeyS:'back',ArrowDown:'back'};
function actionFor(code) {
  const keyset=settings.layout==='race'?keysRace:keysLegacy;
  return keyset[code]||({KeyQ:'left',KeyE:'right',KeyX:'brake',ShiftLeft:'sprint',ShiftRight:'sprint'})[code];
}
function changeView(value){
  if(zen&&drive.finale)return;
  settings.view=value;saveDriving();clearOrbit(true);pilot.viewReturn=.4;
  if(!drive.finale&&drive.started){
    if(!pilot.hand)takeControl();
    cam.snapNext=true;
  }
  drawPrefs();
}
function quickHonk(){
  const t=performance.now();
  if(t>nextHonk){honk();nextHonk=t+340}
}
function pressPedal(k,fromFinger=false){
  if(input[k])return;
  if(k==='fwd'||k==='back'){
    pilot.reverse=0;
    if(k==='fwd'){pilot.tapBack=0;pilot.tapFwd=fromFinger?.119:.105;}
    else{pilot.tapFwd=0;pilot.tapBack=fromFinger?.106:.084;}
  }else if(k==='brake'){pilot.tapFwd=pilot.tapBack=0;pilot.tapBrake=.095}
}
function beginManual(){
  releaseControls();takeControl();
  if(!drive.finale)showDriveCoach();
}
function showDriveCoach(){
  if(!drive.started||zen||drive.finale||!pilot.hand)return;
  const type=isTouch.matches||lastPointer==='touch';
  if(!type&&pilot.manualFor<.31) {
    showToast(settings.layout==='race'?'W 加速　S 刹车 / 倒车　A D 变道　C 视角':'→ 前进　← 制动 / 倒车　Q E 变道　C 视角');
    toastTimer=2.55;
  }
}
function applyKey(code){
  const a=actionFor(code);
  if(!a||keysHeld.has(code))return;
  keysHeld.set(code,a);
  pressPedal(a);
  refreshInput();
}
function pauseControls(){
  if(pilot.hand)pilot.forceBrake=true;
  releaseControls();pilot.requireNeutral=true;clearOrbit();
}
window.addEventListener('keydown', e=>{
  if(graphicsPaused||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
  if(album.open){if(!e.repeat&&e.code==='KeyM')toggleAudio();return}
  const code=e.code,k=actionFor(code);
  wakeUI();
  if(code==='Escape'&&!$('mixer').hidden){e.preventDefault();mixerVisible(false);$('btnMix').focus({preventScroll:true});return}
  if(e.target.matches('input')&&!e.target.closest('[hidden]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(code))return;
  if(code==='Space'&&e.target.matches('button:focus-visible')&&e.target.closest('#mixer,#album'))return;
  if(!drive.started){
    if(e.repeat||['Tab','ShiftLeft','ShiftRight','AltLeft','AltRight','ControlLeft','ControlRight','CapsLock'].includes(code))return;
    if(opening&&!openingLeft){
      if(code==='KeyM'){
        if(!audioOn)toggleAudio();else{audioOn=false;mix.muted=true;applyMix();remember()}
      }
      if(e.target.id==='manualStart'&&['Space','Enter'].includes(code))openingManual=true;
      if(k)openingManual=true;
      if(code==='Space'||k)e.preventDefault();
      leaveOpening(true);
    }
    if(k&&k!=='sprint'){openingManual=true;keysHeld.set(code,k);pressPedal(k)}
    return;
  }
  if(k){
    if(k!=='sprint')e.preventDefault();
    if(e.repeat)return;
    if(!$('mixer').hidden)mixerVisible(false);
    if((mf.on||drive.finale)&&k!=='back')return;
    applyKey(code);return;
  }
  if(code==='Space')e.preventDefault();
  if(e.repeat)return;
  if(code==='KeyP')openAlbum();
  else if(code==='KeyV')toggleZen();
  else if(code==='KeyM')toggleAudio();
  else if(code==='KeyR'){restartJourney();toggleCruise(true)}
  else if(code==='KeyH'&&!mf.on)quickHonk();
  else if(code==='KeyC'&&!drive.finale)changeView((settings.view+1)%3);
  else if(code==='KeyF'&&!mf.on){clearOrbit();cam.dragT=0}
  else if(code==='Space'){if(mf.on)endManifesto(true);else toggleCruise()}
  else if(code==='Escape'){
    if(mf.on)endManifesto(true);
    else if(zen)toggleZen();
    else clearOrbit();
  }
});
window.addEventListener('keyup',e=>{
  if(keysHeld.delete(e.code))refreshInput();
});
window.addEventListener('wheel',e=>{
  if(graphicsPaused||!drive.started||opening||album.open||e.ctrlKey||e.metaKey||e.target.closest?.('#mixer'))return;
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.2||e.deltaY===0)return;
  e.preventDefault();
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?130:1);
  const s=Math.sign(dy),now=performance.now();
  if(mf.on||drive.finale&&s>0)return;
  if(input.back||input.fwd||input.brake)return;
  if(now-lastWheel>265||s!==scrollSign){
    scrollDebt=0;pilot.wheelBrake=drive.vel*s<-.0005;
  }
  lastWheel=now;scrollSign=s;
  const delta=Math.min(Math.abs(dy),122);
  const brake=pilot.wheelBrake;
  const gain=(brake?.126:.086)/(1+Math.max(0,scrollDebt-180)/540);
  scrollDebt=Math.min(820,scrollDebt+delta);
  takeControl();
  if(Math.sign(pilot.scroll)!==s)pilot.scroll=0;
  const amount=pilot.scroll+s*delta*gain;
  pilot.scroll=clamp(amount,brake?-39:-15,brake?39:28);
  wakeUI();
},{passive:false});
function touchSpan(){
  const [a,b]=pinches.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
}
canvas.addEventListener('pointerdown',e=>{
  if(!drive.started||album.open||mf.on||e.button>0)return;
  lastPointer=e.pointerType;
  pinches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinches.size>1){
    lastDistance=touchSpan();drag=null;wallPress=null;
  }else{
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0,at:performance.now()};
    pilot.panV=pilot.liftV=0;
    pilot.targetPhi=cam.uPhi;pilot.targetH=cam.uH;
  }
  canvas.setPointerCapture(e.pointerId);wakeUI()
});
canvas.addEventListener('pointermove',e=>{
  if(!pinches.has(e.pointerId))return;
  pinches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinches.size>1){
    const d=touchSpan();
    if(lastDistance>6&&d>5)pilot.zoomTo=clamp(pilot.zoomTo-Math.log(d/lastDistance)*35,-13,12);
    lastDistance=d;cam.dragT=2.3;return
  }
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.dist+=Math.hypot(dx,dy);
  if(drag.dist<3)return;
  const now=performance.now(),elapsed=Math.max(8,Math.min(72,now-drag.at));
  const vx=dx*clamp(5.2/W,.003,.011),vy=dy*clamp(5.6/H,.006,.022);
  pilot.targetPhi=clamp(pilot.targetPhi-vx,-2.68,2.68);
  pilot.targetH=clamp(pilot.targetH+vy,-1.32,4.45);
  pilot.panV=lerp(pilot.panV,clamp(-vx*1000/elapsed,-2.7,2.7),.53);
  pilot.liftV=lerp(pilot.liftV,clamp(vy*1000/elapsed,-2.9,2.9),.53);
  drag.x=e.clientX;drag.y=e.clientY;drag.at=now;cam.dragT=2.2;
});
function releaseOrbit(e){
  const p=pinches.get(e.pointerId);
  if(!p)return;
  pinches.delete(e.pointerId);
  if(drag&&drag.id===e.pointerId){
    const now=performance.now();
    if(e.type!=='pointerup'||now-drag.at>73||restrained)pilot.panV=pilot.liftV=0;
    if(e.type==='pointerup'&&drag.dist<4&&!hitsWall(e)){
      if(now-tapStamp<314)clearOrbit();
      tapStamp=now;
    }
    drag=null;
  }
  if(pinches.size<2)lastDistance=0;
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,releaseOrbit);
function updateOrbit(dt,sp,key){
  const held=!!drag||pinches.size>0;
  if(held)cam.dragT=1.62;
  else{
    cam.dragT=Math.max(0,cam.dragT-dt);
    const inertia=(1-Math.exp(-dt*9))/9;
    pilot.targetPhi=clamp(pilot.targetPhi+pilot.panV*inertia,-2.68,2.68);
    pilot.targetH=clamp(pilot.targetH+pilot.liftV*inertia,-1.32,4.45);
    pilot.panV*=Math.exp(-dt*9);pilot.liftV*=Math.exp(-dt*9);
  }
  if((!held&&cam.dragT<=0&&(sp>.8||drive.cruise||drive.finale))||key==='f-wide'&&!held&&cam.keyT<.35){
    pilot.targetPhi=pilot.targetH=pilot.zoomTo=0;
  }
  const speed=held?33:cam.dragT>0?18:freeDrive()?5.7:4.6;
  cam.uPhi=damp(cam.uPhi,pilot.targetPhi,speed,dt);
  cam.uH=damp(cam.uH,pilot.targetH,speed,dt);
  pilot.zoom=damp(pilot.zoom,pilot.zoomTo,held?21:4.2,dt);
}
for(const button of document.querySelectorAll('[data-pedal]')){
  button.addEventListener('pointerdown',e=>{
    if(!drive.started||album.open||mf.on||e.button!==0)return;
    e.preventDefault();wakeUI();
    lastPointer=e.pointerType;
    const key=button.dataset.pedal;
    button.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,key);pressPedal(key,true);
    button.classList.add('down');refreshInput();
  });
  const release=e=>{
    if(fingers.delete(e.pointerId)){
      button.classList.toggle('down',[...fingers.values()].includes(button.dataset.pedal));refreshInput();
    }
  };
  for(const ev of ['pointercancel','pointerup','lostpointercapture'])button.addEventListener(ev,release);
  button.addEventListener('contextmenu',e=>e.preventDefault());
}
function pollPad(){
  if(!navigator.getGamepads||document.hidden||album.open||!drive.started)return;
  let pad;
  try{pad=Array.from(navigator.getGamepads()).find(g=>g&&g.connected&&g.mapping==='standard')}catch{return}
  if(!pad){if(pilot.pad){pilot.pad=null;refreshInput()}padPress=[];pilot.requireNeutral=false;return}
  const btn=i=>pad.buttons[i]?.value||0;
  const tap=i=>btn(i)>.49&&!padPress[i];
  const raw=clamp(pad.axes[0]||0,-1,1);
  const analog=Math.abs(raw)<.215?0:Math.sign(raw)*clamp((Math.abs(raw)-.215)/.785,0,1);
  const st=analog>0?Math.max(analog,btn(15)):analog<0?-Math.max(-analog,btn(14)):btn(15)-btn(14);
  const norm=x=>x<.072?0:Math.min(1,(x-.072)/.928);
  const data={fwd:norm(btn(7)),back:norm(btn(6)),brake:btn(1),sprint:btn(0),left:Math.max(0,-st),right:Math.max(0,st)};
  if(pilot.requireNeutral){
    padPress=pad.buttons.map(b=>b.value>.49);
    if(!Object.values(data).some(v=>v>.005)&&!padPress.some(Boolean))pilot.requireNeutral=false;
    return;
  }
  if(tap(9)){
    toggleCruise();pilot.requireNeutral=true;padPress=pad.buttons.map(b=>b.value>.49);return;
  }
  if(tap(3)&&!drive.finale)changeView((settings.view+1)%3);
  if(tap(2)&&!mf.on)quickHonk();
  if(tap(8))toggleZen();
  const prev=pilot.pad;
  padPress=pad.buttons.map(b=>b.value>.49);
  if(!prev||Object.keys(data).some(k=>Math.abs(prev[k]-data[k])>.004)){
    pilot.pad=data;
    if((!mf.on&&!drive.finale)||data.back)refreshInput();
  }
}
/* 仅手动驾驶时显示的驾驶仪表。巡航的分镜与标题不占用仪表空间。 */
const speedNo=$('speedNo'), gearNo=$('gearNo'),revs=$('revs').firstElementChild, laneBar=$('lanes'), marks=laneBar.querySelectorAll('i');
const speedTag=$('pedalState'),drivePanel=$('drivePrefs'),volumePanel=$('soundPrefs'),turnControl=$('steerGain');
let dashboardState='',hintTimer=0;
function driveMenu(steering=false){
  drivePanel.hidden=!steering;volumePanel.hidden=steering;
  $('photoTab').setAttribute('aria-pressed',String(!steering));
  $('roadTab').setAttribute('aria-pressed',String(steering));
  $('mixer').scrollTop=0;
}
function drawPrefs(){
  const legacy=settings.layout==='legacy';
  $('gasGuide').textContent=legacy?'→ · D / ← · A':'↑ · W / ↓ · S';
  $('steerGuide').textContent=legacy?'Q / E':'← · A / → · D';
  $('raceKeys').setAttribute('aria-pressed',String(!legacy));
  $('classicKeys').setAttribute('aria-pressed',String(legacy));
  turnControl.value=settings.turn;turnControl.style.setProperty('--gain',(settings.turn-20)*1.25+'%');
  turnControl.nextElementSibling.textContent=settings.turn+'%';
  $('padSetting').textContent={on:'显示',off:'隐藏',auto:'自动'}[settings.pad]+'  ›';
  $('btnView').querySelector('span').textContent=viewNames[settings.view];
  const showPad=settings.pad==='on'||settings.pad==='auto'&&(isTouch.matches||lastPointer==='touch');
  cinema.classList.toggle('touch-drive',showPad);
  $('driveNow').textContent=freeDrive()?'回到驾驶':'亲自驾驶';
}
function selectLayout(mode){
  releaseControls();settings.layout=mode;drawPrefs();saveDriving();
}
$('photoTab').addEventListener('click',()=>driveMenu(false));
$('roadTab').addEventListener('click',()=>driveMenu(true));
$('raceKeys').addEventListener('click',()=>selectLayout('race'));
$('classicKeys').addEventListener('click',()=>selectLayout('legacy'));
$('padSetting').addEventListener('click',()=>{
  settings.pad=({auto:'on',on:'off',off:'auto'})[settings.pad];
  if(settings.pad==='off')releaseControls();
  drawPrefs();saveDriving();
});
$('btnView').addEventListener('click',()=>changeView((settings.view+1)%3));
$('resumeDrive').addEventListener('click',()=>{mixerVisible(false);beginManual()});
$('driveNow').addEventListener('click',()=>{
  mixerVisible(false);
  if(drive.finale){restartJourney()}
  beginManual();
});
turnControl.addEventListener('input',()=>{settings.turn=+turnControl.value;drawPrefs();saveDriving()});
isTouch.addEventListener?.('change',drawPrefs);
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&lastPointer!=='touch'){lastPointer='touch';drawPrefs()}},{capture:true,passive:true});
drawPrefs();
function updateDash(dt){
  const active=freeDrive();
  if(active!==cinema.classList.contains('driving')){
    cinema.classList.toggle('driving',active);
    drawPrefs();
  }
  const parked=drive.started&&!drive.cruise&&!drive.finale&&!pilot.hand&&!pilot.jump&&drive.target===null;
  if(parked!==cinema.classList.contains('parked'))cinema.classList.toggle('parked',parked);
  if(!active)return;
  const v=drive.vel*SEG, r=pilot.rpm,deg=pilot.rear?laneX.length-1-pilot.goal:pilot.goal, name=v<-.09?'R':Math.abs(v)<.18?'N':String(Math.max(1,pilot.gear));
  const speed=Math.abs(Math.round(v*3.6)), stopped=Math.abs(v)<.17;
  const tag=pilot.brakeLatch&&stopped?'已刹停':pilot.stop>.14?'制动':input.back&&stopped?'换挡':v<-.14?'倒车':stopped?'就绪':
    input.sprint&&input.fwd?'加速挡':input.fwd||pilot.scroll>0?'加速':'滑行';
  const key=[speed,name,tag,deg].join('_');
  if(dashboardState!==key){
    dashboardState=key;
    speedNo.textContent=String(speed);gearNo.textContent=name;
    speedTag.textContent=tag;
    laneBar.setAttribute('aria-label','从左起第 '+(deg+1)+' 车道');
    marks.forEach((m,i)=>m.classList.toggle('selected',i===deg));
    $('dash').classList.toggle('stopping',tag==='制动'||tag==='已刹停');
    $('reverseHint').textContent=tag==='已刹停'?'再按倒车':name==='R'?'倒车中':'倒车';
  }
  laneBar.lastElementChild.style.transform='translateX('+((9.04-(pilot.rear?-pilot.x:pilot.x))/18.08*100).toFixed(2)+'%)';
  revs.style.transform='scaleX('+r.toFixed(3)+')';
  for(const b of document.querySelectorAll('[data-pedal]')) {
    const down=input[b.dataset.pedal]>.15;
    if(b.classList.contains('down')!==down)b.classList.toggle('down',down);
  }
}
function manualCamera(dt,sp,t){
  const v=drive.vel*SEG, u=smooth(3,68,sp), yaw=pilot.heading;
  const h=settings.view;
  const backing=pilot.rear;
  const offset=clamp(pilot.vx*.083,-.58,.58);
  const center=CAR_X;
  if(backing){
    shotOut.p.set(center-offset*.66,2.47+u*.42,7.77+u*1.12);
    shotOut.l.set(center+offset,1.16,-6.7);
    shotOut.fov=46.4+smooth(0,16,sp)*3.8;
    shotOut.name='REVERSE';
  }else if(h===2){
    shotOut.p.set(center+.24*Math.sin(yaw),1.075,.405);
    shotOut.l.set(center+yaw*11+offset,1.04+festival*.41,19);
    shotOut.fov=65+u*5;
    shotOut.name='HOOD';
  }else if(h===1){
    shotOut.p.set(center-offset*.46,1.16+u*.27+festival*.23,-5.43-.75*u);
    shotOut.l.set(center+offset,1.03+festival*.45,6.4);
    shotOut.fov=48+u*5.3+festival*3;
    shotOut.name='LOW CHASE';
  }else{
    shotOut.p.set(center-offset*.87,1.88+.2*u+festival*.15,-7.65-.85*u+cam.lag*.19);
    shotOut.l.set(center+offset*1.06,1.24+festival*.55,11+u*2.2);
    shotOut.fov=46.5+u*7.5+festival*3.8;
    shotOut.name='CHASE';
  }
  shotOut.rate=h===2&&!backing?34:11.7;shotOut.soft=true;shotOut.cam=h===2&&!backing?'C':'A';
}
window.addEventListener('pointermove',wakeUI);
window.addEventListener('pointerdown',wakeUI,{passive:true});
window.addEventListener('keydown',wakeUI);
window.addEventListener('focusin',wakeUI);

