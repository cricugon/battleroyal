import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {sitFiestaActor} from './fiestaActors.js'
import {attach,piece} from './corderoModel.js'

const {cos,sin,PI}=Math

// La cabeza conserva una proporción mayor que en los adultos. Las pecas
// siguen las mejillas al hablar, incluso durante los primeros planos.
export function createAxel(){
 const actor=makeAvatar({body:0,skin:0,hair:4,hairColor:3,outfit:'axel'})
 actor.name='Axel'
 const mesh=actor.children[0],mat=mesh.material,initial=mat.onBeforeCompile
 mesh.scale.multiply(new T.Vector3(.65,.72,.69))
 actor.userData.joints.Head.scale.set(1.37,1.13,1.24)
 const base=mesh.skeleton.boneInverses[0].elements
 mat.customProgramCacheKey=()=>'axel'
 mat.onBeforeCompile=(shader,renderer)=>{
  initial(shader,renderer)
  // Acortar la barbilla y la nariz y redondear las mejillas sin modificar
  // la geometría compartida por los demás avatares de la partida.
  shader.uniforms.mm={value:new T.Vector3(.001/base[0],.001/base[5],.001/base[10])}
  shader.vertexShader='uniform vec3 mm;\n'+shader.vertexShader.replace('vCut = cut;',`
   vCut = cut;
   if(cut.w<=0. && cut.w> -1.5 && cut.z>0.){
    float x=abs(cut.x), y=cut.y;
    float cheek=smoothstep(18.,52.,x)*(1.-smoothstep(6.,36.,abs(y-50.)))*smoothstep(28.,80.,cut.z);
    float chin=(1.-smoothstep(5.,40.,abs(y+6.)))*smoothstep(15.,70.,cut.z);
    float nose=(1.-smoothstep(7.,23.,x))*(1.-smoothstep(5.,32.,abs(y-53.)))*smoothstep(102.,124.,cut.z);
    transformed+=mm*vec3(cut.x*(.09*cheek-.07*chin),9.*chin+4.*nose,7.*cheek-9.*nose);
   }`)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vCut.w < -1.5){
    // Botas de campo, con suela de goma y puntera reforzada.
    vec3 leather=mix(vec3(.12,.066,.032),vec3(.039,.032,.022),smoothstep(102.,122.,vCut.z));
    diffuseColor.rgb=mix(vec3(.014,.013,.01),leather,smoothstep(20.,23.,vCut.y))
      *clamp(.65+diffuseColor.g*7.,.65,1.35);
   }
   if(vCut.w < -.5 && vMapUv.x > .66667 && vMapUv.y < .28){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    float front=smoothstep(64.,95.,z);
    float eyes=1.-smoothstep(6.,14.,length(vec2((x-33.)*.49,y-92.)));
    float lip=(1.-smoothstep(5.,11.,abs(y-24.)))*(1.-smoothstep(23.,33.,x));
    float nose=(1.-smoothstep(3.,11.,abs(y-45.)))*(1.-smoothstep(13.,24.,x));
    float brow=1.-smoothstep(3.,10.,length(vec2((x-33.)*.31,y-112.)));
    float smoothSkin=smoothstep(12.,44.,z)*(1.-smoothstep(112.,146.,y))*(1.-front*max(max(eyes,brow),max(lip,nose)));
    float blush=1.-smoothstep(10.,35.,length(vec2(x-45.,y-62.)));
    vec3 tone=mix(vec3(.86,.5,.34),vec3(.86,.32,.23),blush);
    diffuseColor.rgb=mix(diffuseColor.rgb,tone,.64*smoothSkin);
    vec2 grid=vec2(112.*atan(vCut.x,max(z,1.)),y+.13*vCut.x)/6.;
    vec3 seed=fract(floor(grid.xyx)*vec3(.1031,.103,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    vec3 jitter=fract((seed.xxy+seed.yzz)*seed.zyx)-.5;
    float speck=length(fract(grid)-.5-.64*jitter.xy);
    float mask=(1.-smoothstep(.115,.285,speck))*(1.-smoothstep(.23,.82,length(fwidth(grid))));
    float band=(1.-smoothstep(6.,18.,abs(y-72.+.0018*x*x)))*smoothstep(48.,83.,z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.079,.023),mask*band*smoothSkin*(.74+.44*jitter.z));
   }
   if(abs(vCut.w)<.1 && vCut.y>75.){
    float shade=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    float iris=(1.-smoothstep(.2,.48,shade))*smoothstep(.012,.065,shade);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.146,.33),.82*iris);
   }`)
 }
 return actor
}

export function seatAxel(actor,t,weight=1){
 sitFiestaActor(actor,t,0,weight)
 const b=actor.userData.joints
 b.Head.rotateY(weight*(.29*sin(1.18*t)+.18))
 b.Head.rotateX(-.11*weight)
 b.Spine.rotateX(-.08*weight)
 for(const side of ['L_','R_'])b[side+'Calf'].rotateX(.1*weight*sin(3*t+(side==='L_'?PI:0)))
}

// Un solo modelo compartido para todas las capturas. Eje +Z hacia las pinzas.
function shell(){
 return piece('Cangrejo de río',({part,oval,rod})=>{
  const shell=0x5d2b24,leg=0x923823,crimson=0xad3021,dark=0x391c19
  oval(shell,0,.012,0,.023,.017,.041,0,0,8)
  oval(dark,0,.021,-.004,.018,.01,.031,0,0,7)
  for(let i=0;i<5;i++){
   const r=.017-.0012*i
   oval(i%2?0x57302b:0x49221c,0,.01,-.032-i*.009,r,.011,.009,0,0,6)
  }
  for(const s of [-1,0,1]){
   part(new T.SphereGeometry(1,6,4).scale(.008,.003,.014).rotateY(-.74*s),shell,.01*s,.005,-.083+.003*Math.abs(s))
  }
  for(const s of [-1,1]){
   oval(0x160f0c,s*.011,.022,.032,.004,.004,.004,0,0,6)
   // Antenas, patas articuladas y pinzas abiertas.
   rod(dark,s*.006,.019,.033,s*.018,.027,.059,.0013,4)
   rod(dark,s*.018,.027,.059,s*.031,.022,.103,.0008,4)
   for(let j=0;j<4;j++){
    const z=.017-.011*j
    rod(leg,s*.014,.011,z,s*.03,.014,z-.006,.0028,4)
    rod(shell,s*.03,.014,z-.006,s*.042,.001,z-.014-.002*j,.0018,4)
   }
   rod(leg,s*.014,.009,.017,s*.035,.015,.031,.005,6)
   rod(crimson,s*.035,.015,.031,s*.033,.016,.047,.006,6)
   oval(crimson,s*.032,.017,.054,.011,.007,.015,0,0,6)
   rod(leg,s*.039,.016,.059,s*.035,.015,.08,.0038,6)
   rod(crimson,s*.026,.016,.057,s*.024,.017,.077,.003,6)
   rod(dark,s*.035,.015,.08,s*.032,.015,.083,.0024,4)
  }
 })
}

export function makeLiver(){
 return piece('Cebo de hígado de cerdo',({oval,rod})=>{
  oval(0x9b3633,0,0,0,.047,.021,.033,.21,.25)
  oval(0x732127,.029,-.009,.013,.024,.019,.022)
  rod(0xe99888,-.023,.011,.022,.019,.009,.031,.0021,5)
 })
}

// Malla de rombos del retel. Geometría y textura persistentes compartidas
// por las tres redes, con huecos para poder ver el cebo y las capturas.
let netting
function makeMesh(){
 if(!netting){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=128
  const ctx=sheet.getContext('2d')
  ctx.strokeStyle='#e2f1e7'
  ctx.lineWidth=2.2
  for(let i=-128;i<=128;i+=32){
   ctx.moveTo(i,0);ctx.lineTo(i+128,128)
   ctx.moveTo(i,128);ctx.lineTo(i+128,0)
  }
  ctx.stroke()
  const map=new T.CanvasTexture(sheet)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(16,6)
  map.colorSpace=T.SRGBColorSpace
  const profile=[[0,-.59],[.143,-.59],[.193,-.49],[.166,-.38],[.185,-.3],
   [.166,-.24],[.19,-.17],[.055,-.29]].map(([r,y])=>new T.Vector2(r,y))
  netting=new T.Mesh(new T.LatheGeometry(profile,32),new T.MeshStandardMaterial({
   color:0x456433,map,side:T.DoubleSide,transparent:true,depthWrite:false,roughness:.89
  }))
 }
 return netting.clone()
}

export function makeTrap(){
 const trap=new T.Group()
 trap.name='Cangrejera'
 attach(trap,makeMesh())
 attach(trap,piece('Cangrejera · aros y asa',({ring,rod})=>{
  const nylon=0x273b1c
  for(const [h,r] of [[-.17,.19],[-.3,.185],[-.49,.193],[-.59,.143],[-.29,.055]]){
   ring(nylon,0,h,0,r,.005,PI/2)
  }
  rod(nylon,-.046,0,0,.046,0,0,.009)
  for(const s of [-1,1]){
   for(const z of [-.005,.005])rod(0x3e5828,s*.045,0,z,s*.19,-.17,z,.006)
  }
 }))
 const liver=attach(trap,makeLiver(),0,-.542,0)
 let batch
 const transform=new T.Object3D()
 trap.userData.fill=(bait,count,t)=>{
  liver.visible=bait
  if(!count){if(batch)batch.visible=false;return}
  if(!batch){
   const crab=shell()
   batch=attach(trap,new T.InstancedMesh(crab.geometry,crab.material,20))
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   batch.frustumCulled=false
  }
  batch.visible=true
  batch.count=Math.min(20,count)
  for(let i=0;i<batch.count;i++){
   const angle=i*2.4,r=i%5===0?.025:.095
   transform.position.set(r*cos(angle),-.58+.052*Math.floor(i/5)+.005*sin(4*t+i),r*sin(angle))
   transform.rotation.set(.16*cos(angle+2*t),-angle+.12*sin(2*t+i),.29*sin(i*3+.6*t))
   transform.scale.setScalar(.94+.13*cos(i*4))
   transform.updateMatrix()
   batch.setMatrixAt(i,transform.matrix)
  }
  batch.instanceMatrix.needsUpdate=true
 }
 trap.userData.dispose=()=>batch?.dispose()
 return trap
}
