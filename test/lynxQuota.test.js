import assert from 'node:assert/strict'
import test from 'node:test'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupLynxQuota,setupLynxBait} from '../server/lynxQuota.js'
import {createWildlife} from '../shared/wildlife.js'
import {vegaEntry} from '../shared/vega.js'
import {dayAt} from '../shared/farming.js'
import {lynxNotice} from '../server/lynxNotice.js'

const uri=process.env.MONGO_TEST_URI
test('El aviso del lince respeta la hora de Madrid, la medianoche y el primer segundo disponible',()=>{
 const wild=createWildlife(),quota=wild.lynxQuota
 function retry(now,next,count=1,personal=false){
  const at=Date.parse(now)
  Object.assign(quota,{day:dayAt(at),count,nextAt:Date.parse(next)})
  let message
  const reason=personal?'personal':wild.lynxBlock(at)
  lynxNotice({now:at,hunting:{wild},notice(_,text,duration){
   assert.equal(duration,4000)
   message=text
  }},{},reason)
  return message
 }
 assert.match(retry('2026-12-31T01:01:00Z','2026-12-31T01:10:40Z'),/02:10:40 \(Madrid\)/)
 assert.match(retry('2026-07-14T08:00:00Z','2026-07-14T08:21:38.100Z'),/10:21:39/)
 assert.match(retry('2026-03-29T00:55:00Z','2026-03-29T01:05:00Z'),/03:05:00/)
 assert.match(retry('2026-10-25T00:55:00Z','2026-10-25T01:05:00Z'),/02:05:00/)
 assert.match(retry('2026-07-14T21:40:00Z','2026-07-14T21:45:00Z',6),/Cupo.*mañana a las 00:00 /)
 for(const personal of [true,false]){
  assert.match(retry('2026-12-31T22:42:00Z','2026-12-31T23:19:12Z',6,personal),/mañana a las 00:19:12/)
 }
})

test('El cebo de lince admite una colocación válida por cuenta y día de Madrid',{skip:!uri},async t=>{
 const client=await MongoClient.connect(uri)
 const db=client.db('lynx_lure_'+randomUUID())
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const _id=new ObjectId(),p={id:String(_id)}
 await db.collection('users').insertOne({_id,missions:{ambush:{runs:1}}})
 const when=Date.parse('2026-07-14T23:59:58+02:00')
 const counter={beginTrade(){},endTrade(){}}
 let count=0,last
 function reserve(now,success=true){
  const m={now,counter,hunting:{},notice(_,text){last=text}}
  const flush=setupLynxBait(db,m)
  m.hunting.reserveLynxBait(p,()=>{if(success)count++;return success})
  return flush()
 }
 await reserve(when,false)
 await Promise.all([reserve(when),reserve(when)])
 assert.equal(count,1)
 await reserve(when+1000)
 assert.equal(count,1)
 assert.match(last,/Ya pusiste cebo de lince hoy.*mañana a las 00:00/)
 await reserve(when+3000)
 assert.equal(count,2)
})

test('El cupo del lince sobrevive a reinicios y dos servidores no pueden gastar el mismo turno',{skip:!uri},async t=>{
 const client=await MongoClient.connect(uri)
 const db=client.db('lynx_'+randomUUID())
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 async function open(now){
  const world=createWildlife(()=>.5)
  const flush=await setupLynxQuota(db,world.lynxQuota)
  const tick=async time=>{
   world.tick(time,.025,[vegaEntry])
   await flush()
   return [...world.animals.values()].find(a=>a.species==='lynx'&&!a.dead)
  }
  await tick(now)
  return {world,flush,tick}
 }
 const start=Date.parse('2026-07-14T09:00:00+02:00'),hour=3600000
 const rooms=await Promise.all([open(start-180000),open(start-180000)])
 const first=await Promise.all(rooms.map(room=>room.tick(start)))
 assert.equal(first.filter(Boolean).length,1)
 const index=first.findIndex(Boolean),winner=rooms[index]
 const death=start+120000
 winner.world.hit(first[index],'head',25,death)
 await winner.flush()
 const after=await open(death+1000)
 assert.equal(await after.tick(death+hour-1),undefined)
 for(let i=1;i<=5;i++){
  const now=death+i*hour
  const cat=await after.tick(now)
  assert.ok(cat)
  after.world.hit(cat,'head',25,now)
  await after.flush()
 }
 const full=await open(death+6*hour)
 assert.equal(await full.tick(death+7*hour),undefined)
 assert.equal(full.world.lynxQuota.count,6)
 assert.ok(await full.tick(Date.parse('2026-07-15T00:00:00+02:00')))
 assert.equal(full.world.lynxQuota.count,1)
})
