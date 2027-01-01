import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {inNava} from '../shared/nava.js'
import {setupSecano} from './navaCrops.js'
import {setupBikeShop} from './bikeShop.js'
import {setupFarms} from './farms.js'
import {setupBoleaMarket} from './boleaMarket.js'
import {homeStore} from './homes.js'
import {clearPrivateGarage} from './personalFleet.js'
import {setupNavaMarket} from './navaMarket.js'
import {setupRents} from './rents.js'
import {atCubilloExit} from '../shared/cubillo.js'
import {highwayPoint,roadSpaces} from '../shared/n322.js'
import {inVega,plotAt} from '../shared/vega.js'
import {furniture} from '../shared/furniture.js'
import {lynxBaitRecipe} from '../shared/lynxBait.js'
import {ground} from '../world.js'
import {recoverySpace,missionVehicle} from '../shared/driving.js'
import {setupWoodStore} from './woodStore.js'
import {woodTrade,syncCargo} from './woodSale.js'
import {setupHenYard} from './henYard.js'
import {setupPoplars} from './poplarBank.js'
import {still} from '../shared/motion.js'
import {blessingMessage} from '../shared/blessing.js'
import {travelPoint,atTurn} from '../shared/vegaTravel.js'
import {bikeParkAt} from '../shared/bikeParks.js'
import {isAtNotice} from '../shared/townHall.js'
import {placeAtTable} from './barTable.js'
import {canMove,floorY} from '../shared/physics.js'

const invalid={error:'No puedes hacer eso aquí.'}
const failure={error:'No se pudo confirmar. Vuelve a consultar la huerta.'}

const full={error:'No hay una salida libre. Inténtalo en un momento.'}
function placeVehicle(match,p,car,spaces){
 const actors=match.occupants().filter(a=>a!==p)
 for(const {x,z,yaw} of spaces){
  const at={x,y:ground(x,z),z,yaw,speed:0,steer:0,...(car.woodTruck&&{trailerYaw:yaw})}
  if(!recoverySpace({...car,...at},match.cars,actors))continue
  Object.assign(car,at)
  return true
 }
 return false
}
function collect(match,p,data){
 if(!data.vespino)return {error:'El Ayuntamiento regala un Vespino al comprar tu primera huerta.'}
 if(match.blessed(p))return {error:blessingMessage(match.blessings.get(p.id)-match.now)}
 const park=bikeParkAt(p)
 if(!park||p.vehicle||p.jump||p.vault||p.smoke||p.deck!=null||p.fishing||match.carrying(p))return invalid
 // Estos encargos reservan otro vehículo incluso al bajar en la Vega o en la Nava.
 if(p.navaRun||p.woodRun||p.huntPermit||p.riverTrip||p.lakeTrip||match.sphinx?.owner===p)return invalid
 const bike=match.cars.find(c=>c.vespino&&c.owner===p.id)
 if(bike?.driver!=null)return invalid
 const car=bike??{id:'vespino-'+p.id,car:true,seed:0,vespino:data.vespino,owner:p.id,
  driver:null,integrity:100,destroyed:false,revive:0}
 if(!placeVehicle(match,p,car,park.spaces))return full
 car.vespino=data.vespino
 car.bikeParts=data.bikeParts
 p.hasVespino=true
 if(!bike)match.cars.push(car)
 match.mount(p,car)
 match.emit('parked',match.carState(car))
 return {vespino:car.vespino}
}
export function moveTraveller(match,p,dest){
 if(p.vehicle){
  const car=p.vehicle
  if(car.driver!==p.id||car.destroyed||missionVehicle(car)&&!car.woodTrip&&!(car.tractor&&car===p.navaCar)||(car.vespino||car.woodTruck)&&car.owner!==p.id)return invalid
  if(!placeVehicle(match,p,car,roadSpaces(dest)))return full
  match.seat(p,car)
  p.input=still()
  if(car.woodTruck)match.wood?.truckTrip?.(p,car)
  match.emit('parked',match.carState(car))
  return {point:{x:p.x,y:p.y,z:p.z,yaw:p.yaw}}
 }
 for(let r=0;r<=5;r++)for(let a=0;a<8;a++){
  const x=dest.x+r*Math.sin(a*Math.PI/4),z=dest.z+r*Math.cos(a*Math.PI/4)
  const point={x,z,yaw:dest.yaw,deck:null,vault:null,tunnel:false,pitch:0}
  if(!canMove(point,x,z)||match.carAt(x,z))continue
  point.y=floorY(point)
  placeAtTable(p,point)
  return {point}
 }
 return full
}

export async function setupVega(db,match,refreshWallet){
 const users=db.collection('users'),rents=setupRents(users,match,refreshWallet)
 await rents.sweep()
 const fields=await setupSecano(users,match,Date.now,refreshWallet)
 const bikes=setupBikeShop(users,match)
 async function visitVega(player){
  if(player.vegaVisited)return
  await users.updateOne({_id:new ObjectId(player.id)},{$set:{vegaVisited:true}})
  player.vegaVisited=true
 }
 const lots=await setupBoleaMarket(db.collection('users'),sale=>match.emit('boleaMarket',sale),
  ({buyer,seller,plot,price})=>{
   if(seller)refreshWallet?.(seller)
   refreshWallet?.(buyer)
   const previous=match.players.get(seller)
   const current=match.players.get(buyer)
   if(current){current.homePlot=plot;current.homePlots=[plot]}
   if(previous){
    previous.homePlots=previous.homePlots?.filter(id=>id!==plot)??[]
    if(previous.homePlot===plot){previous.homePlot=previous.homePlots[0]??null;previous.homeFloor=0}
   }
   if(seller){
    match.visits.step()
    for(const car of match.cars)if(car.owner===seller&&car.driver==null&&clearPrivateGarage(match,car,null,plot)){
     match.emit('parked',match.carState(car))
    }
   }
   if(previous)match.notice(previous,'Has vendido el solar '+plot+' por '+price+(price===1?' moneda':' monedas'))
  })
 match.boleaOwners=lots.owners
 match.boleaListings=lots.listings
 match.homes=lots.homes
 const house=homeStore(users,match,syncCargo,(p,at)=>{
  placeAtTable(p,{...at,y:ground(at.x,at.z),pitch:-.09,homeChange:match.now})
 })
 const secano=await setupNavaMarket(users,change=>match.emit('navaMarket',change),
  ({buyer,seller,plot,price,owner,field})=>{
   const current=match.players.get(buyer),previous=seller&&match.players.get(seller)
   if(previous){
    previous.navaOwned=previous.navaOwned?.filter(key=>key!==plot)??[]
    match.notice(previous,'Has vendido la parcela '+plot+' por '+price+(price===1?' moneda':' monedas'))
   }
   if(current)current.navaOwned=[...new Set([...(current.navaOwned??[]),plot])]
   if(seller)refreshWallet?.(seller)
   refreshWallet?.(buyer)
   match.navaChanged?.(plot,owner,field)
  })
 const owners=match.hunting?.plotOwners
 const woodStore=setupWoodStore(db,match.counter,match)
 if(match.wood)match.wood.bank=await setupPoplars(db,match)
 const gardens=await setupFarms(db,Date.now,owners,({buyer,seller,plot,price,owner})=>{
  // La protección de la parcela cambia incluso si quien la vende sigue
  // dentro de la huerta, con las herramientas en la mano.
  const previous=match.players.get(seller),current=match.players.get(buyer)
  if(previous){
   previous.vegaOwned=previous.vegaOwned?.filter(key=>key!==plot)
   refreshWallet?.(seller)
   match.notice(previous,'Has vendido '+plot+' por '+price+(price===1?' moneda':' monedas'))
  }
  if(current){
   current.vegaOwned=[...new Set([...(current.vegaOwned??[]),plot])]
   current.hasVespino=true
   current.vegaVisited=true
   refreshWallet?.(buyer)
  }
  match.emit('plotMarket',{plot,owner})
 })
 const yard=await setupHenYard(db,match)
 match.vega=async(p,q,reply)=>{
  if(!q||!p?.connected||p.bot||p.dead||p.trading||p.team||match.duel||p.cinematic)return reply(invalid)
  if(q.type==='pigYard'){
   try{return reply(await match.pigs.yard(p))}
   catch{return reply({error:'No se han podido consultar los corrales.'})}
  }
  if(q.type==='navaTerrain'&&inNava(p.x,p.z))return reply({fields:fields.state,now:Date.now()})
  if(p.copilot&&q.type==='travel')return reply({error:'Solo puede viajar quien conduce el Montero.'})
  if(q.type==='travel'&&(p.farmWork||p.farmPass))return reply({error:'Termina la labor antes de viajar.'})
  if(p.vehicle&&!['travel','near','list'].includes(q.type))return reply(invalid)
  const id=p.id,local=inVega(p.x,p.z)
  if(q.type==='near'&&local){
   try{
    await yard.refresh()
    return reply(await gardens.nearby(p.z,q.known))
   }
   catch{return reply(failure)}
  }
  if(p.hunt?.mode==='skin'||p.hunt&&q.type==='field')return reply(invalid)
  if(p.vegaBusy)return reply({error:'Espera a que termine tu solicitud.'})
  p.vegaBusy=true
  try{
   if(p.swing)return reply(invalid)
   if(q.type==='door')return reply(match.visits.request(p,q))
   if(q.type==='house')return reply(await house(p,q))
   if(q.type==='bikeShop')return reply(await bikes.shop(p,q))
   if(q.type==='woodSale')return reply(await woodTrade(users,match,p,q))
   if(q.type==='pigTrade')return reply(await match.pigs.trade(p,q))
   if(q.type==='hens')return reply(await yard.request(p,q))
   if(q.type==='navaShop')return reply(await fields.shop(p,q))
   if(q.type==='navaField')return reply(await fields.work(p,q))
   if(q.type==='wood'){
    if(match.wood?.busy.has(id)||p.hunt||match.missionFor(p)&&p.woodRun?.phase!=='craft')return reply(invalid)
    const lesson=p.woodRun
    const result=await woodStore.request(p,q)
    if(result.farm)yard.arrange(result.plot,result.farm)
    if(result.kind==='aviary')yard.display(result)
    if(result.crafted){
     if(q.useStock)syncCargo(match,id,result.wood)
     if(!lesson){
      if(result.crafted===lynxBaitRecipe.id)match.publicCoins?.work?.(p,'craftBait')
      else match.publicCoins?.work?.(p,'craft',furniture[result.crafted].cost)
     }
     match.wood?.crafted(p,result.crafted)
    }
    return reply(result)
   }
   if(q.type==='field'&&local&&plotAt(p.x,p.z)?.id===q.plot){
    if(q.action&&(p.jump||p.vault||p.smoke||p.deck!=null))return reply(invalid)
    const result=await gardens.field(id,q,p)
    if(q.action&&!result.error){
     p.farmGesture={action:q.action==='uproot'?'harvest':q.action,started:match.now}
     // La tierra se puede labrar, cavar y tapar en bucle. Solo cuentan
     // las labores confirmadas que gastan semilla o avanzan el cultivo.
     if(['sow','water','harvest'].includes(q.action))match.publicCoins?.work?.(p,q.action)
    }
    return reply(result)
   }
   if(q.type==='bike'||q.type==='travel'){
    const bike=q.type==='bike',car=p.vehicle
    const highway=!bike&&highwayPoint(p,q.to)
    if(bike?!bikeParkAt(p):!highway&&!local&&!inNava(p.x,p.z)&&!atTurn(p)&&!atCubilloExit(p))return reply(invalid)
    const rider=car?.copilot!=null?match.players.get(car.copilot):null
    const canTravel=()=>(!match.missionFor(p)||match.huntMission?.canTravel(p,q.to)||match.nava?.canTravel(p,q.to)||match.wood?.canTravel(p,q.to))&&(!rider||!match.missionFor(rider))
    if(!bike&&!canTravel())return reply({error:'Sigue las indicaciones del encargo antes de viajar.'})
    // Los dos extremos de la nacional no requieren consultar las huertas.
    if(highway)return reply(moveTraveller(match,p,highway))
    // Al llegar, cada ocupante conserva sus propias huertas y su protección.
    // El copiloto recibe sus datos por el estado privado, no por el GPS del conductor.
    const [result,guest]=await Promise.all([bike?bikes.pickup(id):gardens.catalogue(id),rider&&(q.to==='vega'||q.to==='vegaEnd')?gardens.catalogue(rider.id):null])
    if(match.players.get(id)!==p||!p.connected||p.dead||p.trading||p.cinematic||p.vehicle!==car)return reply(invalid)
    if(bike)return reply(collect(match,p,result))
    if((car?.copilot??null)!==(rider?.id??null)||rider&&rider.vehicle!==car)return reply(invalid)
    if((q.to==='nava'||q.to==='navaEnd')&&rider&&!rider.navaUnlocked)return reply({error:'Tu acompañante tiene que terminar «Por el surco».'})
    const dest=travelPoint(p,q.to,result.owned.concat(p.vegaRented??[]))
    if(!dest||!canTravel())return reply(invalid)
    const moved=moveTraveller(match,p,dest)
    if(moved.error)return reply(moved)
    // Durante la consulta del viaje se pudo vender otra huerta.
    p.vegaOwned=result.owned.filter(key=>!owners?.has(key)||owners.get(key)===p.id)
    if(guest)rider.vegaOwned=guest.owned.filter(key=>!owners?.has(key)||owners.get(key)===rider.id)
    if(inVega(p.x,p.z))await Promise.all([visitVega(p),rider&&visitVega(rider)])
    if(p.navaRun)match.nava.step(p)
    return reply({...result,...moved})
   }
   if(q.type==='rent'&&isAtNotice(p)&&typeof q.plot==='string'){
    const nava=q.plot.startsWith('N')
    if(nava&&!p.navaUnlocked)return reply({error:'Completa el encargo de Jules para acceder a La Nava.'})
    const error=await rents.request(id,q)
    const board=await (nava?secano:gardens).catalogue(id)
    if(error)board.error=error
    return reply(await rents.catalogue(id,nava?'nava':'vega',board))
   }
   if(['navaLots','buyNava','listNava'].includes(q.type)&&isAtNotice(p)){
    if(!p.navaUnlocked)return reply({error:'Completa el encargo de Jules para acceder a La Nava.'})
    if(q.type==='listNava')return reply(await rents.catalogue(id,'nava',await secano.listSale(id,q)))
    const token=randomUUID()
    const result=await match.publicCoins.board([id],async()=>{
     const receipt=q.type==='buyNava'?await secano.buy(id,q,token):await secano.catalogue(id)
     return {coins:{[id]:receipt.coins},receipt}
    })
    return reply(await rents.catalogue(id,'nava',result.receipt))
   }
   if(q.type==='listLot'&&isAtNotice(p))return reply(await lots.listSale(id,q))
   if((q.type==='lots'||q.type==='buyLot')&&isAtNotice(p)){
    // Los reintentos de la cola conservan la misma escritura.
    const token=randomUUID()
    const result=await match.publicCoins.board([id],async()=>{
     const receipt=q.type==='buyLot'?await lots.buy(id,q,token):await lots.catalogue(id)
     return {coins:{[id]:receipt.coins},receipt}
    })
    return reply(result.receipt)
   }
   if(q.type==='list'&&(local||isAtNotice(p)))return reply(await rents.catalogue(id,'vega',await gardens.catalogue(id)))
   if(q.type==='listSale'&&isAtNotice(p)){
    const result=await gardens.listSale(id,q)
    if(!result.error)match.emit('plotMarket',{plot:q.plot})
    return reply(await rents.catalogue(id,'vega',result))
   }
   if(q.type==='buy'&&isAtNotice(p)){
    // Compartir cola con los pagos de misiones y los comercios.
    const result=await match.publicCoins.board([id],async()=>{
     const receipt=await gardens.buy(id,q)
     return {coins:{[id]:receipt.coins},receipt}
    })
    return reply(await rents.catalogue(id,'vega',result.receipt))
   }
   reply(invalid)
  }catch{
   if(q.type==='woodSale')return reply({error:'No se pudo confirmar la operación. Revisa la leña y el extracto.'})
   if(q.type==='pigTrade')return reply({error:'No se pudo confirmar. Vuelve a consultar tu corral con Josua.'})
   if(q.type==='hens')return reply({error:'No se pudo confirmar. Vuelve a consultar tu gallinero.'})
   if(q.type==='bikeShop')return reply({error:'No se pudo confirmar. Vuelve a consultar el taller del Vespino.'})
   if(q.type==='navaField'||q.type==='navaShop')return reply({error:'No se pudo confirmar. Revisa la parcela o tu equipo antes de repetir.'})
   reply(['lots','buyLot','listLot','navaLots','buyNava','listNava','rent'].includes(q.type)?
   {error:'No se pudo confirmar. Vuelve a consultar el tablón.'}:failure)}
  finally{delete p.vegaBusy}
 }
 return ()=>Promise.all([gardens.retrySales(),lots.retrySales(),secano.retrySales(),fields.retrySales(),rents.sweep()])
}
