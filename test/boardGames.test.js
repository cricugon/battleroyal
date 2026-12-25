import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,legalMoves,play,forfeit,tileId,halves,points} from '../shared/boardGames.js'

function action(g,move,piece,side){
 const {turn,serial}=g
 assert.ok(play(g,turn,{move,piece,side}))
 assert.equal(g.serial,serial+1)
}

test('Brisca · gana el as al tres, se cambia el siete y el último roba el triunfo descubierto',()=>{
 const g=createGame('brisca',[0,1])
 // Queda una ronda de robos. El triunfo es el as de bastos.
 Object.assign(g,{turn:0,hands:{0:[0,36,14],1:[2,20,24]},stock:[30,11],trump:30})
 assert.equal(play(g,0,{move:'swap',piece:36}),false)
 action(g,'play',0)
 assert.equal(play(g,0,{move:'play',piece:36}),false)
 action(g,'play',2)
 assert.equal(g.last.to,0)
 assert.equal(g.last.total,21)
 assert.equal(g.scores[0],21)
 assert.deepEqual(g.draw,[0,1])
 assert.equal(play(g,0,{move:'play',piece:14}),false)
 assert.equal(play(g,1,{move:'draw'}),false)
 action(g,'swap',36)
 assert.equal(g.trump,36)
 assert.deepEqual(g.stock,[36,11])
 assert.deepEqual(g.hands[0],[30,14])
 action(g,'draw')
 assert.equal(g.last.piece,11)
 assert.equal(g.turn,1)
 assert.deepEqual(legalMoves(g),[{move:'draw'}])
 action(g,'draw')
 assert.equal(g.last.piece,36)
 assert.equal(g.stock.length,0)
 assert.equal(g.turn,0)
 assert.equal(g.phase,'play')
 assert.equal(play(g,0,{move:'draw'}),false)
})

test('Brisca · el triunfo sin tantos se cambia por el dos del palo, solo tras ganar la baza',()=>{
 const g=createGame('brisca',[2,3])
 Object.assign(g,{turn:3,hands:{2:[0,11],3:[36,31]},stock:[34,17],trump:34,phase:'draw',won:[2],draw:[3]})
 assert.deepEqual(legalMoves(g),[{move:'draw'}])
 g.won.push(3)
 assert.equal(play(g,3,{move:'swap',piece:36}),false)
 action(g,'swap',31)
 assert.equal(g.stock[0],31)
 assert.ok(g.hands[3].includes(34))
})

test('Brisca · con empate a sesenta gana la última baza aunque no sume puntos',()=>{
 const g=createGame('brisca',[3,1])
 Object.assign(g,{turn:3,hands:{3:[4],1:[16]},stock:[],trump:16,scores:{3:60,1:60},won:[1,3]})
 action(g,'play',4)
 action(g,'play',16)
 assert.equal(g.last.total,0)
 assert.equal(g.winner,1)
 assert.equal(g.phase,'done')
 assert.deepEqual(legalMoves(g),[])
 assert.ok(!forfeit(g,1))
})

test('Dominó · se debe robar hasta poder encajar o agotar el pozo. Los dos extremos orientan la ficha',()=>{
 const g=createGame('domino',[0,1])
 Object.assign(g,{turn:0,chain:[[4,5]],stock:[tileId(0,4),tileId(1,1)],
  hands:{0:[tileId(2,2)],1:[tileId(1,5)]},scores:{0:4,1:6}})
 assert.deepEqual(legalMoves(g),[{move:'draw'}])
 assert.equal(play(g,0,{move:'pass'}),false)
 action(g,'draw')
 assert.equal(g.turn,0)
 assert.deepEqual(legalMoves(g),[{move:'draw'}])
 action(g,'draw')
 assert.deepEqual(legalMoves(g),[{move:'play',piece:tileId(0,4),side:'left'}])
 assert.equal(play(g,0,{move:'play',piece:tileId(0,4),side:'right'}),false)
 action(g,'play',tileId(0,4),'left')
 assert.equal(g.scores[0],6)
 action(g,'play',tileId(1,5),'right')
 assert.deepEqual(g.chain,[[0,4],[4,5],[5,1]])
 assert.equal(g.winner,1)
 assert.equal(g.reason,'out')
})

test('Dominó · un cierre requiere que pasen todos. El mínimo empatado se busca desde quien cerró',()=>{
 for(const [closer,winner] of [[2,2],[0,1]]){
  const g=createGame('domino',[0,1,2])
  Object.assign(g,{turn:(closer+1)%3,closer,stock:[],chain:[[6,6]],
   hands:{0:[tileId(3,4)],1:[tileId(1,2)],2:[tileId(0,3)]},scores:{0:7,1:3,2:3}})
  action(g,'pass')
  action(g,'pass')
  assert.equal(g.winner,null)
  action(g,'pass')
  assert.equal(g.winner,winner)
  assert.equal(g.reason,'blocked')
 }
})

test('Repartos aleatorios de dos a cuatro, con y sin retiradas, terminan con un solo ganador activo',()=>{
 for(const game of ['brisca','domino'])for(const count of [2,3,4])for(let n=0;n<40;n++){
  const order=[2,0,3,1].slice(0,count)
  const g=createGame(game,order)
  const deck=[...Object.values(g.hands).flat(),...g.stock]
  assert.equal(deck.length,game==='domino'?28:count===3?39:40)
  assert.equal(new Set(deck).size,deck.length)
  if(game==='brisca')assert.equal(deck.reduce((sum,id)=>sum+points(id),0),120)
  for(let turn=0;turn<180&&g.winner==null;turn++){
   const active=order.filter(s=>!g.out.includes(s))
   assert.ok(active.includes(g.turn))
   const moves=legalMoves(g)
   assert.ok(moves.length)
   const serial=g.serial
   if(n%2&&turn===n%23||n%4===3&&turn===24){
    const seat=active[n%active.length]
    assert.ok(forfeit(g,seat))
    assert.ok(!forfeit(g,seat))
    assert.deepEqual(legalMoves(g,seat),[])
   }else assert.ok(play(g,g.turn,moves[n%moves.length]))
   assert.equal(g.serial,serial+1)
   for(const seat of order){
    if(g.out.includes(seat))assert.equal(g.hands[seat].length,0)
    else if(game==='domino')assert.equal(g.scores[seat],g.hands[seat].flatMap(halves).reduce((a,b)=>a+b,0))
    else assert.ok(g.hands[seat].length<=3)
   }
  }
  assert.equal(g.phase,'done')
  assert.ok(order.includes(g.winner)&&!g.out.includes(g.winner))
  assert.deepEqual(g.order,order)
  if(game==='brisca'&&!g.out.length){
   assert.equal(Object.values(g.scores).reduce((a,b)=>a+b,0),120)
   assert.equal(g.stock.length,0)
   assert.equal(g.scores[g.winner],Math.max(...Object.values(g.scores)))
  }
 }
})
