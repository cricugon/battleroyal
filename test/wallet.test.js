import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import express from 'express'
import {MongoClient,ObjectId} from 'mongodb'
import {createService} from '../dist/service.mjs'
import {annotate,ledger} from '../server/wallet.js'
import {setupWallet} from '../server/walletHistory.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {purchaseBox,setupRewards} from '../server/rewards.js'
import {kartAccount} from '../server/kart.js'
import {raceRewards} from '../server/kartGrid.js'

const uri=process.env.MONGO_TEST_URI
const integration={skip:!/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)&&'Requiere MongoDB local.',timeout:30000}
const database=()=>'wallet_'+randomUUID().replaceAll('-','')
async function fixture(t,initial={}){
 const client=new MongoClient(uri),db=client.db(database())
 const _id=new ObjectId(),id=String(_id),users=db.collection('users')
 await users.insertOne({_id,coins:0,...initial})
 const auth={identify:async()=>({id})}
 const app=express(),wallet=await setupWallet(app,db,auth)
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(async()=>{
  server.close()
  try{await db.dropDatabase()}finally{await client.close()}
 })
 const read=async(query='')=>{
  const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/wallet'+query)
  assert.equal(res.status,200)
  return res.json()
 }
 return {id,_id,users,db,read,wallet,auth}
}

test('Extracto · solo la cuenta de la sesión, sin caché ni identificadores de terceros',integration,async t=>{
 const name=database(),svc=await createService({uri,database:name})
 t.after(async()=>{
  await svc.close()
  const client=new MongoClient(uri)
  try{await client.db(name).dropDatabase()}finally{await client.close()}
 })
 const {server,db}=svc
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const api='http://127.0.0.1:'+server.address().port+'/api/'
 assert.equal((await fetch(api+'wallet')).status,401)
 const reg=await fetch(api+'register',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name:'Celia',password:randomUUID()})})
 const {user}=await reg.json(),cookie=reg.headers.get('set-cookie').split(';')[0]
 const read=(query='')=>fetch(api+'wallet'+query,{headers:{cookie}})
 const empty=await read()
 assert.equal(empty.headers.get('cache-control'),'no-store')
 const {since, ...body}=await empty.json()
 assert.ok(since>0&&since<=Date.now())
 assert.deepEqual(body,{userId:user.id,partial:false,balance:0,opening:0,income:0,expense:0,page:1,pages:1,total:0,pageSize:10,items:[]})
 for(const bad of ['?page=0','?filter=admin','?page=-10','?page=3.5','?filter=all&filter=expense']){
  assert.equal((await read(bad)).status,400)
 }
 const other=new ObjectId()
 await db.collection('users').insertOne({_id:other,coins:1000})
 const rewards=setupPublicRewards(db)
 await rewards.kill(user.id,String(other),Date.now())
 const view=await (await read('?userId='+other)).json()
 assert.equal(view.balance,1)
 assert.equal(view.userId,user.id)
 assert.equal(view.total,1)
 assert.equal(view.items[0].balance,1)
 assert.ok(!JSON.stringify(view).includes(String(other)))
})

test('Extracto · agrupa abonos y cargos reales, sin duplicar intentos ni anotar desbloqueos',integration,async t=>{
 const {id,_id,users,db,read}=await fixture(t,{coins:500,createdAt:new Date(),missions:{kart:{runs:1}}})
 const now=Date.now(),r=setupPublicRewards(db),other=String(new ObjectId())
 const player={id,team:'red',kills:3,deaths:2}
 const box={version:0,tier:0,orderId:randomUUID().replaceAll('-','')}
 const win=raceRewards(users),awards=setupRewards(db),kart=kartAccount(users)
 for(let i=0;i<2;i++){
  await r.daily(id,now)
  await r.kill(id,other,now)
  await r.secret(id,now,'tesoro')
  await r.echato(id,now,'echato')
  await r.mowing(id,now,'siega',55000)
  await r.fine(id,now,'feria')
  await r.housing(id,now,'vivienda',31000,'primero A',true)
  await r.fishing(id,now,'sin-monedas',90000)
  await awards('duelo',player,'red',4)
  await win(id,{race:'prueba',position:1,coins:200,at:now,participants:2})
  await purchaseBox(users,_id,box,{coins:1})
  await kart.trade(id,{version:0,id:'engine-1'})
 }
 const view=await read()
 assert.equal(view.income,214)
 assert.equal(view.expense,466)
 assert.equal(view.total,11)
 assert.equal(view.opening,500)
 assert.equal(view.balance,248)
 const expenses=await read('?filter=expense')
 assert.deepEqual(expenses.items.map(o=>o.amount),[-350,-6,-100,-10])
 assert.match(expenses.items[0].label,/Cilindro/)
 assert.equal(expenses.items[0].balance,248)
 const incomes=await read('?filter=income')
 assert.equal(incomes.total,7)
 assert.ok(incomes.items.some(o=>o.amount===200&&o.label.includes('karts')))
 assert.equal(incomes.expense,466)
 assert.ok(incomes.items.every(o=>o.amount>0&&!o.legacy))
 assert.deepEqual((await read('?page=999')).items.map(o=>o.balance),[501])
 assert.equal((await users.findOne({_id})).walletPending,undefined)
 assert.deepEqual(await read(),view)
})

test('Extracto · dos servicios, escrituras simultáneas, saldo negativo y archivo tras un corte',integration,async t=>{
 const {id,_id,db,users,read,wallet,auth}=await fixture(t)
 const other=await setupWallet(express(),db,auth)
 const at=Date.now()
 const add=n=>users.updateOne({_id},annotate({$inc:{coins:n}},'Ajuste de prueba',n,at))
 await add(-200)
 // Simular una caída tras archivar pero antes de retirar el apunte de la cuenta.
 await db.collection('walletEntries').insertOne({userId:id,seq:1,amount:-200,at,balance:-200,label:'Ajuste de prueba'})
 await Promise.all([wallet.flush(),other.flush(),...Array.from({length:36},()=>add(1))])
 await Promise.all([wallet.flush(),other.flush()])
 const latest=await read()
 assert.equal(latest.income,36)
 assert.equal(latest.expense,200)
 assert.equal(latest.balance,-164)
 assert.equal(latest.total,37)
 assert.equal(latest.pages,4)
 let rows=[]
 for(let i=1;i<=4;i++)rows.push(...(await read('?page='+i)).items)
 assert.equal(new Set(rows.map(r=>r.id)).size,37)
 assert.deepEqual(rows.map(r=>r.balance),Array.from({length:37},(_,i)=>-164-i))
 await users.updateOne({_id},[{$set:{coins:{$add:['$coins',5]},...ledger('Premio',5,at)}}])
 assert.equal((await read()).balance,-159)
 assert.equal(await db.collection('walletEntries').countDocuments({userId:id}),38)
})

test('Extracto · conserva los recibos antiguos una sola vez, sin inventar sus saldos',integration,async t=>{
 const at=Date.now()-5000000
 const {id,_id,users,db,read,wallet}=await fixture(t,{createdAt:new Date(at-1),coins:75,
  barReceipts:[{token:'bar',item:'cerveza',price:5,at}],
  missions:{forage:{runs:1,receipts:[{token:'antiguo',at:at+1,reward:{coins:10}}]}}})
 await db.collection('matchHistory').insertOne({userId:id,mode:'public',status:'finished',startedAt:at-1,endedAt:at+10,publicCoins:{mission:10,daily:1}})
 await wallet.flush()
 await users.updateOne({_id},{$unset:{barReceipts:1}})
 await setupPublicRewards(db).mowing(id,Date.now(),'nuevo',70000)
 const view=await read()
 assert.equal(view.partial,true)
 assert.equal(view.opening,75)
 assert.equal(view.balance,81)
 assert.equal(view.income,17)
 assert.equal(view.expense,5)
 assert.deepEqual(view.items.map(r=>r.amount),[6,1,10,-5])
 assert.ok(view.items.slice(1).every(row=>row.balance===null&&row.legacy))
 assert.deepEqual(await read(),view)
})
