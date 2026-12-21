"use strict";
const T=THREE,V=T.Vector3,$=id=>document.getElementById(id),limit=(x,l,h)=>Math.min(h,Math.max(l,x))
const phone=navigator.maxTouchPoints>0&&(/Android|Mobile|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
document.body.classList.toggle('phone',phone)
const space=new Map(),bucket=(x,y)=>Math.floor(x/2)+65536*Math.floor(y/2)
function bins(map,x0,y0,x1,y1,v){
 for(let x=Math.floor(x0/2);x<=Math.floor(x1/2);x++)for(let y=Math.floor(y0/2);y<=Math.floor(y1/2);y++){
  const k=x+y*65536
  if(!map.has(k))map.set(k,[])
  map.get(k).push(v)
 }
}
// Index the actual UE collision surfaces once per shared mesh. Only nearby bins are queried.
function prepareFloor(name,p,indices,matrices,box){
 if(!/^(ResBody|Track|Main|West|East|South|Bays|Garden|Canteen|Dome|Fence|Lodge|Rostrum|Stair|Room|Desks|Hall|Ring|Entry|Balcony|Shelter|ArborLane|ArborSports|ArborContacts|ArborPorch|ArborPickets|ArborShotPut|Sculpture|Recycle)/.test(name))return
 let data=new Map()
 for(let j=0;j<indices.length;j+=3){
  const i=indices[j]*3,k=indices[j+1]*3,l=indices[j+2]*3
  const a=p[i],b=p[i+1],z=p[i+2],c=p[k],d=p[k+1],u=p[k+2],e=p[l],f=p[l+1],v=p[l+2]
  const high=Math.max(z,u,v),low=Math.min(z,u,v)
  const det=(c-a)*(f-b)-(d-b)*(e-a)
  if(Math.abs(det)>.014&&high-low<.13){
   bins(data,Math.min(a,c,e),Math.min(b,d,f),Math.max(a,c,e),Math.max(b,d,f),[a,b,c-a,d-b,e-a,f-b,det,z,u-z,v-z])
  }else if(high-low>.28&&Math.abs(det)<.015){
   let ax=a,ay=b,bx=c,by=d,s=(a-c)**2+(b-d)**2
   const h=(e-a)**2+(f-b)**2,t=(e-c)**2+(f-d)**2
   if(h>s||t>s){bx=e;by=f;if(t>h){ax=c;ay=d}s=Math.max(t,h)}
   if(s<.012)continue
   bins(data,Math.min(ax,bx)-.23,Math.min(ay,by)-.23,Math.max(ax,bx)+.23,Math.max(ay,by)+.23,[ax,ay,bx-ax,by-ay,s,low,high])
  }
 }
 if(!data.size)return
 for(const m of matrices){
  const bb=box.clone().applyMatrix4(m),r=m.clone().invert().elements
  bins(space,bb.min.x-.22,bb.min.y-.22,bb.max.x+.22,bb.max.y+.22,{r,data,z:m.elements[14],min:bb.min.z,max:bb.max.z})
 }
}
function ground(x,y,cap,wallAt=null){
 let best=-1e4
 for(const obj of space.get(bucket(x,y))||[]){
  if(obj.min>cap+1.8||obj.max<best)continue
  const m=obj.r,u=x*m[0]+y*m[4]+m[12],v=x*m[1]+y*m[5]+m[13]
  const cells=obj.data.get(bucket(u,v));if(!cells)continue
  for(const t of cells){
   const dx=u-t[0],dy=v-t[1]
   if(t.length===7){
    if(wallAt===null||t[6]+obj.z<wallAt+.325||t[5]+obj.z>wallAt+1.56)continue
    const q=limit((dx*t[2]+dy*t[3])/t[4],0,1)
    if((dx-q*t[2])**2+(dy-q*t[3])**2<.029)return null
   }else{
    const a=(dx*t[5]-dy*t[4])/t[6],b=(dy*t[2]-dx*t[3])/t[6]
    if(a<-.00001||b<-.00001||a+b>1.00001)continue
    let h=t[7]+a*t[8]+b*t[9]+obj.z
    if(h<=cap&&h>best)best=h
   }
  }
 }
 return best< -2?0:best
}
let x=0,y=0,z=0,yaw=0,pitch=0,eye=0,fly=false,ready=false,menu='',lastTap=-500,stepZ=0,velocity=0,joyX=0,joyY=0,lastStop=0,notice,drag=false
const keys=new Set()
function tell(t){clearTimeout(notice);$('tip').textContent=t;$('tip').hidden=false;notice=setTimeout(()=>$('tip').hidden=true,3100)}
const resetTouch=[];function stopMotion(){resetTouch.forEach(fn=>fn());keys.clear();joyX=joyY=stepZ=velocity=0;lastTap=-500;drag=false;$('knob').style.transform='none'}
function showMenu(n){
 stopMotion();charging=0;menu=n;$('shade').hidden=!n
 if(!n)return
 $('tip').hidden=true
 if(document.pointerLockElement)document.exitPointerLock()
 $('title').textContent=n==='settings'?'设置':'校园地点'
 $('settings').hidden=n!=='settings';$('locations').hidden=n!=='locations';$('manual').hidden=phone||n!=='locations'
}
function flyUI(){
 $('flight').textContent=fly?'落地':'起飞';$('up').textContent=fly?'上升':'跳跃';$('down').textContent=fly?'下降':'下蹲'
}
let refreshShadows=true
let outside=false,queued=null
function visit(i){
 if(!outside&&![12,13,14,15].includes(i)){
  queued=i;showMenu('');tell('正在加载，完成后前往'+stops[i][0]);return
 }
 queued=null
 refreshShadows=true;stepZ=velocity=0;charging=0
 showMenu('');lastStop=i;practice(i)
 const a=stops[i];x=a[1];y=a[2];z=a[3];yaw=a[4];pitch=a[5]
 fly=i===16||i===20;if(!fly)z=ground(x,y,z+.33)
 eye=z+1.59;flyUI();$('place').textContent=a[0]
 Array.from($('locations').children).forEach((b,j)=>b.classList.toggle('active',j===i))
}
function toggleFly(){
 if(!outside){tell('室外场景载入后可以飞行');return}
 fly=!fly;z=fly?z+stepZ+.6:ground(x,y,z+.33);stepZ=velocity=0
 if(!fly&&ground(x,y,z+.33,z)===null){visit(lastStop===16?0:lastStop);return}
 eye=z+1.59;flyUI()
 tell(fly?(phone?'按住上升或下降':'空格上升 · C 下降 · Shift 加速'):'已落地')
}
function push(){
 const t=performance.now()
 if(t-lastTap<350){toggleFly();lastTap=-500}
 else{lastTap=t;if(!fly&&stepZ===0)velocity=3.65}
}
function advance(dx,dy){
 if(!outside&&(x+dx<148||x+dx>234||Math.abs(y+dy-[116.81,164.7,212.49].find(k=>Math.abs(y-k)<11))>9)){tell('室外正在加载，可先参观宿舍');return false}
 const floor=ground(x+dx,y+dy,z+.327,z)
 if(floor===null||z-floor>1.05)return false
 x+=dx;y+=dy;z=floor;return true
}
function walk(dt){
 const held=k=>Number(keys.has(k))
 let a=held('KeyD')-held('KeyA')+joyX,b=held('KeyW')-held('KeyS')+joyY
 let lower=held('KeyC')||held('ControlLeft'),fast=held('ShiftLeft')||held('ShiftRight')||Math.hypot(joyX,joyY)>.95
 const speed=fly?(fast?26:9):lower?1.5:fast?5.7:2.85,amount=dt*speed/Math.max(1,Math.hypot(a,b))
 const dx=amount*(Math.cos(yaw)*a+Math.sin(yaw)*b),dy=amount*(Math.cos(yaw)*b-Math.sin(yaw)*a)
 if(fly){x=limit(x+dx,-230,350);y=limit(y+dy,-220,350);z=limit(z+(held('Space')-lower)*dt*speed*.75,0,240)}
 else{
  if(dx||dy){
   let n=Math.ceil(Math.hypot(dx,dy)/.09)
   for(let i=0;i<n;i++)if(!advance(dx/n,dy/n)){if(dx)advance(dx/n,0);if(dy)advance(0,dy/n)}
  }
  stepZ=Math.max(0,stepZ+velocity*dt-5*dt*dt);velocity=stepZ?velocity-10*dt:0
 }
 eye+=(z+1.59+stepZ-(!fly&&lower?.52:0)-eye)*(1-Math.exp(-dt*23))
 camera.position.set(x,y,eye);camera.lookAt(x+Math.sin(yaw)*Math.cos(pitch),y+Math.cos(yaw)*Math.cos(pitch),eye+Math.sin(pitch))
 $('place').textContent=fly?'飞行 · '+Math.round(eye)+' m':stops.reduce((r,a)=>Math.hypot(x-a[1],y-a[2],z-a[3])<Math.hypot(x-r[1],y-r[2],z-r[3])?a:r,stops[lastStop])[0]
}
function turn(dx,dy){const k=phone?2.95/Math.max(innerWidth,innerHeight):.00245;yaw+=dx*k;pitch=limit(pitch-dy*k,-1.53,1.53)}
function lock(){if(!phone&&!menu)try{$('view').requestPointerLock()?.catch(()=>{})}catch{}}
function resume(){showMenu('');lock()}
$('close').onclick=resume;$('shade').onclick=e=>{if(e.target===$('shade'))resume()}
$('gear').onclick=()=>showMenu('settings');$('go').onclick=()=>showMenu('locations');$('flight').onclick=toggleFly
stops.push(['投篮练习',2.112,235.75,1.036,Math.PI,.21],['中场带球',.44,129.45,.35,Math.PI/2,-.32],['点球练习',36.5,129.45,.35,Math.PI/2,-.32],['旗台上空',0,79,16.5,Math.PI,.08])
stops[13]=['西侧楼梯',149.18,118.73,.096,0,.14]
stops.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s[0];b.onclick=()=>{visit(i);lock()};$('locations').append(b)})
window.addEventListener('keydown',e=>{
 if(!ready||e.repeat||e.metaKey||e.altKey)return
 const k=e.code
 if(k==='Escape'){if(menu)resume();else showMenu('settings');return}
 if(k==='KeyM'){showMenu(menu?'':'locations');return}
 if(menu)return
 if(k==='KeyH')visit(17);if(k==='KeyZ')$('ui').hidden=!$('ui').hidden
 if(k==='KeyR')visit(lastStop)
 if(k==='KeyV')toggleFly()
 if(k==='Space'){e.preventDefault();push()}
 keys.add(k)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',stopMotion)
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!menu&&ready)showMenu('settings')})
$('view').onmousedown=e=>{if(e.button===0&&!phone&&!menu){drag=true;lock()}}
window.addEventListener('mouseup',()=>drag=false)
document.addEventListener('mousemove',e=>{if(!phone&&!menu&&(drag||document.pointerLockElement))turn(e.movementX,e.movementY)})
if(phone){
 function bind(id,begin,move,end){
  let pointer=null;resetTouch.push(()=>{pointer=null})
  const el=$(id)
  el.onpointerdown=e=>{if(!ready||menu||pointer!==null)return;e.preventDefault();pointer=e.pointerId;el.setPointerCapture(pointer);begin(e)}
  el.onpointermove=e=>{if(pointer===e.pointerId&&!menu)move(e)}
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;end()}}
 }
 function axis(e){let r=$('pad').getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,f=Math.max(r.width*.335,Math.hypot(a,b));joyX=a/f;joyY=-b/f;$('knob').style.transform='translate('+r.width*.335*joyX+'px,'+-r.width*.335*joyY+'px)'}
 bind('pad',axis,axis,()=>{joyX=joyY=0;$('knob').style.transform='none'})
 let a,b
 bind('view',e=>{a=e.clientX;b=e.clientY},e=>{turn(e.clientX-a,e.clientY-b);a=e.clientX;b=e.clientY},()=>{})
 for(const [id,k]of [['up','Space'],['down','KeyC']])bind(id,()=>{if(id==='up')push();keys.add(k)},()=>{},()=>keys.delete(k))
}

const vertical=()=>phone&&innerHeight>innerWidth
if(phone){
 const fallback=()=>{$('orientHint').textContent='请关闭手机竖屏锁定，再将手机横过来';$('startWide').hidden=true}
 const syncScreen=()=>{
  stopMotion();charging=0
  $('expand').textContent=document.fullscreenElement?'退出全屏':'全屏'
  if(!vertical()&&ready)tell('左手移动 · 右手转向 · 双击跳跃起飞')
 }
 async function full(){
  try{
   if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})
   await screen.orientation.lock('landscape')
  }catch{if(vertical())fallback()}
 }
 $('startWide').onclick=full
 if(!document.documentElement.requestFullscreen){fallback();$('expand').hidden=true}
 $('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():full()
 document.addEventListener('fullscreenchange',syncScreen)
 matchMedia('(orientation: portrait)').addEventListener('change',syncScreen)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMotion();charging=0}})
}
