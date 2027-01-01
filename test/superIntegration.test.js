import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {OFFERS,isUpgrade} from '../shared/store.js'
import {storePoint,storeLocal,atCounter} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'
import {plots,inVega,cellSize,vegaHeight} from '../shared/vega.js'
import {huntTowers} from '../shared/huntTowers.js'
import {rollBird} from '../shared/birdSpecies.js'
import {huntHouse} from '../shared/montero.js'
import {smallGameLot} from '../shared/hunting.js'
import {taxidermyPrice,makeTrophy} from '../shared/taxidermy.js'
import {dayAt} from '../shared/farming.js'
import {xpForLevel} from '../shared/levels.js'
import {vegaTurn,atTurn,atEntry,townReturn} from '../shared/vegaTravel.js'
import {navaPlots,navaWorkExit,inNava} from '../shared/nava.js'
import {townBikeParks as bikeParks,bikeParkAt,vegaBikeParks,navaBikeParks,cubilloBikeParks} from '../shared/bikeParks.js'
import {woodBuyer} from '../shared/woodBuyer.js'
import {woodSaleMs} from '../shared/woodSale.js'
import {trailerPoint,truckFor,truckCapacity,truckAtBuyer} from '../shared/woodTruck.js'
import {logSpace} from '../shared/catalog.js'
import {START as axel} from '../shared/birdSite.js'
import {coopCenter,coopTask} from '../shared/coop.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {hallNotice} from '../shared/townHall.js'
import {quarry} from '../shared/quarry.js'
import {RIVER_GATE} from '../shared/river.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const order=(id,version,sell=false)=>{
 const offer=OFFERS.find(o=>o.id===id)
 return {id,sell,version,...(offer&&isUpgrade(offer)&&{quote:offer.price})}
}

async function setup(t){
 const database='super_live_'+randomUUID().replaceAll('-','')
 const service=await createService({uri,database})
 const sockets=[]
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
 async function account(name,ownedSkins=[],coins=100){
  const registration=await post('register',{name,password:randomUUID()})
  assert.equal(registration.status,201)
  const cookie=registration.headers.get('set-cookie').split(';')[0]
  const {user:{id}}=await registration.json()
  await users.updateOne({_id:new ObjectId(id)},{$set:{coins,ownedSkins}})
  return {
   id,solo:(order,shop)=>post('solo/store',{userId:id,order,shop},cookie),
   vega:body=>post('solo/vega',{userId:id,...body},cookie),
   save:body=>post('avatar',body,cookie),
   profile:async()=>(await (await fetch(url+'/api/me',{headers:{cookie}})).json()).user,
   wallet:async()=>(await fetch(url+'/api/wallet?filter=income',{headers:{cookie}})).json(),
   async join(mode='public'){
    const socket=io(url,{extraHeaders:{Cookie:cookie},auth:{mode},autoConnect:false,
     transports:['websocket'],reconnection:false})
    sockets.push(socket)
    const event=once(socket,mode==='public'?'welcome':'duel:queue',{signal:AbortSignal.timeout(7000)})
    socket.connect()
    const [welcome]=await event
    const player=service.match.players.get(id)
    const request=(command,payload=null)=>socket.timeout(4000).emitWithAck('store',command,payload)
    return {player,welcome,socket,open:()=>request('open'),trade:payload=>request('trade',payload),
     vega:body=>socket.timeout(4000).emitWithAck('vega',body)}
   }
  }
 }
 return {post,account,users,counter:service.match.counter,match:service.match}
}

async function nextState(socket,condition){
 const signal=AbortSignal.timeout(4000)
 for(;;){
  const [state]=await once(socket,'state',{signal})
  if(condition(state.me))return state
 }
}

test('Súper M en Individual vende mejoras de cuenta, pero no artículos para la mochila',integration,async t=>{
 const {post,account}=await setup(t)
 const {id,solo,join,profile}=await account('Carmen')
 assert.equal((await post('solo/store',{userId:id})).status,401)
 const state=await solo()
 assert.equal(state.status,200)
 assert.equal(state.headers.get('cache-control'),'no-store')
 assert.deepEqual(await state.json(),{coins:100,storeUpgrades:[],storeVersion:0})
 for(const request of [order('light',0),order('light',0,true),order('immunity',0)]){
  assert.ok((await (await solo(request)).json()).error)
 }
 const upgrade=OFFERS.find(o=>o.id==='pistol-scope')
 const buy=order(upgrade.id,0)
 const expected={coins:100-upgrade.price,storeUpgrades:[upgrade.id],storeVersion:1}
 assert.deepEqual(await (await solo(buy)).json(),expected)
 assert.ok((await (await solo(buy)).json()).error)
 assert.equal((await profile()).coins,expected.coins)
 const {welcome}=await join()
 assert.deepEqual(welcome.me.storeUpgrades,expected.storeUpgrades)
 assert.equal((await solo(order('pistol-mag',1))).status,409)
})

test('Mochila ampliada · se conserva en la cuenta y se activa de inmediato en la sala',integration,async t=>{
 const {account,match}=await setup(t)
 const ana=await account('Amaya',[],500)
 const bought=await (await ana.solo(order('bigBag',0),'estanco')).json()
 assert.equal(bought.coins,0)
 assert.equal(bought.bigBag,true)
 assert.equal((await ana.profile()).bigBag,true)
 const {welcome,player}=await ana.join()
 assert.equal(welcome.me.bigBag,true)
 assert.equal(match.publicState(player).bigBag,undefined)
 const bob=await account('Bruno',[],1200)
 const c=await bob.join()
 assert.equal(c.welcome.me.bigBag,undefined)
 Object.assign(c.player,storePoint(0,-3))
 const before=await c.open()
 const after=await c.trade(order('bigBag',before.storeVersion))
 assert.equal(after.coins,before.coins-500)
 assert.equal(after.bigBag,true)
 assert.equal((await nextState(c.socket,me=>me.bigBag)).me.bigBag,true)
 assert.equal((await bob.profile()).bigBag,true)
})

test('Vega · Individual no permite viajar, consultar, comprar, cultivar ni comerciar con el almacén',integration,async t=>{
 const {account,users}=await setup(t)
 const {id,vega,solo}=await account('Vicenta',[],1000)
 const _id=new ObjectId(id),[first,second]=plots,plot=first.id
 const saved={vegaPlots:[plot],vespino:'red',farms:{[plot]:{cells:{},rev:0,water:null}},
  farmVersion:9,farmStock:{tools:{hoe:true},seeds:{beans:6},produce:{beans:5}}}
 await users.updateOne({_id},{$set:saved})
 for(const request of [{type:'list'},{type:'bike'},{type:'travel',to:'vega'},{type:'travel',to:plot},
  {type:'buy',plot:second.id,price:second.price},{type:'field',plot},{type:'field',plot,action:'till',rev:0,index:0},
  {type:'near',z:first.gate.z}]){
  assert.equal((await vega(request)).status,404)
 }
 for(const shop of ['super','estanco']){
  for(const item of ['tool-sickle','tool-axe','tool-pickaxe','seed-beans','produce-beans']){
   const request={id:item,count:1,sell:item==='produce-beans',version:0}
   const result=await (await solo(request,shop)).json()
   assert.match(result.error,/Todos contra todos/)
   assert.equal(result.farmStock,undefined)
   assert.equal(result.farmVersion,undefined)
  }
 }
 assert.deepEqual(await (await solo()).json(),{coins:1000,storeVersion:0,storeUpgrades:[]})
 const projection={_id:0,coins:1,vegaPlots:1,vespino:1,farms:1,farmVersion:1,farmStock:1}
 assert.deepEqual(await users.findOne({_id},{projection}),{coins:1000,...saved})
})

test('Cantera · comprar el pico, picar por la red y conservar la piedra de la cuenta sin ocupar mochila',integration,async t=>{
 const {account,match,users}=await setup(t)
 const owner=await account('Cantero')
 const {player:p,socket,open,trade}=await owner.join()
 Object.assign(p,storePoint(0,-3))
 const before=await open()
 const order={id:'tool-pickaxe',count:1,sell:false,version:before.storeVersion}
 const receipt=await trade(order)
 assert.equal(receipt.coins,before.coins-25)
 assert.ok(receipt.pickaxe&&p.pickaxe)
 assert.deepEqual(receipt.bag,before.bag)
 socket.emit('store','close')
 await nextState(socket,me=>!me.storeBusy)
 Object.assign(p,estancoPoint(0,-1.62))
 const second=await open()
 assert.ok(second.pickaxe)
 assert.ok((await trade({...order,version:second.storeVersion})).error)
 socket.emit('store','close')
 await nextState(socket,me=>!me.storeBusy)
 const car=Object.assign(match.cars[0],RIVER_GATE)
 match.mount(p,car)
 socket.emit('action',{type:'quarryTravel'})
 await nextState(socket,me=>me.mission?.quarry)
 Object.assign(car,{x:-504,z:264,y:quarry.y,yaw:-Math.PI/2})
 match.seat(p,car)
 match.park(p)
 Object.assign(p,quarry)
 socket.emit('action',{type:'quarryMine',amount:999999})
 const {me}=await nextState(socket,me=>me.stone>0)
 assert.ok(me.stone>=2&&me.stone<=4)
 socket.emit('action',{type:'quarryStop'})
 await nextState(socket,me=>!me.swing)
 assert.equal(match.publicState(p).stone,undefined)
 assert.equal(match.publicState(p).pickaxe,undefined)
 const gone=once(socket,'disconnect',{signal:AbortSignal.timeout(7000)})
 socket.emit('leave')
 await gone
 const saved=await users.findOne({_id:new ObjectId(owner.id)})
 assert.equal(saved.stone,me.stone)
 assert.equal(saved.pickaxe,true)
 assert.equal(saved.farmStock?.tools?.pickaxe,undefined)
 assert.equal(saved.storeReceipts.filter(row=>row.id===order.id).length,1)
 const {welcome}=await owner.join()
 assert.ok(welcome.me.pickaxe)
 assert.equal(welcome.me.stone,me.stone)
 assert.equal(welcome.me.bag.stone,undefined)
})

test('Huerta · en Todos contra todos el Estanco y Súper M comparten el almacén de la cuenta',integration,async t=>{
 const {account}=await setup(t)
 const {player,open,trade,socket}=await (await account('Vicenta')).join()
 Object.assign(player,estancoPoint(0,-1.62))
 const start=await open()
 assert.equal(start.shop,'estanco')
 const hoe={id:'tool-hoe',count:1,sell:false,version:0}
 const result=await trade(hoe)
 assert.equal(result.coins,start.coins-20)
 assert.equal(result.farmStock.tools.hoe,true)
 socket.emit('store','close')
 await nextState(socket,me=>!me.storeBusy)
 Object.assign(player,storePoint(0,-3))
 const opened=await open()
 assert.equal(opened.shop,'super')
 assert.deepEqual(opened.farmStock,result.farmStock)
 const seed={id:'seed-beans',count:5,sell:false,version:opened.storeVersion}
 const bought=await trade(seed)
 assert.equal(bought.coins,opened.coins-25)
 assert.deepEqual(bought.farmStock,{tools:{hoe:true},seeds:{beans:5}})
 assert.deepEqual(bought.bag,opened.bag)
})

test('Cebos · los dos mostradores cobran 15 por unidad tras A la espera y no venden el de lince',integration,async t=>{
 const {account,users,counter}=await setup(t)
 const ana=await account('Ana')
 const {player,open,trade,socket}=await ana.join()
 // Comprueba los rechazos directamente en la tienda sin agotar el
 // límite de peticiones del socket antes de pasar por los dos mostradores.
 const check=q=>counter.store.trade(ana.id,q,player)
 Object.assign(player,estancoPoint(0,-1.62))
 const start=await open()
 assert.equal(start.shop,'estanco')
 const first=order('boarBait',start.storeVersion)
 assert.match((await check(first)).error,/A la espera/)
 assert.ok((await (await ana.solo(first)).json()).error)
 player.huntUnlocked=true
 player.poachingUnlocked=true
 await users.updateOne({_id:new ObjectId(ana.id)},{$set:{'missions.hunt.runs':1,'missions.poaching.runs':1}})
 assert.match((await check(first)).error,/A la espera/)
 player.ambushUnlocked=true
 assert.ok((await check(first)).error)
 await users.updateOne({_id:new ObjectId(ana.id)},{$set:{'missions.ambush.runs':1}})
 const boar=await trade(first)
 assert.ok(boar.ambushUnlocked)
 assert.equal(boar.coins,start.coins-15)
 assert.equal(boar.bag.boarBait,1)
 assert.ok((await check(first)).error)
 socket.emit('store','close')
 await nextState(socket,me=>!me.storeBusy)
 Object.assign(player,storePoint(0,-3))
 const next=await open()
 assert.equal(next.shop,'super')
 assert.equal(next.ambushUnlocked,true)
 assert.ok((await check(order('lynxBait',next.storeVersion))).error)
 assert.ok((await check(order('boarBait',next.storeVersion,true))).error)
 const deer=await trade(order('deerBait',next.storeVersion))
 assert.equal(deer.coins,start.coins-30)
 assert.deepEqual(deer.bag,{...start.bag,boarBait:1,deerBait:1})
 assert.ok(Math.abs(deer.weight-start.weight-.2)<1e-6)
})

test('A la espera · fabricar y poner un cebo de lince conserva las aves y consume una sola unidad',integration,async t=>{
 const {account,users,match}=await setup(t)
 const ana=await account('Ana'),_id=new ObjectId(ana.id)
 const birds=[rollBird('park','gorrion',()=>0),rollBird('vega','perdiz',()=>0)]
 const completed=['hunt','poaching','ambush','fishing','crayfish','birds','wood']
 await users.updateOne({_id},{$set:{xp:xpForLevel(15),wood:{bench:true,rev:1,logs:0},
  birdGear:{cages:2,birds},...Object.fromEntries(completed.map(id=>['missions.'+id+'.runs',1]))}})
 const {player,vega,socket,welcome}=await ana.join()
 assert.equal(welcome.me.ambushUnlocked,true)
 assert.equal(welcome.me.level,15)
 const craft=()=>vega({type:'wood',op:'craft',kind:'lynxBait',rev:player.wood.rev})
 const made=await craft()
 assert.equal(made.crafted,'lynxBait',made.error)
 const {me}=await nextState(socket,me=>me.bag.lynxBait===1&&!!me.lynxBaitMadeAt)
 assert.deepEqual(me.birdGear.birds,birds)
 const {x,z}=huntTowers[0]
 Object.assign(player,{x:x-20,z,y:vegaHeight(x-20,z),deck:null,yaw:Math.PI/2,jump:0})
 const quota=match.hunting.wild.lynxQuota
 quota.nextAt=Math.ceil(match.now/1000)*1000+120000
 const time=new Date(quota.nextAt).toLocaleTimeString('es-ES',{timeZone:'Europe/Madrid',hourCycle:'h23'})
 const wait=once(socket,'notice',{signal:AbortSignal.timeout(5000)})
 socket.emit('action',{type:'hunt',action:'bait',id:'lynxBait'})
 const [text,duration]=await wait
 assert.ok(text.includes(time),text)
 assert.equal(duration,4000)
 await nextState(socket,me=>!player.trading&&me.bag.lynxBait===1)
 assert.equal((await users.findOne({_id})).lynxBaitDay,undefined)
 quota.nextAt=0
 socket.emit('action',{type:'hunt',action:'bait',id:'lynxBait'})
 await nextState(socket,me=>me.huntWait&&!me.bag.lynxBait)
 assert.equal(match.hunting.wild.lures.get(player.id).species,'lynx')
 assert.match((await craft()).error,/hoy/)
 const user=await users.findOne({_id})
 assert.deepEqual(user.birdGear.birds,birds)
 assert.equal(user.lynxBaitMadeAt,me.lynxBaitMadeAt)
 assert.equal(user.lynxBaitDay,dayAt(match.now))
})

test('Hacha · se compra en Súper M sin parcela y se conserva al volver a entrar',integration,async t=>{
 const {account,users}=await setup(t)
 const ana=await account('Ana')
 await users.updateOne({_id:new ObjectId(ana.id)},{$set:{'missions.wood.runs':1}})
 const {player,welcome,open,trade,socket}=await ana.join()
 assert.ok(!welcome.me.axe)
 Object.assign(player,storePoint(0,-3))
 const start=await open()
 assert.equal(start.woodDone,true)
 const bought=await trade({id:'tool-axe',count:1,sell:false,version:start.storeVersion})
 assert.equal(bought.coins,start.coins-25)
 assert.equal(bought.woodDone,true)
 assert.equal(bought.farmStock.tools.axe,true)
 assert.deepEqual(bought.bag,start.bag)
 await nextState(socket,me=>me.axe)
 const left=once(socket,'disconnect',{signal:AbortSignal.timeout(4000)})
 socket.emit('leave')
 await left
 const back=await ana.join()
 assert.equal(back.welcome.me.axe,true)
 assert.equal(back.welcome.me.woodDone,true)
})

test('Tala · al comprar la motosierra sigue elegida el hacha, el cambio de la mochila persiste al salir',integration,async t=>{
 const {account,users,match}=await setup(t)
 const ana=await account('Silvia',[],1500),_id=new ObjectId(ana.id)
 await users.updateOne({_id},{$set:{'missions.wood.runs':1,'farmStock.tools.axe':true}})
 const {player,welcome,open,trade,socket}=await ana.join()
 assert.equal(welcome.me.woodTool,'axe')
 assert.equal(welcome.me.chainsaw,undefined)
 const equip=tool=>socket.emit('action',{type:'woodTool',tool})
 equip('chainsaw')
 equip('other')
 Object.assign(player,storePoint(0,-3))
 const start=await open()
 assert.equal(player.woodTool,'axe')
 const bought=await trade({id:'tool-chainsaw',count:1,sell:false,version:start.storeVersion})
 assert.equal(bought.coins,start.coins-1500)
 assert.ok(bought.farmStock.tools.chainsaw)
 assert.equal(bought.weight,start.weight)
 await nextState(socket,me=>me.chainsaw&&me.axe&&me.woodTool==='axe')
 assert.equal(match.publicState(player).woodTool,undefined)
 socket.emit('store','close')
 equip('chainsaw')
 await nextState(socket,me=>me.woodTool==='chainsaw')
 assert.equal((await users.findOne({_id})).woodTool,'chainsaw')
 const left=once(socket,'disconnect',{signal:AbortSignal.timeout(4000)})
 socket.emit('leave')
 await left
 const back=await ana.join()
 assert.equal(back.welcome.me.woodTool,'chainsaw')
 back.socket.emit('action',{type:'woodTool',tool:'axe'})
 await nextState(back.socket,me=>me.woodTool==='axe')
 assert.equal((await users.findOne({_id})).woodTool,'axe')
})

test('Mis huertas · el plano permite gestionar dos parcelas desde el pueblo, sin abrir el almacén',integration,async t=>{
 const {account,users}=await setup(t)
 const ana=await account('Ana')
 await users.updateOne({_id:new ObjectId(ana.id)},{$set:{vegaPlots:['V01','V02'],wood:{bench:true,rack:1,rev:1}}})
 const {player,welcome,vega}=await ana.join()
 assert.ok(!inVega(player.x,player.z))
 assert.deepEqual(welcome.me.vegaOwned,['V01','V02'])
 const wood=(op,plot,args)=>vega({type:'wood',op,plot,...args})
 assert.ok((await wood('plan','V03')).error)
 const first=await wood('plan','V01')
 assert.deepEqual(first.farm.furniture,[])
 const placed=await wood('place','V01',{cell:0,kind:'rack',rev:first.wood.rev})
 assert.equal(placed.wood.rack,0)
 assert.ok((await wood('open','V01',{cell:0})).error)
 const moved=await wood('move','V01',{from:0,cell:399,kind:'rack',rev:placed.wood.rev})
 assert.deepEqual(moved.farm.furniture,[{kind:'rack',cell:399,rot:0}])
 const packed=await wood('pack','V01',{cell:399,rev:moved.wood.rev})
 assert.equal(packed.wood.rack,1)
 const other=await wood('place','V02',{cell:14,kind:'rack',rev:packed.wood.rev})
 assert.equal(other.farm.furniture[0].cell,14)
 const saved=await users.findOne({_id:new ObjectId(ana.id)},{projection:{farms:1}})
 assert.deepEqual(saved.farms.V01.furniture,[])
 assert.deepEqual(saved.farms.V02.furniture,other.farm.furniture)
})

test('Gallinero · se fabrica antes del curso, se cuida por estaciones y conserva aves y huevos al moverlo',integration,async t=>{
 const {account,users,match}=await setup(t)
 const owner=await account('Amalia',[],5400),guest=await account('Marisa')
 const _id=new ObjectId(owner.id),plot='V01'
 await users.updateOne({_id},{$set:{
  xp:xpForLevel(12),wood:{bench:true,logs:40,rev:1},henStock:{feed:3},
  'missions.fishing.runs':1,'missions.crayfish.runs':1,'missions.birds.runs':1,'missions.wood.runs':1
 }})
 const {player,vega,socket}=await owner.join()
 const rewards=setupPublicRewards({collection:()=>users})
 const lesson=time=>rewards.hens(owner.id,match.now,randomUUID(),time)
 assert.equal((await lesson(85000)).reward.error,'locked')
 await users.updateOne({_id},{$set:{vegaPlots:[plot]}})
 player.vegaOwned=[plot]
 const wood=(op,rev,args)=>vega({type:'wood',op,plot,kind:'coop',rev,...args})
 const made=await wood('craft',1)
 assert.equal(made.wood.logs,0)
 const placed=await wood('place',made.wood.rev,{cell:0})
 assert.equal(placed.farm.furniture[0].kind,'coop')
 Object.assign(player,axel)
 const hens=(action,args)=>vega({type:'hens',action,...args})
 assert.ok((await hens('info')).error)
 assert.equal((await lesson(80000)).reward.xp,80)
 assert.equal((await lesson(60000)).reward.error,'completed')
 const {missions}=await users.findOne({_id},{projection:{'missions.hens':1}})
 assert.equal(missions.hens.runs,1)
 assert.equal(missions.hens.best,80000)
 assert.equal(missions.hens.receipts.length,1)
 player.hensDone=true
 let state=await hens('info')
 const revision=()=>({plot,cell:state.coops[0].cell,rev:state.coops[0].rev,woodRev:state.woodRev})
 const balance=state.coins
 state=await hens('buy',{...revision(),quantity:3})
 assert.equal(state.coins,balance-3000)
 const visitor=await guest.join()
 assert.equal(visitor.welcome.cabins.V01[0].count,3)
 assert.equal(visitor.welcome.cabins.V01[0].value,undefined)
 const task=(index,cell=0)=>coopTask(coopCenter(plots[0],{cell}),index)
 const care=index=>hens('care',{...revision(),index})
 Object.assign(visitor.player,task(0))
 assert.ok((await visitor.vega({type:'hens',action:'care',...revision(),index:0})).error)
 Object.assign(player,task(0))
 assert.ok((await care(1)).error)
 state=await care(0)
 assert.equal(state.feed,0)
 assert.equal(state.stock,0)
 assert.equal(player.henChore.index,0)
 assert.equal(player.cinematic,true)
 await nextState(socket,me=>!me.henChore&&!me.cinematic)
 Object.assign(player,task(1))
 state=await care(1)
 assert.equal(state.stock,6000)
 assert.equal(state.coops[0].eggs,3)
 await nextState(socket,me=>!me.henChore&&!me.cinematic)
 assert.match((await wood('pack',state.woodRev,{cell:0})).error,/gallinas o huevos/)
 const moved=await wood('move',state.woodRev,{from:0,cell:10})
 assert.ifError(moved.error)
 assert.equal(moved.farm.furniture[0].eggs,3)
 assert.equal(match.wood.cabins.V01[0].cell,10)
 Object.assign(player,task(2,10))
 state=await hens('info')
 state=await care(2)
 assert.equal(state.eggs,3)
 assert.ok(state.value>=15&&state.value<=30)
 assert.equal(match.wood.cabins.V01[0].eggs,0)
 const saved=await users.findOne({_id})
 assert.equal(saved.henStock.value,state.value)
 assert.equal(saved.navaGear.stock.poultry,6000)
 assert.equal(saved.woodStorage.V01[10].hens.lastCare.length,3)
 assert.equal(saved.woodStorage.V01[0],undefined)
})

test('Interior · la visita ve la cabaña decorada sin recibir las fichas del dueño',integration,async t=>{
 const {account,users}=await setup(t)
 const owner=await account('Inés'),guest=await account('Lola')
 const plot=plots[0],cell=2*plot.cols+3
 const catchInfo={hunter:'Ana',at:Date.now()-40000,weight:182.4,zone:'head',damage:0}
 const trophy=makeTrophy({species:'deer',points:12,size:1.52,value:{whole:1000},catchInfo},'head','privado')
 trophy.catchInfo.internal='privado'
 await users.updateOne({_id:new ObjectId(owner.id)},{$set:{
  xp:xpForLevel(16),vegaPlots:[plot.id],wood:{bench:true,logs:212,rev:1},trophies:[trophy]
 }})
 const {player,vega}=await owner.join()
 const wood=(op,args={})=>vega({type:'wood',op,plot:plot.id,rev:player.wood.rev,cell,...args})
 assert.ifError((await wood('craft',{kind:'cabin'})).error)
 assert.ifError((await wood('place',{kind:'cabin'})).error)
 assert.equal((await wood('craft',{kind:'table'})).wood.logs,0)
 assert.ifError((await wood('furnish',{action:'place',area:'floor',slot:1,kind:'table'})).error)
 const visitor=await guest.join()
 assert.equal(visitor.welcome.cabins[plot.id][0].room.floor[1].kind,'table')
 const change=once(visitor.socket,'cabins',{signal:AbortSignal.timeout(4000)})
 const result=await wood('furnish',{action:'mount',area:'walls',slot:0,id:trophy.id})
 assert.ifError(result.error)
 assert.deepEqual(result.room.walls[0],trophy)
 const [{buildings}]=await change
 assert.deepEqual(buildings[0].room.walls[0],{species:'deer',mount:'head',size:1.52,points:12,catchInfo})
 assert.ok((await visitor.vega({type:'wood',op:'room',plot:plot.id,cell})).error)
 assert.deepEqual((await wood('collection')).trophies,[])
})

test('Expositor · los vecinos ven el plumaje y solo el dueño puede sacar el ave con una jaula libre',integration,async t=>{
 const {account,users,match}=await setup(t)
 const owner=await account('Pilar'),guest=await account('Dani')
 const bird=rollBird('vega','privado',()=>.999)
 const plot=plots[0],cell=2*plot.cols+3,spot={x:plot.x+3.5*cellSize,z:plot.z+3*cellSize,y:0}
 await users.updateOne({_id:new ObjectId(owner.id)},{$set:{
  xp:xpForLevel(18),vegaPlots:[plot.id],wood:{bench:true,logs:35,rev:1},birdGear:{cages:1,bait:4,birds:[bird]},
  'missions.fishing.runs':1,'missions.crayfish.runs':1,'missions.birds.runs':1,'missions.wood.runs':1
 }})
 const {player,vega,socket}=await owner.join()
 const wood=(op,args)=>vega({type:'wood',op,plot:plot.id,kind:'aviary',rev:player.wood.rev,cell,...args})
 assert.equal((await wood('craft')).wood.logs,0)
 assert.ifError((await wood('place')).error)
 const visitor=await guest.join()
 assert.deepEqual(visitor.welcome.cabins[plot.id][0].birds,[])
 Object.assign(player,spot)
 Object.assign(visitor.player,spot)
 const change=()=>once(visitor.socket,'cabins',{signal:AbortSignal.timeout(4000)})
 const moving=change(),selection={id:bird.id,count:1}
 assert.ifError((await wood('deposit',selection)).error)
 const [{buildings}]=await moving
 const {species,color,size}=bird
 assert.deepEqual(buildings[0].birds,[{species,color,size}])
 await nextState(socket,me=>me.birdGear.birds.length===0)
 assert.ok((await visitor.vega({type:'wood',op:'withdraw',cell,plot:plot.id,rev:player.wood.rev,...selection})).error)
 const rotating=change()
 assert.ifError((await wood('move',{from:cell,rot:1})).error)
 assert.equal((await rotating)[0].buildings[0].rot,1)
 match.birds.sticks.set('palo',{...spot,owner:owner.id,busy:true})
 const panel=await wood('open')
 assert.equal(panel.reserved,1)
 assert.ok(panel.inside[0].blocked)
 assert.match((await wood('withdraw',{...selection,reserved:0,cages:3})).error,/jaula/)
 match.birds.sticks.delete('palo')
 const taking=change()
 assert.ifError((await wood('withdraw',selection)).error)
 assert.deepEqual((await taking)[0].buildings[0].birds,[])
 const {me}=await nextState(socket,me=>me.birdGear.birds.length===1)
 assert.deepEqual(me.birdGear,{cages:1,bait:4,birds:[bird]})
})

test('Cabaña · los visitantes reciben su posición al entrar, al trasladarla y al recogerla',integration,async t=>{
 const {account,users,match}=await setup(t)
 const owner=await account('Ana'),guest=await account('Bea')
 await users.updateOne({_id:new ObjectId(owner.id)},{$set:{
  xp:xpForLevel(15),vegaPlots:['V01'],wood:{logs:200,bench:true,rev:1}
 }})
 const {welcome,vega,player}=await owner.join()
 assert.equal(welcome.me.woodLevel,15)
 const wood=(op,rev,args)=>vega({type:'wood',op,plot:'V01',kind:'cabin',rev,...args})
 const made=await wood('craft',1)
 assert.equal(made.wood.logs,0)
 const placed=await wood('place',made.wood.rev,{cell:0})
 const visitor=await guest.join()
 const [plot]=plots
 const first={cell:0,x:plot.x+2.5*cellSize,z:plot.z+2.5*cellSize}
 assert.deepEqual(visitor.welcome.cabins,{V01:[first]})
 assert.strictEqual(player.cabins,match.wood.cabins)
 assert.strictEqual(visitor.player.cabins,player.cabins)
 const change=()=>once(visitor.socket,'cabins',{signal:AbortSignal.timeout(4000)})
 const moving=change()
 const moved=await wood('move',placed.wood.rev,{from:0,cell:10})
 assert.deepEqual(await moving,[{plot:'V01',buildings:[{...first,cell:10,x:first.x+10*cellSize}]}])
 const packing=change()
 const packed=await wood('pack',moved.wood.rev,{cell:10})
 assert.equal(packed.wood.cabin,1)
 assert.deepEqual(await packing,[{plot:'V01',buildings:[]}])
 assert.deepEqual(visitor.player.cabins,{})
})

test('Vega · titularidad, compra en el tablón, ramal y alcance de la herramienta en la sala',integration,async t=>{
 const {account,users}=await setup(t)
 const ana=await account('Ana',[],1000),bea=await account('Bea',[],1000)
 const [first,second]=plots,plot=first.id
 const order={type:'buy',plot,price:first.price}
 const travel={type:'travel',to:'vega'}
 await users.updateOne({_id:new ObjectId(ana.id)},{$set:{'farmStock.tools.hoe':true}})
 const {player,vega}=await ana.join()
 assert.equal((await ana.vega(order)).status,404)
 Object.assign(player,storePoint(0,-3))
 assert.ok((await vega(order)).error)
 Object.assign(player,hallNotice)
 assert.ok((await vega(travel)).error)
 const deed=await vega(order)
 assert.deepEqual(deed.owned,[plot])
 assert.equal(deed.gift,true)
 assert.ok(['red','blue','black'].includes(deed.vespino))
 assert.equal(deed.coins,1001-first.price) // Bono diario al entrar.
 const other=await bea.join()
 Object.assign(other.player,hallNotice)
 assert.ok((await other.vega(order)).error)
 Object.assign(other.player,vegaTurn)
 assert.ok((await other.vega(travel)).point)
 assert.ok((await other.vega({type:'travel',to:plot})).error)
 Object.assign(other.player,first.inside)
 assert.ok((await other.vega({type:'field',plot})).error)
 Object.assign(player,vegaTurn)
 const arrival=await vega(travel)
 assert.ok(inVega(arrival.point.x,arrival.point.z))
 assert.equal(arrival.vespino,deed.vespino)
 assert.ok((await vega({type:'travel',to:second.id})).error)
 const atGate=await vega({type:'travel',to:plot})
 assert.equal(atGate.point.x,first.gate.x)
 const work={type:'field',plot,action:'till',rev:0,index:0}
 assert.ok((await vega(work)).error) // Desde el camino.
 Object.assign(player,first.inside)
 assert.match((await vega({...work,x:first.x,z:first.z})).error,/Acércate/)
 assert.equal(player.farmGesture,undefined)
 Object.assign(player,{x:first.x+cellSize/2,z:first.z+cellSize/2})
 assert.equal((await vega(work)).farm.cells[0].type,'soil')
 assert.equal(player.farmGesture.action,'till')
})

test('Vespino personal · autorización, daños, recuperación, viaje y desconexión',integration,async t=>{
 const {account,match}=await setup(t)
 const owner=await account('Olga',[],500),visitor=await account('Lucas')
 const {player:p,vega,socket}=await owner.join()
 const [plot]=plots
 Object.assign(p,hallNotice)
 const deed=await vega({type:'buy',plot:plot.id,price:plot.price})
 const collect={type:'bike',owner:visitor.id,vespino:'pink'}
 assert.ok((await vega(collect)).error)
 Object.assign(p,bikeParks[0].spaces[0])
 match.bless(p)
 assert.match((await vega(collect)).error,/bendecido/)
 match.blessings.delete(p.id)
 assert.equal((await vega(collect)).vespino,deed.vespino)
 const bike=p.vehicle
 assert.equal(bike.owner,p.id)
 assert.equal(bike.driver,p.id)
 assert.ok((await vega(collect)).error)
 match.park(p)
 assert.equal(bike.returnAt,undefined)
 const other=await visitor.join()
 assert.equal(other.welcome.cars.find(c=>c.id===bike.id).vespino,deed.vespino)
 Object.assign(other.player,{x:p.x,z:p.z,y:p.y})
 assert.ok((await other.vega(collect)).error)
 match.action(other.player,{type:'enter',id:bike.id})
 assert.ok(!other.player.vehicle)
 match.harmCar(bike,500,other.player)
 assert.equal(bike.destroyed,false)
 assert.equal(bike.integrity,100)
 match.action(p,{type:'enter',id:bike.id})
 assert.equal(p.vehicle,bike)
 Object.assign(bike,vegaTurn)
 match.seat(p,bike)
 assert.ok(atEntry((await vega({type:'travel',to:'vega'})).point))
 assert.equal(p.vehicle,bike)
 assert.equal(bike.x,p.x)
 const gate=await vega({type:'travel',to:plot.id})
 assert.equal(gate.point.z,plot.gate.z)
 assert.equal(bike.z,p.z)
 match.park(p)
 Object.assign(p,bikeParks[1].spaces[0])
 assert.equal((await vega(collect)).vespino,deed.vespino)
 assert.equal(p.vehicle,bike)
 assert.equal(bikeParkAt(bike),bikeParks[1])
 assert.equal(match.cars.filter(c=>c.owner===p.id&&c.vespino).length,1)
 const removed=new Promise(resolve=>other.socket.on('parked',c=>{if(c.id===bike.id&&c.removed)resolve()}))
 socket.disconnect()
 await removed
 assert.ok(!match.cars.includes(bike))
 const again=await owner.join()
 Object.assign(again.player,bikeParks[0].spaces[0])
 assert.equal((await again.vega(collect)).vespino,deed.vespino)
})

test('Alguacil · habla en su puerta, cobra solo la leña entregada y no repite el pago al saltar',integration,async t=>{
 const {account,match,users}=await setup(t)
 const owner=await account('Rita')
 const key={_id:new ObjectId(owner.id)},wood={logs:16,rev:3,bench:true}
 const previous={at:Date.now()-86400000,label:'Alguacil · Venta de leña · 7 troncos',amount:7}
 await users.updateOne(key,{$set:{wood,woodStorage:{V01:{0:{logs:34}}}},$push:{walletPending:previous}})
 const {player:p,vega}=await owner.join()
 await match.publicCoins.pending.get(owner.id)
 const before=p.wallet
 const talk={type:'woodSale',op:'talk'}
 const sell={type:'woodSale',op:'sell',rev:3,count:7,price:200}
 Object.assign(p,hallNotice)
 assert.ok((await vega(talk)).error)
 assert.ok((await vega(sell)).error)
 Object.assign(p,woodBuyer)
 assert.ok((await vega(talk)).offer)
 assert.equal(p.cinematic,true)
 assert.equal(p.woodSale.phase,'offer')
 match.action(p,{type:'missionSkip'})
 assert.ok(!p.cinematic)
 assert.equal(p.wood.logs,16)
 assert.ok((await vega({...sell,count:17})).error)
 assert.ok((await vega({...sell,count:.5})).error)
 const result=await vega(sell)
 assert.equal(result.count,7)
 assert.equal(result.amount,14,result.error)
 assert.equal(p.wallet,before+14)
 assert.equal(p.woodSale.phase,'sold')
 assert.equal(p.woodSale.count,7)
 assert.equal(p.woodSale.amount,14)
 assert.equal(p.cinematic,true)
 match.action(p,{type:'missionSkip'})
 assert.equal(p.cinematic,false)
 assert.ok((await vega(sell)).error)
 const saved=await users.findOne(key)
 assert.equal(saved.coins,before+14)
 assert.equal(saved.woodStorage.V01[0].logs,34)
 assert.deepEqual(saved.wood,{...wood,rev:4,logs:9})
 assert.equal(p.wood.logs,9)
 const history=await owner.wallet()
 assert.equal(history.balance,before+14)
 assert.deepEqual(history.items.filter(l=>l.label.includes('Venta de leña')).map(l=>l.amount),[14,7])
})

test('Alguacil · la escena termina sola y no se vende madera que ya se ha gastado',integration,async t=>{
 const {account,match,users}=await setup(t)
 const owner=await account('Belen'),key={_id:new ObjectId(owner.id)}
 await users.updateOne(key,{$set:{wood:{logs:40,rev:1}}})
 const {player:p,vega}=await owner.join()
 Object.assign(p,woodBuyer)
 assert.ok((await vega({type:'woodSale',op:'talk'})).offer)
 p.woodSale.since-=woodSaleMs(p.woodSale)
 match.wood.step(p)
 assert.ok(!p.cinematic&&!p.woodSale)
 await users.updateOne(key,{$inc:{'wood.logs':-20,'wood.rev':1}})
 assert.ok((await vega({type:'woodSale',op:'sell',rev:1,count:40})).error)
 assert.equal(p.wood.logs,20)
 assert.equal((await vega({type:'woodSale',op:'sell',rev:2,count:20})).amount,40)
 p.woodSale.since-=woodSaleMs(p.woodSale)
 match.wood.step(p)
 assert.ok(!p.cinematic&&!p.woodSale)
 assert.equal(p.wood.logs,0)
})

test('Alguacil · el carro viaja a la Vega, conserva la carga y paga solo al volver a su puerta',integration,async t=>{
 const {account,match,users}=await setup(t)
 const owner=await account('Lenadora'),key={_id:new ObjectId(owner.id)}
 await users.updateOne(key,{$set:{wood:{logs:12,rev:1,bench:true}}})
 const {player:p,vega,socket}=await owner.join()
 const trade=(op,rev=p.wood.rev)=>vega({type:'woodSale',op,rev,count:999,price:2000})
 // El saludo puede llegar antes del abono diario de entrada.
 await match.publicCoins.flush()
 const before=p.wallet
 assert.ok(Number.isFinite(before))
 assert.ok((await trade('borrow')).error)
 Object.assign(p,woodBuyer)
 assert.ok((await trade('borrow')).message)
 const truck=truckFor(match.cars,p.id)
 assert.ok(truckAtBuyer(truck))
 assert.ok((await trade('load')).error)
 assert.ok((await trade('borrow')).message)
 assert.equal(truckFor(match.cars,p.id),truck)
 Object.assign(truck,vegaTurn)
 match.mount(p,truck)
 const trip=await vega({type:'travel',to:'vega'})
 assert.ok(trip.point&&inVega(p.x,p.z),trip.error)
 match.park(p)
 const beside=trailerPoint(truck)
 beside.x+=1.55
 Object.assign(p,beside)
 const guest=await (await account('Vecino')).join()
 Object.assign(guest.player,beside)
 assert.ok((await guest.vega({type:'woodSale',op:'unload',rev:1})).error)
 const loaded=await trade('load')
 assert.equal(loaded.count,12,loaded.error)
 assert.equal(p.wood.logs,0)
 assert.equal(truck.logs,12)
 assert.equal(p.wood.inTown,undefined)
 assert.ok((await trade('load',1)).error)
 // Un usuario tiene tiempo entre aperturas del panel. Respetar también
 // en la prueba el límite de peticiones del socket.
 await new Promise(resolve=>setTimeout(resolve,1100))
 p.bag.medkit=10
 const free=logSpace(p)
 assert.ok(free>0&&free<12)
 assert.equal((await trade('unload')).count,free)
 assert.equal(p.wood.logs,free)
 assert.equal(truck.logs,12-free)
 assert.ok((await trade('unload')).error)
 const againLoaded=await trade('load')
 assert.equal(againLoaded.count,free,againLoaded.error)
 Object.assign(p,woodBuyer)
 assert.ok((await trade('borrow')).error)
 assert.ok((await trade('sellTrailer')).error)
 assert.equal(p.wallet,before)
 const removed=once(guest.socket,'parked',{signal:AbortSignal.timeout(3000)})
 socket.disconnect()
 await removed
 assert.ok(!truckFor(match.cars,p.id))
 const next=await owner.join()
 const again=truckFor(match.cars,p.id)
 assert.ok(inVega(again.x,again.z))
 for(const field of ['x','z','yaw','trailerYaw'])assert.equal(again[field],truck[field])
 assert.equal(again.logs,12)
 match.mount(next.player,again)
 const back=await next.vega({type:'travel',to:'town'})
 assert.ok(back.point&&!inVega(next.player.x,next.player.z),back.error)
 match.park(next.player)
 Object.assign(again,{x:woodBuyer.x+5,z:woodBuyer.z+4})
 Object.assign(next.player,woodBuyer)
 assert.ok((await next.vega({type:'woodSale',op:'return'})).error)
 const sell={type:'woodSale',op:'sellTrailer',rev:next.player.wood.rev,count:900,price:900}
 const receipt=await next.vega(sell)
 assert.equal(receipt.amount,24,receipt.error)
 assert.equal(receipt.count,12)
 assert.equal(next.player.woodSale.amount,24)
 assert.equal(again.logs,0)
 assert.equal(next.player.wallet,before+24)
 match.action(next.player,{type:'missionSkip'})
 assert.ok((await next.vega(sell)).error)
 assert.ok((await next.vega({type:'woodSale',op:'return'})).message)
 assert.ok(!truckFor(match.cars,p.id))
 const saved=await users.findOne(key)
 assert.equal(saved.wood.logs+saved.wood.trailer,0)
 assert.equal(saved.coins,before+24)
 assert.deepEqual(saved.walletPending.filter(l=>l.label.includes('remolque')).map(l=>l.amount),[24])
})

test('Alguacil · tope del remolque y mesa junto al carro para la cabaña de 200 troncos',integration,async t=>{
 const {account,match,users}=await setup(t)
 const owner=await account('Ramona'),key={_id:new ObjectId(owner.id)}
 await users.updateOne(key,{$set:{xp:xpForLevel(15),wood:{logs:10,rev:6,bench:true,trailer:truckCapacity-3,inTown:true}}})
 const {player:p,vega}=await owner.join()
 const car=truckFor(match.cars,p.id)
 Object.assign(p,woodBuyer)
 const craft={type:'wood',op:'craft',kind:'cabin',useStock:true}
 assert.ok((await vega({...craft,rev:6})).error)
 const beside=trailerPoint(car)
 Object.assign(p,{...beside,x:beside.x+1.6})
 const transfer=await vega({type:'woodSale',op:'load',rev:6})
 assert.equal(transfer.count,3,transfer.error)
 assert.equal(car.logs,truckCapacity)
 assert.equal(p.wood.logs,7)
 assert.ok((await vega({type:'woodSale',op:'load',rev:7})).error)
 assert.equal((await vega({type:'wood',op:'list',useStock:true})).nearbyLogs,truckCapacity)
 const result=await vega({...craft,rev:7})
 assert.equal(result.crafted,'cabin',result.error)
 assert.equal(car.logs,truckCapacity+7-200)
 assert.equal(p.wood.logs,0)
 assert.equal((await users.findOne(key)).wood.trailer,car.logs)
})

test('Vespino · una sola moto en ambos extremos de Vega y Nava y en los accesos del Cubillo',integration,async t=>{
 const {account,match,users}=await setup(t)
 const owner=await account('Basilio')
 await users.updateOne({_id:new ObjectId(owner.id)},{$set:{vespino:'red'}})
 const {player:p,vega}=await owner.join()
 let bike
 for(const park of [...vegaBikeParks,...navaBikeParks,...cubilloBikeParks]){
  Object.assign(p,park.spaces[0])
  const result=await vega({type:'bike'})
  assert.equal(result.vespino,'red',result.error)
  bike??=p.vehicle
  assert.equal(p.vehicle,bike)
  assert.equal(bikeParkAt(bike),park)
  match.park(p)
 }
})

test('Vespino · se recupera la misma moto en el aparcamiento local y se respeta el aforo',integration,async t=>{
 const {account,match,users}=await setup(t)
 const owner=await account('Violeta')
 await users.updateOne({_id:new ObjectId(owner.id)},{$set:{vespino:'red'}})
 const {player:p,vega}=await owner.join()
 let bike
 for(const park of bikeParks){
  Object.assign(p,park.spaces[0])
  // El servidor decide dónde aparece, aunque se envíe otra ubicación.
  const result=await vega({type:'bike',park:0})
  assert.equal(result.vespino,'red',result.error)
  bike??=p.vehicle
  assert.equal(p.vehicle,bike)
  assert.equal(bikeParkAt(bike),park)
  assert.equal(match.cars.filter(c=>c.owner===p.id&&c.vespino).length,1)
  match.park(p)
 }
 const full=bikeParks[2]
 Object.assign(p,full.spaces[0])
 const blockers=full.spaces.map((space,i)=>({...bike,...space,id:'moto'+i,owner:'otro'+i}))
 match.cars.push(...blockers)
 assert.match((await vega({type:'bike'})).error,/salida libre/)
 assert.equal(bikeParkAt(bike),bikeParks[3])
 match.cars.pop()
 assert.equal((await vega({type:'bike'})).vespino,'red')
 assert.equal(p.vehicle,bike)
 assert.equal(bike.x,full.spaces.at(-1).x)
})

test('La Nava · regreso a Robledo por menú desde el secano a pie y con vehículo',integration,async t=>{
 const {account,users,match}=await setup(t)
 const owner=await account('Viajero')
 await users.updateOne({_id:new ObjectId(owner.id)},{$set:{'missions.nava.runs':1}})
 const {player:p,vega}=await owner.join()
 const home=()=>vega({type:'travel',to:'town'})
 Object.assign(p,navaWorkExit(navaPlots[7]))
 assert.ok(inNava(p.x,p.z))
 assert.ok((await home()).point)
 assert.ok(!inNava(p.x,p.z))
 assert.ok(Math.hypot(p.x-townReturn.x,p.z-townReturn.z)<8)
 const car=match.cars[0]
 Object.assign(car,navaWorkExit(navaPlots[16]),{integrity:70})
 match.mount(p,car)
 assert.ok((await home()).point)
 assert.equal(p.vehicle,car)
 assert.equal(car.integrity,70)
 assert.ok(Math.hypot(car.x-townReturn.x,car.z-townReturn.z)<8)
})

test('Vega · viaja el mismo turismo, conserva los daños y puede volver si hay otro en la salida',integration,async t=>{
 const {account,match}=await setup(t)
 const {player:p,vega}=await (await account('Pedro')).join()
 const [car,other]=match.cars
 Object.assign(car,vegaTurn,{integrity:63,speed:5})
 match.mount(p,car)
 assert.ok(atTurn(p))
 assert.ok(atEntry((await vega({type:'travel',to:'vega'})).point))
 assert.equal(p.vehicle,car)
 assert.equal(car.speed,0)
 assert.equal(car.integrity,63)
 assert.equal(car.driver,p.id)
 assert.equal(car.z,p.z)
 match.park(p)
 car.returnAt=match.now
 match.step(.02,match.now+20)
 assert.ok(atEntry(car))
 match.enter(p,car.id)
 assert.equal(p.vehicle,car)
 Object.assign(other,townReturn,{yaw:townReturn.yaw+Math.PI})
 const arrival=await vega({type:'travel',to:'town'})
 assert.ok(arrival.point&&!inVega(p.x,p.z))
 assert.ok(Math.hypot(car.x-other.x,car.z-other.z)>1.9)
 assert.equal(car.driver,p.id)
 assert.equal(car.integrity,63)
 assert.equal(car.z,p.z)
 assert.equal(car.x,p.x)
})

test('Vega · ni la cola ni el Duelo por equipos dan acceso por socket o por Individual',integration,async t=>{
 const {account}=await setup(t)
 const owner=await account('Violeta',[],1000)
 const buy={type:'buy',plot:plots[0].id,price:plots[0].price}
 const a=await owner.join('duel')
 assert.ok((await a.vega(buy)).error)
 assert.equal((await owner.vega(buy)).status,404)
 const b=await (await account('Marta')).join('duel')
 const signal=AbortSignal.timeout(6000)
 const ready=new Promise((resolve,reject)=>{
  const check=queue=>{
   if(!queue.players.every(p=>p.ready))return
   a.socket.off('duel:queue',check)
   resolve()
  }
  a.socket.on('duel:queue',check)
  signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
 })
 a.socket.emit('duel:ready')
 b.socket.emit('duel:ready')
 await ready
 const welcome=once(a.socket,'welcome',{signal})
 a.socket.emit('duel:start')
 await welcome
 assert.ok((await a.vega({type:'travel',to:'vega'})).error)
 assert.ok((await a.vega(buy)).error)
 assert.equal((await owner.vega(buy)).status,404)
 assert.equal((await owner.profile()).coins,1000)
})

test('El vestuario comprueba las compras y guarda accesorios, avatar y skins sin cobrar de nuevo',integration,async t=>{
 const {post,account}=await setup(t)
 const mag='pistol-mag',equippedSkins={pistol:'pistol-clay'}
 const avatar={body:0,hair:0,hairColor:0,skin:0,outfit:0,glasses:0}
 const {solo,save,profile}=await account('Julia',[equippedSkins.pistol])
 const change={avatar,equippedSkins,disabledUpgrades:[mag]}
 assert.equal((await post('avatar',change)).status,401)
 assert.equal((await save(change)).status,403)
 const purchase=await (await solo(order(mag,0))).json()
 assert.deepEqual(purchase.storeUpgrades,[mag])
 for(const disabledUpgrades of [null,mag,{},['light'],['desconocido'],[mag,mag],[{id:mag}]]){
  assert.equal((await save({...change,disabledUpgrades})).status,400)
 }
 assert.equal((await save({...change,disabledUpgrades:[mag,'rifle-mag']})).status,403)
 assert.equal((await save({...change,storeUpgrades:['rifle-mag']})).status,400)
 assert.equal((await save({...change,equippedSkins:{pistol:'pistol-night'}})).status,403)
 const original=await profile()
 assert.equal(original.avatar,undefined)
 assert.deepEqual(original.disabledUpgrades??[],[])
 assert.deepEqual(original.storeUpgrades,[mag])
 const saved=await save(change)
 assert.equal(saved.status,200)
 const {user}=await saved.json()
 assert.deepEqual(user.avatar,avatar)
 assert.deepEqual(user.equippedSkins,equippedSkins)
 assert.deepEqual(user.disabledUpgrades,[mag])
 // Clientes anteriores envían el avatar plano o solo los acabados.
 const haircut={...avatar,hair:1}
 assert.equal((await save(haircut)).status,200)
 assert.equal((await save({equippedSkins})).status,200)
 assert.deepEqual((await profile()).disabledUpgrades,[mag])
 assert.equal((await save({equippedSkins,disabledUpgrades:[]})).status,200)
 const current=await profile()
 assert.deepEqual(current.avatar,haircut)
 assert.deepEqual(current.equippedSkins,equippedSkins)
 assert.deepEqual(current.disabledUpgrades??[],[])
 assert.deepEqual(current.storeUpgrades,[mag])
 assert.equal(current.coins,purchase.coins)
})

test('Una mejora quitada sigue comprada al entrar en la sala y adquirir otra en el mostrador',integration,async t=>{
 const {account}=await setup(t)
 const {solo,save,profile,join}=await account('Nerea')
 const mag='pistol-mag',scope='pistol-scope'
 const select=disabledUpgrades=>save({equippedSkins:{},disabledUpgrades})
 await solo(order(mag,0))
 assert.equal((await select([mag])).status,200)
 assert.equal((await profile()).avatar,undefined)
 const shop=await (await solo()).json()
 assert.deepEqual(shop.storeUpgrades,[mag])
 assert.deepEqual(shop.disabledUpgrades,[mag])
 const {player,welcome,open,trade,socket}=await join()
 assert.deepEqual(welcome.me.storeUpgrades??[],[])
 Object.assign(player,storePoint(0,-3))
 const opened=await open()
 assert.deepEqual(opened.storeUpgrades,[mag])
 assert.deepEqual(opened.disabledUpgrades,[mag])
 const again=await trade(order(mag,opened.storeVersion))
 assert.ok(again.error)
 assert.equal(again.coins,opened.coins)
 const bought=await trade(order(scope,opened.storeVersion))
 assert.deepEqual(bought.storeUpgrades,[mag,scope])
 assert.deepEqual(bought.disabledUpgrades,[mag])
 assert.equal(bought.coins,opened.coins-OFFERS.find(o=>o.id===scope).price)
 const state=await nextState(socket,me=>me.storeUpgrades?.includes(scope))
 assert.deepEqual(state.me.storeUpgrades,[scope])
 socket.emit('store','close')
 await nextState(socket,me=>!me.storeBusy)
 // Guardar desde otra pestaña actualiza las armas en la partida abierta.
 assert.equal((await select([scope])).status,200)
 const updated=await nextState(socket,me=>me.storeUpgrades?.includes(mag))
 assert.deepEqual(updated.me.storeUpgrades,[mag])
 const current=await profile()
 assert.deepEqual(current.storeUpgrades,[mag,scope])
 assert.deepEqual(current.disabledUpgrades,[scope])
 assert.equal(current.coins,bought.coins)
})

test('Dos jugadores comparten la tienda, ven la caja ocupada y compran o venden por turnos',integration,async t=>{
 const {account}=await setup(t)
 const alice=await account('Alicia'),bob=await account('Bruno')
 const a=await alice.join(),b=await bob.join()
 Object.assign(a.player,storePoint(-1,-3))
 Object.assign(b.player,storePoint(1,-3))
 assert.ok(atCounter(a.player)&&atCounter(b.player))
 b.player.bag.light=65
 const opened=await a.open()
 assert.equal(opened.coins,101) // El bono diario se confirma antes de abrir la caja.
 const state=await nextState(b.socket,me=>me.storeBusy)
 const other=state.players.find(p=>p.id===alice.id)
 assert.ok(other&&atCounter(other))
 assert.equal(other.wallet,undefined)
 assert.equal(other.bag,undefined)
 assert.deepEqual(await b.open(),{error:'Tendero ocupado',closed:true})
 assert.ok((await b.trade(order('light',0,true))).error)
 assert.equal(b.player.bag.light,65)
 const buy=order('heavy',opened.storeVersion)
 const bought=await a.trade(buy)
 assert.equal(bought.coins,100)
 assert.equal(bought.bag.heavy,30)
 const repeated=await a.trade(buy)
 assert.ok(repeated.error)
 assert.equal(repeated.storeVersion,1)
 assert.equal(a.player.bag.heavy,30)
 a.socket.emit('store','close')
 await nextState(b.socket,me=>!me.storeBusy)
 const second=await b.open()
 assert.equal(second.coins,101)
 const sale=await b.trade(order('light',second.storeVersion,true))
 assert.equal(sale.coins,102)
 assert.equal(sale.bag.light,5)
 await nextState(b.socket,me=>me.wallet===102&&me.bag.light===5)
 assert.equal((await bob.profile()).coins,102)
 assert.equal((await alice.profile()).coins,100)
 b.socket.disconnect()
 await nextState(a.socket,me=>!me.storeBusy)
 assert.equal((await a.open()).coins,100)
})

test('El mostrador bloquea pedidos a distancia, sin turno o desde Duelo por equipos',integration,async t=>{
 const {account}=await setup(t)
 const player=await account('Diana')
 const client=await player.join()
 Object.assign(client.player,storePoint(0,2))
 assert.ok((await client.open()).closed)
 Object.assign(client.player,storePoint(0,-3))
 assert.ok((await client.trade(order('light',0))).closed)
 const state=await client.open()
 const closed=once(client.socket,'storeClosed',{signal:AbortSignal.timeout(4000)})
 Object.assign(client.player,storePoint(0,2))
 await closed
 assert.ok((await client.trade(order('light',0))).closed)
 assert.equal((await player.profile()).coins,state.coins)
 const queued=await (await account('Elena')).join('duel')
 assert.ok((await queued.open()).closed)
 assert.ok((await queued.trade(order('light',0))).closed)
})

test('Estanco · las dos tiendas atienden a la vez y verifican el catálogo desde la posición del jugador',integration,async t=>{
 const {account,match}=await setup(t)
 const [a,b,c]=await Promise.all(['Pepe','María','Pilar'].map(async name=>(await account(name)).join()))
 Object.assign(a.player,estancoPoint(0,-1.62))
 Object.assign(b.player,storePoint(0,-3))
 Object.assign(c.player,estancoPoint(-.5,-1.62))
 const [one,two]=await Promise.all([a.open(),b.open()])
 assert.equal(one.shop,'estanco')
 assert.equal(two.shop,'super')
 assert.equal((await c.open()).error,'Tendero ocupado')
 assert.equal(match.privateState(c.player).storeBusy,true)
 const rejected=await a.trade(order('pistol-scope',0))
 assert.ok(rejected.error)
 assert.equal(rejected.coins,one.coins)
 const denied=await b.trade(order('cigarette',0))
 assert.ok(denied.error)
 assert.equal(denied.coins,two.coins)
 const pack=await a.trade(order('cigarette',0))
 assert.equal(pack.coins,one.coins-1)
 const cigar=await a.trade(order('cigar',1))
 assert.equal(cigar.coins,one.coins-3)
 assert.deepEqual(cigar.bag,{cigarette:1,cigar:1})
 a.socket.emit('store','close')
 await nextState(c.socket,me=>!me.storeBusy)
 c.player.bag.light=60
 const third=await c.open()
 assert.equal(third.shop,'estanco')
 const sale=await c.trade(order('light',0,true))
 assert.equal(sale.coins,third.coins+1)
 assert.equal(sale.bag.light,undefined)
 const upgrade=await c.trade(order('pistol-reload',1))
 assert.equal(upgrade.coins,third.coins+1-42)
 assert.deepEqual(upgrade.storeUpgrades,['pistol-reload'])
 assert.deepEqual(match.privateState(c.player).storeUpgrades,['pistol-reload'])
 assert.equal((await b.trade(order('immunity',0))).bag.immunity,1)
 a.player.shieldUntil=0
 a.socket.emit('action',{type:'use',item:'cigar'})
 const {me}=await nextState(a.socket,me=>me.smoke)
 assert.equal(me.hp,90)
 assert.equal(me.bag.cigar,undefined)
 const seen=await nextState(c.socket,()=>true)
 const smoking=seen.players.find(p=>p.id===a.player.id)
 assert.deepEqual(smoking.smoke,me.smoke)
 assert.equal(smoking.weapon,null)
 assert.equal(smoking.bag,undefined)
})

test('Estanco · Individual compra mejoras de su catálogo y conserva la selección al entrar en la sala',integration,async t=>{
 const {account}=await setup(t)
 const ana=await account('Amalia')
 for(const id of ['cigarette','cigar','pistol-scope'])assert.ok((await (await ana.solo(order(id,0),'estanco')).json()).error)
 const gear=await (await ana.solo(order('pistol-grip',0),'estanco')).json()
 assert.equal(gear.coins,64)
 assert.deepEqual(gear.storeUpgrades,['pistol-grip'])
 assert.equal((await ana.save({equippedSkins:{},disabledUpgrades:['pistol-grip']})).status,200)
 const {welcome}=await ana.join()
 assert.equal(welcome.me.storeUpgrades,undefined)
 assert.deepEqual((await ana.profile()).storeUpgrades,['pistol-grip'])
})

test('Dos aperturas simultáneas dan un solo turno y su caducidad deja libre la caja',integration,async t=>{
 const {account,counter}=await setup(t)
 const clients=await Promise.all(['Gema','Hugo'].map(async name=>(await account(name)).join()))
 clients.forEach(({player},i)=>Object.assign(player,storePoint(i,-3)))
 const results=await Promise.all(clients.map(c=>c.open()))
 assert.equal(results.filter(r=>!r.error).length,1)
 const winner=results.findIndex(r=>!r.error)
 assert.equal(results[1-winner].error,'Tendero ocupado')
 const closed=once(clients[winner].socket,'storeClosed',{signal:AbortSignal.timeout(4000)})
 counter.desks.super.until=Date.now()-1
 await closed
 assert.equal((await clients[1-winner].open()).coins,101)
})

test('Si el jugador sale durante una venta, el botín no incluye las balas ya vendidas',integration,async t=>{
 const {account,counter,match}=await setup(t)
 const ana=await account('Ana')
 const client=await ana.join()
 Object.assign(client.player,storePoint(0,-3))
 client.player.bag.light=65
 const state=await client.open()
 // Retrasar solo la confirmación. La venta se ejecuta en MongoDB y la
 // salida llega por el socket antes de que la sala confirme el nuevo saldo.
 const trade=counter.store.trade,release=Promise.withResolvers()
 counter.store.trade=async(...args)=>{
  const result=await trade(...args)
  await release.promise
  return result
 }
 try{
  client.socket.emit('store','trade',order('light',state.storeVersion,true),()=>{})
  await nextState(client.socket,me=>me.bag.light===5)
  const left=once(client.socket,'disconnect',{signal:AbortSignal.timeout(4000)})
  client.socket.emit('leave')
  await left
  assert.equal(counter.desks.super.owner,null)
 }finally{release.resolve()}
 await match.publicCoins.flush()
 const loot=[...match.loot.values()].filter(item=>!item.base&&item.item==='light')
 assert.deepEqual(loot.map(item=>item.count),[5])
 assert.ok(storeLocal(loot[0]).z>0,'El botín se puede recoger en la calle')
 assert.equal((await ana.profile()).coins,state.coins+1)
})

test('Taxidermia · aprender sin pieza, saltar una sola vez, disecar caza menor y conservar la venta',integration,async t=>{
 const {account,users,match}=await setup(t)
 const ana=await account('Ana'),_id=new ObjectId(ana.id)
 await users.updateOne({_id},{$set:{'missions.hunt.runs':1,'missions.poaching.runs':1,'missions.ambush.runs':1}})
 const {player:p,socket}=await ana.join()
 const act=(action,id,mount)=>match.action(p,{type:'hunt',action,id,mount})
 const skip=()=>match.action(p,{type:'missionSkip'})
 act('taxidermyIntro')
 assert.equal(p.hunterSale,undefined)
 Object.assign(p,huntHouse,{deck:null,jump:0})
 socket.emit('action',{type:'hunt',action:'taxidermyIntro'})
 const intro=await nextState(socket,me=>me.mission?.phase==='taxidermyIntro')
 assert.ok(intro.me.cinematic)
 assert.equal(intro.me.mission.animal,undefined)
 act('taxidermyIntro')
 act('taxidermy','inventada','whole')
 skip()
 skip()
 act('taxidermyIntro')
 await nextState(socket,me=>me.taxidermySeen&&!me.mission)
 assert.equal((await users.findOne({_id})).taxidermySeen,true)
 act('taxidermyIntro')
 assert.equal(p.hunterSale,undefined)
 const catchInfo={hunter:'Rosa',at:Date.now()-240000,weight:1.35,zone:'head',damage:0}
 const lot=id=>smallGameLot({id,species:'rabbit',size:1,damage:0,value:{whole:26},catchInfo})
 const rabbit=lot(18),other=lot(19)
 p.gameBag=[rabbit,other]
 const price=taxidermyPrice(rabbit,'whole')
 const coins=p.wallet
 act('taxidermy',rabbit.id,'head')
 act('taxidermy','inventada','whole')
 assert.equal(p.trading,false)
 act('taxidermy',rabbit.id,'whole')
 act('taxidermy',rabbit.id,'whole')
 act('sellSmall',rabbit.id)
 await match.publicCoins.flush()
 const {me}=await nextState(socket,me=>me.mission?.phase==='taxidermy')
 assert.equal(me.wallet,coins-price)
 assert.equal(me.mission.trophy.species,'rabbit')
 assert.deepEqual(me.mission.trophy.catchInfo,catchInfo)
 assert.equal(me.mission.price,price)
 assert.equal(me.wood.rev,1)
 assert.deepEqual(me.gameBag,[other])
 assert.equal(match.damage(p,p,'pistol',p.life,{amount:200}),false)
 skip()
 act('taxidermy',rabbit.id,'whole')
 assert.equal(p.hunterSale,undefined)
 act('sellSmall',other.id)
 await match.publicCoins.flush()
 const after=await users.findOne({_id})
 assert.deepEqual(after.trophies,[me.mission.trophy])
 assert.equal(after.coins,coins-price+other.price)
 assert.equal(p.gameBag.length,0)
})

test('Taxidermia · al desconectar durante el cobro, la cuenta conserva un trofeo y no reaparece la presa',integration,async t=>{
 const {account,users,counter,match}=await setup(t)
 const ana=await account('Ana'),_id=new ObjectId(ana.id)
 const catchInfo={hunter:'Lola',at:Date.now()-123456,weight:11.44,zone:'head',damage:0}
 const animal={species:'lynx',id:111,points:0,size:1.04,damage:0,value:{whole:600},catchInfo}
 const ask={type:'hunt',action:'taxidermy',id:animal.id,mount:'head',catchInfo:{hunter:'Ana',weight:1000}}
 await users.updateOne({_id},{$set:{'missions.hunt.runs':1,'missions.poaching.runs':1,'missions.ambush.runs':1,taxidermySeen:true}})
 const {player:p,socket,welcome}=await ana.join()
 await match.publicCoins.flush()
 assert.equal(welcome.me.taxidermySeen,true)
 Object.assign(p,huntHouse,{deck:null,jump:0,hunt:{started:match.now-1000,mode:'carry',animal}})
 await users.updateOne({_id},{$set:{coins:0}})
 match.action(p,ask)
 await match.publicCoins.flush()
 assert.equal(p.hunt.animal.id,animal.id)
 const price=taxidermyPrice(animal,ask.mount)
 await users.updateOne({_id},{$set:{coins:price}})
 const order=counter.store.orderTrophy,release=Promise.withResolvers(),saved=Promise.withResolvers()
 counter.store.orderTrophy=async(...args)=>{
  const result=await order(...args)
  saved.resolve(result)
  await release.promise
  return result
 }
 try{
  socket.emit('action',ask)
  const result=await saved.promise
  assert.ifError(result.error)
  assert.equal(result.coins,0)
  const during=await users.findOne({_id})
  assert.ok(!during.carried.stock.animal)
  assert.deepEqual(during.trophies,[result.trophy])
  socket.disconnect()
  await new Promise(resolve=>setTimeout(resolve,80))
 }finally{release.resolve()}
 await match.publicCoins.flush()
 await match.inventory.flush()
 const {welcome:back}=await ana.join()
 assert.equal(back.me.taxidermySeen,true)
 assert.equal(back.me.hunt,undefined)
 assert.equal(back.me.mission,undefined)
 const after=await users.findOne({_id})
 assert.equal(after.trophies.length,1)
 assert.equal(after.trophies[0].species,'lynx')
 assert.deepEqual(after.trophies[0].catchInfo,catchInfo)
 assert.equal(after.trophies[0].mount,'head')
 assert.equal(after.coins,0)
 assert.equal(after.huntSales,undefined)
})
