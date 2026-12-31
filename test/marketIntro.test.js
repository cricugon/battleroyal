import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../dist/match.mjs'
import {marketIntroMs,marketLines} from '../shared/marketIntro.js'
import {furniturePoint,marketStalls} from '../shared/streetMarket.js'
import {furniture,furniturePrice} from '../shared/furniture.js'
import {woodValue} from '../shared/woodBuyer.js'

test('Mercadillo · precio del mueble terminado y tiempo de lectura de la presentación',()=>{
 for(const [kind,item] of Object.entries(furniture))assert.equal(furniturePrice(kind),3*woodValue(item.cost))
 assert.equal(furniturePrice('coop'),240)
 assert.equal(furniturePrice('cabin'),1200)
 assert.equal(furniturePrice('constructor'),null)
 for(const [start,end,,line] of marketLines)assert.ok(end-start>=line.length/10+2)
})

test('Mercadillo · se puede pasar de largo, ver o saltar la primera visita y volver sin repetirla',()=>{
 for(const exit of ['skip','end','disconnect']){
  const m=new Match({now:100000,crowd:false})
  const seen=[]
  m.sales={}
  m.rememberMarket=async id=>seen.push(id)
  const account={id:'e'.repeat(24),name:'Teresa'}
  const p=m.join(account)
  const talk=()=>m.action(p,{type:'marketTalk'})
  Object.assign(p,marketStalls[0],{shieldUntil:0,immunityUntil:0})
  talk()
  assert.ok(!p.cinematic)
  Object.assign(p,furniturePoint)
  assert.ok(!m.privateState(p).mission)
  talk()
  assert.equal(m.privateState(p).mission.kind,'marketIntro')
  assert.ok(m.publicState(p).cinematic)
  assert.equal(m.eliminate(p,null,'fall'),false)
  if(exit==='skip')m.action(p,{type:'missionSkip'})
  if(exit==='end')m.step(.025,m.now+marketIntroMs)
  if(exit==='disconnect')m.disconnect(p,'transport close')
  assert.ok(!p.cinematic&&!p.marketIntro&&!p.dead)
  assert.ok(m.privateState(p).marketSeen)
  assert.deepEqual(seen,[p.id])
  assert.equal(p.x,furniturePoint.x)
  assert.equal(p.z,furniturePoint.z)
  talk()
  assert.ok(!p.marketIntro)
  const next=new Match({now:200000,crowd:false})
  next.sales={}
  const back=next.join({...account,marketSeen:true})
  Object.assign(back,furniturePoint)
  next.action(back,{type:'marketTalk'})
  assert.ok(!back.marketIntro)
 }
})
