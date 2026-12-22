import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {eyeHeight} from '../shared/stance.js'

function setup(team){
 const shots=[],messages=[]
 const m=new Match({crowd:false,
  emit:(event,v)=>{if(event==='shot')shots.push(v)},
  tell:(id,event,v)=>{if(event==='notice')messages.push(v)}})
 const p=m.join({id:'a',name:'Ana'},'pc',team)
 const step=(n=1)=>{for(let i=0;i<n;i++)m.step(.025,m.now+25)}
 const act=type=>m.action(p,{type})
 const move=(forward=0,yaw=0)=>m.input(p,{right:0,forward,yaw,pitch:0,run:true})
 move()
 step()
 return {m,p,step,act,move,shots,messages}
}

for(const team of [undefined,'blue']){
 const mode=team?'Duelo por equipos':'Todos contra todos'
 test(mode+' · un toque levanta desde las dos posturas y mantener el botón no levanta',()=>{
  const {p,act,step}=setup(team)
  for(const start of ['crouch','prone']){
   act(start)
   step(16)
   assert.equal(p.stance,start)
   if(start==='prone'){
    act('prone')
    assert.equal(p.stance,'prone')
   }
   act('crouch')
   step(16)
   assert.equal(p.stance,'stand')
   assert.equal(p.posture,0)
  }
 })

 test(mode+' · se puede cambiar de postura en movimiento, apuntar y volver a saltar',()=>{
  const {m,p,act,step,move}=setup(team)
  const floor=p.y
  act('crouch')
  step(4)
  assert.equal(p.posture,.5)
  assert.equal(m.publicState(p).posture,.5)
  assert.equal(p.y,floor)
  assert.ok(eyeHeight(p)<1.62&&eyeHeight(p)>.96)
  move(1)
  step(12)
  assert.equal(eyeHeight(m.privateState(p)),.96)
  assert.ok(-p.vz>2&&-p.vz<2.2)
  act('prone')
  move(1)
  step(16)
  assert.equal(m.publicState(p).stance,'prone')
  assert.equal(eyeHeight(p),.36)
  assert.ok(-p.vz>.9&&-p.vz<1)
  m.input(p,{right:0,forward:1,yaw:0,pitch:0,run:true,aim:true,posture:0,stance:'stand'})
  step(12)
  assert.equal(m.publicState(p).aim,1)
  assert.ok(-p.vz>.5&&-p.vz<.55)
  act('jump')
  step(16)
  assert.equal(p.posture,0)
  assert.equal(p.vy,0)
  assert.equal(p.jump,0)
  act('jump')
  act('prone')
  step()
  assert.ok(p.jump>0&&p.stance==='stand')
 })

 test(mode+' · disparar tumbado, cubrirse, recibir un impacto y reaparecer',()=>{
  const {m,p,act,step,shots}=setup(team)
  const b=m.join({id:'b',name:'Bruno'},'mobile',team?'red':undefined)
  Object.assign(b,{x:p.x,z:p.z-5,yaw:Math.PI,shieldUntil:0})
  p.weapons[0]={id:'pistol',mag:12}
  m.action(b,{type:'prone'})
  step(18)
  assert.equal(b.posture,2)
  assert.equal(m.privateState(p).hiddenNames,undefined)
  const fire=height=>m.action(p,{type:'fire',yaw:0,pitch:Math.atan2(b.y+height-p.y-eyeHeight(p),5),posture:0})
  fire(1.62)
  assert.equal(shots[0].hit,false)
  assert.equal(b.hp,100)
  act('crouch')
  step(10)
  fire(.96)
  assert.equal(shots[1].y,p.y+.96)
  assert.equal(shots[1].hit,false)
  act('prone')
  step(10)
  fire(.36)
  assert.equal(shots[2].y,p.y+.36)
  assert.equal(shots[2].posture,2)
  assert.equal(shots[2].zone,'head')
  assert.ok(b.dead)
  step(201)
  assert.ok(!b.dead&&b.stance==='stand'&&b.posture===0)
  act('crouch')
  step(16)
  assert.equal(eyeHeight(p),1.62)
 })
}

test('Deja espacio para los pies, oculta el nombre tras el coche y se incorpora al conducir',()=>{
 const {m,p,act,step,move,messages}=setup()
 const b=m.join({id:'b',name:'Bruno'})
 const c=m.cars[0],x=Math.cos(c.yaw),z=-Math.sin(c.yaw)
 Object.assign(p,{x:c.x-1.6*x,z:c.z-1.6*z})
 Object.assign(b,{x:c.x+3*x,z:c.z+3*z})
 move(0,c.yaw+Math.PI/2)
 act('prone')
 assert.equal(p.stance,'stand')
 assert.match(messages.at(-1),/espacio/)
 move(0,c.yaw-Math.PI/2)
 act('prone')
 step(16)
 assert.equal(p.posture,2)
 assert.deepEqual(m.privateState(b).hiddenNames,[p.id])
 move(0,c.yaw+Math.PI/2)
 step(8)
 assert.equal(p.posture,1)
 m.action(p,{type:'enter',id:c.id})
 assert.equal(p.vehicle,c)
 act('prone')
 assert.equal(p.stance,'stand')
 act('exit')
 assert.ok(!p.vehicle&&p.posture===0)
})
