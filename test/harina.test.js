import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import map from '../tools/mapa.cjs'
import {RESPAWN} from '../shared/catalog.js'
import {BLESSING_MS,blessingMessage} from '../shared/blessing.js'
import {START,PARK,CHECKPOINT,aside} from '../shared/harina.js'
import {sceneLines,answers} from '../shared/harinaStory.js'
import {POVEDILLA,ALCARAZ,HORCAJO} from '../shared/povedilla.js'
import {inBounds} from '../shared/perimeter.js'

const locate=(p,{x,z,y=map.ground(x,z),yaw=0})=>Object.assign(p,{x,z,y,yaw})
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const canVisit=p=>inBounds(POVEDILLA.x,POVEDILLA.z,.35,!!p.team,p.harinaRoute)

function setup(duel=false){
 const rewards=[],results=[]
 const publicRewards={
  async kill(){return {coins:1,amount:1}},
  async harina(id,at,token,elapsed){
   rewards.push({id,at,token,elapsed})
   return {coins:20,amount:20,reward:{coins:20,level:2,elapsed}}
  }
 }
 const m=new Match({now:100000,duel,crowd:false,publicRewards,
  tell:(id,type,value)=>{if(type==='missionResult')results.push({id,...value})}})
 const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
 const b=m.join({id:'b',name:'Bea'},'mobile',duel?'blue':undefined)
 const job=m.harina
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const action=(type,p=a,data)=>m.action(p,{type,...data})
 const answer=(index,p=a)=>action('harinaAnswer',p,{index})
 const start=(p=a)=>{
  locate(p,START)
  p.shieldUntil=0
  action('harinaStart',p)
 }
 const skip=()=>{action('missionSkip');tick()}
 const board=(p=a,c=job.car)=>{
  locate(p,{x:c.x+1.4*Math.cos(c.yaw),z:c.z-1.4*Math.sin(c.yaw)})
  action('enter',p,{id:c.id})
  tick()
 }
 const driveTo=point=>{locate(job.car,point);tick()}
 const load=()=>{
  start();skip();board()
  assert.equal(job.run.phase,'outbound')
  driveTo(POVEDILLA)
  assert.equal(job.run.phase,'load')
  skip()
  assert.equal(job.run.phase,'return')
 }
 return {m,a,b,job,rewards,results,tick,action,answer,start,skip,board,driveTo,load}
}

test('Harina · el altar comprueba planta, distancia y modo. El Cupra y la carretera son privados',()=>{
 const duel=setup(true)
 duel.start()
 assert.ok(!duel.job.owner&&!canVisit(duel.a))
 const {m,a,b,job,action,start,skip,board,driveTo}=setup()
 locate(a,{...START,y:START.y+3})
 action('harinaStart')
 locate(a,{...START,x:START.x+3})
 action('harinaStart')
 assert.ok(!job.owner&&!canVisit(a))
 start()
 assert.equal(job.run.phase,'intro')
 assert.equal(m.privateState(a).mission.kind,'harina')
 assert.equal(m.privateState(b).harinaBusy,true)
 assert.ok(canVisit(a)&&!canVisit(b))
 start(b)
 action('missionSkip',b)
 assert.equal(job.owner?.id,a.id)
 assert.ok(!job.car&&!job.run.skip)
 skip()
 const {car}=job
 assert.equal(job.run.phase,'board')
 assert.ok(car.cupra&&canVisit(car))
 assert.equal(m.carState(car).owner,a.id)
 assert.equal(m.carState(car).fill,0)
 assert.equal(m.harmCar(car,2500,b),false)
 assert.equal(car.integrity,100)
 board(b)
 assert.ok(!b.vehicle&&!car.driver)
 assert.equal(job.run.phase,'board')
 board()
 assert.equal(job.run.phase,'outbound')
 assert.equal(m.publicState(a).harinaRoute,true)
 driveTo(PARK)
 assert.equal(job.run.phase,'outbound')
})

for(const [index,branch] of ['cortijo','inspect','inspect'].entries()){
 test('Harina · '+answers[index]+' Control obligatorio, entrega y premio único',async()=>{
  const {m,a,b,job,rewards,results,tick,action,answer,start,skip,board,driveTo}=setup()
  // Dejar correr las escenas completas al decir la verdad. Saltarlas en las otras dos ramas.
  const film=phase=>{
   assert.equal(job.run.phase,phase)
   assert.ok(a.cinematic)
   assert.equal(m.eliminate(a,b,'pistol'),false)
   if(index!==1)return skip()
   tick(sceneLines(job.run).at(-1)[1]*1000-1)
   assert.equal(job.run.phase,phase)
   tick(1)
  }
  start()
  film('intro')
  board()
  const {run,car}=job
  driveTo(ALCARAZ)
  assert.equal(run.phase,'outbound')
  driveTo(POVEDILLA)
  assert.equal(car.fill,0)
  film('load')
  assert.ok(run.checkpoint&&!a.cinematic)
  assert.equal(m.publicState(a).fill,1)
  assert.ok(car.x>POVEDILLA.x&&car.yaw===POVEDILLA.yaw)
  assert.equal(aside(run,m.now).speaker,'Tú')
  assert.ok(!aside(run,m.now+8500))
  // Incluso si un paso salta la línea del control, la entrega no puede evitar la patrulla.
  driveTo(index===2?HORCAJO:ALCARAZ)
  answer(0)
  film('stop')
  assert.equal(run.phase,'choice')
  answer(0,b)
  for(const bad of [null,'1',-1,3,1.5])answer(bad)
  skip()
  action('missionRecover')
  action('exit')
  tick(60000)
  assert.ok(a.cinematic&&a.vehicle===car&&!car.recoveredAt)
  assert.equal(run.phase,'choice')
  answer(index)
  answer((index+1)%3)
  assert.equal(!!run.nephew,index===2)
  assert.equal(sceneLines(run)[0][3],answers[index])
  film(branch)
  assert.equal(run.phase,'home')
  assert.ok(!a.cinematic&&car.fill===1)
  driveTo(PARK)
  assert.equal(car.fill,0)
  assert.equal(rewards.length,0)
  film('finish')
  skip()
  await m.publicCoins.flush()
  assert.ok(!job.owner&&!a.cinematic&&!a.vehicle&&!m.cars.includes(car))
  assert.ok(!canVisit(a))
  assert.equal(rewards.length,1)
  assert.equal(rewards[0].id,a.id)
  assert.equal(rewards[0].elapsed,run.deliveredAt-run.started)
  assert.equal(a.wallet,20)
  assert.equal(results.length,1)
  assert.equal(results[0].kind,'harina')
  assert.equal(results[0].coins,20)
  const end=m.privateState(a).blessedUntil
  assert.equal(end,run.since+600000)
  assert.equal(m.privateState(b).blessedUntil,undefined)
  assert.equal(m.publicState(a).blessedUntil,undefined)
  start()
  assert.ok(!job.owner&&!a.harinaRoute)
  tick(end-m.now-1)
  start()
  assert.ok(!job.owner)
  tick(1)
  assert.equal(m.privateState(a).blessedUntil,undefined)
  start()
  assert.equal(job.run.phase,'intro')
  assert.notEqual(job.run.carId,car.id)
 })
}

test('Bendición · impide atacar y conducir, incluso con pulsación mantenida. Se conserva al volver a la sala',()=>{
 const {m,a,b,action,tick,board}=setup()
 const car=m.cars[0]
 a.weapons[0]={id:'pistol',mag:8}
 a.input.firing=true
 m.bless(a)
 assert.equal(blessingMessage(BLESSING_MS),'Estás bendecido. No puedes delinquir. Quedan 10:00')
 assert.equal(a.input.firing,false)
 assert.equal(m.publicState(a).weapon,null)
 assert.equal(m.blessed(b),false)
 const input={yaw:0,pitch:0,right:0,forward:1,aim:true,firing:true}
 m.input(a,input)
 assert.ok(!a.input.aim&&!a.input.firing&&a.input.forward)
 action('fire',a,input)
 m.fire(a,true)
 assert.equal(a.weapons[0].mag,8)
 a.holstered=true
 m.melee(a)
 assert.equal(a.nextShot,0)
 board(a,car)
 assert.ok(!a.vehicle&&!car.driver)
 const end=m.privateState(a).blessedUntil
 m.disconnect(a)
 m.leave(a,true)
 tick(4000)
 const again=m.join({id:a.id,name:a.name})
 assert.equal(m.privateState(again).blessedUntil,end)
 board(again,car)
 assert.ok(!again.vehicle)
 tick(end-m.now)
 board(again,car)
 assert.equal(again.vehicle,car)
})

test('Bendición · recibir un disparo no la anula, morir por otro jugador sí',()=>{
 const {m,a,b,start,tick,job}=setup()
 a.shieldUntil=0
 m.bless(a)
 m.damage(a,b,'pistol',b.life,{amount:5})
 assert.equal(a.hp,95)
 assert.ok(m.blessed(a))
 m.damage(a,b,'knife')
 assert.ok(a.dead&&!m.blessed(a))
 tick(RESPAWN)
 start()
 assert.equal(job.run.phase,'intro')
})

test('Harina · una baja antes de cargar reinicia en el altar y deja el Cupra libre dos minutos',()=>{
 const {m,a,b,job,tick,start,skip,board,driveTo}=setup()
 start();skip();board()
 driveTo(HORCAJO)
 const {car,run}=job
 m.eliminate(a,b,'pistol')
 assert.ok(a.dead&&!job.owner&&!canVisit(a))
 assert.ok(!car.owner&&!car.driver&&!canVisit(car))
 assert.ok(inBounds(car.x,car.z,2.42))
 assert.equal(car.expiresAt,m.now+120000)
 board(b,car)
 assert.ok(b.vehicle===car&&!canVisit(b))
 tick(RESPAWN)
 assert.equal(job.run.phase,'intro')
 assert.equal(job.run.started,run.started)
 assert.ok(distance(a,START)<1.34)
 skip()
 assert.notEqual(job.car.id,car.id)
 assert.equal(job.car.fill,0)
 tick(car.expiresAt-m.now-1)
 assert.ok(m.cars.includes(car))
 tick(1)
 assert.ok(!m.cars.includes(car)&&!b.vehicle)
})

test('Harina · el punto de control repone la carga y la patrulla. Desatascar conserva el viaje',()=>{
 const {m,a,b,job,tick,action,answer,skip,board,driveTo,load}=setup()
 load()
 const {car,run}=job
 driveTo(ALCARAZ)
 skip();answer(0);skip()
 assert.equal(run.phase,'home')
 m.eliminate(a,b,'pistol')
 assert.ok(a.dead&&a.retryMission.checkpoint&&!canVisit(a))
 assert.ok(!car.fill&&!canVisit(car))
 tick(RESPAWN)
 assert.ok(!a.dead&&canVisit(a)&&distance(a,CHECKPOINT)<1.34)
 assert.equal(job.run.started,run.started)
 assert.equal(job.run.phase,'board')
 assert.ok(job.car!==car&&job.car.fill===1)
 board()
 assert.equal(job.run.phase,'return')
 const pos={...job.car}
 action('missionRecover',b)
 assert.ok(!job.car.recoveredAt)
 action('missionRecover')
 assert.equal(job.car.recoveredAt,m.now)
 assert.ok(distance(pos,job.car)>1)
 assert.equal(a.vehicle?.id,job.car.id)
 assert.equal(job.car.fill,1)
 driveTo(ALCARAZ)
 assert.equal(job.run.phase,'stop')
})

for(const reason of ['cancelar','desconectar']){
 test('Harina · '+reason+' en Povedilla devuelve al pueblo y cierra el corredor',()=>{
  const {m,a,b,job,start,action,load,rewards}=setup()
  load()
  const {car}=job
  if(reason==='cancelar')action('missionCancel')
  else m.disconnect(a)
  assert.ok(!job.owner&&!canVisit(a)&&inBounds(a.x,a.z,.35))
  assert.ok(!a.vehicle&&!m.cars.includes(car))
  assert.equal(rewards.length,0)
  start(b)
  assert.equal(job.owner?.id,b.id)
 })
}
