import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {createService} from '../dist/service.mjs'
import {setupPublicRewards} from '../server/publicRewards.js'
import {recordSoloMowing,readSoloMowing} from '../solo/missionStats.js'
import {INTRO_MS,OUTRO_MS,HALF,DUMP,cells,advanceMowing,beginMowing,createMower,skipMowingScene,unloadMowing} from '../shared/mowing.js'

test('Individual conserva los récords antiguos, separa las cuentas y guarda tiempos sin premios',t=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 t.after(()=>{
  if(old)Object.defineProperty(globalThis,'localStorage',old)
  else delete globalThis.localStorage
 })
 const key='robledo-royale-guest-mowing'
 const storage=new Map([[key,JSON.stringify({runs:1,best:195000,coins:6,xp:80,level:2})]])
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>storage.get(k),setItem:(k,value)=>storage.set(k,value)
 }})
 assert.deepEqual(readSoloMowing(null),{runs:1,best:195000,bestAt:null,recent:[]})
 assert.deepEqual(recordSoloMowing(null,240000,345000),{individual:true,runs:2,best:195000,elapsed:240000,first:false})
 assert.deepEqual(JSON.parse(storage.get(key)),{runs:2,best:195000,bestAt:null,recent:[{at:345000,elapsed:240000}]})
 assert.deepEqual(recordSoloMowing('Ana',210000),{individual:true,runs:1,best:210000,elapsed:210000,first:true})
 assert.deepEqual(recordSoloMowing('Ana',190000),{individual:true,runs:2,best:190000,elapsed:190000,first:false})
 assert.equal(recordSoloMowing('Luis',260000).best,260000)
 for(const value of storage.values())assert.deepEqual(Object.keys(JSON.parse(value)).sort(),['best','bestAt','recent','runs'])
 assert.deepEqual(readSoloMowing('Otra'),{runs:0,best:null,bestAt:null,recent:[]})
})

test('Individual conserva el récord y su fecha más allá de los últimos 32 tiempos',()=>{
 const account=randomUUID()
 for(let i=0;i<38;i++)recordSoloMowing(account,120000+i,200000+i)
 const saved=readSoloMowing(account)
 assert.equal(saved.best,120000)
 assert.equal(saved.bestAt,200000)
 assert.equal(saved.runs,38)
 assert.equal(saved.recent.length,32)
 assert.deepEqual(saved.recent[0],{at:200037,elapsed:120037})
 assert.deepEqual(saved.recent.at(-1),{at:200006,elapsed:120006})
 recordSoloMowing(account,110000,300000)
 assert.equal(readSoloMowing(account).bestAt,300000)
})

test('Sin almacenamiento local también se puede repetir la misión sin premios',()=>{
 const account=randomUUID()
 assert.equal(recordSoloMowing(account,210000).first,true)
 assert.deepEqual(recordSoloMowing(account,230000),{individual:true,runs:2,best:210000,elapsed:230000,first:false})
})

test('Saltar las escenas en Individual conserva la descarga, el final y el tiempo empleado',()=>{
 for(const skip of [false,true]){
  const m=beginMowing(0,'solo'),car=createMower('solo')
  let now=skip?500:INTRO_MS
  if(skip)skipMowingScene(m)
  assert.equal(advanceMowing(m,now),'spawn')
  const cut=i=>{
   Object.assign(car,cells[i],{speed:1})
   advanceMowing(m,now+=500,car,true)
  }
  for(let i=0;i<HALF;i++)cut(i)
  skipMowingScene(m)
  cut(HALF)
  assert.equal(m.phase,'unload')
  assert.equal(m.count,HALF)
  Object.assign(car,DUMP)
  assert.ok(unloadMowing(m,now,car))
  for(let i=HALF;i<cells.length;i++)cut(i)
  assert.equal(m.phase,'outro')
  assert.equal(advanceMowing(m,now+1),undefined)
  if(skip)skipMowingScene(m)
  now+=skip?1000:OUTRO_MS
  assert.equal(advanceMowing(m,now),'complete')
  assert.equal(advanceMowing(m,now+1000),undefined)
  assert.equal(recordSoloMowing(randomUUID(),now-m.started).elapsed,now)
 }
})

const uri=process.env.MONGO_TEST_URI
test('La antigua ruta de Individual no permite cobrar ni consumir la primera victoria pública',{
 skip:!uri&&'Requiere MongoDB de prueba.',timeout:20000
},async t=>{
 const svc=await createService({uri,database:'solo_mowing_'+randomUUID().replaceAll('-','')})
 t.after(async()=>{try{await svc.db.dropDatabase()}finally{await svc.close()}})
 svc.server.listen(0,'127.0.0.1')
 await once(svc.server,'listening')
 const url='http://127.0.0.1:'+svc.server.address().port
 const post=(route,data,cookie='')=>fetch(url+route,{method:'POST',
  headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(data)})
 const reg=await post('/api/register',{name:'Segador',password:randomUUID()})
 assert.equal(reg.status,201)
 const {user}=await reg.json(),cookie=reg.headers.get('set-cookie').split(';')[0]
 recordSoloMowing(user.id,210000)
 for(const body of [{action:'start'},{token:randomUUID(),elapsed:210000,path:[]}]){
  assert.equal((await post('/api/missions/mowing',body,cookie)).status,404)
 }
 const before=await svc.db.collection('users').findOne({name:user.name})
 assert.equal(before.coins??0,0)
 assert.equal(before.xp,0)
 assert.equal(before.missions,undefined)
 const first=await setupPublicRewards(svc.db).mowing(user.id,Date.now(),randomUUID(),230000)
 assert.equal(first.coins,6)
 assert.equal(first.reward.xp,80)
 assert.equal(first.reward.first,true)
 assert.equal(first.reward.best,230000)
})
