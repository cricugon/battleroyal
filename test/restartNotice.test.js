import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import express from 'express'
import {MongoClient} from 'mongodb'
import {setupRestartNotice,setRestartNotice,readRestartNotice} from '../server/restartNotice.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:15000}

// Un bloque HTTP puede traer varios avisos, parte de uno o solo un comentario.
async function* messages(body){
 let buffer=''
 for await(const chunk of body.pipeThrough(new TextDecoderStream())){
  const frames=(buffer+chunk).split(/\r?\n\r?\n/)
  buffer=frames.pop()
  for(const frame of frames){
   const data=/^data: *(.*)$/m.exec(frame)
   if(data)yield JSON.parse(data[1])
  }
 }
}

// La confirmación de MongoDB se escribe después de enviar el aviso.
async function confirmed(db,order){
 for(let i=0;i<80;i++){
  const state=await readRestartNotice(db)
  assert.equal(state.revision,order.revision)
  assert.equal(state.active,order.active)
  if(state.seenAt instanceof Date)return state.seenAt
  await wait(25)
 }
 assert.fail('El servidor no ha confirmado esta revisión del aviso.')
}

function fixture(t){
 const client=new MongoClient(uri,{serverSelectionTimeoutMS:3000})
 const db=client.db('restart_notice_'+randomUUID().replaceAll('-',''))
 const cleanup=[]
 t.after(async()=>{
  try{
   for(const stop of cleanup)await stop(true)
   await db.dropDatabase()
  }finally{await client.close()}
 })
 async function start(){
  const app=express(),close=setupRestartNotice(app,db,{pollMs:40})
  const server=app.listen(0,'127.0.0.1')
  let stopping
  function stop(force=false){
   // Solo forzar la desconexión al limpiar una prueba que haya fallado.
   if(force)server.closeAllConnections()
   return stopping??=(async()=>{
    await close()
    await new Promise(resolve=>server.close(resolve))
   })()
  }
  cleanup.push(stop)
  await once(server,'listening')
  const url='http://127.0.0.1:'+server.address().port+'/api/restart-notice'
  async function status(){
   const res=await fetch(url)
   assert.equal(res.status,200)
   assert.match(res.headers.get('cache-control'),/\bno-store\b/)
   return res.json()
  }
  async function subscribe(active){
   const res=await fetch(url+'/events',{signal:t.signal})
   assert.equal(res.status,200)
   assert.match(res.headers.get('content-type'),/^text\/event-stream/)
   assert.match(res.headers.get('cache-control'),/\bno-store\b/)
   const stream=messages(res.body)
   const expect=async value=>assert.deepEqual(await stream.next(),{done:false,value:{active:value}})
   await expect(active)
   return {expect,disconnect:()=>stream.return(),ended:async()=>assert.ok((await stream.next()).done)}
  }
  return {url,status,subscribe,stop}
 }
 return {db,start}
}

test('Aviso de reinicio · empieza apagado y las rutas HTTP son de solo lectura y sin caché',integration,async t=>{
 const {db,start}=fixture(t)
 assert.deepEqual(await readRestartNotice(db),{active:false})
 await assert.rejects(setRestartNotice(db,'true'),TypeError)
 const {url,status}=await start()
 assert.deepEqual(await status(),{active:false})
 for(const path of ['','/events'])for(const method of ['POST','PUT','PATCH','DELETE']){
  const res=await fetch(url+path,{method,headers:{'Content-Type':'application/json'},body:'{"active":true}'})
  assert.ok([404,405].includes(res.status),method+' '+path)
  await res.text()
 }
 assert.equal((await readRestartNotice(db)).active,false)
 assert.deepEqual(await status(),{active:false})
})

test('Aviso de reinicio · las conexiones abiertas reciben los cambios y las nuevas reciben el estado vigente',integration,async t=>{
 const {db,start}=fixture(t)
 const {status,subscribe,stop}=await start()
 const [a,b]=await Promise.all([subscribe(false),subscribe(false)])
 const on=await setRestartNotice(db,true)
 assert.equal(on.active,true)
 await Promise.all([a.expect(true),b.expect(true)])
 const seen=await confirmed(db,on)
 assert.deepEqual(await status(),{active:true})
 const late=await subscribe(true)
 await a.disconnect()
 // También se confirma una nueva orden idéntica, sin duplicar el aviso.
 const again=await setRestartNotice(db,true)
 assert.notEqual(again.revision,on.revision)
 assert.ok(await confirmed(db,again)>seen)
 const off=await setRestartNotice(db,false)
 assert.equal(off.active,false)
 await Promise.all([b.expect(false),late.expect(false)])
 await confirmed(db,off)
 assert.deepEqual(await status(),{active:false})
 assert.equal((await readRestartNotice(db)).active,false)
 await Promise.all([stop(),b.ended(),late.ended()])
})

test('Aviso de reinicio · cerrar el servicio termina el flujo y conserva el aviso al volver a arrancar',integration,async t=>{
 const {db,start}=fixture(t)
 const first=await start(),live=await first.subscribe(false)
 await setRestartNotice(db,true)
 await live.expect(true)
 await Promise.all([first.stop(),live.ended()])
 assert.equal((await readRestartNotice(db)).active,true)
 const second=await start()
 assert.deepEqual(await second.status(),{active:true})
 const reconnected=await second.subscribe(true)
 await setRestartNotice(db,false)
 await reconnected.expect(false)
 await Promise.all([second.stop(),reconnected.ended()])
})
