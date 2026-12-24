import * as T from 'three'
import {canvas,texture} from './geometry.js'
import {prng} from './world.js'
import {storePoint,storeLocal,storeFloor,frontPanels,windows,shelves,doorHalf,doorPosition} from './shared/superM.js'
import {createSuperDecor} from './superDecor.js'

const entrance=storePoint(0,0)
const basic=options=>new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide,...options})
const board=(group,x,y,z,w,h,material)=>{
 const m=new T.Mesh(new T.PlaneGeometry(w,h),material)
 m.position.set(x,y,z);group.add(m)
 return m
}

// Una textura para la solera, el falso techo y las paredes. Las huellas de
// los muebles proyectan sombras suaves sobre la baldosa sin luces dinámicas.
function finishes(g,w,h){
 const rand=prng(147)
 g.fillStyle='#aba08c';g.fillRect(0,0,w,h)
 const tile=40
 for(let x=0;x<w;x+=tile)for(let y=0;y<760;y+=tile){
  const tone=219+Math.floor(rand()*10)
  g.fillStyle='rgb('+tone+','+(tone-9)+','+(tone-25)+')'
  g.fillRect(x+1,y+1,tile-1,tile-1)
  g.fillStyle='#ffffff88';g.fillRect(x+1,y+1,tile-1,1)
  for(let i=0;i<36;i++){
   g.fillStyle=i%2?'#ffffff49':'#756a5724'
   g.fillRect(x+1+rand()*37,y+1+rand()*37,rand()*2.2,rand()*2.4)
  }
 }
 // Reflejo amplio de las filas de luminarias.
 for(const x of [255,469,672,870]){
  const sheen=g.createLinearGradient(x-80,0,x+80,0)
  sheen.addColorStop(0,'#ffffff00');sheen.addColorStop(.5,'#fffef268');sheen.addColorStop(1,'#ffffff00')
  g.fillStyle=sheen;g.fillRect(x-80,0,160,760)
 }
 g.save()
 g.shadowColor='#392f23ae';g.shadowBlur=27;g.fillStyle='#7e776c85'
 for(const [a,b,c,d] of shelves)g.fillRect((a+2.75)*100,(c+7.7)*100,(b-a)*100,(d-c)*100)
 g.shadowBlur=48;g.lineWidth=7;g.strokeStyle='#665746'
 g.strokeRect(0,0,1005,754)
 g.restore()
 // Felpudo de fibra estriada bajo la puerta.
 g.fillStyle='#303945';g.fillRect(195,642,160,95)
 g.fillStyle='#675e56';g.fillRect(199,646,152,87)
 g.fillStyle='#221d1a44'
 for(let i=0;i<37;i++)g.fillRect(201+i*4,647,2,85)
 g.font='800 30px Cond, sans-serif';g.textAlign='center'
 g.fillStyle='#f9dd91';g.fillText('SUPER M',275,702)
 // Las juntas de la retícula del falso techo siguen la dirección del pasillo.
 g.fillStyle='#fcfcf8';g.fillRect(0,766,w,184)
 g.strokeStyle='#b8b8b2';g.lineWidth=1.5
 for(let i=0;i<17;i++)for(let j=0;j<13;j++)g.strokeRect(2+i*60,768+j*13,60,13)
 const wash=g.createLinearGradient(0,958,0,1023)
 wash.addColorStop(0,'#c9c9c9');wash.addColorStop(.21,'#f9f9f7')
 wash.addColorStop(.7,'#eeefeb');wash.addColorStop(1,'#aeada7')
 g.fillStyle=wash;g.fillRect(0,954,w,70)
 g.fillStyle='#0002';g.fillRect(780,954,244,70)
}
function room(group){
 const pos=[],uv=[],ix=[]
 const rect=(a,b,c,d,left,top,right,bottom)=>{
  const i=pos.length/3
  pos.push(...a,...b,...c,...d)
  uv.push(left/1024,1-top/1024,right/1024,1-top/1024,right/1024,1-bottom/1024,left/1024,1-bottom/1024)
  ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 const slab=(y,top,bottom)=>rect([-2.77,y,-7.72],[7.32,y,-7.72],[7.32,y,-.15],[-2.77,y,-.15],2,top,1007,bottom)
 slab(0,2,756)
 slab(2.95,768,937)
 function wall(x,z,X,Z,base=0,top=2.95,dark=false){
  const start=dark?800:2
  rect([x,top,z],[X,top,Z],[X,base,Z],[x,base,z],start,1021-top*21,start+218,1021-base*21)
 }
 wall(-2.75,-.16,-2.75,-6.55)
 wall(-2.75,-6.55,1.52,-6.55)
 wall(1.52,-7.70,7.30,-7.70)
 wall(7.30,-7.70,7.30,-.16)
 wall(1.52,-7.70,1.52,-4.85)
 // Pilar integrado en la cabecera del mueble de alimentación.
 wall(2.87,-2.14,3.19,-2.14)
 wall(3.19,-2.46,2.87,-2.46)
 for(const x of [2.87,3.19])wall(x,-2.14,x,-2.46,0,2.95,true)
 for(const [a,b,c,d] of frontPanels(-2.75,7.30,0,2.95))wall(a,-.16,b,-.16,c,d)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(ix)
 const map=texture(canvas(1024,1024,finishes),false)
 group.add(new T.Mesh(geometry,basic({map})))
}

function slidingGlass(){
 const map=texture(canvas(192,512,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,w,h*.4)
  grad.addColorStop(0,'#a4d5e83d');grad.addColorStop(.57,'#edfaff1b')
  grad.addColorStop(.58,'#daf7ff46');grad.addColorStop(.8,'#e7f8ff1b')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  g.fillStyle='#24344c';g.fillRect(0,241,w,46)
  g.fillStyle='#ecba48';g.fillRect(0,236,w,4);g.fillRect(0,289,w,4)
  g.font='bold 29px Cond, sans-serif';g.fillStyle='#fff9f3';g.textAlign='center'
  g.fillText('SUPER M',w*.5,274)
  g.strokeStyle='#403e3c';g.lineWidth=21;g.strokeRect(0,0,w,h)
  g.strokeStyle='#b3b0a7';g.lineWidth=16;g.strokeRect(0,0,w,h)
  g.fillStyle='#7d7972';g.fillRect(0,h-27,w,27)
  g.fillStyle='#b9b8b3';g.fillRect(0,h-24,w,19)
 }),false)
 return basic({map,transparent:true,depthWrite:false,forceSinglePass:true})
}

function safeSign(){
 const map=texture(canvas(256,320,(g,w,h)=>{
  g.fillStyle='#e7e4dc';g.fillRect(0,0,w,h)
  g.fillStyle='#26334c';g.fillRect(6,6,w-12,h-12)
  g.fillStyle='#faf8ed';g.fillRect(11,11,w-22,198)
  g.fillStyle='#29303a'
  g.fillRect(71,81,120,31);g.fillRect(84,106,38,47);g.fillRect(122,126,22,6);g.fillRect(138,106,6,25)
  g.lineWidth=15;g.strokeStyle='#c83030'
  g.beginPath();g.arc(128,109,80,0,Math.PI*2);g.stroke()
  g.beginPath();g.moveTo(72,53);g.lineTo(184,165);g.stroke()
  g.textAlign='center';g.fillStyle='#faf8ed';g.font='800 44px Cond, sans-serif'
  g.fillText('ZONA',128,253);g.fillText('SEGURA',128,298)
 }),false)
 return basic({map})
}

function shutters(){
 const map=texture(canvas(384,512,(g,w,h)=>{
  g.fillStyle='#927a67';g.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=14){
   g.fillStyle='#665147';g.fillRect(0,y,w,2)
   g.fillStyle='#c2ab96';g.fillRect(0,y+2,w,2)
  }
  g.fillStyle='#f3eee1';g.fillRect(58,149,268,106)
  g.fillStyle='#78382f';g.fillRect(62,153,260,98)
  g.textAlign='center';g.fillStyle='#fff9ed';g.font='800 54px Cond, sans-serif'
  g.fillText('CERRADO',w/2,207);g.font='24px Cond, sans-serif'
  g.fillText('DUELO POR EQUIPOS',w/2,237)
 }),false)
 return basic({map})
}

let store
export function installSuperM(scene){
 const group=new T.Group()
 group.position.set(entrance.x,storeFloor,entrance.z)
 group.rotation.y=entrance.yaw
 scene.add(group)
 // Una única superficie de fondo cierra los huecos en la vista lejana.
 const distant=board(group,3.1,1.21,-.055,8.0,2.49,basic({color:0x585f64}))
 store={group,distant,open:0,clock:0,wait:0}
}
function prepare(s){
 const local=s.local=new T.Group()
 s.group.add(local)
 room(local)
 const glass=slidingGlass()
 s.leaves=[-1,1].map(side=>board(local,side*doorHalf/2,1.10,.087,doorHalf+.004,2.20,glass))
 s.closed=board(local,0,1.1,.139,1.70,2.21,shutters())
 s.sign=board(local,-2.12,1.63,.023,.404,.505,safeSign())
 const pane=basic({color:0xb4def7,transparent:true,opacity:.14,depthWrite:false,forceSinglePass:true})
 for(const x of windows)board(local,x,1.625,-.018,1.97,1.45,pane)
 s.tick=createSuperDecor(local)
}
export function updateSuperM(dt,player,others,duel=false,talking=false){
 const s=store
 if(!s||!player)return
 const range=(player.x-entrance.x)**2+(player.z-entrance.z)**2
 if(range>36*36){
  if(s.local)s.local.visible=false
  s.distant.visible=true
  s.open=s.wait=0
  return
 }
 if(!s.local)prepare(s)
 s.distant.visible=false
 s.local.visible=true
 s.closed.visible=duel
 s.sign.visible=!duel
 const slide=doorPosition(s,dt,player,others,duel)
 const {x,z}=storeLocal(player)
 for(const [i,leaf] of s.leaves.entries()){
  leaf.visible=!duel
  leaf.rotation.y=z<leaf.position.z?Math.PI:0
  leaf.position.x=(i?1:-1)*(doorHalf/2+.92*slide)
 }
 if(range<=15*15){
  s.tick(s.clock+=dt,x,z,talking)
 }
}
