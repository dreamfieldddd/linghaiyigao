"use strict";
const balls=[],weather={wind:{value:.88},rain:{value:0},night:{value:0}}
let carried=null,charging=0,rainCloud,gale=false,shower=false,hours=15.4,speedTime=false,skyFill
function ball(football,x,y,z){
 const r=football?.11:.12
 const material=new T.MeshPhongMaterial({shininess:9})
 material.customProgramCacheKey=()=>football?'football':'basketball'
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 ballCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ballCoord=position;')
  s.fragmentShader='varying vec3 ballCoord;\n'+s.fragmentShader.replace('#include <color_fragment>',football?`
   vec3 n=abs(normalize(ballCoord));
   vec3 w=n+1.618034*n.yzx;float m=max(w.x,max(w.y,w.z))*.525731;
   diffuseColor.rgb=mix(vec3(.87,.86,.82),vec3(.015,.022,.04),smoothstep(.928,.935,m));
  `:`
   vec3 h=normalize(ballCoord);
   float l=min(min(abs(h.y),abs(h.z)),abs(abs(h.x)-.48-.19*h.y*h.y));
   diffuseColor.rgb=mix(vec3(.022,.009,.005),vec3(.77,.169,.039),smoothstep(.011,.029,l));
  `)
 }
 const obj=new T.Mesh(new T.SphereGeometry(r,30,20),material)
 obj.position.set(x,y,z);obj.castShadow=false;obj.receiveShadow=true;scene.add(obj)
 balls.push({obj,p:obj.position,v:new V(),r,football,home:obj.position.clone(),scored:false,still:false})
}
function startPlay(){
 ball(true,2,129.45,.55)
 for(const a of [[-3.58,229.4,1.95],[2.7,241.67,1.27],[-103.76,235.5,1.44],[21.42,248.,1.67],[148.15,58.5,.97]])ball(false,...a)
 const count=phone?560:1600
 const geo=new T.BufferGeometry(),coords=new Float32Array(count*6)
 for(let i=0;i<coords.length;i+=6){
  const x=24*Math.random()-12,y=24*Math.random()-12,z=Math.random()*15-4
  coords.set([x,y,z,x+.04,y,z-.29],i)
 }
 geo.setAttribute('position',new T.BufferAttribute(coords,3))
 rainCloud=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xbcdff6,transparent:true,opacity:.4,depthWrite:false}))
 rainCloud.visible=false;scene.add(rainCloud)
}
function nearBall(){
 if(fly)return null
 let best=2.18,found=null
 for(const b of balls){let d=Math.hypot(b.p.x-x,b.p.y-y,b.p.z-z-.45);if(d<best){found=b;best=d}}
 return found
}
function resetSport(){
 charging=0
 if(carried){carried.p.copy(carried.home);carried.v.set(0,0,0);carried.still=false;carried=null}
}
function practice(i){
 resetSport()
 if(i===17)carried=balls[1]
 if(i===18||i===19){const b=balls[0];b.p.set(i===18?2:37.92,129.45,.52);b.v.set(0,0,0);b.scored=false;b.still=false}
}
function takeOrDrop(){
 if(carried){carried.still=false;carried.v.set(0,0,0);carried=null;return}
 const b=nearBall()
 if(!b)return
 if(b.football){b.v.set(4*Math.sin(yaw),4*Math.cos(yaw),.5);b.still=false;b.scored=false;return}
 carried=b
}
function actionDown(){
 if(!ready||menu)return
 if(carried){
  const b=carried
  carried=null;b.scored=false;b.still=false
  const dx=Math.sin(yaw),dy=Math.cos(yaw)
  const target=new V(-121.403+17.645*limit(Math.round((x+121.403)/17.645),0,9),y>242.55?254.975:230.125,4.087)
  const d=target.sub(b.p),l=Math.hypot(d.x,d.y)
  if(d.x*dx+d.y*dy>l*.975&&l<9){b.v.copy(d).multiplyScalar(1/1.23);b.v.z+=4.9*1.23}
  else b.v.set(8*dx*Math.cos(pitch),8*dy*Math.cos(pitch),4.1+7*Math.sin(pitch))
 }else if(nearBall()?.football)charging=performance.now()
 else if(phone)takeOrDrop()
}
function actionUp(){
 if(!charging)return
 const charge=limit((performance.now()-charging)/1000,0,1),b=nearBall();charging=0
 if(!b?.football||menu)return
 const speed=5.91+14.9*charge
 b.v.set(speed*Math.sin(yaw),speed*Math.cos(yaw),.37+4.43*charge);b.still=false;b.scored=false
}
function play(dt){
 for(const b of balls){
  if(!outside)break
  const {v,p,r,football,obj}=b
  if(carried===b){
   const dir=camera.getWorldDirection(new V())
   p.copy(camera.position).addScaledVector(dir,.59);p.z-=.24;p.x+=.1*Math.cos(yaw);p.y-=.1*Math.sin(yaw);continue
  }
  if(b.still)continue
  const steps=Math.max(1,Math.ceil(dt/.009)),h=dt/steps
  for(let i=0;i<steps;i++){
   const old=p.z
   v.z-=9.8*h;p.addScaledVector(v,h)
   let groundZ=ground(p.x,p.y,p.z+.07)+r
   if(p.z<=groundZ){
    p.z=groundZ;v.z=Math.abs(v.z)*(football?.51:.74)
    if(v.z<.42)v.z=0
    let loss=Math.exp(-h*(football?.76:1.05))
    v.x*=loss;v.y*=loss
    if(v.lengthSq()<.013){v.set(0,0,0);b.still=true;break}
   }
   if(!b.scored&&football&&Math.abs(p.x+3.58)>52.61&&Math.abs(p.y-129.45)<3.49&&p.z<2.68){
    b.scored=true;tell('好球！足球进网');v.set(0,0,0)
   }else if(!football&&old>=4.087&&p.z<4.087){
    const hoopX=-121.403+17.645*limit(Math.round((p.x+121.403)/17.645),0,9)
    if(Math.hypot(p.x-hoopX,p.y-(p.y>242.55?254.975:230.125))<.219){tell('投篮命中！');b.scored=true;v.x*=.12;v.y*=.12}
   }
  }
  obj.rotation.y+=v.x*dt/r;obj.rotation.x-=v.y*dt/r
  if(p.distanceTo(b.home)>87){p.copy(b.home);v.set(0,0,0)}
 }
 const b=carried||nearBall()
 $('act').hidden=!b
 if(b){
  const label=carried?(phone?'投篮':'左键投篮 · E 放下'):b.football?(phone?'蓄力':'按住左键蓄力 · 松开射门 · E 短传'):(phone?'拾球':'E 拾球')
  $('act').textContent=charging?Math.min(100,Math.round((performance.now()-charging)/10))+'%':label
 }
 const w=weather
 hours=(hours+dt*(speedTime?.6:.002))%24
 w.wind.value+=((gale?3.6:.88)-w.wind.value)*dt
 w.rain.value+=((shower?1:0)-w.rain.value)*dt
 const night=w.night.value=1-limit((Math.sin((hours-6)*Math.PI/12)+.19)*2.8,0,1)
 const rain=w.rain.value
 light.intensity=3.33*(1-night)*(1-.81*rain)
 skyFill.intensity=1.46*(1-night*.79)*(1-.18*rain)
 scene.fog.color.setRGB(.58,.706,.76).multiplyScalar((1-.86*night)*(1-.36*rain));scene.fog.density=.0021+rain*.0045
 rainCloud.visible=rain>.01&&!(x>151&&x<231&&eye<19.8&&[116.81,164.7,212.49].some(a=>Math.abs(y-a)<9))&&!(x>79&&x<101&&y>-15&&y<11&&eye<15)
 if(rainCloud.visible){
  rainCloud.material.opacity=.46*rain;rainCloud.position.copy(camera.position)
  const c=rainCloud.geometry.attributes.position
  for(let i=0;i<c.count;i+=2){
   const next=c.getZ(i)-dt*11
   const px=(c.getX(i)+12+dt*w.wind.value)%24-12
   c.setZ(i,next< -4?11:next);c.setZ(i+1,c.getZ(i)-.29);c.setX(i,px);c.setX(i+1,px+.04*w.wind.value)
  }
  c.needsUpdate=true
 }
}
window.addEventListener('keydown',e=>{
 if(menu||!ready||e.repeat)return
 if(e.code==='KeyE')takeOrDrop()
 if(e.code==='KeyT')visit(18)
 if(e.code==='KeyF')visit(19)
 if(e.code==='KeyJ'){shower=!shower;tell(shower?'阵雨':'雨停')}
 if(e.code==='KeyU'){gale=!gale;tell(gale?'强风':'微风')}
 if(e.code==='KeyL'){speedTime=!speedTime;tell(speedTime?'加速昼夜变化':'恢复日常时间')}
})
$('view').addEventListener('mousedown',e=>{if(e.button===0&&!phone)actionDown()})
window.addEventListener('mouseup',e=>{if(e.button===0)actionUp()})
$('act').onpointerdown=e=>{e.preventDefault();$('act').setPointerCapture(e.pointerId);actionDown()}
$('act').onpointerup=actionUp
$('act').onpointercancel=()=>charging=0
