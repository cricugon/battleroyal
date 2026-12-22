import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {co,si,pt,uv,laneEdge,garageFront} from '../shared/tunnelPlan.js'

// La puerta es oblicua respecto a Mayor. La calle queda a distancia negativa.
const point=(u,d)=>pt(u,0,laneEdge(u,1)+d)
function local(p){
 const [u,v]=uv(p.x,p.z)
 return [u,v-laneEdge(u,1)]
}
const front=Math.atan2(si,-co),roof=garageFront.top[0]

function start(){
 const m=new Match({crowd:false}),p=m.join({id:'1',name:'Ana'})
 const [x,,z]=point(16,-1.8)
 Object.assign(p,{x,z,tunnel:true,deck:null,yaw:front,pitch:0,shieldUntil:0})
 const steps=n=>{for(let i=0;i<n;i++)m.step(.025,m.now+25)}
 steps(1)
 return {m,p,steps}
}

test('Mayor · sin atajos desde la calle ni aterrizaje sobre otro jugador',()=>{
 const {m,p,steps}=start()
 const jump=()=>m.action(p,{type:'jump'})
 p.yaw=front-Math.PI
 jump()
 assert.ok(!p.vault&&p.vy>0)
 steps(30)
 p.yaw=front
 const b=m.join({id:'2',name:'Pablo'})
 const [x,,z]=point(16,-.69)
 Object.assign(b,{x,z,y:24.797})
 jump()
 assert.ok(!p.vault&&p.vy>0)
 m.leave(b)
 steps(30)
 jump()
 assert.ok(p.vault.target<roof)
 const first=p.vault
 steps(10)
 jump()
 assert.equal(p.vault,first)
 steps(20)
 assert.equal(p.deck,first.target)
 p.yaw=front-Math.PI
 jump()
 steps(30)
 assert.ok(p.tunnel&&p.deck==null&&local(p)[1]<-1.04&&p.hp===100)
})

test('Mayor · una eliminación durante la trepada conserva la altura del apoyo alcanzado',()=>{
 for(const reached of [false,true]){
  const {m,p,steps}=start()
  m.action(p,{type:'jump'})
  steps(30)
  const bar=p.deck
  m.action(p,{type:'jump'})
  steps(reached?34:8)
  assert.ok(p.vault&&p.jump>0)
  m.eliminate(p,null,'sniper')
  assert.ok(p.dead&&!p.vault&&!p.jump)
  assert.equal(p.deck,reached?roof:bar)
  assert.equal(p.y,p.deck)
  assert.equal(local(p)[1]>0,reached)
 }
})

for(const team of [undefined,'blue']){
 test('Mayor · dos saltos por la barra, terraza cerrada y bajada a la calle en '+(team?'duelo por equipos':'todos contra todos'),()=>{
  const m=new Match({crowd:false})
  const p=m.join({id:'1',name:'Ana'},team?'mobile':'pc',team)
  const step=()=>m.step(.025,m.now+25)
  const input=(yaw,forward=0)=>m.input(p,{yaw,pitch:0,right:0,forward,run:true})
  const [x,,z]=point(16,-1.8)
  Object.assign(p,{x,z,tunnel:true,deck:null,yaw:front,pitch:0,shieldUntil:0})
  step()

  function jump(){
   m.action(p,{type:'jump'})
   assert.ok(p.vault)
   for(let i=0;i<80&&p.vault;i++)step()
   assert.ok(!p.vault&&!p.dead&&p.jump===0)
  }
  jump()
  assert.ok(Math.abs(p.y-24.797)<.02&&local(p)[1]<0)
  assert.equal(p.deck,p.y)
  assert.equal(p.tunnel,false)
  // Sin tocar la dirección tras aterrizar en la encimera.
  jump()
  assert.equal(m.privateState(p).deck,roof)
  assert.equal(m.publicState(p).y,roof)

  function checkRoof(){
   const [u,d]=local(p)
   assert.ok(!p.dead&&!p.vault&&p.deck===roof&&u>14&&u<18&&d>0&&d<4.35,
    'Salida del tejadillo en '+[u,d])
  }
  // Correr y saltar hacia ambos vecinos y el fondo. Al acercarse
  // al frente, avanzar sin saltar tampoco debe salvar la barandilla.
  for(const [u,d,hop] of [[16,6,true],[12,2,true],[20,2,true],[16,-2,false]]){
   const [X,,Z]=point(u,d)
   for(let i=0;i<50;i++){
    input(Math.atan2(p.x-X,p.z-Z),1)
    if(hop&&i===12)m.action(p,{type:'jump'})
    step()
    checkRoof()
   }
   const [a,b]=local(p)
   assert.ok(d===6?b>2.65:u===12?a<15:u===20?a>17:b<1.5,'No se puede recorrer la terraza')
  }
  input(front-Math.PI)
  jump()
  assert.ok(local(p)[1]<-1.04&&p.tunnel&&p.deck==null)
  assert.equal(p.hp,100)
  assert.equal(p.deaths,0)
 })
}
