import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {MatchLog} from '../server/matchLog.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {RESPAWN,distance} from '../shared/catalog.js'
import {START,START_RADIUS,DUMP,INTRO_MS,OUTRO_MS,HALF,TOTAL,cells} from '../shared/mowing.js'

function room(options={},duel=false){
 const events=[]
 const m=new Match({now:100000,crowd:false,...options,
  emit:(event,value)=>events.push({event,value}),tell:(id,event,value)=>events.push({id,event,value})})
 const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
 const b=m.join({id:'b',name:'Bea'},'mobile',duel?'blue':undefined)
 const start=p=>{
  Object.assign(p,START,{shieldUntil:0})
  m.action(p,{type:'missionStart'})
 }
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const board=(p,c)=>{
  Object.assign(p,{x:c.x+1.26*Math.cos(c.yaw),z:c.z-1.26*Math.sin(c.yaw),y:c.y})
  m.action(p,{type:'enter',id:c.id})
 }
 return {m,a,b,start,tick,board,events}
}

test('El campo exige acercarse y confirmar. La reserva es exclusiva y la escena es invulnerable',()=>{
 const {m,a,b,start,tick,events}=room({echato:true})
 m.action(a,{type:'missionStart',...START})
 assert.equal(m.mowing.owner,undefined)
 Object.assign(a,START)
 tick()
 assert.equal(m.privateState(a).mission,undefined)
 a.weapons[0]={id:'pistol',mag:8}
 start(a)
 start(b)
 const me=m.privateState(a)
 assert.equal(me.mission.phase,'intro')
 assert.equal(me.cinematic,true)
 assert.equal(m.publicState(a).cinematic,true)
 assert.equal(m.publicState(a).mission,undefined)
 assert.equal(m.privateState(b).missionBusy,true)
 assert.equal(m.privateState(b).mission,undefined)
 Object.assign(m.echato,START,{x:START.x+9})
 assert.equal(m.echatoAI.canDetect(a),false)
 const input={yaw:0,pitch:0,right:1,forward:1,firing:true}
 m.input(a,input)
 m.action(a,{type:'fire',...input})
 m.action(a,{type:'missionCancel'})
 assert.equal(m.damage(a,b,'knife'),false)
 assert.equal(m.eliminate(a,b,'vehicle'),false)
 tick(INTRO_MS-1)
 assert.equal(m.mowing.owner,a)
 assert.equal(a.hp,100)
 assert.equal(a.weapons[0].mag,8)
 assert.equal(distance(a,START),0)
 assert.equal(m.cars.some(car=>car.mower),false)
 tick(1)
 assert.equal(m.privateState(a).mission.phase,'board')
 assert.equal(m.publicState(a).cinematic,undefined)
 const car=m.mowing.car
 assert.equal(car.id,me.mission.carId)
 assert.equal(car.owner,a.id)
 assert.deepEqual(events.find(e=>e.event==='parked').value,m.carState(car))
 assert.equal(m.echatoAI.canDetect(a),true)
})

test('Solo el participante puede saltar sus escenas y el salto no evita segar ni duplica el premio',async()=>{
 const payments=[]
 const {m,a,b,start,tick,board}=room({publicRewards:{
  async mowing(id,now,token,elapsed){
   payments.push({id,elapsed})
   return {coins:6,amount:6,day:1,reward:{coins:6,level:2,elapsed}}
  }
 }})
 const skip=p=>m.action(p,{type:'missionSkip'})
 const began=m.now
 start(a)
 skip(b)
 tick(4000)
 assert.ok(a.cinematic&&!m.mowing.car)
 skip(a)
 skip(a)
 tick()
 assert.equal(m.mowing.run.phase,'board')
 assert.ok(!a.cinematic)
 const car=m.mowing.car
 skip(a)
 tick()
 assert.equal(m.cars.filter(c=>c.mower).length,1)
 board(a,car)
 const mow=point=>{Object.assign(car,point,{speed:1});tick()}
 cells.slice(0,HALF).forEach(mow)
 skip(a)
 mow(cells[HALF])
 assert.equal(m.mowing.run.phase,'unload')
 assert.equal(m.mowing.run.count,HALF)
 Object.assign(car,DUMP)
 m.action(a,{type:'missionUnload'})
 cells.slice(HALF).forEach(mow)
 assert.equal(m.mowing.run.phase,'outro')
 skip(b)
 tick(1500)
 assert.ok(a.cinematic&&!m.cars.includes(car))
 assert.equal(payments.length,0)
 skip(a)
 skip(a)
 tick()
 const elapsed=m.now-began
 assert.ok(!m.mowing.owner&&!a.cinematic)
 skip(a)
 tick(OUTRO_MS)
 await m.publicCoins.flush()
 assert.deepEqual(payments,[{id:a.id,elapsed}])
})

test('Duelo por equipos no admite misiones ni vehículos de misión',()=>{
 const {m,a,b,start,tick}=room({},true)
 start(a)
 start(b)
 tick(INTRO_MS)
 assert.ok(!m.privateState(a).mission&&!m.privateState(b).missionBusy)
 assert.equal(m.cars.some(car=>car.mower),false)
})

test('El servidor cuenta las pasadas reales, exige descargar y solo confirma la recompensa tras la escena final',async()=>{
 const history=new MatchLog(()=>{}),calls=[]
 const {m,a,b,start,tick,board,events}=room({history,publicRewards:{
  async mowing(id,now,token,elapsed){
   calls.push({id,token})
   if(calls.length===1)throw new Error('Respuesta perdida después de guardar')
   return {coins:6,amount:0,day:1,reward:{coins:6,xp:80,runs:1,first:true,level:2,elapsed}}
  }
 }})
 history.join(a)
 const began=m.now
 start(a)
 tick(INTRO_MS)
 const car=m.mowing.car
 board(b,car)
 assert.equal(b.vehicle,null)
 Object.assign(b,m.spawns[0])
 board(a,car)
 assert.equal(a.vehicle,car)
 m.action(a,{type:'missionFinish',count:TOTAL})
 const mow=i=>{
  Object.assign(car,cells[i],{speed:1})
  tick()
 }
 mow(0)
 mow(0)
 assert.equal(m.privateState(a).mission.count,1)
 for(let i=1;i<HALF;i++)mow(i)
 assert.equal(m.privateState(a).mission.phase,'unload')
 assert.equal(m.publicState(a).fill,1)
 m.action(a,{type:'missionUnload',...DUMP})
 mow(HALF)
 assert.equal(m.privateState(a).mission.count,HALF)
 Object.assign(car,DUMP)
 m.action(b,{type:'missionUnload'})
 assert.equal(m.privateState(a).mission.phase,'unload')
 m.action(a,{type:'missionUnload'})
 assert.equal(m.publicState(a).fill,0)
 for(let i=HALF;i<TOTAL;i++)mow(i)
 assert.equal(m.privateState(a).mission.phase,'outro')
 assert.equal(m.cars.includes(car),false)
 assert.ok(events.some(e=>e.event==='parked'&&e.value.id===car.id&&e.value.removed))
 assert.equal(a.vehicle,null)
 assert.equal(m.damage(a,b,'knife'),false)
 tick(OUTRO_MS-1)
 assert.equal(calls.length,0)
 tick(1)
 const elapsed=m.now-began
 tick()
 await m.publicCoins.flush()
 assert.equal(calls.length,2)
 assert.deepEqual(calls[0],calls[1])
 assert.equal(a.wallet,6)
 assert.equal(a.level,2)
 assert.deepEqual(history.entries.get(a).row.publicCoins,{mission:6})
 assert.deepEqual(events.filter(e=>e.event==='missionResult'),[
  {id:a.id,event:'missionResult',value:{coins:6,xp:80,runs:1,first:true,level:2,elapsed}}
 ])
 assert.ok(!m.privateState(b).missionBusy&&!m.privateState(a).mission&&!a.cinematic)
 start(a)
 assert.equal(m.privateState(a).mission.phase,'intro')
})

test('Una baja permite coger la máquina dos minutos y reinicia al reaparecer sin solapar la anterior',()=>{
 const {m,a,b,start,tick,board}=room()
 start(a)
 tick(INTRO_MS)
 const old=m.mowing.car
 board(a,old)
 m.damage(a,b,'knife')
 assert.ok(a.dead&&!m.mowing.owner)
 assert.equal(old.owner,null)
 const deadline=m.now+120000
 tick(RESPAWN)
 assert.ok(!a.dead&&a.cinematic)
 assert.ok(distance(a,START)<=START_RADIUS)
 assert.equal(m.privateState(a).mission.count,0)
 tick(INTRO_MS)
 const fresh=m.mowing.car
 assert.notEqual(fresh.id,old.id)
 assert.ok(distance(fresh,old)>2.99)
 board(b,old)
 assert.equal(b.vehicle,old)
 tick(deadline-m.now-1)
 assert.ok(m.cars.includes(old))
 tick(1)
 assert.equal(b.vehicle,null)
 assert.ok(!m.cars.includes(old)&&m.cars.includes(fresh))
 m.action(a,{type:'missionCancel'})
 assert.ok(!m.mowing.owner&&!m.cars.includes(fresh))
})

test('Si otro acepta antes de la reaparición se respeta su turno y al desconectarse deja libre el campo',()=>{
 const {m,a,b,start,tick}=room()
 start(a)
 tick(INTRO_MS)
 m.damage(a,b,'knife')
 start(b)
 tick(RESPAWN)
 assert.ok(!a.dead&&!a.cinematic)
 assert.ok(m.privateState(a).missionBusy)
 assert.equal(m.mowing.owner,b)
 tick(INTRO_MS)
 const car=m.mowing.car
 m.disconnect(b)
 assert.ok(!m.mowing.owner&&!m.cars.includes(car))
 start(a)
 assert.equal(m.mowing.owner,a)
})

test('Destruir la máquina vacía reinicia sin cobrar y una explosión con conductor libera el turno',()=>{
 const {m,a,b,start,tick,board,events}=room()
 start(a)
 tick(INTRO_MS)
 const old=m.mowing.car
 m.harmCar(old,2000,b)
 tick()
 assert.ok(!m.cars.includes(old)&&!a.dead)
 assert.equal(m.privateState(a).mission.phase,'intro')
 tick(INTRO_MS)
 const car=m.mowing.car
 board(a,car)
 m.harmCar(car,2000,b)
 assert.ok(a.dead&&!m.mowing.owner&&car.destroyed)
 assert.equal(car.owner,null)
 for(let i=0;i<500;i++)tick()
 assert.ok(!car.destroyed&&m.cars.includes(car))
 assert.equal(events.some(e=>e.event==='missionResult'),false)
})

const uri=process.env.MONGO_TEST_URI
test('El abono persiste y comparte saldo, primera victoria y desbloqueos incluso con solicitudes concurrentes',{
 skip:!uri&&'Requiere MongoDB de prueba.',timeout:20000
},async t=>{
 const client=new MongoClient(uri),db=client.db('mowing_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,coins:3})
 const {mowing}=setupPublicRewards(db)
 const now=Date.now(),first=randomUUID()
 const grants=await Promise.all([mowing(id,now,first,220000),mowing(id,now,first,220000)])
 assert.deepEqual(grants.map(g=>g.amount).sort(),[0,6])
 assert.deepEqual(grants[0].reward,grants[1].reward)
 assert.deepEqual(grants[0].reward,{coins:6,first:true,xp:80,level:2,runs:1,best:220000,elapsed:220000})
 const repeat=await setupPublicRewards(db).mowing(id,now+180000,randomUUID(),180000)
 assert.deepEqual(repeat.reward,{coins:6,first:false,xp:0,level:2,runs:2,best:180000,elapsed:180000})
 assert.equal((await mowing(id,now,first,220000)).amount,0)
 const user=await users.findOne({_id})
 assert.equal(user.coins,15)
 assert.equal(user.xp,80)
 assert.deepEqual(user.ownedSkins,['pistol-clay'])
 assert.deepEqual(user.skinCounts,{'pistol-clay':1})
})
