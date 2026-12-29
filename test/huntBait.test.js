import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {vegaHeight} from '../shared/vega.js'
import {huntTowers} from '../shared/huntTowers.js'
import {pickupPlan} from '../shared/catalog.js'

function setup(t=huntTowers[0]){
 const m=new Match({now:100000,crowd:false})
 const p=m.join({id:'cazador',name:'Pablo',huntUnlocked:true,poachingUnlocked:true,ambushUnlocked:true})
 const x=t.x-20,z=t.z
 Object.assign(p,{x,z,y:vegaHeight(x,z),deck:null,yaw:Math.PI/2,bag:{boarBait:2,deerBait:1},shieldUntil:0})
 const place=id=>m.action(p,{type:'hunt',action:'bait',id,x:0,z:0,species:'lynx',arrival:0})
 return {m,p,place,wild:m.hunting.wild}
}

test('La mochila solo gasta el cebo al colocarlo en el suelo de la Vega, con el permiso real',()=>{
 const t=huntTowers[0]
 for(const change of [{huntUnlocked:false},{ambushUnlocked:false},{huntPermit:true},{x:0,z:0},{team:1},{dead:true},{vehicle:{}},
  {deck:t.y,y:t.y,x:t.x,z:t.z},{x:t.x,z:t.z,y:vegaHeight(t.x,t.z)},{swing:{}},{jump:.1},{trading:true}]){
  const {p,place,wild}=setup()
  Object.assign(p,change)
  place('boarBait')
  assert.equal(wild.lures.size,0,JSON.stringify(change))
  assert.equal(p.bag.boarBait,2)
 }
 const {p,place,wild}=setup()
 for(const id of ['bait','toString',['boarBait'],null,'boar','lynxBait'])place(id)
 Object.assign(p,{level:40,poachingUnlocked:true,ambushUnlocked:false})
 assert.ok(pickupPlan(p,{item:'lynxBait',count:1}).locked)
 p.bag.lynxBait=1
 place('lynxBait')
 assert.equal(wild.lures.size,0)
 assert.equal(p.bag.lynxBait,1)
})

test('Un solo reclamo por cazador. El servidor fija especie, posición y llegada y guarda la mochila',()=>{
 for(const t of huntTowers)for(const species of ['deer','boar']){
  const {m,p,place,wild}=setup(t)
  place(species+'Bait')
  place('boarBait')
  place('deerBait')
  const bait=wild.lures.get(p.id)
  assert.equal(bait.species,species)
  assert.equal(bait.x,p.x-1.15)
  assert.equal(bait.z,p.z)
  assert.ok(bait.arrival>=m.now+60000&&bait.arrival<=m.now+120000)
  assert.deepEqual(p.bag,species==='boar'?{boarBait:1,deerBait:1}:{boarBait:2})
  assert.deepEqual(m.inventory.recent.get(p.id).stock.bag,p.bag)
  assert.ok(m.privateState(p).huntWait)
  wild.tick(bait.arrival,.025,[p])
  assert.ok([...wild.animals.values()].some(a=>a.species===species&&Math.hypot(a.x-bait.x,a.z-bait.z)<2))
  m.now=bait.arrival+33000
  wild.tick(m.now,.025,[p])
  assert.ok(!m.privateState(p).huntWait)
  place('boarBait')
  assert.equal(wild.lures.get(p.id).species,'boar')
 }
})

test('Las esperas se comparten por proximidad sin publicar el dueño ni su cuenta atrás',()=>{
 const {m,p,place,wild}=setup()
 place('deerBait')
 function observe(player){
  const packets=[]
  const socket={data:{},emit:(key,rows)=>{if(key==='huntBaits')packets.push(rows)},volatile:{emit(){}}}
  return ()=>{m.hunting.publish(socket,player,m.now);return packets}
 }
 const owner=observe(p),other={id:'vecina',x:p.x,z:p.z+9},peer=observe(other)
 const bait=wild.lures.get(p.id)
 assert.equal(owner()[0][0].arrival,bait.arrival)
 assert.equal(owner().length,1)
 const {id,arrival,...visible}=bait
 assert.deepEqual(peer(),[[visible]])
 other.z-=200
 assert.deepEqual(peer().at(-1),[])
 other.z=p.z
 assert.deepEqual(peer().at(-1),[visible])
 wild.tick(arrival+36000,.025,[])
 assert.deepEqual(owner().at(-1),[])
 assert.deepEqual(peer().at(-1),[])
})
