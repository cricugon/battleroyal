import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {boleaPlots} from '../shared/boleaPlots.js'
import {doorAt,homeAt,worldPoint,houseBlocked} from '../shared/homes.js'

function setUp(){
 const plot=boleaPlots[0],key=plot.id
 const m=new Match({now:100000,crowd:false})
 m.homes={[key]:{level:10,rev:1,items:[]}}
 const owner=m.join({id:'a',name:'Ana',homePlot:key})
 const guest=m.join({id:'b',name:'Luis'})
 const other=m.join({id:'c',name:'Juan',homePlot:'B02'})
 const place=(p,z,x=0)=>Object.assign(p,worldPoint(plot,x,z),{jump:0,vy:0})
 place(owner,-1.7)
 place(guest,1)
 place(other,1.3)
 const step=(ms=40)=>m.step(.025,m.now+ms)
 const call=(p=guest)=>m.visits.request(p,{op:'knock'})
 const bell=()=>m.privateState(owner).homeBell
 const answer=(accept=true,id=bell()?.id,by=owner)=>m.visits.request(by,{op:'answer',id,accept})
 return {m,owner,guest,other,plot,key,place,step,call,bell,answer}
}

test('Bolea · las veinte viviendas cierran la puerta y la cochera a quien no tiene permiso',()=>{
 for(const plot of boleaPlots){
  const homes={[plot.id]:{level:10,items:[]}}
  const p={...worldPoint(plot,0,1.5),homes,homePlot:'otra'}
  assert.equal(doorAt(p),plot)
  for(const x of [0,2.4]){
   const at=worldPoint(plot,x,-.1)
   const blocked=()=>houseBlocked(homes,at.x,at.z,.328,0,p)
   assert.ok(blocked())
   const outside=worldPoint(plot,x,.15)
   const leaving={...worldPoint(plot,x,.04),homes}
   assert.equal(houseBlocked(homes,outside.x,outside.z,.328,0,leaving),false)
   assert.ok(houseBlocked(homes,outside.x,outside.z,.328,0,p))
   p.homeVisit=plot.id
   assert.equal(blocked(),false)
   delete p.homeVisit
   p.homePlot=plot.id
   assert.equal(blocked(),false)
   p.homePlot='otra'
  }
 }
})

test('Bolea · solo contesta el dueño presente, cada llamada se resuelve una vez y el permiso es individual',()=>{
 const {m,owner,guest,other,place,step,call,bell,answer,key}=setUp()
 place(owner,1.8)
 assert.ok(call().error)
 place(owner,-2)
 place(guest,1.1,3)
 assert.ok(call().error,'la cochera no sirve de timbre')
 place(guest,1.2)
 assert.ifError(call().error)
 assert.ok(call().error)
 const id=bell().id
 assert.equal(bell().name,guest.name)
 assert.equal(m.privateState(guest).homeWaiting,key)
 assert.equal(m.publicState(owner).homeBell,undefined)
 assert.equal(m.privateState(other).homeBell,undefined)
 assert.ok(answer(true,id,other).error)
 assert.ok(answer(true,id+1).error)
 assert.ifError(call(other).error)
 assert.ifError(answer(false).error)
 assert.ok(answer(true,id).error)
 assert.ok(call().error,'evita llamadas repetidas')
 assert.equal(bell().name,other.name)
 owner.homeFloor=2
 assert.ifError(answer().error)
 step()
 assert.equal(other.homeFloor,2)
 assert.equal(other.homeVisit,key)
 assert.equal(homeAt(other).plot.id,key)
 assert.ok(!homeAt(guest))
 assert.equal(guest.homeVisit,undefined)
 assert.ok(m.visits.request(guest,{op:'floor',floor:2}).error)
 assert.ok(m.visits.request(other,{op:'floor',floor:4}).error)
 assert.ifError(m.visits.request(other,{op:'floor',floor:-1}).error)
 assert.equal(other.homeFloor,-1)
 assert.ifError(m.visits.request(other,{op:'leave'}).error)
 assert.equal(other.homeFloor,0)
 assert.ok(!homeAt(other))
 assert.equal(other.homePlot,'B02')
})

test('Bolea · cancelar, alejarse, caducar o salir antes de abrir invalida la llamada',()=>{
 for(const reason of ['cancel','away','expired','owner','disconnect','death']){
  const {m,owner,guest,place,step,call,bell,answer}=setUp()
  assert.ifError(call().error)
  const {id}=bell()
  if(reason==='cancel')m.visits.request(guest,{op:'cancel'})
  if(reason==='away')place(guest,4)
  if(reason==='expired')step(30000)
  if(reason==='owner')place(owner,2)
  if(reason==='disconnect')m.disconnect(guest)
  if(reason==='death')guest.dead=true
  assert.ok(answer(true,id).error,reason)
  assert.ok(!guest.homeVisit&&!homeAt(guest))
  assert.equal(bell(),undefined)
 }
})

test('Bolea · salir, cambiar de titular o desconectarse cierra las visitas y al reconectar hay que llamar',()=>{
 for(const reason of ['walk','owner','sale','ownerLeft','guestLeft','ownerQuit']){
  const {m,owner,guest,other,place,step,call,answer,key}=setUp()
  assert.ifError(call().error)
  assert.ifError(call(other).error)
  assert.ifError(answer().error)
  assert.ifError(answer().error)
  step()
  assert.equal(guest.homeVisit,key)
  if(reason==='walk')place(guest,.8)
  if(reason==='owner')place(owner,1)
  if(reason==='sale')owner.homePlot=null
  if(reason==='ownerLeft')m.disconnect(owner)
  if(reason==='guestLeft'){
   m.disconnect(guest)
   m.join({id:guest.id,name:guest.name})
  }
  if(reason==='ownerQuit')m.leave(owner,true)
  step()
  assert.equal(guest.homeVisit,undefined,reason)
  assert.ok(!homeAt(guest))
  if(reason==='walk'||reason==='guestLeft')assert.equal(other.homeVisit,key)
  else assert.ok(!other.homeVisit&&!homeAt(other))
  // Una posición antigua o una obra encima de otro jugador tampoco da acceso.
  place(guest,-3)
  step()
  assert.ok(!homeAt(guest))
 }
})
