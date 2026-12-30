import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {cabinInterior} from '../cabinInterior.js'
import {trophyModel} from '../trophyModel.js'
import {CABIN,cabinLocations,cabinRay,cabinSurfaces} from '../shared/cabin.js'
import {taxidermyMounts,trophyFits,wallSlots,floorSlots,roomSizes} from '../shared/taxidermy.js'
import {plots,canMoveVega,cellSize} from '../shared/vega.js'
import {nearbyTrophy,trophyCard} from '../online/trophyCard.js'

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

test('Cabaña · el porche, la puerta, el mobiliario y la mirada giran con las cuatro fachadas',()=>{
 for(const [rot,[dx,dz]] of [[0,1],[1,0],[0,-1],[-1,0]].entries()){
  const [house]=cabinLocations(plot,{furniture:[{kind:'cabin',cell,rot,room}]},cellSize)
  const cabins={[plot.id]:[house]}
  const at=(x,z)=>({x:house.x+dz*x+dx*z,z:house.z-dx*x+dz*z})
  const p={...at(0,6),cabins}
  for(let i=59;i>=0;i--){
   const next=at(0,i/10)
   assert.ok(canMoveVega(p,next.x,next.z))
   Object.assign(p,next)
  }
  for(const [x,z] of [[CABIN.posts[1],CABIN.postZ],[0,-CABIN.halfZ],[2.65,0]]){
   const q=at(x,z)
   assert.equal(canMoveVega(p,q.x,q.z),false)
  }
  assert.equal(cabinRay(cabins,p.x,1.52,p.z,dx,0,dz,10),10)
  assert.equal(cabinRay(cabins,p.x,1.52,p.z,-dx,0,-dz,10),CABIN.halfZ)
  const look=rot*Math.PI/2
  assert.equal(nearbyTrophy(house,at(-.75,-2.5),look),house.room.walls[0])
  assert.equal(nearbyTrophy(house,at(1.1,0),look-Math.PI/2),house.room.floor[3].trophy)
 }
})

test('Placa · se lee el trofeo cercano hacia el que mira el jugador, sin confundir los dos escudos del fondo',()=>{
 const where=(x,z)=>({x:b.x+x,z:b.z+z})
 const north=where(0,-2.5),[left,right]=b.room.walls
 assert.equal(nearbyTrophy(b,north,.4),left)
 assert.equal(nearbyTrophy(b,north,-.4,left),right)
 assert.equal(nearbyTrophy(b,north,0,right),right)
 assert.equal(nearbyTrophy(b,north,Math.PI),null)
 assert.equal(nearbyTrophy(b,where(0,0),0),null)
 assert.equal(nearbyTrophy(null,north,0),null)
 assert.equal(nearbyTrophy({...b,room:undefined},north,0),null)
 const floor=b.room.floor
 for(const [i,slot] of floorSlots.entries()){
  const dir=Math.sign(slot.x)
  assert.equal(nearbyTrophy(b,where(dir*1.1,slot.z),-dir*Math.PI/2),floor[i].trophy)
 }
 const shelf=placed(cell,{walls:[],floor:[null,floor[1]]})
 assert.equal(nearbyTrophy(shelf,where(3.9,-2.6),Math.PI/2),null)
})

test('Placa · cazador, peso de la pieza entera, hora de Madrid, tiro y estado, también en horario de verano',()=>{
 const info={hunter:'Aurora',at:Date.UTC(2026,0,1,23,10,5),weight:182.4,zone:'head',damage:0}
 const data=trophyCard({...wall(),catchInfo:info})
 assert.equal(data.title,'Ciervo especial')
 assert.equal(data.weight,'182,4 kg')
 assert.equal(data.hunter,'Cazado por Aurora')
 assert.equal(data.stamp,'02/01/2026 · 00:10:05')
 assert.equal(data.detail,'24 puntas · Tiro en la cabeza · Intacto')
 const bird=trophyCard({...whole('pigeon'),catchInfo:{...info,weight:.48,at:Date.UTC(2026,6,7,9,20),zone:'wings',damage:52}})
 assert.equal(bird.weight,'480 g')
 assert.equal(bird.stamp,'07/07/2026 · 11:20:00')
 assert.equal(bird.hunter,'Cazada por Aurora')
 assert.match(bird.detail,/Tiro en el ala · Muy dañada/)
 const old=trophyCard(wall('boar',8))
 assert.match(old.weight,/estimado/)
 assert.equal(old.hunter,'Cazador sin registrar')
 assert.equal(old.stamp,'Fecha sin registrar')
 assert.equal(old.detail,'Colmillos de talla 8')
})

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
