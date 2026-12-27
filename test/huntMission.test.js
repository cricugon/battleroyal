import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {Match} from '../dist/match.mjs'
import {huntHouse,monteroPark,monteroId,monteroReturnMs} from '../shared/montero.js'
import {HUNT_STOP,HUNT_DEER,huntFilms} from '../shared/huntTutorial.js'
import {vegaEntry,vegaNormal,vegaHeight} from '../shared/vega.js'
import {townReturn,vegaTurn} from '../shared/vegaTravel.js'
import {eyeHeight} from '../shared/stance.js'
import {liftMs,huntOffers} from '../shared/hunting.js'

function scene(){
 const m=new Match({now:100000,crowd:false})
 const p=m.join({id:'a'.repeat(24),name:'Ana',huntEligible:true})
 const q=m.join({id:'b',name:'Bea',huntEligible:true,huntUnlocked:true},'mobile')
 const mission=m.huntMission,car=m.montero,wild=m.hunting.wild
 Object.assign(p,huntHouse,{weapons:[null,null],shieldUntil:0})
 Object.assign(q,vegaEntry,{shieldUntil:0,z:-4080})
 const wait=(ms=25)=>m.step(.025,m.now+ms)
 const act=(action,id=mission.run.deerId,player=p)=>m.action(player,{type:'hunt',action,id})
 function move(point){
  Object.assign(car,point,{speed:0,steer:0})
  m.seat(p,car)
  wait()
 }
 function skip(){
  m.action(p,{type:'missionSkip'})
  wait()
 }
 function arrive(){
  m.action(p,{type:'huntStart'})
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
  assert.equal(mission.deer.points,6)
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
  // Centro de la cabeza del venado sobre el plano inclinado de la senda.
  const a=mission.deer,n=vegaNormal(a.x,a.z)
  const u=Math.sin(a.yaw)*.84*a.size,v=Math.cos(a.yaw)*.84*a.size,h=1.47*a.size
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

test('Doce puntas · solo el servidor abre el encargo y conserva la licencia anterior',()=>{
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
 assert.ok(m.privateState(p).huntEligible&&!m.publicState(p).huntEligible)
 start()
 assert.equal(m.huntMission.owner,p)
 const duel=new Match({now:100000,crowd:false,duel:true})
 const q=duel.join({...user,huntEligible:true},'mobile','red')
 Object.assign(q,huntHouse)
 duel.action(q,{type:'huntStart'})
 assert.ok(!duel.privateState(q).huntEligible&&!q.huntPermit)
})

test('Doce puntas · reserva compartida, límite de dos vivos y retorno de la fauna al cancelar',()=>{
 const {m,p,q,mission,arrive,wild,car,wait}=scene()
 wild.tick(m.now,.025,[q])
 wait(100001)
 const previous=[...wild.animals.keys()].sort()
 assert.equal(previous.length,2)
 arrive()
 assert.equal(wild.animals.size,2)
 assert.equal(mission.deer.locked,true)
 assert.equal(car.driver,null)
 Object.assign(q,{x:car.x+1.6,z:car.z})
 m.action(q,{type:'enter',id:car.id})
 assert.ok(!q.vehicle)
 Object.assign(q,huntHouse)
 m.action(q,{type:'huntStart'})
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

test('Doce puntas · el Montero sigue prestado hasta su devolución y no se pierde la carga al reiniciar',()=>{
 const {p,q,car,m,mission}=scene()
 Object.assign(car,vegaEntry,{returnAt:m.now+monteroReturnMs})
 m.action(p,{type:'huntStart'})
 assert.ok(!mission.owner)
 assert.equal(car.x,vegaEntry.x)
 Object.assign(car,monteroPark,{driver:q.id})
 m.action(p,{type:'huntStart'})
 assert.ok(!mission.owner)
 Object.assign(car,{driver:null,cargo:{id:99},extraCargo:[{id:100},{id:101}]})
 p.huntUnlocked=true
 m.action(p,{type:'huntStart'})
 assert.ok(mission.owner===p&&!car.cargo&&!car.extraCargo)
 assert.deepEqual([...m.hunting.drops.keys()],[99,100,101])
 mission.release(p)
 assert.equal(p.huntUnlocked,true)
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
 const {m,p,car,mission,skip,wait,move,shoot,approach,act}=scene()
 const users={createIndex(){},updateMany(){},findOne:query=>query._id?{vegaPlots:[]}:null,find:()=>[]}
 await glue.exports.setupVega({collection:()=>users},m)
 async function travel(to){
  let reply
  await m.vega(p,{type:'travel',to},res=>{reply=res})
  return reply
 }
 m.action(p,{type:'huntStart'})
 skip()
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
})
