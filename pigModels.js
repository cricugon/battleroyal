import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {piece} from './corderoModel.js'
import {pigBarn,pigPens,demoPen} from './shared/pigBarn.js'
import {taskMs} from './shared/josua.js'
import {PIG_LIMIT} from './shared/pigCare.js'
import {detailed} from './quality.js'

const {PI,sin,cos,hypot}=Math
const {smoothstep,lerp}=T.MathUtils

// Tirantes, peto y bolsillo en las dos caras de la misma tela. Quedan
// ligados a los huesos del torso cuando Josua se inclina hacia la piara.
function coveralls(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const g=sheet.getContext('2d')
 const fill=(c,...area)=>{g.fillStyle=c;g.fillRect(...area)}
 const cotton='#dda348',bib='#225a56',edge='#123b3b',thread='#80a693'
 fill(cotton,0,0,1024,1024)
 fill(edge,896,335,128,26)
 fill('#b87f2e',896,326,128,7)
 fill(bib,0,442,896,582)
 for(const x of [224,672]){
  fill('#774221',x-78,0,156,25)
  fill('#aa702c',x-78,25,156,14)
  fill(bib,x-149,189,298,260)
  fill(edge,x-149,189,298,7)
  fill(thread,x-149,201,298,3)
  for(const s of [-1,1]){
   const h=x+s*101
   fill(edge,h-29,0,58,214)
   fill(bib,h-25,0,50,222)
   fill(thread,h+s*19,0,3,200)
   fill('#cfbc99',h-32,148,64,43)
   fill(edge,h-23,156,46,26)
   fill('#99764c',h-11,203,22,22)
   fill('#ead8ad',h-10,203,18,8)
   fill(edge,x+s*141,209,6,238)
   fill(thread,x+s*136,209,2,238)
  }
  fill(edge,x-223,537,446,26)
  fill(thread,x-223,540,446,3)
  for(const s of [-1,1])fill(bib,x+115*s,532,22,44)
 }
 fill(edge,107,264,234,134)
 fill('#2e6a62',111,264,225,129)
 fill(thread,111,270,225,4)
 fill('#d7bc87',137,291,174,52)
 g.fillStyle=edge;g.textAlign='center';g.font='900 34px Arial'
 g.fillText('JOSUA',224,330)
 for(const x of [41,355,572,793]){
  fill(edge,x-35,645,70,126)
  fill('#2d6762',x-32,652,64,115)
  fill(thread,x-32,667,64,4)
 }
 fill('#252f2c',0,882,896,142)
 fill('#485745',0,891,896,10)
 for(let i=0;i<520;i++)fill('#b99c6b5c',(i*87)%896,959+sin(i)*94,(i%7)+2,i%5+1)
 const map=new T.CanvasTexture(sheet)
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 return map
}
export function createJosua(){
 const actor=makeAvatar({body:0,skin:3,hair:0,hairColor:0,outfit:0})
 actor.name='Josua'
 const {joints,dispose}=actor.userData
 const mesh=actor.children[0],mat=mesh.material,tailor=mat.onBeforeCompile
 mesh.scale.multiplyScalar(1.054)
 mesh.scale.x*=.843
 mesh.scale.z*=.88
 joints.Head.scale.set(1.068,1,1.043)
 const {position,color}=joints.Head.children.find(o=>o.isMesh).geometry.attributes
 // Clarear la coronilla y retirar el pelo de las sienes.
 for(let i=0;i<position.count;i++){
  const y=position.getY(i),z=position.getZ(i),x=position.getX(i)
  const k=smoothstep(y+.41*z+.013*sin(75*x)**2,.181,.207)
  position.setY(i,y-.019*k)
  position.setZ(i,z-.012*k)
  color.setXYZ(i,.027,.02,.018)
 }
 const suit=coveralls()
 mat.customProgramCacheKey=()=>'josua'
 mat.onBeforeCompile=(shader,renderer)=>{
  tailor(shader,renderer)
  shader.uniforms.uniformMap.value=suit
  shader.uniforms.lining.value.set(0x714521)
 }
 actor.userData.dispose=()=>{suit.dispose();dispose()}
 return actor
}

// El origen de cada cerdo está bajo el vientre. Las patas pivotan en la
// cadera y el cuello cabecea por separado para hozar o mirar al comedero.
const skin=0xffb49b,ear=0xe58274,pale=0xffc7ad,hoof=0x613e36
function body({oval,rod,ring}){
 oval(skin,0,.446,-.048,.247,.251,.484,0,0,13)
 oval(pale,0,.358,.01,.229,.182,.344)
 for(const s of [-1,1]){
  oval(skin,s*.106,.4,-.297,.14,.212,.211)
  oval(skin,s*.126,.414,.216,.119,.196,.183)
 }
 rod(ear,0,.553,-.466,0,.592,-.55,.015)
 ring(ear,.014,.61,-.555,.034,.011,1.1,PI*1.72)
}
function head({oval,rod,box}){
 oval(skin,0,.016,.133,.188,.186,.206,0,0,12)
 oval(skin,0,-.021,.223,.15,.117,.161,.23)
 oval(0xaa5c50,0,-.081,.293,.088,.012,.077,.14)
 oval(pale,0,-.095,.252,.1,.036,.097,.18)
 oval(0xe9877e,0,-.043,.362,.091,.065,.044,-.1,0,12)
 for(const s of [-1,1]){
  oval(0x653835,s*.039,-.041,.4,.014,.021,.009,-.1,.12*s)
  oval(0x523b33,s*.139,.04,.255,.029,.022,.023)
  oval(0x211c24,s*.146,.041,.262,.015,.017,.02)
  oval(0xfff9ec,s*.154,.05,.277,.005,.006,.005)
  oval(skin,s*.14,.173,.089,.092,.131,.048,-.24,-.67*s)
  oval(ear,s*.149,.184,.128,.063,.107,.017,-.25,-.67*s)
  oval(skin,s*.215,.237,.104,.057,.046,.048,.12,-.4*s)
 }
 box(0xe9a429,-.222,.177,.146,.053,.064,.012)
 rod(0xfdeca3,-.222,.185,.145,-.222,.185,.154,.009)
}
function leg({rod,oval}){
 oval(skin,0,-.04,.002,.07,.131,.09)
 rod(0xf0a487,0,-.093,0,0,-.257,.006,.046)
 oval(hoof,0,-.271,.025,.048,.038,.068,0,0,7)
}
function distant({oval,rod}){
 oval(skin,0,.43,-.04,.25,.24,.49,0,0,7)
 oval(skin,0,.443,.418,.18,.18,.222,.21,0,6)
 oval(ear,0,.406,.61,.094,.069,.056,0,0,5)
 for(const s of [-1,1]){
  oval(skin,s*.152,.588,.351,.059,.11,.041,0,-.59*s,0)
  for(const z of [-.26,.24])rod(skin,s*.127,.28,z,s*.127,.03,z,.06,4)
 }
}
const herds=[demoPen,...pigPens]
const tints=[0xffffff,0xfcf3e7,0xf6d8d1,0xffe6d3,0xfaeded].map(c=>new T.Color(c))
const columns=[-2,2,0,-1,1]
const demoSpots=[[-2.83,2.52,-.71],[.07,2.78,.14],[2.77,1.67,.84]]
const capacity=demoSpots.length+PIG_LIMIT*pigPens.length
// La piara siempre permanece entre las paredes. No calcular otra esfera
// en cada fotograma ni dibujarla desde el camino mirando hacia la Vega.
const bounds=new T.Sphere(new T.Vector3(0,.5,0),63)
function flockPart(root,name,make,n=capacity){
 const {geometry,material}=piece(name,make)
 const mesh=new T.InstancedMesh(geometry,material,n)
 mesh.name=name
 mesh.receiveShadow=true
 mesh.boundingSphere=bounds
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(mesh)
 return mesh
}
export function createPigs(scene){
 const root=new T.Group()
 root.name='Piara de la Nava'
 root.position.set(pigBarn.x,pigBarn.y,pigBarn.z)
 scene.add(root)
 const bellies=flockPart(root,'Gorrinos · lomo y rabo',body)
 const heads=flockPart(root,'Gorrinos · hocicos',head)
 const feet=flockPart(root,'Gorrinos · trote',leg,capacity*4)
 const far=flockPart(root,'Gorrinos · fondo',distant)
 const disk=new T.CircleGeometry(1,12).rotateX(-PI/2)
 const shade=new T.InstancedMesh(disk,new T.MeshBasicMaterial({color:0x352818,transparent:true,opacity:.26,depthWrite:false}),capacity)
 shade.name='Gorrinos · sombra'
 shade.boundingSphere=bounds
 root.add(shade)
 const origin=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4()
 function draw(mesh,tint,x,y,z,pitch,width=1,depth=1){
  part.position.set(x,y,z)
  part.rotation.set(pitch,0,0)
  part.scale.set(width,1,depth)
  part.updateMatrix()
  if(tint)mesh.setColorAt(mesh.count,tint)
  mesh.setMatrixAt(mesh.count++,matrix.multiplyMatrices(origin.matrix,part.matrix))
 }
 function drawPig(pen,i,t,close,action,amount){
  const n=pen.id*PIG_LIMIT+i,phase=n*15.3
  const demo=!pen.id&&demoSpots[i]
  // Las cuatro filas dejan libre la vuelta hasta los puestos de trabajo.
  const x=demo?demo[0]:columns[i%5]*1.44
  const z=demo?demo[1]:2.85-2.24*Math.floor(i/5)
  // El que está al lado del cubo se acerca al ruido del grano o del agua.
  const side=action===0&&i===0?-1:action===3&&i===(demo?2:1)?1:0
  const approach=side?amount:0
  const a=demo?demo[2]:i<2?(i?1:-1)*.86:sin(phase)*PI
  const walk=close?.5+.5*cos(t*1.6+phase):0
  const angle=lerp(a+.24*sin(t*.79+phase),side*PI/2,approach)
  const d=.16*sin(t*1.6+phase)
  const u=lerp(x+d*sin(angle),side*3.93,approach),v=lerp(z+d*cos(angle),2.52,approach)
  const c=cos(pen.yaw),s=sin(pen.yaw)
  const scale=(demo?.99:.91)+.045*cos(phase)
  origin.position.set(pen.x-pigBarn.x+c*u+s*v,.016,pen.z-pigBarn.z+c*v-s*u)
  origin.rotation.y=angle+pen.yaw
  origin.scale.setScalar(scale)
  origin.updateMatrix()
  draw(shade,null,0,0,-.01,0,.315,.628)
  const tint=tints[n%tints.length]
  if(!close)return draw(far,tint,0,0,0,0)
  const stride=sin(t*8+phase)*walk
  draw(bellies,tint,0,.008*Math.abs(stride),0,.018*sin(t*2.7+phase))
  const tilt=lerp(.12+.32*sin(t*1.67+phase),-.198,approach)+.055*sin(t*7+phase)
  draw(heads,tint,0,.445,.296,tilt)
  for(const side of [-1,1])for(const end of [-1,1]){
   const step=side*end*stride
   draw(feet,tint,.135*side,.296+.036*Math.max(0,step),end>0?.234:-.284,.225*step)
  }
 }
 let last=-Infinity
 function update(p,pens,now,m){
  root.visible=true
  if(now-last<42&&now>=last)return
  last=now
  for(const mesh of root.children)mesh.count=0
  const t=now/1000
  for(const pen of herds){
   const count=pen.id?pens?.find(r=>r.id===pen.id)?.count:demoSpots.length
   const gap=hypot(p.x-pen.x,p.z-pen.z)
   const task=m?.phase==='task'&&m.pen===pen.id
   if(!count||gap>79&&!task)continue
   const close=gap<(detailed?15:10)||task||!pen.id
   const progress=task?(now-m.since)/taskMs:0
   const approach=smoothstep(progress,.07,.45)-smoothstep(progress,.75,1)
   for(let i=0;i<Math.min(PIG_LIMIT,count);i++)drawPig(pen,i,t,close,task?m.index:-1,approach)
  }
  for(const mesh of root.children){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 return {root,update}
}
