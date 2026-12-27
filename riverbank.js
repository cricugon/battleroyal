import {chunk,face,blob,frame,tint,tube,materials} from './geometry.js'
import {prng,meshHeight} from './world.js'
import {RIVER_WATER,streamX} from './shared/river.js'
import {riverParking} from './shared/povedillaScenery.js'
import {ripples} from './arquilloWater.js'

// Sin una segunda cámara. Las dos corrientes de ondas comparten textura
// de normales y solo se actualizan cuando está a la vista la lámina.
function stream(){
 const surface=materials.stream=materials.std.clone()
 surface.transparent=true
 surface.depthWrite=false
 surface.forceSinglePass=true
 const drift={value:0}
 surface.onBeforeRender=()=>{drift.value=(performance.now()%200000)*.001}
 surface.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{waves:{value:ripples()},drift})
  shader.vertexShader='varying vec3 riverPoint; varying float edge;\n'+shader.vertexShader
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    riverPoint=position;
    edge=uv.x;`)
  shader.fragmentShader='varying vec3 riverPoint; varying float edge; uniform sampler2D waves; uniform float drift;\n'+
   shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 p=riverPoint.xz;
    vec2 a=texture2D(waves,p*vec2(.082,.042)-drift*vec2(.005,.025)).rg-.5;
    vec2 b=texture2D(waves,p.yx*vec2(.106,.153)-drift*vec2(.055,-.01)).gr-.5;
    vec2 swirl=a+.46*b;
    vec3 streamNormal=normalize(vec3(.23*swirl.x,1.,.28*swirl.y));
    vec3 eye=normalize(cameraPosition-riverPoint);
    vec3 sky=reflect(-eye,streamNormal);
    float incidence=1.-clamp(dot(streamNormal,eye),0.,1.);
    float woodland=sin(p.y*.93+sky.z*3.)*.076+swirl.x*.13;
    vec3 reflection=mix(vec3(.056,.102,.049),vec3(.39,.61,.76),smoothstep(.062,.38,sky.y+woodland));
    float sun=pow(max(0.,dot(sky,normalize(vec3(-.69,.75,.39)))),290.);
    float shallows=smoothstep(.6,4.35,abs(edge)+.41*swirl.y+.16*sin(.77*p.y));
    outgoingLight*=mix(vec3(.79,.88,1.),vec3(2.4,1.39,.94),shallows);
    outgoingLight=mix(outgoingLight*(.96+swirl.x*.47),reflection,.16+.55*pow(incidence,2.4));
    outgoingLight+=vec3(.97,.88,.6)*sun;
    diffuseColor.a=.87-.26*shallows+.11*incidence;
    #include <opaque_fragment>`)
 }
 for(let z=1731;z<1849;z++){
  const point=(u,d)=>[streamX(u)+d,RIVER_WATER,u]
  chunk(-718,z,4)
  face([point(z,-6),point(z+1,-6),point(z+1,6),point(z,6)],0x26686f,'stream',[-6,0,-6,1,6,1,6,0])
 }
}

// Grupos de espadañas, no hileras uniformes. La hierba de cada grupo
// arranca a ras del terreno y se abre en distintas direcciones.
function rushes(x,z,height,r){
 const y=meshHeight(x,z)-.06
 chunk(x,z)
 for(let n=0;n<16;n++){
  const angle=r()*Math.PI*2,s=Math.sin(angle),c=Math.cos(angle)
  const a=x+s*r()*.23,b=z+c*r()*.23
  const h=height*(.45+.53*r()),w=.018+.025*r(),lean=.13+.33*r()
  const left=[a-w*c,y,b+w*s],right=[a+w*c,y,b-w*s]
  const tip=[a+s*lean,y+h,b+c*lean]
  const green=tint(n%4?0x929347:0xb89c5a,.61+.54*r())
  face([left,right,tip],green)
  if(n%7===0&&height>1.1){
   const end=[a+s*.1,y+h*1.25,b+c*.1]
   tube([a,y,b],end,.012,.008,0xa09350,4)
   tube(end,[end[0]+s*.03,end[1]+.17,end[2]+c*.03],.031,.02,0x714026,5)
  }
 }
}

function parking(){
 const [x,z]=riverParking
 chunk(x,z,4)
 const {box,rod}=frame(x,meshHeight(x,z),z,0,-1)
 rod(0,-.18,-.11,0,2.52,-.11,.065,0x919487)
 box(0,2.12,0,.83,.98,.08,0xf5f2e7)
 box(0,2.12,.044,.76,.91,.01,0x11579b)
 box(-.151,2.12,.056,.114,.653,.012,0xfaf9e9)
 for(const y of [2.088,2.396])box(.014,y,.056,.293,.101,.012,0xfaf9e9)
 box(.173,2.242,.056,.11,.343,.012,0xfaf9e9)
 // Traviesas a ras de suelo, dejando pasos amplios a pie hacia los puestos.
 for(let i=0;i<6;i++){
  const z=1780+i*4
  const {box}=frame(-703.8,meshHeight(-703.8,z),z,0,1)
  box(0,.026,0,2.16,.114,.19,0x806344)
  for(const s of [-1,1])box(s*.82,.086,0,.13,.012,.195,0xe0c49a)
 }
}
export function riverbank(){
 stream()
 parking()
 const r=prng(31127)
 for(const s of [-1,1])for(let i=0;i<80;i++){
  const z=1741+i*1.24+r()*.94
  if(s>0&&Math.abs(z-1790)<9)continue
  const x=streamX(z)+s*(4.67+.78*r())
  chunk(x,z,4)
  if(r()<.37){
   const k=.48+r()
   for(let j=0;j<4;j++){
    const a=x+s*(1+r()),b=z+r()*1.7
    blob(a,meshHeight(a,b)+.25*k,b,.7*k,(.39+r()*.78)*k,.97*k,tint(0x758644,.61+r()*.64),0,.21,r)
   }
  }
  for(let j=0;j<3;j++){
   const a=x+s*(r()*1.69-1.42),b=z+r()*.85
   const k=.12+.76*r()**3
   blob(a,meshHeight(a,b)+k*.08,b,k,.35*k,k*.77,tint(0xa19781,.57+r()*.53),0,.17,r)
  }
  if(i%4!==0)rushes(x,z,.81+.67*r(),r)
 }
 // Roca caliza y vegetación en los dos recodos. La pendiente
 // esconde el extremo del tramo que se ve desde la zona de pesca.
 for(const side of [-1,1])for(let i=0;i<90;i++){
  const z=1790+side*(42+18*r()),x=streamX(z)-11+22*r(),k=.54+2.42*r()
  chunk(x,z,4)
  blob(x,meshHeight(x,z)+.18*k,z,k,k*(.35+.51*r()),k*.83,
   tint(i%3?0x9a8f74:0x5d713d,.7+r()*.52),0,.28,r)
 }
 for(let i=0;i<185;i++){
  const z=1740+r()*100,x=streamX(z)-6.4-16*r()**2
  rushes(x,z,.26+r()*.49,r)
 }
 // Bancos de cantos claros y matas tendidas entre los puestos.
 for(let i=0;i<190;i++){
  const z=1778+24*r(),x=-713.45+5.4*r()**3,k=.018+.089*r()
  chunk(x,z)
  blob(x,meshHeight(x,z)-.014,z,k,k*.41,k*.57,tint(0xb7a68a,.64+.51*r()),0,.095,r)
 }
 for(const z of [1781,1782,1787.5,1792.5,1798,1799]){
  for(let n=0;n<7;n++)rushes(-713.35+r()*.61,z+r()*.8-.4,.26+.36*r(),r)
 }
}
