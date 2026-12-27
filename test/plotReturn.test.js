import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {preparePlotReturns} from '../server/plotReturn.js'
import {plots} from '../shared/vega.js'
import {dayAt,flowMs} from '../shared/farming.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const price=id=>plots.find(p=>p.id===id).price
const denied=response=>assert.ok(response.status>=400&&response.status<500,'HTTP '+response.status)

async function setup(t){
 const database='vega_return_'+randomUUID().replaceAll('-','')
 const service=await createService({uri,database}),sockets=[]
 t.after(async()=>{
  for(const socket of sockets)socket.disconnect()
  await service.close()
  const mongo=new MongoClient(uri)
  try{await mongo.db(database).dropDatabase()}finally{await mongo.close()}
 })
 service.server.listen(0,'127.0.0.1')
 await once(service.server,'listening')
 const url='http://127.0.0.1:'+service.server.address().port
 const users=service.db.collection('users')
 const post=(path,body,cookie='')=>fetch(url+'/api/'+path,{
  method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify(body)
 })
 async function account(name,fields){
  const response=await post('register',{name,password:randomUUID()})
  assert.equal(response.status,201)
  const cookie=response.headers.get('set-cookie').split(';')[0]
  const {user:{id}}=await response.json(),filter={_id:new ObjectId(id)}
  await users.updateOne(filter,{$set:fields})
  return {
   id,read:()=>users.findOne(filter),update:change=>users.updateOne(filter,change),
   giveBack:body=>post('plot-return',body,cookie),
   async playing(){
    const res=await fetch(url+'/api/playing',{headers:{cookie}})
    assert.equal(res.status,200)
    return res.json()
   },
   async join(mode,event){
    const socket=io(url,{extraHeaders:{Cookie:cookie},auth:{mode},autoConnect:false,
     transports:['websocket'],reconnection:false,forceNew:true})
    sockets.push(socket)
    const ready=once(socket,event,{signal:AbortSignal.timeout(7000)})
    socket.connect()
    const [data]=await ready
    return {socket,data}
   }
  }
 }
 const start=Date.now(),day=dayAt(start),vegaPlots=['V07','V08','V09']
 const plant=crop=>({type:'crop',crop,day:day-1,watered:null,growth:0,harvests:0})
 const farms={
  V07:{rev:0,cells:{},water:null},
  V08:{rev:8,day:day-1,water:{start,path:[0,1],cursor:0},cells:{
   0:{type:'ditch'},1:{type:'ditch'},3:plant('tomato'),4:{...plant('tomato'),harvests:1},
   5:plant('melon'),6:{type:'soil'},7:{type:'dry'},8:{...plant('beans'),day:day-5}
  }},
  V09:{rev:2,day,cells:{4:plant('beans')},water:null}
 }
 const owner=await account('Rosa',{
  coins:100,vegaPlots,vegaReturn:{pending:true,plots:vegaPlots},farms,vespino:'red',
  irrigation:{plot:'V08',slot:1,until:start+2*flowMs},vegaSales:{V08:{id:randomUUID(),price:999}},
  farmStock:{tools:{hoe:true},seeds:{tomato:4,lettuce:2},produce:{melon:3}}
 })
 return {owner,account,post,users,match:service.match}
}

test('Vega · el aviso se repite solo al titular con tres huertas y bloquea la entrada pública, pero permite el duelo',integration,async t=>{
 const {owner,account,post,match}=await setup(t)
 const vegaPlots=['V01','V02']
 const farms=Object.fromEntries(vegaPlots.map(id=>[id,{rev:0,cells:{},water:null}]))
 const other=await account('Alba',{coins:50,vegaPlots,farms})
 const request={plot:'V07',rev:0}
 denied(await post('plot-return',request))
 denied(await other.giveBack({...request,userId:owner.id}))
 denied(await other.giveBack({plot:'V01',rev:0}))
 assert.equal((await other.playing()).plotReturn,undefined)
 assert.deepEqual((await other.read()).vegaPlots,vegaPlots)
 assert.equal((await other.join('public','welcome')).data.me.id,other.id)
 const expected={
  V07:{seeds:{},rev:0},
  V08:{seeds:{tomato:2,melon:1},rev:8},
  V09:{seeds:{beans:1},rev:2}
 }
 const pending=(await owner.playing()).plotReturn
 assert.deepEqual(pending.plots.toSorted((a,b)=>a.id.localeCompare(b.id)),
  plots.filter(p=>Object.hasOwn(expected,p.id)).map(({id,area,price})=>({id,area,price,...expected[id]})))
 await owner.join('public','connect_error')
 assert.ok(!match.players.has(owner.id))
 assert.deepEqual((await owner.playing()).plotReturn,pending)
 const {socket,data}=await owner.join('duel','duel:queue')
 assert.equal(data.myId,owner.id)
 const left=once(socket,'disconnect',{signal:AbortSignal.timeout(5000)})
 socket.emit('leave')
 await left
 assert.deepEqual((await owner.playing()).plotReturn,pending)
})

test('Vega · devuelve la huerta elegida a precio de coste y una semilla por mata viva una sola vez',integration,async t=>{
 const {owner}=await setup(t)
 const before=await owner.read(),plot='V08',order={plot,rev:8}
 denied(await owner.giveBack({plot:'V01',rev:0}))
 denied(await owner.giveBack({plot,rev:7}))
 assert.equal((await owner.playing()).plotReturn.plots.length,3)
 const replies=await Promise.all([owner.giveBack(order),owner.giveBack(order)])
 assert.equal(replies.filter(r=>r.ok).length,1)
 denied(replies.find(r=>!r.ok))
 const coins=before.coins+price(plot)
 assert.deepEqual(await replies.find(r=>r.ok).json(),{plot,price:price(plot),coins,seeds:{tomato:2,melon:1}})
 denied(await owner.giveBack(order))
 denied(await owner.giveBack({plot:'V07',rev:0}))
 const after=await owner.read()
 assert.equal(after.vegaReturn.pending,false)
 assert.equal(after.coins,coins)
 assert.equal(after.vespino,before.vespino)
 assert.deepEqual(after.farmStock,{...before.farmStock,seeds:{tomato:6,lettuce:2,melon:1}})
 assert.deepEqual(after.vegaPlots,['V07','V09'])
 assert.deepEqual(after.farms,{V07:before.farms.V07,V09:before.farms.V09})
 assert.equal(after.vegaSales?.[plot],undefined)
 assert.equal(after.irrigation,undefined)
 assert.equal((await owner.playing()).plotReturn,undefined)
 assert.equal((await owner.join('public','welcome')).data.me.id,owner.id)
 assert.equal((await owner.playing()).plotReturn,undefined)
})

test('Vega · si dos pestañas eligen huertas distintas solo se entrega una y se mantiene el riego de la otra',integration,async t=>{
 const {owner}=await setup(t)
 const before=await owner.read()
 const orders=[{plot:'V07',rev:0},{plot:'V09',rev:2}]
 const replies=await Promise.all(orders.map(owner.giveBack))
 assert.equal(replies.filter(r=>r.ok).length,1)
 denied(replies.find(r=>!r.ok))
 const {plot}=orders[replies.findIndex(r=>r.ok)],after=await owner.read()
 assert.deepEqual(after.vegaPlots,before.vegaPlots.filter(id=>id!==plot))
 assert.equal(after.coins,before.coins+price(plot))
 assert.deepEqual(after.farmStock.seeds,{...before.farmStock.seeds,...(plot==='V09'&&{beans:1})})
 assert.deepEqual(after.irrigation,before.irrigation)
 assert.deepEqual(after.farms.V08,before.farms.V08)
 assert.deepEqual(after.vegaSales,before.vegaSales)
})

test('Vega · bajar el máximo a dos conserva las semillas del día del cambio aunque el dueño tarde en volver',integration,async t=>{
 const {owner,account,users}=await setup(t)
 const other=await account('Alba',{vegaPlots:['V01','V02']})
 const then=Date.now()-6*86400000,day=dayAt(then)
 await owner.update({$unset:{vegaReturn:1},$set:{'farms.V09.day':day,'farms.V09.cells.4.day':day}})
 await preparePlotReturns(users,()=>then)
 await preparePlotReturns(users)
 assert.equal((await other.read()).vegaReturn,undefined)
 assert.equal((await owner.read()).vegaReturn.openedAt,then)
 const offer=(await owner.playing()).plotReturn.plots.find(p=>p.id==='V09')
 assert.deepEqual(offer.seeds,{beans:1})
 assert.ok((await owner.giveBack({plot:'V09',rev:2})).ok)
 const after=await owner.read()
 assert.equal(after.farmStock.seeds.beans,1)
 assert.deepEqual(after.vegaPlots,['V07','V08'])
 await preparePlotReturns(users)
 assert.equal((await owner.playing()).plotReturn,undefined)
 denied(await owner.giveBack({plot:'V07',rev:0}))
 assert.deepEqual((await owner.read()).vegaReturn,after.vegaReturn)
})
