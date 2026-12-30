import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {clientIP} from '../server/suspensions.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)

const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
function proxy(t){
 const previous=process.env.TRUST_PROXY
 process.env.TRUST_PROXY='1'
 t.after(()=>{
  if(previous===undefined)delete process.env.TRUST_PROXY
  else process.env.TRUST_PROXY=previous
 })
}

test('La IP se toma del salto configurado y nunca de una pasarela local',()=>{
 const origin=(address,header,hops)=>clientIP({socket:{remoteAddress:address},headers:{'x-forwarded-for':header}},hops)
 assert.equal(origin('1.1.1.1','8.8.8.8',0),'1.1.1.1')
 assert.equal(origin('127.0.0.1','8.8.8.8, ::ffff:1.1.1.1',1),'1.1.1.1')
 assert.equal(origin('127.0.0.1','2001:4860:4860:0:0:0:0:8888',1),'2001:4860:4860::8888')
 assert.equal(origin('1.1.1.1',undefined,1),null)
 for(const address of ['127.0.0.1','192.168.3.8','::1','100.64.0.1','no-válida']){
  assert.equal(origin('127.0.0.1',address,1),null)
 }
})
async function setup(t){
 const database='suspension_'+randomUUID().replaceAll('-','')
 const client=await MongoClient.connect(uri)
 const db=client.db(database),orders=db.collection('accountSuspensions')
 let service,url
 const sockets=[]
 t.after(async()=>{
  for(const socket of sockets)socket.disconnect()
  await service?.close()
  try{await db.dropDatabase()}finally{await client.close()}
 })
 async function start(){
  service=await createService({uri,database})
  service.server.listen(0,'127.0.0.1')
  await once(service.server,'listening')
  url='http://127.0.0.1:'+service.server.address().port
 }
 const forwarded=ip=>ip?{'X-Forwarded-For':ip}:{}
 const api=(path,cookie='',body,ip)=>fetch(url+'/api/'+path,{
  method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json',...forwarded(ip)},body:JSON.stringify(body)
 })
 async function register(name,ip){
  const login={name,password:randomUUID()}
  const response=await api('register','',login,ip)
  assert.equal(response.status,201)
  const {user}=await response.json()
  return {login,id:user.id,cookie:response.headers.get('set-cookie').split(';')[0],ip}
 }
 async function enter({cookie,ip},mode,event){
  const socket=io(url,{extraHeaders:{Cookie:cookie,...forwarded(ip)},auth:{mode},autoConnect:false,
   transports:['websocket'],reconnection:false})
  sockets.push(socket)
  const received=once(socket,event,{signal:AbortSignal.timeout(8000)})
  socket.connect()
  const [data]=await received
  return {socket,data}
 }
 await start()
 async function restart(){
  await service.close()
  service=null
  await start()
 }
 return {db,orders,api,register,enter,restart}
}

test('La suspensión expulsa solo a la cuenta indicada, persiste y caduca sin renovar la sesión',integration,async t=>{
 const {orders,api,register,enter,restart}=await setup(t)
 const player=await register('Vecino1'),other=await register('Vecino2')
 const {socket}=await enter(player,'public','welcome')
 const {socket:otherSocket}=await enter(other,'public','welcome')
 const kicked=once(socket,'end',{signal:AbortSignal.timeout(9000)})
 const _id=new ObjectId(player.id),durationMs=3600000,reason='Prueba de moderación'
 await orders.insertOne({_id,requestedAt:new Date(),durationMs,reason,until:null})
 const [message]=await kicked
 assert.ok(message.includes(reason))
 assert.ok(otherSocket.connected)
 const {startedAt,until}=await orders.findOne({_id})
 assert.equal(until-startedAt,durationMs)
 const denial={error:message,code:'ACCOUNT_SUSPENDED',until:until.getTime()}
 const denied=async response=>{
  assert.equal(response.status,403)
  assert.deepEqual(await response.json(),denial)
 }
 await denied(await api('login','',player.login))
 assert.equal((await api('login','',{...player.login,password:randomUUID()})).status,401)
 await denied(await api('me',player.cookie))
 await denied(await api('playing',player.cookie))
 await denied(await api('solo/activity',player.cookie,{id:'0'.repeat(32),userId:player.id,seq:1,event:'play'}))
 for(const mode of ['public','duel','race']){
  const {data:error}=await enter(player,mode,'connect_error')
  assert.equal(error.message,message)
  assert.equal(error.data.code,denial.code)
  assert.equal(error.data.until,denial.until)
 }
 assert.equal((await api('me',other.cookie)).status,200)
 await restart()
 await denied(await api('me',player.cookie))
 assert.deepEqual((await orders.findOne({_id})).until,until)
 // Probar el límite exacto sin esperar al TTL ni a otra lectura del servidor.
 t.mock.timers.enable({apis:['Date'],now:until.getTime()-1})
 await denied(await api('me',player.cookie))
 t.mock.timers.tick(1)
 assert.equal((await (await api('me',player.cookie)).json()).user.id,player.id)
 await enter(player,'public','welcome')
 t.mock.timers.reset()
})

test('La suspensión permanente de una cuenta sobrevive al reinicio y solo termina al retirar la orden',integration,async t=>{
 proxy(t)
 const {orders,api,register,enter,restart}=await setup(t)
 const ip='8.8.4.4'
 const player=await register('PruebaUno',ip),other=await register('PruebaDos',ip)
 const {socket}=await enter(player,'public','welcome')
 const {socket:otherSocket}=await enter(other,'public','welcome')
 const signal=AbortSignal.timeout(9000)
 const kicked=Promise.all([once(socket,'end',{signal}),once(socket,'disconnect',{signal})])
 const _id=new ObjectId(player.id),reason='Prueba de suspensión permanente'
 const message='Acceso suspendido permanentemente. El motivo es «'+reason+'».'
 const data={code:'ACCOUNT_SUSPENDED',permanent:true,until:null}
 await orders.insertOne({_id,requestedAt:new Date(),reason,permanent:true})
 const [[notice]]=await kicked
 assert.equal(notice,message)
 assert.equal(socket.connected,false)
 assert.ok(otherSocket.connected)
 const order=await orders.findOne({_id})
 assert.ok(order.startedAt instanceof Date)
 assert.equal(order.until??null,null)
 assert.equal(order.durationMs,undefined)
 const denied=async response=>{
  assert.equal(response.status,403)
  assert.deepEqual(await response.json(),{error:message,...data})
 }
 const reconnectDenied=async mode=>{
  const {data:error}=await enter(player,mode,'connect_error')
  assert.equal(error.message,message)
  assert.deepEqual(error.data,data)
 }
 await denied(await api('login','',player.login,ip))
 await denied(await api('me',player.cookie,undefined,ip))
 for(const mode of ['public','duel','race'])await reconnectDenied(mode)
 assert.equal((await api('me',other.cookie,undefined,ip)).status,200)
 // Un servidor anterior solo entendía órdenes con un plazo provisional.
 // Al arrancar, la orden permanente debe quedar fuera del índice de caducidad.
 await orders.updateOne({_id},{$set:{until:new Date(Date.now()+3600000),durationMs:3600000}})
 await restart()
 const restored=await orders.findOne({_id})
 assert.deepEqual(restored.startedAt,order.startedAt)
 assert.equal(restored.until,undefined)
 assert.equal(restored.durationMs,undefined)
 await reconnectDenied('public')
 await denied(await api('me',player.cookie,undefined,ip))
 await enter(other,'public','welcome')
 // Al cabo de un año la cookie ya habría caducado. Probar con la contraseña
 // y desde otra IP para comprobar que la orden sigue ligada a la cuenta.
 t.mock.timers.enable({apis:['Date'],now:order.startedAt.getTime()+366*86400000})
 try{
  await denied(await api('login','',player.login,'1.1.1.1'))
 }finally{
  t.mock.timers.reset()
 }
 await orders.deleteOne({_id})
 // Esperar al sondeo normal del servidor, sin reiniciarlo para levantar la orden.
 const deadline=Date.now()+8000
 let response
 do{
  await new Promise(resolve=>setTimeout(resolve,200))
  response=await api('me',player.cookie,undefined,ip)
  if(response.status!==403)break
  await denied(response)
 }while(Date.now()<deadline)
 assert.equal(response.status,200)
 assert.equal((await response.json()).user.id,player.id)
 const login=await api('login','',player.login,ip)
 assert.equal(login.status,200)
 await enter({cookie:login.headers.get('set-cookie').split(';')[0],ip},'public','welcome')
})

test('El bloqueo por IP corta las partidas de esa conexión e impide cambiar de cuenta hasta su vencimiento',integration,async t=>{
 proxy(t)
 const {db,orders,api,register,enter,restart}=await setup(t)
 // Las dos direcciones se simulan en el proxy local. No se conecta a ellas.
 const ip='8.8.4.4',otherIp='1.1.1.1'
 const player=await register('Vecino1',ip),alt=await register('Vecino2',ip)
 const other=await register('Vecino3',otherIp)
 const first=await enter(player,'public','welcome')
 const second=await enter(alt,'duel','duel:queue')
 const third=await enter(other,'public','welcome')
 const kicked=Promise.all([first,second].map(({socket})=>once(socket,'end',{signal:AbortSignal.timeout(9000)})))
 const _id=new ObjectId(player.id)
 await orders.insertOne({_id,requestedAt:new Date(),durationMs:3600000,reason:'Prueba de red',until:null,blockIp:true})
 await kicked
 const {until}=await orders.findOne({_id})
 const denied=async response=>{
  assert.equal(response.status,403)
  const error=await response.json()
  assert.equal(error.code,'ACCOUNT_SUSPENDED')
  assert.equal(error.until,until.getTime())
 }
 const newAccount={name:'Vecino4',password:randomUUID()}
 await denied(await api('register','',newAccount,ip))
 assert.equal(await db.collection('users').countDocuments({name:newAccount.name}),0)
 await denied(await api('login','',alt.login,ip))
 await denied(await api('me',alt.cookie,undefined,ip))
 const {data:error}=await enter(alt,'public','connect_error')
 assert.equal(error.data.code,'ACCOUNT_SUSPENDED')
 assert.equal(error.data.until,until.getTime())
 // Un intento con clave incorrecta no debe vincular la conexión de otro jugador.
 assert.equal((await api('login','',{...player.login,password:randomUUID()},otherIp)).status,401)
 assert.equal((await api('me',other.cookie,undefined,otherIp)).status,200)
 assert.ok(third.socket.connected)
 for(const {name} of await db.listCollections({},{nameOnly:true}).toArray()){
  const rows=await db.collection(name).find().toArray()
  assert.ok(!JSON.stringify(rows).includes(ip),'IP en claro en '+name)
 }
 await restart()
 await denied(await api('register','',newAccount,ip))
 assert.equal((await api('me',other.cookie,undefined,otherIp)).status,200)
 t.mock.timers.enable({apis:['Date'],now:until.getTime()-1})
 await denied(await api('login','',alt.login,ip))
 t.mock.timers.tick(1)
 assert.equal((await api('register','',newAccount,ip)).status,201)
 t.mock.timers.reset()
})

test('El bloqueo permanente por IP persiste y solo se extiende al identificar a la cuenta señalada',integration,async t=>{
 proxy(t)
 const {orders,api,register,enter,restart}=await setup(t)
 const ip='8.8.4.4',nextIp='1.1.1.1'
 const player=await register('PruebaRedA',ip),alt=await register('PruebaRedB',ip)
 const kicked=(...players)=>Promise.all(players.map(({socket})=>once(socket,'disconnect',{signal:AbortSignal.timeout(9000)})))
 const first=await enter(player,'public','welcome')
 const second=await enter(alt,'duel','duel:queue')
 const disconnected=kicked(first,second)
 const _id=new ObjectId(player.id)
 await orders.insertOne({_id,requestedAt:new Date(),reason:'Prueba de red',permanent:true,blockIp:true})
 await disconnected
 const order=await orders.findOne({_id})
 assert.equal(order.until??null,null)
 assert.ok(order.networkStartedAt instanceof Date)
 assert.equal(order.networks.length,1)
 assert.notEqual(order.networks[0],ip)
 await restart()
 assert.deepEqual((await orders.findOne({_id})).networkStartedAt,order.networkStartedAt)
 const {data:error}=await enter(alt,'public','connect_error')
 assert.deepEqual(error.data,{code:'ACCOUNT_SUSPENDED',permanent:true,until:null})
 const registration=await api('register','',{name:'PruebaRedC',password:randomUUID()},ip)
 assert.equal(registration.status,403)
 assert.equal((await registration.json()).permanent,true)

 // Una cuenta afectada solo por compartir la primera red puede jugar en otra.
 const visitor=await enter({...alt,ip:nextIp},'public','welcome')
 const other=await register('PruebaRedD',nextIp)
 const neighbor=await enter(other,'public','welcome')
 assert.equal((await api('login','',{...player.login,password:randomUUID()},nextIp)).status,401)
 assert.ok(visitor.socket.connected&&neighbor.socket.connected)
 assert.deepEqual((await orders.findOne({_id})).networks,order.networks)
 const removed=kicked(visitor,neighbor)
 assert.equal((await api('login','',player.login,nextIp)).status,403)
 await removed
 const {networks}=await orders.findOne({_id})
 assert.equal(new Set(networks).size,2)
 assert.ok(networks.includes(order.networks[0])&&!networks.includes(nextIp))
 assert.equal((await api('me',other.cookie,undefined,nextIp)).status,403)
 assert.equal((await api('me',other.cookie,undefined,'8.8.8.8')).status,200)
})

test('Extender una suspensión permanente a la red espera a que se identifique la cuenta',integration,async t=>{
 proxy(t)
 const {orders,api,register,restart}=await setup(t)
 const ip='8.8.8.8'
 const player=await register('PruebaAusente',ip),alt=await register('PruebaEnLinea',ip)
 const _id=new ObjectId(player.id),startedAt=new Date()
 await orders.insertOne({_id,requestedAt:startedAt,startedAt,permanent:true,reason:'Prueba de red'})
 await restart()
 assert.equal((await api('me',alt.cookie,undefined,ip)).status,200)
 await orders.updateOne({_id},{$set:{blockIp:true}})
 await restart()
 const before=await orders.findOne({_id})
 assert.deepEqual(before.startedAt,startedAt)
 assert.ok(before.networkStartedAt instanceof Date)
 assert.equal(before.networks,undefined)
 assert.equal((await api('me',alt.cookie,undefined,ip)).status,200)
 assert.equal((await api('login','',player.login,ip)).status,403)
 assert.equal((await api('me',alt.cookie,undefined,ip)).status,403)
 assert.equal((await orders.findOne({_id})).networks.length,1)
})

test('Si la cuenta estaba desconectada, solo una identificación válida activa el bloqueo de la IP',integration,async t=>{
 proxy(t)
 const {orders,api,register,enter,restart}=await setup(t)
 const ip='8.8.8.8'
 const player=await register('Vecino1',ip),alt=await register('Vecino2',ip)
 assert.equal((await api('logout',player.cookie,{},ip)).status,200)
 const _id=new ObjectId(player.id),until=new Date(Date.now()+3600000)
 await orders.insertOne({_id,until,blockIp:true,reason:'Prueba de red'})
 await restart()
 assert.equal((await api('login','',{...player.login,password:randomUUID()},ip)).status,401)
 assert.equal((await orders.findOne({_id})).networks,undefined)
 const {socket}=await enter(alt,'public','welcome')
 const kicked=once(socket,'end',{signal:AbortSignal.timeout(3000)})
 assert.equal((await api('login','',player.login,ip)).status,403)
 const [notice]=await kicked
 assert.doesNotMatch(notice,/Prueba de red/)
 assert.equal((await api('me',alt.cookie,undefined,ip)).status,403)
 assert.equal((await api('me',alt.cookie,undefined,'1.1.1.1')).status,200)
 const order=await orders.findOne({_id})
 assert.deepEqual(order.until,until)
 assert.equal(order.networks.length,1)
})
