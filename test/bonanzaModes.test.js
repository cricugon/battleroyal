import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {inBounds} from '../shared/perimeter.js'
import {roadX} from '../shared/bonanza.js'

// Último tramo en el pueblo, apuntando por el eje de la N-322 hacia Albacete.
const salida={x:96.41,z:-1235.69,yaw:Math.atan2(-5.09,25.19),pitch:0}
const urbano=({x,z})=>inBounds(x,z,0,true)
function escena(duel){
 const shots=[]
 const m=new Match({duel,crowd:false,now:100000,emit:(event,v)=>{if(event==='shot')shots.push(v)}})
 const p=m.join({id:'1',name:'Ana'},'pc',duel?'blue':undefined)
 Object.assign(p,salida)
 m.step(0,m.now)
 const avanzar=()=>{
  m.input(p,{yaw:salida.yaw,pitch:0,right:0,forward:1,run:true})
  m.step(.025,m.now+25)
 }
 return {m,p,shots,avanzar}
}

for(const duel of [false,true]){
 const modo=duel?'Duelo por equipos':'Todos contra todos'
 test(modo+' · el límite de la N-322 coincide al disparar y al cruzarlo corriendo o saltando',()=>{
  const {m,p,shots,avanzar}=escena(duel)
  p.weapons[0]={id:'pistol',mag:12}
  m.action(p,{type:'fire',yaw:p.yaw,pitch:p.pitch})
  assert.equal(shots.length,1)
  const z=shots[0].endZ
  assert.ok(duel?z> -1242&&z< -1239:z< -1250)
  for(let i=0;i<110;i++){
   if(i===18)m.action(p,{type:'jump'})
   avanzar()
   assert.ok(inBounds(p.x,p.z,.32,duel))
  }
  assert.ok(duel?p.z> -1242&&p.z< -1239:p.z< -1250)
 })

 test(modo+' · los coches respetan el mismo corte y se puede bajar junto al borde',()=>{
  const {m,p,avanzar}=escena(duel)
  const car=m.cars[0]
  Object.assign(car,{x:p.x,y:p.y,z:p.z,yaw:p.yaw+Math.PI})
  m.action(p,{type:'enter',id:car.id})
  assert.equal(p.vehicle,car)
  for(let i=0;i<124;i++){
   avanzar()
   assert.ok(inBounds(car.x,car.z,2.35,duel))
  }
  assert.ok(duel?p.z> -1240&&p.z< -1237:p.z< -1250)
  car.speed=0
  m.action(p,{type:'exit'})
  assert.equal(p.vehicle,null)
  assert.equal(urbano(p),duel)
 })
}

test('La venta tiene coches y botín solo en la sala pública y las reapariciones siguen en el pueblo',()=>{
 const duelo=new Match({duel:true}),publica=new Match({crowd:false})
 assert.ok(!duelo.traffic&&!duelo.echato)
 assert.ok(duelo.spawns.every(urbano)&&publica.spawns.every(urbano))
 assert.ok(duelo.listLoot().every(urbano)&&duelo.cars.every(urbano))
 assert.ok(publica.listLoot().some(p=>p.z< -2250))
 assert.equal(publica.cars.filter(c=>c.z< -2250).length,2)
 assert.deepEqual(publica.cars.filter(c=>urbano(c)&&!c.montero),duelo.cars)
 assert.equal(publica.cars.filter(c=>c.montero).length,1)
 assert.ok(!duelo.cars.some(c=>c.montero))
})

test('Todos contra todos · ida y vuelta por ambos carriles hasta el final de la ITV sin cortes ni daños',()=>{
 const {m,p}=escena(false),car=m.cars[0]
 for(const [start,end] of [[-1236,-2440],[-2440,-1236]]){
  const dir=Math.sign(end-start)
  for(const lane of [-1.6,1.6]){
   const x=roadX(start)+lane
   Object.assign(p,{x,z:start})
   m.step(0,m.now)
   Object.assign(car,{x,y:p.y,z:start,yaw:Math.atan2(roadX(start+dir)-roadX(start),dir),speed:0,steer:0})
   m.action(p,{type:'enter',id:car.id})
   assert.equal(p.vehicle,car)
   // Mirar once metros por delante y conducir con las entradas del jugador.
   // Ninguna recolocación ni corrección de la posición durante el recorrido.
   for(let i=0;i<2000&&dir*(end-p.z)>0;i++){
    const yaw=Math.atan2(roadX(p.z+dir*11)+lane-p.x,11*dir)
    m.input(p,{yaw:0,pitch:0,right:-1.85*Math.sin(yaw-car.yaw),forward:1})
    m.step(.05,m.now+50)
    assert.ok(car.speed>0,'Obstáculo en '+[p.x,p.z])
   }
   assert.ok(Math.abs(end-p.z)<1)
   assert.equal(car.integrity,100)
   car.speed=0
   m.action(p,{type:'exit'})
   assert.equal(p.vehicle,null)
  }
 }
})

test('Un ataque aéreo de duelo no se puede pedir en la carretera ampliada ni en la venta',()=>{
 const {m,p}=escena(true)
 p.airstrikes=1
 for(const [x,z] of [[17.95,-1851.25],[-14.947,-2357.04]]){
  assert.ok(inBounds(x,z))
  m.action(p,{type:'airstrike',x,z})
  assert.equal(p.airstrikes,1)
  assert.equal(m.streaks.strikes.length,0)
 }
 m.action(p,{type:'airstrike',x:p.x,z:p.z})
 assert.equal(p.airstrikes,0)
 assert.equal(m.streaks.strikes.length,1)
})
