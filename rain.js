import * as T from 'three'
import {meshes} from './geometry.js'
import {terrainY,ground,prng} from './world.js'
import {inSports} from './sportsGround.js'
import {libraryGround} from './libraryGround.js'
import {schoolGround} from './schoolGround.js'
import {underfoot} from './underpass.js'

// A small, top-down height field, in world metres. It follows the camera in
// eight metre steps. Static geometry is never re-rendered into a GPU target.
const N=224, span=56, density=N/span
function makeSurface(){
 const pixels=new Float32Array(N*N)
 const map=new T.DataTexture(pixels,N,N,T.RedFormat,T.FloatType)
 map.magFilter=map.minFilter=T.NearestFilter
 map.generateMipmaps=false
 const origin=new T.Vector2(Infinity,Infinity),cache=new WeakMap()
 // Keep broad triangles only: roofs, eaves, balconies, paving and the bridge.
 // Wires and thin vertical faces should not create stripes of missing rain.
 function surfaces(mesh){
  let faces=cache.get(mesh)
  if(faces)return faces
  const p=mesh.geometry.attributes.position.array,i=mesh.geometry.index.array
  const list=[]
  for(let n=0;n<i.length;n+=3){
   const a=3*i[n],b=3*i[n+1],c=3*i[n+2]
   const x=p[a],z=p[a+2],dx=p[b]-x,dz=p[b+2]-z,ex=p[c]-x,ez=p[c+2]-z
   const det=dx*ez-dz*ex
   if(Math.abs(det)<.054)continue
   list.push(x,p[a+1],z,dx,p[b+1]-p[a+1],dz,ex,p[c+1]-p[a+1],ez,1/det)
  }
  faces=new Float32Array(list)
  cache.set(mesh,faces)
  return faces
 }
 function stamp(f){
  for(let k=0;k<f.length;k+=10){
   const x=f[k]-origin.x,z=f[k+2]-origin.y,dx=f[k+3],dz=f[k+5],ex=f[k+6],ez=f[k+8]
   const x0=Math.max(0,Math.ceil((x+Math.min(0,dx,ex))*density-.5))
   const x1=Math.min(N-1,Math.floor((x+Math.max(0,dx,ex))*density-.5))
   const z0=Math.max(0,Math.ceil((z+Math.min(0,dz,ez))*density-.5))
   const z1=Math.min(N-1,Math.floor((z+Math.max(0,dz,ez))*density-.5))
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
   }
  }
 }
 function update(x,z){
  const ox=8*Math.round(x/8)-span/2,oz=8*Math.round(z/8)-span/2
  if(ox===origin.x&&oz===origin.y)return
  origin.set(ox,oz)
  // Reuse the two triangular slopes of land.js instead of interpolating
  // across a ridge. The sports grounds and the sunken yards have their own
  // surfaces, as do the ramps at either end of the Calle Mayor underpass.
  const X=5*Math.floor(ox/5),Z=5*Math.floor(oz/5),grid=new Float32Array(14*14)
  for(let j=0;j<14;j++)for(let i=0;i<14;i++)grid[i+j*14]=terrainY(X+i*5,Z+j*5)-.022
  for(let j=0;j<N;j++){
   const pz=oz+(j+.5)/density,w=(pz-Z)*.2,b=Math.floor(w),v=w-b
   for(let i=0;i<N;i++){
    const px=ox+(i+.5)/density,h=(px-X)*.2,a=Math.floor(h),u=h-a,k=a+14*b
    let y=u<v?grid[k]*(1-v)+grid[k+14]*(v-u)+grid[k+15]*u:grid[k]*(1-u)+grid[k+1]*(u-v)+grid[k+15]*v
    if(px< -119&&px> -260&&pz< -995&&pz> -1175&&inSports(px,pz,0))y=ground(px,pz)
    if(px>48&&px<109&&pz< -1058&&pz> -1154)y=schoolGround(px,pz,libraryGround(px,pz,y))
    if(Math.abs(px+68.59)<21&&Math.abs(pz+985.895)<21)y=underfoot({},px,pz)
    pixels[i+j*N]=y
   }
  }
  for(const mesh of meshes){
   const {center,radius,detail}=mesh.userData
   if(detail===3||Math.abs(center.x-ox-span/2)>radius+span/2||Math.abs(center.z-oz-span/2)>radius+span/2)continue
   stamp(surfaces(mesh))
  }
  map.needsUpdate=true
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
 mesh.userData.hideFromWater=true
 mesh.frustumCulled=mesh.castShadow=mesh.visible=false
 mesh.raycast=()=>{}
 mesh.renderOrder=10
 scene.add(mesh)
 return intensity=>{
  mesh.visible=intensity>.001
  geometry.instanceCount=Math.floor(count*intensity)
 }
}

export function createRain(scene,soft=false){
 const surface=makeSurface(),random=prng(30354),wind=new T.Vector2()
 const shared={wind:{value:wind},clock:{value:0},rain:{value:0},surface:{value:surface.map},origin:{value:surface.origin}}
 const near=makeBand(scene,shared,[1.32,8.8,20.5],soft?3700:7100,random)
 const far=makeBand(scene,shared,[9.8,21.,47.5],soft?5700:12900,random)
 let active=false
 return (w,camera,player,dt)=>{
  const amount=Math.max(0,Math.min(w.rain,1))
  const intensity=Math.pow(amount,.74)
  near(intensity);far(intensity)
  if(intensity<=.001){active=false;return}
  surface.update(camera.position.x,camera.position.z)
  const blend=active?1-Math.exp(-4.2*Math.max(0,dt)):1
  wind.x+=(w.wx-wind.x)*blend
  wind.y+=(w.wz-wind.y)*blend
  shared.clock.value=(w.time%64)/64
  shared.rain.value=amount
  active=true
 }
}
