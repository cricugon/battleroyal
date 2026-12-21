import test from 'node:test'
import assert from 'node:assert/strict'
import {assignDuelAwards} from '../server/rewards.js'
import {MatchLog} from '../server/matchLog.js'
import {MEDAL_LABELS} from '../shared/duelAwards.js'

const player=(team,kills=0,deaths=0,bestStreak=0)=>({team,kills,deaths,bestStreak,connected:true})

test('Los cuatro méritos del duelo pueden repartirse entre ganadores y perdedores',()=>{
 const players=[player('red',12,9,4),player('red',9,7,7),player('blue',8,3,5),player('blue',2,1,1)]
 assignDuelAwards({winner:'red',players})
 assert.deepEqual(players.map(p=>p.awards),[
  {team:2,medals:['kills'],total:3},
  {team:2,medals:['streak'],total:3},
  {team:1,medals:['ratio'],total:2},
  {team:1,medals:['survivor'],total:2}
 ])
 assert.deepEqual(new Set(players.flatMap(p=>p.awards.medals)),new Set(Object.keys(MEDAL_LABELS)))
})

test('Empate entre equipos y méritos compartidos, sin contar al que abandonó',()=>{
 const out={...player('red',20,0,20),connected:false}
 const players=[player('red',6,2,4),player('blue',9,3,4),player('red',3,4,2),player('blue',0,2),out]
 const eligible=assignDuelAwards({winner:null,players})
 assert.equal(eligible.length,4)
 assert.ok(!out.awards)
 assert.deepEqual(eligible.map(p=>p.awards),[
  {team:1,medals:['streak','ratio','survivor'],total:4},
  {team:1,medals:['streak','ratio','kills'],total:4},
  {team:1,medals:[],total:1},
  {team:1,medals:['survivor'],total:2}
 ])
})

test('B/M compara los valores sin redondear y usa un divisor de uno sin muertes',()=>{
 const players=[player('blue',30,29,2),player('blue',1,0,1),player('red',31,30,3),player('red',0,2)]
 assignDuelAwards({winner:null,players})
 assert.deepEqual(players.filter(p=>p.awards.medals.includes('ratio')),[players[0]])
 assert.deepEqual(players[1].awards.medals,['survivor'])
})

test('Sin bajas ni muertes solo se cobra el empate, sin 2 contra 2 no se cobra nada',()=>{
 const four=['red','blue','red','blue'].map(team=>player(team))
 for(const players of [four.slice(0,3),[...four.slice(0,3),player('red')]]){
  assert.deepEqual(assignDuelAwards({winner:'red',players}),[])
  assert.ok(players.every(p=>!p.awards))
 }
 assignDuelAwards({winner:null,players:four})
 for(const p of four)assert.deepEqual(p.awards,{team:1,medals:[],total:1})
})

test('La racha premiada es la máxima del duelo aunque el jugador muera antes del cierre',()=>{
 const history=new MatchLog(()=>{})
 const players=[player('blue'),player('blue'),player('red'),player('red')]
 const [a,,b]=players
 for(const p of players)history.join(Object.assign(p,{joinedAt:0}))
 a.streak=1
 history.kill(a,b,'pistol',10)
 a.streak=2
 history.kill(a,b,'pistol',20)
 a.streak=0
 b.streak=1
 history.kill(b,a,'rifle',30)
 Object.assign(a,{kills:2,deaths:1})
 Object.assign(b,{kills:1,deaths:2})
 for(const p of players)p.bestStreak=history.bestStreak(p)
 assignDuelAwards({winner:'blue',players})
 assert.deepEqual(players.filter(p=>p.awards.medals.includes('streak')),[a])
 assert.equal(a.bestStreak,2)
})
