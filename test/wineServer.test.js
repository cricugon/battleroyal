import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import {START,atHome,atAntonio,duration,dialogue,lineAt} from '../shared/wine.js'
import {barLocal,barPoint,insideBar} from '../shared/barNuevo.js'
import {storePoint} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'
import {RESPAWN} from '../shared/catalog.js'

// StoreCounter usa el mundo, que incluye planos JSON empaquetados con esbuild.
const counterModule={exports:{}}
const bundle=buildSync({entryPoints:['server/storeCounter.js'],bundle:true,platform:'node',external:['express','mongodb'],write:false})
new Function('module','require',bundle.outputFiles[0].text)(counterModule,createRequire(import.meta.url))
const {StoreCounter}=counterModule.exports
const counters={super:storePoint(0,-3),estanco:estancoPoint(0,-1.7)}

test('Antonio distingue las dos evasivas del piso y deja leer todas las frases completas',()=>{
 const first=index=>lineAt({phase:'housingWrong',index},0).text
 assert.match(first(1),/Doscientas/)
 assert.match(first(2),/no sabes nada/)
 for(const [phase,rows] of Object.entries(dialogue)){
  for(const row of rows)for(const index of [1,2]){
   const line=lineAt({phase,index},row.start)
   assert.ok(line.end-line.start>=line.text.length/10+2,phase+' · '+line.text)
  }
 }
})

function room(user={},duel=false){
 const results=[],receipts=[],unlocks=[]
 const rewards={
  async kill(){return {coins:1,day:1,amount:1}},
  async unlockBar(id){unlocks.push(id);return {coins:3,reward:{barAccess:true}}},
  async wine(id,now,token,elapsed){
   receipts.push({id,token,elapsed})
   return {coins:23,amount:20,day:1,reward:{coins:20,xp:80,runs:1,first:true,level:2,best:elapsed,elapsed}}
  }
 }
 const m=new Match({now:100000,crowd:false,echato:true,duel,publicRewards:duel?undefined:rewards,
  tell(id,event,result){if(event==='missionResult')results.push({id,...result})}})
 const ana={id:'a',name:'Ana',wineEligible:true,...user}
 const p=m.join(ana,'mobile',duel?'blue':undefined)
 const rival=m.join({id:'b',name:'Luis',wineEligible:true},'pc',duel?'red':undefined)
 m.counter=new StoreCounter(m,{})
 Object.assign(p,START,{wallet:3,shieldUntil:0})
 const state=()=>m.privateState(p).mission
 const action=(type,data)=>m.action(p,{type,...data})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const skip=()=>{action('missionSkip');tick()}
 const start=()=>{action('wineStart');skip()}
 function visit(shop){
  Object.assign(p,counters[shop])
  action('wineTalk')
  assert.equal(state().phase,shop)
  assert.ok(p.cinematic)
  skip()
 }
 function walk(steps,forward=1){
  for(let i=0;i<steps&&!p.cinematic;i++){
   m.input(p,{yaw:barPoint(0,0).yaw,pitch:0,right:0,forward})
   tick()
  }
 }
 function chat(){
  Object.assign(p,barPoint(0,1.3))
  walk(30)
  assert.equal(state().phase,'panorama')
  assert.ok(p.cinematic&&p.barTrapped)
  skip()
  assert.equal(state().phase,'talk')
  action('wineTalk')
  assert.equal(state().phase,'talk')
  walk(25,-1)
  assert.ok(insideBar(p)&&barLocal(p).z<-.4)
  walk(32)
  assert.ok(atAntonio(p))
  action('wineTalk')
  assert.equal(state().phase,'housing')
  skip()
  assert.equal(state().phase,'choice')
 }
 const answer=(quiz,index)=>action('wineAnswer',{quiz,index})
 function serve(){
  chat()
  for(let i=0;i<3;i++){answer(i,0);skip()}
  assert.equal(state().phase,'return')
  assert.ok(!p.cinematic&&!p.barTrapped)
 }
 return {m,p,ana,rival,results,receipts,unlocks,rewards,action,state,tick,skip,start,visit,walk,chat,answer,serve}
}

test('Cubillico · requisitos de cuenta y modo, distancia, turno y retirada de Echato sin baja',()=>{
 for(const [user,duel] of [[{wineEligible:false},false],[{wineDone:true},false],[{barAccess:true},true]]){
  const {m,p,state,action}=room(user,duel)
  action('wineStart',{wineEligible:true})
  assert.equal(state(),undefined)
  assert.equal(m.privateState(p).wineEligible,undefined)
  if(duel)assert.equal(m.privateState(p).barAccess,undefined)
 }
 const {m,p,rival,state,action,tick}=room()
 const bot=m.echato
 p.x+=5
 action('wineStart')
 assert.equal(state(),undefined)
 Object.assign(p,START)
 action('wineStart')
 assert.equal(state().phase,'intro')
 assert.equal(m.publicState(p).wineEligible,undefined)
 assert.equal(m.publicState(p).mission,undefined)
 assert.equal(m.publicState(p).cinematic,true)
 assert.equal(m.damage(p,rival,'knife'),false)
 assert.ok(!m.echato&&!m.nearEchato(p)&&![...m.combatants()].includes(bot))
 Object.assign(rival,START)
 m.action(rival,{type:'wineStart'})
 assert.equal(m.privateState(rival).wineBusy,true)
 assert.equal(m.privateState(rival).mission,undefined)
 tick(duration('intro')-1)
 assert.equal(state().phase,'intro')
 tick(1)
 assert.equal(state().phase,'shops')
 assert.ok(!p.cinematic)
 action('missionCancel')
 assert.equal(m.echato,bot)
 assert.equal(bot.deaths,0)
 assert.equal(m.privateState(rival).wineBusy,undefined)
})

test('Ambos órdenes de visita, mostrador compartido, segunda negativa y acceso permanente a la cuenta',async()=>{
 for(const first of ['super','estanco']){
  const next=first==='super'?'estanco':'super'
  const {p,m,rival,ana,unlocks,start,action,state,skip,visit}=room()
  start()
  action('wineTalk',{shop:first})
  assert.equal(state().phase,'shops')
  Object.assign(p,counters[first])
  Object.assign(rival,counters[first])
  m.counter.desks[first].owner=rival
  action('wineTalk')
  assert.equal(state().phase,'shops')
  m.counter.close(rival)
  action('wineTalk')
  assert.equal(state().phase,first)
  assert.equal(m.privateState(rival).storeBusy,true)
  let denied
  m.counter.request(rival,'open',null,r=>denied=r)
  assert.equal(denied.error,'Tendero ocupado')
  skip()
  assert.equal(m.privateState(rival).storeBusy,undefined)
  assert.equal(state()[first],true)
  action('wineTalk')
  assert.equal(state().phase,'shops')
  assert.ok(!p.barAccess)
  visit(next)
  assert.equal(state().phase,'unlocking')
  assert.ok(!p.barAccess)
  skip()
  await m.publicCoins.flush()
  assert.deepEqual(unlocks,[p.id])
  assert.equal(state().phase,'bar')
  assert.ok(state().estanco&&state().super)
  assert.equal(m.privateState(p).barAccess,true)
  assert.equal(m.privateState(rival).barAccess,undefined)
  assert.equal(m.publicState(p).barAccess,undefined)
  assert.equal(p.wallet,3)
  m.disconnect(p)
  assert.ok(m.echato&&!m.wine.owner)
  m.join(ana)
  assert.ok(p.barAccess)
 }
})

test('Bar Nuevo · barrido, puerta retenida, tres preguntas, entrega única, vuelta de Echato a los cinco minutos',async()=>{
 const {m,p,rival,receipts,results,start,state,action,tick,skip,chat,walk,answer}=room({barAccess:true})
 const bot=m.echato
 start()
 assert.equal(state().phase,'bar')
 chat()
 for(const [i,name] of ['housing','mini','fair'].entries()){
  assert.ok(p.cinematic&&p.barTrapped)
  skip()
  answer(i+1,0)
  answer(i,-1)
  answer(i,'0')
  answer(i,88)
  m.action(rival,{type:'wineAnswer',quiz:i,index:0})
  assert.equal(state().phase,'choice')
  for(const wrong of i===0?[1,2]:[1]){
   answer(i,wrong)
   assert.equal(state().phase,name+'Wrong')
   assert.equal(state().index,wrong)
   skip()
   assert.equal(state().phase,'choice')
   assert.equal(state().quiz,i)
  }
  answer(i,0)
  assert.equal(state().phase,['mini','fair','serve'][i])
  skip()
 }
 assert.equal(state().phase,'return')
 assert.ok(!p.cinematic&&!p.barTrapped)
 walk(47,-1)
 assert.ok(!insideBar(p))
 action('wineTalk')
 assert.equal(state().phase,'return')
 Object.assign(p,START)
 action('wineTalk')
 assert.equal(state().phase,'outro')
 assert.equal(m.damage(p,rival,'knife'),false)
 const started=state().started
 skip()
 assert.equal(state().phase,'saving')
 const end=m.now
 skip()
 await m.publicCoins.flush()
 assert.equal(receipts.length,1)
 assert.equal(receipts[0].elapsed,end-started)
 assert.equal(results.length,1)
 assert.equal(results[0].kind,'wine')
 assert.equal(results[0].coins,20)
 assert.equal(results[0].xp,80)
 assert.equal(p.wallet,23)
 assert.equal(p.level,2)
 assert.ok(!p.cinematic&&p.barAccess&&p.wineDone)
 action('wineStart')
 assert.ok(!m.privateState(p).wineEligible&&!state())
 tick(299999)
 assert.ok(!m.echato)
 tick(1)
 assert.equal(m.echato,bot)
 assert.ok(!bot.dead&&m.echatoAI)
})

test('La baja reinicia el viaje y respeta el acceso ya ganado. Cancelar dentro libera la salida y el turno',()=>{
 const {m,p,start,visit,skip,state,action,tick,serve}=room()
 start()
 visit('estanco')
 Object.assign(p,estancoPoint(0,2))
 assert.ok(m.eliminate(p,null,'fall'))
 tick(RESPAWN)
 assert.ok(atHome(p)&&!m.echato)
 skip()
 assert.equal(state().phase,'shops')
 assert.equal(state().estanco,false)
 action('missionCancel')
 p.barAccess=true
 start()
 serve()
 Object.assign(p,barPoint(0,2))
 assert.ok(m.eliminate(p,null,'fall'))
 tick(RESPAWN)
 skip()
 assert.equal(state().phase,'bar')
 assert.ok(!state().estanco&&!state().super)
 Object.assign(p,barPoint(0,-1))
 tick()
 skip()
 assert.ok(p.barTrapped)
 const carAt=m.carAt
 m.carAt=(x,z)=>barLocal({x,z}).z<2
 action('missionCancel')
 m.carAt=carAt
 assert.ok(barLocal(p).z>2)
 assert.ok(!insideBar(p)&&!p.barTrapped&&p.barAccess&&!state()&&m.echato)
})

test('Sin saltar ninguna escena se completa el mismo encargo y la cuenta sigue entrando al bar',async()=>{
 const {p,m,ana,rival,tick,action,answer,state,results}=room()
 function watch(phase){
  assert.equal(state().phase,phase)
  tick(duration(phase))
 }
 action('wineStart')
 watch('intro')
 for(const shop of ['super','estanco']){
  Object.assign(p,counters[shop])
  action('wineTalk')
  watch(shop)
 }
 await m.publicCoins.flush()
 Object.assign(p,barPoint(0,-1))
 tick()
 watch('panorama')
 Object.assign(p,barPoint(0,-3.5))
 action('wineTalk')
 for(const [quiz,phase] of ['housing','mini','fair'].entries()){
  watch(phase)
  answer(quiz,0)
 }
 watch('serve')
 Object.assign(p,START)
 action('wineTalk')
 watch('outro')
 await m.publicCoins.flush()
 assert.equal(results.length,1)
 assert.equal(results[0].coins,20)
 m.disconnect(p)
 m.join(ana)
 assert.ok(m.privateState(p).barAccess&&!m.privateState(p).wineEligible)
 // Un nuevo encargo que dure más de cinco minutos impide la doble aparición.
 Object.assign(rival,START)
 m.action(rival,{type:'wineStart'})
 tick(301000)
 assert.ok(!m.echato&&m.wine.owner===rival)
 m.disconnect(rival)
 assert.ok(m.echato)
})

test('El acceso y el premio esperan confirmación. Un corte al cobrar no duplica el encargo al reconectar',async()=>{
 const {m,p,ana,state,start,action,visit,serve,skip}=room()
 let confirm
 m.publicCoins.unlockBar=(_,cb)=>{confirm=cb}
 start()
 visit('super')
 visit('estanco')
 confirm()
 assert.equal(state().phase,'unlockFailed')
 assert.ok(!p.barAccess)
 action('wineTalk')
 confirm({barAccess:true})
 serve()
 m.publicCoins.wine=(_,ms,cb)=>{confirm=cb}
 Object.assign(p,START)
 action('wineTalk')
 skip()
 confirm()
 assert.equal(state().phase,'return')
 assert.ok(!p.wineDone)
 action('wineTalk')
 skip()
 m.disconnect(p)
 assert.equal(m.wine.owner,null)
 m.join(ana)
 action('wineStart')
 assert.ok(!state())
 confirm({kind:'wine',coins:20,wallet:23,level:3})
 assert.ok(p.wineDone&&!p.wineEligible&&p.barAccess&&!m.echato)
})
