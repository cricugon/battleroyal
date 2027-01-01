import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {boleaPlots} from '../shared/boleaPlots.js'
import {homePlans,homeCell,worldPoint,onLot,cellError,houseBlocked,insideHome} from '../shared/homes.js'
import {hallNotice} from '../shared/townHall.js'
import {setupBoleaMarket} from '../server/boleaMarket.js'

test('Bolea · las diez obras suman 200.000 y permiten entrar, amueblar y llegar a la cochera en los veinte solares',()=>{
 assert.equal(homePlans.length,10)
 assert.equal(homePlans.reduce((sum,h)=>sum+h.price,0),200000)
 const first=homePlans[0]
 assert.deepEqual([first.price,first.wood,first.stone],[10000,400,500])
 for(const spec of homePlans){
  if(spec.level>1)for(const k of ['price','wood','stone'])assert.ok(spec[k]>homePlans[spec.level-2][k])
  for(const plot of boleaPlots){
   const homes={[plot.id]:{level:spec.level,items:[]}}
   const blocked=(x,z,r=.33,f=0)=>{
    const pt=worldPoint(plot,x,z)
    return houseBlocked(homes,pt.x,pt.z,r,f)
   }
   for(const side of [1,-1]){
    assert.ok(onLot(worldPoint(plot,side*(spec.width/2+.5),-spec.depth-.5),plot))
    assert.ok(blocked(side*spec.width/2,-1.7))
   }
   assert.ok(!blocked(0,0))
   assert.ok(blocked(0,-spec.depth))
   for(const floor of spec.floors){
    assert.ok(cellError(spec.level,floor,3))
    for(let i=0;i<spec.rows*7;i++){
     if(cellError(spec.level,floor,i))continue
     const {x,z}=homeCell(i)
     assert.ok(insideHome(worldPoint(plot,x,z),plot,spec.level))
     assert.ok(!blocked(x,z,.33,floor))
    }
   }
   if(spec.garage){
    for(let z=2;z>=-3.8;z-=.25)assert.ok(!blocked(3.3,z,.93))
    assert.ok(cellError(spec.level,0,4))
    assert.ok(!cellError(spec.level,1,4))
   }
  }
 }
})

const uri=process.env.MONGO_TEST_URI
const integration={skip:!/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?:[:/]|$)/.test(uri)&&'Requiere MongoDB local.',timeout:45000}
test('Casa · cobro atómico, reservas en la Vega, plantas, muebles, persistencia y transmisión del inmueble',integration,async t=>{
 const database='homes_'+randomUUID().replaceAll('-',''),sockets=[]
 const service=await createService({uri,database}),{server,db,match}=service
 const users=db.collection('users'),plot=boleaPlots[0],key=plot.id
 t.after(async()=>{
  for(const s of sockets)s.disconnect()
  await service.close()
  const client=new MongoClient(uri)
  try{await client.db(database).dropDatabase()}finally{await client.close()}
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port
 async function player(name,fields){
  const res=await fetch(url+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,password:randomUUID()})})
  const cookie=res.headers.get('set-cookie').split(';')[0]
  const {user:{id}}=await res.json(),_id=new ObjectId(id)
  await users.updateOne({_id},{$set:fields})
  const socket=io(url,{extraHeaders:{Cookie:cookie},auth:{mode:'public'},autoConnect:false,transports:['websocket'],reconnection:false})
  sockets.push(socket)
  const event=once(socket,'welcome',{signal:AbortSignal.timeout(7000)})
  socket.connect()
  const [welcome]=await event
  const p=match.players.get(id),send=async q=>{
   // Deja que se reponga el cupo de interacciones entre acciones del menú.
   await wait(190)
   return socket.timeout(4000).emitWithAck('vega',{plot:key,...q})
  }
  return {_id,p,welcome,send,read:()=>users.findOne({_id}),house:q=>send({type:'house',...q})}
 }
 const a=await player('Pablo',{coins:210000,stone:499,boleaLots:[{plot:key}],missions:{builder:{runs:1}},
  wood:{logs:3,bed:1,sofa:1},vegaPlots:['V01'],farms:{V01:{cells:{},rev:0,furniture:[{kind:'rack',cell:1}]}},
  woodStorage:{V01:{1:{logs:20000}}}})
 const pos=worldPoint(plot,0,2.4),start={op:'build',rev:0,level:1}
 assert.equal(a.welcome.me.homePlot,key)
 assert.ok((await a.house(start)).error)
 Object.assign(a.p,pos)
 assert.match((await a.house(start)).error,/piedra/)
 assert.equal((await a.read()).wood.logs,3)
 await users.updateOne({_id:a._id},{$set:{stone:20000}})
 a.p.stone=20000
 assert.ok((await a.house({...start,level:10})).error)
 const initial=await a.house({op:'info'})
 assert.equal(initial.available,20003)
 const replies=await Promise.all([a.house(start),a.house(start)])
 assert.equal(replies.filter(r=>!r.error).length,1)
 const built=await a.read()
 assert.equal(built.coins,initial.coins-10000)
 assert.equal(built.stone,19500)
 assert.equal(built.wood.logs,0)
 assert.equal(built.woodStorage.V01[1].logs,19603)
 assert.equal(a.p.stone,19500)
 let rev=1
 const change=async q=>{
  const r=await a.house({...q,rev})
  assert.ifError(r.error)
  assert.equal(r.home.rev,++rev)
  return r
 }
 const bed={op:'place',kind:'bed',floor:0,cell:4,rot:1}
 for(const bad of [{kind:'shed'},{rot:5},{floor:-1},{cell:3},{cell:55}])assert.ok((await a.house({...bed,...bad,rev})).error)
 assert.equal((await change(bed)).wood.bed,0)
 assert.ok((await a.house({...bed,kind:'sofa',rev})).error)
 assert.ok((await a.house({...bed,rev,cell:2})).error)
 for(let level=2;level<=10;level++){
  const r=await change({op:'build',level})
  assert.equal(r.wood.bed,level<8?0:1)
  assert.equal(r.home.level,level)
 }
 assert.equal((await a.read()).coins,initial.coins-200000)
 assert.ok((await a.house({op:'floor',floor:2,rev})).error)
 Object.assign(a.p,worldPoint(plot,0,-1))
 assert.ifError((await a.house({op:'floor',floor:2,rev})).error)
 assert.equal(a.p.homeFloor,2)
 await change({...bed,floor:2})
 const move={op:'move',from:4,fromFloor:2,cell:5,floor:-1,rot:3}
 const placed=await change(move)
 assert.deepEqual(placed.home.items,[{kind:'bed',cell:5,floor:-1,rot:3}])
 assert.equal((await change({op:'store',from:5,fromFloor:-1})).wood.bed,1)
 await change({...bed,kind:'sofa',floor:2})
 const visitor=await player('Juana',{coins:60000})
 assert.equal(visitor.welcome.homes[key].items[0].kind,'sofa')
 Object.assign(visitor.p,worldPoint(plot,0,1.3))
 const knock=await visitor.send({type:'door',op:'knock'})
 assert.ifError(knock.error)
 const call=match.privateState(a.p).homeBell
 assert.equal(call.name,'Juana')
 assert.ifError((await a.send({type:'door',op:'answer',id:call.id,accept:true})).error)
 assert.equal(visitor.p.homeVisit,key)
 assert.equal(visitor.p.homeFloor,2)
 assert.ok((await visitor.house({op:'store',from:4,fromFloor:2,rev})).error)
 assert.ok((await visitor.house({op:'build',level:10,rev})).error)
 assert.ifError((await visitor.send({type:'door',op:'floor',floor:-1})).error)
 assert.equal(visitor.p.homeFloor,-1)
 Object.assign(a.p,hallNotice)
 const ad=await a.send({type:'listLot',price:45000})
 assert.equal(visitor.p.homeVisit,undefined)
 assert.ok(!insideHome(visitor.p,plot,10))
 assert.equal(ad.buildings[key].level,10)
 Object.assign(a.p,pos)
 assert.ok((await a.house({op:'store',from:4,fromFloor:2,rev})).error)
 Object.assign(visitor.p,hallNotice)
 const bought=await visitor.send({type:'buyLot',listing:ad.listings[key].id,price:45000})
 assert.ifError(bought.error)
 assert.equal(visitor.p.homePlot,key)
 assert.ok(!a.p.homePlot)
 const restored=await setupBoleaMarket(users)
 assert.deepEqual(restored.homes[key],(await visitor.read()).boleaLots[0].home)
 assert.equal(restored.homes[key].items[0].kind,'sofa')
 assert.equal((await a.read()).boleaLots,undefined)
 Object.assign(visitor.p,pos)
 assert.ok((await visitor.house({op:'info'})).error)
})
