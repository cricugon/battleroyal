import * as T from 'three'
import {canvas,texture} from './geometry.js'
import {prng} from './world.js'
import {estancoPoint,estancoLocal,entranceHalf,entranceTop,estancoDoor,fixtures} from './shared/estanco.js'
import {prepareEstanco} from './estancoDecor.js'

const entrance=estancoPoint(0,0)
const basic=options=>new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide,...options})
function board(group,x,y,z,w,h,material){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
 mesh.position.set(x,y,z);group.add(mesh)
 return mesh
}

// Baldosa hidráulica envejecida, sombras de los muebles y la luz que
// entra desde Mayor. La textura se recorta al contorno de la planta baja.
function floor(group){
 const map=texture(canvas(768,768,(g,w,h)=>{
  const random=prng(316)
  g.fillStyle='#594536';g.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=32){
   const tone=156+Math.floor(random()*26)
   g.fillStyle='rgb('+tone+','+(tone-21)+','+(tone-43)+')'
   g.fillRect(x,y,31,31)
   g.strokeStyle='#5e382d7b';g.lineWidth=.8;g.strokeRect(x+4,y+4,23,23)
   for(let j=0;j<20;j++){
    g.fillStyle=j%2?'#ffffff36':'#38180839'
    g.fillRect(x+random()*30,y+random()*30,1+random(),1+random())
   }
   for(const a of [0,31])for(const b of [0,31]){
    g.fillStyle='#5c3a2f';g.fillRect(x+(a?28:0),y+(b?28:0),3,3)
   }
  }
  const shade=g.createRadialGradient(253,780,50,253,780,780)
  shade.addColorStop(0,'#ffecbc33');shade.addColorStop(.33,'#230d052c');shade.addColorStop(1,'#2c170ed7')
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  g.shadowColor='#220e05bf';g.shadowBlur=22;g.fillStyle='#40261589'
  for(const [a,b,c,d] of fixtures)g.fillRect((a+2.7)*96,768+c*96,(b-a)*96,(d-c)*96)
  g.shadowBlur=0;g.fillStyle='#3c2618';g.fillRect(184,684,150,78)
  g.fillStyle='#855432';g.fillRect(188,688,142,70)
  for(let i=0;i<46;i++){g.fillStyle='#3b261b6e';g.fillRect(189+i*3,688,1,70)}
 }),false)
 const xyz=[],uv=[],ix=[]
 for(const [l,r,a,b] of [[-2.7,2.26,-7.85,-.13],[2.26,5.3,-7.85,-4.93]]){
  const n=xyz.length/3
  for(const [x,z] of [[l,a],[r,a],[r,b],[l,b]]){
   xyz.push(x,0,z);uv.push((x+2.7)/8,-z/8)
  }
  ix.push(n,n+1,n+2,n,n+2,n+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix)
 group.add(new T.Mesh(geo,basic({map})))
}

function entrancePanel(closed){
 const map=texture(canvas(closed?320:192,512,(g,w,h)=>{
  const random=prng(346)
  g.fillStyle='#4b2b1d';g.fillRect(0,0,w,h)
  for(let j=0;j<500;j++){
   g.fillStyle=j%2?'#32160b4d':'#ad7f4e49'
   g.fillRect(random()*w,random()*h,random()*2,14+random()*124)
  }
  if(closed){
   g.fillStyle='#2e1d17'
   for(let x=0;x<w;x+=12)g.fillRect(x,0,2,h)
   g.fillStyle='#f9ecc6';g.fillRect(68,180,184,68)
   g.fillStyle='#592716';g.font='bold 34px Cond, sans-serif';g.textAlign='center'
   g.fillText('CERRADO',160,209)
   g.font='18px Cond, sans-serif';g.fillText('Duelo por equipos',160,233)
   return
  }
  g.lineWidth=4
  for(const [top,bottom] of [[22,293],[320,490]]){
   g.strokeStyle='#97603e';g.strokeRect(14,top,w-28,bottom-top)
   g.strokeStyle='#2a150d';g.strokeRect(19,top+5,w-38,bottom-top-10)
  }
  g.clearRect(21,29,w-42,257)
  const glass=g.createLinearGradient(0,0,w,h*.4)
  glass.addColorStop(0,'#b3c2c752');glass.addColorStop(.43,'#a69b6b32')
  glass.addColorStop(.46,'#fff8df64');glass.addColorStop(.65,'#d7e1d43c')
  g.fillStyle=glass;g.fillRect(21,29,w-42,257)
  g.fillStyle='#492816';g.fillRect(20,119,w-40,9)
  g.fillStyle='#bb9153';g.fillRect(8,270,27,64)
  g.fillStyle='#794524';g.fillRect(15,277,15,51)
  g.fillStyle='#e7c186';g.fillRect(16,278,9,47)
  g.fillStyle='#765435';g.fillRect(0,495,w,17)
 }),false)
 return basic({map,transparent:!closed,depthWrite:closed,forceSinglePass:true})
}

let shop
export function installEstanco(scene){
 const group=new T.Group()
 group.position.set(entrance.x,entrance.y,entrance.z)
 group.rotation.y=entrance.yaw
 scene.add(group)
 const closed=board(group,0,entranceTop/2,.079,2*entranceHalf+.01,entranceTop+.01,entrancePanel(true))
 const backing=board(group,0,entranceTop/2,-.038,2*entranceHalf+.01,entranceTop+.01,basic({color:0x382a1e}))
 const glass=entrancePanel(false)
 const leaves=[-1,1].map(side=>{
  const leaf=board(group,side*entranceHalf/2,entranceTop/2,-.026,entranceHalf+.004,entranceTop,glass)
  leaf.scale.x=side
  return leaf
 })
 closed.visible=false
 shop={group,closed,backing,leaves,open:0,clock:0,wait:0}
}
function prepare(s){
 const local=s.local=new T.Group()
 s.group.add(local)
 floor(local)
 s.tick=prepareEstanco(local)
}
export function updateEstanco(dt,player,others,duel=false,talking=false){
 const s=shop
 if(!s||!player)return
 const range=(player.x-entrance.x)**2+(player.z-entrance.z)**2
 s.closed.visible=duel
 s.backing.visible=!duel&&range>28*28
 for(const leaf of s.leaves)leaf.visible=!duel
 if(duel||s.backing.visible){
  if(s.local)s.local.visible=false
  if(s.open)for(const leaf of s.leaves)leaf.position.x=leaf.scale.x*entranceHalf/2
  s.open=s.wait=0
  return
 }
 if(!s.local)prepare(s)
 s.local.visible=true
 const slide=estancoDoor(s,dt,player,others,duel)
 for(const leaf of s.leaves)leaf.position.x=leaf.scale.x*(entranceHalf/2+.90*slide)
 if(range<14*14){
  const {x,z}=estancoLocal(player)
  s.tick(s.clock+=dt,x,z,talking)
 }
}
