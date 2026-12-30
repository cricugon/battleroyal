import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {woodGate,woodBuyer,woodBuyerNpc,woodSaleCamera,atWoodBuyer} from '../shared/woodBuyer.js'

test('Leña · se llega desde la Bolea al lado de la calle de la cancela sin mover el coche rojo',()=>{
 const car=map.createCars().find(c=>c.id==='car8')
 assert.equal(car.seed,0)
 assert.equal(map.street(woodBuyer.x,woodBuyer.z),'Calle de la Bolea')
 assert.ok(atWoodBuyer(woodBuyer))
 assert.ok(!atWoodBuyer(car))
 assert.ok(!atWoodBuyer({...woodBuyer,y:woodBuyer.y+3}))
 const at=d=>{
  const x=woodGate.x+d*Math.sin(woodGate.yaw),z=woodGate.z+d*Math.cos(woodGate.yaw)
  return {x,z,y:map.ground(x,z)}
 }
 assert.ok(!map.canMove(woodGate,woodGate.x,woodGate.z))
 assert.ok(!atWoodBuyer(at(-.5)))
 assert.ok(atWoodBuyer(at(.55)))
 assert.ok(!atWoodBuyer(at(9)))
 for(let d=.55;d<=9;d+=.15){
  const p=at(d)
  assert.ok(map.canMove(p,p.x,p.z))
  assert.ok(Math.hypot(p.x-car.x,p.z-car.z)>2.75)
 }
})

test('Leña · los dos actores y la cámara quedan a ras del terreno y la entrega se ve desde fuera del porche',()=>{
 const c=woodSaleCamera
 for(const p of [woodBuyerNpc,woodBuyer,c]){
  assert.ok(Math.abs(map.ground(p.x,p.z)-p.y)<.005)
  assert.ok(map.canMove(p,p.x,p.z))
 }
 for(const p of [woodBuyerNpc,woodBuyer]){
  for(const height of [.85,1.65]){
   const dx=p.x-c.x,dy=p.y+height-(c.y+1.65),dz=p.z-c.z,r=Math.hypot(dx,dy,dz)
   assert.equal(map.rayLimit(c.x,c.y+1.65,c.z,dx/r,dy/r,dz/r,r),r)
  }
 }
})
