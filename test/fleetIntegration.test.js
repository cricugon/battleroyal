import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {vegaBikeParks} from '../shared/bikeParks.js'
import {vegaEntry} from '../shared/vega.js'
import {huntValue} from '../shared/wildlife.js'
import {woodBuyer} from '../shared/woodBuyer.js'
import {truckFor,trailerPoint} from '../shared/woodTruck.js'
import {GATE} from '../shared/fishing.js'
import {RIVER_GATE,RIVER_PARK} from '../shared/river.js'
import {navaHeight,navaPlots} from '../shared/nava.js'
import {RECONNECT_MS} from '../shared/catalog.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:45000}

function setup(t){
 const database='fleet_'+randomUUID().replaceAll('-',''),client=new MongoClient(uri)
 const db=client.db(database),users=db.collection('users'),running=new Set(),sockets=[]
 t.after(async()=>{
  try{
   for(const service of running)await service.close()
   for(const socket of sockets)socket.disconnect()
   await db.dropDatabase()
  }finally{await client.close()}
 })
 async function boot(){
  // Un módulo por arranque, igual que al reiniciar el contador de fauna.
  const {createService}=await import('../dist/service.mjs?'+randomUUID())
  const service=await createService({uri,database})
  running.add(service)
  service.server.listen(0,'127.0.0.1')
  await once(service.server,'listening')
  const url='http://127.0.0.1:'+service.server.address().port
  return {
   match:service.match,
   async stop(){
    // Cerrar el servidor mientras los jugadores siguen dentro.
    await service.close()
    running.delete(service)
   },
   async register(name,stock){
    const res=await fetch(url+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({name,password:randomUUID()})})
    assert.equal(res.status,201)
    const {user:{id}}=await res.json(),key={_id:new ObjectId(id)}
    if(stock)await users.updateOne(key,{$set:stock})
    return {id,key,Cookie:res.headers.get('set-cookie').split(';')[0]}
   },
   async join({id,Cookie}){
    const socket=io(url,{extraHeaders:{Cookie},auth:{mode:'public'},autoConnect:false,
     transports:['websocket'],reconnection:false})
    sockets.push(socket)
    const event=once(socket,'welcome',{signal:AbortSignal.timeout(9000)})
    socket.connect()
    const [welcome]=await event
    return {welcome,p:service.match.players.get(id),socket,vega:q=>socket.timeout(4000).emitWithAck('vega',q)}
   }
  }
 }
 return {boot,users,settings:db.collection('serverSettings')}
}

const road=d=>({...vegaEntry,z:vegaEntry.z-d})
const pose=({x,y,z,yaw})=>({x,y,z,yaw})
function animal(match,species,points){
 const a={id:match.hunting.wild.nextId(),dead:true,species,points,size:1,damage:0}
 return {...a,value:huntValue(a)}
}

test('El rescate sobrevive al relevo, conserva el remolque y no se repite si el coche se mueve',integration,async t=>{
 const {boot,users,settings}=setup(t),old=await boot()
 const owner=await old.register('Fresno',{wood:{trailer:704,rev:4}})
 await old.join(owner)
 const from={x:4038.2,z:-4302.4},to={x:4028,z:-4301}
 Object.assign(truckFor(old.match.cars,owner.id),from,{yaw:-.92,trailerYaw:-1.89})
 await old.stop()
 const key={_id:'publicFleet'},truckRescue={owner:owner.id,from,to,at:Date.now()}
 const order=()=>settings.updateOne(key,{$set:{truckRescue}})
 async function result(){
  for(let n=0;n<100;n++){
   const data=await settings.findOne(key)
   if(!data.truckRescue)return truckFor(data.personal,owner.id)
   await wait(50)
  }
  assert.fail('La orden sigue pendiente')
 }
 await order()
 const next=await boot()
 await next.join(owner)
 const car=truckFor(next.match.cars,owner.id)
 const saved=await result()
 assert.equal(saved.logs,704)
 assert.deepEqual(pose(saved),pose(car))
 assert.deepEqual({x:car.x,z:car.z},to)
 assert.equal(car.yaw,0)
 assert.equal(car.trailerYaw,0)
 assert.equal(car.logs,704)
 Object.assign(car,road(210))
 await order()
 assert.deepEqual(pose(await result()),road(210))
 assert.deepEqual(pose(car),road(210))
 assert.equal((await users.findOne(owner.key)).wood.trailer,704)
})

test('El botón del conductor guarda el 4×4 con la carga completa incluso al reiniciar acto seguido',integration,async t=>{
 const {boot,users}=setup(t),old=await boot()
 const owner=await old.register('Avellano',{wood:{trailer:750,rev:4}})
 const {p,socket}=await old.join(owner),m=old.match
 const truck=truckFor(m.cars,p.id)
 Object.assign(truck,{x:4038.2,z:-4302.4,y:9.26,yaw:-.92,trailerYaw:-1.89})
 m.mount(p,truck)
 const changed=once(socket,'parked',{signal:AbortSignal.timeout(5000)})
 socket.emit('action',{type:'resetWoodTruck'})
 const [moved]=await changed
 assert.equal(moved.id,truck.id)
 assert.notEqual(moved.x,4038.2)
 assert.equal(moved.logs,750)
 assert.equal(moved.yaw,moved.trailerYaw)
 await old.stop()
 const next=await boot(),back=await next.join(owner)
 const saved=truckFor(back.welcome.cars,owner.id)
 assert.deepEqual(pose(saved),pose(moved))
 assert.equal(saved.recoveredAt,moved.recoveredAt)
 assert.equal(saved.logs,750)
 assert.equal((await users.findOne(owner.key)).wood.trailer,750)
 assert.ok(Math.hypot(back.p.x-saved.x,back.p.z-saved.z)<5)
})

test('Reinicio · guarda la moto, la caza, el enganche y la carga que solo se puede cobrar una vez',integration,async t=>{
 const {boot,users}=setup(t),old=await boot()
 const owner=await old.register('Encina',{vespino:'red','missions.hunt.runs':1,
  wood:{logs:10,rev:3,trailer:740,bench:true}})
 const {p,vega}=await old.join(owner),m=old.match
 Object.assign(p,vegaBikeParks[0].spaces[0])
 const pickup=await vega({type:'bike'})
 assert.equal(pickup.vespino,'red',pickup.error)
 const bike=p.vehicle
 m.park(p)
 Object.assign(bike,road(82),{cargo:animal(m,'boar',3)})
 const truck=truckFor(m.cars,p.id)
 Object.assign(truck,road(115),{trailerYaw:.22,trailerY:0})
 const at=trailerPoint(truck)
 Object.assign(p,at,{x:at.x+1.6})
 const load=await vega({type:'woodSale',op:'load',rev:3})
 assert.equal(load.count,10,load.error)
 assert.equal(truck.logs,750)
 const car=m.cars[0],deadline=Date.now()+60000,huntDeadline=Date.now()+780000
 Object.assign(car,road(153),{returnAt:deadline,integrity:77})
 Object.assign(m.montero,road(199),{returnAt:huntDeadline,cargo:animal(m,'deer',5),
  extraCargo:[animal(m,'boar',4),animal(m,'deer',7)]})
 Object.assign(p,road(109))
 await old.stop()

 const next=await boot(),back=await next.join(owner)
 const {cars,me}=back.welcome
 assert.deepEqual(pose(me),road(109))
 assert.equal(me.wood.trailer,750)
 assert.equal(me.wood.logs,0)
 assert.equal(new Set(cars.map(c=>c.id)).size,cars.length)
 const trailers=cars.filter(c=>c.woodTruck&&c.owner===p.id),bikes=cars.filter(c=>c.vespino&&c.owner===p.id)
 assert.equal(trailers.length,1)
 assert.equal(bikes.length,1)
 assert.deepEqual(pose(trailers[0]),road(115))
 assert.equal(trailers[0].trailerYaw,.22)
 assert.equal(trailers[0].logs,750)
 assert.deepEqual(pose(bikes[0]),road(82))
 assert.equal(bikes[0].cargo.points,3)
 const montero=next.match.montero,sedan=next.match.cars.find(c=>c.id===car.id)
 assert.deepEqual(pose(sedan),road(153))
 assert.equal(sedan.integrity,77)
 assert.equal(sedan.returnAt,deadline)
 assert.deepEqual(pose(montero),road(199))
 assert.equal(montero.returnAt,huntDeadline)
 assert.ok(montero.huntOwner==null&&montero.driver==null&&montero.copilot==null)
 const pieces=[montero.cargo,...montero.extraCargo,bikes[0].cargo]
 assert.deepEqual(pieces.map(a=>[a.species,a.points]),[['deer',5],['boar',4],['deer',7],['boar',3]])
 assert.equal(new Set(pieces.map(a=>a.id)).size,4)
 assert.ok(pieces.every(a=>a.value.whole>0&&!next.match.hunting.wild.animals.has(a.id)))
 await next.match.publicCoins.flush()
 const before=back.p.wallet
 Object.assign(truckFor(next.match.cars,p.id),{x:woodBuyer.x+5,z:woodBuyer.z+4})
 Object.assign(back.p,woodBuyer)
 const sell={type:'woodSale',op:'sellTrailer',rev:me.wood.rev}
 const result=await back.vega(sell)
 assert.equal(result.count,750)
 assert.equal(result.amount,1500,result.error)
 next.match.action(back.p,{type:'missionSkip'})
 assert.ok((await back.vega(sell)).error)
 const saved=await users.findOne(owner.key)
 assert.equal(saved.coins,before+1500)
 assert.equal(saved.wood.trailer,0)
 assert.equal(saved.walletPending.filter(l=>l.label.includes('remolque')).length,1)
})

test('Reinicio · el servicio que arranca antes del cierre recibe el último aparcamiento sin conductor fantasma',integration,async t=>{
 const {boot}=setup(t),old=await boot()
 const owner=await old.register('Carrasca')
 const {p}=await old.join(owner),car=old.match.cars[0]
 const next=await boot()
 // El servicio nuevo ya está escuchando, pero aún no ha recibido jugadores.
 Object.assign(car,road(224))
 old.match.mount(p,car)
 assert.equal(car.driver,p.id)
 const start=Date.now()
 await old.stop()
 const end=Date.now()
 const {welcome}=await next.join(owner)
 const parked=next.match.cars.find(c=>c.id===car.id)
 assert.deepEqual(pose(parked),road(224))
 assert.equal(parked.driver,null)
 assert.ok(parked.returnAt>=start+119000&&parked.returnAt<=end+120000)
 assert.equal(welcome.cars.filter(c=>c.id===car.id).length,1)
 assert.ok(Math.hypot(welcome.me.x-parked.x,welcome.me.z-parked.z)<5)
})

test('Relevo · el primer jugador llega antes del apagado y una escritura tardía no deshace su viaje',integration,async t=>{
 const {boot}=setup(t),old=await boot()
 const owner=await old.register('Carrizo')
 const {p}=await old.join(owner),car=old.match.cars[1]
 const next=await boot()
 Object.assign(car,road(112))
 old.match.mount(p,car)
 p.bag.bait=13
 const back=await next.join(owner)
 assert.equal(back.p.bag.bait,13)
 assert.ok(Math.hypot(back.p.x-car.x,back.p.z-car.z)<5)
 const again=next.match.cars[1]
 assert.deepEqual(pose(again),road(112))
 Object.assign(again,road(136))
 await next.stop()
 await old.stop()
 const last=await boot()
 await last.join(owner)
 assert.deepEqual(pose(last.match.cars[1]),road(136))
})

test('Reinicio · los visitantes de la laguna y del río conservan su propio vehículo en destino',integration,async t=>{
 const {boot}=setup(t),old=await boot()
 const flags={'missions.fishing.runs':1,'missions.crayfish.runs':1}
 const ana=await old.register('Amapola',flags),bob=await old.register('Junco',flags)
 const {p:a}=await old.join(ana),{p:b}=await old.join(bob)
 const m=old.match,[lake,river]=m.cars
 Object.assign(lake,GATE)
 m.mount(a,lake)
 m.action(a,{type:'lakeTravel'})
 assert.equal(a.lakeTrip.car,lake)
 Object.assign(river,RIVER_GATE)
 m.mount(b,river)
 m.river.start(b)
 assert.equal(b.riverTrip.carId,river.id)
 Object.assign(river,RIVER_PARK)
 m.seat(b,river)
 m.park(b,true)
 const first=pose(lake),second=pose(river)
 await old.stop()
 const next=await boot(),visitor=(await next.join(bob)).p,angler=(await next.join(ana)).p
 assert.equal(angler.lakeTrip.car,next.match.cars[0])
 assert.equal(visitor.riverTrip.carId,river.id)
 assert.deepEqual(pose(next.match.cars[0]),first)
 assert.deepEqual(pose(next.match.cars[1]),second)
 next.match.mount(visitor,next.match.cars[1])
 assert.equal(visitor.vehicle.id,river.id)
 next.match.fishing.depart(angler)
 assert.equal(angler.vehicle.id,lake.id)
})

test('Reinicio · reanudar la misma labor devuelve el tractor a su surco con los tramos trabajados',integration,async t=>{
 const {boot}=setup(t),old=await boot(),plot=navaPlots[0]
 const owner=await old.register('Surco',{'missions.nava.runs':1,navaOwned:[plot.id],navaFields:{[plot.id]:{rev:5}}})
 const {p}=await old.join(owner)
 const plan={action:'plow',field:{model:'sierra'}}
 const start=(m,p)=>m.fieldWork.start(p,plot,plan,5,m.now,()=>{})
 assert.equal(start(old.match,p),undefined)
 const {car,grid}=p.farmWork
 Object.assign(car,{x:grid.x,z:grid.z,y:navaHeight(grid.x,grid.z),speed:1})
 old.match.seat(p,car)
 old.match.fieldWork.step(p)
 assert.equal(p.farmWork.done,1)
 const place=pose(car)
 await old.stop()
 const next=await boot(),back=(await next.join(owner)).p
 assert.equal(start(next.match,back),undefined)
 assert.equal(back.farmWork.done,1)
 assert.equal(back.farmWork.marks[0],1)
 assert.deepEqual(pose(back.vehicle),place)
})

test('Reinicio · guarda los vehículos de un dueño ausente sin bloquear la carretera ni recrear la leña vendida',integration,async t=>{
 const {boot,users}=setup(t),old=await boot()
 const owner=await old.register('Arce',{vespino:'red',wood:{rev:5,trailer:750}})
 const visitor=await old.register('Olivo')
 const {p,vega}=await old.join(owner)
 Object.assign(p,vegaBikeParks[0].spaces[0])
 assert.equal((await vega({type:'bike'})).vespino,'red')
 const bike=p.vehicle,truck=truckFor(old.match.cars,p.id)
 old.match.park(p)
 Object.assign(bike,road(301),{cargo:animal(old.match,'boar',5)})
 Object.assign(truck,road(320))
 await old.stop()
 // Una venta quedó confirmada en la cuenta después de la última
 // instantánea de posiciones. En el siguiente proceso manda el recibo.
 await users.updateOne(owner.key,{$set:{wood:{rev:6,trailer:0}}})
 const next=await boot()
 await next.join(visitor)
 const m=next.match
 assert.equal(truckFor(m.cars,p.id).logs,0)
 m.fleet.tick(Date.now()+RECONNECT_MS+1000)
 assert.equal(m.cars.filter(c=>c.owner===p.id).length,0)
 await next.stop()
 const third=await boot(),back=await third.join(owner)
 const cars=back.welcome.cars.filter(c=>c.owner===p.id)
 assert.equal(cars.length,2)
 const motor=cars.find(c=>c.vespino)
 assert.deepEqual(pose(motor),road(301))
 assert.equal(motor.cargo.points,5)
 assert.deepEqual(pose(truckFor(cars,p.id)),road(320))
 assert.equal(truckFor(cars,p.id).logs,0)
})
