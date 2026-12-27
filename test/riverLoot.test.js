import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {MAX_WAIT,MIN_WAIT,MOTION} from '../shared/crayfish.js'
import {RIVER_GATE,RIVER_PARK,RIVER_SPOTS} from '../shared/river.js'
import {rollFish} from '../shared/fish.js'

function river(){
 const m=new Match({now:100000,crowd:false})
 function visit(i){
  const p=m.join({id:String(i),name:'Pescador '+i,fishingDone:true,crayfishDone:true,traps:i?1:3})
  const c=Object.assign(m.cars[i],RIVER_GATE)
  m.mount(p,c)
  m.action(p,{type:'riverTravel'})
  Object.assign(c,RIVER_PARK,{z:RIVER_PARK.z+i*6})
  m.seat(p,c)
  m.action(p,{type:'exit'})
  assert.ok(p.riverTrip&&!p.vehicle)
  return p
 }
 const p=visit(0),q=visit(1)
 const loot=()=>m.listLoot().filter(l=>l.item==='crayfish')
 const tick=ms=>m.step(.025,m.now+ms)
 const use=(op,spot)=>m.action(p,{type:'crayfishAct',op,spot})
 return {m,p,q,loot,tick,use}
}

test('Río · el botín queda en cada puesto con la suerte y el tiempo de su red al morir',()=>{
 const {m,p,q,loot,tick}=river()
 const [a,b]=RIVER_SPOTS
 p.riverTrip.nets=[
  {since:m.now-MIN_WAIT,luck:0},
  {since:m.now-MAX_WAIT-30000,luck:.99},
  {since:m.now-MIN_WAIT+1}
 ]
 Object.assign(p,RIVER_PARK,{x:RIVER_PARK.x-5})
 assert.ok(m.eliminate(p,q,'rifle'))
 assert.ok(!p.riverTrip&&!m.eliminate(p,q,'rifle'))
 assert.deepEqual(loot().map(({x,y,z,count})=>[x,y,z,count]),[[a.x,a.y,a.z,5],[b.x,b.y,b.z,20]])
 const take={type:'pickup',id:loot()[0].id}
 m.action(q,take)
 assert.ok(!q.bag.crayfish)
 Object.assign(q,a)
 m.action(q,take)
 m.action(q,take)
 assert.equal(q.bag.crayfish,5)
 assert.equal(q.traps,1)
 tick(6000)
 assert.ok(!p.dead)
 assert.equal(p.traps,3)
 assert.equal(loot().length,1)
 tick(120000)
 assert.equal(loot().length,0)
})

test('Río · los cangrejos ya levantados solo caen una vez, con el resto de la mochila',()=>{
 const {m,p,q,loot,tick,use}=river()
 Object.assign(p,RIVER_SPOTS[0])
 p.bag.liver=1
 use('bait',0);tick(MOTION)
 use('set',0);tick(MAX_WAIT)
 use('lift',0)
 const count=p.bag.crayfish
 assert.ok(count>=15&&count<=20)
 assert.ok(!m.eliminate(p,q,'rifle')&&!loot().length)
 tick(MOTION)
 Object.assign(p,RIVER_SPOTS[2])
 assert.ok(m.eliminate(p,q,'rifle'))
 assert.equal(loot().length,1)
 assert.equal(loot()[0].count,count)
 assert.ok(Math.abs(loot()[0].z-RIVER_SPOTS[2].z)<2)
})

test('Río · al caer junto al puesto se suman los cangrejos de la mochila y la red, pero no las herramientas',()=>{
 const {m,p,q,loot}=river()
 const [bank]=RIVER_SPOTS
 const fish=rollFish('barbo',()=>.97)
 Object.assign(p,bank,{shieldUntil:0,fishBag:[fish],fishingRod:true})
 p.bag.crayfish=11
 p.riverTrip.nets[0]={since:m.now-MAX_WAIT,luck:.99}
 Object.assign(q,bank,{x:bank.x+1.25})
 q.weapons[2]={id:'knife'}
 m.action(q,{type:'equip',slot:2})
 m.action(q,{type:'fire',yaw:Math.PI/2,pitch:0})
 assert.ok(p.dead)
 assert.equal(loot().reduce((n,l)=>n+l.count,0),31)
 const drops=m.listLoot().filter(l=>l.item==='crayfish'||l.item==='fish')
 for(const {id} of drops)m.action(q,{type:'pickup',id})
 assert.deepEqual(q.fishBag,[fish])
 assert.equal(q.bag.crayfish,31)
 assert.equal(q.traps,1)
 assert.ok(!q.fishingRod&&p.fishingRod&&p.traps===3)
})

test('Río · salir o desconectarse sin morir no deja capturas de las redes en la orilla',()=>{
 for(const disconnect of [false,true]){
  const {m,p,loot}=river()
  p.riverTrip.nets[0]={since:m.now-MAX_WAIT}
  if(disconnect)m.disconnect(p)
  else m.action(p,{type:'missionCancel'})
  assert.ok(!p.riverTrip&&!loot().length)
  assert.equal(p.traps,3)
 }
})
