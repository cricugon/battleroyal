import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {huntTowers,onHuntTower,huntTowerFootprint,towerRoofY,towerClearance} from '../shared/huntTowers.js'
import {vegaHeight,ridgeX,trailHeads,trailZ,vegaEnd,vegaEntry,onVegaTrack} from '../shared/vega.js'
import {createWildlife} from '../shared/wildlife.js'
import {eyeHeight} from '../shared/stance.js'
import {Match} from '../dist/match.mjs'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {canMove,moveStep,floorY,rayLimit} from './shared/physics.js'
  export {integrate} from './shared/motion.js'
  export {playerLocation,resumeLocation} from './server/playerLocation.js'
  export {atlas} from './vegaMap.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
new Function('module',outputFiles[0].text)(bundle)
const {canMove,moveStep,floorY,rayLimit,integrate,playerLocation,resumeLocation,atlas}=bundle.exports
const walker=(x,z)=>({x,z,y:vegaHeight(x,z),yaw:0,pitch:0,jump:0,vy:0,vx:0,vz:0,deck:null,stance:'stand'})
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} debe coincidir con ${b}`)

test('Cinco torretas en los márgenes de la vereda, sin cortar el paso de coches ni animales',()=>{
 assert.equal(huntTowers.length,5)
 const map=atlas(vegaEntry)
 for(const [i,t] of huntTowers.entries()){
  assert.ok(map.includes('Torreta de caza T'+t.id))
  const before=i?huntTowers[i-1].z:vegaEntry.z
  assert.ok(before>t.z&&before-t.z<400)
  assert.ok(huntTowerFootprint(t.x,t.z)&&huntTowerFootprint(t.x,t.entryZ-.1))
  for(let dx=-2;dx<=2;dx+=.25)for(let dz=-2;dz<=8;dz+=.25){
   assert.ok(!onVegaTrack(t.x+dx,t.z+dz))
   assert.ok(towerClearance(t.x+dx,t.z+dz))
  }
 }
 for(let z=vegaEntry.z-10;z>vegaEnd+13;z-=.25){
  const x=ridgeX(z)
  assert.ok(!huntTowerFootprint(x,z,3.8)&&canMove({x,z},x,z))
 }
 for(const h of trailHeads)for(let x=vegaEntry.x;x<vegaEntry.x+31;x+=.25){
  const z=trailZ(h,x)
  assert.ok(!huntTowerFootprint(x,z,3.8)&&canMove({x,z},x,z))
 }
})

test('Desde el camino alto se puede subir y bajar solo andando, y reconectar en el mismo peldaño o planta',()=>{
 const match={carAt:()=>false}
 for(const t of huntTowers)for(const forward of [1,.61]){
  const z=t.entryZ+.9,p=walker(ridgeX(z),z)
  assert.ok(moveStep(p,t.x-p.x,0))
  near(p.x,t.x)
  p.y=floorY(p)
  let saved=false
  const walk=sign=>{
   const y=p.y
   assert.equal(integrate(p,{forward:sign*forward,right:0,yaw:0},1/60),false)
   assert.ok(Math.abs(p.y-y)<.2)
   assert.equal(p.jump,0)
  }
  function reconnect(){
   const dest=playerLocation(match,p),other=walker(0,0)
   assert.ok(resumeLocation(match,other,dest))
   assert.ok(onHuntTower(other))
   for(const axis of ['x','y','z','deck'])near(other[axis],p[axis])
   Object.assign(p,other)
  }
  for(let n=0;n<300&&p.z>t.z;n++){
   walk(1)
   if(!saved&&p.z<t.z+4){
    saved=true
    reconnect()
   }
  }
  assert.ok(saved&&p.z<=t.z)
  near(p.y,t.y)
  reconnect()
  for(let n=0;n<300&&p.z<z;n++)walk(-1)
  assert.ok(p.z>=z)
  assert.equal(p.deck,null)
  near(p.y,vegaHeight(p.x,p.z))
 }
})

test('Solo se entra por el pie de la escalera. Los tirantes y las barandas no se atraviesan',()=>{
 for(const t of huntTowers){
  for(const sign of [-1,1])for(const offset of [0,2.4,5.9]){
   const p=walker(t.x+sign*3,t.z+offset)
   moveStep(p,-sign*3,0)
   assert.ok(Math.abs(p.x-t.x)>1.25&&!onHuntTower(p))
   near(floorY(p),vegaHeight(p.x,p.z))
  }
  const below=walker(t.x,t.z-3)
  moveStep(below,0,3)
  near(below.z,t.z)
  assert.ok(!onHuntTower(below)&&floorY(below)<t.y-2.5)
  const corner=walker(t.x+1.16,t.z-1.45)
  assert.ok(rayLimit(corner.x,corner.y+1.83,corner.z,0,1,0,5)>.68)
  for(const [dx,dz] of [[4,0],[-4,0],[0,-4],[4,4]]){
   const p={...below,deck:t.y,y:t.y}
   moveStep(p,dx,dz)
   assert.ok(Math.abs(p.x-t.x)<1.3&&Math.abs(p.z-t.z)<1.3)
   near(floorY(p),t.y)
  }
 }
})

test('La sala registra un disparo real desde cada torreta, de pie y agachado',()=>{
 for(const t of huntTowers)for(const low of [false,true]){
  let shot
  const m=new Match({now:100000,crowd:false,emit:(type,data)=>{if(type==='shot')shot=data}})
  const p=m.join({id:'c'.repeat(24),name:'Carlos'},low?'mobile':'pc')
  Object.assign(p,walker(t.x,t.entryZ+.9),{huntUnlocked:true,shieldUntil:0,slot:0,weapons:[{id:'pistol',mag:12}]})
  const advance=(right,forward,yaw=0)=>{
   m.input(p,{yaw,pitch:0,right,forward})
   m.step(.025,m.now+25)
  }
  for(let n=0;p.z>t.z+.2&&n<170;n++)advance(0,1)
  for(let n=0;n<16;n++)advance(0,0)
  near(p.y,t.y)
  assert.ok(onHuntTower(p))
  if(low){
   for(let n=0;n<12;n++)advance(-1,0)
   m.action(p,{type:'crouch'})
   for(let n=0;n<16;n++)advance(0,0)
   assert.equal(eyeHeight(p),.96)
  }
  const {wild}=m.hunting
  const a=wild.animals.values().next().value
  wild.animals.clear()
  Object.assign(a,{species:'deer',size:1,x:t.x-20,z:p.z,y:vegaHeight(t.x-20,p.z),head:0,yaw:0,hp:100,state:'idle'})
  wild.animals.set(a.id,a)
  const pitch=Math.atan2(a.y+.95-p.y-eyeHeight(p),p.x-a.x)
  m.action(p,{type:'fire',yaw:Math.PI/2,pitch})
  assert.ok(shot?.hit&&a.hp<100,`T${t.id} · ${p.stance} · ${JSON.stringify(shot)}`)
  assert.equal(p.weapons[0].mag,11)
 }
})

test('El techo, el piso, las paredes y los postes detienen el tiro. Las ventanas dejan cazar en el claro',()=>{
 const wild=createWildlife(()=>.5)
 for(const t of huntTowers){
  const {x,y,z}=t
  near(rayLimit(x,y+1,z,0,-1,0,25),1)
  const roof=rayLimit(x,y+1,z,0,1,0,25)
  assert.ok(roof>1.55&&roof<2.4&&towerRoofY(t,x,z)>y+1+roof)
  assert.ok(rayLimit(x,y+.4,z,-1,0,0,25)<1.7)
  assert.ok(rayLimit(x,y+1.6,z-1.45,-1,0,0,25)<1.7)
  assert.ok(rayLimit(x,y+1.6,z,-1,0,0,25)===25)
  const a={id:1,species:'deer',size:1,x:x-20,y:vegaHeight(x-20,z),z,yaw:0,head:0}
  assert.ok(towerClearance(a.x,a.z))
  wild.animals.set(1,a)
  for(const stance of ['stand','crouch']){
   const o={x:x-(stance==='stand'?0:1.13),y:y+eyeHeight({stance}),z}
   const dx=a.x-o.x,dy=a.y+.95-o.y,d=Math.hypot(dx,dy)
   const dir={x:dx/d,y:dy/d,z:0}
   const limit=rayLimit(o.x,o.y,z,dir.x,dir.y,0,78)
   assert.ok(limit>d,`T${t.id} · ${stance} · alcance ${limit} de ${d}`)
   assert.equal(wild.trace(o,dir,limit)?.animal,a)
  }
 }
})
