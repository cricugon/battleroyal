import * as T from 'three'
import {getSkin} from '../shared/skins.js'

// One repeatable, mipmapped mask per motif. The channels carry the weights
// of the three paints, so a new colourway doesn't need its own texture.
const patterns=new Map()
const {sin,cos,abs,min,max,PI,floor}=Math
const fract=x=>x-floor(x)
function mask(pattern,u,v){
 const x=u*2*PI,y=v*2*PI
 switch(pattern){
  case 'stripe':{
   const t=fract(3*u-v)
   return t<.36?1:t>.82&&t<.91?2:0
  }
  case 'pixel':{
   const hash=n=>fract(sin(floor(n*u)*127+floor(n*v)*39)*43758)
   const t=hash(6)*.62+hash(16)*.38
   return t<.36?1:t>.73?2:0
  }
  case 'camo':{
   const t=sin(3*x+2*cos(y*3))+cos(5*y+sin(2*x))+.54*sin(6*x-7*y)+.29*cos(8*x+7*y)
   return t<-.41?1:t>.95?2:0
  }
  case 'hex':{
   // Stagger the honeycomb rows by half a cell.
   const cell=(u,v)=>{
    const a=abs(fract(u)-.5),b=abs(fract(v)-.5)
    return max(a,.5*a+1.5*b)
   }
   const d=min(cell(6*u,3*v),cell(6*u+.5,3*v+.5))
   return d>.43?1:d>.36?2:0
  }
  case 'tiger':{
   const t=sin(5*x+y+1.8*sin(2*y)+.4*sin(11*y+x))+.68*cos(3*y+x)
   return t<-.48?1:t<-.2?2:0
  }
  case 'wave':{
   const t=fract(4*v+.31*cos(3*x)+.095*cos(6*x))
   return t<.35?1:t<.48?2:0
  }
  case 'marble':{
   const t=abs(sin(x+y+sin(3*y)+.42*cos(3*x+5*y)+.12*sin(14*y-7*x)))
   return t<.16?2:t<.44?1:0
  }
  default:return 0
 }
}
function motif(pattern){
 if(patterns.has(pattern))return patterns.get(pattern)
 const n=192,pixels=new Uint8Array(4*n*n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n,k=4*(i+n*j)
  if(pattern==='metal'){
   // Brushed bands also catch light on devices without the environment probe.
   const glint=(.5+.5*cos((2*v+u)*2*PI))**5
   pixels[k]=255-145*glint
   pixels[k+2]=145*glint
  }else pixels[k+mask(pattern,u,v)]=255
  pixels[k+3]=255
 }
 const map=new T.DataTexture(pixels,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 patterns.set(pattern,map)
 return map
}

// A weapon can have dozens of finishes in the same room. Keep one shader
// per base material and switch only the palette and mask uniforms. Neither
// the shared pickup geometry nor another player's materials are modified.
const originals=new WeakMap(),variants=new WeakMap()
function painted(base,skin){
 if(!variants.has(base))variants.set(base,new Map())
 const cache=variants.get(base)
 const key=skin.pattern+skin.colors.join('')
 if(cache.has(key))return cache.get(key)
 const material=base.clone()
 material.name=skin.name
 material.customProgramCacheKey=()=>base.customProgramCacheKey()+'-weapon'
 material.onBeforeCompile=(shader,renderer)=>{
  base.onBeforeCompile(shader,renderer)
  shader.uniforms.gunPalette={value:skin.colors.map(c=>new T.Color(c))}
  shader.uniforms.gunPattern={value:motif(skin.pattern)}
  shader.uniforms.gunPolish={value:skin.pattern==='metal'?1:0}
  const link='varying vec4 vGunPaint;\n'
  // Project once from the local model in mm. A diagonal projection gives
  // the top, both sides and the rear plate a continuous, fixed print.
  shader.vertexShader=link+'attribute vec2 gunPaint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 coatUV=vec2(-position.z+.58*position.x,position.y+.84*position.x)/92.;
   vGunPaint=vec4(coatUV,gunPaint.x,gunPaint.y*.01);
  `)
  shader.fragmentShader=link+`
   uniform sampler2D gunPattern;
   uniform vec3 gunPalette[3];
   uniform float gunPolish;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 coat=texture2D(gunPattern,vGunPaint.xy).rgb;
   vec3 colorway=coat.r*gunPalette[0]+coat.g*gunPalette[1]+coat.b*gunPalette[2];
   float region=vGunPaint.z;
   if(region>1.5) colorway=mix(colorway,gunPalette[1],.68);
   if(region>2.5) colorway=gunPalette[2];
   if(region>.5) diffuseColor.rgb=colorway*mix(1.,vGunPaint.w,.63);
  `).replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   if(region>.5){
    metalnessFactor=mix(.28,.78,gunPolish);
    roughnessFactor=mix(roughnessFactor,.24,gunPolish*.74);
   }
  `)
 }
 cache.set(key,material)
 originals.set(material,base)
 return material
}

export function paintWeapon(parts,weapon,id){
 const skin=getSkin(id)
 for(const part of parts)part.traverse(mesh=>{
  if(!mesh.geometry?.attributes.gunPaint)return
  const base=originals.get(mesh.material)||mesh.material
  mesh.material=skin&&skin.weapon===weapon?painted(base,skin):base
 })
}
