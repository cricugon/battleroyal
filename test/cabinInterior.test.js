import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {cabinInterior} from '../cabinInterior.js'
import {trophyModel} from '../trophyModel.js'
import {CABIN,cabinLocations,cabinRay,cabinSurfaces} from '../shared/cabin.js'
import {taxidermyMounts,trophyFits,wallSlots,floorSlots,roomSizes} from '../shared/taxidermy.js'
import {plots,canMoveVega,cellSize} from '../shared/vega.js'

const wall=(species='deer',points=12)=>({species,points,mount:'head',size:points>6?1.52:1.24})
const whole=species=>({species,mount:'whole',points:0,size:1.24})
const plot=plots[0],cell=2*plot.cols+3
const room={
 walls:wallSlots.map(()=>wall()),
 floor:floorSlots.map((_,i)=>({kind:['table','shelf','showcase'][i%3],trophy:whole('rabbit')}))
}
const placed=(cell,room)=>cabinLocations(plot,{furniture:[{kind:'cabin',cell,room}]},cellSize)[0]
const b=placed(cell,room),cabins={[plot.id]:[b]}
function box(o){
 o.updateWorldMatrix(true,true)
 return new Box3().setFromObject(o,true)
}
const span=o=>box(o).getSize(new Vector3())
const exact=(n,expected)=>assert.ok(Math.abs(n-expected)<1e-5,n+' ≠ '+expected)

test('Cabaña · el plano conserva trofeos al moverla sin revelar los identificadores del dueño',()=>{
 const secret={...wall(),name:'Mi ciervo',id:'privado',price:1000}
 const first=placed(cell,{...room,walls:[secret],floor:[{kind:'table',trophy:{...whole('lynx'),id:'privado'}}]})
 const second=placed(cell+2,first.room)
 assert.deepEqual(first.room.walls,[wall()])
 assert.deepEqual(first.room.floor,[{kind:'table',trophy:whole('lynx')}])
 assert.deepEqual(first.room,second.room)
 assert.equal(second.x-first.x,2*cellSize)
 assert.equal(second.z,first.z)
})

test('Cabaña · las tres superficies dejan el paso central y la puerta abiertos con todo colocado',()=>{
 const p={x:b.x,z:b.z+6,cabins}
 for(let i=60;i>=-30;i--){
  const z=b.z+i/10
  assert.ok(canMoveVega(p,p.x,z))
  p.z=z
 }
 for(const {x,z} of floorSlots){
  assert.equal(canMoveVega(p,b.x+x,b.z+z),false)
  const visitor={x:b.x+x,z:b.z+z,cabins}
  assert.ok(canMoveVega(visitor,visitor.x+.1,visitor.z))
  assert.ok(canMoveVega(visitor,b.x,visitor.z))
 }
 assert.ok(!canMoveVega(p,b.x+4,b.z))
 assert.ok(!canMoveVega(p,b.x+.75,b.z-3.59))
})

test('Cabaña · la línea de visión respeta la mesa, los cajones, el fondo del estante y el cristal',()=>{
 const ray=(i,y)=>cabinRay(cabins,b.x,y,b.z+floorSlots[i].z,Math.sign(floorSlots[i].x),0,0,10)
 assert.equal(ray(0,1.4),10)
 assert.ok(ray(1,1.4)<4)
 assert.equal(ray(1,.66),CABIN.halfX)
 assert.equal(ray(2,1.4),CABIN.halfX)
 assert.ok(ray(2,.29)<3)
 for(const [i,{kind}] of b.room.floor.entries()){
  const {x,z}=floorSlots[i]
  const hit=cabinRay(cabins,b.x+x,3,b.z+z,0,-1,0,30)
  exact(3-hit,roomSizes[kind].height+.072)
 }
})

test('Taxidermia · las cabezas especiales conservan cornamenta y colmillos y caben entre ventanas',()=>{
 const heads=cabinInterior({walls:room.walls,floor:[]})
 assert.equal(heads.children.length,wallSlots.length)
 for(const [i,node] of heads.children.entries()){
  const bounds=box(node)
  assert.ok(bounds.max.y<CABIN.top-.16&&bounds.min.y>1)
  assert.ok(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x))<CABIN.halfX-CABIN.wall/2)
  assert.ok(Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z))<CABIN.halfZ-CABIN.wall/2)
  for(const other of heads.children.slice(i+1))assert.ok(!bounds.intersectsBox(box(other)))
  if(wallSlots[i].z>0)assert.ok(Math.min(Math.abs(bounds.min.x),Math.abs(bounds.max.x))>CABIN.door/2)
 }
 for(const [species,points,normal] of [['deer',12,6],['boar',8,3]]){
  const special=trophyModel(wall(species,points))
  const ordinary=trophyModel(wall(species,normal))
  const skin=node=>node.children[1].children[0].geometry
  assert.ok(skin(special).index.count>skin(ordinary).index.count)
  assert.equal(skin(special),skin(trophyModel(wall(species,points))))
  assert.ok(span(special).x>span(ordinary).x)
 }
 heads.userData.dispose()
})

test('Taxidermia · la peana de cada especie apoya en una superficie adecuada y cabe bajo el techo de la vitrina',()=>{
 for(const species of ['rabbit','partridge','pigeon','vulture','lynx']){
  const trophy=whole(species)
  assert.ok(taxidermyMounts(trophy).includes('whole'))
  const bounds=box(trophyModel(trophy))
  exact(bounds.min.y,0)
  assert.ok(bounds.max.y>.27)
  for(const [kind,{width,depth,height}] of Object.entries(roomSizes)){
   if(!trophyFits(trophy,kind))continue
   const display=cabinInterior({walls:[],floor:[{kind,trophy}]})
   const support=display.children[0]
   const figure=support.children.at(-1),envelope=box(figure)
   const {x,z}=floorSlots[0]
   exact(envelope.min.y,cabinSurfaces[kind]+.052)
   assert.ok(envelope.min.x>x-depth/2&&envelope.max.x<x+depth/2)
   assert.ok(envelope.min.z>z-width/2&&envelope.max.z<z+width/2)
   if(kind!=='table')assert.ok(envelope.max.y<height-.072)
   if(kind==='showcase')assert.ok(support.getObjectByName('Cristal').material.transparent)
   assert.equal(figure.userData.pose,undefined)
   figure.userData.dispose()
   assert.equal(figure.parent,null)
  }
 }
 assert.deepEqual(taxidermyMounts({species:'lynx'}),['head','whole'])
 assert.ok(span(trophyModel(wall('lynx',0))).z>.3)
})
