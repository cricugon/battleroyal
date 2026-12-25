import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import map from '../tools/mapa.cjs'
import {roadX,bonanzaPlaces,BONANZA_Y} from '../shared/bonanza.js'
import {lane} from '../shared/cementerio.js'
import {inBounds} from '../shared/perimeter.js'
import {itv,canoil,canales} from '../shared/bonanzaServicios.js'
import {ventaPoint} from '../shared/ventaBonanza.js'
import {mapViewport} from '../mapViewport.js'

test('El perímetro sigue ambos arcenes de la N-322 sin abrir los campos entre las curvas',()=>{
 for(let z=-1262;z>=-2248;z-=2){
  const x=roadX(z)
  assert.ok(!inBounds(x,z,0,true))
  for(const s of [-1,1]){
   assert.ok(inBounds(x+11*s,z,2.35))
   assert.ok(inBounds(x+13*s,z,.33))
   const cruce=s===1&&z<=-1846&&z>=-1866
   if(!cruce)assert.ok(!inBounds(x+13*s,z,2.35))
   assert.equal(inBounds(x+15*s,z),cruce,'Arcén en '+[s,z])
  }
 }
 assert.ok(!inBounds(roadX(-2487),-2487))
})

test('La N-322, el camino del cementerio y los destinos de la Venta coinciden al tocar el plano',()=>{
 const rect={left:35,top:15,width:354,height:306}
 const view=mapViewport({width:1180,height:1020,getBoundingClientRect:()=>rect})
 assert.deepEqual(map.places.slice(23),bonanzaPlaces)
 for(const [x,z] of [...bonanzaPlaces,...lane.slice(2),...[-1260,-1640,-2250,-2260,-2470].map(z=>[roadX(z),z])]){
  const [u,v]=view.marker([x,z])
  assert.ok(u>view.townWidth&&u<1180&&v>56&&v<959)
  const [a,b]=view.worldPoint(...view.click({clientX:rect.left+.3*u,clientY:rect.top+.3*v}))
  assert.ok(Math.hypot(x-a,z-b)<1e-8)
  for(const solo of [true,false])assert.ok(map.canMove({},x,z,solo))
  assert.ok(!map.canMove({team:'blue'},x,z))
 }
})

test('El porche y el patio son accesibles, la fachada, los surtidores y la oficina frenan al jugador y los disparos',()=>{
 for(const [u,v] of [[9,3],[32,-10],[18,-25]])assert.ok(map.canMove({},...ventaPoint(u,v)))
 for(const [start,end] of [
  [ventaPoint(9,3),ventaPoint(9,-6)],
  [canoil.point(2.67,3),canoil.point(2.67,0)],
  [itv.point(-1.48,0),itv.point(5,0)]
 ]){
  const [x,z]=start,[a,b]=end,d=Math.hypot(x-a,z-b)
  assert.ok(!map.canMove({},a,b))
  const hit=map.rayLimit(x,BONANZA_Y+1.4,z,(a-x)/d,0,(b-z)/d,d)
  assert.ok(hit>0&&hit<d)
 }
})

for(const [nombre,vias] of [
 ['ITV',canales.map(([x])=>[itv.point(x,-29),itv.point(x,29)])],
 ['CANOIL',[-3,3].map(z=>[canoil.point(-13,z),canoil.point(13,z)])]
])test(nombre+' · ambas vías se atraviesan en los dos sentidos en coche',()=>{
 const m=new Match({crowd:false,now:100000}),car=m.cars[0]
 const p=m.join({id:'1',name:'Ana'})
 for(const [a,b] of vias)for(const [[x,z],[u,v]] of [[a,b],[b,a]]){
  Object.assign(p,{x,z,y:BONANZA_Y})
  Object.assign(car,{x,z,y:p.y,yaw:Math.atan2(u-x,v-z),speed:0,steer:0})
  m.action(p,{type:'enter',id:car.id})
  assert.equal(p.vehicle,car)
  const distance=()=>Math.hypot(p.x-u,p.z-v)
  for(let i=0;i<180&&distance()>.7;i++){
   m.input(p,{yaw:0,pitch:0,right:0,forward:1})
   m.step(.05,m.now+50)
   assert.ok(car.speed>0,'Obstáculo en '+[p.x,p.z])
  }
  assert.ok(distance()<=.7)
  assert.equal(car.integrity,100)
  car.speed=0
  m.action(p,{type:'exit'})
  assert.equal(p.vehicle,null)
 }
})
