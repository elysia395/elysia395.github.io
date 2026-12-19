/* =========================================================================
 * 10. DRIVE · 自动巡航 / 手动驾驶 / 到站
 * ========================================================================= */
const HOLD_TIME = 6.5;
const drive = { pos: -0.5, vel: 0, accel: 0, target: null, cruise: false, hold: 0, started: false, finale: false };
/* 手动驾驶。世界向前为 +Z，面朝前方时屏幕左侧为 +X。所有长度和车速都按米计算。 */
const laneX=[9.04,5.55,2,-2,-5.55,-9.04], defaultLane=2;
const input={fwd:0,back:0,left:0,right:0,brake:0,sprint:0};
const setupKey='dsh.10k.steering.v1';
let settings={layout:'race',turn:56,view:0,pad:'auto'};
try{
  const st=JSON.parse(localStorage.getItem(setupKey));
  if(st){
    settings.layout=st.layout==='legacy'?'legacy':'race';
    if(Number.isFinite(st.turn))settings.turn=clamp(st.turn,20,100);
    if([0,1,2].includes(st.view))settings.view=st.view;
    if(['auto','on','off'].includes(st.pad))settings.pad=st.pad;
  }
}catch{}
const saveDriving=()=>{try{localStorage.setItem(setupKey,JSON.stringify(settings))}catch{}};
const keysHeld=new Map(),fingers=new Map();
const pilot={
  hand:false,x:laneX[defaultLane],goal:defaultLane,vx:0,ax:0,heading:0,roll:0,steering:0,steerHeld:0,heldSide:0,
  throttle:0,stop:0,reverse:0,coast:0,manualFor:0,automaticStop:false,gear:0,rpm:0,shiftTime:0,
  scroll:0,recenter:0,zoom:0,forceBrake:false,blocked:false,override:0,viewReturn:0,lookX:0,lookY:0,
  targetPhi:0,targetH:0,panV:0,liftV:0,tilt:0,zoomTo:0,jump:null,clock:0,pad:null,brakeLatch:false,
  tapFwd:0,tapBack:0,tapBrake:0,wheelBrake:false,rear:false,requireNeutral:false
};
const approach=(x,target,step)=>x+clamp(target-x,-step,step);
const freeDrive=()=>drive.started&&pilot.hand&&!drive.cruise&&!drive.finale&&drive.target===null;
const viewNames=['追车','低机位','引擎盖'];
const closestLane=x=>laneX.reduce((a,q,i)=>Math.abs(q-x)<Math.abs(laneX[a]-x)?i:a,defaultLane);
function clearOrbit(immediate=false){
  pilot.targetPhi=pilot.targetH=pilot.panV=pilot.liftV=pilot.zoomTo=0;
  pilot.lookX=pilot.lookY=0;cam.dragT=0;
  if(immediate)cam.uPhi=cam.uH=pilot.zoom=0;
}
function releaseControls(resetScroll=true){
  keysHeld.clear();fingers.clear();
  for(const k of Object.keys(input))input[k]=0;
  pilot.steerHeld=pilot.heldSide=0;
  pilot.throttle=pilot.stop=pilot.reverse=0;
  pilot.brakeLatch=false;
  pilot.tapFwd=pilot.tapBack=pilot.tapBrake=0;
  if(pilot.pad && Object.values(pilot.pad).some(v=>v>.01))pilot.requireNeutral=true;
  pilot.pad=null;
  if(resetScroll){pilot.scroll=0;pilot.wheelBrake=false;lastWheel=scrollDebt=scrollSign=0}
  drag=null;wallPress=null;pinches.clear();lastDistance=0;
  for(const el of document.querySelectorAll('.pad-key.down'))el.classList.remove('down');
}
function resetHandling(){
  releaseControls();clearOrbit(true);
  Object.assign(pilot,{x:laneX[defaultLane],goal:defaultLane,vx:0,ax:0,heading:0,roll:0,steering:0,manualFor:0,
    hand:false,jump:null,coast:0,automaticStop:false,gear:0,rpm:0,shiftTime:0,forceBrake:false,override:0,viewReturn:0,
    tilt:0,blocked:false,rear:false});
  CAR_X=pilot.x;
  drive.steer=0;drive.x=CAR_X;
}
function takeControl(){
  if(!drive.started || album.open)return;
  const entry=drive.cruise||!pilot.hand||drive.target!==null;
  if(mf.on)endManifesto(true,true);
  if(drive.finale){drive.finale=false;clearSparks();resetFireworksShow();endTimer=-1;director.finaleT=-1;
    el.endPlate.classList.remove('show');cinema.classList.remove('finale','lineup','credits');}
  if(pilot.jump)fade=1;
  pilot.jump=null;drive.target=null;drive.hold=0;drive.cruise=false;
  pilot.hand=true;pilot.automaticStop=false;pilot.forceBrake=false;
  if(entry){
    pilot.manualFor=0;
    pilot.goal=closestLane(pilot.x);
    if(cam.key!=='chase')cam.snapNext=true;
    if(!drag)clearOrbit(false);
    chapterTimer=subTimer=0;
    el.chapterCard.classList.remove('show');el.subtitle.classList.remove('show');
    clearDanmaku();updateCruiseBtn();
  }
}
function chooseLane(delta){
  if(!delta||drive.finale||!drive.started||drive.pos>MAX_POS-.75&&drive.vel>0)return;
  const old=pilot.goal;
  let to=clamp(old+delta,0,laneX.length-1);
  // 快速反打时首先取消尚未完成的变道，避免甩到对侧。
  const closest=closestLane(pilot.x);
  if(Math.sign(closest-old)===delta)to=closest;
  if(Math.abs(to-closest)>1)to=closest+delta;
  pilot.goal=clamp(to,0,laneX.length-1);
  pilot.blocked=old===pilot.goal;
  if(old!==pilot.goal)pilot.override=.46;
}
function refreshInput(){
  for(const key of Object.keys(input))input[key]=0;
  for(const cmds of [keysHeld.values(),fingers.values()])for(const k of cmds)input[k]=1;
  if(pilot.pad){
    for(const k of Object.keys(input))input[k]=Math.max(input[k],pilot.pad[k]||0);
  }
  const dir=Math.sign(input.right-input.left)*(pilot.rear?-1:1);
  if(!input.back){pilot.brakeLatch=false;pilot.reverse=0}
  if(dir!==pilot.heldSide) {
    pilot.heldSide=dir;pilot.steerHeld=0;
    if(dir){
      takeControl();
      chooseLane(dir);
    }else pilot.blocked=false;
  }
  if(input.fwd||input.back||input.brake) {
    if(!drive.finale||input.back||input.brake)takeControl();
    pilot.scroll=0;pilot.wheelBrake=false;
  }
}
function stepLateral(dt,speed){
  const abs=Math.abs(speed),beforeRear=pilot.rear;
  if(!pilot.hand||speed>.08||drive.cruise||drive.target!==null)pilot.rear=false;
  else if(speed<-.75){pilot.rear=true;pilot.viewReturn=.52}
  else if(pilot.rear&&speed>=-.05&&(pilot.viewReturn-=dt)<=0)pilot.rear=false;
  const steer=(input.right-input.left)*(pilot.rear?-1:1);
  if(pilot.rear!==beforeRear){
    cam.snapNext=true;clearOrbit(true);
    pilot.heldSide=Math.sign(steer);pilot.steerHeld=0;
    if(steer)chooseLane(Math.sign(steer));
  }
  if(drive.cruise || drive.target!==null || !pilot.hand)pilot.goal=defaultLane;
  if(steer && !drive.finale && pilot.hand && (drive.pos<=MAX_POS-.75||speed<=0)){
    pilot.steerHeld+=dt;
    const repeat=lerp(.59,.32,settings.turn*.01);
    if(pilot.steerHeld>repeat && Math.abs(pilot.x-laneX[pilot.goal])<1.36) {
      chooseLane(Math.sign(steer));pilot.steerHeld=0;
    }
  }
  if(drive.pos>MAX_POS-.75&&speed>0)pilot.goal=defaultLane;
  const dx=laneX[pilot.goal]-pilot.x;
  const response=.65+settings.turn*.00625;
  const intensity=input.left||input.right?Math.max(.47,Math.abs(steer)):1;
  const cap=Math.min(7.35*response,.335*abs)*intensity;
  const vmax=Math.max(cap,abs<.06?0:.03);
  const v0=pilot.vx;
  const w=9.7*response,k=w*w;
  const acceleration=clamp(k*dx-2*w*pilot.vx,-32*response,32*response);
  let vx=clamp(pilot.vx+acceleration*dt,-vmax,vmax);
  if(abs<.012)vx=0;
  if(Math.abs(vx*dt)>Math.abs(dx)&&Math.sign(dx)===Math.sign(vx))vx=dx/dt;
  if(Math.abs(dx)<.003&&Math.abs(vx)<.04&&abs>.02){vx=0;pilot.x=laneX[pilot.goal]}
  pilot.x=clamp(pilot.x+vx*dt,-9.15,9.15);
  pilot.vx=vx;
  const ax=clamp((vx-v0)/dt,-31,31);
  pilot.ax=damp(pilot.ax,ax,14,dt);
  const angle=abs>.18?Math.atan(vx/speed):0;
  const before=pilot.heading;
  pilot.heading=damp(pilot.heading,clamp(angle,-.29,.29),14.4,dt);
  const yawRate=(pilot.heading-before)/dt;
  const lock=abs<1.9?-steer*.27:clamp(Math.atan(2*WHEEL_Z*yawRate/speed),-.31,.31);
  pilot.steering=damp(pilot.steering,lock,19,dt);
  pilot.roll=damp(pilot.roll,pilot.ax*.00143,9,dt);
  CAR_X=pilot.x;drive.x=CAR_X;drive.steer=pilot.steering;
  pilot.override=Math.max(0,pilot.override-dt);
}
function pedalStep(dt,speed){
  const abs=Math.abs(speed);
  const rawForward=Math.max(input.fwd,pilot.tapFwd>0?1:0);
  const rawBack=Math.max(input.back,pilot.tapBack>0?1:0);
  const emergency=Math.max(input.brake,pilot.tapBrake>0?1:0);
  pilot.tapFwd=Math.max(0,pilot.tapFwd-dt);pilot.tapBack=Math.max(0,pilot.tapBack-dt);
  pilot.tapBrake=Math.max(0,pilot.tapBrake-dt);
  if(rawBack&&(speed>.018||rawForward||emergency))pilot.brakeLatch=true;
  // 从前进制动到零后保持驻车。完整松开刹车才允许切入倒挡。
  const stop=Boolean(emergency||rawForward&&rawBack||pilot.forceBrake||rawBack&&pilot.brakeLatch);
  const braking=stop||rawBack&&speed>.018||rawForward&&speed<-.018;
  const push=rawForward-rawBack;
  if(braking){
    pilot.reverse=0;
  }else if(rawBack&&abs<.12){
    pilot.reverse+=dt;
  }else if(!rawBack) {
    pilot.reverse=0;pilot.brakeLatch=false;
  }
  const reverseOK=!pilot.brakeLatch&&(speed<-.08||pilot.reverse>=.125);
  const pressure=braking?Math.max(.35,rawForward,rawBack,emergency,pilot.forceBrake?1:0):0;
  pilot.stop=damp(pilot.stop,pressure,braking?27:18,dt);
  const power=stop||braking||push<0&&!reverseOK?0:push;
  pilot.throttle=damp(pilot.throttle,power,power===0?28:16,dt);
  if(Math.abs(pilot.throttle)<.001)pilot.throttle=0;
  if(braking){
    const rate=(emergency?52:36)*Math.max(.21,pilot.stop);
    speed=approach(speed,0,rate*dt);
    if(Math.abs(speed)<.1) speed=0;
  }else if(Math.abs(pilot.scroll)>.016){
    const add=pilot.scroll*(1-Math.exp(-dt*11.7));
    pilot.scroll-=add;
    if(pilot.wheelBrake){
      speed=approach(speed,0,Math.abs(add));pilot.stop=damp(pilot.stop,.89,38,dt);
      if(Math.abs(speed)<.065){speed=0;pilot.scroll=0}
    }else if(speed*add<0||speed>=-16.5&&speed<=62){
      speed=clamp(speed+add,-16.5,62);
    }
  }else if(power!==0&&Math.sign(pilot.throttle)===Math.sign(power)){
    const rev=power<0, top=rev?16.5:input.sprint?76:62;
    const limit=Math.max(0,1-(abs/top)**2.48);
    const torque=(rev?12.3:(input.sprint?25.5:19.9))*(1-.22*smooth(22,55,abs));
    const lift=pilot.shiftTime>.072?.74:1;
    const gas=Math.abs(pilot.throttle);
    speed+=Math.sign(power)*torque*limit*gas*lift*dt;
    if(Math.abs(speed)>top)speed=approach(speed,top*Math.sign(speed),dt*9.2);
    if(gas<.94)speed=approach(speed,0,(1-gas)*(.8+.07*abs)*dt);
  }else{
    const coast=3.25+.203*abs+.00386*abs*abs;
    speed=approach(speed,0,coast*dt*(1-.72*Math.abs(pilot.throttle)));
  }
  if(rawBack && !reverseOK && speed>0 && speed<.12)speed=0;
  if(speed<0&&drive.pos<MIN_POS+.1){
    const limit=Math.sqrt(2*23*Math.max(0,(drive.pos-MIN_POS)*SEG));
    if(-speed>limit){speed=-limit;pilot.stop=1}
  }
  if(speed>0 && drive.pos>MAX_POS-.59) {
    const remaining=Math.max(0,(MAX_POS-drive.pos)*SEG);
    const vStop=Math.sqrt(2*33*remaining);
    if(speed>vStop) {speed=vStop;pilot.stop=1}
  }
  return speed;
}
function updateGears(dt,speed){
  pilot.shiftTime=Math.max(0,pilot.shiftTime-dt);
  const v=Math.abs(speed),breaks=[0,0,13.3,24.9,37.5,50.3,61,78];
  const old=pilot.gear;
  let gear=old;
  if(v<.18)gear=0;
  else if(speed<0)gear=-1;
  else {
    gear=Math.max(1,gear);
    while(gear<6&&v>breaks[gear+1])gear++;
    while(gear>1&&v<breaks[gear]-2.1)gear--;
  }
  if(gear>old&&old>0)pilot.shiftTime=.147;
  pilot.gear=gear;
  const f=gear<0?v/17:gear>0?(v-breaks[gear])/(breaks[gear+1]-breaks[gear]):0;
  const rpm=gear===0?.1:gear>1?.52+.39*f:.14+.73*f;
  pilot.rpm=damp(pilot.rpm,clamp(rpm+.065*Math.abs(pilot.throttle),.1,1),gear!==old?12:17,dt);
  drive.gear=gear;
}
function applyJump(now){
  if(!pilot.jump)return;
  const j=pilot.jump;
  if(now<j.cut){fade=1-smooth(j.start,j.cut,now);return}
  const target=j.idx;
  const auto=drive.cruise;
  resetHandling();resetCheckpoints();resetPyro();clearSparks();resetFireworksShow();stopOneShots();
  if(mf.on)endManifesto(true,true);
  cinema.classList.remove('finale','credits','lineup');
  drive.cruise=auto;drive.finale=false;drive.pos=target-.41;
  drive.vel=.247;drive.target=target;drive.hold=0;pilot.hand=false;
  initAmbient(drive.pos*SEG);
  for(const g of checkpoints)if(g.i<target){g.broken=true;g.curtain.visible=false}
  setActive(target);director.stationIdx=-1;director.finaleT=-1;
  endTimer=-1;lastChapterIdx=-1;
  fade=0;cam.snapNext=true;cam.lag=-1.2;cam.key='';
  el.endPlate.classList.remove('show');updateCruiseBtn();
}
function updateDrive(dt){
  if(!drive.started)return;
  pollPad();
  pilot.clock+=dt;
  if(pilot.jump){applyJump(pilot.clock);if(pilot.jump){drive.accel=0;return}}
  if(mf.on&&(input.fwd||input.back||input.brake))endManifesto(true);
  const n=Math.max(1,Math.ceil(dt*120)),step=dt/n;
  const before=drive.vel;
  for(let tick=0;tick<n;tick++){
    const was=drive.vel*SEG;
    let speed=was;
    if(drive.target!==null) {
      const remain=drive.target-drive.pos, ad=Math.abs(remain);
      const vmax=lerp(.355,.49,smooth(.6,1.8,ad));
      const desired=Math.sign(remain)*Math.min(vmax,Math.max(.018,ad*1.02))*SEG;
      speed=damp(speed,desired,3.65,step);
      pilot.throttle=damp(pilot.throttle,(desired-speed)>1?.78:.12,13,step);
      pilot.stop=damp(pilot.stop,Math.abs(desired)<Math.abs(speed)-.8?.59:0,14,step);
      if(ad<.0059||Math.sign(remain)===Math.sign(speed)&&Math.abs(speed)*step>=ad*SEG){
        drive.pos=drive.target;speed=0;drive.vel=0;drive.target=null;
        onArrive(Math.round(drive.pos));
      }
    }else if(pilot.hand){
      speed=pedalStep(step,was);
    }else{
      speed=approach(speed,0,step*26);
      pilot.throttle=damp(pilot.throttle,0,12,step);
      pilot.stop=damp(pilot.stop,Math.abs(speed)>.1?.5:0,12,step);
    }
    drive.vel=speed/SEG;
    const nextPos=drive.pos+drive.vel*step;
    drive.pos=clamp(nextPos,MIN_POS,END_POS);
    if(nextPos!==drive.pos){drive.vel=0;pilot.scroll=0}
    if(pilot.hand&&drive.pos>MAX_POS-.0004&&drive.vel>=0&&!input.back&&!input.brake&&pilot.scroll>=0) {
      drive.pos=MAX_POS;drive.vel=0;pilot.hand=false;pilot.throttle=0;releaseControls();
      if(!pilot.automaticStop){chime(true);pilot.automaticStop=true}
    }
    drive.finale=!pilot.hand&&drive.pos>MAX_POS-.06;
    stepLateral(step,drive.vel*SEG);updateGears(step,drive.vel*SEG);
    if(drive.cruise&&drive.target===null){
      if(drive.hold>0)drive.hold-=step;
      else if(drive.pos<MAX_POS-.01) drive.target=Math.min(MAX_POS,Math.floor(drive.pos+.014)+1);
      else{drive.cruise=false;pilot.hand=false;updateCruiseBtn()}
    }
  }
  if(pilot.hand)pilot.manualFor+=dt;
  drive.accel=(drive.vel-before)/dt;
  const near=clamp(Math.round(drive.pos),0,MAX_POS);
  if(near!==activeIdx&&Math.abs(drive.pos-near)<.42)setActive(near);
  if(!drive.finale&&!pilot.hand&&Math.abs(drive.pos-activeIdx)<.026&&Math.abs(drive.vel)<.04&&lastChapterIdx!==activeIdx)showChapter(activeIdx);
}
let activeIdx = 0, honkCount = 0, fade = 0;

function onArrive(idx) {
  setActive(idx);
  showChapter(idx);
  chime(idx === MAX_POS);
  if (drive.cruise) drive.hold=idx===MAX_POS?0:HOLD_TIME;
}
function goTo(idx) {
  if (!drive.started) return;
  if(mf.on)endManifesto(true,true);
  if(pilot.jump)fade=1;
  releaseControls();pilot.hand=false;pilot.goal=defaultLane;clearOrbit();
  const to=clamp(idx,0,MAX_POS);
  toastTimer=bubbleTimer=chapterTimer=subTimer=0;
  for(const element of [el.bubble,el.toast,el.chapterCard,el.subtitle])element.classList.remove('show');
  lastChapterIdx=-1;clearDanmaku();
  drive.target=null;pilot.jump=null;
  if(to-drive.pos>1.35||to<drive.pos-.05||drive.finale)
    pilot.jump={idx:to,start:pilot.clock,cut:pilot.clock+.18};
  else drive.target=to;
  drive.hold=0;
  updateCruiseBtn();
}
function restartJourney() {
  drive.pos=-.5;drive.vel=0; drive.target = null; drive.finale = false; drive.hold = 1.0;
  fade = 0;
  lastChapterIdx = -1;
  chapterTimer=subTimer=0;
  el.chapterCard.classList.remove('show'); el.subtitle.classList.remove('show');
  el.bubble.classList.remove('show'); bubbleTimer = 0;
  clearDanmaku();
  if (mf.on) endManifesto(false, true);
  endTimer=-1;
  el.endPlate.classList.remove('show');
  director.finaleT = -1; director.stationIdx = -1;
  cam.snapNext=true; cam.uPhi=cam.uH=cam.lag=cam.dragT=0;
  resetHandling();
  resetCheckpoints();
  pCount=0;honkCount=0;honkFlash=0;toastTimer=0;slateTimer=0;el.shotTag.classList.remove('show'); el.toast.classList.remove('show');
  resetPyro();clearSparks();stopOneShots();replayScore();ignition();
  resetFireworksShow();
  initAmbient(drive.pos*SEG);
  setActive(0);
  updateCruiseBtn();
}
function toggleCruise(force) {
  const on=force===undefined?!drive.cruise:force;
  if(on){
    if(drive.pos>=MAX_POS-.02)restartJourney();
    if(pilot.jump)fade=1;
    releaseControls();pilot.hand=false;pilot.jump=null;pilot.goal=defaultLane;
    clearOrbit();drive.target=null;drive.cruise=true;
    drive.hold=drive.pos<0?.35:Math.abs(drive.vel)>.02?0:.7;
  }else if(!drive.finale)beginManual();
  else {drive.cruise=false;pilot.hand=false;drive.target=null}
  updateCruiseBtn();
}

