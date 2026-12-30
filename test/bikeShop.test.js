import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupBikeShop} from '../server/bikeShop.js'
import {bikeColors,bikeParts,bikeShopSpot,bikeStats} from '../shared/vespino.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const mount=(item='carb',rev=0)=>({action:'install',item,rev})

test('Vespino · ver o saltar la presentación protege al jugador y lo deja a pie junto al taller',()=>{
 for(const exit of ['skip','end','sold','disconnect']){
  const m=new Match({now:100000,crowd:false})
  const p=m.join({id:'c'.repeat(24),name:'Carlos',hasVespino:true,vegaOwned:['V01']})
  Object.assign(p,bikeShopSpot,{shieldUntil:0,immunityUntil:0})
  m.showBikeIntro(p)
  assert.ok(m.publicState(p).cinematic)
  assert.ok(!m.publicState(p).hasVespino)
  assert.equal(m.privateState(p).mission.kind,'bikeIntro')
  assert.equal(m.privateState(p).hasVespino,true)
  assert.equal(m.eliminate(p,null,'fall'),false)
  if(exit==='skip')m.action(p,{type:'missionSkip'})
  if(exit==='end')m.step(.025,m.now+100000)
  if(exit==='sold'){p.vegaOwned=[];m.step(.025,m.now+25)}
  if(exit==='disconnect')m.disconnect(p,'transport close')
  assert.ok(!p.cinematic&&!p.bikeIntro&&!p.dead&&!p.vehicle)
  assert.equal(p.x,bikeShopSpot.x)
  assert.equal(p.z,bikeShopSpot.z)
 }
})

async function setup(t,seen=true){
 const client=new MongoClient(uri),db=client.db('bike_shop_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),id=String(_id),events=[]
 await users.insertOne({_id,coins:1000,vegaPlots:['V01'],vespino:'blue',bikeIntroSeen:seen})
 const p={id,connected:true,vegaOwned:['V01'],hasVespino:true,...bikeShopSpot}
 const {players,publicCoins}=new Match({now:Date.now(),crowd:false,publicRewards:{}})
 players.set(id,p)
 const m={players,publicCoins,cars:[],missionFor(){},carState:car=>({...car}),
  emit:(type,car)=>events.push({type,car}),
  showBikeIntro(who){assert.equal(who,p);events.push({type:'intro'});p.cinematic=true}}
 const {shop,pickup}=setupBikeShop(users,m)
 const request=(order={})=>shop(p,order)
 const read=()=>users.findOne({_id}),write=change=>users.updateOne({_id},change)
 return {m,p,events,users,request,read,write,getBike:()=>pickup(id)}
}

test('Vespino · Cristóbal exige las dos propiedades y solo se presenta una vez',integration,async t=>{
 const {m,p,events,request,read,write}=await setup(t,false)
 for(const state of [{team:'red'},{bot:true},{dead:true},{vehicle:{}},{jump:1},{cinematic:true},
  {x:p.x+4},{hasVespino:false},{vegaOwned:[]},{connected:false}]){
  const saved={...p}
  Object.assign(p,state)
  assert.ok((await request()).error)
  for(const key in state)p[key]=saved[key]
 }
 m.missionFor=()=>true
 assert.ok((await request()).error)
 m.missionFor=()=>null
 await write({$unset:{vespino:1}})
 assert.ok((await request()).error)
 await write({$set:{vespino:'blue',vegaPlots:[]}})
 assert.ok((await request()).error)
 await write({$set:{vegaPlots:['V01']}})
 assert.ok((await request(mount())).error)
 assert.equal((await read()).bikeIntroSeen,false)
 assert.deepEqual(await request(),{intro:true})
 assert.ok((await request(mount())).error)
 p.cinematic=false
 const info=await request()
 assert.deepEqual(info.garage,{rev:0,color:'blue',colors:['blue'],parts:[],installed:[]})
 assert.equal(info.coins,1000)
 assert.equal((await read()).bikeIntroSeen,true)
 assert.deepEqual(events,[{type:'intro'}])
})

test('Vespino · si el jugador se marcha durante la consulta, conserva el primer diálogo',integration,async t=>{
 const {p,users,events,request,read}=await setup(t,false)
 const commit=users.findOneAndUpdate.bind(users)
 users.findOneAndUpdate=async(...args)=>{
  users.findOneAndUpdate=commit
  const result=await commit(...args)
  p.x+=10
  return result
 }
 assert.ok((await request()).error)
 assert.ok(!(await read()).bikeIntroSeen)
 assert.equal(events.length,0)
 Object.assign(p,bikeShopSpot)
 assert.deepEqual(await request(),{intro:true})
})

test('Vespino · compra y desmontaje, repintado y recuperación con la misma carga y las mismas piezas',integration,async t=>{
 const {m,p,events,request,read,write,getBike}=await setup(t)
 const bike={owner:p.id,vespino:'blue',x:20,z:15,cargo:{id:'ciervo'}}
 const other={owner:'otro',vespino:'red'}
 m.cars.push(other,bike)
 const orders=[mount(),mount('variator',1),{action:'paint',item:'mint',rev:2},
  {action:'remove',item:'carb',rev:3},mount('carb',4),{action:'paint',item:'blue',rev:5},{action:'paint',item:'mint',rev:6}]
 const paid=[-bikeParts.carb.price,-bikeParts.variator.price,-bikeColors.mint.price]
 for(const [rev,q] of orders.entries()){
  const r=await request({...q,amount:0,coins:1e6,price:0,owner:'otro',installed:['plug']})
  assert.equal(r.amount,paid[rev]??0)
  assert.equal(r.garage.rev,rev+1)
  assert.equal(bike.vespino,r.garage.color)
  assert.deepEqual(bike.bikeParts,r.garage.installed)
  assert.deepEqual(events.at(-1),{type:'parked',car:bike})
 }
 assert.equal(events.length,orders.length)
 assert.equal(bikeStats(bike.bikeParts).speed,90)
 assert.equal(bike.cargo.id,'ciervo')
 assert.deepEqual([bike.x,bike.z],[20,15])
 assert.deepEqual(other,{owner:'otro',vespino:'red'})
 const row=await read()
 assert.deepEqual(row.walletPending.map(e=>e.amount),paid)
 assert.equal(row.coins,1000+paid.reduce((s,n)=>s+n,0))
 assert.equal(p.wallet,row.coins)
 await write({$unset:{vegaPlots:1}})
 assert.ok((await request(mount('plug',7))).error)
 assert.deepEqual(await getBike(),{vespino:'mint',bikeParts:['carb','variator']})
})

test('Vespino · no hay cargos por solicitudes inválidas, simultáneas o sin saldo',integration,async t=>{
 const {request,read,write}=await setup(t)
 for(const item of ['constructor','__proto__','red','',null,['carb'],{id:'plug'}])assert.ok((await request(mount(item))).error)
 assert.ok((await request({action:'remove',item:'carb',rev:0})).error)
 assert.ok((await request({action:'paint',item:'mint'})).error)
 assert.ok((await request(mount('seat',1))).error)
 await write({$set:{coins:bikeParts.carb.price-1}})
 assert.ok((await request(mount())).error)
 assert.equal((await read()).walletPending,undefined)
 await write({$set:{coins:bikeParts.carb.price*2}})
 const replies=await Promise.all([request(mount()),request(mount())])
 assert.equal(replies.filter(r=>r.error).length,1)
 assert.equal((await read()).walletPending.length,1)
 assert.equal((await read()).coins,bikeParts.carb.price)
})

test('Vespino · perder la respuesta de la base de datos no duplica la escena ni el pago',integration,async t=>{
 const {users,events,p,request,read}=await setup(t,false)
 const commit=users.findOneAndUpdate.bind(users)
 users.findOneAndUpdate=async(...args)=>{await commit(...args);throw Error('Corte tras escribir')}
 assert.deepEqual(await request(),{intro:true})
 assert.equal(events.length,1)
 p.cinematic=false
 const result=await request(mount())
 assert.equal(result.amount,-bikeParts.carb.price)
 assert.equal(result.garage.rev,1)
 assert.equal((await read()).walletPending.length,1)
 assert.equal(p.wallet,1000-bikeParts.carb.price)
})
