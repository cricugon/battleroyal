import * as T from 'three'
import {machineParts} from './machineParts.js'
import {quarry,stoneCart} from './shared/quarry.js'

const iron=0x343b3c,steel=0x8c9798,amber=0xe89c21,cream=0xe5d6b8
const shades=[0xa8947b,0xc0ad94,0x897f73,0xcebb9f,0xbca485,0x9f907c]
const mineral=(i)=>shades[i%shades.length]
function seed(){
 let s=3208
 return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
function mesh(geometry,name,metalness=0){
 const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness,roughness:.79-metalness,flatShading:true}))
 obj.name=name
 obj.castShadow=obj.receiveShadow=true
 return obj
}
function chip(r){
 return new T.IcosahedronGeometry(r).scale(1.17,.76,1).rotateY(r*146)
}

// El origen es el puño derecho. La punta y la pala de la cabeza
// se curvan hacia el mango y terminan en biseles de acero claro.
let pick
export function pickaxeModel(){
 if(pick)return pick.clone()
 const {part,rod,box,join}=machineParts()
 rod(0xbe753b,0,-.116,0,0,.68,0,.019,14)
 rod(iron,0,-.123,0,0,.093,0,.022,14)
 for(let i=0;i<15;i++)rod(0x513b30,0,-.107+.013*i,0,0,-.103+.013*i,0,.023,12)
 for(const y of [-.119,.09,.483,.55])rod(amber,0,y,0,0,y+.016,0,.023,14)
 rod(iron,0,.5,0,0,.674,0,.025,12)
 box(iron,0,.631,0,.076,.087,.113,.011)
 rod(steel,-.04,.631,0,.04,.631,0,.012,10)
 for(const side of [-1,1]){
  let a=.032,b=.631
  for(let i=1;i<=5;i++){
   const z=.032+.052*i,y=.631-.0035*i*i
   const g=new T.CylinderGeometry(.032-.0063*i,.032-.0063*(i-1),Math.hypot(y-b,z-a)+.003,6)
   if(side>0)g.scale(1+i*.7,1,1)
   part(g.rotateX(side*Math.atan2(z-a,y-b)),i===5?0xcbd6d8:i===4?steel:0x505c63,0,(y+b)/2,side*(z+a)/2)
   a=z;b=y
  }
 }
 pick=mesh(join(),'Pico de cantera',.22)
 return pick.clone()
}

export function quarryTrailer(stone=0){
 const cart=new T.Group(),{part,box,rod,join}=machineParts()
 cart.name='Remolque de piedra'
 box(iron,0,.545,0,2.38,.13,1.32)
 box(0x7d6953,0,.626,0,2.35,.04,1.28)
 rod(iron,-.16,.33,-.77,-.16,.33,.77,.073)
 for(const s of [-1,1]){
  const wheel=(r,a,b,c)=>rod(c,-.16,.33,s*a,-.16,.33,s*b,r,20)
  wheel(.33,.63,.835,0x222525)
  wheel(.215,.63,.845,steel)
  wheel(.158,.84,.86,iron)
  wheel(.092,.86,.889,steel)
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   box(cream,-.16+.125*Math.sin(a),.33+.125*Math.cos(a),s*.865,.028,.028,.018)
  }
  box(iron,-.16,.705,s*.77,.82,.055,.266)
  box(amber,0,.89,s*.63,2.34,.523,.065)
  box(amber,s*1.155,.89,0,.063,.523,1.24)
  for(const h of [.637,1.16]){
   box(iron,0,h,s*.65,2.411,.05,.077)
   box(iron,s*1.17,h,0,.07,.05,1.32)
  }
  for(const x of [-1.135,-.4,.4,1.135]){
   box(steel,x,.898,s*.684,.068,.547,.042)
   for(const h of [.69,1.08])box(iron,x,h,s*.709,.021,.021,.016)
  }
  box(0xad251c,-1.209,.532,s*.478,.039,.096,.264)
  box(cream,1.213,.73,s*.454,.022,.066,.24)
  rod(iron,.85,.474,s*.49,2.13,.442,0,.045)
 }
 rod(steel,2.02,.446,0,2.29,.447,0,.056)
 rod(iron,1.87,.05,0,1.87,.614,0,.036)
 box(iron,1.87,.034,0,.19,.055,.127)
 cart.add(mesh(join(),'Caja, eje y lanza',.15))
 const random=seed()
 // La carga visible se apila por capas. Una caja llena sigue aceptando
 // golpes, el número real se consulta en el inventario.
 for(let row=0;row<4;row++){
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
   const x=(i-2.5)*.352,z=(j-1)*.349
   if(row===3&&(Math.abs(x)>.7||j!==1&&Math.abs(x)>.4))continue
   part(chip(.163+.075*random()),mineral(i+row+j),x,.74+row*.194+.067*random(),z)
  }
  cart.add(mesh(join(),'Piedra '+row))
 }
 cart.userData.load=n=>{
  for(let i=1;i<=4;i++)cart.children[i].visible=n>[0,8,24,55][i-1]
 }
 cart.userData.load(stone)
 return cart
}

// Las vetas siguen el estrato a través de los bloques. El mismo patrón
// periódico se repite en los cortes y se suaviza al verlo de lejos.
function limestone(){
 const random=seed(),n=256,pixels=new Uint8Array(n*n*4)
 const wave=t=>Math.sin(2*Math.PI*t)
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const u=j/n,v=i/n,offset=4*(i*n+j)
  const vein=v+.024*wave(u)+.006*wave(4*u+v)+.003*wave(7*u+6*v)+.002*random()
  const seam=Math.abs(wave(3*vein+u)),line=Math.abs(wave(7*u+3*vein+.05*wave(u+2*v)))
  const iron=seam<.12?23:0
  const grain=210+36*random()+14*wave(8*vein)+9*wave(29*vein)+4*wave(51*vein)
   -(seam<.032?34:0)-(line<.086&&seam<.59?52:0)
  pixels[offset]=Math.min(255,grain)
  pixels[offset+1]=Math.min(255,grain-iron)
  pixels[offset+2]=Math.min(255,grain-iron*1.52)
  pixels[offset+3]=255
 }
 const texture=new T.DataTexture(pixels,n,n)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.generateMipmaps=true
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.needsUpdate=true
 return texture
}

// Bancos escalonados de caliza con repisas, planos de corte y escombro.
function rockFace(){
 const random=seed(),xyz=[],rgb=[],uv=[],tint=new T.Color()
 let reverse
 function face(a,b,c,d,base,shade){
  tint.set(base).multiplyScalar(shade)
  const points=c===d?[a,b,c]:[a,b,c,a,c,d]
  if(reverse)points.reverse()
  for(const v of points){
   xyz.push(...v)
   uv.push((v[2]+v[0])*.29,(v[1]+.17*v[0])*.38)
   rgb.push(tint.r,tint.g,tint.b)
  }
 }
 function bank(side,length,rows){
  reverse=side>=0
  function point(u,h,d){
   return side?[u-518,h,264+side*(10.55+d)]:[-517-d,h,264+u-length/2]
  }
  for(let row=0;row<rows;row++){
   const floor=row*1.51-.26,step=Math.floor(row/2)*1.8
   let start=0
   while(start<length){
    const end=Math.min(length,start+1.38+random()*(row%2?4.6:2.86))
    const height=1.54+(row===rows-1?.34+random()*1.75:random()*.48)
    const d=step+(row<2?.04:.57)*random()
    const rock=mineral(Math.floor(random()*6))
    const corners=[[-.05,.14],[.1,0],[.82,-.03],[1,.15],[1,.89],[.91,1],[.12,1],[0,.91]]
    const tilt=(random()-.5)*.51
    const ring=(depth,inset)=>corners.map(([u,v])=>point(
     start+(end-start)*(inset+(1-2*inset)*u)+random()*.106+tilt*v,
     floor+height*(inset+(1-2*inset)*v)+random()*.113,depth+random()*(row>1?.36:.061)))
    const outer=ring(d+.16,0),inner=ring(d,.063),back=ring(9,0)
    const center=point((start+end)/2,floor+height*.48,d-.046)
    for(let i=0;i<8;i++){
     const j=(i+1)%8
     face(inner[i],inner[j],center,center,rock,.91+.17*random())
     face(outer[i],outer[j],inner[j],inner[i],rock,.7+.39*random())
     face(back[i],back[j],outer[j],outer[i],rock,.75+.24*random())
    }
    start=end
   }
  }
 }
 bank(0,32,6)
 for(const s of [-1,1])bank(s,21,3)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 const cliff=mesh(g,'Bancos de caliza')
 cliff.material.map=limestone()
 return cliff
}

// Tolva y cinta de áridos a un lado de la plaza de maniobra.
function conveyor({box,rod,part},random){
 const z=272.5,high=x=>1.15+.237*(x+513)
 part(new T.CylinderGeometry(1.48,.5,1.3,4).rotateY(Math.PI/4),amber,-513,2.14,z)
 box(iron,-513,2.802,z,1.96,.02,1.96)
 for(let i=0;i<38;i++)part(chip(.137+.133*random()),mineral(i),-513.7+1.4*random(),2.81+random()*.26,z-.73+random()*1.44)
 part(new T.BoxGeometry(10.47,.15,1.05).rotateZ(Math.atan(.237)),iron,-508,high(-508),z)
 for(let i=0;i<=15;i++){
  const x=-513+i*.66
  rod(steel,x,high(x)+.09,z-.54,x,high(x)+.09,z+.54,.062)
  rod(iron,x,high(x)-.3,z-.54,x,high(x)-.3,z+.54,.041)
 }
 for(const s of [-1,1]){
  const w=z+s*.57
  for(const x of [-513.72,-512.29,-509,-505.68]){
   const y=x< -512?2.36:high(x)
   box(iron,x,y/2,w,.121,y,.121)
   box(steel,x,.09,w,.343,.18,.342)
  }
  for(const y of [-.32,.035,.68])rod(amber,-513,high(-513)+y,w,-503,high(-503)+y,w,y>.1?.031:.074)
  for(let i=0;i<=8;i++){
   const x=-513+i*1.25
   rod(amber,x,high(x),w,x,high(x)+.68,w,.034)
   if(i<8)rod(steel,x,high(x),w,x+1.25,high(x+1.25)-.32,w,.036)
  }
  rod(iron,-509,.24,w,-505.68,high(-505.68)-.29,w,.062)
  rod(iron,-509,high(-509)-.29,w,-505.68,.24,w,.062)
 }
 box(0xc86722,-503.18,high(-503),z,.497,.697,1.33)
}

export function quarryYard(){
 const site=new T.Group(),random=seed()
 site.name='Cantera de El Horcajo'
 site.position.y=quarry.y
 const cart=quarryTrailer()
 cart.position.set(stoneCart.x,0,stoneCart.z)
 const batch=machineParts(),{part,box,rod,join}=batch
 conveyor(batch,random)
 // La roca oscura del fondo cierra los huecos entre los bloques.
 for(let row=0;row<3;row++)box(0x63594f,-522.2-.9*row,1.22+3.01*row,264,9.26-1.8*row,3.05,29)
 for(const s of [-1,1]){
  box(0x675a4b,-507.9,1.22,264+s*13.7,21,3.05,5)
  box(0x675a4b,-507.9,3.54,264+s*15.3,21,1.52,4.4)
 }
 for(let i=0;i<200;i++){
  const z=254+random()*20,near=Math.abs(z-264)<4.4
  const size=near?.023+random()*.08:.046+random()*.32
  part(chip(size),mineral(i),-517+random()**2*(near?1.42:2.24),size*.28,z)
 }
 // Bloques recién escuadrados sobre durmientes y acopio de grava.
 for(let i=0;i<2;i++){
  for(const z of [-.84,.84])box(0x6d482b,-501,.086+1.063*i,256+z,3.62,.161,.152)
  for(let j=0;j<3;j++)box(mineral(3+i+j),-502.16+j*1.17,.612+1.063*i,256,1.152,.897,2.43,.045)
 }
 for(let i=0;i<68;i++){
  const a=i*2.4,r=Math.sqrt(i/68)
  part(chip(.31+.172*random()),mineral(i),-503+1.8*r*Math.cos(a),1.479*(1-r)+.15,272+1.27*r*Math.sin(a))
 }
 for(const s of [-1,1]){
  // Balizas amarillas del frente de extracción.
  box(iron,-516.893,1.35,264+s*4.74,.184,2.71,.23)
  for(let i=0;i<7;i++)box(amber,-516.883,.19+i*.382,264+s*4.74,.196,.181,.245)
  box(cream,-516.89,2.73,264+s*4.74,.24,.085,.276)
  rod(iron,-516.84,3.61,264+s*3.13,-517.39,2.27,264+s*3.13,.061)
  rod(iron,-516.84,4.26,264+s*3.13,-519.96,4.26,264+s*3.13,.06)
 }
 site.add(rockFace(),cart,mesh(join(),'Acopio, balizas y escombro'))
 return site
}

// Las esquirlas de cada impacto nacen en la pared y caen con gravedad.
// Un único lote reutilizable para los golpes simultáneos de varios jugadores.
export function quarryEffects(scene){
 const trailer=scene.getObjectByName('Remolque de piedra')
 const pieces=[],pose=new T.Object3D()
 let debris
 function strike(z,now){
  if(!debris){
   debris=new T.InstancedMesh(chip(1),new T.MeshStandardMaterial({color:cream,flatShading:true}),64)
   debris.frustumCulled=debris.visible=false
   scene.add(debris)
  }
  for(let i=0;i<16;i++){
   if(pieces.length>=64)pieces.shift()
   pieces.push({at:now,z,x:.33+.92*Math.random(),y:3.34*Math.random()-.94,
    drift:2.8*Math.random()-1.4,r:.012+.05*Math.random()})
  }
 }
 function update(now){
  if(!pieces.length)return
  let count=0
  for(const p of pieces){
   const t=Math.max(0,(now-p.at)*.001),h=1.28+t*(p.y-4.9*t)
   if(h<0)continue
   pose.position.set(-516.94+t*p.x,quarry.y+h,p.z+t*p.drift)
   pose.scale.setScalar(p.r)
   pose.rotation.set(9*t,15*t*p.y,-7*t)
   pose.updateMatrix()
   debris.setMatrixAt(count,pose.matrix)
   pieces[count++]=p
  }
  pieces.length=debris.count=count
  debris.visible=count>0
  debris.instanceMatrix.needsUpdate=true
 }
 return {update,strike,load:n=>trailer?.userData.load(n)}
}
