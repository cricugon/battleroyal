import * as T from 'three'
import {materials} from './geometry.js'
import {townReflection} from './reflection.js'
import {graphics} from './quality.js'
import {dampMaterials} from './surfaces.js'
import {prng,meshHeight,clamp} from './world.js'
import {insideChurch} from './shared/church.js'

// Microrelief, film distortion and drop seeds. Tileable, generated once.
function microRelief(){
 const n=256,rand=prng(2418),map=new Uint8Array(4*n*n)
 const grid=Float32Array.from({length:n*n},rand)
 const get=(x,y,k)=>grid[(x&(k-1))+((y&(k-1))*n)]
 function value(x,y,k){
  x*=k/n;y*=k/n
  let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  a*=a*(3-2*a);b*=b*(3-2*b)
  return (1-b)*((1-a)*get(i,j,k)+a*get(i+1,j,k))+b*((1-a)*get(i,j+1,k)+a*get(i+1,j+1,k))
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+y*n)
  const f=.37*value(x,y,4)+.27*value(x,y,8)+.20*value(x,y,16)+.10*value(x,y,32)+.06*value(x,y,64)
  map[i]=Math.round(255*clamp(.5+(f-.5)*1.33))
  map[i+1]=Math.floor(rand()*256);map[i+2]=Math.floor(rand()*256);map[i+3]=Math.floor(rand()*256)
 }
 const tex=new T.DataTexture(map,n,n)
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}

const params=`
 varying vec3 dampPoint;
 uniform sampler2D wetMap,reflectedTown;
 uniform mat4 mirrorProject;
 uniform vec4 water;
 uniform vec3 skyTint;
 uniform vec2 breeze;
 // Each cell hosts an expanding ring at a jittered point and time.
 vec3 dropRing(vec2 cell, float time){
   vec3 seed=texture2D(wetMap,(floor(cell)+.5)/256.).gba;
   vec2 offset=fract(cell)-(.27+.46*seed.xy);
   float age=fract(time+seed.z);
   float r=length(offset);
   float dist=(r-.255*age);
   float shape=(1.-age)*smoothstep(.0,.13,age)*(1.-smoothstep(.0,.05,abs(dist)));
   return vec3(offset/max(r,.012)*shape*sin(dist*86.),shape);
 }
`
const gloss=`
 if(water.x>.003 && water.w<.5){
   outgoingLight*=mix(vec3(1.),vec3(.39,.435,.475),water.x*mix(.64,.86,clamp(solidSurface,0.,1.)));
 }else if(water.x>.003){
   vec2 stone=dampPoint.xz;
   vec3 line=cameraPosition-dampPoint;
   float range=length(line);
   vec3 V=line/range;
   vec3 groundNormal=normalize(cross(dFdx(dampPoint),dFdy(dampPoint)));
   if(groundNormal.y<0.)groundNormal=-groundNormal;
   float grade=length(groundNormal.xz);
   float level=1.-smoothstep(.05,.25,grade);
   float grazing=pow(1.-clamp(dot(V,groundNormal),.0,1.),3.);
   float nearStreet=1.-smoothstep(27.,78.,range);
   float wetness=water.x;
   float depression=texture2D(wetMap,stone*.077).r*.69
        +texture2D(wetMap,mat2(.79,-.61,.61,.79)*stone*.194).r*.24
        +texture2D(wetMap,stone*.63).r*.07;
   float film=smoothstep(.86-.46*wetness,1.08-.46*wetness,depression);
   float pools=smoothstep(.96-.425*wetness,1.01-.425*wetness,depression)*level;
   float seal=clamp(solidSurface,0.,1.);
   float wash=wetness*mix(.60,.82,seal)+.16*film;
   outgoingLight*=mix(vec3(1.),vec3(.39,.435,.475),wash);
   if(seal>.025 && nearStreet>.0){
    vec2 rough=texture2D(wetMap,stone*.089).gb-.5;
    vec2 smallWaves=texture2D(wetMap,stone*.21-breeze).bg-.5;
    vec3 drops=vec3(0.);
    if(water.y>.025 && range<15.){
     drops=dropRing(stone*1.89,water.z*1.78)+dropRing(stone*2.39+7.,water.z*2.04);
     drops*=water.y*(1.-smoothstep(6.,15.,range));
    }
    vec4 mirror=mirrorProject*vec4(dampPoint,1.);
    vec2 uv=mirror.xy/max(.01,mirror.w)*.5+.5;
    vec2 edge=min(uv,vec2(1.)-uv);
    float valid=water.w*smoothstep(.0,.066,min(edge.x,edge.y))*step(.01,mirror.w);
    vec2 distortion=rough*mix(.053,.0031,pools)+smallWaves*(.002+.014*water.y)+.025*drops.xy;
    vec3 reflection=texture2D(reflectedTown,uv+distortion,1.9-1.6*pools).rgb;
    reflection=mix(skyTint*.52,reflection,valid);
    float fresnel=.127+.58*grazing;
    float sheen=(.155+.32*film+.52*pools)*wetness*seal*nearStreet;
    outgoingLight=mix(outgoingLight,reflection,clamp(sheen*fresnel+.144*pools*seal*nearStreet,0.,.75));
    outgoingLight+=.143*skyTint*drops.z*seal*wetness*(.38+.62*film);
    vec3 R=reflect(-V,normalize(groundNormal+vec3(distortion.x,.0,distortion.y)));
    float highlight=pow(max(0.,dot(R,normalize(vec3(-31.,62.,55.)))),105.);
    outgoingLight+=vec3(1.,.945,.84)*highlight*sheen*sunStrength*.58;
   }
 }
`
function bind(mat,uniforms,surface){
 const prior=mat.onBeforeCompile.bind(mat),cache=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>cache+'-wet-'+surface
 mat.onBeforeCompile=sh=>{
  prior(sh)
  Object.assign(sh.uniforms,uniforms)
  sh.vertexShader='varying vec3 dampPoint;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   dampPoint=(modelMatrix*vec4(transformed,1.)).xyz;`)
  sh.fragmentShader=params+'uniform float sunStrength;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
   'float solidSurface='+surface+';\n'+gloss+'\n#include <opaque_fragment>')
 }
}

export function wetStreets(scene,renderer,floor,soft){
 const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4(),clip=new T.Plane()
 const q=new T.Vector4(),c=new T.Vector4(),up=new T.Vector3(0,1,0)
 const target=new T.WebGLRenderTarget(1,1,
    {minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const uniforms={
  wetMap:{value:microRelief()},reflectedTown:{value:null},
  mirrorProject:{value:projection},water:{value:new T.Vector4()},
  skyTint:{value:scene.fog.color},breeze:{value:new T.Vector2()},sunStrength:{value:0}
 }
 bind(floor.children[0].material,uniforms,
 'max(concrete,max(.10*lot.b,.12*lot.g)+smoothstep(.26,.64,roadway.r)*(1.-max(max(lot.g,lot.b),lot.r)))')
 for(const [key,seal] of Object.entries({curb:'.68',worn:'.68',pattern:'.63',sewer:'.73',tennisCourt:'.78',multiCourt:'.96',terraceFloor:'.71',footballField:'.025',sandy:'.035'})){
  if(materials[key])bind(materials[key],uniforms,seal)
 }
 const porous=['tile','plaster','brick','old','rock','stone','wood','schoolBrick','yardWall'].map(k=>materials[k]).filter(Boolean)
 let town
 let last=-1e9,valid=false,lastDirect=0,lastWet=0
 const stamp=new T.Vector3(),heading=new T.Quaternion()
 return (w,camera,p,direct)=>{
  const {wet,rain,time}=w
  const water=uniforms.water.value
  uniforms.breeze.value.set(-time*.021,time*.011)
  uniforms.sunStrength.value=direct
  dampMaterials(wet)
  for(const mat of porous)mat.color.setScalar(1-.176*wet)
  water.set(wet,rain,time%100,0)
  const levelOfDetail=graphics.reflections
  if(!levelOfDetail&&target.width>1){
   target.setSize(1,1)
   uniforms.reflectedTown.value=null
  }
  // Prepare the reflection shader and buffers on loading or first enabling
  // the setting, so the first shower does not incur a compilation stall.
  if(!levelOfDetail||(wet<.04&&town)||p.tunnel||insideChurch(p)||p.pitch>.59){
   valid=false;return
  }
  const width=levelOfDetail===2?768:soft?208:400
  if(target.width!==width){target.setSize(width,Math.round(width*.625));valid=false}
  const clock=performance.now()
  const distance=stamp.distanceToSquared(camera.position),turn=Math.abs(heading.dot(camera.quaternion))
  const fov=Math.min(118,camera.fov*1.18+6)
  const changed=distance>.025||turn<.9994||Math.abs(mirror.fov-fov)>3
  const relight=Math.abs(lastDirect-direct)>.08||Math.abs(lastWet-wet)>.07
  // Reproject while moving. A stationary view can reuse the same capture
  // until the lighting changes. Ripples still run at full frame rate.
  if(!valid||distance>16||turn<.97||camera.aspect!==mirror.aspect||
     (changed&&clock-last>(soft?260:levelOfDetail===2?40:84))||(relight&&clock-last>480)){
   last=clock
   lastDirect=direct;lastWet=wet
   stamp.copy(camera.position);heading.copy(camera.quaternion)
   const level=meshHeight(p.x,p.z)-.024
   mirror.position.copy(camera.position);mirror.position.y=2*level-camera.position.y
   mirror.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ')
   mirror.fov=fov;mirror.aspect=camera.aspect
   mirror.near=.085;mirror.far=105
   mirror.updateProjectionMatrix();mirror.updateMatrixWorld()
   projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   // Oblique near plane clips the underside of walls (Lengyel).
   clip.set(up,-level+.016).applyMatrix4(mirror.matrixWorldInverse)
   c.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
   const e=mirror.projectionMatrix.elements
   q.set(Math.sign(c.x)/e[0],Math.sign(c.y)/e[5],-1,(1+e[10])/e[14])
   const denom=c.dot(q)
   if(denom<=.001){valid=false;return}
   c.multiplyScalar(2/denom)
   e[2]=c.x;e[6]=c.y;e[10]=c.z+1;e[14]=c.w
   const dest=renderer.getRenderTarget(),shadows=renderer.shadowMap.needsUpdate
   town??=townReflection(scene.fog.color)
   renderer.shadowMap.needsUpdate=false
   try{
    renderer.setRenderTarget(target);renderer.clear();renderer.render(town(p.x,p.z,direct),mirror)
    valid=true
   }finally{
    renderer.setRenderTarget(dest);renderer.shadowMap.needsUpdate=shadows
    uniforms.reflectedTown.value=target.texture
   }
  }
  if(wet>=.04)water.w=+valid
 }
}
