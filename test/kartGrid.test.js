import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {KartGrid,raceRewards} from '../server/kartGrid.js'
import {racePrizes,raceLaps} from '../shared/kartGrid.js'
import {gridKart,raceStep,raceTick,realign} from '../shared/kartStart.js'
import {tracks} from '../shared/kartDrive.js'
import {kartStats} from '../shared/kartParts.js'
import {KartPrediction} from '../shared/kartPrediction.js'
import {kartPilot} from './helpers/kartPilot.js'

function setup(n,pay=async()=>{}){
 const grid=new KartGrid(pay)
 const enter=(i,raceTicket)=>{
  const id=String(i)
  if(grid.admission(id,raceTicket))return
  const actions={}
  const s={handshake:{auth:{raceTicket}},data:{user:{id,name:'Piloto '+id,kartDone:true,kartParts:{engine:'engine-'+i%2}}},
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
 assert.deepEqual(racePrizes(2),[200,100])
 assert.deepEqual(racePrizes(3),[300,200,100])
 assert.deepEqual(racePrizes(4),[400,300,200])
 assert.deepEqual(racePrizes(5),[500,400,300])
 assert.deepEqual(racePrizes(6),[600,500,400])
 assert.deepEqual(racePrizes(7),[700,600,500])
 assert.deepEqual(racePrizes(8),[800,700,600])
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
 assert.deepEqual(race.prizes,[200,100])
 assert.equal(race.participants,2)
 const d=a.data.driver,sim=new KartPrediction(a['race:grid'].players,d.slot)
 grid.leave(b,'client namespace disconnect',race.start+1)
 assert.ok(b.data.driver.left)
 sim.accept(race.frame(race.start+1))
 for(let t=0;t<raceTick(race.ends,race.start)&&race.finished===0;t+=6){
  const now=race.start+(t+6)*1000/60
  sim.drive(t+6,()=>kartPilot(sim.me.k,tracks.town,d.stats))
  race.controls(d,sim.packet(),now)
  grid.tick(now)
  sim.accept(a['race:frame'])
 }
 await grid.close()
 assert.equal(receipts.length,1)
 assert.equal(receipts[0].coins,200)
 assert.equal(receipts[0].participants,2)
 assert.equal(a['race:frame'].tick,race.tick)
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

test('Sin huecos también se corrige la deriva del navegador y se repiten solo los mandos pendientes',()=>{
 const {grid,players:[a,b]}=setup(2)
 a.send('start');a.send('ready');b.send('ready')
 const {start,players,slot}=a['race:grid'],race=a.data.race
 const sim=new KartPrediction(players,slot)
 const rival=sim.drivers[b.data.driver.slot].k
 const stale=race.frame(start)
 sim.drive(18,()=>15)
 race.controls(a.data.driver,sim.packet(),start+300)
 race.controls(b.data.driver,[0,...Array(18).fill(15)],start+300)
 grid.tick(start+300)
 assert.equal(race.tick,12)
 const expected=sim.view()
 sim.me.k.lap=8
 sim.me.k.x+=180
 rival.speed=0
 assert.equal(sim.view().lap,0,'la última vuelta predicha no decide la llegada')
 assert.ok(sim.accept(a['race:frame']))
 assert.deepEqual(sim.view(),expected)
 assert.ok(rival.speed>0)
 assert.deepEqual(sim.packet(),[12,15,15,15,15,15,15])
 assert.equal(sim.accept(stale),false)
 assert.equal(sim.confirmed,12)
 sim.drive(4000,()=>assert.fail('no inventar mandos al reactivar una pestaña'))
 assert.equal(sim.tick,18)
})

test('Intervalos · el último control común de cada pareja se conserva entre pasos y al reconectar',()=>{
 const {grid,players,enter}=setup(3)
 players[0].send('start')
 for(const s of players)s.send('ready')
 const race=players[0].data.race
 const [a,b,c]=race.drivers
 const gaps=()=>race.frame(race.start).rows.map(r=>r.intervalMs)
 assert.deepEqual(gaps(),[null,null,null])
 // Cada pareja usa su propio último paso compartido.
 a.splits=[300,4500,7400]
 b.splits=[900,5000]
 c.splits=[1575]
 a.k.progress=70
 b.k.progress=56
 c.k.progress=30
 assert.deepEqual(gaps(),[null,500,675])
 c.splits.push(5675)
 // Al adelantar, no presentar como ventaja el retraso del control anterior.
 c.k.progress=60
 assert.deepEqual(gaps(),[null,1175,null])
 a.k.progress=85
 c.k.progress=74
 b.k.progress=68
 c.splits.push(7750)
 b.splits.push(8025)
 assert.deepEqual(gaps(),[null,350,275])
 // El líder dobla a ambos. Se compara su primer paso, no el de la vuelta 2.
 a.splits.push(...Array.from({length:20},(_,i)=>10000+3000*i))
 a.k.lap=1
 a.k.progress=80
 assert.deepEqual(gaps(),[null,350,275])
 const socket=players.find(s=>s.data.driver===b)
 grid.leave(socket,'transport close',race.start+68000)
 const restored=enter(socket.data.user.id,socket.data.ticket)
 assert.deepEqual(restored['race:frame'].rows.map(r=>r.intervalMs),gaps())
 c.left=true
 assert.deepEqual(gaps(),[null,625,null])
})

test('El alcance empuja al rival en los dos navegadores y en la carrera oficial en el mismo paso',()=>{
 const {grid,players:[a,b]}=setup(2)
 a.send('start');a.send('ready');b.send('ready')
 const {start,players}=a['race:grid'],race=a.data.race
 const [rear,front]=race.drivers
 const p=tracks.town.points.find(point=>point.s>=118)
 for(const [driver,d] of [[rear,0],[front,1.9]]){
  Object.assign(driver.k,{x:p.x+d*p.dx,z:p.z+d*p.dz,yaw:p.yaw,speed:d?0:16,
   distance:p.s+d,progress:p.s+d,index:tracks.town.points.findLastIndex(q=>q.s<=p.s+d)})
  race.controls(driver,[0,0],start+120)
 }
 const clients=players.map((_,slot)=>{
  const sim=new KartPrediction(players,slot)
  sim.accept(race.frame(start))
  sim.drive(1,()=>0)
  return sim
 })
 grid.tick(start+120)
 assert.equal(race.tick,1)
 assert.ok(front.k.speed>4)
 assert.ok(rear.k.speed<12)
 for(const sim of clients)for(const d of race.drivers){
  assert.deepEqual(sim.drivers[d.slot].k,{...d.k,out:false})
 }
})

test('Un corte breve se cubre con el reenvío. Un piloto sin señal no detiene la carrera',()=>{
 const {grid,players:[a,b]}=setup(2)
 a.send('start');a.send('ready');b.send('ready')
 const {start,players,slot}=a['race:grid'],race=a.data.race
 const sim=new KartPrediction(players,slot)
 const d=a.data.driver
 race.controls(b.data.driver,[0,...Array(30).fill(0)],start+300)
 for(let i=3;i<=24;i+=3){
  sim.drive(i,()=>15)
  // Se pierden siete envíos consecutivos.
  if(i===24){
   race.controls(d,sim.packet(),start+400)
   race.controls(d,[0,0],start+400)
  }
  grid.tick(start+i*1000/60)
 }
 assert.equal(race.tick,18)
 assert.equal(d.gap,0)
 const k=gridKart(slot)
 for(let i=0;i<18;i++)raceStep(k,d.stats,15)
 assert.deepEqual(d.k,k)
 grid.tick(start+1500)
 assert.ok(race.tick>=60)
 assert.equal(d.k.gas,0)
 assert.equal(d.inputs.size,0)
 // Vuelve la señal con 250 ms de latencia por trayecto. El servidor
 // tiene que volver a escuchar el pedal aunque el primer envío ya caducó.
 for(let now=1550;now<=2250;now+=50){
  const end=raceTick(race.start+now-250,race.start)
  race.controls(d,[end-6,...Array(6).fill(15)],race.start+now)
  grid.tick(race.start+now)
 }
 assert.equal(d.k.gas,1)
 assert.equal(d.gap,0)
})

test('Una desconexión de transporte conserva el mismo kart solo para su piloto y durante quince segundos',()=>{
 const {grid,players:[a,b],enter}=setup(2)
 a.send('start');a.send('ready');b.send('ready')
 const {start,ticket}=a['race:grid'],{driver,race}=a.data
 assert.notEqual(ticket,b['race:grid'].ticket)
 grid.tick(start+1000)
 grid.leave(a,'transport close',start+1000)
 assert.equal(race.sockets.size,1)
 assert.equal(grid.paused.size,1)
 assert.equal(enter(2,ticket),undefined)
 assert.equal(enter(0,'otro'),undefined)
 grid.tick(start+2000)
 const restored=enter(0,ticket)
 assert.equal(restored.data.race,race)
 assert.equal(restored.data.driver,driver)
 assert.equal(restored['race:frame'].tick,race.tick)
 assert.equal(race.sockets.size,2)
 assert.equal(grid.queue.size,0)
 assert.equal(driver.left,false)
 grid.leave(restored,'ping timeout',start+2100)
 grid.tick(start+17100)
 assert.equal(grid.paused.size,0)
 assert.equal(driver.left,true)
 assert.equal(enter(0,ticket),undefined)
})

test('Ocho pilotos recorren ocho vueltas. Solo el podio recibe monedas, una vez y por orden de cruce',async()=>{
 const receipts=[]
 const {grid,players}=setup(8,async(id,data)=>receipts.push({id,...data}))
 players[0].send('start')
 for(const s of players)s.send('ready')
 const race=players[0].data.race
 assert.equal(raceLaps,8)
 const runners=players.map((s,i)=>{
  const {slot,players}=s['race:grid']
  const d=s.data.driver
  const sim=new KartPrediction(players,slot)
  const stats=kartStats(players[slot].equipped)
  assert.deepEqual(d.stats,stats)
  for(const forged of [[0,15],[0,65537],[800,15],{lap:12},[0,-2]])race.controls(d,forged,race.start-20)
  race.controls(d,[800,15],race.start+20)
  race.controls(d,[0,65537],race.start+20)
  assert.equal(d.inputs.size,0)
  return {d,sim,stats,wait:slot*120}
 })
 for(let t=0;t<raceTick(race.ends,race.start)&&race.finished<8;t+=6){
  const now=race.start+Math.round((t+6)*1000/60)
  for(const {d,sim,stats,wait} of runners){
   if(d.finished)continue
   sim.drive(t+6,()=>t<wait?0:kartPilot(sim.me.k,tracks.town,stats))
   race.controls(d,sim.packet(),now)
   race.controls(d,[t,0],now)
  }
  grid.tick(now)
  for(const {sim} of runners)sim.accept(players[0]['race:frame'])
 }
 assert.equal(race.finished,8)
 grid.tick(race.ends+350)
 await grid.close()
 assert.equal(grid.races.size,0)
 assert.deepEqual(receipts.map(r=>r.coins),[800,700,600,0,0,0,0,0])
 assert.deepEqual(receipts.map(r=>r.position),[1,2,3,4,5,6,7,8])
 assert.equal(players[0]['race:result'].length,8)
 assert.deepEqual(players[0]['race:result'].map(r=>r.coins),[800,700,600,0,0,0,0,0])
 for(const {sim,d} of runners){
  assert.equal(d.k.lap,8)
  assert.equal(sim.view().lap,8)
  assert.equal(d.finished,Math.round(sim.view().startMs))
  assert.equal(d.splits.length,1+raceLaps*tracks.town.gates.length)
  assert.equal(d.splits.at(-1),d.finished)
  for(let i=1;i<d.splits.length;i++)assert.ok(d.splits[i]>d.splits[i-1])
 }
 const rows=players[0]['race:frame'].rows
 assert.equal(rows[0].intervalMs,null)
 for(let i=1;i<rows.length;i++){
  assert.equal(rows[i].intervalMs,receipts[i].ms-receipts[i-1].ms)
  assert.ok(!('splits' in rows[i]))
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
 const pay=raceRewards(users),entry={race:randomUUID(),coins:racePrizes(3)[0],position:1}
 await Promise.all([pay(String(_id),entry),pay(String(_id),entry)])
 const saved=await users.findOne({_id})
 assert.equal(saved.coins,312)
 assert.deepEqual(saved.kart.results,[entry])
 assert.equal(saved.kart.equipped.engine,'engine-2')
})
