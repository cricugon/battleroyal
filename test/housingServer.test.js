import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {RESPAWN} from '../shared/catalog.js'
import {levels,point} from '../shared/obra.js'
import {START,FLATS,atPatio,onRoof,duration} from '../shared/housing.js'

const patio=[START.x,START.z]
const flight=[[4.64,2.77],[10.47,2.77],[10.47,4.6],[4.64,4.6]].map(v=>point(...v))
const door=[point(-.8,5.2),point(1.3,5.2),point(2.72,2.77)]

function room({wallet=100,team=false,reserved=false,save}={}){
 const calls=[],results=[]
 const publicRewards={
  async kill(){return {coins:1,day:1,amount:1}},
  async housing(id,now,token,elapsed,flat,pay){
   calls.push({id,now,token,elapsed,flat,pay})
   if(save)return save()
   const coins=pay?-100:0
   return {kind:'housing',paid:pay,flat,coins,xp:calls.length===1?80:0,level:5,elapsed,wallet:p.wallet+coins}
  }
 }
 const m=new Match({now:100000,crowd:false,publicRewards:team?undefined:publicRewards,
  tell(id,event,result){if(event==='missionResult')results.push({id,...result})}})
 const p=m.join({id:'1',name:'Ana',level:4,...(reserved&&{housingReservation:{flat:'bajo A'}})},'pc',team?'blue':undefined)
 const rival=m.join({id:'2',name:'Luis'},'mobile',team?'red':undefined)
 Object.assign(p,START,{wallet,shieldUntil:0})
 const action=(type,data)=>m.action(p,{type,...data})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const skip=()=>{action('missionSkip');tick()}
 function walk(path){
  for(const [x,z] of path){
   const distance=()=>Math.hypot(p.x-x,p.z-z)
   for(let i=0;i<180&&distance()>.12&&!p.cinematic;i++){
    m.input(p,{yaw:Math.atan2(p.x-x,p.z-z),pitch:0,forward:1,right:0})
    tick()
   }
   if(p.cinematic)return
   assert.ok(distance()<=.12&&!p.dead,'No se ha podido llegar a '+[x,z])
  }
 }
 function climb(){
  skip()
  assert.equal(p.housing.phase,'climb')
  walk(door)
  for(const level of levels.slice(1)){
   walk(flight)
   assert.equal(p.deck,level)
   assert.equal(p.housing.phase,level===levels.at(-1)?'panorama':'climb')
  }
  assert.ok(onRoof(p)&&p.cinematic)
 }
 function descend(){
  if(p.housing.phase==='panorama')skip()
  assert.equal(p.housing.phase,'return')
  walk([patio,...door,...flight,...flight,...flight].toReversed())
  assert.ok(atPatio(p)&&p.cinematic)
  assert.equal(p.housing.phase,'offer')
  skip()
  assert.equal(p.housing.phase,'choice')
  assert.ok(!p.cinematic)
 }
 const offer=()=>{action('housingStart');climb();descend()}
 return {m,p,rival,calls,results,tick,action,skip,walk,climb,descend,offer}
}

test('Mayor 31 · salto al patio, subida por los tres pisos, panorámica y vuelta a pie',()=>{
 assert.deepEqual(FLATS,['bajo A','bajo B','primero A','primero B','segundo A','segundo B','tercero A','tercero B'])
 const {m,p,rival,calls,action,tick,walk,climb,descend}=room()
 Object.assign(p,{x:102.67,z:-830.17,yaw:-1.353,pitch:0})
 action('housingStart')
 assert.ok(!p.housing)
 action('jump')
 assert.ok(p.vault)
 for(let i=0;i<45;i++)tick()
 walk([[106,-834.2],patio])
 assert.ok(atPatio(p)&&!p.housing)
 action('housingStart')
 const {flat}=m.privateState(p).mission
 assert.ok(FLATS.includes(flat))
 assert.equal(p.housing.phase,'intro')
 assert.equal(m.publicState(p).cinematic,true)
 assert.equal(m.damage(p,rival,'knife'),false)
 assert.deepEqual([...m.combatants()],[p,rival])
 assert.equal(m.publicState(p).mission,undefined)
 assert.equal(m.privateState(rival).mission,undefined)
 action('housingPay')
 climb()
 assert.equal(m.damage(p,rival,'knife'),false)
 tick(4799)
 assert.equal(p.housing.phase,'panorama')
 tick(1)
 assert.equal(p.housing.phase,'return')
 descend()
 assert.equal(m.privateState(p).mission.flat,flat)
 assert.equal(calls.length,0)
})

test('El inversor atiende a una persona por turno y queda libre al morir, cancelar o desconectar',()=>{
 const {m,p,rival,action,tick,skip}=room()
 Object.assign(rival,START)
 const start=()=>m.action(rival,{type:'housingStart'})
 action('housingStart')
 start()
 assert.equal(m.privateState(rival).housingBusy,true)
 assert.equal(m.privateState(rival).mission,undefined)
 skip()
 assert.ok(m.damage(p,rival,'knife'))
 assert.equal(m.privateState(rival).housingBusy,undefined)
 start()
 tick(RESPAWN)
 assert.ok(!p.housing&&!p.retryMission)
 assert.equal(m.housing.owner,rival)
 m.action(rival,{type:'missionSkip'})
 tick()
 m.action(rival,{type:'missionCancel'})
 assert.ok(!m.housing.owner)
 start()
 assert.equal(m.housing.owner,rival)
 m.disconnect(rival)
 assert.ok(!m.housing.owner)
})

test('Sin saldo solo se puede rechazar. Se puede volver a subir y pagar exactamente al terminar',async()=>{
 const {m,p,rival,action,tick,skip,offer,calls,results}=room({wallet:99})
 offer()
 action('housingPay',{coins:100,flat:'bajo C'})
 assert.equal(p.housing.phase,'choice')
 assert.equal(p.housing.error,'funds')
 assert.equal(calls.length,0)
 action('housingReject')
 assert.equal(p.housing.phase,'decline')
 skip()
 await m.publicCoins.flush()
 assert.equal(p.wallet,99)
 assert.ok(!p.cinematic&&!p.housing&&!p.housingReserved)
 assert.equal(results[0].paid,false)
 assert.equal(results[0].coins,0)
 p.wallet=100
 offer()
 const {flat,started}=p.housing
 action('housingPay',{flat:'bajo C',price:1})
 assert.equal(p.housing.phase,'accept')
 tick(duration('accept')-1)
 assert.equal(calls.length,1)
 assert.equal(p.wallet,100)
 tick(1)
 action('housingPay')
 skip()
 await m.publicCoins.flush()
 assert.equal(calls.length,2)
 assert.equal(calls[1].flat,flat)
 assert.equal(calls[1].elapsed,calls[1].now-started)
 assert.notEqual(calls[1].token,calls[0].token)
 assert.deepEqual(results.map(r=>[r.id,r.coins,r.xp]),[[p.id,0,80],[p.id,-100,0]])
 assert.ok(!p.housing&&!p.cinematic&&!p.coinReward)
 assert.equal(p.wallet,0)
 assert.equal(p.level,5)
 assert.equal(m.privateState(p).housingReserved,true)
 assert.equal(m.publicState(p).housingReserved,undefined)
 assert.equal(m.privateState(rival).housingReserved,undefined)
 p.wallet=200
 action('housingStart')
 assert.ok(!p.housing)
})

test('La elección y la subida permiten bajas y reinician en el patio sin cobrar',async()=>{
 const {m,p,rival,action,tick,skip,offer,calls,results}=room()
 offer()
 assert.ok(m.damage(p,rival,'knife'))
 assert.ok(p.dead&&!p.housing)
 tick(RESPAWN)
 assert.ok(atPatio(p)&&p.cinematic)
 assert.equal(p.housing.phase,'intro')
 skip()
 tick(7500)
 assert.ok(m.damage(p,rival,'knife'))
 tick(RESPAWN)
 assert.ok(atPatio(p)&&p.cinematic)
 skip()
 action('missionCancel')
 assert.ok(!p.housing)
 await m.publicCoins.flush()
 assert.equal(p.wallet,100)
 assert.equal(calls.length+results.length,0)
})

test('Si el saldo cambia durante la oferta se vuelve a elegir sin perder la misión',async()=>{
 const {m,p,action,skip,offer,results}=room({save:()=>({error:'funds',wallet:93})})
 offer()
 action('housingPay')
 skip()
 await m.publicCoins.flush()
 assert.equal(p.housing.phase,'choice')
 assert.equal(p.housing.error,'funds')
 assert.equal(p.wallet,93)
 assert.ok(!p.housingReserved&&!p.cinematic)
 assert.equal(results.length,0)
})

test('Reconectar durante el cobro no permite otra reserva y el resultado sigue siendo privado',async()=>{
 const pending=Promise.withResolvers()
 const {m,p,action,skip,offer,calls,results}=room({wallet:135,save:()=>pending.promise})
 offer()
 action('housingPay')
 skip()
 assert.equal(p.housing.phase,'saving')
 m.disconnect(p)
 const returned=m.join({id:p.id,name:p.name},'mobile')
 m.action(returned,{type:'housingStart'})
 assert.ok(!returned.housing)
 pending.resolve({paid:true,wallet:35})
 await m.publicCoins.flush()
 assert.equal(calls.length,1)
 assert.equal(returned.wallet,35)
 assert.equal(returned.housingReserved,true)
 assert.equal(results.length,0)
})

test('Ni un duelo ni una cuenta con reserva pueden iniciar la misión',()=>{
 for(const options of [{team:true},{reserved:true}]){
  const {p,action,calls}=room(options)
  action('housingStart')
  action('housingPay')
  assert.ok(!p.housing&&!p.cinematic)
  assert.equal(calls.length,0)
 }
})
