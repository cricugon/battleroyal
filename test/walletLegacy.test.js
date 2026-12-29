import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {legacyEntries,extraLegacyEntries} from '../server/walletLegacy.js'
import {missionLabel,raceLabel,walletText} from '../server/wallet.js'
import {shopLabel,barLabel} from '../server/walletLabels.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
async function setup(t,account={}){
 const client=new MongoClient(uri)
 const db=client.db('wallet_legacy_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 const users=db.collection('users'),history=db.collection('matchHistory'),pots=db.collection('boardPots')
 const _id=new ObjectId(),id=String(_id),other=String(new ObjectId())
 await users.insertOne({_id,...account})
 return {db,users,history,pots,id,other,read:(before=1000)=>legacyEntries(db,id,before)}
}

test('Extracto antiguo · conserva el importe pagado, el corte estricto y las compras simultáneas',integration,async t=>{
 const purchase={token:'uno',shop:'super',id:'pistol-mag',delta:-12,at:101}
 const sale={token:'dos',shop:'hunter',id:'hunt-125-whole',sell:true,delta:75,coto:{fee:25},at:102}
 const drink={token:'tres',item:'coffee',quantity:3,price:3,at:103}
 const race={race:'carrera',position:2,coins:7,at:105}
 const {db,id,other,users,read}=await setup(t,{
  coins:314,storeReceipts:[purchase,sale,purchase,{...purchase,token:'cuatro'},
   {...purchase,token:'corte',at:1000},{...purchase,token:'futuro',at:1299}],
  barReceipts:[drink,drink],fiestaFines:[{token:'feria',at:104}],
  kart:{results:[race,race,{race:'otra',at:108,coins:0}]},
  vegaReturn:{pending:false,plot:'V04',price:135,at:106},
  missions:{housing:{receipts:[{token:'casa',reward:{coins:-300,paid:true},at:107}]}}
 })
 const prior=await users.findOne({_id:new ObjectId(id)})
 const entries=await read()
 assert.deepEqual(entries,[
  {at:101,amount:-12,label:shopLabel(purchase)},
  {at:101,amount:-12,label:shopLabel(purchase)},
  {at:102,amount:75,label:shopLabel(sale)},
  {at:103,amount:-3,label:barLabel(drink)},
  {at:104,amount:-10,label:walletText.fine},
  {at:105,amount:7,label:raceLabel(race)},
  {at:106,amount:135,label:'Vega · Devolución de huerta V04'},
  {at:107,amount:-300,label:missionLabel('housing')}
 ])
 assert.deepEqual(await read(),entries)
 assert.deepEqual(await users.findOne({_id:new ObjectId(id)}),prior)
 assert.deepEqual(await legacyEntries(db,other,1000),[])
})

test('Extracto antiguo · los recibos de la visita se descuentan solo de su propia categoría',integration,async t=>{
 const victim=new ObjectId(),kill={at:119,victim},secret={at:125,token:'tesoro'}
 const mission={at:120,token:'siega',reward:{coins:6}}
 const {history,id,other,read}=await setup(t,{
  publicKills:[kill,kill,{at:119,victim:new ObjectId()}],publicSecrets:[secret,secret],
  publicEchato:[{at:122,token:'echato'}],
  missions:{mowing:{receipts:[mission,mission]},sphinx:{receipts:[{at:129,reward:{coins:-80}}]}}
 })
 const visit={id:'a',mode:'public',userId:id,status:'finished',startedAt:110,endedAt:180,
  publicCoins:{daily:2,kill:3,secret:1,echato:1,mission:16}}
 await history.insertMany([
  {...visit},{...visit},{...visit,id:'b',startedAt:181,endedAt:190,publicCoins:{mission:6,secret:2}},
  {...visit,userId:other,id:'c'},{...visit,id:'d',endedAt:1000},
  {...visit,id:'e',status:'active',endedAt:null},
  {...visit,id:'f',startedAt:210,endedAt:220,publicCoins:{kill:0,mission:0}}
 ])
 const entries=await read()
 assert.deepEqual(entries.map(({at,amount})=>[at,amount]),[
  [119,1],[119,1],[120,6],[122,1],[125,1],[129,-80],
  [180,2],[180,1],[180,10],[190,2],[190,6]
 ])
 assert.equal(entries[2].label,missionLabel('mowing'))
 assert.equal(entries[5].label,missionLabel('sphinx'))
 assert.ok(entries.slice(6).every(r=>r.label.includes('Agrupado al cierre')))
 assert.deepEqual(await read(180),entries.slice(0,6))
})

test('Extracto antiguo · solo figura el premio entregado en el duelo y se ignoran los datos sin fecha',integration,async t=>{
 const {history,id,other,read}=await setup(t,{
  coins:2000,cotoIncome:400,publicDaily:{date:20500,day:7},
  lastBox:{reward:{coins:17}},lastPurchase:{reward:{tier:1}},
  birdReceipts:[{kind:'sell',token:'ave',coins:150}],
  vegaReturn:{pending:true,price:500,at:100},
  storeReceipts:[{delta:14},{at:47,delta:3.5},{at:49,delta:'2'},null],
  barReceipts:[{price:2,at:null},{price:-1,at:56}],
  missions:{mowing:{bestAt:112,receipts:[{at:33,reward:{coins:0}}]}}
 })
 const duel={userId:id,mode:'duel',status:'finished',startedAt:50,endedAt:400,
  reward:{coins:17,collected:12,awards:{total:5}}}
 await history.insertMany([
  {...duel,id:'paid'},{...duel,id:'locked',rewardsBlocked:true},
  {...duel,id:'other',userId:other},{...duel,id:'empty',reward:{collected:12}},
  {...duel,id:'late',endedAt:1000},{...duel,id:'solo',mode:'solo'}
 ])
 assert.deepEqual(await read(),[{at:400,amount:17,label:walletText.duel}])
})

test('Extracto antiguo · la mesa acredita la apuesta, el bote y el orden del reparto tras la expulsión',integration,async t=>{
 const {id,other,pots,read}=await setup(t)
 const third=String(new ObjectId())
 const row={players:[id,other,third],state:'closed',winner:id,stake:5,createdAt:new Date(100),settledAt:new Date(200)}
 const split={...row,winner:null,expulsion:{offender:other,recipients:[id,third]},
  createdAt:new Date(300),settledAt:new Date(400)}
 await pots.insertMany([
  {...row},split,{...row,players:[other,third],winner:third},
  {...row,winner:third,createdAt:new Date(450),settledAt:new Date(470)},
  {...row,winner:null},{...row,error:'Mesa cancelada'},{...row,state:'closing'},
  {...row,settledAt:new Date(1000)},{...row,settledAt:null},{...row,createdAt:null}
 ])
 assert.deepEqual(await read(),[
  {at:100,label:'Bar Nuevo · Apuesta',amount:-5},{at:200,label:'Bar Nuevo · Bote',amount:15},
  {at:300,label:'Bar Nuevo · Apuesta',amount:-5},{at:400,label:'Bar Nuevo · Reparto del bote',amount:8},
  {at:450,label:'Bar Nuevo · Apuesta',amount:-5}
 ])
})

test('Extracto ampliado · públicas interrumpidas con recibos simultáneos, caducados y posteriores al control',integration,async t=>{
 const kill={at:119,victim:new ObjectId()},mission={at:120,token:'siega',reward:{coins:6}}
 const {db,id,other,history,users,read}=await setup(t,{
  publicKills:[kill,kill,{at:119,victim:new ObjectId()}],
  publicEchato:[{at:102,token:'a'}],publicSecrets:[{at:154,token:'b'},{at:200,token:'c'}],
  missions:{mowing:{receipts:[mission,mission]}}
 })
 const before=500000
 const visit={userId:id,mode:'public',status:'active',id:'a',startedAt:100,endedAt:null,durationMs:40,
  publicCoins:{daily:2,kill:3,echato:1,secret:2,mission:16}}
 await history.insertMany([
  {...visit},{...visit},{...visit,userId:other},{...visit,id:'solo',mode:'solo'},
  {...visit,id:'b',startedAt:200,publicCoins:{secret:3,kill:1}},
  {...visit,id:'c',startedAt:300,endedAt:340,status:'finished',publicCoins:{mission:3}}
 ])
 const old=await read(before)
 assert.equal(old.length,7)
 // Solo una de las dos bajas sigue en la cuenta. Echato ha caducado por
 // completo y el nuevo recibo de la segunda visita no figuraba en el lote.
 await users.updateOne({},{$set:{publicKills:[kill,{at:208,victim:new ObjectId()}]},$unset:{publicEchato:1}})
 const extra=await extraLegacyEntries(db,id,before,old)
 const suffix=' · Agrupado al último control'
 assert.deepEqual(extra,[
  {at:140,label:walletText.daily+suffix,amount:2},
  {at:140,label:walletText.kill+suffix,amount:1},
  {at:140,label:walletText.secret+suffix,amount:1},
  {at:140,label:'Premios de misión'+suffix,amount:10},
  {at:240,label:walletText.secret+suffix,amount:2}
 ])
 assert.deepEqual(await extraLegacyEntries(db,id,before,[...old,...extra]),[])
 assert.deepEqual(await extraLegacyEntries(db,other,before,[]),[])
})

test('Extracto ampliado · solo procede un total confirmado de una visita inequívoca ya interrumpida al corte',integration,async t=>{
 const {db,id,history}=await setup(t)
 const row={userId:id,mode:'public',status:'active',endedAt:null,durationMs:50,publicCoins:{daily:1}}
 await history.insertMany([
  {...row,id:'solape1',startedAt:100},{...row,id:'solape2',startedAt:120},
  {...row,id:'sinFecha',startedAt:200,durationMs:null},{...row,id:'negativa',startedAt:300,durationMs:-5},
  {...row,id:'sinInicio',startedAt:0},{...row,id:'incoherente',startedAt:400,endedAt:450},
  {...row,id:'fin',startedAt:500,status:'interrupted',endedAt:550},
  {...row,id:'sinTotal',startedAt:600,publicCoins:{daily:1.5,kill:'2',mission:-6}},
  {...row,id:'unica',startedAt:700,durationMs:0},
  {...row,id:'reciente',startedAt:950},{...row,id:'enCorte',startedAt:120950},
  {...row,id:'futura',startedAt:121001}
 ])
 const label=walletText.daily+' · Agrupado al último control'
 assert.deepEqual(await extraLegacyEntries(db,id,121000,[]),[{at:700,label,amount:1}])
 assert.deepEqual(await extraLegacyEntries(db,id,121001,[]),[{at:700,label,amount:1},{at:1000,label,amount:1}])
})

test('Extracto ampliado · la reserva pública solo suple un recibo perdido si consta la operación completa',integration,async t=>{
 const housingReservation={mode:'public',at:201,token:'reserva',flat:'primero A'}
 const receipt={at:201,token:'reserva',reward:{paid:true,coins:-100}}
 const {db,id,users,read}=await setup(t,{housingReservation,missions:{housing:{receipts:[receipt]}}})
 const extra=(old=[],before=1000)=>extraLegacyEntries(db,id,before,old)
 const old=await read()
 assert.deepEqual(await extra(),[])
 await users.updateOne({},{$unset:{missions:1}})
 assert.deepEqual(await extra(old),[])
 assert.deepEqual(await extra([],201),[])
 assert.deepEqual(await extra(),[{at:201,label:missionLabel('housing'),amount:-100}])
 for(const change of [{at:null},{mode:'solo'},{token:''},{flat:'desconocido'}]){
  await users.updateOne({},{$set:{housingReservation:{...housingReservation,...change}}})
  assert.deepEqual(await extra(),[])
 }
})
