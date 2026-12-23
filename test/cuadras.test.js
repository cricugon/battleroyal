import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import map from '../tools/mapa.cjs'
import {cubiertaCuadras,silo} from '../shared/cuadras.js'
import {inBounds} from '../shared/perimeter.js'

const {houses}=JSON.parse(readFileSync(new URL('../data.json',import.meta.url)))
const area=pts=>Math.abs(pts.reduce((sum,[x,z],i)=>{
 const [u,v]=pts[(i+1)%pts.length]
 return sum+x*v-z*u
},0))/2

test('Las cuadras, la nave y la casa conservan su planta y cada faldón detiene los disparos a su cota',()=>{
 for(const i of [355,356,357]){
  const {pts}=houses[i]
  const {tiles}=cubiertaCuadras(i,pts)
  let cubierta=0
  for(const tri of tiles){
   cubierta+=area(tri.map(([x,,z])=>[x,z]))
   const [x,y,z]=[0,1,2].map(k=>tri.reduce((sum,p)=>sum+p[k],0)/3)
   assert.ok(map.blocked(x,z,.01,true))
   assert.ok(Math.abs((65-map.rayLimit(x,65,z,0,-1,0,20))-y)<.01,'Tejado '+i+' en '+x+', '+z)
  }
  assert.ok(Math.abs(cubierta-area(pts))<.001,'Planta de '+i)
 }
})

test('El silo de pienso deja pasar los tiros bajo la tolva y tiene colisión junto a la nave',()=>{
 const [x,z,r]=silo,y=map.ground(x,z)
 assert.ok(map.blocked(x,z))
 const disparo=h=>map.rayLimit(x+3,y+h,z,-1,0,0,4)
 assert.ok(Math.abs(disparo(4.5)-(3-r))<.01)
 assert.equal(disparo(1.05),4)
 assert.equal(disparo(7),4)
})

test('Desde las rodadas se entra a los pesebres y se vuelve por el hueco de la cerca',()=>{
 const recorrido=[[60.52,-606.83],[63.44,-609.6],[69.5,-613.14],[74,-614],[76.5,-618]]
 for(const ruta of [recorrido,recorrido.slice().reverse()]){
  const p={x:ruta[0][0],z:ruta[0][1]}
  for(const [x,z] of ruta.slice(1)){
   map.moveStep(p,x-p.x,z-p.z)
   assert.ok(Math.hypot(p.x-x,p.z-z)<.001)
  }
 }
 for(const id of ['bolea-alto','camino-alto','cuadras','boxes','horquilla','porton-cuadras','mayor-alto']){
  const {x,z}=map.viewpoint(id)
  assert.ok(inBounds(x,z,2)&&!map.blocked(x,z,.56),id)
 }
})

test('La piedra y los portones dan cobertura, la malla detiene al jugador y deja pasar los disparos',()=>{
 for(const [x,z,a,b,puerta] of [
  [28.79,-700,-1,0,false], [43.5,-628.53,-.84,.54,false],
  [86,-579.923,0,1,false], [107.645,-627.88,.92,.4,true]
 ]){
  const p={x:x+1.9*a,z:z+1.9*b}
  assert.ok(map.canMove(p,p.x,p.z))
  const tiro=h=>map.rayLimit(p.x,map.ground(x,z)+h,p.z,-a,0,-b,3)
  assert.ok(tiro(.47)<1.9)
  assert.equal(tiro(1.3)<1.9,puerta)
  assert.equal(tiro(2.4),3)
  map.moveStep(p,-a*2.35,-b*2.35)
  assert.ok((p.x-x)*a+(p.z-z)*b>.4)
 }
})
