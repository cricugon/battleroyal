import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupPanelStats} from '../server/panelStats.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {levelForXp} from '../shared/levels.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}

async function fixture(t){
 const mongo=new MongoClient(uri)
 const db=mongo.db('panelstats_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await mongo.close()}
 })
 const clients=new Map()
 return {...setupPanelStats(db,clients),clients,users:db.collection('users'),rewards:setupPublicRewards(db),
  history:db.collection('matchHistory'),solo:db.collection('soloActivity')}
}

test('El panel rechaza objetos y filtros inválidos antes de construir consultas',async()=>{
 const {list,detail}=setupPanelStats({collection:()=>({})})
 for(const params of [{page:'1.0'},{page:0},{page:['2']},{page:'9'.repeat(30)},{q:{$ne:''}},{q:'a'.repeat(99)},
  {dir:'ascending'},{sort:'__proto__'},{mode:'other'},{housing:'other'},{housing:['paid']},{housing:{$ne:'paid'}}]){
  await assert.rejects(list(params),{status:400})
 }
 await assert.rejects(detail(new ObjectId().toHexString(),{housing:'paid'}),{status:400})
 await assert.rejects(detail(new ObjectId().toHexString(),{mode:'online'}),{status:400})
 assert.equal(await detail({$ne:null}),null)
 assert.equal(await detail('inválido'),null)
})

test('Panel · la lección de gallinas se cierra sin borrar los tiempos registrados antes del cambio',integration,async t=>{
 const {users,detail}=await fixture(t)
 const _id=new ObjectId(),userId=String(_id),at=Date.now()-1e5
 await users.insertOne({_id,name:'Alba',createdAt:new Date(at),vegaPlots:['V01'],missions:{wood:{runs:1}}})
 const lesson=async()=>(await detail(userId)).missions.public.hens
 assert.equal((await lesson()).eligible,true)
 await users.updateOne({_id},{$set:{'missions.hens':{runs:2,best:45000,bestAt:at}}})
 const stats=await lesson()
 assert.equal(stats.eligible,false)
 assert.equal(stats.runs,2)
 assert.equal(stats.best,45000)
})

test('Panel · Por el surco respeta el acceso a la Vega y separa los tiempos de cada modo',integration,async t=>{
 const {users,detail,solo}=await fixture(t)
 const _id=new ObjectId(),userId=String(_id),at=Date.now()-1e5
 await users.insertOne({_id,name:'Alba',createdAt:new Date(at)})
 const missions=async()=>(await detail(userId)).missions
 assert.equal((await missions()).public.nava.eligible,false)
 await users.updateOne({_id},{$set:{vegaVisited:true}})
 assert.equal((await missions()).public.nava.eligible,true)
 await users.updateOne({_id},{$set:{'missions.nava':{runs:2,best:45000,bestAt:at}}})
 await solo.insertOne({userId,status:'finished',startedAt:at,endedAt:at+62000,durationMs:62000,
  missions:[{kind:'nava',at:at+62000,elapsed:62000}]})
 const stats=await missions()
 assert.equal(stats.public.nava.runs,2)
 assert.equal(stats.public.nava.best,45000)
 assert.equal(stats.solo.nava.runs,1)
 assert.equal(stats.solo.nava.best,62000)
 assert.equal(stats.solo.nava.recent[0].coins,0)
})

test('Panel · todas las cuentas, búsqueda, filtros de presencia y estadísticas sin secretos',integration,async t=>{
 const {list,detail,clients,users,history,solo}=await fixture(t)
 const now=Date.now(),then=now-86400000
 const a=new ObjectId(),b=new ObjectId(),c=new ObjectId(),d=new ObjectId()
 const userId=a.toHexString(),secret=randomUUID()
 await users.insertMany([
  {_id:a,name:'José',createdAt:new Date(then),lastSeenAt:then+1000,coins:21,xp:180,kills:19,deaths:15,salt:secret,key:secret,
   publicDaily:{day:3},shopVersion:2,ownedSkins:['pistol-gold'],lastPurchase:{orderId:secret},
   missions:{mowing:{runs:2,best:70000,receipts:[{token:secret,at:then+230000,reward:{elapsed:70000,xp:80,coins:6}}]},
    housing:{runs:1,best:39000,bestAt:then+39000,receipts:[{token:secret,at:then+39000,
     reward:{elapsed:39000,paid:true,flat:'bajo B',coins:-100,xp:80}}]}},
   housingReservation:{at:then+39000,flat:'bajo B',token:secret}},
  {_id:b,name:'Inés',createdAt:new Date(then-10000)},
  {_id:c,name:'Clara',createdAt:new Date(then+300000),lastSeenAt:now-50},
  {_id:d,name:'Mario',createdAt:new Date(then+93000)}
 ])
 await history.insertMany([
  {userId,id:secret,mode:'public',status:'finished',startedAt:then,endedAt:then+420000,durationMs:420000,
   kills:4,deaths:2,bestStreak:2,weaponKills:{pistol:3,knife:1},events:[{name:secret}],publicCoins:{daily:1,kill:3,mission:6}},
  {userId,mode:'duel',status:'finished',startedAt:then+500000,durationMs:600000,outcome:'win',team:'blue',rank:1,
   blue:12,red:6,kills:5,deaths:1,bestStreak:4,weaponKills:{pistol:3,shotgun:2},playerCount:4,
   ranking:[{name:secret,self:false,awards:{medals:['kills']}}],
   reward:{token:secret,coins:7,xp:{earned:100},skinId:'pistol-gold',awards:{medals:['kills','ratio']}}},
  {userId,mode:'duel',status:'abandoned',startedAt:then+1200000,durationMs:90000,
   ranking:[{name:secret,self:true,awards:{medals:['survivor']}}]},
  {userId:d.toHexString(),mode:'public',status:'active',startedAt:then+900000,durationMs:10000}
 ])
 await solo.insertMany([
  {userId,mode:'solo',status:'paused',startedAt:then+1900000,lastAt:then+2400000,durationMs:270000,
   missions:[{kind:'mowing',elapsed:50000,at:then+2000000},{kind:'forage',elapsed:140000,at:then+2300000}]},
  {userId:b.toHexString(),mode:'solo',status:'active',startedAt:now-5000,lastAt:now-1000,durationMs:4000,token:secret},
  {userId:d.toHexString(),mode:'solo',status:'active',startedAt:then,lastAt:then+4000,durationMs:4000},
  {userId:new ObjectId().toHexString(),mode:'solo',status:'active',startedAt:now,lastAt:now,durationMs:12000}
 ])
 clients.set(userId,{data:{device:'mobile',room:{id:secret},ticket:secret}})
 clients.set(c.toHexString(),{data:{device:'pc'}})
 const overview=await list()
 assert.ok(!JSON.stringify(overview).includes(secret))
 assert.equal(overview.players[0].name,'Clara')
 assert.equal(overview.players[0].online,'queue')
 assert.equal(overview.players[0].matches,0)
 assert.equal(overview.players[0].estimated,false)
 assert.deepEqual(overview.summary,{
  players:4,online:3,matches:7,durationMs:1398000,missions:5,housing:{paid:1,declined:0,pending:3},
  modes:{public:{matches:2,durationMs:430000},duel:{matches:2,durationMs:690000},solo:{matches:3,durationMs:278000}}
 })
 const filtered=await list({q:'  jOSe ',mode:'online'})
 assert.deepEqual(filtered.summary,overview.summary)
 assert.equal(filtered.total,1)
 const [row]=filtered.players
 assert.equal(row.housingStatus,'paid')
 assert.deepEqual(row.housingReservation,{at:then+39000,flat:'bajo B'})
 assert.equal(row.online,'duel')
 assert.equal(row.createdAt,then)
 assert.equal(row.estimated,false)
 assert.equal(row.lastSeenAt,then+2400000)
 assert.equal(row.durationMs,1380000)
 assert.equal(row.modes.duel.wins,1)
 assert.equal(row.modes.duel.abandoned,1)
 assert.equal(row.modes.solo.missions,2)
 assert.equal(row.modes.public.missions,3)
 assert.equal(row.kills,19)
 assert.equal(row.level,levelForXp(180))
 assert.equal((await list({mode:'solo'})).total,3)
 assert.equal((await list({mode:'public'})).total,2)
 assert.equal((await list({q:'.*'})).total,0)
 assert.equal((await list({q:'ines'})).players[0].online,'solo')
 const legacy=(await list({q:'mario'})).players[0]
 assert.equal(legacy.online,null)
 assert.equal(legacy.estimated,true)
 assert.equal(legacy.lastSeenAt,then+910000)
 const result=await detail(userId)
 assert.ok(!JSON.stringify(result).includes(secret))
 assert.deepEqual(result.player,{...row,medals:3,dailyStreak:3,skins:1,boxesBought:2,device:'mobile',
  housingReservation:{at:then+39000,flat:'bajo B'}})
 assert.deepEqual(result.medals,{ratio:1,kills:1,survivor:1,streak:0})
 assert.deepEqual(result.weapons,[{id:'pistol',kills:6},{id:'shotgun',kills:2},{id:'knife',kills:1}])
 assert.equal(result.missions.public.mowing.bestAt,then+230000)
 assert.equal(result.missions.public.housing.recent[0].flat,'bajo B')
 assert.equal(result.missions.solo.forage.best,140000)
 assert.equal(result.missions.solo.mowing.recent[0].coins,0)
 assert.equal(result.total,4)
 assert.equal(result.week.length,7)
 assert.equal(result.week.reduce((n,day)=>n+day.matches,0),4)
 assert.equal(result.week.reduce((n,day)=>n+day.durationMs,0),row.durationMs)
 assert.deepEqual(result.matches.map(m=>m.mode),['solo','duel','duel','public'])
 assert.deepEqual(result.matches[2].reward,{coins:7,xp:100,medals:['kills','ratio'],skinId:'pistol-gold'})
 assert.equal(result.matches[3].reward.coins,10)
 assert.equal((await detail(userId,{mode:'duel'})).total,2)
 assert.deepEqual((await detail(d.toHexString())).matches.map(m=>m.status),['interrupted','interrupted'])
 assert.equal((await detail(c.toHexString())).total,0)
 assert.equal(await detail(new ObjectId().toHexString()),null)
})

test('Panel · pagos al Inversor Misterioso, rechazos y jugadores sin decisión',integration,async t=>{
 const {list,detail,users,clients,rewards}=await fixture(t)
 const now=Date.now(),token=randomUUID(),id=new ObjectId().toHexString()
 await users.insertMany([
  {_id:new ObjectId(id),name:'José',coins:100},
  {name:'Ana',housingReservation:{flat:'primero A',at:now-600000,token}},
  {name:'Josefa'}
 ])
 clients.set(id,{data:{room:{}}})
 await rewards.housing(id,now-120000,randomUUID(),55000,'bajo A',false)
 await rewards.housing(id,now-60000,randomUUID(),50000,'bajo B',false)
 const totals={paid:1,declined:1,pending:1}
 for(const [housing,names] of Object.entries({
  all:['Ana','José','Josefa'],paid:['Ana'],unpaid:['José','Josefa'],declined:['José'],pending:['Josefa']
 })){
  const result=await list({housing,sort:'name',dir:'asc'})
  assert.deepEqual(result.players.map(p=>p.name),names)
  assert.equal(result.total,names.length)
  assert.deepEqual(result.summary.housing,totals)
  assert.ok(!JSON.stringify(result).includes(token))
 }
 const combined=await list({housing:'unpaid',q:'jose',mode:'online'})
 assert.deepEqual(combined.players.map(p=>p.id),[id])
 assert.equal(combined.players[0].housingStatus,'declined')
 assert.equal((await detail(id)).player.housingReservation,null)
 const [pending]=(await list({housing:'pending'})).players
 assert.equal(pending.housingStatus,'pending')
 assert.equal((await detail(pending.id)).player.housingStatus,'pending')

 // Una reserva posterior sustituye los rechazos en el recuento, sin borrarlos del historial.
 await rewards.housing(id,now,token,40000,'tercero B',true)
 const updated=await list({housing:'paid',q:'José'})
 assert.deepEqual(updated.summary.housing,{paid:2,declined:0,pending:1})
 assert.deepEqual(updated.players.map(p=>p.id),[id])
 assert.equal((await list({housing:'unpaid'})).total,1)
 const report=await detail(id)
 assert.equal(report.player.housingStatus,'paid')
 assert.deepEqual(report.player.housingReservation,{at:now,flat:'tercero B'})
 assert.deepEqual(report.missions.public.housing.recent.map(r=>r.paid),[true,false,false])
 assert.ok(!JSON.stringify([updated,report]).includes(token))
})

test('Panel · páginas estables, marcas empatadas y últimas 32 misiones independientes del historial',integration,async t=>{
 const {list,detail,users,solo}=await fixture(t)
 const accounts=Array.from({length:27},(_,i)=>({_id:new ObjectId(),name:'Jugador'+(27-i)}))
 await users.insertMany(accounts)
 const userId=accounts[0]._id.toHexString()
 await solo.insertMany(Array.from({length:33},(_,i)=>({
  userId,mode:'solo',startedAt:i*100000,lastAt:i*100000+80000,durationMs:80000,status:'finished',
  missions:[{kind:'mowing',elapsed:71000,at:i*100000+76000}]
 })))
 const end=await list({sort:'name',dir:'asc',page:'2'})
 assert.equal(end.total,27)
 assert.deepEqual(end.players.map(p=>p.name),['Jugador26','Jugador27'])
 assert.equal((await list({sort:'missions'})).players[0].name,'Jugador27')
 const result=await detail(userId,{mode:'solo',page:'4'})
 assert.equal(result.total,33)
 assert.ok(result.week.every(day=>day.matches===0&&day.durationMs===0))
 assert.deepEqual(result.matches.map(m=>m.startedAt),[200000,100000,0])
 const {mowing}=result.missions.solo
 assert.equal(mowing.runs,33)
 assert.equal(mowing.bestAt,76000)
 assert.equal(mowing.recent.length,32)
 assert.equal(mowing.recent[0].at,3276000)
 assert.equal(mowing.recent.at(-1).at,176000)
})
