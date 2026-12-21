import * as T from 'three'
import {prng,clamp,mix} from './world.js'

// Cloud coordinates are horizontal distances divided by cloud base height.
// The same continuous noise field is sampled on the CPU in the direction
// of the sun so a cloud can actually interrupt direct sunlight.
const N=256
function cloudField(){
 const random=prng(4402),bytes=new Uint8Array(N*N)
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(random()*256)
 const map=new T.DataTexture(bytes,N,N,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.needsUpdate=true
 const get=(x,y)=>bytes[(y&255)*N+(x&255)]/255
 function sample(x,y){
  const u=Math.floor(x),v=Math.floor(y)
  let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b)
  return mix(mix(get(u,v),get(u+1,v),a),mix(get(u,v+1),get(u+1,v+1),a),b)
 }
 function density(x,y){
  let f=0,amp=.5
  for(let i=0;i<6;i++){
   f+=sample(x,y)*amp
   const nx=1.61*x-1.23*y+14.2
   y=1.23*x+1.61*y-6.3;x=nx;amp*=.51
  }
  return f
 }
 return {map,density}
}

const shader=`
uniform sampler2D field;
uniform vec3 sunlight, horizon;
uniform vec2 flow;
uniform float cover, storm, shadeSky;
varying vec3 dir;
float smoothField(vec2 p){
 vec2 a=fract(p);
 return texture2D(field,(floor(p)+a*a*(3.-2.*a)+.5)/256.).r;
}
float density(vec2 p){
 float value=0., amp=.5;
 for(int k=0;k<6;k++){
  value+=amp*smoothField(p);
  p=mat2(1.61,1.23,-1.23,1.61)*p+vec2(14.2,-6.3);
  amp*=.51;
 }
 return value;
}
void main(){
 vec3 d=normalize(dir);
 float h=max(.0,d.y),s=max(0.,dot(d,sunlight));
 vec3 zenith=mix(vec3(.021,.152,.435),vec3(.195,.29,.397),shadeSky);
 vec3 air=mix(horizon,vec3(.10,.357,.716),smoothstep(0.,.54,pow(h,.76)));
 air=mix(air,zenith,smoothstep(.15,.95,h));
 air+=vec3(1.,.87,.69)*(.21*pow(s,7.)+.385*pow(s,156.)+1.26*pow(s,1950.));
 air+=vec3(6.,5.4,4.)*smoothstep(.99994,.99999,s);
 // High, stretched ice cloud streaks move above a billowy lower deck.
 vec2 plane=d.xz/(h+.085);
 vec2 high=mat2(.8,-.6,.6,.8)*plane*vec2(2.4,8.)+.56*flow;
 float wisps=smoothstep(.51,.78,density(high+14.))*smoothstep(.0,.32,h);
 air=mix(air,vec3(.93,.934,.95),wisps*(.18+.28*cover));
 vec2 p=plane*2.85+flow;
 float f=density(p);
 float edge=.795-.536*cover;
 // Probe cloud density towards the light to shape bright tops and edges.
 float ahead=density(p+.183*(sunlight.xz-plane*sunlight.y));
 float selfShadow=clamp(.42+2.73*(ahead-f)+.92*(f-edge),0.,1.);
 float depth=smoothstep(edge-.10,edge+.144,f);
 float alpha=mix(depth,1.,smoothstep(.78,.97,cover));
 float white=1.-.43*selfShadow+.17*(1.-depth);
 vec3 lit=mix(vec3(.73,.80,.918),vec3(1.14,1.108,1.02),white);
 lit*=1.08-.32*selfShadow-.12*depth;
 vec3 rainCloud=mix(vec3(.32,.366,.417),vec3(.10,.13,.177),storm);
 rainCloud*=clamp(1.39-.68*selfShadow+.96*(.49-f),.49,1.52);
 vec3 cloud=mix(lit,rainCloud,shadeSky);
 cloud+=vec3(1.,.903,.777)*pow(s,14.)*(1.-shadeSky)*(.35+1.1*(1.-depth));
 vec3 color=mix(air,cloud,alpha);
 color=mix(horizon,color,smoothstep(.0,.13,h));
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function createSky(scene,light,ambient,weapon){
 const field=cloudField(),flow=new T.Vector2(),sunlight=new T.Vector3(-31,62,55).normalize()
 const color=c=>new T.Color(c)
 const day=color(0xe4e9e9),gray=color(0xb7c1cb),storm=color(0x89969f)
 const blue=color(0xc9dfff),pale=color(0xe3ecf7),soil=color(0xdbc2ac),dark=color(0x939eab)
 const warm=color(0xffebcc),cool=color(0xd3e0ee)
 scene.background=day.clone()
 scene.fog=new T.FogExp2(0xe4e9e9,.00245)
 const uniforms={field:{value:field.map},flow:{value:flow},sunlight:{value:sunlight},
   horizon:{value:scene.fog.color},cover:{value:0},storm:{value:0},shadeSky:{value:0}}
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms,
  vertexShader:`varying vec3 dir; void main(){dir=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:shader})
 const sky=new T.Mesh(new T.SphereGeometry(1850,36,23),mat)
 sky.frustumCulled=false;sky.renderOrder=500;scene.add(sky)
 const gunLights=weapon.scene.children.filter(k=>k.isDirectionalLight||k.isHemisphereLight).map(k=>[k,k.intensity])
 return (w,camera)=>{
  const {time:t,cloud,rain,shade}=w
  // Wind aloft is steadier than street gusts. Keep translation continuous
  // when the weather changes, avoiding any jumps in the cloud deck.
  flow.set(8.27+.0197*t+.23*Math.sin(.033*t),-3.66-.0102*t-.17*Math.sin(.053*t))
  sky.position.copy(camera.position)
  uniforms.cover.value=cloud;uniforms.storm.value=rain;uniforms.shadeSky.value=shade
  const factor=2.85/(sunlight.y+.085)
  const density=field.density(sunlight.x*factor+flow.x,sunlight.z*factor+flow.y)
  const edge=.795-.536*cloud
  const a=clamp((density-edge+.10)/.244),blocked=mix(a*a*(3-2*a),1,shade)
  const direct=(1-blocked)*(1-shade*.3)
  light.color.copy(warm).lerp(cool,shade)
  light.intensity=3.48*direct+.13*(1-rain)
  light.shadow.intensity=.93-.71*blocked
  ambient.color.copy(blue).lerp(pale,shade)
  ambient.groundColor.copy(soil).lerp(dark,.77*shade+.22*rain)
  ambient.intensity=1.49+.96*blocked-.52*shade-.42*rain
  scene.fog.color.copy(day).lerp(gray,shade).lerp(storm,rain)
  scene.background.copy(scene.fog.color)
  scene.fog.density=.0022+.00167*shade+.0069*rain
  for(const [lamp,strength] of gunLights)lamp.intensity=strength*(1-.17*blocked-.28*shade-.18*rain)
  return direct
 }
}
