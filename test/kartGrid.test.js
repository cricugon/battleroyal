import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {KartGrid,raceRewards} from '../server/kartGrid.js'
import {racePrizes,raceLaps} from '../shared/kartGrid.js'
import {gridKart,raceStep,raceTick,realign} from '../shared/kartStart.js'
import {tracks} from '../shared/kartDrive.js'
import {kartStats} from '../shared/kartParts.js'
import {kartPilot} from './helpers/kartPilot.js'

function setup(n,pay=async()=>{}){
 const grid=new KartGrid(pay)
 const enter=i=>{
  const id=String(i)
  if(grid.admission(id))return
  const actions={}
  const s={data:{user:{id,name:'Piloto '+id,kartDone:true,kartParts:{engine:'engine-'+i%2}}},
   on(event,fn){actions[event]=fn},
   send(event,payload){actions['race:'+event](payload)},
   emit(event,data){s[event]=data},
   disconnect(){grid.leave(s)}}
  s.volatile=s
  grid.enter(s,()=>true)
  return s
 }
 const players=Array.from({length:n},(_,i)=>enter(i))
 return {grid,players,enter}
}

test('Carrera de 2 a 8, un administrador, relevo y segunda parrilla independiente',()=>{
 assert.deepEqual(racePrizes(2),[20,10])
 assert.deepEqual(racePrizes(3),[30,20,10])
 assert.deepEqual(racePrizes(4),[40,30,20])
 assert.deepEqual(racePrizes(8),[80,70,60])
 const {grid,players:[a],enter}=setup(1)
 a.send('start')
 assert.equal(grid.races.size,0)
 const b=enter(1),c=enter(2)
 assert.equal(c['race:queue'].admin,'0')
 b.send('start')
 assert.equal(grid.races.size,0)
 a.disconnect()
 assert.equal(c['race:queue'].admin,'1')
 for(let i=3;i<9;i++)enter(i)
 assert.equal(enter(9),undefined)
 b.send('start')
 assert.ok(b.data.race)
 assert.equal(enter(9)['race:queue'].admin,'9')
 assert.equal(grid.races.size,1)
 assert.equal(grid.queue.size,1)
 b.send('ready')
 assert.equal(b['race:grid'],undefined)
 grid.tick(Date.now()+91000)
 assert.equal(grid.races.size,0)
 assert.ok(b.end)
})

test('Un piloto que sale durante la cuenta atrás cancela una carrera de dos sin premio',()=>{
 const {grid,players:[a,b]}=setup(2)
 a.send('start');a.send('ready');b.send('ready')
 a.disconnect()
 grid.tick(Date.now())
 assert.ok(b.end)
 assert.equal(grid.races.size,0)
})

test('El premio se fija al tomar la salida y el abandono no da puntos ni reduce el premio de otro',async()=>{
 const receipts=[]
 const {grid,players:[a,b,c]}=setup(3,async(id,data)=>receipts.push({id,...data}))
 a.send('start');a.send('ready');b.send('ready');c.send('ready')
 const race=a.data.race
 c.disconnect()
 assert.deepEqual(race.prizes,[20,10])
 assert.equal(race.participants,2)
 const d=a.data.driver,k=gridKart(d.slot)
 for(let i=0;i<raceTick(race.ends,race.start)&&race.finished===0;i+=12){
  const now=race.start+(i+12)*1000/60,packet=[i]
  for(let n=0;n<12;n++){
   const input=kartPilot(k,tracks.town,d.stats)
   packet.push(input)
   raceStep(k,d.stats,input)
  }
  race.controls(d,packet,now)
  grid.tick(now)
 }
 await grid.close()
 assert.equal(receipts.length,1)
 assert.equal(receipts[0].coins,20)
 assert.equal(receipts[0].participants,2)
 assert.ok(b['race:sync'])
 assert.equal(b.data.driver.k.lap,0)
})

test('Recolocar respeta distancia, vuelta, controles y reloj',()=>{
 const k=gridKart(7)
 assert.ok(k.progress<0)
 for(let i=0;i<380;i++)raceStep(k,{},kartPilot(k,tracks.town))
 const before={...k}
 raceStep(k,{},realign)
 assert.equal(k.next,before.next)
 assert.equal(k.lap,before.lap)
 assert.ok(k.elapsedMs>before.elapsedMs)
 assert.ok(Math.abs(k.progress-before.progress)<.001)
 assert.equal(k.speed,0)
})

test('Ocho pilotos recorren doce vueltas. Solo el podio recibe monedas, una vez y por orden de cruce',async()=>{
 const receipts=[]
 const {grid,players}=setup(8,async(id,data)=>receipts.push({id,...data}))
 players[0].send('start')
 for(const s of players)s.send('ready')
 const race=players[0].data.race
 assert.equal(raceLaps,12)
 const runners=players.map((s,i)=>{
  const {slot,players}=s['race:grid']
  const d=s.data.driver
  const k=gridKart(slot)
  const stats=kartStats(players[slot].equipped)
  assert.deepEqual(d.stats,stats)
  for(const forged of [[0,15],[0,65537],[800,15],{lap:12},[0,-2]])race.controls(d,forged,race.start-20)
  race.controls(d,[800,15],race.start+20)
  race.controls(d,[0,65537],race.start+20)
  assert.equal(d.inputs.size,0)
  return {d,k,stats,wait:i*120}
 })
 for(let t=0;t<raceTick(race.ends,race.start)&&race.finished<8;t+=6){
  const now=race.start+Math.round((t+6)*1000/60)
  for(const {d,k,stats,wait} of runners){
   if(k.lap>=12)continue
   const cmd=[t]
   for(let i=0;i<6&&k.lap<12;i++){
    const input=t<wait?0:kartPilot(k,tracks.town,stats)
    cmd.push(input)
    raceStep(k,stats,input)
   }
   race.controls(d,cmd,now)
   race.controls(d,[t,0],now)
  }
  grid.tick(now)
 }
 assert.equal(race.finished,8)
 grid.tick(race.ends+350)
 await grid.close()
 assert.equal(grid.races.size,0)
 assert.deepEqual(receipts.map(r=>r.coins),[80,70,60,0,0,0,0,0])
 assert.deepEqual(receipts.map(r=>r.position),[1,2,3,4,5,6,7,8])
 assert.equal(players[0]['race:result'].length,8)
 assert.equal(players[0]['race:result'][0].coins,80)
 for(const {k,d} of runners){
  assert.equal(d.k.lap,12)
  assert.equal(d.finished,Math.round(k.startMs))
 }
 assert.ok(receipts.every((r,i)=>!i||r.ms>=receipts[i-1].ms))
})

const uri=process.env.MONGO_TEST_URI
test('Saldo y recibo de una carrera se acreditan juntos una sola vez', {skip:!uri},async t=>{
 const client=await MongoClient.connect(uri)
 const db=client.db('race_'+randomUUID())
 t.after(async()=>{await db.dropDatabase();await client.close()})
 const users=db.collection('users'),_id=new ObjectId()
 await users.insertOne({_id,coins:12,kart:{equipped:{engine:'engine-2'}}})
 const pay=raceRewards(users),entry={race:randomUUID(),coins:30,position:1}
 await Promise.all([pay(String(_id),entry),pay(String(_id),entry)])
 const saved=await users.findOne({_id})
 assert.equal(saved.coins,42)
 assert.deepEqual(saved.kart.results,[entry])
 assert.equal(saved.kart.equipped.engine,'engine-2')
})
