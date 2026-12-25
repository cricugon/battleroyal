import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {Match} from '../dist/match.mjs'
import {RESPAWN} from '../shared/catalog.js'
import {START,PARK,HOTEL,STOP,TURN,LIMIT_MS,CELL_AT,dialogue,passengerLine,roadblockActive} from '../shared/fiesta.js'
import {junction,roadCheck} from '../shared/cementerio.js'

function setup(options={}){
 const messages=[]
 const m=new Match({crowd:false,now:100000,tell:(id,type,value)=>messages.push({id,type,value}),...options})
 const a=m.join({id:'a',name:'Ana'},'pc',options.duel?'red':undefined)
 const b=m.join({id:'b',name:'Bea'},'mobile',options.duel?'blue':undefined)
 const job=m.fiesta
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const act=(type,p=a,id)=>m.action(p,{type,id})
 const start=(p=a)=>{Object.assign(p,START,{shieldUntil:0});act('fiestaStart',p)}
 const skip=()=>{act('missionSkip');tick()}
 const board=p=>{
  const c=job.car
  Object.assign(p,{x:c.x+1.4*Math.cos(c.yaw),z:c.z-1.4*Math.sin(c.yaw),y:c.y})
  act('enter',p,c.id)
  tick()
 }
 const arrive=q=>{Object.assign(job.car,q,{y:map.ground(q.x,q.z)});tick()}
 const check=()=>{
  start();skip();board(a);arrive(HOTEL)
  assert.ok(a.cinematic)
  assert.equal(m.harmCar(job.car,2000,b),false)
  skip()
  assert.equal(m.publicState(a).fill,1)
  arrive({x:100,z:-1300})
  assert.match(passengerLine(job.run,m.now).text,/civiles/)
  arrive(STOP)
  assert.equal(job.run.phase,'stop')
  skip()
  assert.equal(job.run.phase,'choice')
 }
 const shortcut=(p=a)=>{
  // Desde el centro del cruce conducir hasta la segunda patrulla. No
  // mover la pickup de golpe sobre el disparador ni simular la colisión.
  arrive({x:junction[0],z:junction[1],yaw:roadCheck.yaw,speed:0})
  for(let i=0;i<180&&!a.cinematic;i++){
   m.input(p,{yaw:0,pitch:0,right:0,forward:1})
   tick()
  }
 }
 return {m,a,b,job,messages,tick,act,start,skip,board,arrive,check,shortcut}
}

test('Feria · los subtítulos dan tiempo a leer cada línea antes del siguiente plano',()=>{
 for(const scene of Object.values(dialogue)){
  let t=0
  for(const [a,b,,line] of scene){
   assert.equal(t,a)
   assert.ok(b-a>=line.length/10+2,line)
   t=b
  }
 }
})

test('Feria · el menú reutiliza el recibo si la respuesta del cobro se pierde',async()=>{
 const receipts=[]
 const {a,m,job,act,check}=setup({publicRewards:{
  fine:async(id,now,token)=>{
   receipts.push(token)
   return receipts.length===1?{coins:22,reward:null}:{coins:12,reward:{paid:true}}
  }
 }})
 a.wallet=22
 check()
 act('fiestaPay')
 await m.publicCoins.flush()
 assert.equal(job.run.error,'connection')
 act('fiestaPay')
 await m.publicCoins.flush()
 assert.equal(job.run.phase,'paid')
 assert.equal(receipts.length,2)
 assert.equal(receipts[0],receipts[1])
 assert.equal(a.wallet,12)
})

test('Feria · la pickup que explota con el dueño al volante reaparece sin repetir la charla ni reiniciar el tiempo',()=>{
 const {job,m,a,b,start,skip,board,tick}=setup()
 start();skip();board(a)
 const {car,run}=job
 m.harmCar(car,1800,b)
 assert.ok(a.dead&&!m.cars.includes(car))
 tick(RESPAWN);tick()
 assert.equal(job.run.phase,'board')
 assert.ok(job.car.pickup&&job.car.id!==car.id&&!job.car.destroyed)
 assert.equal(job.car.radioStartedAt,undefined)
 assert.equal(job.run.started,run.started)
 assert.equal(job.car.owner,a.id)
})

test('Feria · inicio a pie, turno exclusivo, reserva hasta el primer uso y sin acceso en Duelo',()=>{
 const duel=setup({duel:true})
 duel.start()
 assert.ok(!duel.job.owner)
 const {a,b,m,act,start,skip,board,job}=setup()
 act('fiestaStart')
 assert.ok(!job.owner)
 start();start(b)
 assert.equal(job.owner,a)
 assert.equal(m.privateState(b).fiestaBusy,true)
 assert.equal(m.eliminate(a,b,'pistol'),false)
 skip()
 assert.equal(job.car.owner,a.id)
 board(b)
 assert.ok(!b.vehicle)
 assert.equal(job.car.radioStartedAt,undefined)
 const startRadio=m.now
 board(a)
 assert.equal(job.car.owner,null)
 assert.equal(m.privateState(a).radioStartedAt,startRadio)
 assert.equal(m.publicState(a).radioStartedAt,startRadio)
 assert.equal(job.run.phase,'outbound')
 act('missionCancel')
 assert.ok(!a.vehicle&&!job.owner&&!m.cars.some(c=>c.pickup))
})

test('Feria · el ladrón no puede entregar al grupo, el dueño puede recuperar la pickup y una explosión la repone',()=>{
 const {job,m,act,a,b,check,board,arrive,skip,tick}=setup()
 check()
 const startRadio=job.car.radioStartedAt
 assert.ok(Number.isFinite(startRadio))
 act('fiestaReturn');skip()
 arrive(TURN)
 assert.equal(job.run.phase,'fair')
 act('exit')
 assert.equal(m.carState(job.car).radioStartedAt,startRadio)
 board(b)
 assert.equal(b.vehicle,job.car)
 assert.equal(m.publicState(b).radioStartedAt,startRadio)
 arrive(PARK)
 assert.equal(job.run.phase,'fair')
 act('exit',b)
 const {car}=job,started=job.run.started
 m.harmCar(car,1800,b)
 tick()
 assert.ok(!m.cars.includes(car))
 assert.ok(job.car.pickup&&!job.car.destroyed&&job.car.id!==car.id)
 assert.equal(job.run.started,started)
 assert.equal(job.run.phase,'board')
 assert.ok(Math.hypot(job.car.x-PARK.x,job.car.z-PARK.z)<16)
 assert.ok(!a.vehicle&&!b.vehicle)
})

test('Feria · la patrulla frena la pickup marcha atrás y tampoco se puede cruzar al desatascar o cambiar de conductor',()=>{
 const {a,b,m,job,act,check,board,skip,tick,arrive}=setup()
 check()
 a.wallet=20
 const {car}=job
 car.integrity=71
 act('fiestaReturn');skip()
 const limit=car.stopZ
 assert.ok(limit<STOP.z&&car.z<limit&&Math.cos(car.yaw)<-.8)
 assert.equal(m.privateState(a).stopZ,limit)
 assert.equal(m.privateState(b).stopZ,undefined)
 assert.equal(a.wallet,20)
 function drive(p,forward,n){
  for(let i=0;i<n;i++){
   m.input(p,{yaw:0,pitch:0,right:0,forward})
   tick()
   assert.ok(car.z<=limit)
  }
  assert.ok(car.z>limit-.3)
  assert.equal(car.speed,0)
  assert.equal(car.integrity,71)
  assert.equal(car.fill,1)
  assert.equal(job.run.phase,'detour')
 }
 drive(a,-1,200)
 act('missionRecover')
 assert.ok(car.recoveredAt&&car.z<limit)
 act('exit')
 board(b)
 assert.equal(b.vehicle,car)
 assert.equal(m.privateState(b).stopZ,limit)
 // El dueño observa desde fuera del carril, lejos del posible atropello.
 Object.assign(a,START)
 // Intenta rodear al guardia por la explanada, lejos del eje de la N-322.
 arrive({x:60,z:limit-3,yaw:0,speed:16})
 drive(b,1,25)
 arrive(TURN)
 assert.equal(job.run.phase,'detour')
 act('exit',b)
 board(a)
 assert.equal(job.run.phase,'fair')
 assert.equal(m.privateState(a).stopZ,undefined)
})

test('Feria · la media vuelta evita una plaza ocupada y el corte desaparece al abandonar la pickup',()=>{
 const {a,b,m,job,act,check,skip}=setup()
 check()
 const {car}=job,other=m.cars[0]
 Object.assign(other,{x:56.3,z:-1160.1,yaw:STOP.yaw})
 act('fiestaReturn');skip()
 assert.ok(Math.hypot(car.x-other.x,car.z-other.z)>5)
 assert.ok(car.z<car.stopZ&&Math.cos(car.yaw)<-.8)
 assert.equal(a.x,car.x)
 assert.equal(a.z,car.z)
 assert.equal(a.yaw,car.yaw-Math.PI)
 assert.equal(m.eliminate(a,b,'pistol'),true)
 assert.ok(m.cars.includes(car))
 assert.equal(car.stopZ,undefined)
})

test('Feria · rechazar sin saldo obliga a recorrer el desvío, el final no consume tiempo ni se paga dos veces',async()=>{
 const rewards=[]
 const {a,m,job,act,check,arrive,skip,tick,messages,shortcut}=setup({publicRewards:{
  fiesta:async(id,now,token,elapsed)=>{
   rewards.push({id,elapsed})
   return {coins:20,amount:20,reward:{coins:20,xp:80,level:1,elapsed}}
  }
 }})
 check()
 a.wallet=9
 act('fiestaPay');skip()
 assert.equal(job.run.phase,'choice')
 assert.equal(job.run.error,'funds')
 act('fiestaReturn');skip()
 arrive(PARK)
 assert.equal(job.run.phase,'detour')
 assert.ok(job.car.z<STOP.z&&a.z===job.car.z)
 arrive(TURN)
 assert.match(passengerLine(job.run,m.now).text,/Vuelve/)
 assert.equal(roadblockActive(job.run),false)
 shortcut()
 assert.ok(job.run.phase==='fair'&&job.car.x>roadCheck.x)
 tick(job.run.started+LIMIT_MS-50-m.now)
 arrive(PARK)
 assert.ok(!job.car&&!a.vehicle&&a.cinematic)
 const elapsed=job.run.deliveredAt-job.run.started
 tick(49000)
 assert.ok(a.cinematic&&job.run.phase==='outro')
 assert.equal(rewards.length,0)
 act('missionSkip')
 tick()
 await m.publicCoins.flush()
 assert.deepEqual(rewards,[{id:a.id,elapsed}])
 assert.equal(messages.filter(({type})=>type==='missionResult').length,1)
 assert.equal(m.privateState(a).wallet,20)
 assert.ok(!a.cinematic&&!job.owner)
})

test('Feria · el pago solo pertenece a la decisión del conductor, sirve para continuar sin desvío',async()=>{
 const fines=[]
 const {a,b,m,job,act,check,arrive,skip,shortcut}=setup({publicRewards:{
  fine:async(id,now,token)=>{
   fines.push({id,token})
   return {coins:1,reward:{paid:true}}
  }
 }})
 a.wallet=11
 act('fiestaPay')
 check()
 act('fiestaPay',b)
 act('fiestaPay');act('fiestaPay');act('fiestaReturn')
 await m.publicCoins.flush()
 assert.equal(fines.length,1)
 assert.equal(fines[0].id,a.id)
 assert.equal(a.wallet,1)
 assert.equal(job.run.phase,'paid')
 skip()
 assert.equal(job.car.stopZ,undefined)
 assert.equal(roadblockActive(job.run),false)
 shortcut()
 assert.ok(job.run.phase==='fair'&&job.car.x>roadCheck.x)
 arrive(PARK)
 assert.equal(job.run.phase,'outro')
})

for(const refused of [false,true]){
 test('Feria · detención en el camino del cementerio '+(refused?'tras rechazar el pago':'al intentar evitar el primer control'),async()=>{
  const charges=[]
  const {a,b,m,job,act,check,start,skip,board,arrive,tick,messages,shortcut}=setup({publicRewards:{
   fine:async()=>charges.push('multa'),fiesta:async()=>charges.push('premio')
  }})
  a.wallet=25
  if(refused){
   check()
   act('fiestaReturn');skip()
   // La detención ya decide el resultado, aunque durante la película
   // se cumplan los diez minutos del encargo.
   tick(job.run.started+LIMIT_MS-8000-m.now)
  }else{
   start();skip();board(a)
   shortcut()
   assert.ok(job.run.phase==='outbound'&&job.car.x>roadCheck.x)
   arrive({...HOTEL,speed:0});skip()
  }
  const {car}=job
  assert.ok(roadblockActive(job.run))
  shortcut()
  assert.equal(job.run.phase,'arrest')
  assert.ok(car.x<roadCheck.x&&car.x>junction[0]+10)
  assert.equal(car.speed,0)
  assert.ok(a.cinematic&&m.publicState(a).cinematic&&m.privateState(b).fiestaBusy)
  assert.equal(m.harmCar(car,2000,b),false)
  assert.equal(m.eliminate(a,b,'pistol'),false)
  act('fiestaPay');act('missionRecover');act('missionSkip',b)
  if(refused){
   tick(CELL_AT*1000)
   assert.ok(a.cinematic&&job.run.phase==='arrest')
   tick((dialogue.arrest.at(-1)[1]-CELL_AT)*1000)
  }else skip()
  tick()
  await m.publicCoins.flush()
  assert.deepEqual(charges,[])
  assert.equal(a.wallet,25)
  assert.ok(!a.cinematic&&!a.dead&&!a.vehicle&&!job.owner&&!job.car&&!m.cars.includes(car))
  assert.ok(Math.hypot(a.x-127.2,a.z+1042.55)<4)
  assert.deepEqual(messages.filter(e=>e.type==='missionResult'),[
   {id:a.id,type:'missionResult',value:{kind:'fiesta',arrested:true}}
  ])
  start(b)
  assert.equal(job.owner,b)
 })
}

test('Feria · un ladrón no puede cruzar la patrulla del camino ni provocar la detención a distancia',()=>{
 const {m,a,b,act,board,check,skip,job,shortcut}=setup()
 check()
 act('fiestaReturn');skip()
 act('exit');board(b)
 Object.assign(a,START)
 shortcut(b)
 assert.ok(b.vehicle===job.car&&job.car.x<roadCheck.x&&job.car.speed===0)
 assert.ok(job.run.phase==='detour'&&!a.cinematic&&!b.cinematic)
 act('exit',b);board(a)
 assert.equal(job.run.phase,'arrest')
 m.disconnect(a)
 assert.ok(!job.owner&&!a.cinematic&&!m.cars.some(c=>c.pickup))
})

test('Feria · el recibo de antes de una baja también deja libre el camino en el reintento',async()=>{
 let charges=0
 const {m,a,job,act,check,skip,tick,board,arrive,shortcut}=setup({publicRewards:{
  fine:async()=>{charges++;return {coins:0,reward:{paid:true}}}
 }})
 a.wallet=10
 check();act('fiestaPay')
 await m.publicCoins.flush()
 skip()
 assert.ok(m.harmCar(job.car,2000)&&a.dead)
 tick(RESPAWN);tick()
 board(a);arrive(HOTEL);skip()
 shortcut()
 assert.equal(charges,1)
 assert.ok(job.run.paid&&job.run.phase==='fair'&&job.car.x>roadCheck.x)
})

test('Feria · muerte, vehículo abandonado dos minutos, nuevo intento sin renovar el plazo y cierre a los diez minutos',()=>{
 const {m,a,b,job,start,skip,board,tick,messages}=setup()
 start();skip();board(a)
 const car=job.car,started=job.run.started
 assert.equal(m.eliminate(a,b,'pistol'),true)
 assert.ok(!job.owner&&!car.owner)
 tick(RESPAWN)
 assert.equal(job.run.started,started)
 skip()
 assert.ok(job.car!==car&&m.cars.includes(car))
 tick(120000)
 assert.ok(!m.cars.includes(car))
 tick(started+LIMIT_MS-m.now)
 assert.ok(!job.owner&&!a.cinematic&&!m.cars.some(c=>c.pickup))
 assert.ok(messages.some(e=>e.type==='missionResult'&&e.value.timeout))
 start(b)
 assert.equal(job.owner,b)
})
