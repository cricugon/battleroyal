// Prueba de carga de Socket.IO para el proyecto compilado en dist.
// Requiere MongoDB local. Se crea una base aleatoria y se elimina al terminar.
// La frecuencia calculada corresponde a eventos de red recibidos por cliente.
import {createService} from '../dist/service.mjs'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {MongoClient} from 'mongodb'
import {io} from 'socket.io-client'
const uri=process.env.MONGO_TEST_URI||'mongodb://127.0.0.1:27017',database='rb_stress_'+randomUUID().replaceAll('-','')
const svc=await createService({uri,database})
const setup=new MongoClient(uri)
let sockets=[]
try{
 console.log(database,new Date().toISOString())
 assert.equal(svc.db.databaseName,database)
 svc.server.listen(0,'127.0.0.1');await once(svc.server,'listening')
 const url='http://127.0.0.1:'+svc.server.address().port
 const users=[]
 while(users.length<25){
  const n=users.length
  const result=await fetch(url+'/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Prueba'+n,password:randomUUID()})})
  if(result.status===429){
   const seconds=Number(result.headers.get('Retry-After')||60)
   console.log('rate limited after',n,'accounts; waiting',seconds,'seconds',new Date().toISOString());await delay(1000*seconds+300);continue
  }
  assert.equal(result.status,201)
  const {user}=await result.json()
  users.push({...user,cookie:result.headers.get('set-cookie').split(';')[0]})
 }
 console.log('registered',users.length,new Date().toISOString())

 await measure({url,sockets,users,io})
}finally{
 for(const s of sockets)s.disconnect()
 await svc.close()
 await setup.connect()
 try{
  assert.match(database,/^rb_stress_[a-f0-9]{32}$/)
  const done=await setup.db(database).dropDatabase()
  console.log('cleaned',database,done)
 }finally{await setup.close()}
}

async function measure({url,sockets,users,io}){
 const stats=users.map(()=>({frames:0,full:0,inputs:0,crowd:0,delta:0,errors:[]}))
 const status=async()=>(await (await fetch(url+'/api/status')).json()).players
 function connect(i){
  const u=users[i],r=stats[i]
  return new Promise((ok,fail)=>{
   const s=io(url,{extraHeaders:{Cookie:u.cookie},reconnection:false,forceNew:true,transports:['websocket']})
   sockets.push(s)
   const timer=setTimeout(()=>fail(new Error('Timed out '+i)),10000)
   s.once('connect_error',e=>{clearTimeout(timer);fail(e)})
   s.on('disconnect',why=>{if(why!=='io client disconnect')r.errors.push(why)})
   s.once('welcome',data=>{
    clearTimeout(timer)
    r.start??=data.me
    r.last=data.me
    r.socket=s
    ok(data)
   })
   s.on('state',data=>{
    r.last=data.me;r.frames++
    if(data.players.length===24&&data.players.every(p=>p.connected))r.full++
    if(r.start.id!==u.id||r.last.id!==u.id)r.errors.push('identity')
    r.delta=Math.max(r.delta,Math.hypot(r.start.x-r.last.x,r.start.z-r.last.z))
   })
   s.on('crowd',()=>r.crowd++)
  })
 }
 await Promise.all(Array.from({length:24},(_,i)=>connect(i)))
 console.log('online',await status())
 assert.equal(await status(),24)
 await assert.rejects(connect(24),e=>{console.log('25th',e.message);return /completa/i.test(e.message)})
 const live=stats.slice(0,24)
 for(const r of live)r.frames=r.full=r.crowd=0
 const t0=Date.now()
 const tick=setInterval(()=>{
  const t=(Date.now()-t0)/1000
  for(const [i,r] of live.entries())if(r.socket.connected){
   r.socket.emit('input',{pitch:0,yaw:r.start.yaw+t*.36,right:0,forward:Math.cos(t*2),run:false,aim:false,firing:false})
   r.inputs++
  }
 },50)
 try{
  await delay(15000)
  const seconds=(Date.now()-t0)/1000
  const summary=live.map(({frames,full,delta,crowd,inputs,errors})=>({frames,full,delta,crowd,inputs,errors}))
  console.log('seconds',seconds,'online',await status(),'summary',JSON.stringify(summary))
  const sum=k=>summary.reduce((n,r)=>n+r[k],0)
  console.log('TOTAL',sum('inputs'),'inputs',sum('frames'),'states',sum('full'),'with all players connected')
  console.log('Events/s per client', {state:sum('frames')/24/seconds, crowd:sum('crowd')/24/seconds})
  assert.equal(await status(),24)
  for(const r of summary){assert(r.frames>100);assert(r.full>95);assert(r.delta>.15);assert.equal(r.errors.length,0)}
  const r=live[9],prev=r.last,n=r.frames
  r.socket.disconnect()
  await delay(400)
  console.log('after drop',await status())
  assert.equal(await status(),23)
  const {me}=await connect(9)
  assert.equal(prev.id,me.id)
  assert.equal(prev.life,me.life)
  const drift=Math.hypot(prev.x-me.x,prev.z-me.z)
  assert(drift<2)
  await delay(900)
  assert(r.frames>n)
  console.log('after reconnect',await status(),'same id and life',drift,'drift',r.frames-n,'fresh frames')
  assert.equal(await status(),24)
 }finally{clearInterval(tick)}
}
