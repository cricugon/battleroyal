import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../dist/match.mjs'

// Medir desde las fachadas del plano, sin depender de la lógica del agarre.
const pts=JSON.parse(readFileSync(new URL('../data.json',import.meta.url))).houses[206].pts
const sides=pts.map(([x,z],i)=>{
 const [X,Z]=pts[(i+1)%pts.length],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz)
 return {yaw:Math.atan2(-dz,dx),
  point:(t,d)=>[x+t*dx-d*dz/len,z+t*dz+d*dx/len],
  gap:p=>((p.z-z)*dx-(p.x-x)*dz)/len}
})
const [party,first,front,,alley]=sides

function start(edge,t,d=.75,team){
 const m=new Match({crowd:false})
 const p=m.join({id:'1',name:'Ana'},team?'mobile':'pc',team)
 const [x,z]=edge.point(t,d)
 Object.assign(p,{x,z,yaw:edge.yaw,pitch:0,shieldUntil:0})
 const step=()=>m.step(.025,m.now+25)
 const input=(yaw,forward=0)=>m.input(p,{yaw,pitch:0,right:0,forward,run:forward>0})
 const jump=()=>m.action(p,{type:'jump'})
 const finish=()=>{
  for(let i=0;i<100&&p.vault;i++)step()
  assert.ok(!p.vault&&!p.jump&&!p.dead)
 }
 step()
 return {m,p,step,input,jump,finish}
}

test('Correos · el agarre exige estar cerca de los aleros de la calle y mirarlos',()=>{
 for(const [edge,d,turn] of [[front,2.4,0],[first,.75,Math.PI/2],[alley,.75,0]]){
  const {p,input,jump}=start(edge,.5,d)
  input(edge.yaw+turn)
  jump()
  assert.ok(!p.vault&&p.vy>0)
 }
})

test('Correos · un solo salto alcanza cada una de las tres cubiertas y se respeta el apoyo ocupado',()=>{
 for(const [edge,t] of [[first,.5],[front,.2],[front,.7]]){
  const {m,p,step,jump,finish}=start(edge,t)
  const street=p.y
  jump()
  const climb=p.vault
  assert.ok(climb?.correos)
  while(climb.elapsed<climb.duration*.35)step()
  const pose=m.publicState(p)
  assert.ok(pose.correos&&pose.gap>0&&pose.y>street)
  jump()
  assert.equal(p.vault,climb)
  finish()
  assert.ok(p.deck!=null&&edge.gap(p)<0&&p.y>street+2&&!m.publicState(p).correos)
  const other=m.join({id:'2',name:'Pablo'})
  const [x,z]=edge.point(t,.75)
  Object.assign(other,{x,z,yaw:edge.yaw,pitch:0})
  step()
  m.action(other,{type:'jump'})
  assert.ok(!other.vault&&other.vy>0)
 }
})

for(const team of [undefined,'blue']){
 test('Correos · se recorren las tres casas sin trepar a la vecina en '+(team?'duelo por equipos':'todos contra todos'),()=>{
  const {p,step,input,jump,finish}=start(first,.5,.75,team)
  jump()
  assert.ok(p.vault?.correos)
  finish()
  const deck=p.deck
  function walk([x,z],againstWall=false){
   for(let i=0;i<85;i++){
    const a=p.x-x,b=p.z-z
    input(Math.atan2(a,b),Math.min(1,Math.hypot(a,b)))
    if(againstWall&&(i===6||i===40))jump()
    step()
    assert.ok(!p.dead&&!p.vault&&p.deck===deck&&sides.every(side=>side.gap(p)<0))
   }
   if(!againstWall)assert.ok(Math.hypot(p.x-x,p.z-z)<.1)
  }
  walk(party.point(.5,2),true)
  assert.ok(party.gap(p)>-1)
  walk(front.point(.2,-3))
  const high=p.y
  walk(front.point(.2,-1.2))
  assert.ok(p.y<high-.03)
  walk(front.point(.7,-.65))
  // Salir por Correos en una partida y por Vera Cruz en la otra.
  const exit=team?alley:front
  if(team){
   walk(front.point(.2,-1.2))
   walk(alley.point(.63,-.65))
  }
  input(exit.yaw+Math.PI)
  jump()
  assert.ok(p.vault?.roof&&p.vault.target===null)
  finish()
  assert.ok(exit.gap(p)>.33&&p.deck==null&&p.hp===100)
 })
}
