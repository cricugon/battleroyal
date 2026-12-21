import * as T from 'three'
import {clamp,mix,prng} from './world.js'

// Precompute turbulent density, shading and a soft glow in one small texture.
// The fragment shader only samples once, even close to a smoke column.
function plumeTexture(){
 const n=128,random=prng(28476),noise=Float32Array.from({length:n*n},random)
 const pixels=new Uint8Array(n*n*4)
 function density(x,y){
  let sum=0
  for(let f=4,a=.52;f<=64;f*=2,a*=.55){
   const i=Math.floor(x*f),j=Math.floor(y*f),k=j*n+i
   const u=x*f-i,v=y*f-j
   sum+=a*mix(mix(noise[k],noise[k+1],u),mix(noise[k+n],noise[k+n+1],u),v)
  }
  return sum
 }
 for(let i=0;i<n*n;i++){
  const x=(i%n)/n,y=Math.floor(i/n)/n
  const d=clamp(1-4*((x-.5)**2+(y-.5)**2)),v=density(x,y)
  pixels[4*i]=255*clamp((d+v-.75)*1.6)*clamp(d*3)
  pixels[4*i+1]=255*clamp(1.6*v-.17+.24*(y-.5))
  pixels[4*i+2]=255*d**5
  pixels[4*i+3]=255
 }
 const map=new T.DataTexture(pixels,n,n)
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.needsUpdate=true
 return map
}

export function plumeMaterial(){
 return new T.ShaderMaterial({
  uniforms:{pattern:{value:plumeTexture()}},
  transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   attribute vec4 centreSize, tint, shape;
   varying vec2 coord,kind;
   varying vec4 paint;
   void main(){
    vec4 center=modelViewMatrix*vec4(centreSize.xyz,1.);
    float c=cos(shape.x),s=sin(shape.x);
    center.xy+=mat2(c,s,-s,c)*(position.xy*vec2(1.,shape.y))*centreSize.w;
    gl_Position=projectionMatrix*center;
    coord=uv;
    kind=shape.zw;
    paint=tint;
    paint.a*=smoothstep(0.,max(.5,centreSize.w*.24),-center.z)*(1.-smoothstep(210.,430.,-center.z));
   }`,
  fragmentShader:`
   uniform sampler2D pattern;
   varying vec2 coord,kind;
   varying vec4 paint;
   void main(){
    vec3 n=texture2D(pattern,coord).rgb;
    float density=mix(n.b,n.r,kind.x);
    gl_FragColor=vec4(paint.rgb*mix(1.,.28+1.25*n.g,kind.x),paint.a*density);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb*=gl_FragColor.a;
    gl_FragColor.a*=1.-kind.y;
   }`
 })
}

// Smoke, engine glow, dust and sparks share a single transparent draw.
export function billboards(material,capacity=160){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
 const attrs=['centreSize','tint','shape'].map(name=>{
  const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  attr.setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,attr)
  return attr
 })
 const mesh=new T.Mesh(geo,material)
 geo.instanceCount=0
 mesh.frustumCulled=false
 function add(x,y,z,size,r,g,b,alpha,spin,aspect,cloud,glow){
  if(alpha<=0||geo.instanceCount>=capacity)return
  const i=geo.instanceCount++
  attrs[0].setXYZW(i,x,y,z,size)
  attrs[1].setXYZW(i,r,g,b,alpha)
  attrs[2].setXYZW(i,spin,aspect,cloud,glow)
 }
 function flush(){
  mesh.visible=geo.instanceCount>0
  if(mesh.visible)for(const attr of attrs){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,geo.instanceCount*4)
   attr.needsUpdate=true
  }
 }
 return {mesh,add,flush}
}
