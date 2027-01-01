import * as T from 'three'
import {meshes} from './geometry.js'
import {terrainY,ground,prng} from './world.js'
import {inSports} from './sportsGround.js'
import {libraryGround} from './libraryGround.js'
import {schoolGround} from './schoolGround.js'
import {underfoot} from './underpass.js'
import {churchCover} from './shared/church.js'
import {inVega} from './shared/vega.js'
import {huntTowers,towerRoofY} from './shared/huntTowers.js'
import {CABIN} from './shared/cabin.js'
import {turnVector} from './shared/furniture.js'
import {coopRoofY} from './shared/coop.js'
import {aviaryRoofY} from './shared/aviary.js'
import {pigBarn,barnLocal} from './shared/pigBarn.js'
import {boleaPlots} from './shared/boleaPlots.js'
import {homeFrame,homePlan,worldPoint} from './shared/homes.js'
import {homeRoofY,roofs,threshold} from './boleaHomeRoof.js'

// A small, top-down height field, in world metres. It follows the camera in
// eight metre steps. Static geometry is never re-rendered into a GPU target.
const N=224, span=56, density=N/span
function makeSurface(){
 const map=new T.DataTexture(new Float32Array(N*N),N,N,T.RedFormat,T.FloatType)
 map.magFilter=map.minFilter=T.NearestFilter
 map.generateMipmaps=false
 const origin=new T.Vector2(Infinity,Infinity),cache=new WeakMap()
 const grid=new Float32Array(14*14),outside={}
 let pixels=new Float32Array(N*N),pending,cabins,homes

 // Cache only broad faces. Chunk both the scan and the Float32 conversion
 // so that a dense building cannot monopolise the first rainy frame.
 function* surfaces(mesh){
  const p=mesh.geometry.attributes.position.array,i=mesh.geometry.index.array
  const faces=[],list=[]
  for(let n=0;n<i.length;){
   const end=Math.min(n+3*512,i.length)
   for(;n<end;n+=3){
    const a=3*i[n],b=3*i[n+1],c=3*i[n+2]
    const x=p[a],z=p[a+2],dx=p[b]-x,dz=p[b+2]-z,ex=p[c]-x,ez=p[c+2]-z
    const det=dx*ez-dz*ex
    if(Math.abs(det)<.054)continue
    list.push(x,p[a+1],z,dx,p[b+1]-p[a+1],dz,ex,p[c+1]-p[a+1],ez,1/det)
   }
   if(list.length){faces.push(new Float32Array(list));list.length=0}
   yield
  }
  cache.set(mesh,faces)
  return faces
 }

 // Exclusive bounds of a newly exposed rectangle in the back buffer.
 function* fill(ox,oz,X,Z,left,top,right,bottom){
  // The same land triangles and special surfaces as the initial full pass.
  for(let j=top;j<bottom;j++){
   const pz=oz+(j+.5)/density,b=Math.floor((pz-Z)*.2),v=(pz-Z-b*5)*.2
   for(let i=left;i<right;i++){
    // Measure fractions from the cell itself, so a change of window cannot
    // change the rounding of a shared sample.
    const px=ox+(i+.5)/density,a=Math.floor((px-X)*.2),u=(px-X-a*5)*.2,k=a+14*b
    let y=u<v?grid[k]*(1-v)+grid[k+14]*(v-u)+grid[k+15]*u:grid[k]*(1-u)+grid[k+1]*(u-v)+grid[k+15]*v
    if(px< -119&&px> -260&&pz< -995&&pz> -1175&&inSports(px,pz,0))y=ground(px,pz)
    if(px>48&&px<109&&pz< -1058&&pz> -1154)y=schoolGround(px,pz,libraryGround(px,pz,y))
    if(Math.abs(px+68.59)<21&&Math.abs(pz+985.895)<21)y=underfoot(outside,px,pz)
    const cover=churchCover(px,pz)
    if(cover!=null)y=Math.max(y,cover)
    pixels[i+j*N]=y
   }
   yield
  }

  const cx=ox+(left+right)/(2*density),cz=oz+(top+bottom)/(2*density)
  const rx=(right-left)/(2*density),rz=(bottom-top)/(2*density)
  // Las cubiertas de las dos naves no pertenecen a los lotes del casco.
  if(Math.abs(cx-pigBarn.x)<rx+64&&Math.abs(cz-pigBarn.z)<rz+48){
   for(let j=top;j<bottom;j++){
    const z=oz+(j+.5)/density
    for(let i=left;i<right;i++){
     const q=barnLocal(ox+(i+.5)/density,z)
     if(Math.abs(q.x)<=61&&Math.abs(q.z)<=15.4)
      pixels[i+j*N]=pigBarn.y+6.55-.28*Math.abs(Math.abs(q.z)-7.5)
    }
    yield
   }
  }
  for(const tower of huntTowers){
   if(Math.abs(tower.x-cx)>rx+2.2||Math.abs(tower.z-cz)>rz+2.2)continue
   for(let j=top;j<bottom;j++){
    const z=oz+(j+.5)/density
    if(Math.abs(z-tower.z)>2.1)continue
    for(let i=left;i<right;i++){
     const roof=towerRoofY(tower,ox+(i+.5)/density,z)
     if(roof!=null)pixels[i+j*N]=roof
    }
   }
  }
  // Las casas de la Bolea cambian al construir y ampliar. Cada fila de
  // solares mira al lado contrario y la fachada es el origen de la cubierta.
  if(homes)for(const plot of boleaPlots){
   const home=homes[plot.id]
   if(!home?.level)continue
   const {depth}=homePlan(home.level),roof=roofs[home.level-1]
   const center=worldPoint(plot,0,-depth/2)
   if(Math.abs(center.x-cx)>rx+11||Math.abs(center.z-cz)>rz+11)continue
   const x0=Math.max(left,Math.ceil((center.x-11-ox)*density-.5))
   const x1=Math.min(right,Math.ceil((center.x+11-ox)*density-.5))
   const z0=Math.max(top,Math.ceil((center.z-11-oz)*density-.5))
   const z1=Math.min(bottom,Math.ceil((center.z+11-oz)*density-.5))
   const {x,z}=homeFrame(plot),{dx,dz}=plot.sign,y=ground(x,z)+threshold
   for(let j=z0;j<z1;j++){
    const b=oz+(j+.5)/density-z
    for(let i=x0;i<x1;i++){
     const a=ox+(i+.5)/density-x
     const height=homeRoofY(roof,a*dx+b*dz,b*dx-a*dz)
     if(height!=null)pixels[i+j*N]=y+height
    }
    if((j&15)===0)yield
   }
  }
  // Las cabañas son instancias móviles y no forman parte del mapa fijo.
  // Solo rasterizamos el tramo de cubierta que entra en esta franja.
  if(cabins)for(const list of Object.values(cabins))for(const {x,z,kind,rot} of list){
   // Las mismas coordenadas locales para el tejado y el vuelo del porche.
   const span=kind==='coop'?3.62:kind==='aviary'?1.21:6.06
   if(Math.abs(x-cx)>rx+span||Math.abs(z-cz)>rz+span)continue
   const x0=Math.max(left,Math.ceil((x-span-ox)*density-.5))
   const x1=Math.min(right,Math.ceil((x+span-ox)*density-.5))
   const z0=Math.max(top,Math.ceil((z-span-oz)*density-.5))
   const z1=Math.min(bottom,Math.ceil((z+span-oz)*density-.5))
   const {x:c,z:s}=turnVector(1,0,-(rot??0))
   for(let j=z0;j<z1;j++){
    const dz=oz+(j+.5)/density-z
    for(let i=x0;i<x1;i++){
     const dx=ox+(i+.5)/density-x
     const u=Math.abs(dx*c-dz*s),v=dx*s+dz*c
     if(kind==='coop'||kind==='aviary'){
      const roof=kind==='coop'?coopRoofY(u,v):aviaryRoofY(u,v,0)
      if(roof!=null)pixels[i+j*N]=roof
     }else if(u<=5.39&&Math.abs(v)<=5.03)pixels[i+j*N]=CABIN.top+CABIN.rise*(1-u/CABIN.halfX)+.22
     else if(v>5.03&&v<=6.06&&u<5.08)pixels[i+j*N]=3.05-(v-5.24)*.25
    }
   }
   yield
  }
  let work=0
  for(let m=0;m<meshes.length;m++){
   if((m&127)===127)yield
   const mesh=meshes[m],{center,radius,detail}=mesh.userData
   if(detail===3||Math.abs(center.x-cx)>radius+rx||Math.abs(center.z-cz)>radius+rz)continue
   const faces=cache.get(mesh)??(yield* surfaces(mesh))
   for(const f of faces)for(let k=0;k<f.length;k+=10){
    work+=12
    if(work>=2048){work=0;yield}
    const x=f[k]-ox,z=f[k+2]-oz,dx=f[k+3],dz=f[k+5],ex=f[k+6],ez=f[k+8]
    const x0=Math.max(left,Math.ceil((x+Math.min(0,dx,ex))*density-.5))
    const x1=Math.min(right-1,Math.floor((x+Math.max(0,dx,ex))*density-.5))
    const z0=Math.max(top,Math.ceil((z+Math.min(0,dz,ez))*density-.5))
    const z1=Math.min(bottom-1,Math.floor((z+Math.max(0,dz,ez))*density-.5))
    if(x1<x0||z1<z0)continue
    const inv=f[k+9]
    for(let j=z0;j<=z1;j++){
     const v=(j+.5)/density-z
     for(let i=x0;i<=x1;i++){
      const u=(i+.5)/density-x
      const a=(u*ez-v*ex)*inv,b=(v*dx-u*dz)*inv
      if(a<0||b<0||a+b>1)continue
      const offset=i+j*N
      pixels[offset]=Math.max(pixels[offset],f[k+1]+a*f[k+4]+b*f[k+7])
     }
     // A single large roof can cover most of a rectangle.
     work+=x1-x0+1
     if(work>=2048){work=0;yield}
    }
   }
  }
 }

 function* build(ox,oz){
  const X=5*Math.floor(ox/5),Z=5*Math.floor(oz/5)
  for(let j=0;j<14;j++){
   for(let i=0;i<14;i++)grid[i+j*14]=terrainY(X+i*5,Z+j*5)-.022
   yield
  }
  // An 8 m shift is exactly 32 texels. Copy the completed overlap, including
  // its roofs, then compute at most two non-overlapping strips.
  const dx=(ox-origin.x)*density,dz=(oz-origin.y)*density
  if(Math.abs(dx)>=N||Math.abs(dz)>=N){
   yield* fill(ox,oz,X,Z,0,0,N,N)
   return
  }
  const left=Math.max(0,-dx),right=Math.min(N,N-dx)
  const top=Math.max(0,-dz),bottom=Math.min(N,N-dz)
  for(let j=top;j<bottom;j++){
   const row=(j+dz)*N+dx
   pixels.set(map.image.data.subarray(row+left,row+right),j*N+left)
   if((j&31)===31)yield
  }
  if(dz)yield* fill(ox,oz,X,Z,0,dz>0?bottom:0,N,dz>0?N:top)
  if(dx)yield* fill(ox,oz,X,Z,dx>0?right:0,top,dx>0?N:left,bottom)
 }

 function update(x,z,loading,buildings,houses){
  if(cabins!==buildings||homes!==houses){
   cabins=buildings
   homes=houses
   pending=null
   origin.set(Infinity,Infinity)
  }
  const distance=(ox,oz)=>Math.max(Math.abs(x-ox-span/2),Math.abs(z-oz-span/2))
  const offset=distance(origin.x,origin.y)
  // Hysteresis around the 4 m midpoint also prevents restarting a pending
  // diagonal shift while straddling a boundary.
  if(offset<=4.75)return true
  if(!pending||distance(pending.ox,pending.oz)>(offset<16?4.75:10)){
   const ox=8*Math.round(x/8)-span/2,oz=8*Math.round(z/8)-span/2
   pending={ox,oz,steps:build(ox,oz)}
  }
  const deadline=performance.now()+.85
  // Only the loading screen may finish the initial field synchronously.
  // The batch cap also bounds work when the clock has coarse precision.
  for(let batch=0;loading||batch<320;batch++){
   if(pending.steps.next().done){
    const previous=map.image.data
    map.image.data=pixels
    pixels=previous
    origin.set(pending.ox,pending.oz)
    map.needsUpdate=true
    pending=null
    return true
   }
   if(!loading&&performance.now()>=deadline)break
  }
  // No valid surface yet on first entry or after a teleport.
  return offset<16
 }
 return {map,origin,update}
}

// A drop has a fixed world-space impact point and travels towards it at
// terminal speed. After impact the same quad becomes a ballistic spray.
// Only the periodic world-space volume wraps around the camera, so turning
// or moving cannot drag the falling drops across the screen.
const vertexShader=`
 attribute vec4 seed;
 uniform highp sampler2D surface;
 uniform vec2 origin,wind;
 uniform float clock,rain;
 uniform vec3 band;
 varying vec2 uvRain;
 varying float opacityRain,impact,variation;
 float heightAt(vec2 p){return texture2D(surface,(p-origin)/56.).r;}
 void main(){
  vec2 eye=cameraPosition.xz;
  float cycles=floor(23.+seed.z*15.);
  float phase=clock*cycles+seed.w;
  float turn=mod(floor(phase),cycles);
  float seconds=(1.-fract(phase))*(64./cycles)-.18;
  float spread=band.z;
  vec2 jitter=fract(vec2(turn*.618034,turn*.381965)*vec2(.73+seed.w,.55+seed.z));
  vec2 goal=eye+spread*(fract(seed.xy+jitter-eye/spread+.5)-.5);
  float top=heightAt(goal);
  vec2 drift=wind*(.36+.135*seed.w);
  vec3 velocity=vec3(drift.x,-5.75-3.48*seed.z,drift.y);
  vec3 drop=vec3(goal.x,top+.018,goal.y)-velocity*max(seconds,0.);
  float dist=length(drop-cameraPosition);
  float fade=(1.-smoothstep(.76*band.y,band.y,dist))*smoothstep(band.x*.62,band.x,dist);
  float fadeGoal=1.-smoothstep(.41*spread,.49*spread,length(goal-eye));
  // Fade out at the old field's edge while the next strip is being prepared.
  vec2 edge=abs(goal-origin-vec2(28.));
  fadeGoal*=1.-smoothstep(27.,28.,max(edge.x,edge.y));
  opacityRain=0.;
  gl_Position=vec4(3.,3.,3.,1.);
  if(fade*fadeGoal<.005)return;
  // A low drop cannot reappear under a roof once its incoming path hit it.
  float ceiling=heightAt(drop.xz);
  if(drop.y+.065<ceiling ||
     heightAt(drop.xz-drift*.36)>drop.y-velocity.y*.36 ||
     heightAt(drop.xz-drift*.90)>drop.y-velocity.y*.90)return;
  impact=seconds<0.?1.:0.;
  variation=fract(seed.z*17.53+seed.x*21.55+turn*.64);
  vec3 viewVelocity=mat3(viewMatrix)*velocity;
  vec4 eyeSpace=viewMatrix*vec4(drop,1.);
  if(eyeSpace.z>-.3)return;
  float pixel=-eyeSpace.z/projectionMatrix[1][1];
  float strength=fade*fadeGoal*(.50+.50*rain)*(.58+.42*seed.w);
  uvRain=position.xy;
  if(seconds>=0.){
   // Project a short segment of the trajectory, keeping the cross section
   // just wide enough to antialias at a distance.
   vec2 axis=viewVelocity.xy-viewVelocity.z*eyeSpace.xy/eyeSpace.z;
   vec2 side=vec2(-axis.y,axis.x)/max(.0001,length(axis));
   float width=max(.0031,pixel*.00225);
   float exposure=.016+.019*seed.w;
   eyeSpace.xyz-=viewVelocity*(.5-.5*position.y)*exposure;
   eyeSpace.xy+=side*position.x*width;
   opacityRain=strength*(.26+.27*seed.z);
  }else{
   if(dist>12.)return;
   float t=-seconds;
   float vy=.55+.38*seed.z;
   float rise=max(0.,vy*t-4.905*t*t);
   float span=.019+t*(.29+.32*variation);
   eyeSpace.y+=rise*(.42+.37*variation);
   eyeSpace.xy+=position.xy*vec2(span,.021+rise*.64);
   opacityRain=strength*.64*(1.-smoothstep(.041,.18,t));
  }
  gl_Position=projectionMatrix*eyeSpace;
 }
`
const fragmentShader=`
 varying vec2 uvRain;
 varying float opacityRain,impact,variation;
 void main(){
  vec2 q=uvRain;
  float alpha;
  if(impact>.5){
   // A narrow crown breaking into a pair of outward-moving droplets.
   vec2 d=vec2(abs(q.x)-(.41+variation*.29),q.y-(variation-.5)*q.x);
   float body=length(vec2(d.x*3.5,d.y*1.41))+step(variation,.27)*step(.0,q.x);
   float centre=length((q-vec2((variation-.5)*.49,.57-variation*.48))*vec2(5.5,1.74))+(1.-variation)*.69;
   alpha=(1.-smoothstep(.1,1.,min(body,centre)))*opacityRain;
  }else{
   alpha=opacityRain*(1.-smoothstep(.03,1.,abs(q.x)))
          *smoothstep(-1.,.32,q.y)*(1.-smoothstep(.55,1.,q.y));
  }
  gl_FragColor=vec4(.76,.87,.96,alpha);
  #include <colorspace_fragment>
 }
`
function makeBand(scene,shared,band,count,random){
 const geometry=new T.InstancedBufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 geometry.setIndex([0,1,2,0,2,3])
 const seeds=new Float32Array(count*4)
 for(let i=0;i<seeds.length;i++)seeds[i]=random()
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const material=new T.ShaderMaterial({
  uniforms:{...shared,band:{value:new T.Vector3(...band)}},
  vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,
  depthTest:true,depthWrite:false,toneMapped:false
 })
 material.forceSinglePass=true
 const mesh=new T.Mesh(geometry,material)
 mesh.name='Lluvia'
 mesh.frustumCulled=mesh.castShadow=mesh.visible=false
 mesh.raycast=()=>{}
 mesh.renderOrder=10
 scene.add(mesh)
 return (intensity,warm=false)=>{
  mesh.visible=warm||intensity>.001
  geometry.instanceCount=Math.floor(count*intensity)
 }
}

export function createRain(scene,soft=false){
 const surface=makeSurface(),random=prng(30354),wind=new T.Vector2()
 const shared={wind:{value:wind},clock:{value:0},rain:{value:0},surface:{value:surface.map},origin:{value:surface.origin}}
 const near=makeBand(scene,shared,[1.32,8.8,20.5],soft?3700:7100,random)
 const far=makeBand(scene,shared,[9.8,21.,47.5],soft?5700:12900,random)
 let active=false,lesson
 return (w,camera,player,dt,amountScale=1,loading=false)=>{
  const amount=Math.max(0,Math.min(w.rain,1))
  const intensity=Math.pow(amount,.74)
  // Even when spawning in sunshine, prepare the shader with zero instances.
  // Leave the height field until it is needed.
  if(intensity<=.001){near(0,loading);far(0,loading);active=false;return}
  const {x,z}=camera.position
  let cabins=inVega(x,z)?player?.cabins:undefined
  const demo=player?.woodRun?.kind==='hens'&&player.woodRun.demo
  if(demo){
   // La caseta de prácticas solo aparece para quien está con Axel.
   // Conservar la referencia para que no se recalcule el mapa cada fotograma.
   if(!lesson||lesson.source!==cabins||lesson.x!==demo.x||lesson.z!==demo.z){
    lesson={source:cabins,x:demo.x,z:demo.z,roofs:{...cabins,demo:[{kind:'coop',x:demo.x,z:demo.z}]}}
   }
   cabins=lesson.roofs
  }else lesson=undefined
  const homes=Math.abs(x+80)<140&&Math.abs(z+680)<100?player?.homes:undefined
  const ready=surface.update(x,z,loading,cabins,homes)
  const count=ready?Math.max(0,Math.min(1,intensity*amountScale)):0
  near(count);far(count)
  const blend=active?1-Math.exp(-4.2*Math.max(0,dt)):1
  wind.x+=(w.wx-wind.x)*blend
  wind.y+=(w.wz-wind.y)*blend
  shared.clock.value=(w.time%64)/64
  shared.rain.value=amount
  active=true
 }
}
