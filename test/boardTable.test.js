import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../dist/match.mjs'
import {boardSeats,boardStandPoint,canSitBoard} from '../shared/boardTable.js'
import {barPoint,barYaw,insideBar} from '../shared/barNuevo.js'
import {standPoint} from '../shared/barMenu.js'
import {legalMoves} from '../shared/boardGames.js'

function setup(duel=false){
 const calls=[],notices=[]
 const m=new Match({now:900000,crowd:false,duel,publicRewards:duel?undefined:{},
  tell(id,kind,text){if(kind==='notice')notices.push({id,text})}})
 const players=['Ana','Paco','Marta','Carla','Julián'].map(id=>{
  const p=m.join({id,name:id,wineDone:true},'pc',duel?'blue':undefined)
  return Object.assign(p,boardStandPoint(),{wallet:50})
 })
 const store={
  async boardStart(round,ids,stake){
   const coins=Object.fromEntries(ids.map(id=>[id,m.players.get(id).wallet-stake]))
   calls.push({round,ids,stake})
   return {coins}
  },
  async boardFinish(round,winner){
   calls.push({round,winner})
   const {ids,stake}=calls.find(c=>c.round===round)
   const coins={}
   for(const id of ids)coins[id]=(m.players.get(id)?.wallet??0)+(winner===null?stake:id===winner?stake*ids.length:0)
   return {coins}
  }
 }
 m.counter={store,step(){},busy(){return false},close(){}}
 const act=(i,type,opts)=>m.action(players[i],{type,...opts})
 const sit=(i,seat=i)=>act(i,'boardSit',{seat})
 const join=(i,game='brisca',stake=0)=>act(i,'boardJoin',{game,stake})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const view=(i=4)=>m.privateState(players[i]).board
 const move=(i,v)=>act(i,'boardMove',{round:m.board.round,serial:m.board.state.serial,...v})
 const start=(game,count,stake=0)=>{
  for(let i=0;i<count;i++){sit(i);join(i,game,stake)}
  act(0,'boardStart')
 }
 return {m,players,act,sit,join,tick,view,move,start,store,calls,notices}
}

test('Cuatro asientos en otra mesa, solo dentro, con acceso y sin mezclarse con la comida',()=>{
 const {m,players,act,sit,tick,view}=setup()
 const [p,q]=players
 p.barAccess=false
 sit(0)
 assert.equal(p.boardSeat,undefined)
 p.barAccess=true
 Object.assign(p,standPoint())
 sit(0)
 assert.equal(p.boardSeat,undefined)
 act(0,'barSit',{seat:0})
 sit(0)
 assert.equal(p.barSeat,0)
 assert.equal(p.boardSeat,undefined)
 act(0,'barStand')
 Object.assign(p,boardStandPoint())
 assert.ok(canSitBoard(p))
 for(const seat of [-1,4,0.5,null,'0'])sit(0,seat)
 assert.equal(p.boardSeat,undefined)
 for(let i=0;i<4;i++)sit(i)
 sit(4,0)
 assert.equal(players[4].boardSeat,undefined)
 assert.equal(view().seats[0].id,p.id)
 assert.equal(m.publicState(p).boardSeat,0)
 assert.equal(m.publicState(p,false,false).boardSeat,undefined)
 assert.equal(m.privateState(p).boardSeat,0)
 assert.equal(m.publicState(p).board,undefined)
 for(const type of ['jump','holster','barSit','prone','use'])act(0,type,{seat:1})
 m.input(p,{yaw:1,pitch:-.42,forward:1,right:1,firing:true})
 tick()
 assert.equal(p.x,boardSeats[0].x)
 assert.equal(p.z,boardSeats[0].z)
 assert.equal(p.yaw,1)
 assert.ok(!p.jump&&!p.holstered&&!p.input.firing&&p.barSeat==null)
 act(0,'boardStand')
 assert.ok(insideBar(p)&&canSitBoard(p))
 Object.assign(p,barPoint(0,25))
 assert.equal(view(0),undefined)
 m.disconnect(q)
 sit(4,1)
 assert.equal(players[4].boardSeat,1)
 const duel=setup(true)
 duel.players[0].barAccess=true
 duel.sit(0)
 assert.equal(duel.players[0].boardSeat,undefined)
})

test('Desde la puerta se puede caminar entre la pared y las sillas hasta la mesa de juegos',()=>{
 const {m,players,tick,sit,act}=setup()
 const [p]=players
 Object.assign(p,barPoint(0,.35))
 function walk(right,forward,ticks){
  for(let i=0;i<ticks;i++){
   m.input(p,{yaw:barYaw,pitch:0,right,forward})
   tick()
  }
 }
 walk(0,1,12)
 walk(1,0,40)
 walk(0,1,9)
 assert.ok(canSitBoard(p))
 sit(0,3)
 assert.equal(p.boardSeat,3)
 act(0,'boardStand')
 const start=p.x
 walk(0,1,6)
 assert.notEqual(p.x,start)
})

test('El primero en apuntarse organiza. La oferta se acepta expresamente y la suplencia respeta la cola',()=>{
 const {players,sit,join,act,view,calls}=setup()
 for(let i=0;i<4;i++)sit(i)
 join(1,'poker')
 join(1,'domino',3)
 join(1,'brisca','2')
 assert.deepEqual(view().queue,[])
 join(2,'domino',5)
 act(2,'boardStart')
 assert.equal(view().phase,'lobby')
 join(0,'brisca',5)
 join(0,'domino',10)
 join(2,'brisca',0)
 players[1].wallet=4
 join(1,'domino',5)
 assert.deepEqual(view().queue,[2])
 join(3,'domino',5)
 join(3,'domino',5)
 join(0,'domino',5)
 assert.equal(view().admin,2)
 assert.equal(view().pot,15)
 act(0,'boardStart')
 assert.equal(calls.length,0)
 act(2,'boardLeave')
 assert.equal(players[2].boardSeat,2)
 assert.equal(view().admin,3)
 assert.deepEqual(view().queue,[3,0])
 act(3,'boardStand')
 assert.equal(view().admin,0)
 assert.equal(view().due,0)
 act(0,'boardLeave')
 assert.equal(view().admin,null)
 assert.equal(view().game,null)
 join(0,'brisca')
 assert.equal(view().game,'brisca')
})

test('Inactividad de 90 s en silla y administración. No se expulsa al único inscrito',()=>{
 const {players,sit,join,tick,view}=setup()
 sit(0);sit(1)
 join(0)
 tick(90000)
 assert.equal(players[0].boardSeat,0)
 assert.equal(players[1].boardSeat,undefined)
 sit(1);join(1)
 tick(89999)
 assert.equal(view().admin,0)
 tick(1)
 assert.equal(view().admin,1)
 assert.equal(players[0].boardSeat,undefined)
 tick(180000)
 assert.equal(players[1].boardSeat,1)
})

test('Brisca y dominó entre 2, 3 y 4. Jugadas validadas, manos de espectador, pozo oculto y resultado',()=>{
 for(const game of ['brisca','domino'])for(const count of [2,3,4]){
  const {m,players,start,move,view,tick,calls,sit}=setup()
  start(game,count)
  assert.equal(view().phase,'playing')
  if(count<4){
   sit(count)
   assert.equal(players[count].boardSeat,undefined)
  }
  const g=m.board.state
  for(let n=0;n<200&&g.winner==null;n++){
   const i=g.turn,other=(i+1)%count,serial=g.serial
   const hidden=view(other).state
   assert.equal(view().state.stock,g.stock.length)
   assert.deepEqual(view().state.hands,g.hands)
   assert.deepEqual(hidden.hands[other],g.hands[other])
   assert.deepEqual(hidden.hands[i],g.hands[i].map(()=>-1))
   if(game==='domino'){
    assert.deepEqual(hidden.scores,{[other]:g.scores[other]})
    if(!g.chain.length)assert.equal(hidden.first,undefined)
   }
   const v=legalMoves(view(i).state)[0]
   assert.ok(v)
   if(view().readyAt>m.now){
    move(i,v)
    assert.equal(g.serial,serial)
    tick(view().readyAt-m.now)
   }
   move(other,v)
   move(i,{...v,round:'ronda anterior'})
   move(i,{...v,serial:serial-1})
   move(i,{move:'play',piece:999})
   assert.equal(g.serial,serial)
   move(i,v)
   assert.equal(g.serial,serial+1)
   if(v.move==='draw'&&g.winner==null){
    assert.equal(view(other).state.last.piece,undefined)
    assert.ok(Number.isInteger(view().state.last.piece))
   }
  }
  assert.ok(g.winner!=null)
  assert.equal(view().phase,'finished')
  assert.equal(calls.length,0)
  tick(10000)
  assert.equal(view().phase,'lobby')
  assert.equal(view().state,null)
  assert.deepEqual(view().queue,[])
 }
})

test('Abandono y desconexión dejan el bote íntegro al último. Una sola liquidación y saldo real',async()=>{
 const {m,players,calls,act,view,sit,join}=setup()
 for(const seat of [3,0,1,2]){sit(seat);join(seat,'domino',5)}
 act(3,'boardStart')
 act(3,'boardStart')
 assert.equal(view().phase,'starting')
 await m.publicCoins.flush()
 assert.equal(view().phase,'playing')
 assert.deepEqual(calls[0].ids,[3,0,1,2].map(i=>players[i].id))
 assert.equal(players[0].wallet,45)
 act(1,'boardLeave')
 act(1,'boardLeave')
 m.disconnect(players[2])
 act(3,'boardStand')
 assert.equal(view().phase,'paying')
 assert.equal(view().names[2],players[2].name)
 assert.equal(view().state.winner,0)
 assert.equal(view().pot,20)
 await m.publicCoins.flush()
 assert.equal(view().phase,'finished')
 assert.equal(calls.length,2)
 assert.deepEqual(calls[1],{round:calls[0].round,winner:players[0].id})
 assert.equal(players[0].wallet,65)
 assert.equal(players[1].wallet,45)
})

test('El reloj de 45 s retira al jugador y no deja dos partidas simultáneas',()=>{
 const {start,view,tick,players}=setup()
 start('brisca',2)
 const turn=view().state.turn
 tick(44999)
 assert.equal(view().phase,'playing')
 tick(1)
 assert.equal(players[turn].boardSeat,undefined)
 assert.equal(view().state.winner,1-turn)
 assert.equal(view().phase,'finished')
})

test('Si cambia el grupo durante el cargo se devuelve a todos. Sin saldo no hay reparto',async()=>{
 const {m,start,store,calls,view,players,act,join,notices}=setup()
 start('domino',3,2)
 m.disconnect(players[0])
 await m.publicCoins.flush()
 await m.publicCoins.flush()
 assert.equal(calls[1].winner,null)
 assert.equal(view().phase,'lobby')
 assert.deepEqual(players.slice(0,3).map(p=>p.wallet),[50,50,50])
 store.boardStart=async()=>({coins:{},error:'Saldo insuficiente'})
 join(1,'brisca',1)
 join(2,'brisca',1)
 act(1,'boardStart')
 assert.equal(view().phase,'starting')
 await m.publicCoins.flush()
 assert.equal(notices.at(-1).text,'Saldo insuficiente')
 assert.equal(view().phase,'lobby')
 assert.equal(view().state,null)
 assert.equal(calls.length,2)
})
