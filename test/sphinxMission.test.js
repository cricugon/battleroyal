import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {RESPAWN} from '../shared/catalog.js'
import {START,atPatio,FLATS} from '../shared/housing.js'
import {SHOP,HOME,WAIT,PRICE} from '../shared/sphinx.js'
import {duration,dialogue} from '../shared/sphinxDialogue.js'

const flat='segundo B',reservation={flat,at:40000,mode:'public'}

function room({wallet=1300,reserved=true,paid=false,team=false,save}={}){
 const results=[],calls=[]
 const publicRewards={
  async kill(){return {coins:1,day:1,amount:1}},
  async housing(id,now,token,elapsed,flat,pay){
   return {kind:'housing',paid:pay,flat,wallet:p.wallet-(pay?100:0)}
  },
  async sphinx(id,now,token,elapsed,pay){
   calls.push({id,now,token,elapsed,pay})
   if(save)return save()
   const coins=pay?-PRICE:0
   return {kind:'sphinx',paid:pay,flat,coins,xp:calls.length===1?80:0,level:5,elapsed,wallet:p.wallet+coins}
  }
 }
 const m=new Match({now:reservation.at+WAIT,crowd:false,duel:team,publicRewards:team?undefined:publicRewards,
  tell(id,event,result){if(event==='missionResult')results.push({id,...result})}})
 const user={id:'1',name:'Ana',level:4,housingReservation:reserved?reservation:null,sphinxPaid:paid}
 const p=m.join(user,'pc',team?'blue':undefined)
 const rival=m.join({id:'2',name:'Luis'},'mobile',team?'red':undefined)
 Object.assign(p,START,{wallet,shieldUntil:0})
 const action=(type,phase)=>m.action(p,{type,phase})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const skip=()=>{action('missionSkip');tick()}
 const loan=()=>{
  action('sphinxStart')
  skip()
  const car=m.sphinx.car
  Object.assign(p,m.safeDoor(car))
  m.enter(p,car.id)
  assert.equal(p.vehicle,car)
  return car
 }
 const drive=(car,point)=>{Object.assign(car,point,{speed:0});m.seat(p,car)}
 const offer=()=>{
  const car=loan()
  drive(car,SHOP)
  action('sphinxAct','pickup')
  skip()
  drive(car,HOME)
  action('sphinxAct','return')
  skip()
  assert.equal(m.sphinx.run.phase,'choice')
  assert.ok(atPatio(p)&&!m.cars.includes(car)&&!p.cinematic)
 }
 return {m,p,rival,user,action,tick,skip,loan,drive,offer,calls,results}
}

test('Los subtítulos dejan dos segundos de lectura incluso para el piso de nombre más largo',()=>{
 for(const [phase,rows] of Object.entries(dialogue)){
  let t=0
  for(const [start,end,actor,text] of rows){
   assert.equal(start,t)
   assert.ok(actor)
   for(const name of FLATS)assert.ok(end-start>=text.replace('{vivienda}',name).length/10+2)
   t=end
  }
  assert.equal(duration(phase),t*1000)
 }
})

test('El halo solo aparece 24 horas después de pagar la reserva, incluso en la misma sesión',async()=>{
 const {m,p,action}=room({reserved:false})
 const ready=()=>m.privateState(p).sphinxReady
 for(const pay of [false,true]){
  m.publicCoins.housing(p,4500,flat,pay)
  await m.publicCoins.flush()
  assert.equal(ready(),undefined)
  m.now+=WAIT-1
  assert.equal(ready(),undefined)
  action('sphinxStart')
  assert.ok(!m.sphinx.owner)
  m.now++
  assert.equal(!!ready(),pay)
 }
 assert.equal(p.wallet,1200)
 assert.equal(m.publicState(p).sphinxReady,undefined)
 p.x+=7
 action('sphinxStart')
 assert.ok(!m.sphinx.owner)
 Object.assign(p,START)
 action('sphinxStart')
 assert.equal(m.privateState(p).mission.flat,flat)
 for(const opts of [{team:true},{paid:true}]){
  const r=room(opts)
  r.action('sphinxStart')
  assert.ok(!r.m.missionFor(r.p)&&!r.m.privateState(r.p).sphinxReady)
 }
})

test('Sin saltar escenas se protege al jugador, se reserva el patio y la carga se ve en el Ribera',async()=>{
 const {m,p,rival,action,tick,drive,results}=room()
 const phase=name=>assert.equal(m.sphinx.run.phase,name)
 Object.assign(rival,START)
 m.action(rival,{type:'housingStart'})
 action('sphinxStart')
 assert.ok(rival.housing&&!m.sphinx.owner&&m.privateState(p).housingBusy)
 m.housing.release(rival)
 action('sphinxStart')
 m.action(rival,{type:'housingStart'})
 assert.ok(!rival.housing&&m.privateState(rival).housingBusy)
 assert.ok(m.publicState(p).cinematic&&!m.damage(p,rival,'knife'))
 tick(duration('intro')-1)
 phase('intro')
 tick(1)
 phase('pickup')
 const car=m.sphinx.car
 assert.ok(car.investor&&car.sphinx&&!car.sphinxLoaded&&car.owner===p.id)
 m.mount(rival,car)
 m.mount(p,m.cars.find(c=>c!==car))
 assert.ok(!p.vehicle&&!rival.vehicle)
 action('sphinxAct','pickup')
 m.mount(p,car)
 action('sphinxAct','pickup')
 phase('pickup')
 drive(car,SHOP)
 car.speed=3
 action('sphinxAct','pickup')
 car.speed=0
 action('sphinxAct','return')
 phase('pickup')
 action('sphinxAct','pickup')
 phase('load')
 assert.ok(p.cinematic&&!m.damage(p,rival,'knife'))
 tick(duration('load'))
 phase('return')
 assert.ok(m.carState(car).sphinxLoaded&&m.publicState(p).sphinxLoaded)
 action('sphinxAct','return')
 phase('return')
 drive(car,HOME)
 action('sphinxAct','return')
 phase('offer')
 assert.ok(!m.cars.includes(car)&&atPatio(p))
 tick(duration('offer'))
 phase('choice')
 action('sphinxPay')
 tick(duration('accept'))
 await m.publicCoins.flush()
 assert.equal(results[0].coins,-1000)
 assert.equal(p.wallet,300)
 assert.ok(p.sphinxPaid&&!m.sphinx.owner&&!p.cinematic)
})

test('Saltar las escenas conserva la elección, el rechazo permite repetir y pagar cierra el encargo',async()=>{
 const {m,p,action,skip,offer,calls,results}=room({wallet:999})
 offer()
 action('sphinxPay')
 assert.equal(m.sphinx.run.error,'funds')
 assert.equal(calls.length,0)
 action('sphinxReject')
 skip()
 await m.publicCoins.flush()
 assert.ok(!p.sphinxPaid&&m.privateState(p).sphinxReady)
 assert.equal(p.wallet,999)
 p.wallet=1000
 offer()
 const {started}=m.sphinx.run
 action('sphinxPay')
 action('sphinxReject')
 skip()
 action('sphinxPay')
 skip()
 await m.publicCoins.flush()
 assert.equal(calls.length,2)
 assert.equal(calls[1].elapsed,calls[1].now-started)
 assert.notEqual(calls[0].token,calls[1].token)
 assert.deepEqual(results.map(r=>[r.id,r.paid,r.coins,r.xp]),[[p.id,false,0,80],[p.id,true,-1000,0]])
 assert.equal(p.wallet,0)
 assert.deepEqual(p.housingReservation,reservation)
 action('sphinxStart')
 action('housingStart')
 assert.ok(!m.missionFor(p)&&!m.privateState(p).sphinxReady)
})

test('Al morir el Ribera queda libre dos minutos y se reinicia la misión con otro vehículo',()=>{
 const {m,p,rival,loan,drive,action,tick,skip}=room()
 const car=loan()
 drive(car,SHOP)
 action('sphinxAct','pickup')
 skip()
 m.eliminate(p,null,'fall')
 assert.ok(p.dead&&!m.sphinx.owner&&car.owner==null&&car.driver==null)
 m.mount(rival,car)
 assert.equal(rival.vehicle,car)
 tick(RESPAWN)
 assert.ok(atPatio(p)&&p.cinematic)
 assert.equal(m.sphinx.run.phase,'intro')
 skip()
 const other=m.sphinx.car
 assert.notEqual(other.id,car.id)
 action('missionCancel')
 assert.ok(!m.cars.includes(other)&&!m.sphinx.owner)
 tick(119999-RESPAWN-25)
 assert.ok(m.cars.includes(car))
 tick(1)
 assert.ok(!m.cars.includes(car)&&!rival.vehicle)
})

test('Se retira el préstamo al desconectar y un cambio de saldo devuelve la elección',async()=>{
 let calls=0
 const {m,p,action,skip,offer,loan,results}=room({save:()=>calls++===0?{error:'funds',wallet:44}:
  {kind:'sphinx',paid:false,flat,wallet:44,coins:0}})
 offer()
 action('sphinxPay')
 skip()
 await m.publicCoins.flush()
 assert.equal(p.wallet,44)
 assert.equal(m.sphinx.run.phase,'choice')
 assert.ok(!p.sphinxPaid&&!p.cinematic&&!results.length)
 action('sphinxReject')
 skip()
 await m.publicCoins.flush()
 assert.equal(results[0].paid,false)
 assert.ok(!m.sphinx.owner&&m.privateState(p).sphinxReady)
 const car=loan()
 m.disconnect(p)
 assert.ok(!m.cars.includes(car)&&!m.sphinx.owner&&!p.vehicle)
})

test('Si cambia el avatar mientras se confirma el pago no puede repetir ni recibir dos cobros',async()=>{
 const pending=Promise.withResolvers()
 const {m,p,user,action,skip,offer,calls,results}=room({save:()=>pending.promise})
 offer()
 action('sphinxPay')
 skip()
 assert.equal(m.sphinx.run.phase,'saving')
 m.leave(p)
 const returned=m.join(user,'mobile')
 Object.assign(returned,START)
 m.action(returned,{type:'sphinxStart'})
 assert.ok(!m.sphinx.owner&&!m.privateState(returned).sphinxReady)
 pending.resolve({kind:'sphinx',paid:true,flat,coins:-1000,xp:80,level:5,wallet:300})
 await m.publicCoins.flush()
 assert.equal(calls.length,1)
 assert.equal(returned.wallet,300)
 assert.ok(returned.sphinxPaid&&!m.privateState(returned).sphinxReady)
 assert.equal(results.length,0)
})
