"use strict";
let renderer,scene,camera,light,sky,material,clock={value:0},lastShadow=new V(-1000,0,0)
const batches=[],images={},viewFrustum=new T.Frustum(),proj=new T.Matrix4(),sphere=new T.Sphere()
let percent=phone?80:120
try{percent=limit(Number(localStorage.getItem('LinghaiSettings.scale'))||percent,50,150)}catch{}
$('scale').value=percent
let quality=1, elapsedAA=0, samplesAA=0, fastAA=0, filterAA=null
function tuneAA(ms){
 if(!phone)return
 if(menu||ms>650||ms<15){elapsedAA=samplesAA=fastAA=0;return}
 elapsedAA+=ms;samplesAA++
 if(elapsedAA<2600||samplesAA<10)return
 const avg=elapsedAA/samplesAA
 elapsedAA=samplesAA=0
 fastAA=avg<36?fastAA+1:0
 const next=avg>42?Math.max(-2,quality-1):fastAA>=3?Math.min(2,quality+1):quality
 if(next!==quality){quality=next;fastAA=0;resize()}
}
function smoothFrame(){
 if(!phone||quality<0)return
 const w=renderer.domElement.width,h=renderer.domElement.height
 if(!w||!h)return
 if(!filterAA){
  const pass=new T.Scene(),cam=new T.Camera(),origin=new T.Vector2()
  const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{frameTex:{value:null},px:{value:new T.Vector2()}},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   uniform sampler2D frameTex;
   uniform vec2 px;
   float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
   void main(){
    vec2 uv=gl_FragCoord.xy*px;
    vec3 center=texture2D(frameTex,uv).rgb;
    float mid=lum(center);
    vec2 d=px*.75;
    float nw=lum(texture2D(frameTex,uv+vec2(-d.x,d.y)).rgb);
    float ne=lum(texture2D(frameTex,uv+d).rgb);
    float sw=lum(texture2D(frameTex,uv-d).rgb);
    float se=lum(texture2D(frameTex,uv+vec2(d.x,-d.y)).rgb);
    float lo=min(mid,min(min(nw,ne),min(sw,se)));
    float hi=max(mid,max(max(nw,ne),max(sw,se)));
    if(hi-lo<max(.035,hi*.105)){gl_FragColor=vec4(center,1.);return;}
    vec2 dir=vec2(sw+se-nw-ne,nw+sw-ne-se);
    dir=px*clamp(dir/(min(abs(dir.x),abs(dir.y))+.024*(nw+ne+sw+se)+.008),-5.,5.);
    vec3 a=.5*(texture2D(frameTex,uv-dir/6.).rgb+texture2D(frameTex,uv+dir/6.).rgb);
    vec3 b=.5*a+.25*(texture2D(frameTex,uv-dir*.5).rgb+texture2D(frameTex,uv+dir*.5).rgb);
    float y=lum(b);
    gl_FragColor=vec4(mix(center,(y<lo||y>hi)?a:b,.86),1.);
   }`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;pass.add(quad)
  filterAA={pass,cam,origin,mat}
 }
 const {pass,cam,origin,mat}=filterAA
 let tex=mat.uniforms.frameTex.value
 if(!tex||tex.image.width!==w||tex.image.height!==h){
  tex?.dispose()
  tex=new T.FramebufferTexture(w,h)
  tex.minFilter=tex.magFilter=T.LinearFilter
  mat.uniforms.frameTex.value=tex
  mat.uniforms.px.value.set(1/w,1/h)
 }
 renderer.copyFramebufferToTexture(origin,tex)
 renderer.autoClear=false
 try{renderer.render(pass,cam)}finally{renderer.autoClear=true}
}

function resize(){
 $('value').textContent=percent+'%'
 camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix()
 renderer.setPixelRatio(percent/100*(phone?[.81,.86,.91,1,1.09][quality+2]:1)*Math.min(devicePixelRatio,phone?1.65:1.4,(phone?1140:2048)/Math.max(innerWidth,innerHeight)))
 renderer.setSize(innerWidth,innerHeight,false);refreshShadows=true
}
$('scale').oninput=()=>{percent=+$('scale').value;resize();try{localStorage.setItem('LinghaiSettings.scale',percent)}catch{}}
function surface(anim=false){
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true})
 m.shadowSide=T.DoubleSide
 m.customProgramCacheKey=()=>anim?'walking':'building'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{timeLH:clock,windLH:weather.wind,nightLH:weather.night,rainLH:weather.rain})
  for(const key in images)s.uniforms[key]={value:images[key]}
  s.vertexShader='attribute vec4 ink; varying vec4 enamel; varying vec3 posLH; uniform float timeLH,windLH;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   enamel=ink;
   vec4 worldLH=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    worldLH=instanceMatrix*worldLH;
   #endif
   posLH=(modelMatrix*worldLH).xyz;
   if(ink.a==36.){
    float u=clamp((posLH.x+3.485)/4.81,0.,1.);
    transformed.y+=u*(.9+windLH*.18)*(.21*sin(timeLH*3.9+position.x*3.2)+.09*sin(timeLH*6.+position.z*4.+position.x*4.));
    transformed.z+=u*.065*cos(timeLH*5.+position.x*4.);
   }
   if(ink.a==32.||ink.a==31.)transformed.x+=.075*windLH*sin(posLH.y*.61+timeLH*1.77)*smoothstep(.3,4.,position.z);
  `)
  if(anim)s.vertexShader=strideGLSL+s.vertexShader.replace('enamel=ink;', 'enamel=ink;transformed+=strideOffset(timeLH)*vec3(.01,-.01,.01);')
  s.fragmentShader='varying vec4 enamel;varying vec3 posLH;uniform float nightLH,rainLH;uniform sampler2D texSky,texBrick,texGrass,texStone;\n'+s.fragmentShader.replace('#include <lights_lambert_fragment>',`
   vec3 worldN=normalize((vec4(normal,0.)*viewMatrix).xyz);
   vec2 uvLH=abs(worldN.z)>.6?posLH.xy:(abs(worldN.x)>.6?posLH.yz:posLH.xz);
   int matLH=int(enamel.a+.5);
   vec3 baseLH=pow(enamel.rgb/255.,vec3(2.2));
   vec3 tileLH=texture2D(texStone,uvLH/2.65).rgb;
   float grainLH=fract(sin(dot(floor(uvLH*174.),vec2(12.9898,78.233)))*4375.5453)-.5;
   if(matLH==4||matLH==16)baseLH*=pow(texture2D(texGrass,uvLH/6.).rgb,vec3(1.32))*vec3(3.35,3.32,5.4);
   if(matLH==6||matLH==18)baseLH*=clamp(pow(texture2D(texBrick,uvLH/3.38).r,2.)*11.,.41,1.54);
   if(matLH==5)baseLH*=clamp(tileLH.r*tileLH.r*2.45,.44,1.37);
   if(matLH==3||matLH==13||matLH==8)baseLH*=.84+.27*tileLH.r+.09*grainLH;
   if(matLH==9)baseLH*=.93+.09*sin(uvLH.y*144.+sin(uvLH.x*12.))+.06*grainLH;
   if(matLH==40||matLH==41){
    vec2 p=fract(uvLH*9.);
    float lineLH=step(.91,max(p.x,p.y))*(1.-smoothstep(2.,7.,length(vViewPosition)));
    baseLH*=1.-lineLH*(matLH==40?.28:.085)+.08*grainLH;
   }
   diffuseColor.rgb=baseLH;
   #include <lights_lambert_fragment>
  `).replace('#include <opaque_fragment>',`
   vec3 gaze=normalize(posLH-cameraPosition);
   vec3 refLH=reflect(gaze,worldN);
   float rimLH=pow(1.-abs(dot(gaze,worldN)),3.);
   if(matLH==1||matLH==14||matLH==2||matLH==12){
    vec2 uvR=vec2(atan(refLH.x,refLH.y)/6.283185+.5,asin(clamp(refLH.z,-1.,1.))/3.141593+.5);
    vec3 envLH=pow(texture2D(texSky,uvR).rgb,vec3(2.2));
    envLH=mix(vec3(.135,.146,.12),envLH,smoothstep(-.09,.15,refLH.z));
    outgoingLight+=envLH*(.09+.27*rimLH)*(matLH==12?vec3(1.,.59,.14):vec3(.65,.86,1.));
   }
   if(matLH==36){
    vec2 fl=vec2((posLH.x+3.485)*30./4.81,(19.198-posLH.z)*20./3.21);
    vec2 stars[5];stars[0]=vec2(5.,5.);stars[1]=vec2(10.,2.);stars[2]=vec2(12.,4.);stars[3]=vec2(12.,7.);stars[4]=vec2(10.,9.);
    float mask=0.;
    for(int j=0;j<5;j++){
     vec2 b=stars[j],q=fl-b;
     float phi=j==0?-1.570796:atan(5.-b.y,5.-b.x);
     float ang=abs(fract((atan(q.y,q.x)-phi)*.795774715+.5)-.5)*1.25663706;
     float r=(j==0?3.:1.)*.30901699/max(.1,cos(ang-1.25663706));
     mask=max(mask,smoothstep(-.025,.025,r-length(q)));
    }
    outgoingLight=mix(vec3(.82,.004,.005),vec3(1.8,1.12,.015),mask)*(.68+.46*abs(worldN.y));
   }
   if(matLH==11)outgoingLight+=baseLH*(1.36+nightLH);
   if(matLH==1)outgoingLight+=nightLH*vec3(.49,.31,.095)*step(.42,fract(sin(floor(posLH.x/3.)*42.+floor(posLH.z/3.)*3.23)*316.));
   if(matLH==3||matLH==5||matLH==6)outgoingLight=outgoingLight*(1.-rainLH*.33)+rainLH*rimLH*.12;
   if(matLH==31||matLH==32||matLH==34)outgoingLight+=baseLH*.26;
   float dyLH=min(min(abs(posLH.y-116.81),abs(posLH.y-164.7)),abs(posLH.y-212.49));
   if(posLH.x>151.16&&posLH.x<231.04&&dyLH<8.91&&posLH.z<19.7){
    float hLH=mod(posLH.z-.24,3.28);
    float dxLH=mod(posLH.x-191.1,3.59)-1.795;
    float fLH=.33+.28*max(0.,cos(dxLH*1.05))+.48*smoothstep(4.,8.85,dyLH);
    if(matLH==14)outgoingLight+=vec3(.84,.94,1.);
    outgoingLight=mix(outgoingLight,baseLH*(fLH+max(0.,worldN.z)*.15)*vec3(1.13,1.05,.94),.59)+baseLH*vec3(.14,.13,.12);
    outgoingLight*=.74+.26*smoothstep(0.,.45,hLH);
    if(hLH<.08&&dyLH>1.46){
     vec2 qLH=abs(vec2(abs(dxLH)-1.,dyLH-3.76))-vec2(.46,1.02);
     outgoingLight*=.48+.52*smoothstep(-.12,.48,max(qLH.x,qLH.y));
    }
   }
   #include <opaque_fragment>
  `)
 }
 return m
}
function matrix(t){return new T.Matrix4().compose(new V(t[0]/100,-t[1]/100,t[2]/100),new T.Quaternion(-t[3],t[4],-t[5],t[6]).normalize(),new V(...t.slice(7)))}
function mesh(record,buf){
 const [name,kind,off,n,count,origin,step,instances]=record
 if(!count||!instances.length)return
 const geo=new T.BufferGeometry(),u=new Uint16Array(buf,off,n*5),bytes=new Uint8Array(buf,off,n*10),p=new Float32Array(n*3),ink=new Uint8Array(n*4)
 for(let i=0;i<n;i++){
  for(let j=0;j<3;j++)p[i*3+j]=origin[j]+u[5*i+j]*step[j]
  for(let j=0;j<4;j++)ink[i*4+j]=bytes[i*10+j+6]
 }
 const I=n<65536?Uint16Array:Uint32Array,indices=new I(buf,(off+n*10+3)&~3,count).slice()
 geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('ink',new T.BufferAttribute(ink,4))
 geo.setIndex(new T.BufferAttribute(indices,1));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
 const mats=instances.map(matrix)
 prepareFloor(name,p,indices,mats,geo.boundingBox)
 if(name.startsWith('ArborContacts'))return
 const inst=mats.length>1
 const animated=name.startsWith('StudentsCine')
 if(animated){
  const a=new Uint16Array(buf,(off+Math.ceil(n*10/4)*4+indices.byteLength+3)&~3,n*16)
  for(let k=0;k<8;k++){
   const values=new Uint16Array(n*2)
   for(let i=0;i<n;i++){values[2*i]=a[16*i+k*2];values[2*i+1]=a[16*i+k*2+1]}
   geo.setAttribute('U'+k,new T.Float16BufferAttribute(values,2))
  }
  geo.boundingSphere.radius+=8
 }
 const obj=inst?new T.InstancedMesh(geo,material,mats.length):new T.Mesh(geo,animated?strideMat:material)
 obj.name=name;obj.matrixAutoUpdate=false
 obj.castShadow=!/^(ResPane|ResSigns|ResHallTrim|Film|LHDShutter|SoftNets|Skyline|Horizon|Town|Blade|Flower|ArborFar)/.test(name)
 obj.receiveShadow=true
 if(!inst)obj.matrix.copy(mats[0]);else obj.frustumCulled=false
 let reduced=null
 if(count>18000&&!animated&&!/ResBody|ArborSilk/.test(name)){
  const copy=[],a=new V(),b=new V(),c=new V()
  const threshold=/ResSigns/.test(name)?.0006:.012
  for(let i=0;i<count;i+=3){
   a.fromArray(p,indices[i]*3);b.fromArray(p,indices[i+1]*3);c.fromArray(p,indices[i+2]*3)
   if(b.sub(a).cross(c.sub(a)).lengthSq()>threshold*threshold)copy.push(indices[i],indices[i+1],indices[i+2])
  }
  if(copy.length<count*.75)reduced=new T.BufferAttribute(new I(copy),1)
 }
 const bounds=mats.map(m=>geo.boundingSphere.clone().applyMatrix4(m))
 const max=/^Res(Stuff|BodyQuiet|BodyBath|Signs|HallTrim)/.test(name)?(phone?13:22):kind==='blade'?15:kind==='flower'?45:kind==='extra'?(phone?49:85):kind==='bush'?125:kind==='tree'?(phone?195:355):/^(Film|LHD)/.test(name)?105:800
 batches.push({obj,reduced,full:geo.index,bounds,mats,inst,max,name,kind});scene.add(obj)
}
let strideMat,pending
const parts={"detail": [["g1_detail_0_0", "g1_detail_0_1", "g1_detail_0_2"], ["g1_detail_1_0", "g1_detail_1_1"], ["g1_detail_2_0", "g1_detail_2_1", "g1_detail_2_2"], ["g1_detail_3_0", "g1_detail_3_1", "g1_detail_3_2"], ["g1_detail_4_0", "g1_detail_4_1", "g1_detail_4_2"], ["g1_detail_5_0"]], "entry": [["g1_entry_0_0", "g1_entry_0_1", "g1_entry_0_2"], ["g1_entry_1_0", "g1_entry_1_1", "g1_entry_1_2"], ["g1_entry_2_0"]], "grounds": [["g1_grounds_0_0", "g1_grounds_0_1", "g1_grounds_0_2"], ["g1_grounds_1_0"], ["g1_grounds_2_0", "g1_grounds_2_1"], ["g1_grounds_3_0", "g1_grounds_3_1"], ["g1_grounds_4_0", "g1_grounds_4_1", "g1_grounds_4_2"], ["g1_grounds_5_0", "g1_grounds_5_1", "g1_grounds_5_2"], ["g1_grounds_6_0", "g1_grounds_6_1", "g1_grounds_6_2"], ["g1_grounds_7_0", "g1_grounds_7_1", "g1_grounds_7_2"], ["g1_grounds_8_0", "g1_grounds_8_1"], ["g1_grounds_9_0", "g1_grounds_9_1"]], "life": [["g1_life_0_0", "g1_life_0_1"], ["g1_life_1_0", "g1_life_1_1", "g1_life_1_2"], ["g1_life_2_0"], ["g1_life_3_0", "g1_life_3_1"], ["g1_life_4_0", "g1_life_4_1", "g1_life_4_2", "g1_life_4_3"], ["g1_life_5_0", "g1_life_5_1"], ["g1_life_6_0", "g1_life_6_1", "g1_life_6_2"], ["g1_life_7_0"], ["g1_life_8_0", "g1_life_8_1"], ["g1_life_9_0"], ["g1_life_10_0", "g1_life_10_1", "g1_life_10_2"], ["g1_life_11_0", "g1_life_11_1"], ["g1_life_12_0"]], "upper": [["g1_upper_0_0", "g1_upper_0_1", "g1_upper_0_2"], ["g1_upper_1_0"]]} 
const pieces=new Map(),inflight=new Map()
function piece(id,data){if(inflight.has(id))pieces.set(id,data)}
function getPiece(id){
 if(pieces.has(id))return Promise.resolve()
 if(inflight.has(id))return inflight.get(id)
 const task=(async()=>{
  for(let i=0;i<4;i++){
   if(i)await new Promise(r=>setTimeout(r,600*2**i))
   if(pieces.has(id))return
   const tag=document.createElement('script')
   tag.src=id+'.js'+(i?'?retry='+i:'')
   await new Promise(done=>{
    const timer=setTimeout(done,24000)
    tag.onload=tag.onerror=()=>{clearTimeout(timer);done()}
    document.head.appendChild(tag)
   })
   tag.remove()
   if(pieces.has(id))return
  }
  throw Error('网络中断 '+id)
 })().finally(()=>inflight.delete(id))
 inflight.set(id,task);return task
}
async function group(name,label){
 const list=parts[name],total=list.length
 while(list.length){
  const files=list[0]
  const ui=ready?$('streamInfo'):$('phase')
  ui.textContent=label+' '+(total-list.length+1)+'/'+total
  for(let k=0;k<files.length;k+=3)await Promise.all(files.slice(k,k+3).map(getPiece))
  const bin=atob(files.map(f=>pieces.get(f)).join('')),b=new Uint8Array(bin.length)
  for(let i=0;i<b.length;i++)b[i]=bin.charCodeAt(i)
  let buf
  try{buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
  finally{files.forEach(f=>pieces.delete(f))}
  const bytes=new Uint8Array(buf),cut=bytes.indexOf(10)
  const records=JSON.parse(new TextDecoder().decode(bytes.subarray(0,cut))),raw=buf.slice(cut+1)
  for(const rec of records){
   const prev=batches.length
   mesh(rec,raw)
   if(ready&&prev<batches.length)batches[prev].obj.visible=false
   if(phone&&ready)await new Promise(r=>setTimeout(r,5))
  }
  list.shift()
 }
}
function script(name){
 return new Promise((yes,no)=>{
  const tag=document.createElement('script');tag.src=name+'.js'
  tag.onload=()=>{tag.remove();yes()};tag.onerror=()=>no(Error('缺少 '+name+'.js'));document.head.appendChild(tag)
 })
}
async function album(){
 await script('photos')
 const [points,uv,slot,t]=gallery
 for(let i=0;i<10;i++){
  const geo=new T.BufferGeometry(),ids=slot.map((v,j)=>v===i+20?j:-1).filter(j=>j>=0)
  geo.setAttribute('position',new T.Float32BufferAttribute(ids.flatMap(j=>points[j].flat()),3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(ids.flatMap(j=>uv[j].flat()),2))
  const map=new T.TextureLoader().load(photos['photo'+i])
  map.colorSpace=T.SRGBColorSpace
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}))
  o.applyMatrix4(matrix(t));scene.add(o)
 }
}
function visible(force){
 camera.updateMatrixWorld()
 viewFrustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const hallY=[116.81,164.7,212.49].find(a=>Math.abs(y-a)<8.68)
 const inside=hallY!==undefined&&x>151.25&&x<230.96&&eye<19.8
 if(inside!==oldInside){force=true;oldInside=inside}
 const lesson=x>80&&x<101&&y>-15&&y<11&&eye<14.95
 for(const b of batches){
  const {obj,bounds,mats,inst,max,kind,name}=b
  if(inside&&kind!=='lodging'&&!(Math.abs(x-173.15)<3.5||Math.abs(x-209.05)<3.5||x<153||x>229)||lesson&&/^(Res|Arbor|Town|SouthGate|EastGate|GalleryOff|Students|Film|Canteen|Hoops|Dome|Sculpture)/.test(name)){obj.visible=false;continue}
  let n=0,nearest=1e8
  for(let j=0;j<mats.length;j++){
   const s=bounds[j],d=camera.position.distanceTo(s.center)-s.radius
   if(d>max)continue
   if(kind==='lodging'&&!inside&&d>105&&/Flights/.test(name))continue
   if(!inst&&d>(phone?42:85)&&/^(Desks|Room|LHDTutor|LHDStudy|Stair|LHDCycad)/.test(name))continue
   if(!inst&&/^(SouthGate|EastGate|ArborPorch)/.test(name)&&d>(phone?132:220))continue
   if(kind==='lodging'){
    const loc=mats[j].elements
    if(inside){
     if(Math.abs(loc[13]-hallY)>11)continue
     if(!/Flights|Roof/.test(name)&&Math.abs(loc[14]+1.56-eye)>2.38)continue
     if(/ResStuff(Cotton|Joinery)|ResBodyQuiet/.test(name)&&Math.abs(loc[12]-x)>(phone?5.4:8.5))continue
    }else{
     if(/ResStuff|ResSigns|ResHallTrim|ResBodyQuiet|ResBodyBath/.test(name)&&Math.abs(loc[14]+1.56-eye)>2.7)continue
     if(/ResStuff|ResBodyQuiet/.test(name)&&d>6)continue
    }
   }
   if(inst){
    if(kind==='lodging'&&/Res(Stuff|BodyQuiet|BodyBath|Signs|HallTrim)/.test(name)&&Math.abs(s.center.z-eye)>3.5&&d>1)continue
    if(!viewFrustum.intersectsSphere(s)&&d>(obj.castShadow?21:0))continue
    obj.setMatrixAt(n,mats[j])
   }
   nearest=Math.min(nearest,d);n++
  }
  if(b.reduced){
   const low=nearest>(name.startsWith('Res')?12:phone?24:50)
   if(low!==b.low){obj.geometry.setIndex(low?b.reduced:b.full);b.low=low}
  }
  obj.visible=n>0
  if(inst){obj.count=n;obj.instanceMatrix.needsUpdate=true}
 }
 if(force||lastShadow.distanceTo(camera.position)>10){
  lastShadow.copy(camera.position)
  light.target.position.set(x,y,Math.min(eye,18))
  light.position.copy(light.target.position).add(new V(74*Math.cos((hours-6)*Math.PI/12),-49,Math.max(12,78*Math.sin((hours-6)*Math.PI/12))))
  light.target.updateMatrixWorld()
  renderer.shadowMap.needsUpdate=true
 }
}
let prev=0,lastCheck=0,oldYaw=9,oldPitch=9,oldInside=null
function frame(t){
 requestAnimationFrame(frame)
 if(document.hidden||vertical()||phone&&t-prev<(menu?240:29))return
 tuneAA(t-prev)
 const dt=limit((t-prev)*.001,0,.075);prev=t
 if(!menu)walk(dt)
 if(!menu){clock.value+=dt;play(dt)}sky.position.copy(camera.position)
 if(t-lastCheck>110||Math.abs(yaw-oldYaw)+Math.abs(pitch-oldPitch)>.09){
  visible((speedTime&&Math.floor(t/700)!==Math.floor(lastCheck/700))||refreshShadows);refreshShadows=false;oldYaw=yaw;oldPitch=pitch;lastCheck=t
 }
 renderer.render(scene,camera);smoothFrame()
}
async function start(){
 renderer=new T.WebGLRenderer({canvas:$('view'),antialias:!phone,powerPreference:'high-performance',logarithmicDepthBuffer:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=phone?T.PCFShadowMap:T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
 scene=new T.Scene();scene.background=new T.Color(0xc1dae9);scene.fog=new T.FogExp2(0xc8dae2,.0021)
 camera=new T.PerspectiveCamera(70,1,.041,1450);camera.up.set(0,0,1);resize()
 window.addEventListener('resize',resize)
 light=new T.DirectionalLight(0xffe7c3,3.33);light.castShadow=true
 const s=phone?1024:3072;light.shadow.mapSize.set(s,s)
 Object.assign(light.shadow.camera,{left:-52,right:52,top:52,bottom:-52,near:4,far:221})
 light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.00014;light.shadow.normalBias=.012
 const hemi=skyFill=new T.HemisphereLight(0xdcedff,0xffe6c1,1.46);hemi.position.set(0,0,1)
 scene.add(light,light.target,hemi)
 const loader=new T.TextureLoader()
 await Promise.all(Object.entries({texGrass:'grass_ground',texStone:'tiles',texBrick:'brick_pavement_02',texSky:'skywalk'}).map(async([k,f])=>{
  const img=images[k]=await loader.loadAsync(textures[f]);img.wrapS=img.wrapT=T.RepeatWrapping;img.anisotropy=phone?2:4
 }))
 sky=new T.Mesh(new T.SphereGeometry(950,88,48),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{sky:{value:images.texSky},rain:weather.rain,night:weather.night},vertexShader:'varying vec2 sphereUV;void main(){sphereUV=vec2(.25-uv.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 sphereUV;uniform sampler2D sky;uniform float night,rain;void main(){float elevation=sin((sphereUV.y-.5)*3.14159265);vec3 skyC=texture2D(sky,sphereUV).rgb;gl_FragColor=vec4(mix(vec3(.87,.9,.92),mix(skyC,vec3(.52,.57,.61),rain*.88),smoothstep(0.,.19,elevation))*(1.-night*.86),1.);}' }))
 sky.rotation.x=Math.PI*.5;sky.renderOrder=-100;scene.add(sky);material=surface();strideMat=surface(true)
 $('phase').textContent='进入 107 寝室'
 document.querySelector('progress').value=3
 if(!window.DecompressionStream)throw Error('请用新版 Safari 或 Chrome 打开')
 while(true){
  try{await group('entry','进入寝室');break}
  catch(e){console.error(e);$('phase').textContent='连接中断 · 点击继续加载';await new Promise(done=>$('loading').onclick=done);$('loading').onclick=null}
 }
 document.querySelector('progress').value=5
 startPlay();visit(12);walk(0);visible(true);sky.position.copy(camera.position);renderer.render(scene,camera)
 $('loading').hidden=true;ready=true
 tell(phone?'左手移动 · 右手转向 · 双击跳跃起飞':'单击画面转头 · M 选择地点 · Esc 设置')
 requestAnimationFrame(frame)
 const status=$('streamInfo')
 status.hidden=false
 const queue=[['grounds','教学楼和操场'],['detail','建筑细节'],['upper','楼层标识'],['life','树木和同学']]
 async function stream(){
  status.onclick=null
  while(queue.length){
   const [name,label]=queue[0]
   status.textContent='加载'+label+' · '+(5-queue.length)+'/4'
   try{await group(name,'加载'+label)}
   catch(e){console.error(e);status.textContent=label+'中断 · 点此续载';status.onclick=stream;return}
   queue.shift();visible(true)
   if(name==='grounds'){
    outside=true
    if(queued!==null)visit(queued)
    else tell('室外已开放 · 可通过地点前往操场')
   }
  }
  status.hidden=true
  album().catch(console.error)
 }
 stream()
}
start().catch(e=>{$('phase').textContent='加载失败 · '+e.message;console.error(e)})
