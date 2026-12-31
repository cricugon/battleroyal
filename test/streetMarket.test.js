import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {storeDestination} from '../shared/superM.js'
import {townBikeParks} from '../shared/bikeParks.js'
import {counters,furnitureDisplay,furniturePoint,marketPoint,marketStalls,nearFurnitureStall,poles,vendorPoint} from '../shared/streetMarket.js'

test('Mercadillo · desde Súper M se llega al mostrador y se sale a Zapateros en los tres modos',()=>{
 const [x,z]=storeDestination
 const route=[[6.68,-954],[0,-943],[2,-938],[5,-933],[13,-933],
  [furniturePoint.x,furniturePoint.z],[15,-934],[15,-926],[22,-921],[27,-915],[30.69,-906.05]]
 for(const [solo,team] of [[true,null],[false,null],[false,'azul']]){
  const p={x,z,team}
  for(const [a,b] of route){
   map.moveStep(p,a-p.x,b-p.z,null,solo)
   assert.ok(Math.hypot(p.x-a,p.z-b)<.001,'Paso cortado en '+[a,b])
   assert.equal(nearFurnitureStall(p),a===furniturePoint.x)
  }
 }
 assert.equal(map.street(furniturePoint.x,furniturePoint.z),'Calle Mayor')
 assert.deepEqual(map.freePosition(furniturePoint.x,furniturePoint.z,true),[furniturePoint.x,furniturePoint.z])
 for(const bay of townBikeParks[2].spaces)assert.equal(map.blocked(bay.x,bay.z,.56),false)
})

test('Mercadillo · los puestos, los soportes del toldo y la exposición ocupan el mismo suelo en cada modo',()=>{
 assert.equal(marketStalls.length,3)
 assert.deepEqual(furnitureDisplay.map(p=>p.kind).sort(),['shelf','showcase','table'])
 for(const {x,z} of [...marketStalls,...poles,...furnitureDisplay,...counters]){
  assert.ok(map.blocked(x,z,.02))
  assert.equal(nearFurnitureStall({x,z}),false)
 }
 // Un disparo bajo se queda en el mostrador y se puede ver por encima.
 const {x,z,yaw}=furniturePoint
 const hit=h=>map.rayLimit(x,map.ground(x,z)+h,z,-Math.sin(yaw),0,-Math.cos(yaw),3)
 assert.ok(hit(.5)>1&&hit(.5)<1.2)
 assert.equal(hit(1.62),3)
})

test('Mercadillo · solo atiende al cliente a pie frente a la mesa de muebles',()=>{
 for(const u of [-1.12,0,1.12]){
  const p=marketPoint(vendorPoint,u,2.4)
  assert.ok(map.canMove(p,p.x,p.z))
  assert.ok(nearFurnitureStall(p))
 }
 for(const [u,v] of [[0,-1.7],[0,3.8],[-1.95,1.9],[1.95,1.9]]){
  assert.equal(nearFurnitureStall(marketPoint(vendorPoint,u,v)),false)
 }
 for(const fields of [{vehicle:'car'},{jump:.1},{dead:true},{deck:1},{vault:{}},{x:NaN}]){
  assert.equal(nearFurnitureStall({...furniturePoint,...fields}),false)
 }
})
