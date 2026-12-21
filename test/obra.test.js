import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {MatchLog} from '../server/matchLog.js'
import {point,local,levels,dx,dz} from '../shared/obra.js'
import {RESPAWN} from '../shared/catalog.js'

const flight=[[4.64,2.77],[10.47,2.77],[10.47,4.6],[4.64,4.6]].map(v=>point(...v))
const access=[[106,-834.2],point(-.8,5.2),point(1.3,5.2),point(2.72,2.77)]

function setup(team){
 const feed=[],records=[],rows=[]
 const history=new MatchLog(row=>rows.push(row))
 const m=new Match({crowd:false,history,emit:(type,data)=>{if(type==='feed')feed.push(data)},
  record:(...args)=>records.push(args)})
 const p=m.join({id:'1',name:'Ana'},'pc',team)
 history.join(p)
 const step=()=>m.step(.025,m.now+25)
 function walk(path){
  for(const [x,z] of path){
   const distance=()=>Math.hypot(p.x-x,p.z-z)
   for(let i=0;i<180&&distance()>.12;i++){
    m.input(p,{yaw:Math.atan2(p.x-x,p.z-z),pitch:0,forward:1,right:0})
    step()
   }
   assert.ok(distance()<=.12&&!p.dead,'No se ha podido llegar a '+[x,z])
  }
 }
 return {m,p,step,walk,feed,records,rows}
}

for(const team of [undefined,'blue']){
 test('Mayor 31 · valla, tres plantas y caída en '+(team?'duelo por equipos':'todos contra todos'),()=>{
  const {m,p,step,walk,feed,records,rows}=setup(team)
  const rival=m.join({id:'2',name:'Luis'},'mobile',team&&'red')
  Object.assign(p,{x:102.67,z:-830.17,yaw:-1.353,pitch:0})
  m.action(p,{type:'jump'})
  assert.ok(p.vault)
  for(let i=0;i<45;i++)step()
  assert.ok(!p.vault&&p.x>104)
  walk(access)
  for(const level of levels.slice(1)){
   walk(flight)
   assert.equal(m.publicState(p).y,level)
   assert.equal(m.privateState(p).deck,level)
  }
  // Volver por los descansillos y repetir la subida sin recolocar al jugador.
  for(let k=2;k>=0;k--){
   walk(flight.toReversed())
   if(k)assert.equal(p.y,levels[k])
  }
  walk(access.toReversed())
  assert.equal(p.deck,null)
  walk([...access,...flight,...flight,...flight,point(3.55,3.8)])
  p.shieldUntil=m.now+9000;p.armor=100
  if(team)p.streak=2
  for(let i=0;i<100&&!p.dead;i++){
   m.input(p,{yaw:Math.atan2(-dz,dx),pitch:0,right:0,forward:1,run:true})
   step()
  }
  assert.ok(p.dead&&p.y<41&&p.hp===0)
  assert.equal(p.by,null)
  assert.equal(p.deaths,1)
  assert.equal(p.kills+rival.kills,0)
  if(team)assert.equal(p.streak,0)
  assert.deepEqual(records,[[p.id,0,1]])
  assert.equal(feed.at(-1).weapon,'fall')
  assert.equal(feed.at(-1).killerId,null)
  assert.equal(rows.at(-1).events.at(-1).kind,'death')
  assert.equal(rows.at(-1).events.at(-1).weapon,'fall')
  m.step(0,m.now+RESPAWN)
  assert.ok(!p.dead&&p.hp===100&&p.deck==null&&p.jump===0)
 })
}

test('El corral cerrado permite volver a la escalera tras caer desde el primer piso',()=>{
 const {m,p,step,walk}=setup()
 const [x,z]=point(13.45,5.87)
 Object.assign(p,{x,z,deck:levels[1],y:levels[1]})
 walk([point(13.25,11.44)])
 m.input(p,{yaw:0,pitch:0,right:0,forward:0})
 for(let i=0;i<30;i++)step()
 assert.ok(!p.dead&&p.deck==null&&p.jump===0)
 walk([point(13.25,5.8),point(13.25,1.15),point(3,1.15),...flight])
 assert.equal(p.y,levels[1])
})

test('Al detenerse con un pie en el borde se puede volver al forjado sin caer dentro de un pilar',()=>{
 const {m,p,step,walk}=setup()
 const [x,z]=point(.85,7.39),[toX,toZ]=point(-2.15,7.39)
 Object.assign(p,{x,z,deck:levels[2],y:levels[2]})
 for(let i=0;i<80;i++){
  m.input(p,{yaw:Math.atan2(p.x-toX,p.z-toZ),pitch:0,right:0,forward:i<24?1:0})
  step()
 }
 assert.ok(local(p.x,p.z)[1]>7.42)
 assert.equal(p.y,levels[2])
 walk([point(1.7,6.1)])
 assert.equal(p.y,levels[2])
})

test('Cubillico · la pared de ladrillo detiene al jugador y los disparos, la planta abierta permite disparar',()=>{
 const {m,p,step}=setup()
 const [x,z]=point(7.3,-1.7)
 Object.assign(p,{x,z,yaw:Math.atan2(dz,-dx),pitch:0})
 m.action(p,{type:'jump'})
 assert.ok(!p.vault)
 for(let i=0;i<40;i++){
  m.input(p,{yaw:p.yaw,pitch:0,right:0,forward:1,run:true})
  step()
 }
 const [,v]=local(p.x,p.z)
 assert.ok(v<-.32&&v>-.7)
 const shots=[]
 m.emit=(type,event)=>{if(type==='shot')shots.push(event)}
 p.weapons[0]={id:'pistol',mag:10}
 function shot(u,v,y,pitch=0){
  const [x,z]=point(u,v)
  Object.assign(p,{x,z,y,pitch,nextShot:0})
  m.fire(p)
  const {endX,endY,endZ}=shots.at(-1)
  return [local(endX,endZ)[1],endY]
 }
 assert.ok(Math.abs(shot(7.3,-2,40.5)[0])<.01)
 assert.ok(shot(7.3,-2,44.65)[0]>1.8)
 assert.ok(Math.abs(shot(3,3,44.65,1.42)[1]-(levels[2]-.25))<.01)
})
