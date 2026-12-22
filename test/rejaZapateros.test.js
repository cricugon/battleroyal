import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {local,point,dx,dz,grate,lip} from '../shared/rejaZapateros.js'

const front=Math.atan2(-dz,dx)
function start(team,u=grate.u,d=.9){
 const m=new Match({crowd:false})
 const p=m.join({id:'1',name:'Ana'},team?'mobile':'pc',team)
 const [x,,z]=point(u,0,d)
 Object.assign(p,{x,z,yaw:front,pitch:0,shieldUntil:0})
 const step=()=>m.step(.025,m.now+25)
 const input=(yaw,forward=0,run=false)=>m.input(p,{yaw,pitch:0,right:0,forward,run})
 const jump=()=>m.action(p,{type:'jump'})
 step()
 return {m,p,step,input,jump}
}

test('Zapateros · solo se puede trepar cerca de la ventana y mirando la reja de frente',()=>{
 for(const [u,d,yaw] of [[2.2,.9,front],[grate.u,2.4,front],
  [grate.u,.9,front+Math.PI/2],[grate.u,.9,front-Math.PI]]){
  const {p,input,jump}=start(undefined,u,d)
  input(yaw)
  jump()
  assert.ok(!p.vault&&p.vy>0,'Se esperaba un salto normal desde '+[u,d,yaw])
 }
})

test('Zapateros · las manos pasan del travesaño al alero y se respeta el aterrizaje ocupado',()=>{
 const {m,p,step,input,jump}=start(undefined,grate.u+.4,.62)
 const other=m.join({id:'2',name:'Pablo'})
 const [x,,z]=point(grate.u,0,-.88)
 Object.assign(other,{x,z,deck:lip.top,y:35.236})
 jump()
 assert.ok(!p.vault&&p.vy>0)
 m.leave(other)
 for(let i=0;i<30;i++)step()
 input(front+.25)
 jump()
 assert.ok(p.vault?.grille)
 for(const [t,hold] of [[.25,grate],[.59,lip]]){
  while(p.vault.elapsed<t*p.vault.duration)step()
  const pose=m.publicState(p),[u,d]=local(p.x,p.z)
  assert.ok(Math.abs(u-grate.u)<.001&&Math.cos(p.yaw-front)>.999)
  assert.ok(Math.abs(pose.y+pose.ledge-hold.top)<.01)
  assert.ok(Math.abs(d-pose.gap-hold.depth)<.01)
 }
})

for(const team of [undefined,'blue']){
 test('Zapateros · agarre, tejado y descenso sin daño en '+(team?'duelo por equipos':'todos contra todos'),()=>{
  const {m,p,step,input,jump}=start(team)
  const street=p.y
  jump()
  const climb=p.vault
  assert.ok(climb?.grille)
  for(let i=0;i<36;i++)step()
  const pose=m.publicState(p)
  assert.equal(pose.grille,true)
  assert.ok(pose.vault>.4&&pose.vault<.6&&p.y>street)
  jump()
  assert.equal(p.vault,climb)
  for(let i=0;i<60&&p.vault;i++)step()
  assert.equal(m.privateState(p).deck,lip.top)
  assert.ok(!m.publicState(p).grille&&!p.vault&&!p.jump)
  assert.ok(p.y>street+2.6)

  function checkRoof(){
   const [u,d]=local(p.x,p.z)
   // Límites de las dos medianeras y de los aleros en la parcela trapezoidal.
   assert.ok(!p.vault&&!p.dead&&p.deck===lip.top&&d<0&&d> -5.11&&u>.217*d&&u<3.011-.272*d,
    'Salida del tejado en '+[u,d])
  }
  function walk(u,d,hop=false){
   const [x,,z]=point(u,0,d)
   for(let i=0;i<55;i++){
    const a=p.x-x,b=p.z-z
    input(Math.atan2(a,b),Math.min(1,Math.hypot(a,b)*2),hop)
    if(hop&&i===18)jump()
    step()
    checkRoof()
   }
  }
  // Desde el interior, un salto hacia la calle no debe activar la bajada.
  walk(1.5,-2.5)
  assert.ok(local(p.x,p.z)[1]<-2)
  const center=p.y
  input(front-Math.PI)
  jump()
  for(let i=0;i<32;i++){step();checkRoof()}
  // Ni corriendo contra las medianeras ni saltando se cambia de casa.
  walk(-2,-2.5,true)
  assert.ok(local(p.x,p.z)[0]<.6)
  walk(1.5,-6,true)
  assert.ok(local(p.x,p.z)[1]<-3.5)
  const back=p.y
  walk(1.5,-2.5)
  // Recorrer la pendiente sin saltar al vacío. Probar los dos aleros.
  if(team)walk(4.5,-2.54)
  else walk(grate.u,.6)
  const [u,d]=local(p.x,p.z)
  assert.ok(team?u>2.7:d> -1.12)
  assert.ok(Math.max(center,back,p.y)-Math.min(center,back,p.y)>.03)
  input(team?Math.atan2(-1.12,5.14):front-Math.PI)
  jump()
  assert.ok(p.vault&&!m.publicState(p).grille)
  for(let i=0;i<80&&p.vault;i++)step()
  const [a,b]=local(p.x,p.z)
  assert.ok(team?a>3.011-.272*b:b>0)
  assert.ok(p.deck==null&&!p.jump&&!p.vault&&!p.dead&&Math.abs(p.y-street)<.6)
  assert.equal(p.hp,100)
  assert.equal(p.deaths,0)
 })
}
