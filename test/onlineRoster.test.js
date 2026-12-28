import test from 'node:test'
import assert from 'node:assert/strict'
import {OnlineRoster} from '../server/onlineRoster.js'
import {MAX_PLAYERS} from '../shared/catalog.js'

test('El total supera el aforo de una sola sala y se actualiza al cambiar de modo sin cambiar de tamaño',()=>{
 const clients=new Map(),online=new OnlineRoster(clients),updates=[]
 const room={sockets:new Map(),match:{rosterVersion:1},emit(event,data){
  assert.equal(event,'roster')
  updates.push(data.players)
 }}
 const user={id:'a',name:'Ana'}
 const player={...user,joinedAt:0,kills:0,deaths:0,priorKills:0,priorDeaths:0}
 const viewer={connected:true,data:{room,player,user}}
 clients.set(user.id,viewer)
 room.sockets.set(user.id,viewer)
 for(let i=0;i<MAX_PLAYERS;i++){
  const id=String(i)
  clients.set(id,{connected:true,data:{user:{id,name:'Jugador '+i},device:'pc',joinedAt:0}})
 }
 clients.set('reserva',{connected:false})
 online.sync(room,1000)
 assert.equal(updates[0].length,MAX_PLAYERS+1)
 assert.equal(updates[0][0].mode,'Todos contra todos')
 assert.equal(updates[0][1].mode,'Cola de duelo')
 online.sync(room,2000)
 assert.equal(updates.length,1)
 const data=clients.get('0').data
 Object.assign(data,{room:{id:'partida'},player:{...player,...data.user,team:'red'}})
 online.sync(room,3000)
 assert.equal(updates[1].length,updates[0].length)
 assert.equal(updates[1][1].mode,'Duelo por equipos')
 assert.ok(!('team' in updates[1][1]))
})

test('Dos pestañas de Individual y una tanda cuentan una sola vez y caducan sin mensaje de salida',()=>{
 const online=new OnlineRoster(new Map())
 const solo={user:{id:'1',name:'Ana'},mode:'Individual',session:'uno',key:'cuenta',now:1000,ttl:100000}
 const modes=now=>online.snapshot(now).players.map(p=>p.mode)
 online.heartbeat(solo)
 online.heartbeat({...solo,session:'dos'})
 online.heartbeat({...solo,session:'dos',ttl:0})
 assert.deepEqual(modes(2000),['Individual'])
 online.heartbeat({...solo,mode:'Contrarreloj',session:'kart',ttl:35000})
 assert.deepEqual(modes(35000),['Contrarreloj'])
 assert.deepEqual(modes(36000),['Individual'])
 assert.deepEqual(modes(101000),[])
})
