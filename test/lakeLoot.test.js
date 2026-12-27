import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {beach,inWater,onBeach} from '../shared/arquillo.js'
import {GATE} from '../shared/fishing.js'
import {rollFish} from '../shared/fish.js'
import {REACH} from '../shared/catalog.js'

function lake(){
 const m=new Match({now:100000,crowd:false})
 function visit(id,car){
  const p=m.join({id,name:id,fishingDone:true,fishingRod:true,crayfishDone:true,traps:3})
  if(car)m.mount(p,Object.assign(car,GATE))
  else Object.assign(p,GATE)
  m.action(p,{type:'lakeTravel'})
  assert.ok(p.lakeTrip&&!p.vehicle)
  p.shieldUntil=0
  return p
 }
 const car=m.cars[0],victim=visit('A',car),visitor=visit('B')
 const fish=rollFish('trucha',()=>.52)
 victim.fishBag=[fish]
 victim.bag={crayfish:7,bait:4,liver:2}
 const loot=()=>m.listLoot().filter(l=>!l.base&&['fish','crayfish','bait','liver'].includes(l.item))
 const tick=ms=>m.step(.025,m.now+ms)
 const pickup=l=>m.action(visitor,{type:'pickup',id:l.id})
 return {m,car,victim,visitor,fish,loot,tick,pickup}
}

test('Arquillo · disparo desde la playa, botín a flote y recogida con otro hidropedal',()=>{
 const {m,car,victim,visitor,fish,loot,tick,pickup}=lake()
 m.action(victim,{type:'lakeBoard'})
 const here={x:beach.x,y:0,z:beach.z+18,yaw:0}
 Object.assign(victim.fishing,here)
 tick(30)
 assert.ok(inWater(victim.x,victim.z))
 visitor.weapons[0]={id:'rifle',mag:20}
 victim.hp=15
 m.action(visitor,{type:'fire',yaw:Math.atan2(-.39,-18),pitch:-.04})
 assert.ok(victim.dead&&!victim.fishing&&!victim.lakeTrip)
 assert.equal(victim.fishBag,undefined)
 assert.equal(car.z,GATE.z)
 assert.ok(!car.lakeOwner&&!car.driver)
 assert.equal(victim.z,here.z)
 const items=loot()
 assert.equal(items.length,4)
 assert.ok(items.every(l=>l.y===0&&inWater(l.x,l.z)&&Math.hypot(l.x-here.x,l.z-here.z)<REACH))
 const prize=items.find(l=>l.item==='fish')
 pickup(prize)
 assert.ok(!visitor.fishBag)
 m.action(visitor,{type:'lakeBoard'})
 Object.assign(visitor.fishing,here)
 tick(20)
 m.action(visitor,{type:'fire',yaw:0,pitch:0})
 assert.equal(visitor.weapons[0].mag,19)
 visitor.bag.bait=1
 m.action(visitor,{type:'fishingAct',phase:'boat'})
 assert.equal(visitor.fishing.phase,'bait')
 pickup(prize)
 assert.ok(!visitor.fishBag)
 visitor.fishing.phase='boat'
 visitor.bag={}
 for(const l of items)pickup(l)
 pickup(prize)
 assert.deepEqual(visitor.fishBag,[fish])
 assert.deepEqual(visitor.bag,{crayfish:7,bait:4,liver:2})
 assert.equal(loot().length,0)
 tick(6000)
 assert.ok(!victim.dead&&victim.fishingRod)
 assert.equal(victim.traps,3)
})

test('Arquillo · en la arena se respeta la capacidad y no se transfieren las herramientas',()=>{
 const {m,victim,visitor,fish,loot,tick,pickup}=lake()
 visitor.fishingRod=false
 visitor.traps=0
 assert.ok(m.eliminate(victim,visitor,'knife'))
 assert.ok(loot().every(l=>onBeach(l.x,l.z)))
 const prize=loot().find(l=>l.item==='fish')
 visitor.bag.crayfish=320
 pickup(prize)
 assert.ok(!visitor.fishBag)
 visitor.bag={}
 pickup(prize)
 assert.deepEqual(visitor.fishBag,[fish])
 assert.ok(!visitor.fishingRod&&!visitor.traps)
 assert.equal(loot().length,3)
 tick(120001)
 assert.equal(loot().length,0)
 assert.ok(victim.fishingRod&&victim.traps===3)
})
