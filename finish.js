import * as T from 'three'
import {detailed} from './quality.js'

// The first-person meshes are batched in millimetres. Project fine surface
// detail from bind space so it stays attached when hands move or reload.
let grain
function finishMap(){
 if(grain)return grain
 const n=256,data=new Uint8Array(n*n*4)
 let seed=13453
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
 for(let y=0;y<n;y++){
  const stripe=random()-.5
  for(let x=0;x<n;x++){
   const i=(x+n*y)*4
   const weave=Math.cos((x+y)*Math.PI*.5)*Math.cos((x-y)*Math.PI*.25)
   data[i]=128+86*(random()-.5)+46*stripe
   data[i+1]=128+55*weave+80*(random()-.5)
   data[i+2]=128+158*(random()-.5)
   data[i+3]=255
  }
 }
 for(let i=0;i<185;i++){
  const a=Math.floor(n*random()),b=Math.floor(n*random()),len=4+random()*54
  for(let x=0;x<len;x++)data[4*(b*n+(a+x)%n)]=156+random()*85
 }
 grain=new T.DataTexture(data,n,n)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 return grain
}
export function finish(type){
 const metal=type==='metal',fabric=type==='cloth'
 if(!detailed)return new T.MeshPhongMaterial({vertexColors:true,
  specular:metal?0x535f74:fabric?0x090808:0x141d21,shininess:metal?28:13})
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:metal?.69:.04,roughness:metal?.39:fabric?.81:.6})
 mat.customProgramCacheKey=()=>'finish-'+type
 mat.onBeforeCompile=shader=>{
  shader.uniforms.finishGrain={value:finishMap()}
  const attrs='varying vec3 localPoint,axisWeight;\n'
  shader.vertexShader=attrs+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localPoint=position/${fabric?'49.':'70.'};
   axisWeight=pow(abs(normal),vec3(4.));
  `)
  shader.fragmentShader=attrs+'uniform sampler2D finishGrain;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec3 w=axisWeight/max(.01,dot(axisWeight,vec3(1.)));
   vec3 micro=texture2D(finishGrain,localPoint.zy).rgb*w.x
     +texture2D(finishGrain,localPoint.zx).rgb*w.y
     +texture2D(finishGrain,localPoint.xy).rgb*w.z-.5;
   float grain=${metal?'micro.r':fabric?'micro.g':'micro.b'};
   diffuseColor.rgb*=1.+grain*${fabric?'1.25':'.76'};
   roughnessFactor=clamp(roughnessFactor-.48*grain,.21,.97);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   normal=normalize(normal+micro*${fabric?'.36':metal?'.115':'.21'});
  `)
 }
 return mat
}
