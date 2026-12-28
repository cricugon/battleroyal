import test from 'node:test'
import assert from 'node:assert/strict'
import {ActivityNotices} from '../server/activityNotices.js'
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
 assert.equal(notices.accept(socket,duel.id,500).kind,'duel')
 player.kartDone=true
 for(let i=1;i<maxRacers;i++)add('Piloto '+i)
 assert.ok(notices.accept(socket,race.id,600).error)
 notices.sync(600)
 assert.deepEqual(events.at(-1).map(a=>a.kind),['duel'])
 player.mission={}
 assert.ok(notices.accept(socket,duel.id,700).error)
})
