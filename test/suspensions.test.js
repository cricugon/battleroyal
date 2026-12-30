import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)

test('La suspensión expulsa solo a la cuenta indicada, persiste y caduca sin renovar la sesión',{
 skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000
},async t=>{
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
 const api=(path,cookie='',body)=>fetch(url+'/api/'+path,{
  method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)
 })
 async function register(name){
  const login={name,password:randomUUID()}
  const response=await api('register','',login)
  assert.equal(response.status,201)
  const {user}=await response.json()
  return {login,id:user.id,cookie:response.headers.get('set-cookie').split(';')[0]}
 }
 async function enter({cookie},mode,event){
  const socket=io(url,{extraHeaders:{Cookie:cookie},auth:{mode},autoConnect:false,
   transports:['websocket'],reconnection:false})
  sockets.push(socket)
  const received=once(socket,event,{signal:AbortSignal.timeout(8000)})
  socket.connect()
  const [data]=await received
  return {socket,data}
 }
 await start()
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
 await service.close()
 service=null
 await start()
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
