import test from 'node:test'
import assert from 'node:assert/strict'
import {DuelActivity} from '../server/duelActivity.js'
import {Match} from '../dist/match.mjs'
import {eligiblePlayers} from '../server/rewards.js'

function setup(n=4){
 const tracker=new DuelActivity(0)
 const players=Array.from({length:n},(_,i)=>({
  team:i%2?'red':'blue',connected:true,life:1,x:0,z:0,pitch:0,yaw:0,
  input:{yaw:0,pitch:0},weapons:[null,null],slot:0
 }))
 let now=0
 function advance(ms,step){
  const end=now+ms
  while(now<end){
   now+=250
   step?.(now)
   tracker.update(players,now)
  }
 }
 return {tracker,players,advance}
}

test('El umbral del 40 % se calcula sin redondear y los dos avisos se separan un minuto',()=>{
 for(const [total,needed] of [[4,2],[5,2],[6,3],[8,4],[10,4],[24,10]]){
  const {tracker,players,advance}=setup(total)
  const move=()=>{for(const p of players.slice(needed))p.x+=.6}
  advance(74750,move)
  assert.ok(!tracker.notice)
  tracker.engage(players[0])
  advance(75000-250,move)
  assert.ok(!tracker.notice)
  advance(250,move)
  assert.deepEqual(tracker.notice,{stage:'warning',total,inactive:needed,remaining:60000})
  advance(59750,move)
  assert.equal(tracker.notice.stage,'warning')
  assert.equal(tracker.notice.remaining,250)
  advance(250,move)
  assert.ok(tracker.blocked)
  assert.equal(tracker.notice.remaining,0)
  for(const p of players)tracker.engage(p)
  advance(1000)
  assert.ok(tracker.blocked)
  assert.deepEqual(eligiblePlayers({players,rewardsBlocked:true}),[])
 }
})

test('Un francotirador puede vigilar quieto, con correcciones finas de mira y sin hacer bajas',()=>{
 const {tracker,players,advance}=setup()
 const [sniper,marksman,scout]=players
 sniper.weapons[0]={id:'sniper'}
 marksman.weapons[0]={id:'marksman'}
 sniper.input.aim=marksman.input.aim=true
 advance(600000,now=>{
  if(now%15000===0){
   sniper.input.yaw=sniper.yaw+=.006
   marksman.input.pitch=marksman.pitch+=.01
   scout.input.yaw=scout.yaw+=.07
  }
  assert.ok(!tracker.notice)
 })
})

test('No cuentan el ruido, el giro al cruzar 2π, dejar la mira fija o pulsar contra una pared',()=>{
 const {tracker,players,advance}=setup()
 const [small,scope,wrap,wall]=players
 scope.weapons[0]={id:'sniper'}
 scope.input.aim=true
 wall.input.forward=1
 advance(75000,now=>{
  small.x=Math.sin(now)*.25
  scope.input.pitch=scope.pitch=Math.sin(now)*.001
  wrap.input.yaw=wrap.yaw=now%500?0:Math.PI*2-.002
 })
 assert.equal(tracker.notice.inactive,4)
 // Ni un paso corto aislado ni recoger y tirar lo mismo de forma repetida bastan.
 small.x=2
 advance(60000,()=>tracker.gear(wall))
 assert.equal(tracker.notice.inactive,4)
 assert.ok(tracker.blocked)
})

test('Recuperar la actividad retira el aviso y una nueva infracción vuelve a tener su plazo completo',()=>{
 const {tracker,players,advance}=setup()
 const [a,b,c]=players
 a.vehicle={}
 advance(130000)
 assert.equal(tracker.notice.remaining,5000)
 a.x=8
 b.z=6
 c.x=2
 tracker.gear(c)
 advance(250)
 assert.ok(!tracker.notice)
 assert.equal(eligiblePlayers({players}).length,4)
 advance(75000)
 assert.equal(tracker.notice.stage,'warning')
 assert.equal(tracker.notice.remaining,60000)
})

test('Morir o reaparecer no borra el tiempo anterior ni suma tiempo muerto o desplazamientos falsos',()=>{
 const {tracker,players,advance}=setup()
 advance(60000)
 for(const p of players)p.dead=true
 advance(25000)
 assert.ok(!tracker.notice)
 for(const p of players)Object.assign(p,{dead:false,life:2,x:120,yaw:1})
 advance(14750)
 assert.ok(!tracker.notice)
 advance(250)
 assert.equal(tracker.notice.inactive,4)
})

test('Un corte breve de un inactivo no borra el primer aviso aunque siga habiendo dos por equipo',()=>{
 const {tracker,players,advance}=setup(5)
 const move=()=>{for(const p of players.slice(2))p.z+=1}
 advance(95000,move)
 const left=tracker.notice.remaining
 players[0].connected=false
 advance(15000,move)
 assert.equal(tracker.notice.paused,true)
 assert.equal(tracker.notice.remaining,left)
 players[0].connected=true
 advance(left,move)
 assert.ok(tracker.blocked)
})

test('Solo cuentan acciones aceptadas. El servidor ignora peticiones fallidas y reconoce disparos sin impacto',()=>{
 const m=new Match({crowd:false,now:0})
 const people=['red','blue','red','blue'].map((team,i)=>m.join({id:String(i),name:'J'+i},'pc',team))
 const fire={type:'fire',yaw:1,pitch:1.4}
 for(let now=250;now<=75000;now+=250){
  for(const p of people){
   m.input(p,{yaw:p.yaw,pitch:p.pitch,right:0,forward:0})
   m.action(p,fire)
   m.action(p,{type:'pickup',id:'ninguno'})
   m.action(p,{type:'uav'})
  }
  m.step(0,now)
 }
 assert.equal(m.activity.notice.inactive,4)
 for(const p of people.slice(0,3)){
  p.weapons[0]={id:'sniper',mag:1}
  m.action(p,fire)
  assert.equal(p.weapons[0].mag,0)
 }
 m.step(0,75250)
 assert.ok(!m.activity.notice)
 assert.ok(m.coins.active)
})
