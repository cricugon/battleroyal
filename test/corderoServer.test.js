import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import map from '../tools/mapa.cjs'
import {RESPAWN} from '../shared/catalog.js'
import {eyeHeight} from '../shared/stance.js'
import {START,PARK,BAR,FLOCK,WOOD,FIRE,STOP,tailgate,dogAt,DURATIONS} from '../shared/cordero.js'
import {START as fairStart} from '../shared/fiesta.js'
import {lane} from '../shared/cementerio.js'
import {approachN322} from '../shared/bonanza.js'

const fieldCar={x:304,z:-1541,yaw:2.22}
const locate=(p,{x,z,yaw=0})=>Object.assign(p,{x,z,y:map.ground(x,z),yaw})
function setup({duel=false,qualified=true}={}){
 const responses=[],events=[],rewards=[]
 const publicRewards={
  async cordero(id,at,token,elapsed,fined){
   rewards.push({id,at,token,elapsed,fined})
   const coins=fined?10:20
   return {coins,amount:coins,reward:{coins,level:2,elapsed,fined}}
  }
 }
 const m=new Match({now:100000,duel,crowd:false,publicRewards,
  tell:(id,type,value)=>responses.push({id,type,value}),emit:(type,value)=>events.push({type,value})})
 const user={id:'a',name:'Ana',corderoEligible:qualified}
 const a=m.join(user,'pc',duel?'red':undefined)
 const b=m.join({id:'b',name:'Bea',corderoEligible:true},'mobile',duel?'blue':undefined)
 const job=m.cordero
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const action=(type,p=a,data)=>m.action(p,{type,...data})
 const act=(phase=job.run.phase,p=a)=>action('corderoAct',p,{phase})
 const start=(p=a)=>{
  locate(p,START)
  p.shieldUntil=0
  action('corderoStart',p)
 }
 const skip=()=>{action('missionSkip');tick()}
 const board=(p=a)=>{
  const c=job.car
  locate(p,{x:c.x+1.4*Math.cos(c.yaw),z:c.z-1.4*Math.sin(c.yaw)})
  action('enter',p,{id:c.id})
  tick()
 }
 const driveTo=point=>{locate(job.car,point);tick()}
 const arrive=()=>{
  start();skip();board()
  assert.equal(job.run.phase,'outbound')
  driveTo(fieldCar)
  action('exit')
  assert.ok(!a.vehicle)
 }
 const take=()=>{
  arrive()
  action('crouch')
  for(let i=0;i<10;i++)tick()
  // Llegar agachado desde donde dejó la pickup, sin tocar el rebaño en coche.
  const q=FLOCK[0]
  for(let i=0;i<400&&Math.hypot(a.x-q.x,a.z-q.z)>1.6;i++){
   m.input(a,{yaw:Math.atan2(a.x-q.x,a.z-q.z),pitch:0,right:0,forward:1})
   tick()
  }
  assert.equal(job.run.alertAt,undefined)
  act()
  assert.equal(job.run.phase,'carry')
  assert.equal(job.run.sheep,0)
  locate(a,tailgate(job.car));tick()
  assert.ok(job.run.escapedAt)
  act()
  assert.equal(job.car.fill,1)
  board()
  assert.equal(m.publicState(a).fill,1)
 }
 return {m,a,b,job,rewards,events,responses,tick,action,act,start,skip,board,driveTo,arrive,take}
}

// Probar el desvío completo con la huella y la dirección reales de la pickup.
// Salir del prado mirando a Huertas o a la nacional. Después de elegir, solo
// acelerar y girar, incluso al atravesar el control y la entrada del parque.
function bringHome({m,a,b,job,driveTo,skip},fined){
 const viveros=map.roads.find(r=>r.name==='Camino de Viveros').pts.slice(1).reverse()
 const correos=[...lane.slice(0,10).reverse(),[172.12,-1150.91],[163.26,-1139.3],[153.01,-1128.39],
  [143.68,-1114.24],[136.69,-1101],[131.55,-1091.72],[126.42,-1082.43],[119.49,-1076.22],
  [112.75,-1072.37],[107.25,-1070.63],[84.22,-1049.89],[81.65,-1047.58],[70.25,-1034.61],
  [52.03,-1018.37],[44.75,-1012.91],[25.11,-1035.44],[12.14,-1048.24],[9.13,-1050.39]]
 const national=[...lane.slice(9),...approachN322.slice(0,4).reverse(),[89.9,-1217.73],[75.23,-1189.86],[40.87,-1139.03]]
 const route=[...(fined?correos:national),[-14.27,-1063.66],[-17.33,-1059.47],[-32.13,-1056.41],
  [-52.32,-1034.96],...viveros,[PARK.x,PARK.z]]
 const [[x,z],[u,v]]=route,path=[[x,z]]
 for(const [a,b] of route.slice(1)){
  const [x,z]=path.at(-1),n=Math.ceil(Math.hypot(a-x,b-z))
  for(let i=1;i<=n;i++)path.push([x+(a-x)*i/n,z+(b-z)*i/n])
 }
 locate(b,START)
 driveTo({x,z,yaw:Math.atan2(u-x,v-z)})
 let k=1,stops=0
 const {car}=job
 for(let i=0;i<8000&&job.run.phase==='return';i++){
  while(k+1<path.length&&Math.hypot(path[k][0]-car.x,path[k][1]-car.z)<6)k++
  const turn=Math.atan2(path[k][0]-car.x,path[k][1]-car.z)
  m.input(a,{yaw:0,pitch:0,right:-2.6*Math.sin(turn-car.yaw),forward:car.speed<6?1:0})
  m.step(.05,m.now+50)
  if(job.run.phase==='stop'){
   stops++
   assert.ok(a.cinematic)
   assert.ok(Math.hypot(car.x-STOP.x,car.z-STOP.z)<10)
   assert.equal(m.harmCar(car,2500,b),false)
   skip()
  }else if(job.run.phase==='return')assert.ok(car.speed,'Atasco en '+[car.x,car.z])
 }
 assert.equal(stops,+fined)
 assert.equal(job.run.phase,'handoff')
 assert.equal(car.integrity,100)
}

test('San Antonio · requisitos, turno, protección y reserva de la pickup independiente de la de la feria',()=>{
 for(const options of [{duel:true},{qualified:false}]){
  const {m,a,start,job}=setup(options)
  start()
  assert.ok(!job.owner&&!m.privateState(a).corderoEligible)
 }
 const {m,a,b,job,board,start,action,skip,tick}=setup()
 action('corderoStart')
 assert.ok(!job.owner)
 start();start(b)
 assert.equal(job.owner,a)
 assert.ok(m.privateState(b).corderoBusy)
 assert.ok(m.privateState(a).corderoEligible)
 assert.ok(m.publicState(a).cinematic)
 assert.equal(m.eliminate(a,b,'pistol'),false)
 skip()
 board(b)
 assert.ok(!b.vehicle)
 board()
 const car=job.car
 assert.equal(m.publicState(a).owner,a.id)
 assert.equal(m.publicState(a).cordero,true)
 assert.equal(m.carState(car).cordero,true)
 tick(601000)
 assert.equal(job.run.phase,'outbound')
 action('missionRecover')
 assert.equal(car.recoveredAt,m.now)
 action('exit');board(b)
 assert.ok(!b.vehicle)
 locate(b,fairStart)
 action('fiestaStart',b);action('missionSkip',b);tick()
 assert.ok(m.fiesta.car.pickup&&car.pickup)
 assert.notEqual(m.fiesta.car.id,car.id)
 m.disconnect(a)
 assert.ok(!m.cars.includes(car)&&!job.owner&&m.cars.includes(m.fiesta.car))
 assert.ok(!m.privateState(b).corderoBusy)
})

test('San Antonio · solo puede abatir al perro el participante con su arma y munición',()=>{
 const {a,b,m,job,events,arrive,tick,action,act}=setup()
 arrive()
 locate(a,FLOCK[7])
 a.weapons[0]={id:'pistol',mag:2}
 b.weapons[0]={id:'rifle',mag:3}
 tick()
 assert.equal(job.run.dogAttackAt,m.now)
 act()
 assert.equal(job.run.phase,'outbound')
 for(let i=0;i<45;i++)tick()
 assert.equal(a.hp,85)
 const dog=dogAt(job.run,m.now)
 const shoot=p=>action('fire',p,{yaw:Math.atan2(p.x-dog.x,p.z-dog.z),
  pitch:Math.atan2(map.ground(dog.x,dog.z)+.49-(p.y+eyeHeight(p)),Math.hypot(p.x-dog.x,p.z-dog.z))})
 locate(b,{x:dog.x+6,z:dog.z})
 shoot(b)
 assert.equal(job.run.dogKilledAt,undefined)
 action('killDog')
 assert.equal(job.run.dogKilledAt,undefined)
 shoot(a)
 assert.equal(a.weapons[0].mag,1)
 assert.equal(job.run.dogKilledAt,m.now)
 assert.ok(job.run.alertAt)
 assert.equal(events.filter(e=>e.type==='shot').at(-1).value.zone,'dog')
 assert.equal(a.kills,0)
 act()
 assert.equal(job.run.phase,'carry')
 assert.equal(m.publicState(a).weapon,null)
 tick(500)
 shoot(a)
 assert.equal(a.weapons[0].mag,1)
 locate(a,tailgate(job.car))
 tick()
 assert.ok(job.run.escapedAt)
 tick(10000)
 assert.equal(job.run.phase,'carry')
})

test('San Antonio · disparar antes de que el perro te vea también activa la cuenta atrás de diez segundos',()=>{
 const {m,a,job,arrive,tick,action,act,responses}=setup()
 arrive()
 locate(a,{x:305,z:-1555})
 a.weapons[0]={id:'shotgun',mag:3}
 tick()
 assert.equal(job.run.alertAt,undefined)
 const {x,z}=dogAt(job.run)
 action('fire',a,{yaw:Math.atan2(a.x-x,a.z-z),
  pitch:Math.atan2(map.ground(x,z)+.48-(a.y+eyeHeight(a)),Math.hypot(a.x-x,a.z-z))})
 assert.equal(job.run.dogKilledAt,m.now)
 assert.equal(job.run.alertAt,m.now)
 assert.equal(job.run.dogAttackAt,undefined)
 locate(a,FLOCK[1]);act()
 assert.equal(job.run.phase,'carry')
 tick(9999)
 assert.equal(job.owner,a)
 tick(1)
 assert.ok(!job.owner)
 assert.equal(responses.find(e=>e.type==='missionResult').value.reason,'shepherd')
})

for(const [reason,who] of [['dog','perro'],['shepherd','pastor']])test('San Antonio · fracaso por el '+who+' sin premio y reintento inmediato',()=>{
 const {a,job,m,responses,arrive,rewards,tick,start}=setup()
 arrive()
 const car=job.car
 locate(a,reason==='dog'?FLOCK[7]:FLOCK[0])
 tick()
 tick(reason==='dog'?5000:10000)
 assert.ok(!job.owner&&!m.cars.includes(car)&&!a.cinematic)
 assert.deepEqual(responses.find(e=>e.type==='missionResult').value,{kind:'cordero',failed:true,reason})
 assert.equal(rewards.length,0)
 start()
 assert.equal(job.run.phase,'intro')
})

test('San Antonio · una baja libera la pickup vacía dos minutos y se puede reiniciar',()=>{
 const {a,job,m,take,tick,skip}=setup()
 take()
 const car=job.car
 m.eliminate(a,null,'fall')
 assert.ok(!job.owner)
 assert.equal(car.fill,0)
 assert.equal(car.owner,null)
 assert.equal(car.expiresAt,m.now+120000)
 tick(RESPAWN)
 assert.equal(job.owner,a)
 assert.equal(job.run.phase,'intro')
 skip()
 assert.notEqual(job.car,car)
 assert.ok(m.cars.includes(car))
 tick(car.expiresAt-m.now)
 assert.ok(!m.cars.includes(car)&&m.cars.includes(job.car))
})

for(const fined of [false,true])test('San Antonio · entrega por '+(fined?'Correos con multa':'la N-322 sin multa')+' y un solo abono',async()=>{
 const {a,b,job,m,act,action,board,take,tick,events,driveTo,skip,start,rewards}=setup()
 take()
 bringHome({m,a,b,job,driveTo,skip},fined)
 assert.equal(!!job.run.fined,fined)
 assert.equal(m.publicState(a).fill,0)
 assert.ok(m.publicState(a).cinematic)
 assert.equal(m.eliminate(a,b,'pistol'),false)
 assert.equal(m.harmCar(job.car,2500,b),false)
 action('exit')
 act('wood')
 action('missionSkip',b)
 tick()
 assert.equal(job.run.phase,'handoff')
 assert.equal(a.vehicle,job.car)
 assert.equal(job.car.speed,0)
 if(fined)skip()
 else tick(8000)
 assert.equal(job.run.phase,'wood')
 assert.ok(!a.cinematic)
 assert.equal(a.vehicle,job.car)
 assert.equal(job.car.fill,0)
 action('exit')
 act()
 assert.ok(!a.cinematic)
 for(const phase of Object.keys(DURATIONS)){
  assert.equal(job.run.phase,phase)
  locate(a,phase==='wood'?WOOD:phase==='carryPan'?tailgate(job.car):FIRE)
  act(phase,b)
  act('thanks')
  if(phase==='wine'||phase==='stir3'||phase==='stir4'){
   act('pan')
   act('carryPan')
   assert.equal(job.run.actionAt,undefined)
   assert.equal(job.car.fill,0)
  }
  assert.ok(!a.cinematic)
  act()
  assert.equal(job.run.actionAt,m.now,phase)
  assert.ok(m.publicState(a).cinematic)
  assert.equal(m.eliminate(a,b,'pistol'),false)
  skip()
  assert.ok(!a.cinematic)
 }
 assert.equal(job.run.phase,'deliver')
 assert.equal(events.filter(e=>e.type==='parked'&&e.value.id===job.car.id).at(-1).value.fill,2)
 board()
 const {car,run}=job
 assert.equal(m.publicState(a).fill,2)
 driveTo(BAR)
 assert.ok(!a.vehicle&&!m.cars.includes(car))
 assert.equal(run.phase,'thanks')
 skip()
 assert.equal(run.phase,'party')
 assert.equal(rewards.length,0)
 skip();skip()
 await m.publicCoins.flush()
 assert.equal(rewards.length,1)
 assert.equal(rewards[0].fined,fined)
 assert.equal(rewards[0].elapsed,run.deliveredAt-run.started)
 assert.equal(a.wallet,fined?10:20)
 assert.ok(!job.owner&&!a.cinematic)
 start()
 assert.equal(job.run.phase,'intro')
})
