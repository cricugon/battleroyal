import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import express from 'express'
import {OnlineRoster} from '../server/onlineRoster.js'
import {setupActivityInbox} from '../server/activityInbox.js'
import {createActivityInbox,createKartPresence} from '../online/activityInbox.js'
import {createSoloActivity} from '../solo/activity.js'

const user={id:'a',name:'Ana'}
const offer={id:'p1',kind:'race',host:'b',inviter:'Berta',stake:2,count:1,max:4,remaining:30000}
const solo={user,mode:'Individual',key:'cuenta',session:'uno',ttl:100000}

test('El aviso privado solo se entrega al modo y la pestaña que aparecen en la lista',()=>{
 const clients=new Map(),online=new OnlineRoster(clients),sent=[],closed=[]
 function attach(session){
  return online.attachInbox(user.id,solo.key,session,{
   send(data){sent.push([session,data]);return true},
   close(){closed.push(session)}
  },1000)
 }
 const send=(now=1000)=>online.deliverInvite(user.id,offer,now)
 online.heartbeat({...solo,now:1000})
 attach('uno')
 online.heartbeat({...solo,now:1000,session:'dos'})
 assert.equal(send(),false)
 const stale=attach('dos')
 attach('dos')
 stale()
 online.heartbeat({...solo,now:1000,session:'dos'})
 assert.equal(send(),true)
 const kart={...solo,now:1000,mode:'Contrarreloj',session:'meta',ttl:35000}
 online.heartbeat(kart)
 assert.equal(send(),false)
 attach('meta')
 online.heartbeat({...kart,session:'otra'})
 attach('otra')
 clients.set(user.id,{connected:true})
 assert.equal(send(),false)
 clients.get(user.id).connected=false
 assert.equal(send(),true)
 assert.equal(send(36000),true)
 online.heartbeat({...solo,session:'dos',ttl:0})
 assert.equal(send(36000),true)
 assert.equal(send(101000),false)
 assert.deepEqual(sent,['dos','otra','dos','uno'].map(id=>[id,offer]))
 online.sync({match:{},sockets:new Map()},101000)
 assert.deepEqual(closed,['dos','meta','dos','uno','otra'])
})

test('SSE exige la misma cuenta y sesión, transmite altas y retiradas y se cierra al revocar o apagar',{timeout:5000},async t=>{
 const app=express(),online=new OnlineRoster(new Map())
 const close=setupActivityInbox(app,{
  sessionKey:req=>req.headers.cookie,
  identify:async req=>req.headers.cookie==='ajena'?{id:'b'}:user
 },online)
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>{close();server.close();server.closeAllConnections()})
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/api/activity/inbox?session='
 const get=(cookie=solo.key,id=solo.session)=>fetch(url+id,{headers:{cookie}})
 assert.equal((await get('')).status,401)
 assert.equal((await get()).status,204)
 online.heartbeat({...solo,now:Date.now()})
 assert.equal((await get('ajena')).status,204)
 assert.equal((await get('otra')).status,204)
 assert.equal((await get(solo.key,'otra')).status,204)
 const stream=await get()
 assert.match(stream.headers.get('content-type'),/^text\/event-stream/)
 assert.equal(online.deliverInvite(user.id,offer),true)
 assert.equal(online.deliverInvite(user.id,{withdraw:offer.id}),true)
 online.revoke(solo.key)
 assert.equal(online.deliverInvite(user.id,offer),false)
 const data=await stream.text()
 assert.ok(data.includes('data: '+JSON.stringify(offer)+'\n\n'))
 assert.ok(data.includes('data: {"withdraw":"p1"}\n\n'))
 assert.ok(data.includes('event: stop\n'))
 online.heartbeat({...solo,now:Date.now()})
 const reopened=await get()
 close()
 assert.ok((await reopened.text()).includes('event: stop\n'))
 assert.equal(online.deliverInvite(user.id,offer),false)
})

function browser(){
 const sources=[],requests=[]
 return Object.assign(new EventTarget(),{
  sources,requests,document:new EventTarget(),
  setInterval(fn){this.beat=fn;return 1},
  clearInterval(){this.beat=null},
  async fetch(url,{body}){requests.push(JSON.parse(body));return {ok:true,status:204}},
  EventSource:class extends EventTarget{
   constructor(url){super();this.url=url;sources.push(this)}
   close(){this.readyState=2}
  }
 })
}

test('No muestra mensajes de conexiones antiguas ni duplica la escucha al renovar el latido',()=>{
 const host=browser(),received=[]
 const inbox=createActivityInbox(host,data=>received.push(data))
 inbox.open('uno')
 inbox.open('uno')
 inbox.open('dos')
 const [old,active]=host.sources
 assert.equal(host.sources.length,2)
 assert.equal(old.readyState,2)
 old.onmessage({data:JSON.stringify(offer)})
 old.dispatchEvent(new Event('stop'))
 active.onmessage({data:JSON.stringify(offer)})
 active.onmessage({data:JSON.stringify({withdraw:offer.id})})
 active.dispatchEvent(new Event('stop'))
 assert.equal(active.readyState,2)
 assert.deepEqual(received,[offer])
})

test('Individual solo escucha jugando con cuenta web, incluso si una respuesta llega tras pausar',async()=>{
 for(const [id,protocol] of [[null,'https:'],[user.id,'file:']]){
  const host=browser()
  host.location={protocol}
  createSoloActivity(id,host).play()
  assert.equal(host.requests.length,0)
  assert.equal(host.sources.length,0)
 }
 const host=browser(),activity=createSoloActivity(user.id,host)
 activity.play()
 activity.pause()
 await Promise.resolve()
 assert.equal(host.sources.length,0)
 activity.play()
 await Promise.resolve()
 assert.equal(host.sources[0].url,'/api/activity/inbox?session='+host.requests[0].id)
 host.beat()
 await Promise.resolve()
 assert.equal(host.sources.length,1)
 activity.finish()
 assert.equal(host.sources[0].readyState,2)
})

test('Contrarreloj renueva la tanda en Meta, suspende en segundo plano y descarta respuestas tardías al salir',async()=>{
 const host=browser(),events=new AbortController()
 const kart=createKartPresence('meta',events.signal,host)
 kart.reset('otra')
 assert.equal(host.sources[0].readyState,2)
 assert.ok(host.sources[1].url.endsWith('session=otra'))
 const hide=hidden=>{
  host.document.hidden=hidden
  host.document.dispatchEvent(new Event('visibilitychange'))
 }
 hide(true)
 assert.equal(host.sources[1].readyState,2)
 assert.equal(host.beat,null)
 hide(false)
 await Promise.resolve()
 assert.equal(host.sources.length,3)
 host.beat()
 events.abort()
 await Promise.resolve()
 assert.equal(host.sources.length,3)
 assert.equal(host.sources[2].readyState,2)
 assert.deepEqual(host.requests.map(q=>q.active),[false,true,true,false])
 assert.ok(host.requests.every((q,i)=>q.seq===i+1&&q.session==='otra'))
})
