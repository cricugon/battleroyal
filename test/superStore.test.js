import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import express from 'express'
import {MongoClient,ObjectId} from 'mongodb'
import {setupAuth} from '../server/auth.js'
import {purchaseBox} from '../server/rewards.js'
import {setupStore} from '../server/store.js'
import {ITEMS,bagCapacity,load} from '../shared/catalog.js'
import {OFFERS,activeUpgrades,gunSpec,offersFor,tradeError,isUpgrade} from '../shared/store.js'
import {restorePractice,takePractice,practiceStock} from '../solo/tackle.js'
import {tackleOffers} from '../shared/tackle.js'
import {shotAim,shotDirection} from '../shared/ballistics.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const offer=id=>OFFERS.find(o=>o.id===id)
const order=(id,version=0,sell=false)=>{
 const item=offer(id)
 return {id,version,sell,...(item&&isUpgrade(item)&&{quote:item.price})}
}
async function fixture(t){
 const mongo=new MongoClient(uri)
 const db=mongo.db('super_m_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await mongo.close()}
 })
 const users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,normalized:'cliente',coins:10})
 return {db,users,_id,id,p:{id,weapons:[null,null],bag:{}},...setupStore(db)}
}

test('Súper M ofrece dos accesorios para cada arma y no modifica las armas de otros jugadores',()=>{
 assert.equal(new Set(OFFERS.map(o=>o.id)).size,OFFERS.length)
 const upgrades=offersFor('super').filter(o=>o.upgrade)
 assert.equal(upgrades.length,12)
 assert.ok(upgrades.every(o=>!o.sellPrice))
 assert.deepEqual(upgrades.map(o=>o.price),[36,42,60,54,78,72,72,84,48,36,90,96])
 for(const [id,base] of Object.entries(ITEMS)){
  if(base.type!=='weapon')continue
  const [mag,scope]=upgrades.filter(o=>o.weapon===id).map(o=>o.id)
  const improved=gunSpec(id,[mag,scope])
  assert.ok(improved.mag>base.mag&&improved.zoom>base.zoom)
  assert.equal(gunSpec(id,[mag]).zoom,base.zoom)
  assert.equal(gunSpec(id,[scope]).mag,base.mag)
  assert.equal(gunSpec(id),base)
  assert.equal(improved.damage,base.damage)
 }
 assert.equal(gunSpec('knife',['rifle-mag']),ITEMS.knife)
})

test('El estanco comparte las provisiones y la recompra, con tabaco y accesorios propios',()=>{
 const supermarket=offersFor(),estanco=offersFor('estanco')
 assert.equal(supermarket,offersFor('super'))
 assert.deepEqual(offersFor('desconocido'),[])
 const shared=OFFERS.filter(o=>!o.shop)
 assert.deepEqual(supermarket.filter(o=>estanco.includes(o)),shared)
 assert.deepEqual(shared.map(o=>o.id),['light','heavy','shells','precision','bandage','medkit','vest','plate','recovery','bigBag'])
 assert.deepEqual(estanco.filter(o=>o.upgrade).map(o=>o.price),[42,36,54,60,72,78,78,72,48,42,96,90])
 assert.ok(!estanco.includes(offer('immunity')))
 assert.ok(supermarket.includes(offer('immunity')))
 for(const [id,price] of [['cigarette',1],['cigar',2]]){
  assert.ok(!supermarket.includes(offer(id)))
  assert.ok(estanco.includes(offer(id)))
  assert.equal(offer(id).price,price)
  assert.ok(tradeError({bag:{[id]:5}},offer(id),true))
 }
})

test('La mochila ampliada se compra una vez y admite hasta 30 kg también en la práctica guardada',t=>{
 const pack=offer('bigBag')
 assert.equal(pack.price,500)
 assert.ok(isUpgrade(pack))
 assert.equal(tradeError({coins:500},pack),null)
 assert.ok(tradeError({coins:499},pack))
 assert.ok(tradeError({coins:500,bigBag:true},pack))
 assert.ok(tradeError({coins:500,bigBag:true},pack,true))
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 let saved
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved,setItem:(_,s)=>saved=s}})
 t.after(()=>{
  if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor)
  else delete globalThis.localStorage
 })
 const p={fishingDone:true,bigBag:true,bag:{bait:2995}}
 const bait=tackleOffers.find(o=>o.id==='bait')
 assert.equal(takePractice(p,'a',bait),undefined)
 assert.equal(practiceStock(p).weight,30)
 assert.ok(takePractice(p,'a',bait))
 const restored={fishingDone:true,bigBag:true}
 restorePractice(restored,'a')
 assert.equal(practiceStock(restored).weight,30)
 const guest={fishingDone:true}
 restorePractice(guest)
 assert.equal(bagCapacity(guest),16)
 assert.deepEqual(guest.bag,{})
})

test('La mochila se cobra una vez entre ambas tiendas y la sala comprueba los 30 kg al comprar',integration,async t=>{
 const {id,p,users,_id,trade,read}=await fixture(t)
 const buy=order('bigBag')
 assert.ok((await trade(id,buy,p)).error)
 await users.updateOne({_id},{$set:{coins:1500}})
 assert.match((await trade(id,{...buy,quote:1},p)).error,/precio/)
 const requests=await Promise.all(['super','estanco'].map(shop=>trade(id,buy,p,randomUUID(),shop)))
 assert.equal(requests.filter(r=>!r.error).length,1)
 assert.equal(p.bigBag,true)
 assert.deepEqual(p.bag,{})
 assert.match((await trade(id,order('bigBag',1),p)).error,/Ya tienes/)
 assert.ok((await trade(id,order('bigBag',1,true),p)).error)
 assert.deepEqual(await read(id),{bigBag:true,storeUpgrades:[],storeVersion:1,coins:1000})
 p.bag.bandage=124
 assert.equal((await trade(id,order('bandage',1),p)).coins,999)
 assert.equal(load(p),30)
 assert.match((await trade(id,order('bandage',2),p)).error,/espacio/)
 assert.equal((await read(id)).coins,999)
})

test('Las cuatro mejoras se combinan de forma independiente sin alterar el arma de serie',()=>{
 for(const [id,base] of Object.entries(ITEMS)){
  if(base.type!=='weapon')continue
  const upgrades=OFFERS.filter(o=>o.weapon===id)
  assert.deepEqual(upgrades.map(o=>o.upgrade),['mag','scope','reload','grip'])
  const original={...base}
  for(let i=0;i<16;i++){
   const enabled=upgrades.filter((o,n)=>i&(1<<n)).map(o=>o.id)
   const gun=gunSpec(id,enabled)
   assert.equal(gun.mag>base.mag,!!(i&1))
   assert.equal(gun.zoom>base.zoom,!!(i&2))
   assert.equal(gun.reload,i&4?Math.round(base.reload*.8):base.reload)
   assert.equal(gun.kick??1,i&8?.75:1)
   assert.equal(gun.damage,base.damage)
   assert.equal(gunSpec(id,enabled.reverse()),gun)
  }
  assert.deepEqual(base,original)
 }
})

test('La empuñadura reduce el retroceso en todos los modos y concentra la dispersión de la escopeta',()=>{
 const grip=['rifle-grip']
 const burst=actor=>{
  Object.assign(actor,{yaw:0,pitch:0})
  shotAim(actor,'rifle',0,false)
  return shotAim(actor,'rifle',ITEMS.rifle.interval,false,()=>.5)
 }
 const base=burst({}),solo=burst({storeUpgrades:grip}),online=burst({activeUpgrades:grip})
 assert.deepEqual(solo,online)
 assert.deepEqual(burst({activeUpgrades:[],storeUpgrades:grip}),base)
 assert.ok(Math.abs(online.pitch/base.pitch-.75)<.002)
 for(const aim of [false,true]){
  const kick=gunSpec('shotgun',['shotgun-grip']).kick
  assert.deepEqual(shotDirection(0,0,0,aim,kick),shotDirection(0,0,0,aim))
  const axis=shotDirection(0,0,1,aim),tight=shotDirection(0,0,1,aim,kick)
  assert.ok(Math.abs(tight.y/axis.y-.75)<.001)
 }
})

test('Las cuentas anteriores mantienen las mejoras activas y solo se quitan las elegidas de cada arma',()=>{
 const all=OFFERS.filter(o=>o.upgrade).map(o=>o.id)
 assert.deepEqual(activeUpgrades({}),[])
 assert.deepEqual(activeUpgrades({storeUpgrades:all}),all)
 assert.deepEqual(activeUpgrades({storeUpgrades:all,disabledUpgrades:all}),[])
 for(const item of OFFERS.filter(o=>o.upgrade)){
  const {id,weapon,upgrade}=item
  const user={storeUpgrades:[...all],disabledUpgrades:[id],coins:100}
  const selected=activeUpgrades(user)
  assert.deepEqual(selected,all.filter(other=>other!==id))
  assert.deepEqual(user.storeUpgrades,all)
  assert.ok(tradeError(user,item))
  const base=ITEMS[weapon],spec=gunSpec(weapon,selected)
  assert.equal(spec.mag===base.mag,upgrade==='mag')
  assert.equal(spec.zoom===base.zoom,upgrade==='scope')
  assert.equal(spec.reload===base.reload,upgrade==='reload')
  assert.equal(spec.kick==null,upgrade==='grip')
 }
})

test('Súper M cobra una moneda por lote normal y recompra dos por una, solo de la mochila',()=>{
 for(const o of OFFERS.filter(o=>o.sellPrice)){
  assert.equal(o.price,1)
  assert.equal(o.sellPrice,1)
  assert.equal(o.sellCount,2*o.count)
  assert.ok(tradeError({bag:{[o.id]:o.sellCount-1}},o,true))
  assert.equal(tradeError({bag:{[o.id]:o.sellCount}},o,true),null)
 }
 assert.equal(offer('light').sellCount,60)
 assert.equal(offer('heavy').sellCount,60)
 assert.equal(offer('shells').sellCount,20)
 assert.equal(offer('precision').sellCount,20)
 assert.ok(tradeError({bag:{immunity:5}},offer('immunity'),true))
 assert.ok(tradeError({coins:20,bag:{},weight:13},offer('recovery')))
 assert.ok(tradeError({coins:0,bag:{},weight:0},offer('medkit')))
 assert.equal(tradeError({coins:1,bag:{},weight:14.9},offer('medkit')),null)
})

test('Cada tienda comprueba su catálogo y ambas comparten el saldo, las reservas y la propiedad',integration,async t=>{
 const {id,p,users,_id,trade,read}=await fixture(t)
 await users.updateOne({_id},{$set:{coins:150}})
 const estanco=(item,version,actor=p,sell=false)=>trade(id,order(item,version,sell),actor,randomUUID(),'estanco')
 for(const item of ['pistol-mag','pistol-scope','immunity'])assert.ok((await estanco(item,0)).error)
 for(const item of ['pistol-grip','pistol-reload','cigarette','cigar'])assert.ok((await trade(id,order(item),p)).error)
 assert.deepEqual(await read(id),{coins:150,storeVersion:0,storeUpgrades:[]})
 assert.deepEqual(p.bag,{})
 // Solo las mejoras permanentes se pueden comprar sin mochila en Individual.
 assert.ok((await estanco('cigarette',0,null)).error)
 assert.equal((await estanco('pistol-reload',0,null)).coins,108)
 assert.equal((await estanco('pistol-grip',1)).coins,72)
 assert.ok((await estanco('pistol-grip',2)).error)
 assert.equal((await trade(id,order('pistol-mag',2),p)).coins,36)
 assert.deepEqual(p.storeUpgrades,['pistol-reload','pistol-grip','pistol-mag'])
 assert.equal((await estanco('cigarette',3)).coins,35)
 assert.equal((await estanco('cigar',4)).coins,33)
 assert.ok((await estanco('cigar',5,p,true)).error)
 assert.equal((await trade(id,order('light',5),p)).coins,32)
 assert.ok((await estanco('light',6,p,true)).error)
 assert.equal((await estanco('light',6)).coins,31)
 assert.equal((await estanco('light',7,p,true)).coins,32)
 assert.deepEqual(p.bag,{cigarette:1,cigar:1})
 assert.deepEqual(await read(id),{coins:32,storeVersion:8,storeUpgrades:p.storeUpgrades})
})

test('Las compras cargan la cuenta una sola vez y las ventas exigen reservas completas',integration,async t=>{
 const {id,p,trade,read}=await fixture(t)
 const orders=await Promise.all([trade(id,order('heavy'),p),trade(id,order('heavy'),p)])
 assert.equal(orders.filter(o=>!o.error).length,1)
 assert.deepEqual(p.bag,{heavy:30})
 assert.ok((await trade(id,order('heavy'),p)).error)
 p.weapons[0]={id:'rifle',mag:30}
 assert.ok((await trade(id,order('heavy',1,true),p)).error)
 assert.equal((await trade(id,order('heavy',1),p)).coins,8)
 const sold=await trade(id,order('heavy',2,true),p)
 assert.equal(sold.coins,9)
 assert.deepEqual(p.bag,{})
 assert.equal(p.weapons[0].mag,30)
 p.bag.light=65
 assert.ok((await trade(id,order('light',2,true),p)).error)
 assert.equal(p.bag.light,65)
 assert.equal((await trade(id,order('light',3,true),p)).coins,10)
 assert.equal(p.bag.light,5)
 await trade(id,order('recovery',4),p)
 await trade(id,order('immunity',5),p)
 assert.deepEqual(p.bag,{light:5,recovery:1,immunity:1})
 assert.deepEqual(await read(id),{coins:5,storeVersion:6,storeUpgrades:[]})
})

test('Súper M ignora precios, versiones, cantidades, inventarios y ventas no autorizados',integration,async t=>{
 const {id,p,trade,read}=await fixture(t)
 p.bag={light:120}
 const req=order('light',0,true)
 for(const bad of [{...req,price:-2},{...req,count:1},{...req,version:-1},{...req,sell:1},
  {...req,version:0.1},{...req,id:{$ne:''}},order('pistol'),null]){
  assert.ok((await trade(id,bad,p)).error)
 }
 for(const actor of [undefined,{...p,team:'red'},{...p,id:new ObjectId().toHexString()},{...p,dead:true}]){
  assert.ok((await trade(id,req,actor)).error)
 }
 assert.ok((await trade(id,order('immunity'))).error)
 assert.ok((await trade(id,order('pistol-mag'))).error)
 assert.deepEqual(p.bag,{light:120})
 p.bag={plate:4}
 p.weight=0 // La simulación calcula de nuevo la carga antes de vender al cliente.
 assert.ok((await trade(id,order('recovery'),p)).error)
 assert.deepEqual(p.bag,{plate:4})
 assert.deepEqual(await read(id),{coins:10,storeVersion:0,storeUpgrades:[]})
})

test('Las mejoras compradas en Individual y Todos contra todos persisten en perfil y partida',integration,async t=>{
 const {db,trade}=await fixture(t)
 const app=express(),auth=await setupAuth(app,db)
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 await once(server,'listening')
 const api='http://127.0.0.1:'+server.address().port+'/api/'
 const registration=await fetch(api+'register',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name:'Carmen',password:randomUUID()})})
 const cookie=registration.headers.get('set-cookie').split(';')[0]
 const {user:{id}}=await registration.json()
 await db.collection('users').updateOne({_id:new ObjectId(id)},{$set:{coins:150}})
 for(const stale of [{id:'rifle-mag',version:0,sell:false},{...order('rifle-mag'),quote:26}]){
  const result=await trade(id,stale)
  assert.match(result.error,/precio/)
  assert.equal(result.coins,150)
  assert.deepEqual(result.storeUpgrades,[])
 }
 const first=await trade(id,order('rifle-mag'))
 assert.equal(first.coins,150-offer('rifle-mag').price)
 assert.ok((await trade(id,order('rifle-mag',1))).error)
 const p={id,bag:{},weapons:[]}
 const second=await trade(id,order('rifle-scope',1),p)
 assert.equal(second.coins,first.coins-offer('rifle-scope').price)
 assert.equal(second.coins,0)
 assert.deepEqual(p.storeUpgrades,['rifle-mag','rifle-scope'])
 const {user}=await (await fetch(api+'me',{headers:{cookie}})).json()
 const player=await auth.identify({headers:{cookie}},{forMatch:true})
 for(const result of [user,player]){
  assert.deepEqual(result.storeUpgrades,p.storeUpgrades)
  assert.equal(result.storeVersion,2)
  assert.equal(result.storeReceipts,undefined)
 }
 assert.equal(user.coins,second.coins)
})

test('El saldo de Súper M y las cajas no permite dos pagos simultáneos con la misma moneda',integration,async t=>{
 const {users,_id,id,p,trade,read}=await fixture(t)
 await users.updateOne({_id},{$set:{coins:6}})
 const box={tier:0,version:0,orderId:randomUUID().replaceAll('-','')}
 const [a,b]=await Promise.all([trade(id,order('medkit'),p),purchaseBox(users,_id,box,{coins:1})])
 assert.equal([a,b].filter(r=>!!r.error).length,1)
 assert.equal((await read(id)).coins,a.error?0:5)
 assert.equal(p.bag.medkit,a.error?undefined:1)
})

test('Si Mongo pierde la respuesta, el recibo confirma el lote. Un fallo sin escribir lo devuelve',integration,async t=>{
 const {users,id,p,read}=await fixture(t)
 let write=false
 const shaky=setupStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   if(write)await users.findOneAndUpdate(...args)
   throw new Error('Sin conexión')
  }
 })})
 p.bag.shells=20
 const sale=order('shells',0,true)
 await assert.rejects(shaky.trade(id,sale,p),/Sin conexión/)
 assert.deepEqual(p.bag,{shells:20})
 write=true
 assert.equal((await shaky.trade(id,sale,p)).coins,11)
 assert.deepEqual(p.bag,{})
 assert.equal((await shaky.trade(id,order('bandage',1),p)).coins,10)
 assert.deepEqual(p.bag,{bandage:1})
 assert.equal((await read(id)).storeVersion,2)
})

test('Un corte tras escribir y al comprobar el recibo conserva la venta al desconectar y reintentar',integration,async t=>{
 const {users,_id,id,p,trade}=await fixture(t)
 await users.updateOne({_id},{$set:{coins:50}})
 let reading=false
 const shaky=setupStore({collection:()=>({
  async findOne(...args){
   if(!reading)throw new Error('Lectura interrumpida')
   return users.findOne(...args)
  },
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Se perdió la respuesta')
  }
 })})
 p.bag.heavy=65
 const sale=order('heavy',0,true),token=randomUUID()
 await assert.rejects(shaky.trade(id,sale,p,token),/Lectura interrumpida/)
 assert.equal(p.bag.heavy,5)
 p.connected=false
 const upgraded=await trade(id,order('pistol-mag',1))
 assert.equal(upgraded.coins,51-offer('pistol-mag').price)
 reading=true
 const result=await shaky.trade(id,sale,p,token)
 assert.deepEqual(result,upgraded)
 assert.deepEqual(p.storeUpgrades,['pistol-mag'])
 assert.equal(p.bag.heavy,5)
 assert.deepEqual(await shaky.read(id,p),result)
 assert.equal(p.bag.heavy,5)
})

test('Al reabrir, una operación pendiente se resuelve una sola vez, sin perder ni duplicar unidades',integration,async t=>{
 const {users,id,p}=await fixture(t)
 let offline=true,commit=false
 const flaky=setupStore({collection:()=>({
  async findOne(...args){
   if(offline)throw new Error('Sin lectura')
   return users.findOne(...args)
  },
  async findOneAndUpdate(...args){
   if(commit)await users.findOneAndUpdate(...args)
   throw new Error('Se perdió la respuesta')
  }
 })})
 p.bag.light=60
 await assert.rejects(flaky.trade(id,order('light',0,true),p),/Sin lectura/)
 assert.deepEqual(p.bag,{})
 offline=false
 await Promise.all([flaky.read(id,p),flaky.read(id,p)])
 assert.deepEqual(p.bag,{light:60})
 offline=commit=true
 await assert.rejects(flaky.trade(id,order('immunity',0),p),/Sin lectura/)
 offline=false
 assert.equal((await flaky.read(id,p)).coins,7)
 await flaky.read(id,p)
 assert.deepEqual(p.bag,{light:60,immunity:1})
})
