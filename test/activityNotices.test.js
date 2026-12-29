import test from 'node:test'
import assert from 'node:assert/strict'
import {ActivityNotices} from '../server/activityNotices.js'
import {OnlineRoster} from '../server/onlineRoster.js'
import {maxRacers} from '../shared/kartGrid.js'

function setup(){
 const events=[]
 const player={kartDone:true}
 const socket={data:{player},emit(event,offers){
  assert.equal(event,'activity:notices')
  events.push(offers)
 }}
 const match={board:{phase:'lobby'},missionFor:()=>player.mission}
 const notices=new ActivityNotices({sockets:new Set([socket]),match})
 const queue=new Map()
 const add=name=>queue.set(name,{data:{user:{name}}})
 return {events,player,socket,match,notices,queue,add}
}

test('El aviso caduca aunque cambie el administrador y no se puede aceptar desde una pantalla atrasada',()=>{
 const {events,socket,notices,queue,add}=setup()
 add('Lola')
 notices.queueChanged('duel',queue,1000)
 notices.sync(1000)
 const [{id,remaining}]=events[0]
 assert.equal(remaining,18000)
 notices.sync(5000)
 assert.equal(events.length,1)
 add('José')
 queue.delete('Lola')
 notices.queueChanged('duel',queue,15000)
 notices.sync(15000)
 assert.equal(events[1][0].host,'José')
 assert.equal(events[1][0].id,id)
 assert.equal(events[1][0].remaining,4000)
 assert.ok(notices.accept(socket,id,19000).error)
 notices.sync(19000)
 assert.deepEqual(events[2],[])
 notices.sync(30000)
 assert.equal(events.length,3)
 queue.clear()
 notices.queueChanged('duel',queue,30000)
 add('Lola')
 notices.queueChanged('duel',queue,30000)
 notices.sync(30000)
 assert.notEqual(events.at(-1)[0].id,id)
 assert.ok(notices.accept(socket,id,30000).error)
})

test('La carrera y el duelo son independientes y se vuelven a comprobar requisitos y aforo al pulsar',()=>{
 const {events,player,socket,notices,queue,add}=setup()
 add('Piloto')
 notices.queueChanged('race',queue,0)
 notices.queueChanged('duel',new Map([['A',{data:{user:{name:'Ana'}}}]]),100)
 notices.sync(200)
 const [race,duel]=events[0]
 assert.equal(race.eligible,true)
 assert.equal(duel.eligible,true)
 player.kartDone=false
 assert.ok(notices.accept(socket,race.id,300).error)
 notices.sync(400)
 assert.equal(events.at(-1)[0].eligible,false)
 player.kartDone=true
 for(let i=1;i<maxRacers;i++)add('Piloto '+i)
 assert.ok(notices.accept(socket,race.id,600).error)
 notices.sync(600)
 assert.deepEqual(events.at(-1).map(a=>a.kind),['duel'])
 player.mission={}
 assert.ok(notices.accept(socket,duel.id,700).error)
 player.mission=null
 assert.equal(notices.accept(socket,duel.id,800).kind,'duel')
 assert.ok(notices.accept(socket,duel.id,801).error)
})

test('Una cuenta que entra tarde recibe el aviso una vez y cerrar impide nuevos envíos aunque cambie el administrador',()=>{
 const room={sockets:new Map(),match:{board:{},missionFor:()=>null}}
 const clients=new Map(),notices=new ActivityNotices(room,new OnlineRoster(clients))
 const queue=new Map(),events=[]
 for(const name of ['Ana','Pedro']){
  const member={connected:true,data:{user:{id:name,name}}}
  queue.set(name,member)
  clients.set(name,member)
 }
 notices.queueChanged('duel',queue)
 notices.sync(1000)
 const viewer=id=>{
  const user={id:'eva',name:'Eva'}
  const socket={id,connected:true,data:{room,user,player:{...user}},emit:(_,list)=>events.push(list)}
  room.sockets.set(user.id,socket)
  clients.set(user.id,socket)
  return socket
 }
 const guest=viewer('primera')
 notices.sync(30000)
 const [{id,remaining}]=events[0]
 assert.equal(remaining,18000)
 notices.dismiss(guest,id)
 queue.delete('Ana')
 clients.delete('Ana')
 notices.queueChanged('duel',queue)
 const current=viewer('segunda')
 const host=queue.get('Pedro')
 assert.equal(notices.targets(host,{id,to:'*'},31000).sent,0)
 notices.sync(32000)
 assert.equal(events.length,1)
 assert.ok(notices.accept(current,id,32000).error)
 queue.clear()
 notices.queueChanged('duel',queue)
 queue.set('Pedro',host)
 notices.queueChanged('duel',queue)
 const next=notices.targets(host,undefined,33000)
 assert.notEqual(next.id,id)
 assert.equal(notices.targets(host,{id:next.id,to:'eva'},33100).sent,1)
 assert.equal(events.at(-1)[0].inviter,'Pedro')
 const reconnected=viewer('tercera')
 notices.sync(33500)
 assert.equal(notices.targets(host,{id:next.id,to:'*'},33600).sent,0)
 assert.equal(events.length,2)
 assert.ok(notices.accept(reconnected,next.id,33700).error)
})

test('Individual recibe la invitación pendiente una sola vez y se retira al cerrarse la cola',()=>{
 const online=new OnlineRoster(new Map()),notices=new ActivityNotices({match:{board:{}},sockets:new Map()},online)
 const admin={data:{user:{id:'b',name:'Bea'}}},queue=new Map([['b',admin]])
 const user={id:'a',name:'Ana'},sent=[],now=Date.now()
 online.heartbeat({user,mode:'Individual',session:'solo',key:'clave',now,ttl:100000})
 notices.queueChanged('race',queue)
 const {id}=notices.targets(admin,undefined,now)
 assert.equal(notices.targets(admin,{id,to:'*'},now).sent,1)
 notices.sync(now+300)
 online.attachInbox(user.id,'clave','solo',{send:data=>{sent.push(data);return true}},now+400)
 notices.sync(now+500)
 notices.sync(now+900)
 assert.equal(notices.targets(admin,{id,to:user.id},now+1200).sent,0)
 assert.equal(sent.length,1)
 assert.equal(sent[0].inviter,'Bea')
 assert.equal(sent[0].remaining,17500)
 queue.clear()
 notices.queueChanged('race',queue)
 assert.deepEqual(sent[1],{withdraw:id})
})
