import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {roadX,extraShoulder} from '../shared/bonanza.js'
import {junction,lane} from '../shared/cementerio.js'
import {createPickup} from '../shared/fiesta.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {drive,createCars} from './shared/driving.js'
  export {bonanzaRails} from './shared/bonanzaRails.js'
  export {installObstacles,rayLimit} from './shared/physics.js'
  export {blocked,ground,meshHeight} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {drive,createCars,bonanzaRails,installObstacles,rayLimit,blocked,ground,meshHeight}=bundle.exports
installObstacles()

test('N-322 · ambos márgenes quedan cerrados salvo el desvío al cementerio a la derecha',()=>{
 for(const side of [-1,1])for(let m=1240;m<=2265;m++){
  const x=roadX(-m),offset=side<0?-4.9:4.9+extraShoulder(m)
  const access=side===1&&m>1845&&m<1861
  assert.equal(blocked(x+offset,-m,.01),!access,'Quitamiedos en '+[m,side])
  assert.ok(!blocked(x+1.6*side,-m,1.3),'Carril en '+[m,side])
 }
})

test('Los coches y la pickup alcanzan 100 km/h por la N-322 y por el camino del cementerio',()=>{
 const a=[roadX(-1350),-1350],b=[roadX(-1700),-1700]
 for(const car of [createCars()[0],createPickup('pickup')]){
  for(const [[x,z],[u,v]] of [[a,b],[b,a],[lane[1],lane[3]]]){
   Object.assign(car,{x,y:ground(x,z),z,yaw:Math.atan2(u-x,v-z),speed:60/3.6})
   for(let i=0;i<120;i++){
    assert.ok(!drive(car,{forward:1},.05,[car]))
    assert.ok(car.speed<=100/3.6)
   }
   assert.equal(car.speed,100/3.6)
  }
 }
})

test('Al entrar en el pueblo por la N-322 se baja suavemente a 60 aunque se siga acelerando',()=>{
 const z=-1270,x=roadX(z),yaw=Math.atan2(roadX(-1210)-x,60)
 const car={...createCars()[0],x,y:ground(x,z),z,yaw,speed:84/3.6}
 for(let i=0;i<50;i++){
  const prev=car.speed
  assert.ok(!drive(car,{forward:1},.05,[car]))
  assert.ok(car.speed<=prev&&prev-car.speed<=.26)
 }
 assert.ok(car.z> -1240)
 assert.equal(car.speed,60/3.6)
})

for(const kmh of [60,100])test('N-322 · a '+kmh+' km/h ni un coche ni la pickup atraviesan la bionda, tampoco en el apartadero',()=>{
 for(const car of [createCars()[0],createPickup('pickup')])for(const side of [-1,1]){
  for(const m of [1245,1450,1842,1864,1945,1987,2083,2257]){
   const x=roadX(-m),z=-m
   Object.assign(car,{x,y:ground(x,z),z,yaw:side*Math.PI/2,speed:kmh/3.6})
   const step=()=>drive(car,{forward:1},.25,[car])
   const hit=step()||step()
   assert.ok(hit?.damage>0,'Sin impacto en '+[m,side,car.id])
   assert.equal(car.speed,0)
   const moved=side*(car.x-x)
   const room=4.9+(side>0?extraShoulder(m):0)-moved
   assert.ok(moved>1&&room>2&&room<3)
  }
 }
})

test('N-322 · paso en ambos sentidos por el nuevo cruce, la Venta y los accesos de la zona de servicio',()=>{
 const entries=[[junction,lane.at(-2)]]
 for(const z of [-2280,-2340,-2418])entries.push([[roadX(z),z],[roadX(z)+8,z]])
 for(const [a,b] of entries)for(const [[x,z],[u,v]] of [[a,b],[b,a]]){
  const car={...createPickup('pickup'),x,y:ground(x,z),z,yaw:Math.atan2(u-x,v-z)}
  const remaining=()=>Math.hypot(car.x-u,car.z-v)
  for(let i=0;i<100&&remaining()>.5;i++){
   drive(car,{forward:1},.05,[car])
   assert.ok(car.speed>0,'Paso cerrado en '+[car.x,car.z])
  }
  assert.ok(remaining()<=.5)
 }
})

test('N-322 · el metal frena el disparo a su altura y deja libre el hueco inferior también en las rasantes negativas',()=>{
 let checked=0
 bonanzaRails({
  face(){},
  barrier([a,b],[u,v]){
   if(![-1450,-1939,-2105,-2202].some(at=>v<at&&at<=b))return
   // Tirar entre dos postes y después directamente contra el segundo.
   const z=(v+b)/2,x=roadX(z),offset=(a+u)/2-x,side=Math.sign(offset)
   const y=meshHeight(x+offset,z)
   const shoot=h=>rayLimit(x,y+h,z,side,0,0,10)
   assert.ok(Math.abs(shoot(.63)-Math.abs(offset))<.08)
   assert.equal(shoot(.25),10)
   assert.equal(shoot(1.3),10)
   assert.ok(rayLimit(roadX(v),meshHeight(u,v)+.25,v,side,0,0,10)<10)
   checked++
  },
  post(){}
 })
 assert.equal(checked,8)
})
