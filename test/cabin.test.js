import assert from 'node:assert/strict'
import test from 'node:test'
import {CABIN,cabinLocations,cabinPass,cabinRay,inCabin} from '../shared/cabin.js'
import {plots,canMoveVega,cellSize} from '../shared/vega.js'

const plot=plots[0],cell=4*plot.cols+5
const buildings=cabinLocations(plot,{furniture:[{kind:'rack',cell:0},{kind:'cabin',cell}]},cellSize)
const cabins={[plot.id]:buildings},[b]=buildings
const {halfX:X,halfZ:Z}=CABIN

test('Cabaña · entrar y salir a pie por la puerta sur, sin atravesar fachadas ni ventanas',()=>{
 assert.deepEqual(buildings,[{cell,x:plot.x+7.5*cellSize,z:plot.z+6.5*cellSize}])
 const p={x:b.x,z:b.z+6,cabins}
 assert.equal(inCabin(buildings,p.x,p.z),false)
 for(let i=59;i>=0;i--){
  const z=b.z+i/10
  assert.ok(canMoveVega(p,p.x,z))
  p.z=z
 }
 assert.equal(inCabin(buildings,p.x,p.z),true)
 for(const [x,z] of [[X,0],[-X,0],[0,-Z],[CABIN.frontWindow,Z],[X,Z*.52],[1,Z]]){
  assert.equal(canMoveVega(p,b.x+x,b.z+z),false)
 }
 for(let i=1;i<=60;i++){
  const z=b.z+i/10
  assert.ok(canMoveVega(p,p.x,z))
  p.z=z
 }
 assert.equal(canMoveVega(p,b.x+CABIN.posts[1],b.z+CABIN.postZ),false)
 assert.ok(canMoveVega({...p,cabins:{}},b.x+X,b.z))
})

test('Cabaña · una pared recién colocada sobre un visitante no lo deja atrapado',()=>{
 const p={x:b.x+X,z:b.z}
 assert.ok(cabinPass(p,buildings,p.x+.1,p.z,.36))
 assert.ok(cabinPass(p,buildings,p.x-.1,p.z,.36))
})

test('Cabaña · la puerta y las ventanas tienen línea de visión, las paredes y el tejado dan cobertura',()=>{
 const ray=(dx,dy,dz,x=0,z=0,y=1.5)=>cabinRay(cabins,b.x+x,y,b.z+z,dx,dy,dz,40)
 assert.equal(ray(0,0,1),40)
 assert.equal(ray(0,0,-1),Z)
 assert.equal(ray(1,0,0),X)
 assert.equal(ray(1,0,0,0,Z*.52),40)
 assert.equal(ray(1,0,0,0,Z*.52,.5),X)
 assert.equal(ray(0,0,1,CABIN.frontWindow),40)
 assert.equal(ray(0,0,1,0,0,2.7),Z)
 assert.equal(ray(0,1,0),CABIN.top+CABIN.rise-1.5)
})
