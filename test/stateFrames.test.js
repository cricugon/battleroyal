import test from 'node:test'
import assert from 'node:assert/strict'
import {describeRoom,encodeFrame,decodeFrame} from '../shared/stateFrames.js'
import {Match} from '../dist/match.mjs'

const wire=data=>JSON.parse(JSON.stringify(data))
function fixture(duel=false){
 const game=new Match({crowd:false,now:1700000000000,echato:!duel})
 const people=Array.from({length:6},(_,i)=>game.join({
  id:'12345678901234567890123'+i,name:'Jugador'+i
 },'pc',duel?(i%2?'red':'blue'):undefined))
 const player=people[2]
 player.bag.light=30
 player.weapons[0]={id:'pistol',mag:9}
 const bases=[],signatures=[]
 function send({drop=false,bot=false,support}={}){
  const me=game.privateState(player)
  const state={players:game.online.map(p=>game.publicState(p)),support}
  const extra=bot?{echato:game.publicState(game.echato),echatoRadar:{x:12,z:34}}:{}
  const payload=wire(encodeFrame(signatures,describeRoom(state),me,extra))
  if(drop){
   assert.ok(!payload.b,'Solo se pueden perder paquetes sin cambios de base')
   return
  }
  const decoded=decodeFrame(bases,payload)
  const full=wire({me,...state,...extra})
  assert.deepEqual(decoded,full)
  return {decoded,payload,full}
 }
 return {game,player,people,bases,signatures,send}
}

test('Los movimientos no duplican inventarios, mantienen la precisión y toleran pérdidas',()=>{
 const {game,player,people,send}=fixture()
 const first=send({bot:true})
 assert.ok(first.payload.b)
 for(const p of people){
  p.x+=1.078
  p.yaw=.123456789
  p.pitch=-.134678
 }
 player.vx=.7864375
 player.jump=.213456
 game.now+=50
 send({bot:true,drop:true})
 player.z-=.2421
 game.now+=50
 const {payload,full,decoded}=send({bot:true})
 assert.ok(!payload.b)
 assert.ok(JSON.stringify(payload).length<JSON.stringify(full).length/3)
 assert.ok(!JSON.stringify(payload).includes('Jugador'))
 assert.equal(decoded.me.yaw,player.yaw)
 assert.notEqual(first.decoded.players[2].x,decoded.players[2].x)
 assert.ok(!('echato' in send().decoded))
 send({bot:true})
})

test('Un cambio de equipo, de plaza o de misión no filtra datos privados ni altera la repetición',()=>{
 const {game,player,people,bases,signatures,send}=fixture()
 const first=send()
 player.bag.light--
 player.weapons[0].mag--
 const second=send()
 assert.deepEqual(Object.keys(second.payload.b),['0'])
 assert.equal(first.decoded.me.weapons[0].mag,9)
 assert.ok(second.decoded.players.every(p=>!p.bag&&!p.weapons&&!p.hp))
 player.vehicle=game.cars[0]
 player.vehicle.speed=12.56
 send()
 player.vehicle=null
 player.stance='crouch'
 player.posture=.6
 send()
 const run={kind:'forage',phase:'return',started:game.now,carId:'mini1'}
 game.forage.owner=player
 game.forage.run=run
 send()
 run.ambushAt=game.now+150
 run.ambushShots=1
 assert.equal(send().decoded.me.mission.ambushShots,1)
 game.forage.owner=null
 game.players.delete(people[0].id)
 assert.equal(send().decoded.me.id,player.id)
 bases.length=signatures.length=0
 assert.ok(send().payload.b)
})

test('El duelo conserva apoyos y contadores. Los servidores anteriores siguen funcionando',()=>{
 const {game,player,send}=fixture(true)
 const support=game.streaks.state(game.now)
 const initial=send({support})
 assert.equal(initial.payload.s,0)
 support.dogs.push({id:'dog1',team:player.team,x:2,y:4,z:6})
 send({support})
 assert.equal(decodeFrame([],initial.full),initial.full)
})
