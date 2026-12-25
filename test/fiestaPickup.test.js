import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import map from '../tools/mapa.cjs'
import {START,PARK,TURN,LIMIT_MS,dialogue,createPickup} from '../shared/fiesta.js'
import {damageCar} from '../shared/carDamage.js'
import {traceShot} from '../shared/ballistics.js'
import {approachN322} from '../shared/bonanza.js'

test('Pickup · ida al hostal, media vuelta en el control y vuelta al ferial conduciendo sin cortes',()=>{
 const m=new Match({crowd:false,now:100000})
 const p=m.join({id:'maria',name:'María'})
 Object.assign(p,START)
 const act=type=>m.action(p,{type})
 const tick=(ms=50)=>m.step(.05,m.now+ms)
 // Dejar correr las escenas completas sin usar el botón de saltar.
 const watch=phase=>{
  assert.equal(m.fiesta.run.phase,phase)
  assert.ok(p.cinematic)
  tick(dialogue[phase].at(-1)[1]*1000)
 }
 act('fiestaStart')
 watch('intro')
 const car=m.fiesta.car
 assert.ok(car?.pickup)
 Object.assign(p,{x:car.x+1.5*Math.cos(car.yaw),z:car.z-1.5*Math.sin(car.yaw),y:car.y})
 m.action(p,{type:'enter',id:car.id})
 assert.equal(p.vehicle,car)
 const started=m.fiesta.run.started
 const distance=([x,z])=>Math.hypot(car.x-x,car.z-z)
 function driveTo(phase,path){
  // Anticipar el giro siguiendo el eje del camino metro a metro.
  // Se conservan posición, orientación, velocidad y reloj entre tramos.
  const samples=[[car.x,car.z]]
  for(const [x,z] of path){
   const [u,v]=samples.at(-1),n=Math.ceil(Math.hypot(u-x,v-z))
   for(let j=1;j<=n;j++)samples.push([u+(x-u)*j/n,v+(z-v)*j/n])
  }
  let k=0
  while(m.fiesta.run?.phase!==phase){
   assert.ok(p.vehicle===car&&m.now-started<LIMIT_MS,'Objetivo '+phase)
   // Reducir la velocidad en el casco, al entrar en la explanada
   // y al volver tras el aviso de Rafa. El resto de la N-322 va a 58 km/h.
   const fast=car.z< -1200&&car.z> -2200&&!(phase==='fair'&&car.z<TURN.z+60)&&!(phase==='outro'&&car.z<TURN.z+45)
   const ahead=fast?9:4.7
   while(k+1<samples.length&&distance(samples[k])<ahead)k++
   const [x,z]=samples[k]
   const turn=Math.atan2(x-car.x,z-car.z)-car.yaw
   m.input(p,{yaw:0,pitch:0,right:-2.2*Math.sin(turn),forward:car.speed<(fast?16:4.5)?1:0})
   tick()
   if(m.fiesta.run?.phase!==phase){
    assert.ok(distance(samples[k])<15&&car.speed>0,'Obstáculo en '+[phase,car.x,car.z,car.yaw,car.speed,m.now-started,x,z])
   }
  }
 }
 const fair=map.roads[24].pts.slice(1)
 const town=map.roads[29].pts.slice(5,10).reverse()
 const route=approachN322.slice(1).filter(([,z])=>z> -2280)
 const highway=[...town,...route]
 driveTo('load',[...fair,...highway,[-43,-2288],[-29,-2316],[-22,-2333],[-22,-2343]])
 watch('load')
 assert.equal(car.fill,1)
 driveTo('stop',[[-22,-2348],[-29,-2354],[-39,-2350],[-46,-2333],[-48,-2322],[-46,-2293],...highway.slice(3).reverse(),[45,-1146]])
 watch('stop')
 act('fiestaReturn')
 watch('refused')
 assert.ok(car.z<car.stopZ&&Math.cos(car.yaw)<-.8&&Math.sin(car.yaw)>.5)
 assert.equal(car.speed,0)
 assert.equal(car.steer,0)
 assert.equal(p.yaw,car.yaw-Math.PI)
 const detour=approachN322.slice(1).filter(([,z])=>z>TURN.z)
 driveTo('fair',[...town.slice(2),...detour,[TURN.x,TURN.z]])
 assert.equal(car.stopZ,undefined)
 const bend=[[.75,-1944],[.65,-1948],[3.3,-1951],[7.2,-1951],[9.4,-1948],[9.6,-1942],[9,-1924]]
 driveTo('outro',[...bend,...detour.toReversed(),...town.toReversed(),...fair.toReversed(),[PARK.x,PARK.z]])
 assert.equal(car.integrity,100)
 assert.ok(m.now-started<LIMIT_MS)
 assert.ok(!m.cars.includes(car))
 watch('outro')
 assert.ok(!p.cinematic&&!m.fiesta.owner)
})

test('Pickup · los refuerzos absorben los golpes propios y recibidos sin proteger al otro coche',()=>{
 for(const receiver of [true,false]){
  const m=new Match({crowd:false,now:100000})
  const p=m.join({id:'maria',name:'María'})
  const van=createPickup('pickup-golpe'),sedan=m.cars[0]
  m.cars.push(van)
  const [driver,parked]=receiver?[sedan,van]:[van,sedan]
  Object.assign(driver,{x:-25,z:-2343,y:-3.2,yaw:0})
  Object.assign(parked,{x:-25,z:-2335,y:-3.2,yaw:0})
  Object.assign(p,{x:driver.x+1.5,y:driver.y,z:driver.z})
  m.action(p,{type:'enter',id:driver.id})
  assert.equal(p.vehicle,driver)
  driver.speed=16
  m.input(p,{yaw:0,pitch:0,right:0,forward:1})
  m.step(.25,m.now+250)
  assert.equal(driver.speed,0)
  assert.equal(van.integrity,100*299/300)
  assert.equal(sedan.integrity,100*5/6)
 }
})

test('Pickup · se dispara al conductor por la ventanilla y la carrocería recibe el daño normal',()=>{
 const car=createPickup('pickup-tiro')
 const p={...car,id:'Pablo',car:false,vehicle:car}
 car.yaw=0
 const shot=(height,z)=>traceShot({x:car.x+5,y:car.y+height,z:car.z+z},{x:-1,y:0,z:0},12,[p],[car])
 assert.equal(shot(.9,.19).target,car)
 assert.equal(shot(1.48,.16).target,p)
 assert.equal(shot(1.48,-1.34).target,null)
 assert.equal(shot(1.85,.16).target,car)
 for(let i=0;i<49;i++)assert.equal(damageCar(car,36),false)
 assert.equal(damageCar(car,36),true)
})

test('Pickup · desatascar con los pasajeros a bordo conserva la carga, el desgaste y el reloj',()=>{
 const m=new Match({crowd:false,now:100000})
 const p=m.join({id:'maria',name:'María'})
 Object.assign(p,START)
 m.action(p,{type:'fiestaStart'})
 m.action(p,{type:'missionSkip'})
 m.step(.05,m.now+50)
 const car=m.fiesta.car
 Object.assign(p,{x:car.x+1.5*Math.cos(car.yaw),z:car.z-1.5*Math.sin(car.yaw),y:car.y})
 m.action(p,{type:'enter',id:car.id})
 assert.equal(p.vehicle,car)
 m.step(.05,m.now+50)
 Object.assign(car,{x:-25,z:-2343,y:-3.2,yaw:0,integrity:57})
 m.step(.05,m.now+50)
 m.action(p,{type:'missionSkip'})
 m.step(.05,m.now+50)
 assert.equal(m.fiesta.run.phase,'return')
 m.action(p,{type:'missionRecover'})
 assert.equal(car.recoveredAt,m.now)
 assert.equal(m.fiesta.run.started,100000)
 assert.equal(car.fill,1)
 assert.equal(car.integrity,57)
 assert.equal(m.publicState(p).fill,1)
 assert.equal(p.x,car.x)
 assert.equal(p.z,car.z)
 assert.ok(Math.hypot(car.x+25,car.z+2343)>1.9)
})
