import {randomUUID} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {ObjectId} from 'mongodb'
import {RECONNECT_MS} from '../shared/catalog.js'
import {normalizeBike} from '../shared/vespino.js'
import {woodStock} from '../shared/woodStore.js'
import {boot} from './huntLots.js'
import {publicFleet,applyPublicFleet,abandonedCarMs,restoreCargo} from './parkedFleet.js'
import {personalFleet,applyPersonalFleet} from './personalFleet.js'
import {rescueTruck} from './woodTruck.js'

const key={_id:'publicFleet'}

// Un solo documento para la sala pública. Nunca se mezcla con la flota de
// un duelo ni se reconstruye un maletero a partir de datos del navegador.
export function setupFleet(db,m,retire){
 const settings=db.collection('serverSettings'),users=db.collection('users')
 const writer=randomUUID(),mine={...key,writer},away=new Map()
 let opening,active=false,closing=false,last,final,pending,next=0,dirty=false,clearAt

 // Al cambiar de modo o perder el transporte se retiran los vehículos
 // personales de la calle. Solo su dueño vuelve a ponerlos en el mapa.
 function suspend(p){
  if(!active||closing)return false
  const rows=personalFleet(m).filter(c=>c.owner===p.id)
  if(rows.length)away.set(p.id,rows)
  return true
 }
 function resume(p,user){
  const rows=away.get(p.id)
  if(!rows)return
  away.delete(p.id)
  const before=m.cars.length
  for(const row of rows){
   row.homePlots=p.homePlots??[p.homePlot]
   if(row.woodTruck)row.logs=p.wood.trailer??0
  }
  applyPersonalFleet(m,rows.filter(r=>!r.vespino||user.hasVespino),m.now)
  for(const car of m.cars.slice(before))m.emit('parked',m.carState(car))
 }
 function snapshot(){
  const at=Date.now(),personal=personalFleet(m,at)
  for(const rows of away.values())for(const row of rows)personal.push({...row,away:true})
  return {at,boot,public:publicFleet(m,at),personal}
 }
 async function restore(data){
  if(!data)return
  const now=Date.now(),rows=data.personal??[],cars=data.public??[]
  const ids=[...new Set(rows.map(r=>r.owner))].filter(id=>ObjectId.isValid(id)).map(id=>new ObjectId(id))
  const accounts=new Map()
  if(ids.length)for await(const u of users.find({_id:{$in:ids}},
   {projection:{vespino:1,bikeGarage:1,'wood.trailer':1,'boleaLots.plot':1}}))accounts.set(String(u._id),u)
  // Una transferencia interrumpida puede dejar en la copia anterior del
  // maletero la misma presa que acaba de guardarse en brazos.
  const animals=new Set()
  if(data.boot&&[...rows,...cars].some(c=>c.cargo)){
   for await(const u of users.find({'carried.stock.boot':data.boot},
    {projection:{'carried.stock.animal.id':1}}))animals.add(u.carried.stock.animal.id)
  }
  for(const row of [...rows,...cars]){
   if(row.cargo&&animals.size){
    const keep=[row.cargo,...(row.extraCargo??[])].filter(a=>!animals.has(a.id))
    row.cargo=keep.shift()
    row.extraCargo=keep
   }
   if(!row.vespino&&(row.lakeOwner||row.riverOwner))row.tripUntil??=data.at+abandonedCarMs
  }
  const visible=[]
  for(const r of rows){
   const u=accounts.get(r.owner)
   if(!u)continue
   if(r.woodTruck)r.logs=woodStock(u.wood).trailer??0
   else if(r.vespino&&u.vespino){
    const bike=normalizeBike(u.vespino,u.bikeGarage)
    r.vespino=bike.color
    r.bikeParts=bike.installed
   }else continue
   r.homePlots=u.boleaLots?.map(lot=>lot.plot)??[]
   if(!r.away)visible.push(r)
   else{
    // La moto puede seguir guardada al pasar al siguiente servidor.
    // Reservar un número de fauna también para esa pieza.
    if(r.cargo)restoreCargo(m,r,r)
    if(!away.has(r.owner))away.set(r.owner,[])
    away.get(r.owner).push(r)
   }
  }
  applyPersonalFleet(m,visible,now)
  if(visible.length)clearAt=now+RECONNECT_MS
  applyPublicFleet(m,cars,now)
  expireTrips(now)
 }
 function expireTrips(now){
  for(const c of m.cars)if(c.tripUntil<=now){
   if(c.lakeOwner)m.fishing.releaseParking(c,now)
   else if(c.riverOwner)m.river.releaseParking(c,now)
   delete c.tripUntil
  }
 }
 // Render puede empezar a atender con la nueva versión antes de cerrar
 // la anterior. La primera entrada autenticada pide la entrega. Una sala
 // que solo ha servido la portada o /health nunca reclama el aparcamiento.
 async function claim(){
  const prior=await settings.findOne(key,{projection:{writer:1}})
  if(prior?.writer&&prior.writer!==writer){
   const prev={...key,writer:prior.writer}
   await settings.updateOne(prev,{$set:{wanted:writer}})
   const until=Date.now()+2600
   while(Date.now()<until&&await settings.findOne(prev,{projection:{_id:1}}))await wait(100)
  }
  const data=await settings.findOneAndUpdate(key,{$set:{writer},$unset:{wanted:''}},
   {upsert:true,returnDocument:'before'})
  await restore(data)
  active=true
  return !!data
 }
 async function enter(){
  if(closing)throw Error('Reinicio en curso')
  if(active)return false
  opening??=claim().catch(err=>{opening=null;throw err})
  return opening
 }
 function checkpoint(){
  if(!active||closing)return
  // Si la base de datos tarda, conservar únicamente la petición más
  // reciente en lugar de acumular posiciones intermedias de la carretera.
  if(pending){dirty=true;return}
  const action=async()=>{
   const data=snapshot(),signature=JSON.stringify([data.public,data.personal])
   const projection={wanted:1,truckRescue:1}
   const status=signature===last?await settings.findOne(mine,{projection}):
    await settings.findOneAndUpdate(mine,{$set:data},{projection})
   if(closing)return
   if(!status){active=false;closing=true;retire();return}
   last=signature
   if(status.wanted){
    freeze()
    retire()
    await m.inventory.flush()
    await release()
   }else if(status.truckRescue){
    // La orden sobrevive a los guardados y al relevo entre instancias.
    // Retirarla en la misma escritura que guarda el resultado.
    rescueTruck(m,away,status.truckRescue)
    await settings.updateOne({...mine,truckRescue:status.truckRescue},
     {$set:snapshot(),$unset:{truckRescue:''}})
    last=undefined
   }
  }
  pending=action().catch(e=>console.error('No se pudo guardar el aparcamiento',e.name))
   .finally(()=>{
    pending=null
    if(dirty){dirty=false;checkpoint()}
   })
 }
 function tick(now){
  if(!active||closing||now<next)return
  next=now+1000
  expireTrips(now)
  // El dueño puede no volver tras la actualización. Despejar la calle
  // conservando su plaza y la carga para cuando vuelva a entrar.
  if(now>=clearAt){
   clearAt=undefined
   for(const row of personalFleet(m)){
    const index=m.cars.findIndex(c=>c.id===row.id)
    if(index<0||m.players.has(row.owner))continue
    if(!away.has(row.owner))away.set(row.owner,[])
    away.get(row.owner).push(row)
    m.cars.splice(index,1)
    m.emit('parked',{id:row.id,removed:true})
   }
  }
  checkpoint()
 }
 // Congelar ANTES de cerrar los sockets: al desconectar se liberan
 // asientos, se cierran viajes y se retira la moto con su caza.
 function freeze(){
  if(closing)return
  closing=true
  if(active)final=snapshot()
 }
 async function release(){
  if(!active)return
  for(let n=0;n<3;n++)try{
   await settings.updateOne(mine,{$set:{...final,writer:null},$unset:{wanted:''}})
   break
  }catch(e){
   if(n===2)console.error('No se pudo confirmar la última posición de los vehículos',e.name)
  }
  active=false
 }
 async function flush(){
  await opening
  await pending
  await release()
 }
 return {enter,suspend,resume,tick,checkpoint,freeze,flush}
}
