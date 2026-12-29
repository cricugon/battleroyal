import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {Match} from '../dist/match.mjs'
import {huntHouse,monteroPark,monteroId,monteroReturnMs,monteroFishingNotice} from '../shared/montero.js'
import {HUNT_STOP,HUNT_DEER,huntFilms,nextHunt} from '../shared/huntTutorial.js'
import {AMBUSH_WAIT,BAIT,TOWER,ambushFilms,ambushLines} from '../shared/ambush.js'
import {huntTowers} from '../shared/huntTowers.js'
import {poachingFilms,poachingLines,HUNT_BOAR} from '../shared/poaching.js'
import {vegaEntry,vegaNormal,vegaHeight} from '../shared/vega.js'
import {townReturn,vegaTurn} from '../shared/vegaTravel.js'
import {eyeHeight} from '../shared/stance.js'
import {liftMs,huntOffers,cargoVehicle} from '../shared/hunting.js'

function scene(kind='hunt'){
 const m=new Match({now:100000,crowd:false})
 const p=m.join({id:'a'.repeat(24),name:'Ana',huntEligible:true,huntUnlocked:kind!=='hunt',poachingUnlocked:kind==='ambush'})
 const q=m.join({id:'b',name:'Bea',huntEligible:true,huntUnlocked:true},'mobile')
 const mission=m.huntMission,car=m.montero,wild=m.hunting.wild
 Object.assign(p,huntHouse,{weapons:[null,null],shieldUntil:0})
 Object.assign(q,vegaEntry,{shieldUntil:0,z:-4080})
 const wait=(ms=25)=>m.step(.025,m.now+ms)
 const act=(action,id=mission.run.deerId,player=p)=>m.action(player,{type:'hunt',action,id})
 function move(point){
  const car=mission.car
  Object.assign(car,point,{speed:0,steer:0})
  m.seat(p,car)
  wait()
 }
 function skip(){
  m.action(p,{type:'missionSkip'})
  wait()
 }
 function arrive(){
  m.action(p,{type:kind+'Start'})
  const car=mission.car
  assert.equal(mission.run.phase,'intro')
  assert.ok(p.cinematic&&p.huntPermit)
  skip()
  assert.equal(mission.run.phase,'mount')
  assert.equal(car.huntOwner,p.id)
  assert.equal(car.passenger,true)
  m.mount(p,car)
  wait()
  assert.ok(mission.canTravel(p,'vega'))
  assert.ok(!mission.canTravel(p,'town'))
  move({...vegaEntry,yaw:Math.PI})
  assert.equal(mission.run.phase,'arrival')
  assert.ok(p.cinematic)
  assert.equal(mission.deer.points,kind==='poaching'?2:6)
  assert.ok(m.hunting.visible(p).some(row=>row[0]===mission.run.deerId))
  skip()
  assert.equal(mission.run.phase,'drive')
  move(HUNT_STOP)
  assert.equal(mission.run.phase,'leave')
  m.action(p,{type:'exit'})
  wait()
  assert.equal(mission.run.phase,'crouch')
  Object.assign(p,mission.run.shot)
  m.action(p,{type:'crouch'})
  for(let i=0;i<10;i++)wait()
  assert.equal(mission.run.phase,'shoot')
 }
 function shoot(player=p){
  // Centro de la cabeza de la pieza sobre el plano inclinado de la senda.
  const a=mission.deer,n=vegaNormal(a.x,a.z)
  const forward=(a.species==='boar'?.77:.84)*a.size
  const u=Math.sin(a.yaw)*forward,v=Math.cos(a.yaw)*forward,h=(a.species==='boar'?.47:1.47)*a.size
  const tilt=h-(n.x*u+n.z*v)/(1+n.y)
  const dx=a.x+u+tilt*n.x-player.x,dz=a.z+v+tilt*n.z-player.z
  const dy=a.y+n.y*h-n.x*u-n.z*v-player.y-eyeHeight(player)
  player.yaw=Math.atan2(-dx,-dz)
  player.pitch=Math.atan2(dy,Math.hypot(dx,dz))
  m.fire(player)
 }
 function approach(player=p){
  const x=HUNT_DEER.x-1,z=HUNT_DEER.z
  Object.assign(player,{x,y:vegaHeight(x,z),z})
 }
 return {m,p,q,mission,wild,car,wait,act,move,skip,arrive,shoot,approach}
}

function waitLesson(watchFilms=false){
 const state=scene('ambush')
 const {m,p,q,mission,wild,skip,wait,move,act}=state
 const film=phase=>{
  assert.equal(mission.run.phase,phase)
  assert.ok(p.cinematic&&!m.eliminate(p,q,'smg'))
  for(const [a,b,,words] of ambushLines[phase])assert.ok(b-a>=words.length/10+2)
  if(watchFilms)wait(ambushFilms[phase]+1)
  else skip()
  assert.ok(!p.cinematic)
 }
 assert.equal(nextHunt(p),'ambush')
 assert.equal(p.level,1)
 p.bag={boarBait:1,deerBait:2}
 m.action(p,{type:'ambushStart'})
 film('intro')
 const car=mission.car
 m.mount(p,car)
 wait()
 assert.ok(mission.canTravel(p,'vega'))
 move({...vegaEntry,yaw:Math.PI})
 assert.equal(mission.deer,null)
 film('arrival')
 move(HUNT_STOP)
 m.action(p,{type:'exit'})
 wait()
 assert.equal(mission.run.phase,'place')
 assert.ok(!m.privateState(p).mission.canPlace&&!car.passenger)
 act('bait','deerBait')
 assert.equal(mission.run.phase,'place')
 Object.assign(p,BAIT)
 wait()
 assert.ok(m.privateState(p).mission.canPlace)
 act('bait','boarBait')
 assert.equal(mission.run.phase,'place')
 act('bait','deerBait')
 film('bait')
 assert.equal(mission.run.phase,'climb')
 assert.deepEqual(p.bag,{boarBait:1,deerBait:2})
 assert.ok(!wild.lures.size&&!p.ambushUnlocked&&!mission.readyToReturn())
 const other=huntTowers[1]
 Object.assign(p,{x:other.x,z:other.z,y:other.y,deck:other.y})
 wait(65000)
 assert.equal(mission.run.phase,'climb')
 const {x,z,entryZ}=TOWER
 Object.assign(p,{x,z:entryZ+.7,y:vegaHeight(x,entryZ+.7),deck:null})
 const walk=forward=>{m.input(p,{yaw:0,pitch:0,right:0,forward});wait()}
 for(let i=0;i<150&&p.z>z+.3;i++)walk(1)
 for(let i=0;i<16;i++)walk(0)
 assert.equal(mission.run.phase,'wait')
 assert.ok(m.carrying(p))
 return {...state,film}
}

test('A la espera · la puerta exige ambas salidas anteriores y rechaza permisos enviados desde el navegador',()=>{
 for(const kind of ['hunt','poaching']){
  const {m,p,mission}=scene(kind)
  m.action(p,{type:'ambushStart',huntUnlocked:true,poachingUnlocked:true})
  assert.ok(!mission.owner&&!p.huntPermit)
  assert.equal(nextHunt(p),kind)
 }
})

for(const all of [true,false])test('A la espera · subir, esperar y regresar '+(all?'viendo las escenas':'saltando todas las escenas'),()=>{
 const {m,p,mission,film,wait,move}=waitLesson(all)
 const {x,z,y}=TOWER
 const start=mission.run.watchAt-AMBUSH_WAIT
 m.action(p,{type:'missionSkip'})
 wait(15000)
 Object.assign(p,{x,z,y:vegaHeight(x,z),deck:null})
 wait()
 const left=mission.run.waitLeft
 assert.equal(mission.run.phase,'climb')
 assert.equal(left,AMBUSH_WAIT-(m.now-start))
 wait(80000)
 assert.equal(mission.run.phase,'climb')
 Object.assign(p,{x,z,y,deck:y})
 wait()
 assert.equal(mission.run.watchAt,m.now+left)
 wait(left-1)
 assert.equal(mission.run.phase,'wait')
 wait()
 film('watch')
 assert.equal(mission.run.phase,'return')
 assert.ok(mission.car.passenger&&!p.ambushUnlocked)
 Object.assign(p,m.safeDoor(mission.car,false),{deck:null})
 m.action(p,{type:'enter',id:mission.car.id})
 assert.ok(mission.canTravel(p,'town'))
 move({...townReturn,y:0})
 move(monteroPark)
 assert.ok(!p.ambushUnlocked)
 film('outro')
 assert.ok(!mission.owner&&!p.vehicle&&!p.huntPermit&&p.ambushUnlocked)
 assert.ok(m.privateState(p).ambushUnlocked&&!m.publicState(p).ambushUnlocked)
 assert.deepEqual(p.bag,{boarBait:1,deerBait:2})
 Object.assign(p,huntHouse)
 m.action(p,{type:'ambushStart',ambushUnlocked:false})
 assert.ok(!mission.owner)
 assert.equal(nextHunt(p),null)
 m.action(p,{type:'poachingStart'})
 assert.ok(!mission.owner&&!p.huntPermit)
})

test('A la espera · morir en la torreta conserva el bloqueo y al reaparecer ofrece otro Montero',()=>{
 const {m,p,q,car,mission,wait,skip}=waitLesson()
 assert.ok(m.eliminate(p,q,'smg'))
 assert.ok(!mission.owner&&!p.huntPermit&&!p.ambushUnlocked)
 assert.equal(car.expiresAt,m.now+120000)
 wait(p.respawnAt-m.now+1)
 assert.equal(mission.run.kind,'ambush')
 assert.equal(mission.run.phase,'intro')
 const loan=mission.car
 assert.notEqual(loan,car)
 skip()
 m.action(p,{type:'missionCancel'})
 assert.ok(!m.cars.includes(loan)&&!mission.run&&!p.ambushUnlocked)
})

function onlySecondTrip(m,p){
 Object.assign(p,huntHouse)
 // Ni el antiguo botón de repetición ni un permiso enviado por el cliente
 // pueden reabrir el encargo del ciervo.
 for(const flags of [{},{huntEligible:true,huntUnlocked:false}]){
  m.action(p,{type:'huntStart',...flags})
  assert.ok(!m.huntMission.owner&&!p.huntPermit&&!m.montero.huntOwner)
 }
 m.action(p,{type:'poachingStart'})
 assert.equal(m.huntMission.owner,p)
 assert.equal(m.huntMission.run.kind,'poaching')
 assert.equal(m.huntMission.run.phase,'intro')
}

test('Ni un tiro más · exige Doce puntas incluso si el cliente afirma haberlo terminado',()=>{
 const {m,p,mission}=scene()
 m.action(p,{type:'poachingStart',huntUnlocked:true})
 assert.ok(!mission.owner&&!p.poachingUnlocked)
 p.huntEligible=false
 p.huntUnlocked=true
 m.action(p,{type:'huntStart'})
 assert.ok(!mission.owner)
 m.action(p,{type:'poachingStart'})
 assert.equal(mission.owner,p)
 assert.equal(mission.run.kind,'poaching')
 assert.ok(!m.eliminate(p,null,'fall'))
})

test('Ni un tiro más · el único blanco es el jabalí y la espera protegida del saqueo dura 90 s reales',()=>{
 const {m,p,q,mission,wild,arrive,wait,shoot,act,move,skip,approach}=scene('poaching')
 const gun={id:'pistol',mag:9}
 p.weapons[0]=gun
 m.montero.cargo={id:75}
 arrive()
 const car=mission.car
 assert.notEqual(car,m.montero)
 p.pitch=.7
 m.fire(p)
 wait(2500)
 assert.equal(mission.deer.species,'boar')
 assert.equal(mission.deer.x,HUNT_BOAR.x)
 for(const species of ['vulture','lynx'])assert.equal(mission.canHit(p,{species}),false)
 shoot()
 assert.equal(mission.run.phase,'wait')
 assert.equal(mission.run.watchAt-mission.deer.deadAt,90000)
 assert.deepEqual(p.weapons,[gun,null])
 assert.ok(!p.cinematic&&!p.poachingUnlocked)
 approach(q)
 for(const who of [p,q])for(const action of ['take','skin'])act(action,mission.deer.id,who)
 m.fire(p)
 assert.equal(gun.mag,9)
 assert.ok(!p.hunt&&!q.hunt&&!car.cargo&&wild.animals.has(mission.deer.id))
 assert.ok(!mission.canTravel(p,'town'))
 skip()
 wait(mission.run.watchAt-m.now-1)
 assert.equal(mission.run.phase,'wait')
 assert.ok(!mission.deer.eaten&&!mission.deer.visited)
 wait(1)
 assert.equal(mission.run.phase,'watch')
 assert.ok(p.cinematic&&!m.eliminate(p,q,'smg')&&!wild.animals.has(mission.deer.id))
 assert.ok(!p.poachingUnlocked&&!m.privateState(q).mission)
 skip()
 assert.equal(mission.run.phase,'return')
 assert.ok(!p.poachingUnlocked&&!car.cargo)
 m.mount(p,car)
 assert.ok(mission.canTravel(p,'town'))
 move({...townReturn,y:0})
 assert.equal(mission.run.phase,'home')
 assert.ok(!p.poachingUnlocked)
 move(monteroPark)
 assert.equal(mission.run.phase,'outro')
 assert.ok(!p.poachingUnlocked)
 skip()
 assert.ok(p.poachingUnlocked&&!p.cinematic&&!mission.owner&&!m.cars.includes(car))
 assert.equal(m.montero.cargo.id,75)
 assert.ok(!p.hunt&&!p.gameBag)
 Object.assign(p,huntHouse)
 m.action(p,{type:'poachingStart',poachingUnlocked:false})
 assert.ok(!mission.owner&&!p.huntPermit)
 assert.equal(nextHunt(p),'ambush')
 m.action(p,{type:'ambushStart'})
 assert.equal(mission.run.kind,'ambush')
 assert.ok(p.poachingUnlocked&&mission.car!==m.montero)
})

test('Ni un tiro más · al morir en la espera se retira la pieza, se conserva la misión y se presta el coche',()=>{
 const {m,p,q,mission,wild,car,arrive,shoot,wait}=scene('poaching')
 arrive()
 shoot()
 const id=mission.deer.id
 assert.equal(mission.run.phase,'wait')
 assert.ok(m.eliminate(p,q,'smg'))
 assert.ok(!p.poachingUnlocked&&!wild.animals.has(id)&&!mission.owner)
 assert.equal(car.expiresAt,m.now+120000)
 wait(p.respawnAt-m.now+1)
 assert.equal(mission.run.kind,'poaching')
 assert.equal(mission.run.phase,'intro')
 assert.notEqual(mission.car,car)
 m.action(p,{type:'missionSkip'})
 wait()
 m.action(p,{type:'missionCancel'})
 assert.ok(!mission.owner&&!p.poachingUnlocked)
})

test('Ni un tiro más · sin saltar, el observador vuelve al puesto y se acredita una vez al regresar',()=>{
 const {m,p,mission,arrive,shoot,wait,move}=scene('poaching')
 for(const rows of Object.values(poachingLines))for(const [start,end,,line] of rows){
  assert.ok(end-start>=line.length/10+2)
 }
 arrive()
 shoot()
 const awards=[]
 m.publicCoins={collect(){},mission:(...args)=>awards.push(args)}
 p.x-=7
 wait(90001)
 assert.equal(mission.run.phase,'wait')
 Object.assign(p,mission.run.shot)
 wait()
 assert.equal(mission.run.phase,'watch')
 wait(poachingFilms.watch-1)
 assert.ok(p.cinematic)
 wait(1)
 assert.equal(mission.run.phase,'return')
 m.mount(p,mission.car)
 move({...townReturn,y:0})
 move(monteroPark)
 assert.equal(awards.length,0)
 const elapsed=mission.run.deliveredAt-mission.run.started
 wait(poachingFilms.outro)
 wait()
 assert.deepEqual(awards,[[p,elapsed,'poaching']])
 assert.ok(!p.poachingUnlocked)
})

test('Doce puntas · el servidor conserva la licencia anterior y rechaza repetir el ciervo tras reconectar',()=>{
 const m=new Match({now:100000,crowd:false})
 const user={id:'a'.repeat(24),name:'Ana'}
 const p=m.join(user)
 Object.assign(p,huntHouse)
 const start=()=>m.action(p,{type:'huntStart',huntEligible:true})
 start()
 assert.ok(!m.huntMission.owner&&!p.huntPermit&&!m.privateState(p).huntEligible)
 p.huntUnlocked=true
 start()
 assert.ok(m.privateState(p).huntUnlocked&&!m.huntMission.owner&&!m.montero.huntOwner)
 m.disconnect(p)
 assert.equal(m.join({...user,huntEligible:true,huntUnlocked:true}),p)
 assert.ok(m.privateState(p).huntUnlocked&&!m.publicState(p).huntUnlocked)
 onlySecondTrip(m,p)
 const duel=new Match({now:100000,crowd:false,duel:true})
 const q=duel.join({...user,huntEligible:true},'mobile','red')
 Object.assign(q,huntHouse)
 duel.action(q,{type:'huntStart'})
 assert.ok(!duel.privateState(q).huntEligible&&!q.huntPermit)
})

test('Doce puntas · reserva compartida, límite de dos piezas mayores y retorno de la fauna al cancelar',()=>{
 const {m,p,q,mission,arrive,wild,car,wait}=scene()
 assert.ok(m.privateState(p).huntEligible&&!m.publicState(p).huntEligible)
 wild.tick(m.now,.025,[q])
 wait(100001)
 const major=()=>[...wild.animals.values()].filter(a=>a.species==='deer'||a.species==='boar')
 const previous=[...wild.animals.keys()].sort()
 assert.equal(major().length,2)
 assert.equal(previous.length,14)
 arrive()
 assert.equal(major().length,2)
 assert.equal(wild.animals.size,previous.length)
 assert.equal(mission.deer.locked,true)
 assert.equal(car.driver,null)
 Object.assign(q,{x:car.x+1.6,z:car.z})
 m.action(q,{type:'enter',id:car.id})
 assert.ok(!q.vehicle)
 Object.assign(q,huntHouse)
 m.action(q,{type:'poachingStart'})
 assert.equal(mission.owner,p)
 m.action(p,{type:'missionCancel'})
 assert.ok(!mission.owner&&!car.huntOwner&&!p.huntPermit&&!p.huntUnlocked)
 assert.deepEqual([...wild.animals.keys()].sort(),previous)
 assert.deepEqual(p.weapons,[null,null])
})

test('Doce puntas · presta su escopeta aunque haya armas cargadas y devuelve el equipo al acertar o cancelar',()=>{
 for(const holstered of [false,true]){
  const {m,p,mission,arrive,shoot}=scene()
  const own=[{id:'pistol',mag:4},{id:'rifle',mag:19}]
  Object.assign(p,{weapons:own.map(w=>({...w})),slot:1,gunSlot:1,holstered,bag:{shells:9}})
  arrive()
  assert.equal(m.privateState(p).weapon,'shotgun')
  m.action(p,{type:'equip',slot:1})
  m.action(p,{type:'holster'})
  assert.equal(m.privateState(p).weapon,'shotgun')
  if(holstered)m.action(p,{type:'missionCancel'})
  else{
   shoot()
   assert.equal(mission.run.phase,'take')
  }
  assert.deepEqual(p.weapons,own)
  assert.equal(p.slot,1)
  assert.equal(p.holstered,holstered)
  assert.equal(p.bag.shells,9)
 }
})

test('Doce puntas · tiro en sigilo, reintento, recogida, viaje y entrega sin armas ni botín regalados',()=>{
 const {m,p,q,mission,arrive,car,wait,shoot,approach,move,act}=scene()
 arrive()
 assert.equal(p.weapons[0].id,'shotgun')
 m.action(p,{type:'drop',slot:0})
 assert.equal(p.weapons[0].id,'shotgun')
 p.pitch=.7
 m.fire(p)
 assert.ok(mission.run.retryAt)
 wait(2500)
 assert.equal(mission.run.phase,'shoot')
 assert.ok(!mission.run.retryAt)
 assert.deepEqual(p.weapons[0],{id:'shotgun',mag:3})
 assert.ok(!mission.deer.dead)
 assert.equal(p.stance,'crouch')
 Object.assign(q,{x:p.x,z:p.z-1,y:p.y,slot:0,weapons:[{id:'pistol',mag:10},null]})
 shoot(q)
 assert.equal(mission.deer.hp,100)
 shoot()
 assert.ok(mission.deer.dead)
 assert.equal(mission.run.phase,'take')
 assert.deepEqual(p.weapons,[null,null])
 approach(q)
 act('take',mission.run.deerId,q)
 assert.ok(!q.hunt)
 approach()
 act('skin')
 assert.ok(!p.hunt)
 act('take')
 wait(liftMs)
 assert.equal(mission.run.phase,'load')
 assert.equal(huntOffers(p).length,0)
 Object.assign(p,{x:car.x+1.6,y:0,z:car.z})
 act('load',m.cars[0].id)
 assert.ok(p.hunt)
 act('load',monteroId)
 wait()
 assert.equal(car.cargo.id,mission.run.deerId)
 assert.equal(mission.run.phase,'return')
 m.action(p,{type:'enter',id:car.id})
 assert.ok(mission.canTravel(p,'town'))
 assert.ok(!mission.canTravel(p,'vega'))
 move({...townReturn,y:0})
 assert.equal(mission.run.phase,'home')
 move(monteroPark)
 assert.equal(mission.run.phase,'outro')
 assert.ok(p.cinematic&&!p.huntUnlocked)
 wait(huntFilms.outro)
 assert.ok(p.huntUnlocked)
 assert.ok(!p.cinematic&&!p.vehicle&&!car.cargo&&!car.huntOwner&&!p.huntPermit&&!mission.owner)
 onlySecondTrip(m,p)
})

test('Doce puntas · muerte y desconexión liberan el ciervo, el Montero y la reserva de recogida',()=>{
 const {m,p,q,mission,car,wild,arrive,shoot,approach,act,wait}=scene()
 arrive()
 shoot()
 approach()
 act('take')
 wait()
 assert.ok(p.hunt)
 m.damage(p,q,'sniper',q.life,{amount:200})
 assert.ok(p.dead&&!p.hunt&&!p.huntUnlocked)
 assert.equal(p.retryMission.kind,'huntMission')
 assert.ok(!car.huntOwner&&!mission.owner&&!m.hunting.drops.size)
 wait(5100)
 assert.equal(mission.run.phase,'intro')
 assert.equal(mission.owner,p)
 m.disconnect(p)
 assert.ok(!mission.owner&&!car.huntOwner&&!p.huntPermit)
 assert.ok([...wild.animals.values()].every(a=>!a.locked))
})

test('Doce puntas · se entrega el ciervo con otro Montero sin mover el público ni tocar su carga',()=>{
 const {p,q,car,m,mission,arrive,shoot,approach,move,wait,act,skip}=scene()
 Object.assign(car,vegaEntry,{z:q.z,cargo:{id:99},extraCargo:[{id:100},{id:101}]})
 m.mount(q,car)
 const original={...car}
 assert.match(m.privateState(p).monteroNotice,/en uso · La Vega/)
 assert.ok(!m.privateState(p).huntBusy)
 arrive()
 const loan=mission.car
 assert.ok(m.cars.includes(loan)&&loan!==car&&loan.id!==monteroId)
 assert.equal(m.privateState(p).mission.carId,loan.id)
 assert.equal(monteroFishingNotice(loan.id,'lake'),monteroFishingNotice(car.id,'lake'))
 assert.equal(monteroFishingNotice(loan.id,'river'),monteroFishingNotice(car.id,'river'))
 shoot()
 approach()
 act('take')
 wait(liftMs)
 Object.assign(p,{x:loan.x+1.6,y:0,z:loan.z})
 act('load',monteroId)
 assert.ok(p.hunt)
 act('load',loan.id)
 wait()
 assert.equal(loan.cargo.id,mission.run.deerId)
 m.action(p,{type:'enter',id:loan.id})
 assert.ok(mission.canTravel(p,'town'))
 move({...townReturn,y:0})
 move(monteroPark)
 assert.equal(mission.run.phase,'outro')
 skip()
 assert.ok(p.huntUnlocked&&!p.vehicle&&!p.huntPermit&&!mission.owner)
 assert.ok(!m.cars.includes(loan)&&!loan.cargo&&!m.hunting.drops.size)
 assert.equal(q.vehicle,car)
 assert.deepEqual(car,original)
})

test('Ni un tiro más · iniciar junto al maletero lleno o con el coche ausente conserva el préstamo público',()=>{
 for(const away of [false,true]){
  const {m,p,q,car,mission,skip}=scene('poaching')
  if(away)Object.assign(car,vegaEntry,{returnAt:m.now+monteroReturnMs})
  else Object.assign(car,{cargo:{id:99},extraCargo:[{id:100},{id:101}]})
  const original={...car}
  m.action(p,{type:'poachingStart'})
  assert.equal(mission.run.kind,'poaching')
  skip()
  const loan=mission.car
  assert.notEqual(loan,car)
  assert.ok(m.privateState(q).huntBusy)
  assert.ok(!cargoVehicle([car],{...p,x:car.x,y:car.y,z:car.z},!away))
  m.mount(p,car)
  m.mount(q,loan)
  assert.ok(!p.vehicle&&!q.vehicle)
  Object.assign(p,m.safeDoor(loan,false))
  m.action(p,{type:'enter',id:loan.id})
  assert.equal(p.vehicle,loan)
  if(away)m.disconnect(p)
  else m.action(p,{type:'missionCancel'})
  assert.ok(!m.cars.includes(loan)&&!m.hunting.drops.size&&!p.vehicle&&!p.huntPermit&&p.huntUnlocked&&!p.poachingUnlocked)
  assert.deepEqual(car,original)
 }
})

test('Doce puntas · la baja deja el coche dos minutos sin maletero ni copiloto y el reintento recibe otro',()=>{
 for(const away of [false,true]){
  const {m,p,q,car,mission,skip,wait}=scene()
  if(away)Object.assign(car,vegaEntry,{returnAt:m.now+monteroReturnMs})
  m.action(p,{type:'huntStart'})
  skip()
  const used=mission.car
  m.mount(p,used)
  assert.ok(m.eliminate(p,null,'fall'))
  const expiry=m.now+120000
  assert.equal(used.expiresAt,expiry)
  const r=m.join({id:'c',name:'Cris'})
  Object.assign(r,m.safeDoor(used,false))
  m.action(r,{type:'enter',id:used.id})
  assert.equal(r.vehicle,used)
  wait(5100)
  const retry=mission.car
  assert.ok(retry&&retry!==used&&retry.id!==used.id&&retry.huntOwner===p.id)
  m.action(r,{type:'exit'})
  assert.ok(!cargoVehicle([used],r,false))
  m.mount(q,used)
  r.huntUnlocked=true
  m.mount(r,used)
  assert.ok(q.vehicle===used&&!r.vehicle)
  wait(expiry-m.now-1)
  assert.ok(m.cars.includes(used)&&q.vehicle===used)
  wait(1)
  assert.ok(!q.vehicle&&m.cars.includes(retry)&&m.cars.includes(car))
  assert.equal(m.cars.includes(used),!away)
  assert.ok(!m.missionCars.abandoned.size)
  m.disconnect(p)
  assert.deepEqual(m.cars.filter(c=>c.montero),[car])
 }
})

test('Doce puntas · el Montero se puede desatascar en las dos zonas sin adelantar el encargo',()=>{
 const {m,p,car,mission,skip,move,wait}=scene()
 m.action(p,{type:'huntStart'})
 skip()
 m.mount(p,car)
 wait()
 m.action(p,{type:'missionRecover'})
 assert.equal(car.recoveredAt,m.now)
 assert.equal(mission.run.phase,'travel')
 move({...vegaEntry,yaw:Math.PI})
 skip()
 wait(5100)
 const before={...car}
 m.action(p,{type:'missionRecover'})
 assert.equal(car.recoveredAt,m.now)
 assert.ok(Math.hypot(car.x-before.x,car.z-before.z)>=1)
 assert.equal(mission.run.phase,'drive')
 assert.equal(car.driver,p.id)
 assert.equal(car.x,p.x)
 assert.equal(car.z,p.z)
})

test('Doce puntas · el desvío solo admite el Montero, y la vuelta a Robledo exige llevar el ciervo',async()=>{
 const {outputFiles}=buildSync({
  entryPoints:[fileURLToPath(new URL('../server/vega.js',import.meta.url))],
  platform:'node',external:['mongodb'],format:'cjs',bundle:true,write:false
 })
 const glue={exports:{}}
 new Function('module','require',outputFiles[0].text)(glue,createRequire(import.meta.url))
 const {m,p,mission,skip,wait,move,shoot,approach,act}=scene()
 const users={createIndex(){},updateMany(){},updateOne(){},findOne:query=>query._id?{vegaPlots:[]}:null,find:()=>[]}
 await glue.exports.setupVega({collection:()=>users},m)
 async function travel(to){
  let reply
  await m.vega(p,{type:'travel',to},res=>{reply=res})
  return reply
 }
 m.montero.cargo={id:99}
 m.action(p,{type:'huntStart'})
 skip()
 const car=mission.car
 assert.notEqual(car,m.montero)
 const parking={x:car.x,y:car.y,z:car.z,yaw:car.yaw}
 Object.assign(p,vegaTurn)
 assert.ok((await travel('vega')).error)
 m.mount(p,car)
 move(vegaTurn)
 assert.ok((await travel('vega')).point)
 wait()
 assert.equal(mission.run.phase,'arrival')
 skip()
 assert.ok((await travel('town')).error)
 move(HUNT_STOP)
 m.action(p,{type:'exit'})
 wait()
 Object.assign(p,mission.run.shot)
 m.action(p,{type:'crouch'})
 for(let i=0;i<10;i++)wait()
 shoot()
 approach()
 act('take')
 wait(liftMs)
 Object.assign(p,{x:car.x+1.6,y:0,z:car.z})
 act('load',car.id)
 m.action(p,{type:'enter',id:car.id})
 move(vegaEntry)
 assert.ok((await travel('town')).point)
 wait()
 assert.equal(mission.run.phase,'home')
 assert.equal(car.cargo.id,mission.run.deerId)
 move(parking)
 assert.equal(mission.run.phase,'outro')
 skip()
 assert.ok(!m.cars.includes(car)&&p.huntUnlocked)
 assert.equal(m.montero.cargo.id,99)
})
