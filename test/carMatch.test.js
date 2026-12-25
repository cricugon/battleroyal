import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const enter=(m,p,c)=>m.action(p,{type:'enter',id:c.id})
function beside(p,c,side=1){
 Object.assign(p,{x:c.x+side*1.65*Math.cos(c.yaw),z:c.z-side*1.65*Math.sin(c.yaw),y:c.y})
}
function match(duel=false){
 const parked=[],events=[]
 const m=new Match({now:100000,crowd:!duel,emit:(name,event)=>{
  if(name==='parked')parked.push(event)
  events.push({name,event})
 }})
 const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
 const b=m.join({id:'b',name:'Bea'},'mobile',duel?'blue':undefined)
 events.length=0 // Exclude the two connection notices.
 const c=m.cars[0]
 function run(forward,steps,brake=false){
  for(let i=0;i<steps;i++){
   m.input(a,{forward,brake,right:0,yaw:3,pitch:-1,firing:true})
   m.step(.025,m.now+25)
  }
 }
 return {m,a,b,c,parked,run,events}
}

for(const duel of [false,true])test('Solo se puede conducir un coche cercano, libre y de la propia sala · '+(duel?'Duelo':'Todos contra todos'),()=>{
 const {m,a,b,c,parked,run}=match(duel),start={...c}
 assert.ok(m.listLoot().every(q=>!m.carAt(q.x,q.z)))
 enter(m,a,c);assert.equal(c.driver,null)
 beside(a,c);beside(b,c,-1)
 a.weapons[0]={id:'smg',mag:10}
 enter(m,a,c);enter(m,b,c)
 assert.equal(c.driver,a.id)
 assert.equal(b.vehicle,null)
 assert.equal(m.publicState(a).weapon,null)
 assert.equal(m.privateState(a).vehicle,c.id)
 m.action(a,{type:'jump'})
 m.action(a,{type:'fire',yaw:0,pitch:0})
 run(20,40)
 assert.equal(a.weapons[0].mag,10)
 assert.equal(a.jump,0)
 assert.ok(dist(c,start)>1&&c.speed>3&&c.speed<6)
 assert.equal(dist(a,c),0)
 m.action(a,{type:'exit'})
 assert.equal(c.driver,a.id)
 run(0,30,true)
 assert.equal(c.speed,0)
 m.action(a,{type:'exit'})
 assert.equal(c.driver,null)
 assert.equal(a.vehicle,null)
 assert.ok(dist(a,c)>1.4&&!m.carAt(a.x,a.z))
 assert.deepEqual(parked,[m.carState(c)])
 assert.deepEqual(match(!duel).c,start)
})

for(const duel of [false,true])test('Seis choques fuertes matan al conductor sin otorgarle una baja · '+(duel?'Duelo':'Todos contra todos'),()=>{
 const {m,a,c,run,events}=match(duel),other=m.cars[1]
 beside(a,c);enter(m,a,c)
 Object.assign(other,{x:c.x+4.3*Math.sin(c.yaw),z:c.z+4.3*Math.cos(c.yaw),yaw:c.yaw,y:c.y})
 for(let i=1;i<=5;i++){
  c.speed=14
  run(1,1)
  const left=100*(6-i)/6
  assert.equal(m.publicState(a).integrity,Math.round(left))
  assert.equal(other.integrity,left)
  assert.equal(c.speed,0)
  if(i===1)run(1,30) // Acelerar contra el mismo obstáculo no repite el golpe.
  assert.equal(c.integrity,left)
  assert.ok(!a.dead&&!c.destroyed&&!other.destroyed)
 }
 c.speed=14
 run(1,1)
 assert.ok(a.dead&&c.destroyed&&other.destroyed)
 assert.equal(a.vehicle,null)
 assert.equal(a.deaths,1)
 assert.equal(a.kills,0)
 assert.equal(m.privateState(a).wreck,c.id)
 const feed=events.filter(e=>e.name==='feed')
 assert.equal(feed.length,1)
 assert.equal(feed[0].event.weapon,'explosion')
 assert.equal(feed[0].event.killerId,null)
 assert.deepEqual(events.filter(e=>e.name==='carExplosion').map(e=>e.event.id).sort(),[c.id,other.id])
})

for(const duel of [false,true])test('El fusil deteriora el coche hasta matar al conductor y acredita una sola baja · '+(duel?'Duelo':'Todos contra todos'),()=>{
 const {m,a,b,c,events,parked}=match(duel)
 beside(a,c);enter(m,a,c)
 a.shieldUntil=0
 b.weapons[0]={id:'rifle',mag:60}
 Object.assign(b,{x:c.x+4.5*Math.sin(c.yaw),z:c.z+4.5*Math.cos(c.yaw),y:c.y})
 const fire=()=>{
  m.now+=150
  m.action(b,{type:'fire',yaw:c.yaw,pitch:Math.atan2(.15-1.62,4.5)})
 }
 for(let i=1;i<=49;i++){
  fire()
  assert.equal(a.hp,100)
  assert.equal(m.privateState(a).integrity,100-2*i)
 }
 assert.equal(parked.length,0)
 fire()
 assert.ok(a.dead&&c.destroyed)
 assert.equal(events.at(-1).event.zone,'car')
 assert.equal(events.at(-1).event.kill,true)
 assert.deepEqual(parked,[m.carState(c)])
 assert.equal(parked[0].integrity,0)
 fire()
 assert.equal(b.kills,1)
 if(duel)assert.equal(b.streak,1)
 assert.equal(events.filter(e=>e.name==='carExplosion').length,1)
 assert.equal(events.find(e=>e.name==='feed').event.killerId,b.id)
 beside(b,c);enter(m,b,c)
 assert.equal(b.vehicle,null)
})

test('El blindaje de reaparición y los compañeros quedan protegidos de las explosiones provocadas',()=>{
 const {m,a,b,c}=match(true)
 beside(a,c);enter(m,a,c)
 assert.equal(m.harmCar(c,2000,b),false)
 a.shieldUntil=0
 b.team=a.team
 assert.equal(m.harmCar(c,2000,b),false)
 assert.equal(c.integrity,100)
 assert.ok(!a.dead)
})

test('Un coche vacío comunica su desgaste y vuelve a su plaza solo al quedar libre',()=>{
 const {m,c,a,b,parked,events}=match(true),start={...c}
 c.x+=10
 m.harmCar(c,900,b)
 assert.equal(parked.at(-1).integrity,50)
 m.harmCar(c,900,b)
 assert.ok(parked.at(-1).destroyed)
 assert.equal(events.filter(e=>e.name==='feed').length,0)
 Object.assign(a,{x:start.x,z:start.z,y:start.y})
 for(let i=0;i<490;i++)m.step(.025,m.now+25)
 assert.ok(c.destroyed)
 beside(a,start)
 for(let i=0;i<50;i++)m.step(.025,m.now+25)
 assert.deepEqual(c,start)
 assert.deepEqual(parked.at(-1),m.carState(start))
 enter(m,a,c)
 assert.equal(c.driver,a.id)
})

for(const duel of [false,true])test('Devolución tras dos minutos sin conductor · '+(duel?'Duelo':'Todos contra todos'),()=>{
 const {m,a,b,c,parked,run}=match(duel),start={...c}
 m.traffic=null
 beside(b,m.cars[1])
 beside(a,c);enter(m,a,c)
 run(1,70);run(0,40,true)
 assert.ok(dist(c,start)>5)
 m.harmCar(c,900)
 m.action(a,{type:'exit'})
 const stop={...c}
 assert.equal(stop.driver,null)
 assert.equal(stop.integrity,50)
 m.step(.025,m.now+119999)
 assert.deepEqual(c,stop)
 m.step(.025,m.now+1)
 m.step(.025,m.now+120000)
 assert.deepEqual(c,duel?stop:start)
 assert.deepEqual(parked,duel?[m.carState(stop)]:[m.carState(stop),m.carState(start)])
})

test('Otro conductor cancela la devolución y al desconectarse deja un plazo completo',()=>{
 const {m,a,b,c,parked}=match(),start={...c}
 m.traffic=null
 beside(a,c);enter(m,a,c)
 c.x+=8
 m.action(a,{type:'exit'})
 m.step(.025,m.now+119000)
 beside(b,c,-1);enter(m,b,c)
 m.step(.025,m.now+150000)
 assert.equal(c.driver,b.id)
 assert.equal(c.x,start.x+8)
 m.disconnect(b)
 m.step(.025,m.now+119999)
 assert.equal(c.x,start.x+8)
 Object.assign(a,{x:start.x,y:start.y,z:start.z})
 m.step(.025,m.now+1)
 assert.equal(c.x,start.x+8)
 assert.equal(parked.length,2)
 beside(a,start)
 m.step(.025,m.now+1000)
 assert.deepEqual(c,start)
 assert.equal(parked.length,3)
})

test('Los coches con las plazas intercambiadas esperan juntos si hay un peatón',()=>{
 const {m,a,b,c}=match(),other=m.cars[1]
 const first={...c},second={...other}
 m.traffic=null
 beside(a,c);enter(m,a,c)
 beside(b,other);enter(m,b,other)
 const move=(car,{x,y,z,yaw})=>Object.assign(car,{x,y,z,yaw})
 move(c,second);move(other,first)
 m.leave(a)
 m.now+=300
 m.leave(b)
 const p=m.join({id:'c',name:'Carlos'})
 beside(p,m.cars[2])
 m.step(.025,m.now+119700)
 assert.equal(c.x,second.x)
 move(p,second)
 m.step(.025,m.now+1000)
 assert.equal(c.x,second.x)
 assert.equal(other.x,first.x)
 beside(p,second)
 m.step(.025,m.now+1000)
 assert.deepEqual(c,first)
 assert.deepEqual(other,second)
})

test('La explosión de un coche abandonado conserva los 12 segundos de reaparición',()=>{
 const {m,a,b,c,parked}=match(),start={...c}
 m.traffic=null
 beside(b,m.cars[1])
 beside(a,c);enter(m,a,c)
 c.x+=8
 m.leave(a)
 m.step(.025,m.now+119000)
 m.harmCar(c,2000)
 m.step(1,m.now+1000)
 assert.ok(c.destroyed)
 for(let i=0;i<11;i++)m.step(1,m.now+1000)
 assert.deepEqual(c,start)
 m.step(.025,m.now+120000)
 assert.equal(parked.length,3)
})

test('El coche queda disponible tras morir, desconectarse o salir de la partida',()=>{
 for(const reason of ['damage','disconnect','leave']){
  const {m,a,b,c,parked}=match(true)
  beside(a,c);enter(m,a,c)
  a.shieldUntil=0
  if(reason==='damage')m.damage(a,b,'airstrike')
  else m[reason](a)
  assert.equal(parked.length,1)
  assert.equal(c.driver,null)
  assert.equal(a.vehicle,null)
  beside(b,c,-1);enter(m,b,c)
  assert.equal(c.driver,b.id)
  if(reason==='disconnect'){
   a.x=c.x;a.z=c.z
   const back=m.join({id:a.id,name:a.name})
   assert.ok(!m.carAt(back.x,back.z))
  }
 }
})

test('El conductor puede recibir disparos por la ventana y la carrocería detiene los disparos bajos',()=>{
 const {m,a,b,c}=match(true)
 beside(a,c);enter(m,a,c)
 a.shieldUntil=0
 b.weapons[0]={id:'rifle',mag:10}
 const s=Math.sin(c.yaw),v=Math.cos(c.yaw)
 // Look through the front windscreen, first at the empty passenger seat.
 const shot=(x,y)=>{
  Object.assign(b,{x:c.x+s*3+x*v,y:c.y,z:c.z+v*3-x*s})
  m.action(b,{type:'fire',yaw:c.yaw,pitch:Math.atan2(y-1.62,3.26)})
 }
 shot(-.35,1.18);assert.equal(a.hp,100)
 m.step(.025,m.now+1000)
 shot(.35,.45);assert.equal(a.hp,100)
 m.step(.025,m.now+1000)
 shot(.35,1.18);assert.ok(a.dead);assert.equal(c.driver,null)
})

function collision({duel=true,pedestrian=false,speed=9,shield=false,ally=false}={}){
 const {m,a,b,c,run}=match(duel)
 const events=[]
 m.emit=(name,data)=>events.push({name,data})
 beside(a,c);enter(m,a,c)
 const target=pedestrian?m.traffic.actors.find(p=>!p.car):b
 const distance=Math.sign(speed)*2.48
 Object.assign(target,{x:c.x+Math.sin(c.yaw)*distance,z:c.z+Math.cos(c.yaw)*distance,
  y:c.y,armor:80,shieldUntil:shield?m.now+7000:0})
 if(ally)target.team=a.team
 c.speed=speed
 run(Math.sign(speed),1)
 return {m,a,c,target,events,run}
}

for(const duel of [false,true])test('Un atropello rápido cuenta en el marcador y el aviso · '+(duel?'Duelo':'Todos contra todos'),()=>{
 const {a,c,target,events,run}=collision({duel})
 assert.ok(target.dead)
 assert.equal(a.kills,1)
 if(duel)assert.equal(a.streak,1)
 assert.equal(events.find(e=>e.name==='feed').data.weapon,'vehicle')
 assert.equal(events.find(e=>e.name==='feed').data.killerId,a.id)
 assert.ok(c.speed>1)
 run(1,20)
 assert.equal(a.kills,1)
})

test('Un golpe lento solo resta salud una vez hasta tomar impulso de nuevo',()=>{
 for(const speed of [2,-4]){
  const {c,a,target,events,run}=collision({speed})
  const remaining=target.hp
  assert.ok(remaining>0&&remaining<100)
  assert.equal(c.speed,0)
  run(Math.sign(speed),30)
  assert.equal(target.hp,remaining)
  assert.equal(events.filter(e=>e.name==='impact').length,1)
  assert.equal(a.kills,0)
  run(-Math.sign(speed),24)
  run(Math.sign(speed),45)
  assert.ok(target.hp<remaining)
 }
})

test('Los compañeros y los jugadores con escudo de reaparición quedan protegidos',()=>{
 for(const protection of [{ally:true},{shield:true}]){
  const {a,c,target,events}=collision(protection)
  assert.equal(target.hp,100)
  assert.equal(c.speed,0)
  assert.equal(a.kills,0)
  assert.equal(events.length,0)
 }
})

test('Los peatones sufren daño o caen según la velocidad sin sumar bajas al conductor',()=>{
 for(const speed of [3,11]){
  const {a,target}=collision({duel:false,pedestrian:true,speed})
  assert.equal(target.dead,speed===11)
  assert.ok(target.hp<100)
  assert.equal(a.kills,0)
 }
})

test('Un aparcamiento fiable corrige paquetes perdidos sin modificar la repetición anterior',()=>{
 const {outputFiles}=buildSync({entryPoints:[fileURLToPath(new URL('../online/cars.js',import.meta.url))],
  bundle:true,platform:'node',format:'cjs',write:false})
 const module={exports:{}}
 new Function('module',outputFiles[0].text)(module)
 const fleet=module.exports.onlineCars()
 const {m,c,a}=match(true)
 fleet.reset(m.cars.map(car=>m.carState(car)))
 const previous=fleet.parked
 const moved={...previous[0],x:c.x+6}
 fleet.park(moved)
 fleet.sync([],null)
 assert.equal(fleet.cars[0].x,moved.x)
 fleet.sync([],null,previous,true)
 assert.equal(fleet.cars[0].x,c.x)
 beside(a,c);enter(m,a,c)
 fleet.sync([m.publicState(a)],m.privateState(a))
 assert.equal(fleet.cars[0].driver,a.id)
 m.harmCar(c,900)
 fleet.sync([m.publicState(a)],m.privateState(a))
 assert.equal(fleet.cars[0].integrity,50)
 m.harmCar(c,900)
 fleet.park(m.carState(c))
 fleet.sync([m.publicState(a)],m.privateState(a))
 assert.ok(fleet.cars[0].destroyed)
 assert.equal(fleet.cars[0].driver,null)
 assert.equal(previous[0].integrity,100)
})
