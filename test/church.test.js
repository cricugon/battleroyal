import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {Match} from '../dist/match.mjs'
import {EYE_HEIGHT,ITEMS} from '../shared/catalog.js'

const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {churchBase,churchPoint,churchLocal,choirY,pewRows,pewSides,churchFurniture} from './shared/church.js'
  export {installObstacles,canMove,moveStep,floorY,rayLimit,PLAYER_HEIGHT} from './shared/physics.js'
  export {advanceHeight} from './shared/motion.js'
  export {blocked,street} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {churchBase,churchPoint,churchLocal,choirY,pewRows,pewSides,churchFurniture,installObstacles,
 canMove,moveStep,floorY,rayLimit,PLAYER_HEIGHT,advanceHeight,blocked,street}=api.exports
installObstacles()

const at=(u,v)=>({...churchPoint(u,v),yaw:0,jump:0,vy:0,deck:null})
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} ≠ ${b}`)
function go(p,u,v,roam=false){
 const {x,z}=churchPoint(u,v)
 moveStep(p,x-p.x,z-p.z,null,roam)
 assert.equal(advanceHeight(p,.025),false)
 close(p.x,x);close(p.z,z)
}
function clear([u,v,h],[a,b,y]){
 const p=churchPoint(u,v,h),q=churchPoint(a,b,y)
 const x=q.x-p.x,z=q.z-p.z,dy=q.y-p.y,d=Math.hypot(x,z,dy)
 return Math.abs(rayLimit(p.x,p.y,p.z,x/d,dy/d,z/d,d)-d)<.001
}

for(const mode of ['Individual','Todos contra todos','Duelo por equipos']){
 test('Iglesia · '+mode+' entra por el atrio, cruza la nave y sale a la calle por el trastero',()=>{
  const p=at(5.44,1.3)
  const roam=mode==='Individual'
  if(mode==='Duelo por equipos')p.team='blue'
  for(const [u,v] of [[5.44,-1],[5.44,-4.26],[17.2,-4.26],[17.2,-9.805],[22.6,-9.805]]){
   go(p,u,v,roam)
   close(p.y,churchBase)
   assert.equal(street(p.x,p.z),'Iglesia de la Purísima')
   assert.ok(blocked(p.x,p.z,.32,true)) // La huella sigue cerrada para vehículos.
  }
  go(p,24.6,-9.805,roam)
  assert.ok(p.y<churchBase)
  go(p,17.2,-9.805,roam)
  go(p,17.2,-4.26,roam)
  go(p,5.44,-4.26,roam)
  go(p,5.44,1.3,roam)
  assert.notEqual(street(p.x,p.z),'Iglesia de la Purísima')
 })
}

test('Los muros, la sacristía cerrada, los bancos, pilares y muebles impiden el paso',()=>{
 for(const [u,v] of [[8,0],[11,-8.536],[.16,-4.48],[0,-11.66],[23.58,-10.51],[0,-6.8],
  [3.68,-2.86],[3.68,-5.68],...pewRows.flatMap(u=>pewSides.map(([v,V])=>[u,(v+V)/2])),
  ...churchFurniture.map(([u,U,v,V])=>[(u+U)/2,(v+V)/2])]){
  const p=at(u,v)
  assert.equal(canMove(p,p.x,p.z),false,`u=${u}, v=${v}`)
 }
 const p=at(17.2,-4.26)
 for(const [u,h] of [[18.35,0],[18.54,.15],[18.9,.30],[19.25,.45],[19.52,.45]]){
  go(p,u,-4.26)
  close(p.y,churchBase+h)
 }
 go(p,17.2,-4.26)
 close(p.y,churchBase)
})

test('Dos tramos de nueve peldaños, rellano y vuelta. El coro se cruza por debajo sin cambiar de altura',()=>{
 const p=at(2,-4.48)
 close(floorY(p),churchBase)
 go(p,2,-3.06)
 for(let i=1;i<=9;i++){
  go(p,-(i-.5)*2.24/9,-3.06)
  close(p.y,churchBase+1.56*i/9)
 }
 go(p,-2.86,-3.06)
 go(p,-2.86,-4.48)
 close(p.y,churchBase+1.56)
 for(let i=1;i<=9;i++){
  go(p,-2.24+(i-.5)*2.24/9,-4.48)
  close(p.y,churchBase+1.56+1.56*i/9)
 }
 go(p,2,-4.48)
 assert.equal(p.deck,choirY)
 close(p.y,choirY)
 p.vy=4.62
 for(let i=0;i<32;i++){
  moveStep(p,.17,-.097)
  assert.ok(!advanceHeight(p,.025))
  assert.ok(churchLocal(p.x,p.z).u<3.53&&p.y>=choirY)
 }
 go(p,2,-4.48)
 go(p,-2.86,-4.48)
 go(p,-2.86,-3.06)
 go(p,2,-3.06)
 go(p,2,-4.48)
 assert.equal(p.deck,null)
 close(p.y,churchBase)
})

test('Los dinteles limitan la cabeza al saltar y no se cambia al coro saltando desde la nave',()=>{
 for(const [u,v,limit] of [[5.44,0,2.34],[17.2,-8.536,2.25],[23.55,-9.805,2.07],[2,-3.5,2.94]]){
  const p=at(u,v)
  p.vy=4.62
  for(let i=0;i<40;i++){
   assert.equal(advanceHeight(p,.025),false)
   assert.ok(p.jump+PLAYER_HEIGHT<=limit+.001)
   assert.equal(p.deck,null)
  }
  close(p.jump,0)
 }
})

test('Las balas cruzan las puertas y el pasillo central. El coro, los bancos y la mesa cubren a su altura',()=>{
 for(const [from,to] of [
  [[5.44,2,1.5],[5.44,-4.26,1.5]],[[17.2,-4.26,1.5],[17.2,-11,1.5]],[[25,-9.805,1.5],[17,-9.805,1.5]],
  [[1,-3.06,1.4],[-1,-3.06,1.4]],[[2,-4.48,4.52],[-2,-4.48,4.52]],[[2,-4.48,4.52],[20,-4.48,2]],
  [[1,-4.26,1.5],[20,-4.26,1.5]],[[5.44,-2,1.3],[17.2,-2,1.3]],[[17.2,-4.26,1.6],[21.5,-4.26,1.6]],
  [[2,-4.26,2.65],[5,-4.26,2.65]]
 ])assert.ok(clear(from,to),String(from))
 for(const [from,to] of [
  [[5.44,2,2.6],[5.44,-4,2.6]],[[7.5,1,1.5],[7.5,-4,1.5]],[[16,-4,1.5],[16,-11,1.5]],
  [[1,-4.48,1.4],[-1,-4.48,1.4]],[[2,-4.48,4.52],[2,-4.48,1]],[[2,-4.48,3.8],[5,-4.48,3.8]],
  [[5.44,-2,.75],[17.2,-2,.75]],[[17.2,-4.26,1.2],[21.5,-4.26,1.2]],
  [[2,-4.26,2.8],[5,-4.26,2.8]]
 ])assert.ok(!clear(from,to),String(from))
})

for(const duel of [false,true]){
 test('Iglesia · '+(duel?'Duelo por equipos':'Todos contra todos')+' permite hacer daño desde el coro y desde el pasillo',()=>{
  const m=new Match({now:900000,crowd:false})
  const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
  const b=m.join({id:'b',name:'Luis'},'pc',duel?'blue':undefined)
  for(const [p,u] of [[a,3.35],[b,14.4]]){
   Object.assign(p,at(u,-4.268),{shieldUntil:0,armor:0,weapons:[{id:'pistol',mag:ITEMS.pistol.mag},null]})
  }
  a.y=a.deck=choirY
  for(const [from,to] of [[a,b],[b,a]]){
   const x=from.x-to.x,z=from.z-to.z,hp=to.hp
   m.action(from,{type:'fire',yaw:Math.atan2(x,z),pitch:Math.atan2(to.y+1.251-from.y-EYE_HEIGHT,Math.hypot(x,z))})
   assert.ok(to.hp<hp)
  }
 })
}

test('La sala conserva la cota del coro al reconectar y al mirar el estado de otro jugador',()=>{
 const m=new Match({now:900000,crowd:false})
 const user={id:'a',name:'Ana'}
 const p=m.join(user)
 Object.assign(p,at(-1.6,-4.48))
 const target=churchPoint(2,-4.48)
 const yaw=Math.atan2(p.x-target.x,p.z-target.z)
 for(let i=0;i<40;i++){
  m.input(p,{yaw,pitch:0,right:0,forward:1})
  m.step(.025,m.now+25)
 }
 close(p.y,choirY)
 assert.equal(m.privateState(p).deck,choirY)
 assert.equal(m.publicState(p).deck,choirY)
 m.disconnect(p)
 const back=m.join(user)
 m.step(.025,m.now+25)
 close(back.y,choirY)
})
