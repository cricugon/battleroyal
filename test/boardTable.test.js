import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import test from 'node:test'
import {Match} from '../dist/match.mjs'
import {boardSeats,boardStandPoint,canSitBoard,boardDrinks,sipMs} from '../shared/boardTable.js'
import {barPoint,barYaw,barLocal,barUnlocked,insideBar} from '../shared/barNuevo.js'
import {storePoint} from '../shared/superM.js'
import {WineRun} from '../shared/wineRun.js'
import {standPoint} from '../shared/barMenu.js'
import {legalMoves} from '../shared/boardGames.js'
import {impactMs,knockMs,scoldMs} from '../shared/boardKnocks.js'
import {decodeFrame,describeRoom,encodeFrame} from '../shared/stateFrames.js'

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

test('Cubata y whisky se cobran una vez y dan cuatro tragos sin alterar el turno, la vida ni el blindaje',async()=>{
 for(const [game,item] of [['brisca','cubata'],['domino','whisky']]){
  const {m,players,act,start,tick,view,store,move}=setup()
  start(game,2,5)
  await m.publicCoins.flush()
  const {state,due,pot,round}=view(),i=state.turn,p=players[i]
  Object.assign(p,{hp:42,armor:31,barItem:'coffee'})
  let charges=0
  const request=randomUUID()
  store.barOrder=async(id,key,token,board)=>{
   charges++
   assert.equal(id,p.id)
   assert.equal(key,item)
   assert.equal(token,request.replaceAll('-',''))
   assert.equal(board,true)
   return {coins:p.wallet-boardDrinks[key].price}
  }
  const order=()=>act(i,'boardOrder',{item,request,price:0})
  const signatures=[],bases=[]
  function spectator(){
   const room=describeRoom({players:players.map(q=>m.publicState(q))})
   return decodeFrame(bases,encodeFrame(signatures,room,m.privateState(players[4]))).me.board.seats[i].drink
  }
  order();order()
  assert.ok(m.privateState(p).barPending)
  assert.equal(spectator(),undefined)
  await m.publicCoins.flush()
  assert.equal(p.wallet,43)
  assert.deepEqual(spectator(),{item,sips:4})
  assert.ok(view(1-i).state.hands[i].every(id=>id===-1))
  act(1-i,'boardSip',{seat:i,sips:4})
  act(i,'boardOrder',{item,request:randomUUID()})
  for(let n=4;n>0;n--){
   assert.equal(spectator().sips,n)
   act(i,'boardSip',{sips:n})
   act(i,'boardSip',{sips:n-1})
   assert.deepEqual(spectator(),{item,sips:n-1,sipAt:m.now})
   tick(sipMs)
   act(i,'boardSip',{sips:n})
  }
  assert.equal(spectator(),undefined)
  order()
  await m.publicCoins.flush()
  assert.equal(charges,1)
  assert.equal(p.barItem,'coffee')
  assert.deepEqual([p.wallet,p.hp,p.armor],[43,42,31])
  assert.deepEqual([view().state,view().due,view().pot,view().round],[state,due,pot,round])
  move(i,legalMoves(m.board.state,i)[0])
  assert.ok(view().state.serial>state.serial)
 }
})

test('El pedido de la partida respeta la apuesta pendiente y el vaso acompaña al dueño al cambiar de silla',async()=>{
 const {m,players,act,sit,join,view,store}=setup()
 const [p,q]=players
 let pay
 store.barOrder=()=>new Promise(resolve=>{pay=resolve})
 const order=(item='whisky',request=randomUUID())=>act(0,'boardOrder',{item,request})
 order()
 sit(0)
 order('beer')
 order('constructor')
 order('whisky','')
 act(0,'barOrder',{item:'cubata',request:randomUUID()})
 assert.equal(pay,undefined)
 p.wallet=6
 join(0,'domino',5)
 order()
 assert.equal(pay,undefined)
 act(0,'boardLeave')
 order()
 join(0,'domino',5)
 assert.deepEqual(view().queue,[])
 m.disconnect(p)
 sit(1,0)
 pay({coins:4})
 await m.publicCoins.flush()
 assert.equal(q.boardDrink,undefined)
 assert.equal(view().seats[0].drink,undefined)
 m.join({id:p.id,name:p.name,wineDone:true})
 sit(0,2)
 assert.deepEqual(view().seats[2].drink,{item:'whisky',sips:4})
 act(0,'boardSip',{sips:4})
 act(0,'boardStand')
 sit(0,3)
 assert.equal(view().seats[3].drink.sips,3)
 assert.equal(p.wallet,4)
})

test('La ronda renueva hasta cuatro vasos y solo paga quien invita, sin tocar el turno ni el bote',async()=>{
 for(const [game,count,item] of [['brisca',2,'whisky'],['domino',4,'cubata']]){
  const {m,players,act,start,view,store,notices}=setup()
  start(game,count,5)
  await m.publicCoins.flush()
  const host=players[1],guests=players.slice(0,count)
  host.boardDrink={item:'whisky',sips:1}
  const {state,due,pot,round,drinkVersion}=view()
  const request=randomUUID(),orders=[]
  store.barOrder=async(id,key,token,board,n)=>{
   orders.push([id,key,token,board,n])
   return {coins:host.wallet-n*boardDrinks[key].price}
  }
  const invite=version=>act(1,'boardRound',{item,version,request,quantity:1,price:0})
  invite(drinkVersion)
  invite(drinkVersion)
  act(0,'boardRound',{item,version:drinkVersion,request:randomUUID()})
  act(0,'boardOrder',{item,request:randomUUID()})
  act(1,'boardSip',{sips:1})
  assert.equal(host.boardDrink.sips,1)
  await m.publicCoins.flush()
  invite(view().drinkVersion)
  await m.publicCoins.flush()
  assert.deepEqual(orders,[[host.id,item,request.replaceAll('-',''),true,count]])
  for(const q of guests){
   assert.equal(q.wallet,q===host?45-2*count:45)
   assert.equal(q.barPending,undefined)
   assert.deepEqual(view().seats[q.boardSeat].drink,{item,sips:4})
   assert.ok(notices.some(n=>n.id===q.id&&n.text.includes(q===host?'Has invitado':host.name)))
  }
  act(0,'boardSip',{sips:4})
  assert.equal(host.boardDrink.sips,4)
  assert.equal(players[4].boardDrink,undefined)
  assert.equal(players[4].wallet,50)
  assert.deepEqual([view().state,view().due,view().pot,view().round],[state,due,pot,round])
 }
})

test('Una ronda respeta el saldo reservado y exige la misma mesa hasta iniciar el cobro',async()=>{
 const {m,players,act,sit,join,view,store}=setup()
 const [p,q,r]=players
 let charges=0
 store.barOrder=async()=>{charges++;return {coins:5}}
 const invite=(version=view().drinkVersion)=>act(0,'boardRound',{item:'cubata',version,request:randomUUID()})
 sit(0)
 invite()
 sit(1)
 const stale=view().drinkVersion
 act(1,'boardStand')
 sit(2,1)
 invite(stale)
 invite(null)
 p.wallet=8
 join(0,'domino',5)
 invite()
 assert.equal(charges,0)
 p.wallet=9
 r.boardDrink={item:'whisky',sips:2}
 let finish
 m.publicCoins.credit(p,'daily',()=>new Promise(resolve=>{finish=resolve}))
 invite()
 assert.ok(p.barPending&&r.barPending)
 act(2,'boardStand')
 sit(1)
 finish({coins:9})
 await m.publicCoins.flush()
 assert.equal(charges,0)
 assert.equal(r.boardDrink.sips,2)
 assert.ok(!r.barPending&&!p.barPending)
 invite()
 await m.publicCoins.flush()
 assert.equal(charges,1)
 assert.equal(p.wallet,5)
 assert.equal(q.boardDrink.sips,4)
 assert.deepEqual(view().queue,[0])
})

test('Al fallar el pago se conservan los vasos y una sustitución durante el cobro no se lleva la copa',async()=>{
 const {m,players,act,sit,view,store}=setup()
 const [p,q,r]=players
 sit(0);sit(1)
 q.boardDrink={item:'cubata',sips:2}
 const invite=()=>act(0,'boardRound',{item:'whisky',version:view().drinkVersion,request:randomUUID()})
 store.barOrder=async()=>({coins:50,error:'Pago rechazado'})
 invite()
 await m.publicCoins.flush()
 assert.deepEqual(q.boardDrink,{item:'cubata',sips:2})
 assert.equal(p.boardDrink,undefined)
 assert.ok(!q.barPending&&!p.barPending)
 let pay
 store.barOrder=()=>new Promise(resolve=>{pay=resolve})
 invite()
 m.disconnect(q)
 sit(2,1)
 pay({coins:46})
 await m.publicCoins.flush()
 assert.equal(p.wallet,46)
 assert.deepEqual(q.boardDrink,{item:'whisky',sips:4})
 assert.equal(r.boardDrink,undefined)
 assert.equal(view().seats[1].drink,undefined)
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

test('El aviso corresponde a una cola, incluso si cambia quien organiza la partida',()=>{
 const {m,players,act,sit,join}=setup(),b=m.board
 sit(0)
 join(0,'brisca',9)
 assert.equal(b.inviteId,null)
 assert.equal(b.acceptInvite(players[2]),false)
 join(0,'brisca',0)
 const id=b.inviteId
 assert.match(id,/^[a-f0-9-]{36}$/)
 sit(1)
 join(1)
 act(0,'boardLeave')
 assert.equal(b.admin,1)
 assert.equal(b.inviteId,id)
 act(1,'boardLeave')
 assert.equal(b.inviteId,null)
 join(0)
 const next=b.inviteId
 assert.notEqual(next,id)
 assert.ok(b.acceptInvite(players[2]))
 assert.equal(players[2].boardSeat,2)
 assert.deepEqual(b.queue,[0,2])
 assert.equal(b.inviteId,next)
})

test('Aceptar desde fuera coloca al jugador en la silla libre y solo se cobra al empezar',async()=>{
 const {m,players,act,sit,join,view,calls}=setup(),b=m.board,p=players[1]
 sit(0,2)
 join(0,'domino',10)
 const id=b.inviteId
 Object.assign(p,barPoint(0,75),{tunnel:true,stance:'prone',posture:2,vx:3,vz:4,reloadAt:m.now+500})
 p.input.firing=true
 const before=structuredClone(p)
 assert.equal(b.inviteReason(p),'')
 assert.deepEqual(p,before)
 assert.equal(b.acceptInvite(p),true)
 assert.equal(b.acceptInvite(p),false)
 assert.equal(b.inviteId,id)
 assert.equal(p.boardSeat,0)
 for(const [key,value] of Object.entries(boardSeats[0]))assert.equal(p[key],value)
 assert.ok(insideBar(p)&&!p.tunnel&&!p.input.firing&&!p.vx&&!p.vz&&!p.reloadAt&&!p.posture)
 assert.deepEqual(view(1).queue,[2,0])
 assert.equal(view(1).game,'domino')
 assert.equal(view(1).pot,20)
 assert.equal(p.wallet,50)
 assert.deepEqual(calls,[])
 act(0,'boardStart')
 assert.equal(b.acceptInvite(players[3]),false)
 await m.publicCoins.flush()
 assert.equal(b.acceptInvite(players[3]),false)
 assert.equal(calls.length,1)
 assert.deepEqual(calls[0].ids,[players[0].id,p.id])
 assert.equal(p.wallet,40)
})

test('Al aceptar se vuelven a comprobar la misión, el saldo, la actividad y las sillas',async()=>{
 const {m,players,sit,join}=setup(),b=m.board,p=players[1]
 sit(0)
 join(0,'brisca',5)
 Object.assign(p,barPoint(0,20))
 assert.equal(b.acceptInvite({...p}),false)
 const blocked=()=>{
  const before=structuredClone(p)
  assert.ok(b.inviteReason(p))
  assert.equal(b.acceptInvite(p),false)
  assert.deepEqual(p,before)
  assert.deepEqual(b.queue,[0])
 }
 for(const state of [{barAccess:false},{wineDone:false},{barTrapped:true},{connected:false},{dead:true},{bot:true},
  {team:'red'},{vehicle:m.cars[0]},{copilot:true},{cinematic:true},{housing:{}},{kartTrial:{}},{lakeTrip:{}},
  {riverTrip:{}},{vegaBusy:true},{trading:true},storePoint(0,-2),{barSeat:0},{barPending:true},{wallet:4},
  {hunt:{}},{smoke:{}},{jump:1},{vy:1},{vault:{}}]){
  assert.equal(b.inviteReason(p),'')
  const before={...p}
  Object.assign(p,state)
  blocked()
  for(const key of Object.keys(state))delete p[key]
  Object.assign(p,before)
 }
 m.mowing.owner=p
 blocked()
 m.mowing.owner=null
 m.publicCoins.board([p.id],()=>({coins:{[p.id]:5}}))
 blocked()
 await m.publicCoins.flush()
 assert.equal(b.inviteReason(p),'')
 for(let i=2;i<=4;i++)sit(i,i-1)
 assert.equal(b.inviteReason(p),'Mesa llena')
 blocked()
 m.disconnect(players[2])
 p.deck=p.y
 assert.equal(b.acceptInvite(p),true)
 assert.equal(p.boardSeat,1)
 assert.ok(insideBar(p))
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

test('Golpes en brisca y dominó solo de participantes de esa ronda, sin mover ficha ni parar el reloj',()=>{
 for(const game of ['brisca','domino']){
  const {m,players,act,sit,start,tick,view,move}=setup()
  const knock=(seat,round=m.board.round)=>act(seat,'boardKnock',{round,seat:2,anger:9,at:0})
  sit(3)
  knock(3)
  start(game,2)
  const {round,due,state}=view(),turn=state.turn,other=1-turn
  const before=structuredClone(view(turn).state)
  knock(turn,'ronda caducada')
  knock(3) // Se sentó, pero no se apuntó.
  knock(4)
  assert.equal(view().knocks,undefined)
  knock(other)
  const first=view().knocks
  assert.equal(first.hands[other],m.now)
  assert.equal(first.hands[2],null)
  assert.equal(first.at,m.now+impactMs)
  assert.ok(first.anger>0&&first.anger<.5)
  tick(knockMs-1)
  knock(other)
  assert.deepEqual(view(turn).knocks,first)
  tick(1)
  knock(other)
  knock(turn)
  const both=view().knocks
  assert.equal(both.hands[turn],m.now)
  assert.equal(both.hands[other],m.now)
  assert.ok(both.anger>first.anger)
  assert.equal(view().due,due)
  assert.deepEqual(view(turn).state,before)
  for(const seat of [turn,other,3,4])assert.deepEqual(view(seat).knocks,both)
  assert.equal(m.publicState(players[turn]).knocks,undefined)
  Object.assign(players[4],barPoint(0,20))
  assert.equal(view(4),undefined)
  move(turn,legalMoves(before)[0])
  assert.equal(view(turn).state.serial,before.serial+1)
  act(other,'boardStand')
  tick(knockMs)
  knock(turn,round)
  assert.deepEqual(view(turn).knocks.hands,both.hands)
  tick(impactMs+scoldMs)
  assert.equal(view(turn).knocks,undefined)
  tick(10000)
  assert.equal(view(turn).phase,'lobby')
  assert.equal(m.board.knocks.heat,0)
 }
})

function knockSeries({act,m,tick},seats,count){
 for(let i=0;i<count;i++){
  tick(knockMs)
  act(seats[i%seats.length],'boardKnock',{round:m.board.round})
 }
}

test('Un solo aviso por partida, compartido y sin contador. Pausa el turno y devuelve las mismas manos',()=>{
 for(const game of ['brisca','domino']){
  const room=setup(),{start,m,view,act,tick,move}=room
  start(game,3)
  const {round,due,state}=view(),turn=state.turn
  knockSeries(room,[0,1,2],9)
  tick(due-m.now-320)
  assert.equal(view().knocks,undefined) // El enfado de la barra ya se ha enfriado.
  assert.equal(view().visit,undefined)
  act(2,'boardKnock',{round})
  const {visit,knocks}=view()
  assert.equal(visit.expel,false)
  assert.deepEqual(Object.keys(visit).sort(),['at','expel','text','until'])
  assert.deepEqual(Object.keys(knocks).sort(),['anger','at','hands','reply'])
  for(let i=0;i<3;i++){
   assert.deepEqual(view(i).visit,visit)
   assert.ok(view(i).state.hands[(i+1)%3].every(id=>id===-1))
  }
  tick(visit.until-m.now-1)
  for(const type of ['boardKnock','boardStand','boardLeave','boardSip'])act(turn,type,{round})
  move(turn,legalMoves(m.board.state)[0])
  assert.deepEqual(view().state,state)
  assert.deepEqual(view().queue,[0,1,2])
  tick(1)
  assert.equal(view().visit,undefined)
  assert.equal(view().due-m.now,320)
  move(turn,legalMoves(m.board.state)[0])
  assert.equal(view().state.serial,1)
 }
})

test('La segunda visita expulsa a la cuadrilla, deja al público dentro y olvida los golpes de la ronda anterior',()=>{
 for(const game of ['domino','brisca']){
  const room=setup(),{m,players,act,start,tick,view,calls}=room
  start(game,4)
  const knock=i=>act(i,'boardKnock',{round:m.board.round})
  knockSeries(room,[1,3],10)
  tick(view().visit.until-m.now)
  knockSeries(room,[0,1,2],19)
  assert.equal(view().visit,undefined)
  knock(0) // La misma mano aún está sobre la mesa.
  assert.equal(view().visit,undefined)
  knock(3)
  knock(1)
  const {visit}=view()
  assert.ok(visit.expel)
  assert.equal(visit.by,players[3].name)
  tick(visit.until-m.now-1)
  assert.ok(players.every(insideBar))
  tick(1)
  assert.equal(view().phase,'lobby')
  assert.ok(!view().state&&!view().visit&&!view().knocks)
  assert.equal(calls.length,0)
  assert.ok(insideBar(players[4]))
  const spots=players.slice(0,4)
  for(const p of spots){
   assert.ok(!insideBar(p)&&barLocal(p).z>0&&p.boardSeat==null&&!m.carAt(p.x,p.z))
   assert.ok(spots.every(other=>p===other||Math.hypot(p.x-other.x,p.z-other.z)>.8))
   Object.assign(p,boardStandPoint())
  }
  start(game,2)
  knockSeries(room,[1,0],10)
  assert.equal(view().visit.expel,false)
 }
})

test('Al echarlos cobra el líder del último instante, salvo si fue quien dio el golpe',async()=>{
 for(const game of ['brisca','domino'])for(const offender of [0,2]){
  const room=setup(),{m,players,act,start,view,tick,calls}=room
  start(game,4,5)
  await m.publicCoins.flush()
  const {round}=view()
  knockSeries(room,[0,1],10)
  tick(view().visit.until-m.now)
  knockSeries(room,[1,3],19)
  // Solo cuenta el marcador del servidor al recibir el golpe.
  const g=m.board.state
  Object.assign(g.scores,game==='brisca'?[11,7,23,3]:[13,21,5,8])
  act(offender,'boardKnock',{round,leader:1,recipients:[players[1].id]})
  assert.ok(view().visit.expel)
  const recipients=offender===2?[3,0,1]:[2]
  for(const seat of g.order){
   const {state,visit}=view(seat)
   assert.equal(visit.leader,2)
   assert.deepEqual(visit.paid,recipients)
   for(const other of g.order)if(other!==seat){
    assert.ok(state.hands[other].every(id=>id===-1))
    if(game==='domino')assert.equal(state.scores[other],undefined)
   }
  }
  m.disconnect(players[2])
  await m.publicCoins.flush()
  assert.deepEqual(calls[1],{round,winner:{offender:players[offender].id,recipients:recipients.map(i=>players[i].id)}})
 }
})

test('Expulsión con empate por la cabeza en brisca y dominó, con y sin jugada que desempate',async()=>{
 for(const game of ['brisca','domino'])for(const tiebreak of [true,false]){
  const room=setup(),{m,players,start,view,tick,calls}=room
  start(game,4,5)
  await m.publicCoins.flush()
  knockSeries(room,[1,3],10)
  tick(view().visit.until-m.now)
  const g=m.board.state
  if(game==='domino'){
   Object.assign(g.scores,[8,19,8,17])
   if(tiebreak)g.closer=1 // Desde la última ficha se llega a la 2 antes que a la 0.
  }else if(tiebreak){
   Object.assign(g.scores,[12,5,12,4])
   g.won=[0,3,2,1] // La última de las dos sillas empatadas fue la 2.
  }
  knockSeries(room,[1,3],20)
  await m.publicCoins.flush()
  const recipients=tiebreak?[2]:game==='brisca'?[0,1,2]:[0,2]
  assert.deepEqual(calls[1].winner,{offender:players[3].id,recipients:recipients.map(i=>players[i].id)})
 }
})

test('La expulsión se decide al golpe. Un abandono previo, un golpe simultáneo y una desconexión posterior no alteran el reparto',async()=>{
 const room=setup(),{m,players,sit,join,act,view,tick,calls}=room
 for(const i of [3,0,2,1]){sit(i);join(i,'domino',5)}
 act(3,'boardStart')
 await m.publicCoins.flush()
 const {round}=view()
 knockSeries(room,[1,2],10)
 tick(view().visit.until-m.now)
 act(2,'boardStand')
 // La silla 2 ya se retiró. De los que siguen, la 0 tiene menos puntos.
 Object.assign(m.board.state.scores,[6,13,2,21])
 knockSeries(room,[3,1],19)
 act(0,'boardKnock',{round,seat:3})
 act(1,'boardKnock',{round})
 act(0,'boardStand')
 assert.equal(players[0].boardSeat,0)
 assert.equal(view().visit.by,players[0].name)
 m.disconnect(players[0])
 assert.ok(!insideBar(players[0]))
 tick(view().visit.until-m.now)
 await m.publicCoins.flush()
 assert.equal(calls.length,2)
 assert.deepEqual(calls[1],{round,winner:{offender:players[0].id,recipients:[players[1].id,players[3].id]}})
 assert.deepEqual(players.map(insideBar),[false,false,true,false,true])
 assert.equal(view().phase,'lobby')
})

test('Si aún falta pedir el vino, la expulsión permite volver a entrar sin completar ni cancelar el encargo',()=>{
 const room=setup(),{players,m,start,view,tick}=room
 const p=players[0]
 p.wineDone=false
 p.barTrapped=true
 m.wine.owner=p
 m.wine.run=new WineRun(m.now)
 m.wine.run.to('talk',m.now)
 start('brisca',2)
 knockSeries(room,[0,1],10)
 tick(view().visit.until-m.now)
 knockSeries(room,[1,0],20)
 tick(view().visit.until-m.now)
 assert.ok(!insideBar(p)&&barUnlocked(p)&&!p.wineDone)
 assert.equal(m.wine.run.phase,'bar')
 Object.assign(p,barPoint(0,-.7))
 tick()
 assert.equal(m.wine.run.phase,'panorama')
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
