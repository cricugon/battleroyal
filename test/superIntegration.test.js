import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {OFFERS} from '../shared/store.js'
import {storePoint,storeLocal,atCounter} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'
import {plots,inVega,cellSize} from '../shared/vega.js'
import {vegaTurn} from '../shared/vegaTravel.js'
import {hallNotice} from '../shared/townHall.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const order=(id,version,sell=false)=>{
 const offer=OFFERS.find(o=>o.id===id)
 return {id,sell,version,...(offer?.upgrade&&{quote:offer.price})}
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
 return {post,account,counter:service.match.counter,match:service.match}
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

test('Huerta · las compras en el Estanco de Individual siguen en el almacén de Súper M en la sala',integration,async t=>{
 const {account}=await setup(t)
 const {solo,join}=await account('Vicenta')
 const hoe={id:'tool-hoe',count:1,sell:false,version:0}
 const result=await (await solo(hoe,'estanco')).json()
 assert.equal(result.coins,80)
 assert.equal(result.farmStock.tools.hoe,true)
 const {player,open,trade}=await join()
 Object.assign(player,storePoint(0,-3))
 const opened=await open()
 assert.deepEqual(opened.farmStock,result.farmStock)
 assert.ok((await trade({...hoe,version:opened.storeVersion})).error)
 const seed={id:'seed-beans',count:5,sell:false,version:opened.storeVersion}
 const bought=await trade(seed)
 assert.equal(bought.coins,opened.coins-25)
 assert.deepEqual(bought.farmStock,{tools:{hoe:true},seeds:{beans:5}})
 assert.deepEqual(bought.bag,opened.bag)
 assert.ok((await trade(seed)).error)
})

test('Vega · titularidad, compra en el tablón, ramal y alcance de la herramienta en la sala',integration,async t=>{
 const {account,post}=await setup(t)
 const ana=await account('Ana',[],1000),bea=await account('Bea',[],1000)
 const [first,second]=plots,plot=first.id
 const order={type:'buy',plot,price:first.price}
 const travel={type:'travel',to:'vega'}
 assert.equal((await post('solo/vega',{...order,userId:ana.id})).status,401)
 assert.equal((await bea.vega({...order,userId:ana.id})).status,401)
 assert.equal((await ana.vega({type:'travel',to:plot})).status,403)
 const title=await (await ana.vega(order)).json()
 assert.deepEqual(title.owned,[plot])
 assert.equal(title.coins,1000-first.price)
 assert.ok((await (await bea.vega(order)).json()).error)
 assert.ok((await (await bea.vega({type:'field',plot})).json()).error)
 const hoe=await (await ana.solo({id:'tool-hoe',count:1,sell:false,version:0})).json()
 assert.ok(hoe.farmStock.tools.hoe)
 const {player,vega}=await ana.join()
 assert.equal((await ana.vega(order)).status,409)
 const purchase={type:'buy',plot:second.id,price:second.price}
 Object.assign(player,storePoint(0,-3))
 assert.ok((await vega(purchase)).error)
 Object.assign(player,hallNotice)
 assert.ok((await vega(travel)).error)
 const deed=await vega(purchase)
 assert.deepEqual(deed.owned,[plot,second.id])
 assert.equal(deed.coins,hoe.coins+1-second.price) // Bono diario al entrar.
 Object.assign(player,vegaTurn)
 const arrival=await vega(travel)
 assert.ok(inVega(arrival.point.x,arrival.point.z))
 assert.ok((await vega({type:'travel',to:plots[2].id})).error)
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

test('Vega · ni la cola ni el Duelo por equipos dan acceso por socket o por Individual',integration,async t=>{
 const {account}=await setup(t)
 const owner=await account('Violeta',[],1000)
 const buy={type:'buy',plot:plots[0].id,price:plots[0].price}
 const a=await owner.join('duel')
 assert.ok((await a.vega(buy)).error)
 assert.equal((await owner.vega(buy)).status,409)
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
 assert.equal((await owner.vega(buy)).status,409)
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
